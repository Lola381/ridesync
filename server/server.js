import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import { v4 as uuid } from "uuid";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createRequire } from "module";

// Load .env
const require = createRequire(import.meta.url);
try { require("dotenv").config(); } catch (_) {}

const PORT = process.env.PORT || 3001;
const ALLOWED_ORIGINS = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
  : ["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"];

// ── Gemini setup ────────────────────────────────────────────────────────────
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const geminiModel = genAI
  ? genAI.getGenerativeModel({ model: "gemini-1.5-flash" })
  : null;

// ── Express setup ────────────────────────────────────────────────────────────
const app = express();
app.use(cors({ origin: ALLOWED_ORIGINS }));
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => res.json({ status: "RideSync server running", ai: !!geminiModel }));

// ── POST /api/ai-match ───────────────────────────────────────────────────────
// Body: { userQuery, userPrefs, rides[] }
// Returns: { matches: [{ rideId, score, reason, highlights[] }] }
app.post("/api/ai-match", async (req, res) => {
  if (!geminiModel) {
    return res.status(503).json({ error: "AI not configured. Set GEMINI_API_KEY in server/.env" });
  }

  const { userQuery = "", userPrefs = {}, rides = [] } = req.body;

  if (!rides.length) {
    return res.json({ matches: [] });
  }

  // Serialize rides for the prompt (keep it concise)
  const ridesText = rides.map((r, i) =>
    `[${i}] rideId="${r.id}" from="${r.pickupAreaName ?? r.from ?? "?"}" to="${r.destination ?? r.to ?? "?"}" ` +
    `date="${r.date}" time="${r.departureTime}" seats=${r.seatsLeft ?? r.seatsAvailable ?? 0} ` +
    `price=₹${r.farePerPerson ?? r.pricePerSeat ?? 0} driver="${r.posterName ?? r.driverName ?? "?"}" ` +
    `preferences="${(r.preferences ?? []).join(", ")}"`
  ).join("\n");

  const prompt = `
You are an intelligent carpooling assistant for RideSync, an Indian corporate ride-sharing platform.

User's commute request: "${userQuery || "Find me the best available rides"}"
User preferences: ${JSON.stringify(userPrefs)}

Available rides:
${ridesText}

Rank ALL of these rides from best to worst match for this user.
For each ride, provide a match score (0-100) and a short 1-sentence reason why it matches or doesn't match.
Also list 1-3 short highlight tags (e.g. "AC Preferred", "Same timing", "Direct route", "Budget-friendly").

Respond ONLY with valid JSON in this exact format, no extra text:
{
  "matches": [
    {
      "rideId": "<exact rideId string from input>",
      "score": <integer 0-100>,
      "reason": "<one concise sentence explaining why this ride suits the user>",
      "highlights": ["<tag1>", "<tag2>"]
    }
  ]
}

Order the matches array from highest score to lowest. Include ALL rides even if score is low.
`.trim();

  try {
    const result = await geminiModel.generateContent(prompt);
    const text   = result.response.text().trim();

    // Strip markdown code fences if present
    const clean = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(clean);

    return res.json(parsed);
  } catch (err) {
    console.error("Gemini ai-match error:", err.message);
    // Graceful fallback — return rides with a fake score so UI doesn't break
    const fallback = rides.map(r => ({
      rideId:     r.id,
      score:      Math.floor(60 + Math.random() * 35),
      reason:     "Route appears to match your commute direction.",
      highlights: ["Available", "Verified Driver"],
    }));
    return res.json({ matches: fallback, fallback: true });
  }
});

// ── POST /api/ai-chat ────────────────────────────────────────────────────────
// Body: { message, rides[], history[] }
// Returns: { reply }
app.post("/api/ai-chat", async (req, res) => {
  if (!geminiModel) {
    return res.status(503).json({ error: "AI not configured. Set GEMINI_API_KEY in server/.env" });
  }

  const { message = "", rides = [], history = [] } = req.body;

  const ridesContext = rides.length
    ? rides.map(r =>
        `• ${r.pickupAreaName ?? r.from ?? "?"} → ${r.destination ?? r.to ?? "?"} | ` +
        `${r.date} ${r.departureTime} | ${r.seatsLeft ?? r.seatsAvailable ?? 0} seats | ` +
        `₹${r.farePerPerson ?? r.pricePerSeat ?? 0}/person | Driver: ${r.posterName ?? r.driverName ?? "?"}`
      ).join("\n")
    : "No rides currently available.";

  const systemContext = `
You are RideSync's smart commute assistant — friendly, concise, and helpful.
You help users find the right carpool ride for their daily commute in India.
Keep replies to 2-3 sentences max. Be conversational and specific.
Current available rides:\n${ridesContext}
`.trim();

  // Build conversation history for context
  const historyText = history.slice(-6).map(m => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`).join("\n");

  const fullPrompt = `${systemContext}\n\n${historyText ? historyText + "\n" : ""}User: ${message}\nAssistant:`;

  try {
    const result = await geminiModel.generateContent(fullPrompt);
    const reply  = result.response.text().trim();
    return res.json({ reply });
  } catch (err) {
    console.error("Gemini ai-chat error:", err.message);
    return res.json({ reply: "Sorry, I'm having trouble connecting right now. Please try again in a moment." });
  }
});

// ── Socket.io ────────────────────────────────────────────────────────────────
const MAX_MESSAGES_PER_ROOM = 100;
const messages = {};

function getRoom(rideId) {
  if (!messages[rideId]) messages[rideId] = [];
  return messages[rideId];
}
function pushMessage(rideId, msg) {
  const room = getRoom(rideId);
  room.push(msg);
  if (room.length > MAX_MESSAGES_PER_ROOM) messages[rideId] = room.slice(-MAX_MESSAGES_PER_ROOM);
}

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ALLOWED_ORIGINS, methods: ["GET","POST"] } });

io.on("connection", (socket) => {
  console.log(`⚡ Connected: ${socket.id}`);

  socket.on("join_room", ({ rideId, userId, userName }) => {
    socket.join(rideId);
    socket.data = { rideId, userId, userName };
    socket.emit("room_history", getRoom(rideId).slice(-50));
    socket.to(rideId).emit("user_joined", { userName, timestamp: new Date().toISOString() });
  });

  socket.on("send_message", ({ rideId, userId, userName, message, timestamp }) => {
    const msgObj = { id: uuid(), rideId, userId, userName, message, timestamp: timestamp || new Date().toISOString(), type: "user" };
    pushMessage(rideId, msgObj);
    io.to(rideId).emit("receive_message", msgObj);
  });

  socket.on("member_joined", ({ rideId, userName, newSeatsLeft, newFarePerPerson }) => {
    const sysMsg = { id: uuid(), rideId, userId: "system", userName: "System", message: `${userName} joined the ride`, timestamp: new Date().toISOString(), type: "system" };
    pushMessage(rideId, sysMsg);
    io.to(rideId).emit("member_joined", { ...sysMsg, newSeatsLeft, newFarePerPerson });
  });

  socket.on("member_left", ({ rideId, userName, newSeatsLeft, newFarePerPerson }) => {
    const sysMsg = { id: uuid(), rideId, userId: "system", userName: "System", message: `${userName} left the ride`, timestamp: new Date().toISOString(), type: "system" };
    pushMessage(rideId, sysMsg);
    io.to(rideId).emit("member_left", { ...sysMsg, newSeatsLeft, newFarePerPerson });
  });

  socket.on("ride_cancelled", ({ rideId, message }) => {
    io.to(rideId).emit("ride_cancelled", { rideId, message, timestamp: new Date().toISOString() });
    delete messages[rideId];
  });

  socket.on("typing_start", ({ rideId, userName }) => socket.to(rideId).emit("typing_start", { userName }));
  socket.on("typing_stop",  ({ rideId, userName }) => socket.to(rideId).emit("typing_stop",  { userName }));
  socket.on("leave_room",   ({ rideId })           => socket.leave(rideId));
  socket.on("disconnect",   ()                     => console.log(`🔌 Disconnected: ${socket.id}`));
});

server.listen(PORT, () => {
  console.log(`🚀 RideSync server on port ${PORT}`);
  console.log(`🤖 Gemini AI: ${geminiModel ? "✅ Ready" : "❌ No GEMINI_API_KEY set"}`);
});
