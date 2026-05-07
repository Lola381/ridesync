import { useNavigate, useLocation } from "react-router-dom";

const pageTitles = {
  "/Dashboard":    "Dashboard",
  "/Post_a_Ride":  "Post a Ride",
  "/Find_a_Ride":  "Find a Ride",
  "/My_Rides":     "My Rides",
  "/Messages":     "Messages",
  "/Cost_Splitter":"Cost Splitter",
  "/AI_Match":     "AI Match",
  "/Profile":      "Profile",
  "/Ride_Detail":  "Ride Detail",
};

export default function Header() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const title     = pageTitles[location.pathname] ?? "RideSync";
  const canGoBack = location.pathname !== "/Dashboard" && location.pathname !== "/";

  return (
    <header className="fixed top-0 left-64 right-0 h-16 z-30 flex items-center justify-between px-8 bg-[#F5F5F0]/80 backdrop-blur-xl border-b border-zinc-200/30 shadow-[0_2px_12px_rgba(45,45,42,0.04)]">
      {/* Left: back button + title */}
      <div className="flex items-center gap-3">
        {canGoBack && (
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-zinc-200/60 transition-colors"
            aria-label="Go back"
          >
            <span className="material-symbols-outlined text-[20px] text-zinc-500">arrow_back</span>
          </button>
        )}
        <h2 className="text-base font-bold text-[#2D2D2A] font-['Plus_Jakarta_Sans']">{title}</h2>
      </div>

      {/* Right: search + actions */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-[18px]">search</span>
          <input
            className="bg-zinc-100 border-none rounded-full pl-9 pr-4 py-1.5 text-sm focus:ring-1 focus:ring-emerald-600/30 focus:outline-none w-56 placeholder:text-zinc-400 transition-all"
            placeholder="Search…"
            type="text"
          />
        </div>
        <button className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-zinc-200/60 transition-colors relative" aria-label="Notifications">
          <span className="material-symbols-outlined text-[20px] text-zinc-500">notifications</span>
          <span className="absolute top-1 right-1 w-2 h-2 bg-emerald-600 rounded-full border-2 border-[#F5F5F0]"></span>
        </button>
        <button className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-zinc-200/60 transition-colors" aria-label="Settings">
          <span className="material-symbols-outlined text-[20px] text-zinc-500">settings</span>
        </button>
      </div>
    </header>
  );
}