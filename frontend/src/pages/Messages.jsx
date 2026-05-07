import { useState, useEffect } from "react";
import { collection, getDocs, doc, getDoc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useChat } from "../chat/useChat";
import ChatRoom from "../chat/ChatRoom";
import Layout from "../components/Layout";

const STATUS_CFG = {
  active:    { bg:"rgba(45,106,79,0.1)",  color:"var(--rs-green)",  icon:"directions_car" },
  upcoming:  { bg:"rgba(45,106,79,0.08)", color:"var(--rs-green)",  icon:"schedule" },
  completed: { bg:"rgba(0,0,0,0.05)",     color:"var(--rs-muted)",  icon:"history" },
  cancelled: { bg:"rgba(220,53,69,0.08)", color:"#c0392b",          icon:"cancel" },
};

export default function Messages() {
  const { currentUser, userProfile } = useAuth();
  const [rooms,         setRooms]         = useState([]);
  const [activeRoom,    setActiveRoom]    = useState(null);
  const [loadingRooms,  setLoadingRooms]  = useState(true);
  const [rideCancelled, setRideCancelled] = useState(false);

  const { messages, sendMessage, typingUsers, isConnected, handleTyping } = useChat(
    activeRoom, currentUser?.uid, userProfile?.displayName ?? "User"
  );

  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      try {
        const rideIds = new Set();
        const [posted, taken] = await Promise.all([
          getDocs(collection(db, "users", currentUser.uid, "ridesPosted")),
          getDocs(collection(db, "users", currentUser.uid, "ridesTaken")),
        ]);
        posted.forEach(d => rideIds.add(d.id));
        taken.forEach(d  => rideIds.add(d.id));

        const roomList = [];
        for (const rid of rideIds) {
          try {
            const rideSnap = await getDoc(doc(db, "rides", rid));
            if (!rideSnap.exists()) continue;
            const ride = rideSnap.data();
            roomList.push({
              rideId:      rid,
              label:       `${ride.pickupAreaName ?? ride.from ?? "?"} → ${ride.destination ?? ride.to ?? "?"}`,
              memberCount: (ride.joinedMembers?.length ?? 0) + 1,
              status:      ride.status ?? "active",
              time:        ride.departureTime,
            });
          } catch (_) {}
        }
        roomList.sort((a, b) => {
          if (a.status === "active" && b.status !== "active") return -1;
          if (b.status === "active" && a.status !== "active") return 1;
          return 0;
        });
        setRooms(roomList);
      } catch (e) { console.error("loadRooms:", e); }
      finally { setLoadingRooms(false); }
    })();
  }, [currentUser]);

  useEffect(() => {
    if (!activeRoom) return;
    return onSnapshot(doc(db, "rides", activeRoom), snap => {
      if (snap.exists()) {
        setRideCancelled(snap.data().status === "cancelled");
        setRooms(prev => prev.map(r => r.rideId === activeRoom ? { ...r, status: snap.data().status } : r));
      }
    });
  }, [activeRoom]);

  return (
    <Layout>
      <div className="flex" style={{ height:"calc(100vh - 0px)" }}>

        {/* ── Room Sidebar ─────────────────────────────────────── */}
        <aside
          className="w-80 shrink-0 flex flex-col"
          style={{ background:"white", borderRight:"1px solid var(--rs-border)" }}
        >
          {/* Header */}
          <div className="px-5 py-5 border-b" style={{ borderColor:"var(--rs-border)" }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color:"var(--rs-muted)" }}>Messaging</p>
                <h3 className="text-lg font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>Ride Chats</h3>
              </div>
              {/* Connection dot */}
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isConnected ? "animate-status-blink" : ""}`}
                  style={{ background: isConnected ? "#52B788" : "rgba(0,0,0,0.15)" }} />
                <span className="text-[10px] font-semibold" style={{ color:"var(--rs-muted)" }}>
                  {isConnected ? "Live" : "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Room list */}
          <div className="overflow-y-auto flex-1">
            {loadingRooms ? (
              <div className="p-5 space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="skeleton w-10 h-10 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-32 rounded" /><div className="skeleton h-2.5 w-20 rounded" /></div>
                  </div>
                ))}
              </div>
            ) : rooms.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background:"rgba(0,0,0,0.04)" }}>
                  <span className="material-symbols-outlined text-3xl" style={{ color:"rgba(0,0,0,0.15)" }}>forum</span>
                </div>
                <p className="text-sm font-medium" style={{ color:"var(--rs-dark)" }}>No ride chats yet</p>
                <p className="text-xs mt-1" style={{ color:"var(--rs-muted)" }}>Post or join a ride to start chatting.</p>
              </div>
            ) : (
              <div>
                {rooms.map(room => {
                  const sc      = STATUS_CFG[room.status] ?? STATUS_CFG.completed;
                  const isActive = activeRoom === room.rideId;
                  return (
                    <button
                      key={room.rideId}
                      onClick={() => { setActiveRoom(room.rideId); setRideCancelled(room.status === "cancelled"); }}
                      className="w-full text-left flex items-center gap-3 px-5 py-4 transition-all border-b"
                      style={{
                        borderColor:"var(--rs-border-light)",
                        background: isActive ? "rgba(45,106,79,0.06)" : "transparent",
                        borderLeft: isActive ? "3px solid var(--rs-green)" : "3px solid transparent",
                      }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background="rgba(0,0,0,0.025)"; }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background="transparent"; }}
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: sc.bg }}>
                        <span className="material-symbols-outlined text-[18px]" style={{ color: sc.color }}>{sc.icon}</span>
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-semibold truncate" style={{ color:"var(--rs-dark)" }}>{room.label}</p>
                        <p className="text-xs mt-0.5" style={{ color:"var(--rs-muted)" }}>
                          {room.memberCount} member{room.memberCount !== 1 ? "s" : ""} · {room.status}
                        </p>
                      </div>
                      {isActive && isConnected && (
                        <span className="w-2 h-2 rounded-full shrink-0 animate-status-blink" style={{ background:"#52B788" }} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* ── Chat Area ────────────────────────────────────────── */}
        <section className="flex-1 flex flex-col overflow-hidden relative" style={{ background:"var(--rs-cream)" }}>
          {activeRoom ? (
            <ChatRoom
              messages={messages}
              userId={currentUser?.uid}
              typingUsers={typingUsers}
              onSend={sendMessage}
              onTyping={handleTyping}
              rideCancelled={rideCancelled}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-20 h-20 rounded-3xl flex items-center justify-center animate-float"
                style={{ background:"rgba(45,106,79,0.07)" }}>
                <span className="material-symbols-outlined text-4xl" style={{ color:"rgba(45,106,79,0.3)" }}>chat</span>
              </div>
              <div>
                <p className="text-base font-semibold" style={{ color:"var(--rs-dark)" }}>Select a ride chat</p>
                <p className="text-sm mt-1" style={{ color:"var(--rs-muted)" }}>Choose a conversation from the left to begin.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
