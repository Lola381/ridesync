import { useState, useEffect, useRef, useCallback } from "react";
import {
  collection, query, orderBy, onSnapshot,
  addDoc, deleteDoc, doc, setDoc, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

/**
 * Firestore-backed chat hook for RideSync.
 *
 * @param {string|null} rideId    — the active ride room (null = no room selected)
 * @param {string}      userId
 * @param {string}      userName
 * @returns {{ messages, sendMessage, typingUsers, isConnected, handleTyping }}
 */
export function useChat(rideId, userId, userName) {
  const [messages,    setMessages]    = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  // "connected" means we have an active snapshot listener
  const [isConnected, setIsConnected] = useState(false);

  const typingTimer    = useRef(null);
  const typingDocRef   = useRef(null); // ref to this user's typing doc so we can delete it

  // ── Messages snapshot ────────────────────────────────────────────
  useEffect(() => {
    if (!rideId) {
      setMessages([]);
      setIsConnected(false);
      return;
    }

    const msgsRef = collection(db, "chats", rideId, "messages");
    const q       = query(msgsRef, orderBy("timestamp", "asc"));

    const unsub = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const msgs = snap.docs.map((d) => {
          const data = d.data();
          // Use local estimate if server timestamp is still null
          const ts = data.timestamp?.toDate?.() ?? new Date();
          return {
            id: d.id,
            ...data,
            timestamp: ts.toISOString(),
          };
        });
        setMessages(msgs);
        setIsConnected(true);
      },
      (err) => {
        console.error("Chat snapshot error:", err);
        setIsConnected(false);
      }
    );

    return () => {
      unsub();
      setMessages([]);
      setIsConnected(false);
    };
  }, [rideId]);

  // ── Typing indicators snapshot ───────────────────────────────────
  useEffect(() => {
    if (!rideId) {
      setTypingUsers([]);
      return;
    }

    const typingRef = collection(db, "chats", rideId, "typing");
    const unsub = onSnapshot(typingRef, (snap) => {
      const users = snap.docs
        .filter((d) => d.id !== userId)           // exclude self
        .map((d) => d.data().userName ?? "Someone");
      setTypingUsers(users);
    });

    return () => {
      unsub();
      setTypingUsers([]);
    };
  }, [rideId, userId]);

  // ── Cleanup own typing doc on room change / unmount ──────────────
  useEffect(() => {
    return () => {
      clearTimeout(typingTimer.current);
      if (typingDocRef.current) {
        deleteDoc(typingDocRef.current).catch(() => {});
        typingDocRef.current = null;
      }
    };
  }, [rideId]);

  // ── Send a message ───────────────────────────────────────────────
  const sendMessage = useCallback(async (text) => {
    if (!text?.trim() || !rideId) return;

    try {
      await addDoc(collection(db, "chats", rideId, "messages"), {
        userId,
        userName,
        message:   text.trim(),
        timestamp: serverTimestamp(),
        type:      "user",
      });
    } catch (err) {
      console.error("sendMessage error:", err);
    }

    // Stop typing indicator immediately on send
    clearTimeout(typingTimer.current);
    if (typingDocRef.current) {
      deleteDoc(typingDocRef.current).catch(() => {});
      typingDocRef.current = null;
    }
  }, [rideId, userId, userName]);

  // ── Typing indicator ─────────────────────────────────────────────
  const handleTyping = useCallback(async () => {
    if (!rideId || !userId) return;

    try {
      const typingRef = doc(db, "chats", rideId, "typing", userId);
      typingDocRef.current = typingRef;

      await setDoc(typingRef, {
        userId,
        userName,
        lastTypedAt: serverTimestamp(),
      });

      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(async () => {
        try {
          if (typingDocRef.current) {
            await deleteDoc(typingDocRef.current);
            typingDocRef.current = null;
          }
        } catch (e) { /* ignore */ }
      }, 3000);
    } catch (err) {
      console.warn("Typing indicator failed:", err);
    }
  }, [rideId, userId, userName]);

  return { messages, sendMessage, typingUsers, isConnected, handleTyping };
}
