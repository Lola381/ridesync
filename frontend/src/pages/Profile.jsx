import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import Layout from "../components/Layout";

function useCountUp(target) {
  const [count, setCount] = useState(0);
  useState(() => {
    const num = parseFloat(target);
    if (isNaN(num) || num === 0) return;
    let start = 0;
    const step = num / 60;
    const t = setInterval(() => {
      start += step;
      if (start >= num) { setCount(num); clearInterval(t); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(t);
  });
  return count;
}

const inputCls = "w-full py-3 px-4 rounded-[var(--rs-radius-sm)] text-sm font-medium outline-none transition-all";

export default function Profile() {
  const { currentUser, userProfile, fetchProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState("");

  const f = field => userProfile?.[field] ?? "";

  const [form, setForm] = useState({
    displayName: f("displayName"),
    phone:       f("phone"),
    company:     f("company"),
    jobTitle:    f("jobTitle"),
    bio:         f("bio"),
  });

  const initials = f("displayName")
    ? f("displayName").split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  const driverPct    = Math.min(((userProfile?.totalRidesAsDriver    ?? 0) / 50) * 100, 100);
  const passengerPct = Math.min(((userProfile?.totalRidesAsPassenger ?? 0) / 50) * 100, 100);

  async function save(e) {
    e.preventDefault();
    setSaving(true); setMsg("");
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        displayName: form.displayName.trim(),
        phone:       form.phone.trim(),
        company:     form.company.trim(),
        jobTitle:    form.jobTitle.trim(),
        bio:         form.bio.trim(),
      });
      await fetchProfile(currentUser.uid);
      setMsg("Profile updated!");
      setEditing(false);
    } catch { setMsg("Error saving. Please try again."); }
    finally { setSaving(false); }
  }

  function startEdit() {
    setForm({ displayName:f("displayName"), phone:f("phone"), company:f("company"), jobTitle:f("jobTitle"), bio:f("bio") });
    setEditing(true); setMsg("");
  }

  return (
    <Layout>
      <main className="p-8 max-w-4xl mx-auto">

        {/* Toast */}
        {msg && (
          <div className="mb-6 flex items-center gap-2.5 text-sm px-4 py-3 rounded-xl animate-fade-up"
            style={ msg.includes("Error")
              ? { background:"rgba(220,53,69,0.07)", border:"1px solid rgba(220,53,69,0.15)", color:"#c0392b" }
              : { background:"rgba(45,106,79,0.08)", border:"1px solid rgba(45,106,79,0.2)",  color:"var(--rs-green)" }
            }>
            <span className="material-symbols-outlined text-[18px]">{msg.includes("Error") ? "error" : "check_circle"}</span>
            {msg}
          </div>
        )}

        {/* ── Hero Card ──────────────────────────────────────────── */}
        <div className="relative mb-6 overflow-hidden animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)" }}>
          {/* Gradient header band */}
          <div className="h-28 relative" style={{ background:"linear-gradient(120deg,#1A1D18 0%,#2D3128 50%,#1E2A1F 100%)" }}>
            {/* Blobs */}
            <div className="blob" style={{ width:200,height:200,background:"rgba(45,106,79,0.25)",top:"-60px",left:"-40px" }} />
            <div className="blob" style={{ width:160,height:160,background:"rgba(82,183,136,0.15)",bottom:"-40px",right:"10%",animationDelay:"3s" }} />
            {/* Pattern dots */}
            <div className="absolute inset-0 opacity-[0.04]"
              style={{ backgroundImage:"radial-gradient(circle,white 1px,transparent 1px)", backgroundSize:"24px 24px" }} />
          </div>

          {/* White content area */}
          <div className="bg-white px-8 pb-8 border border-t-0" style={{ border:"1px solid var(--rs-border)", borderTop:"none" }}>
            <div className="flex items-end justify-between" style={{ marginTop:"-36px" }}>
              {/* Avatar */}
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-bold border-4 border-white"
                  style={{ background:"linear-gradient(135deg,#2D6A4F,#52B788)", color:"white", boxShadow:"0 8px 24px rgba(45,106,79,0.35)" }}>
                  {initials}
                </div>
                {/* Online dot */}
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white animate-status-blink"
                  style={{ background:"#52B788" }} />
              </div>

              {/* Action buttons */}
              {!editing && (
                <div className="flex gap-2 mt-4">
                  <button onClick={startEdit}
                    className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl transition-all"
                    style={{ background:"rgba(45,106,79,0.08)", color:"var(--rs-green)", border:"1px solid rgba(45,106,79,0.15)" }}
                    onMouseEnter={e => e.currentTarget.style.background="rgba(45,106,79,0.14)"}
                    onMouseLeave={e => e.currentTarget.style.background="rgba(45,106,79,0.08)"}
                  >
                    <span className="material-symbols-outlined text-[17px]">edit</span> Edit Profile
                  </button>
                  <button
                    onClick={async () => { try { await logout(); } catch { setMsg("Error logging out."); } }}
                    className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl transition-all"
                    style={{ background:"rgba(220,53,69,0.07)", color:"#c0392b", border:"1px solid rgba(220,53,69,0.15)" }}
                    onMouseEnter={e => e.currentTarget.style.background="rgba(220,53,69,0.12)"}
                    onMouseLeave={e => e.currentTarget.style.background="rgba(220,53,69,0.07)"}
                  >
                    <span className="material-symbols-outlined text-[17px]">logout</span> Logout
                  </button>
                </div>
              )}
            </div>

            {/* Name + title */}
            <div className="mt-4">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-2xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>
                  {f("displayName") || "—"}
                </h2>
                {/* Verified stamp */}
                <span className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full"
                  style={{ background:"rgba(45,106,79,0.1)", color:"var(--rs-green)", border:"1px solid rgba(45,106,79,0.2)" }}>
                  <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings:"'FILL' 1" }}>verified</span>
                  Verified Member
                </span>
                {/* Rating */}
                <span className="flex items-center gap-1 text-xs font-bold" style={{ color:"var(--rs-muted)" }}>
                  <span className="material-symbols-outlined text-[14px]" style={{ color:"#E9C46A", fontVariationSettings:"'FILL' 1" }}>star</span>
                  {userProfile?.rating?.toFixed(1) ?? "5.0"}
                </span>
              </div>
              <p className="text-sm mt-0.5" style={{ color:"var(--rs-muted)" }}>
                {f("jobTitle")}{f("company") ? ` · ${f("company")}` : ""}
              </p>
              <p className="text-xs mt-0.5" style={{ color:"rgba(107,117,101,0.6)" }}>{currentUser?.email}</p>
              {f("bio") && !editing && (
                <p className="mt-4 text-sm leading-relaxed max-w-lg" style={{ color:"var(--rs-muted)", borderTop:"1px solid var(--rs-border)", paddingTop:"1rem" }}>
                  {f("bio")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── Edit Form ────────────────────────────────────────────── */}
        {editing && (
          <form onSubmit={save} className="rs-card p-8 mb-6 animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)" }}>
            <h3 className="text-lg font-bold mb-6" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>Edit Profile</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label:"Full Name",  field:"displayName", type:"text",  placeholder:"Alex Johnson" },
                { label:"Phone",      field:"phone",       type:"tel",   placeholder:"+91 98765…" },
                { label:"Company",    field:"company",     type:"text",  placeholder:"Acme Corp" },
                { label:"Job Title",  field:"jobTitle",    type:"text",  placeholder:"Software Engineer" },
              ].map(({ label, field, type, placeholder }) => (
                <div key={field}>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.14em] mb-1.5" style={{ color:"var(--rs-muted)" }}>{label}</label>
                  <input
                    className={inputCls}
                    style={{ background:"rgba(0,0,0,0.03)", border:"1px solid var(--rs-border)" }}
                    onFocus={e => { e.currentTarget.style.borderColor="rgba(45,106,79,0.4)"; e.currentTarget.style.background="white"; e.currentTarget.style.boxShadow="0 0 0 3px rgba(45,106,79,0.08)"; }}
                    onBlur={e  => { e.currentTarget.style.borderColor="var(--rs-border)"; e.currentTarget.style.background="rgba(0,0,0,0.03)"; e.currentTarget.style.boxShadow="none"; }}
                    type={type} placeholder={placeholder}
                    value={form[field]} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))}
                    {...(field === "displayName" ? { required:true } : {})}
                  />
                </div>
              ))}
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-[0.14em] mb-1.5" style={{ color:"var(--rs-muted)" }}>Bio</label>
                <textarea
                  className={inputCls + " resize-none"}
                  style={{ background:"rgba(0,0,0,0.03)", border:"1px solid var(--rs-border)" }}
                  onFocus={e => { e.currentTarget.style.borderColor="rgba(45,106,79,0.4)"; e.currentTarget.style.background="white"; e.currentTarget.style.boxShadow="0 0 0 3px rgba(45,106,79,0.08)"; }}
                  onBlur={e  => { e.currentTarget.style.borderColor="var(--rs-border)"; e.currentTarget.style.background="rgba(0,0,0,0.03)"; e.currentTarget.style.boxShadow="none"; }}
                  rows={3} placeholder="Tell other commuters about yourself…"
                  value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button type="submit" disabled={saving} className="rs-btn-primary flex items-center gap-2" style={{ opacity: saving ? 0.7 : 1 }}>
                {saving ? <><span className="material-symbols-outlined text-[16px] animate-spin-slow">progress_activity</span>Saving…</> : <><span className="material-symbols-outlined text-[16px]">save</span>Save Changes</>}
              </button>
              <button type="button" onClick={() => setEditing(false)}
                className="text-sm font-semibold px-6 py-2.5 rounded-xl transition-all"
                style={{ color:"var(--rs-muted)" }}
                onMouseEnter={e => e.currentTarget.style.background="rgba(0,0,0,0.05)"}
                onMouseLeave={e => e.currentTarget.style.background="transparent"}
              >Cancel</button>
            </div>
          </form>
        )}

        {/* ── Stats with progress bars ─────────────────────────────── */}
        <div className="grid grid-cols-3 gap-4 mb-6 animate-fade-up" style={{ animationDelay:"120ms" }}>
          {[
            { label:"Rides as Driver",    value: userProfile?.totalRidesAsDriver    ?? 0, pct: driverPct,    icon:"directions_car",    accent:true  },
            { label:"Rides as Passenger", value: userProfile?.totalRidesAsPassenger ?? 0, pct: passengerPct, icon:"person_pin_circle",  accent:false },
            { label:"Rating",             value: (userProfile?.rating ?? 5.0).toFixed(1), pct: ((userProfile?.rating ?? 5) / 5) * 100, icon:"star", accent:false, gold:true },
          ].map(({ label, value, pct, icon, accent, gold }) => (
            <div key={label} className="rs-card p-6 text-center flex flex-col items-center gap-3"
              style={{ background: accent ? "linear-gradient(135deg,#2D6A4F,#40916C)" : "white" }}>
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: accent ? "rgba(255,255,255,0.12)" : "rgba(45,106,79,0.08)" }}>
                <span className="material-symbols-outlined text-[22px]" style={{ color: accent ? "white" : gold ? "#E9C46A" : "var(--rs-green)", fontVariationSettings:"'FILL' 1" }}>{icon}</span>
              </div>
              <p className="text-3xl font-bold counter-number" style={{ color: accent ? "white" : "var(--rs-dark)" }}>{value}</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: accent ? "rgba(255,255,255,0.55)" : "var(--rs-muted)" }}>{label}</p>
              {/* Progress bar */}
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: accent ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.06)" }}>
                <div className="h-full rounded-full"
                  style={{
                    width:`${pct}%`,
                    background: accent ? "rgba(255,255,255,0.6)" : gold ? "#E9C46A" : "var(--rs-green-mid)",
                    transition:"width 1s ease",
                  }} />
              </div>
            </div>
          ))}
        </div>

        {/* ── Contact & Details ────────────────────────────────────── */}
        <div className="rs-card p-8 animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)", animationDelay:"200ms" }}>
          <h3 className="text-base font-bold mb-5" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>Contact & Details</h3>
          <div className="space-y-1">
            {[
              { icon:"mail",     label:"Email",   value: currentUser?.email },
              { icon:"phone",    label:"Phone",   value: f("phone")    || "Not set" },
              { icon:"business", label:"Company", value: f("company")  || "Not set" },
              { icon:"work",     label:"Title",   value: f("jobTitle") || "Not set" },
            ].map(({ icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 py-3.5 border-b last:border-0" style={{ borderColor:"var(--rs-border-light)" }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background:"rgba(0,0,0,0.04)" }}>
                  <span className="material-symbols-outlined text-[18px]" style={{ color:"var(--rs-muted)" }}>{icon}</span>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color:"var(--rs-muted)" }}>{label}</p>
                  <p className="text-sm font-semibold mt-0.5" style={{ color: value === "Not set" ? "rgba(107,117,101,0.5)" : "var(--rs-dark)" }}>{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>
    </Layout>
  );
}
