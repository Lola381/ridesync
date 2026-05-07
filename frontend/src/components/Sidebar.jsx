import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const menuItems = [
  { name: "Dashboard",   icon: "dashboard",      path: "/Dashboard" },
  { name: "Post a Ride", icon: "add_circle",     path: "/Post_a_Ride" },
  { name: "Find a Ride", icon: "search",         path: "/Find_a_Ride" },
  { name: "My Rides",    icon: "directions_car", path: "/My_Rides" },
  { name: "Messages",    icon: "chat",           path: "/Messages" },
  { name: "AI Match",    icon: "psychology",     path: "/AI_Match" },
  { name: "Profile",     icon: "person",         path: "/Profile" },
];

export default function Sidebar() {
  const location = useLocation();
  const { userProfile } = useAuth();

  const name     = userProfile?.displayName ?? "User";
  const initials = name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
  const rating   = userProfile?.rating?.toFixed(1) ?? "5.0";

  return (
    <aside
      className="h-screen w-64 fixed left-0 top-0 flex flex-col z-40 animate-slide-left"
      style={{
        background: "linear-gradient(160deg, #1A1D18 0%, #222820 60%, #1E2A1F 100%)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* ── Subtle noise texture overlay ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "128px 128px",
        }}
      />

      {/* ── Logo ───────────────────────────────── */}
      <div className="px-6 pt-8 pb-6 relative">
        <Link to="/Dashboard" className="block group">
          <div className="flex items-center gap-2.5">
            {/* Icon mark */}
            <div
              className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
              style={{
                background: "linear-gradient(135deg, #2D6A4F, #52B788)",
                boxShadow: "0 4px 16px rgba(45,106,79,0.4)",
              }}
            >
              <span className="material-symbols-outlined text-white text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                commute
              </span>
            </div>
            <div>
              <h1
                className="text-xl font-bold text-white leading-none tracking-tight"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                RideSync
              </h1>
              <p className="text-[9px] uppercase tracking-[0.18em] mt-0.5" style={{ color: "rgba(82,183,136,0.7)" }}>
                Premium Commute
              </p>
            </div>
          </div>
        </Link>

        {/* Divider */}
        <div className="mt-6 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
      </div>

      {/* ── Navigation ─────────────────────────── */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-0.5">
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] px-3 mb-3" style={{ color: "rgba(255,255,255,0.22)" }}>
          Navigation
        </p>
        {menuItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path === "/Dashboard" && location.pathname === "/");

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{
                  fontVariationSettings: isActive ? "'FILL' 1, 'wght' 400" : "'FILL' 0, 'wght' 300",
                }}
              >
                {item.icon}
              </span>
              <span>{item.name}</span>

              {/* Active dot */}
              {isActive && (
                <span
                  className="ml-auto w-1.5 h-1.5 rounded-full"
                  style={{ background: "#52B788" }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Divider ────────────────────────────── */}
      <div className="mx-5 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />

      {/* ── User Card ──────────────────────────── */}
      <div className="p-4">
        <Link to="/Profile" className="flex items-center gap-3 p-3 rounded-[14px] group transition-all" style={{ background: "rgba(255,255,255,0.05)" }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.09)"}
          onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
        >
          {/* Avatar with online dot */}
          <div className="relative shrink-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold"
              style={{
                background: "linear-gradient(135deg, rgba(45,106,79,0.6), rgba(82,183,136,0.4))",
                color: "#52B788",
                border: "1px solid rgba(82,183,136,0.25)",
              }}
            >
              {initials}
            </div>
            {/* Online indicator */}
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 animate-status-blink"
              style={{ background: "#52B788", borderColor: "#1A1D18" }}
            />
          </div>

          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-semibold text-white truncate leading-tight">{name}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-[10px]" style={{ color: "#E9C46A", fontVariationSettings: "'FILL' 1" }}>
                star
              </span>
              <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
                {rating}
              </span>
            </div>
          </div>

          <span className="material-symbols-outlined text-[16px] transition-colors" style={{ color: "rgba(255,255,255,0.2)" }}>
            chevron_right
          </span>
        </Link>
      </div>
    </aside>
  );
}