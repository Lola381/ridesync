import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import Layout from "../components/Layout";

const SERVER = import.meta.env.VITE_API_URL || "http://localhost:3001";

export default function AI_Match() {
  const { currentUser, userProfile } = useAuth();

  // ── Rides + AI state ────────────────────────────────────────
  const [rides,      setRides]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [userQuery,  setUserQuery]  = useState("");
  const [aiLoading,  setAiLoading]  = useState(false);
  const [aiResults,  setAiResults]  = useState(null);   // [{ rideId, score, reason, highlights }]
  const [aiError,    setAiError]    = useState("");

  // ── Chat state ──────────────────────────────────────────────
  const [chatOpen,    setChatOpen]    = useState(false);
  const [chatInput,   setChatInput]   = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Fetch available rides from Firestore
  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      try {
        const q = query(collection(db, "rides"), where("status", "in", ["upcoming", "active"]), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        setRides(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.postedBy !== currentUser.uid));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [currentUser]);

  // Auto-scroll chat
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatHistory]);

  // ── AI Match ────────────────────────────────────────────────
  async function handleAiMatch() {
    if (!rides.length) return;
    setAiLoading(true);
    setAiError("");
    setAiResults(null);

    try {
      const resp = await fetch(`${SERVER}/api/ai-match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userQuery: userQuery || `Find the best rides for ${userProfile?.displayName ?? "me"}`,
          userPrefs: {
            name: userProfile?.displayName,
            company: userProfile?.company,
            jobTitle: userProfile?.jobTitle,
          },
          rides,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `Server error ${resp.status}`);
      }

      const data = await resp.json();
      setAiResults(data.matches ?? []);
      if (data.fallback) setAiError("AI is processing with limited data. Results may vary.");
    } catch (err) {
      console.error(err);
      setAiError(err.message || "Failed to connect to AI server.");
    } finally {
      setAiLoading(false);
    }
  }

  // ── Chat ────────────────────────────────────────────────────
  async function handleChatSend(e) {
    e?.preventDefault();
    const msg = chatInput.trim();
    if (!msg || chatLoading) return;

    const newHistory = [...chatHistory, { role: "user", text: msg }];
    setChatHistory(newHistory);
    setChatInput("");
    setChatLoading(true);

    try {
      const resp = await fetch(`${SERVER}/api/ai-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, rides, history: newHistory.slice(-8) }),
      });
      const data = await resp.json();
      setChatHistory(prev => [...prev, { role: "ai", text: data.reply ?? "Sorry, no response." }]);
    } catch {
      setChatHistory(prev => [...prev, { role: "ai", text: "Connection failed. Is the server running?" }]);
    } finally {
      setChatLoading(false);
    }
  }

  // ── Merge AI scores with ride data ──────────────────────────
  function getRideWithScore(rideId) {
    return rides.find(r => r.id === rideId);
  }

  const scoreColor = (s) => {
    if (s >= 80) return { bg: "rgba(45,106,79,0.12)", color: "var(--rs-green)", border: "rgba(45,106,79,0.25)" };
    if (s >= 60) return { bg: "rgba(181,136,62,0.1)",  color: "var(--rs-gold)",  border: "rgba(181,136,62,0.25)" };
    return              { bg: "rgba(0,0,0,0.05)",      color: "var(--rs-muted)", border: "rgba(0,0,0,0.08)" };
  };

  return (
    <Layout>
      <main className="p-8 max-w-5xl mx-auto relative">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="text-center mb-8 animate-fade-up">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-float"
            style={{ background: "linear-gradient(135deg,#2D6A4F,#52B788)", boxShadow: "0 8px 30px rgba(45,106,79,0.35)" }}
          >
            <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
          </div>
          <h2 className="text-3xl font-bold" style={{ fontFamily: "'Playfair Display',serif", color: "var(--rs-dark)" }}>
            AI Route Intelligence
          </h2>
          <p className="text-sm mt-2 max-w-md mx-auto" style={{ color: "var(--rs-muted)" }}>
            Describe your ideal commute in plain English. Gemini AI will rank every available ride for you.
          </p>
        </div>

        {/* ── Input Card ─────────────────────────────────────── */}
        <div className="rs-card p-8 mb-8 animate-fade-up" style={{ borderRadius: "var(--rs-radius-lg)", animationDelay: "80ms" }}>
          <label className="block text-[10px] font-bold uppercase tracking-[0.14em] mb-2" style={{ color: "var(--rs-muted)" }}>
            Describe your commute
          </label>
          <div className="relative mb-4">
            <span className="material-symbols-outlined absolute left-4 top-4 text-[20px] pointer-events-none" style={{ color: "var(--rs-green)" }}>auto_awesome</span>
            <textarea
              className="w-full py-3.5 pl-12 pr-4 rounded-[var(--rs-radius-sm)] text-sm font-medium resize-none outline-none transition-all"
              style={{ background: "rgba(0,0,0,0.03)", border: "1px solid var(--rs-border)", minHeight: 80, color: "var(--rs-dark)" }}
              onFocus={e => { e.currentTarget.style.borderColor = "rgba(45,106,79,0.4)"; e.currentTarget.style.background = "white"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(45,106,79,0.08)"; }}
              onBlur={e  => { e.currentTarget.style.borderColor = "var(--rs-border)"; e.currentTarget.style.background = "rgba(0,0,0,0.03)"; e.currentTarget.style.boxShadow = "none"; }}
              placeholder='E.g. "I need a ride from Koramangala to Whitefield by 9am, prefer AC and no smoking"'
              value={userQuery}
              onChange={e => setUserQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="text-xs" style={{ color: "var(--rs-muted)" }}>
              {rides.length} rides available · Powered by <span className="font-bold">Google Gemini</span>
            </p>
            <button
              onClick={handleAiMatch}
              disabled={aiLoading || loading || !rides.length}
              className="rs-btn-primary flex items-center gap-2 px-6"
              style={{ opacity: (aiLoading || loading || !rides.length) ? 0.65 : 1 }}
            >
              {aiLoading ? (
                <><span className="material-symbols-outlined text-[17px] animate-spin-slow">progress_activity</span> Analyzing…</>
              ) : (
                <><span className="material-symbols-outlined text-[17px]">auto_awesome</span> Find Best Matches</>
              )}
            </button>
          </div>
        </div>

        {/* ── AI Loading State ────────────────────────────────── */}
        {aiLoading && (
          <div className="rs-card p-12 text-center mb-8 animate-fade-up" style={{ borderRadius: "var(--rs-radius-lg)" }}>
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4"
              style={{ background: "linear-gradient(135deg,rgba(45,106,79,0.1),rgba(82,183,136,0.06))" }}>
              <span className="material-symbols-outlined text-4xl animate-spin-slow" style={{ color: "var(--rs-green)" }}>psychology</span>
            </div>
            <p className="text-base font-semibold mb-1" style={{ color: "var(--rs-dark)" }}>Gemini is thinking…</p>
            <p className="text-sm" style={{ color: "var(--rs-muted)" }}>
              Analyzing {rides.length} rides against your preferences
            </p>
            <div className="flex justify-center gap-1 mt-4">
              {[0,1,2].map(i => (
                <div key={i} className="w-2 h-2 rounded-full" style={{
                  background: "var(--rs-green-light)",
                  animation: `float 1.2s ease-in-out ${i * 0.15}s infinite`,
                }} />
              ))}
            </div>
          </div>
        )}

        {/* ── Error ────────────────────────────────────────────── */}
        {aiError && (
          <div className="mb-6 flex items-center gap-2.5 text-sm px-4 py-3 rounded-xl animate-fade-up"
            style={{ background: "rgba(220,53,69,0.07)", border: "1px solid rgba(220,53,69,0.15)", color: "#c0392b" }}>
            <span className="material-symbols-outlined text-[18px]">error</span>
            {aiError}
          </div>
        )}

        {/* ── Results ──────────────────────────────────────────── */}
        {!aiLoading && aiResults === null && !loading && (
          <div className="rs-card p-14 text-center animate-fade-up" style={{ borderRadius: "var(--rs-radius-lg)", borderStyle: "dashed", borderWidth: 2, borderColor: "rgba(0,0,0,0.08)", boxShadow: "none" }}>
            <span className="material-symbols-outlined text-5xl" style={{ color: "rgba(0,0,0,0.1)" }}>neurology</span>
            <p className="text-base font-semibold mt-4" style={{ color: "var(--rs-dark)" }}>Describe your commute above</p>
            <p className="text-sm mt-1" style={{ color: "var(--rs-muted)" }}>
              Click "Find Best Matches" and Gemini AI will rank every ride for you.
            </p>
          </div>
        )}

        {loading && (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-[var(--rs-radius-md)] p-6 flex items-center gap-4 border" style={{ borderColor: "var(--rs-border)" }}>
                <div className="skeleton w-14 h-14 rounded-2xl shrink-0" />
                <div className="flex-1 space-y-2"><div className="skeleton h-4 w-48 rounded" /><div className="skeleton h-3 w-64 rounded" /><div className="skeleton h-3 w-32 rounded" /></div>
                <div className="skeleton h-10 w-20 rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {!aiLoading && aiResults && (
          <div className="animate-fade-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-bold" style={{ fontFamily: "'Playfair Display',serif", color: "var(--rs-dark)" }}>
                AI Rankings
              </h3>
              <span className="rs-badge rs-badge-green">{aiResults.length} matches ranked</span>
            </div>

            <div className="space-y-4 stagger-children">
              {aiResults.map((match, idx) => {
                const ride = getRideWithScore(match.rideId);
                if (!ride) return null;

                const sc       = scoreColor(match.score);
                const from     = ride.pickupAreaName ?? ride.from ?? "?";
                const to       = ride.destination    ?? ride.to   ?? "?";
                const driver   = ride.posterName     ?? ride.driverName ?? "Driver";
                const initials = driver.split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2);
                const fare     = ride.farePerPerson  ?? ride.pricePerSeat ?? 0;
                const seats    = ride.seatsLeft      ?? ride.seatsAvailable ?? 0;

                return (
                  <div key={match.rideId} className="rs-card p-6 animate-fade-up flex gap-5"
                    style={{ borderRadius: "var(--rs-radius-md)", animationDelay: `${idx * 60}ms` }}>

                    {/* Score badge */}
                    <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold"
                        style={{ background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}>
                        <span className="counter-number">{match.score}</span>
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color: sc.color }}>
                        {match.score >= 80 ? "Great" : match.score >= 60 ? "Good" : "Fair"}
                      </span>
                    </div>

                    {/* Main content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                            style={{ background: "linear-gradient(135deg,rgba(45,106,79,0.15),rgba(82,183,136,0.08))", color: "var(--rs-green)", border: "1px solid rgba(45,106,79,0.15)" }}>
                            {initials}
                          </div>
                          <div>
                            <p className="font-bold text-sm" style={{ color: "var(--rs-dark)" }}>{driver}</p>
                            <p className="text-xs mt-0.5" style={{ color: "var(--rs-muted)" }}>
                              {ride.date} · {ride.departureTime} · {seats} seats left
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xl font-bold counter-number" style={{ color: "var(--rs-dark)" }}>₹{Math.round(fare)}</p>
                          <p className="text-[10px] font-bold uppercase" style={{ color: "var(--rs-muted)" }}>per person</p>
                        </div>
                      </div>

                      {/* Route */}
                      <div className="flex items-center gap-2 mb-3">
                        <div className="journey-dot-from" style={{ width: 7, height: 7 }} />
                        <span className="text-sm font-medium" style={{ color: "var(--rs-dark)" }}>{from}</span>
                        <div className="flex-1 h-px" style={{ background: "repeating-linear-gradient(to right,#52B788 0,#52B788 3px,transparent 3px,transparent 7px)", minWidth: 16 }} />
                        <div className="journey-dot-to" style={{ width: 7, height: 7 }} />
                        <span className="text-sm font-medium" style={{ color: "var(--rs-dark)" }}>{to}</span>
                      </div>

                      {/* AI reason */}
                      <div className="flex items-start gap-2 p-3 rounded-xl mb-3"
                        style={{ background: "rgba(45,106,79,0.04)", border: "1px solid rgba(45,106,79,0.08)" }}>
                        <span className="material-symbols-outlined text-[15px] mt-0.5 shrink-0" style={{ color: "var(--rs-green)" }}>auto_awesome</span>
                        <p className="text-xs leading-relaxed" style={{ color: "var(--rs-dark)" }}>
                          {match.reason}
                        </p>
                      </div>

                      {/* Highlights + CTA */}
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-1.5">
                          {(match.highlights ?? []).map(h => (
                            <span key={h} className="rs-badge rs-badge-green" style={{ fontSize: "9px" }}>{h}</span>
                          ))}
                        </div>
                        <Link to={`/Ride_Detail/${ride.id}`}>
                          <button className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg transition-all"
                            style={{ background: "rgba(45,106,79,0.08)", color: "var(--rs-green)" }}
                            onMouseEnter={e => { e.currentTarget.style.background = "var(--rs-green)"; e.currentTarget.style.color = "white"; }}
                            onMouseLeave={e => { e.currentTarget.style.background = "rgba(45,106,79,0.08)"; e.currentTarget.style.color = "var(--rs-green)"; }}
                          >
                            View Ride <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                          </button>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Chat FAB ────────────────────────────────────────── */}
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className="fixed bottom-10 right-10 w-14 h-14 rounded-full text-white flex items-center justify-center z-50 transition-all hover:scale-110 active:scale-95"
          style={{ background: "linear-gradient(135deg,#2D6A4F,#52B788)", boxShadow: "0 12px 40px rgba(45,106,79,0.4)" }}
        >
          <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
            {chatOpen ? "close" : "smart_toy"}
          </span>
        </button>

        {/* ── Chat Panel ──────────────────────────────────────── */}
        {chatOpen && (
          <div
            className="fixed bottom-28 right-10 w-96 max-h-[500px] rounded-[var(--rs-radius-lg)] overflow-hidden flex flex-col z-50 animate-fade-up"
            style={{ background: "white", border: "1px solid var(--rs-border)", boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}
          >
            {/* Header */}
            <div className="px-5 py-4 flex items-center gap-3" style={{ background: "linear-gradient(120deg,#1A1D18,#2D3128)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(82,183,136,0.2)" }}>
                <span className="material-symbols-outlined text-[18px]" style={{ color: "#52B788", fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-white">Commute Assistant</p>
                <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>Powered by Gemini</p>
              </div>
              <button onClick={() => setChatOpen(false)}>
                <span className="material-symbols-outlined text-[18px]" style={{ color: "rgba(255,255,255,0.4)" }}>close</span>
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ maxHeight: 340, background: "var(--rs-cream)" }}>
              {chatHistory.length === 0 && (
                <div className="text-center py-6">
                  <span className="material-symbols-outlined text-3xl" style={{ color: "rgba(0,0,0,0.1)" }}>forum</span>
                  <p className="text-xs mt-2" style={{ color: "var(--rs-muted)" }}>
                    Ask me anything about your commute!
                  </p>
                  <div className="mt-3 space-y-1.5">
                    {["Which ride is cheapest?", "Find rides with AC", "Best ride for 9am arrival"].map(q => (
                      <button key={q} onClick={() => { setChatInput(q); }}
                        className="block w-full text-left text-xs px-3 py-2 rounded-lg transition-all"
                        style={{ background: "rgba(45,106,79,0.06)", color: "var(--rs-green)" }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(45,106,79,0.12)"}
                        onMouseLeave={e => e.currentTarget.style.background = "rgba(45,106,79,0.06)"}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {chatHistory.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className="max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed"
                    style={
                      m.role === "user"
                        ? { background: "var(--rs-green)", color: "white", borderBottomRightRadius: 4 }
                        : { background: "white", color: "var(--rs-dark)", border: "1px solid var(--rs-border)", borderBottomLeftRadius: 4 }
                    }
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="px-4 py-3 rounded-2xl flex gap-1" style={{ background: "white", border: "1px solid var(--rs-border)" }}>
                    {[0,1,2].map(i => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full" style={{
                        background: "var(--rs-green-light)",
                        animation: `float 0.8s ease-in-out ${i * 0.15}s infinite`,
                      }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleChatSend} className="flex items-center gap-2 px-4 py-3" style={{ background: "white", borderTop: "1px solid var(--rs-border)" }}>
              <input
                className="flex-1 text-sm py-2 px-3 rounded-xl outline-none"
                style={{ background: "rgba(0,0,0,0.04)", color: "var(--rs-dark)" }}
                placeholder="Ask about rides…"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
              />
              <button type="submit" disabled={chatLoading || !chatInput.trim()}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all"
                style={{ background: "var(--rs-green)", color: "white", opacity: (chatLoading || !chatInput.trim()) ? 0.5 : 1 }}>
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </form>
          </div>
        )}

      </main>
    </Layout>
  );
}
