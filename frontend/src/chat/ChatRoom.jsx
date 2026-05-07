import { useEffect, useRef, useState } from "react";

/**
 * ChatRoom — logic-only component that handles scroll behaviour,
 * message rendering classification, and "new messages" banner.
 *
 * Props:
 *   messages       — from useChat
 *   userId         — current user's uid
 *   typingUsers    — from useChat
 *   onSend         — sendMessage callback
 *   onTyping       — handleTyping callback
 *   rideCancelled  — boolean (disable input when true)
 */
export default function ChatRoom({
  messages,
  userId,
  typingUsers = [],
  onSend,
  onTyping,
  rideCancelled = false,
}) {
  const bottomRef     = useRef(null);
  const containerRef  = useRef(null);
  const [input, setInput]         = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [hasNew, setHasNew]         = useState(false);

  // ── Auto-scroll logic ─────────────────────────────────────────
  useEffect(() => {
    if (autoScroll) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    } else {
      setHasNew(true);
    }
  }, [messages.length, autoScroll]);

  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    setAutoScroll(atBottom);
    if (atBottom) setHasNew(false);
  }

  function scrollToBottom() {
    setAutoScroll(true);
    setHasNew(false);
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim() || rideCancelled) return;
    onSend(input);
    setInput("");
  }

  function handleKeyDown() {
    onTyping?.();
  }

  // ── Format timestamp ──────────────────────────────────────────
  function formatTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div className="flex flex-col h-full">
      {/* Ride cancelled banner */}
      {rideCancelled && (
        <div className="bg-red-50 border-b border-red-100 text-red-600 text-sm px-4 py-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">cancel</span>
          This ride has been cancelled. Chat is read-only.
        </div>
      )}

      {/* Messages area */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-3 flex flex-col"
      >
        {messages.length === 0 && (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-zinc-400">No messages yet. Say hello!</p>
          </div>
        )}

        {messages.map((msg) => {
          // ── System message ────────────────────────────────────
          if (msg.type === "system") {
            return (
              <div key={msg.id} className="flex justify-center">
                <span className="text-[10px] font-bold text-zinc-400 bg-zinc-100 px-3 py-1 rounded-full uppercase tracking-widest">
                  {msg.message}
                </span>
              </div>
            );
          }

          // ── Bot message (reserved for AI later) ───────────────
          if (msg.type === "bot") {
            return (
              <div key={msg.id} className="max-w-[80%] mx-auto">
                <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-white text-[14px]">auto_awesome</span>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest mb-1">AI</p>
                      <p className="text-sm text-zinc-600">{msg.message}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          // ── User message ──────────────────────────────────────
          const isMe = msg.userId === userId;
          const initials = msg.userName
            ? msg.userName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
            : "??";

          return (
            <div
              key={msg.id}
              className={`flex gap-2 max-w-[65%] ${isMe ? "self-end flex-row-reverse" : "self-start"}`}
            >
              {!isMe && (
                <div className="w-7 h-7 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-500 shrink-0 self-end">
                  {initials}
                </div>
              )}
              <div className="space-y-0.5">
                {!isMe && (
                  <p className="text-[10px] text-zinc-400 font-semibold ml-1">{msg.userName}</p>
                )}
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    isMe
                      ? "bg-emerald-700 text-white rounded-br-sm"
                      : "bg-white text-[#2D2D2A] border border-zinc-100 rounded-bl-sm"
                  }`}
                >
                  {msg.message}
                </div>
                <p className={`text-[10px] text-zinc-400 ${isMe ? "text-right mr-1" : "ml-1"}`}>
                  {formatTime(msg.timestamp)}
                </p>
              </div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      {/* New messages banner */}
      {hasNew && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1 z-10 hover:brightness-110 transition-all"
        >
          New messages <span className="material-symbols-outlined text-[14px]">arrow_downward</span>
        </button>
      )}

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="px-6 py-1 text-xs text-zinc-400 italic">
          {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing…
        </div>
      )}

      {/* Input bar */}
      <form onSubmit={handleSubmit} className="p-4 bg-white/60 backdrop-blur-md border-t border-zinc-200/50">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <input
              className="w-full bg-zinc-50 border border-zinc-100 rounded-2xl px-4 py-3 text-sm focus:ring-1 focus:ring-emerald-600/30 focus:outline-none placeholder:text-zinc-400 pr-12 disabled:opacity-50"
              placeholder={rideCancelled ? "Chat disabled" : "Type a message…"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={rideCancelled}
            />
            <button
              type="submit"
              disabled={rideCancelled || !input.trim()}
              className="absolute right-3 bottom-2 w-7 h-7 bg-emerald-700 text-white rounded-full flex items-center justify-center shadow-md hover:brightness-110 transition-all active:scale-95 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[14px]">send</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
