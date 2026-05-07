import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

/* Floating stat badges shown on the left panel */
const floatingStats = [
  { icon: "directions_car", label: "Rides Today",     value: "1,240+", delay: "0s",    top: "22%", left: "12%" },
  { icon: "co2",            label: "CO₂ Saved",       value: "4.2 T",  delay: "0.8s",  top: "55%", left: "5%"  },
  { icon: "people",         label: "Active Members",  value: "8,600",  delay: "1.4s",  top: "38%", left: "62%" },
  { icon: "savings",        label: "Avg Savings",     value: "₹1,800", delay: "2.0s",  top: "72%", left: "30%" },
];

export default function Login() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const [tab,     setTab]     = useState("signin");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  // Sign-in fields
  const [siEmail,    setSiEmail]    = useState("");
  const [siPassword, setSiPassword] = useState("");
  const [siShow,     setSiShow]     = useState(false);

  // Sign-up fields
  const [suName,     setSuName]     = useState("");
  const [suEmail,    setSuEmail]    = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [suPhone,    setSuPhone]    = useState("");
  const [suCompany,  setSuCompany]  = useState("");
  const [suTitle,    setSuTitle]    = useState("");
  const [suShow,     setSuShow]     = useState(false);

  async function handleSignIn(e) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await login(siEmail, siPassword);
      navigate("/Dashboard");
    } catch (err) {
      setError(friendlyError(err.code));
    } finally { setLoading(false); }
  }

  async function handleSignUp(e) {
    e.preventDefault();
    if (!suName.trim()) return setError("Please enter your full name.");
    setError(""); setLoading(true);
    try {
      await signup(suEmail, suPassword, suName.trim(), suPhone, suCompany, suTitle);
      navigate("/Dashboard");
    } catch (err) {
      setError(friendlyError(err.code));
    } finally { setLoading(false); }
  }

  function friendlyError(code) {
    const map = {
      "auth/user-not-found":       "No account found with this email.",
      "auth/wrong-password":       "Incorrect password. Try again.",
      "auth/email-already-in-use": "An account with this email already exists.",
      "auth/weak-password":        "Password must be at least 6 characters.",
      "auth/invalid-email":        "Please enter a valid email address.",
      "auth/invalid-credential":   "Invalid email or password.",
    };
    return map[code] || "Something went wrong. Please try again.";
  }

  return (
    <div className="min-h-screen flex" style={{ background: "var(--rs-cream)" }}>

      {/* ══ LEFT PANEL — Visual manifesto ══════════════════════════ */}
      <div
        className="hidden lg:flex flex-col relative overflow-hidden"
        style={{
          width: "52%",
          background: "linear-gradient(150deg, #1A1D18 0%, #233228 40%, #1E2A1F 100%)",
        }}
      >
        {/* Noise overlay */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            backgroundSize: "128px 128px",
          }}
        />

        {/* Ambient glow blobs */}
        <div className="blob" style={{ width:360, height:360, background:"rgba(45,106,79,0.18)", top:"-80px", left:"-80px", animationDelay:"0s" }} />
        <div className="blob" style={{ width:280, height:280, background:"rgba(82,183,136,0.10)", bottom:"5%", right:"10%", animationDelay:"4s" }} />
        <div className="blob" style={{ width:200, height:200, background:"rgba(181,136,62,0.08)", top:"50%", left:"50%", animationDelay:"8s" }} />

        {/* Logo */}
        <div className="relative z-10 p-10">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-[12px] flex items-center justify-center"
              style={{ background:"linear-gradient(135deg,#2D6A4F,#52B788)", boxShadow:"0 6px 20px rgba(45,106,79,0.4)" }}
            >
              <span className="material-symbols-outlined text-white text-[20px]" style={{ fontVariationSettings:"'FILL' 1" }}>commute</span>
            </div>
            <span className="text-2xl font-bold text-white" style={{ fontFamily:"'Playfair Display',serif" }}>RideSync</span>
          </div>
        </div>

        {/* Main copy */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-12 pb-16">
          <div className="animate-fade-up">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] mb-4" style={{ color:"rgba(82,183,136,0.8)" }}>
              Premium Carpooling
            </p>
            <h2
              className="text-5xl font-bold leading-[1.12] text-white mb-6"
              style={{ fontFamily:"'Playfair Display',serif" }}
            >
              Commute<br />
              <em className="not-italic text-gradient-green">smarter.</em><br />
              Together.
            </h2>
            <p className="text-base leading-relaxed max-w-xs" style={{ color:"rgba(255,255,255,0.5)" }}>
              Share rides with verified colleagues. Save money, reduce emissions, and build connections that matter.
            </p>
          </div>

          {/* Floating stat badges */}
          {floatingStats.map((s, i) => (
            <div
              key={s.label}
              className="absolute glass-dark rounded-2xl px-4 py-3 flex items-center gap-3 animate-fade-up"
              style={{
                top: s.top, left: s.left,
                animationDelay: s.delay,
                border: "1px solid rgba(255,255,255,0.08)",
                backdropFilter: "blur(16px)",
                minWidth: "140px",
              }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background:"rgba(45,106,79,0.3)" }}
              >
                <span className="material-symbols-outlined text-[16px]" style={{ color:"#52B788", fontVariationSettings:"'FILL' 1" }}>
                  {s.icon}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-white leading-none">{s.value}</p>
                <p className="text-[10px] mt-0.5" style={{ color:"rgba(255,255,255,0.4)" }}>{s.label}</p>
              </div>
            </div>
          ))}

          {/* Testimonial strip */}
          <div
            className="mt-16 p-5 rounded-2xl"
            style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}
          >
            <div className="flex gap-0.5 mb-3">
              {[1,2,3,4,5].map(i => (
                <span key={i} className="material-symbols-outlined text-[14px]" style={{ color:"#E9C46A", fontVariationSettings:"'FILL' 1" }}>star</span>
              ))}
            </div>
            <p className="text-sm italic leading-relaxed" style={{ color:"rgba(255,255,255,0.6)", fontFamily:"'Playfair Display',serif" }}>
              "Saved ₹2,400 last month and made two great work friends. RideSync changed my commute entirely."
            </p>
            <p className="text-[11px] font-semibold mt-3" style={{ color:"rgba(255,255,255,0.35)" }}>— Priya S., Product Manager</p>
          </div>
        </div>

        {/* Bottom trust bar */}
        <div className="relative z-10 px-12 pb-8">
          <div className="h-px mb-6" style={{ background:"rgba(255,255,255,0.07)" }} />
          <div className="flex items-center gap-6">
            {[["verified_user","Verified Drivers"],["lock","Encrypted Data"],["schedule","On-time Ratings"]].map(([icon, label]) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[13px]" style={{ color:"rgba(82,183,136,0.7)" }}>{icon}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color:"rgba(255,255,255,0.3)" }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ RIGHT PANEL — Auth form ══════════════════════════════════ */}
      <div
        className="flex-1 flex flex-col items-center justify-center px-8 py-12 relative"
        style={{ background:"var(--rs-cream)" }}
      >
        {/* Subtle top-right blob */}
        <div className="blob" style={{ width:300, height:300, background:"rgba(45,106,79,0.07)", top:"-60px", right:"-60px" }} />

        <div className="w-full max-w-[400px] relative z-10 animate-fade-up">

          {/* Mobile-only logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[10px] flex items-center justify-center" style={{ background:"linear-gradient(135deg,#2D6A4F,#52B788)" }}>
                <span className="material-symbols-outlined text-white text-[18px]" style={{ fontVariationSettings:"'FILL' 1" }}>commute</span>
              </div>
              <span className="text-2xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>RideSync</span>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>
              {tab === "signin" ? "Welcome back." : "Join the club."}
            </h2>
            <p className="text-sm mt-2" style={{ color:"var(--rs-muted)" }}>
              {tab === "signin"
                ? "Sign in to continue your premium commute."
                : "Create your account and start saving."}
            </p>
          </div>

          {/* Tab switcher */}
          <div
            className="flex rounded-xl p-1 mb-6"
            style={{ background:"rgba(0,0,0,0.05)" }}
          >
            {["signin","signup"].map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(""); }}
                className="flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all"
                style={
                  tab === t
                    ? { background:"white", color:"var(--rs-dark)", boxShadow:"0 2px 8px rgba(0,0,0,0.08)" }
                    : { color:"var(--rs-muted)" }
                }
              >
                {t === "signin" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div
              className="mb-5 flex items-center gap-2.5 text-sm px-4 py-3 rounded-xl animate-fade-up"
              style={{ background:"rgba(220,53,69,0.07)", border:"1px solid rgba(220,53,69,0.15)", color:"#c0392b" }}
            >
              <span className="material-symbols-outlined text-[18px]">error</span>
              {error}
            </div>
          )}

          {/* ── SIGN IN ──────────────────────────────────────── */}
          {tab === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-4 animate-fade-up">
              <FormField label="Work Email" icon="mail">
                <input
                  className="rs-input"
                  type="email"
                  placeholder="name@company.com"
                  value={siEmail}
                  onChange={e => setSiEmail(e.target.value)}
                  required
                />
              </FormField>

              <FormField label="Password" icon="lock">
                <input
                  className="rs-input"
                  style={{ paddingRight:"3rem" }}
                  type={siShow ? "text" : "password"}
                  placeholder="••••••••"
                  value={siPassword}
                  onChange={e => setSiPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setSiShow(!siShow)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color:"var(--rs-muted)" }}
                >
                  <span className="material-symbols-outlined text-[18px]">{siShow ? "visibility_off" : "visibility"}</span>
                </button>
              </FormField>

              <button
                type="submit"
                disabled={loading}
                className="rs-btn-primary w-full flex items-center justify-center gap-2 py-3.5 mt-2"
                style={{ opacity: loading ? 0.7 : 1 }}
              >
                {loading
                  ? <><span className="material-symbols-outlined text-[18px] animate-spin-slow">progress_activity</span> Signing in…</>
                  : <><span className="material-symbols-outlined text-[18px]">login</span> Sign In</>
                }
              </button>

              <p className="text-center text-xs pt-1" style={{ color:"var(--rs-muted)" }}>
                No account?{" "}
                <button type="button" onClick={() => setTab("signup")} className="font-bold hover:underline" style={{ color:"var(--rs-green)" }}>
                  Create one free
                </button>
              </p>
            </form>
          )}

          {/* ── SIGN UP ──────────────────────────────────────── */}
          {tab === "signup" && (
            <form onSubmit={handleSignUp} className="space-y-4 animate-fade-up">
              <FormField label="Full Name" icon="person">
                <input className="rs-input" type="text" placeholder="Alex Johnson" value={suName} onChange={e => setSuName(e.target.value)} required />
              </FormField>

              <FormField label="Work Email" icon="mail">
                <input className="rs-input" type="email" placeholder="name@company.com" value={suEmail} onChange={e => setSuEmail(e.target.value)} required />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Phone" icon="phone">
                  <input className="rs-input" type="tel" placeholder="+91 98765…" value={suPhone} onChange={e => setSuPhone(e.target.value)} />
                </FormField>
                <FormField label="Company" icon="business">
                  <input className="rs-input" type="text" placeholder="Acme Corp" value={suCompany} onChange={e => setSuCompany(e.target.value)} />
                </FormField>
              </div>

              <FormField label="Job Title" icon="work">
                <input className="rs-input" type="text" placeholder="Software Engineer" value={suTitle} onChange={e => setSuTitle(e.target.value)} />
              </FormField>

              <FormField label="Password" icon="lock">
                <input
                  className="rs-input"
                  style={{ paddingRight:"3rem" }}
                  type={suShow ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  value={suPassword}
                  onChange={e => setSuPassword(e.target.value)}
                  required
                />
                <button type="button" onClick={() => setSuShow(!suShow)} className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{ color:"var(--rs-muted)" }}>
                  <span className="material-symbols-outlined text-[18px]">{suShow ? "visibility_off" : "visibility"}</span>
                </button>
              </FormField>

              <button
                type="submit"
                disabled={loading}
                className="rs-btn-primary w-full flex items-center justify-center gap-2 py-3.5 mt-2"
                style={{ opacity: loading ? 0.7 : 1 }}
              >
                {loading
                  ? <><span className="material-symbols-outlined text-[18px] animate-spin-slow">progress_activity</span> Creating account…</>
                  : <><span className="material-symbols-outlined text-[18px]">rocket_launch</span> Get Started — It's Free</>
                }
              </button>

              <p className="text-center text-xs pt-1" style={{ color:"var(--rs-muted)" }}>
                Already a member?{" "}
                <button type="button" onClick={() => setTab("signin")} className="font-bold hover:underline" style={{ color:"var(--rs-green)" }}>
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Reusable form field wrapper ─────────────────────────────── */
function FormField({ label, icon, children }) {
  return (
    <div>
      <label
        className="block text-[10px] font-bold uppercase tracking-[0.14em] mb-1.5"
        style={{ color:"var(--rs-muted)" }}
      >
        {label}
      </label>
      <div className="relative">
        <span
          className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] pointer-events-none"
          style={{ color:"rgba(107,117,101,0.6)" }}
        >
          {icon}
        </span>
        {children}
      </div>
    </div>
  );
}
