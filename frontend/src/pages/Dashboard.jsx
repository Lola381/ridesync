import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { collection, query, where, orderBy, getDocs, limit } from "firebase/firestore";
import { ref, onValue } from "firebase/database";
import { db, rtdb } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import Layout from "../components/Layout";

function useCountUp(target, duration = 1000) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const num = parseFloat(target);
    if (isNaN(num) || num === 0) return;
    let start = 0;
    const step = num / (duration / 16);
    const t = setInterval(() => {
      start += step;
      if (start >= num) { setCount(num); clearInterval(t); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(t);
  }, [target]);
  return count;
}

function StatCard({ label, value, sub, icon, accent, delay }) {
  const num = typeof value === "number" ? value : parseFloat(value);
  const animated = useCountUp(isNaN(num) ? 0 : num);
  const display  = isNaN(num) ? value : (Number.isInteger(num) ? animated : num);
  return (
    <div className="rs-card p-6 animate-fade-up flex flex-col gap-3" style={{
      animationDelay: delay,
      background: accent ? "linear-gradient(135deg,#2D6A4F,#40916C)" : "white",
    }}>
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: accent ? "rgba(255,255,255,0.55)" : "var(--rs-muted)" }}>
          {label}
        </p>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: accent ? "rgba(255,255,255,0.12)" : "rgba(45,106,79,0.08)" }}>
          <span className="material-symbols-outlined text-[19px]" style={{ color: accent ? "rgba(255,255,255,0.85)" : "var(--rs-green)", fontVariationSettings:"'FILL' 1" }}>{icon}</span>
        </div>
      </div>
      <span className="text-4xl font-bold counter-number" style={{ color: accent ? "white" : "var(--rs-dark)" }}>{display}</span>
      <p className="text-xs" style={{ color: accent ? "rgba(255,255,255,0.5)" : "var(--rs-muted)" }}>{sub}</p>
      {accent && (
        <div className="flex gap-0.5">
          {[1,2,3,4,5].map(i => <span key={i} className="material-symbols-outlined text-[13px]" style={{ color:"#E9C46A", fontVariationSettings:"'FILL' 1" }}>star</span>)}
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { currentUser, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [activeRide,  setActiveRide]  = useState(null);
  const [recentRides, setRecentRides] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [now,         setNow]         = useState(new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);

  useEffect(() => {
    if (!currentUser) return;
    const r = ref(rtdb, `active_rides/${currentUser.uid}`);
    const unsub = onValue(r, snap => {
      if (snap.exists()) {
        const d = snap.val();
        setActiveRide(d.expiresAt > Date.now() ? d : null);
      } else setActiveRide(null);
    });
    return () => unsub();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db,"rides"), where("postedBy","==",currentUser.uid), orderBy("createdAt","desc"), limit(5)));
        setRecentRides(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch(e){ console.error(e); } finally { setLoading(false); }
    })();
  }, [currentUser]);

  const greeting = (() => { const h = now.getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; })();

  const formatDate = ts => {
    if (!ts) return "—";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString("en-IN", { day:"numeric", month:"short" });
  };

  const statusCls = { upcoming:"rs-badge rs-badge-green", active:"rs-badge rs-badge-green", completed:"rs-badge rs-badge-muted", cancelled:"rs-badge rs-badge-red" };

  return (
    <Layout>
      <main className="p-8 max-w-7xl">

        {/* Welcome Header */}
        <div className="mb-8 flex items-center justify-between animate-fade-up">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color:"var(--rs-muted)" }}>{greeting}</p>
            <h2 className="text-3xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>
              {userProfile?.displayName ?? "…"}
            </h2>
            {userProfile?.company && (
              <p className="text-sm mt-0.5" style={{ color:"var(--rs-muted)" }}>{userProfile.jobTitle} · {userProfile.company}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-sm" style={{ background:"white", border:"1px solid var(--rs-border)", color:"var(--rs-muted)" }}>
              <span className="material-symbols-outlined text-[16px]" style={{ color:"var(--rs-green)" }}>calendar_today</span>
              {now.toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short" })}
            </div>
            <button onClick={() => logout().then(() => navigate("/"))}
              className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl transition-all"
              style={{ color:"var(--rs-muted)", border:"1px solid var(--rs-border)" }}
              onMouseEnter={e => Object.assign(e.currentTarget.style, { color:"#c0392b", background:"rgba(220,53,69,0.05)", borderColor:"rgba(220,53,69,0.2)" })}
              onMouseLeave={e => Object.assign(e.currentTarget.style, { color:"var(--rs-muted)", background:"transparent", borderColor:"var(--rs-border)" })}
            >
              <span className="material-symbols-outlined text-[17px]">logout</span> Sign out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">

          {/* Stat Cards */}
          <div className="col-span-12 lg:col-span-8 grid grid-cols-3 gap-5">
            <StatCard label="Rides as Driver"  value={userProfile?.totalRidesAsDriver    ?? 0} sub="Trips offered"   icon="directions_car"    delay="0ms" />
            <StatCard label="Rides Taken"       value={userProfile?.totalRidesAsPassenger ?? 0} sub="As passenger"   icon="person_pin_circle" delay="80ms" />
            <StatCard label="Your Rating"       value={userProfile?.rating?.toFixed(1)    ?? "5.0"} sub="Peer score" icon="star" accent delay="160ms" />
          </div>

          {/* Active Ride Card */}
          <div className="col-span-12 lg:col-span-4 animate-fade-up" style={{ animationDelay:"240ms" }}>
            <div className="rs-card p-7 h-full flex flex-col" style={{ borderRadius:"var(--rs-radius-lg)" }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <span className={`rs-badge ${activeRide ? "rs-badge-green" : "rs-badge-muted"}`}>{activeRide ? "● Active" : "No Ride"}</span>
                  <h3 className="text-lg font-bold mt-2" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>
                    {activeRide ? activeRide.to : "Ready to ride?"}
                  </h3>
                </div>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background:"linear-gradient(135deg,#2D6A4F,#52B788)", boxShadow:"0 6px 20px rgba(45,106,79,0.3)" }}>
                  <span className="material-symbols-outlined text-white" style={{ fontVariationSettings:"'FILL' 1" }}>commute</span>
                </div>
              </div>

              {activeRide ? (
                <div className="flex-1 space-y-4">
                  <div className="flex items-stretch gap-4">
                    <div className="flex flex-col items-center gap-1 pt-0.5">
                      <div className="journey-dot-from" />
                      <div className="journey-line" style={{ minHeight:28 }} />
                      <div className="journey-dot-to" />
                    </div>
                    <div className="flex flex-col gap-3 flex-1">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color:"var(--rs-muted)" }}>Pickup</p>
                        <p className="text-sm font-semibold" style={{ color:"var(--rs-dark)" }}>{activeRide.from} · {activeRide.departureTime}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color:"var(--rs-muted)" }}>Drop-off</p>
                        <p className="text-sm font-semibold" style={{ color:"var(--rs-dark)" }}>{activeRide.to}</p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[["Date", activeRide.date],["Seats", activeRide.seatsAvailable]].map(([l,v]) => (
                      <div key={l} className="p-3 rounded-xl" style={{ background:"rgba(0,0,0,0.03)" }}>
                        <p className="text-[9px] font-bold uppercase tracking-widest mb-0.5" style={{ color:"var(--rs-muted)" }}>{l}</p>
                        <p className="text-sm font-bold" style={{ color:"var(--rs-dark)" }}>{v}</p>
                      </div>
                    ))}
                  </div>
                  <Link to={`/Ride_Detail/${activeRide.rideId}`}>
                    <button className="rs-btn-primary w-full flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[16px]">open_in_new</span> View Details
                    </button>
                  </Link>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center animate-float" style={{ background:"rgba(45,106,79,0.07)" }}>
                    <span className="material-symbols-outlined text-3xl" style={{ color:"rgba(45,106,79,0.3)" }}>directions_car</span>
                  </div>
                  <p className="text-sm" style={{ color:"var(--rs-muted)" }}>No upcoming ride.<br/>Post one to get started.</p>
                  <Link to="/Post_a_Ride"><button className="rs-btn-primary text-sm px-5 py-2.5">Post a Ride</button></Link>
                </div>
              )}
            </div>
          </div>

          {/* Recent Rides */}
          <div className="col-span-12 animate-fade-up" style={{ animationDelay:"320ms" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>Recent Rides</h3>
              <Link to="/My_Rides" className="flex items-center gap-1.5 text-sm font-bold" style={{ color:"var(--rs-green)" }}>
                View all <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className="bg-white rounded-[18px] px-6 py-5 flex items-center gap-4 border" style={{ borderColor:"var(--rs-border)" }}>
                    <div className="skeleton w-10 h-10 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-48 rounded" /><div className="skeleton h-2.5 w-32 rounded" /></div>
                    <div className="skeleton h-5 w-16 rounded-full" />
                    <div className="skeleton h-4 w-12 rounded" />
                  </div>
                ))}
              </div>
            ) : recentRides.length === 0 ? (
              <div className="rs-card p-10 text-center" style={{ borderStyle:"dashed", borderWidth:2, borderColor:"rgba(0,0,0,0.08)", boxShadow:"none" }}>
                <span className="material-symbols-outlined text-5xl" style={{ color:"rgba(0,0,0,0.1)" }}>history</span>
                <p className="text-sm mt-2" style={{ color:"var(--rs-muted)" }}>No rides yet. Post your first ride!</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-5 px-6 py-1 text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color:"var(--rs-muted)" }}>
                  <div className="col-span-2">Route</div><div>Date</div><div>Status</div><div className="text-right">Fare/seat</div>
                </div>
                {recentRides.map(ride => (
                  <Link key={ride.id} to={`/Ride_Detail/${ride.id}`}>
                    <div className="rs-card grid grid-cols-5 items-center px-6 py-5 cursor-pointer">
                      <div className="col-span-2 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background:"rgba(45,106,79,0.08)", color:"var(--rs-green)" }}>
                          <span className="material-symbols-outlined text-[18px]">route</span>
                        </div>
                        <div>
                          <p className="font-bold text-sm" style={{ color:"var(--rs-dark)" }}>{ride.pickupAreaName ?? ride.from ?? "?"} → {ride.destination ?? ride.to ?? "?"}</p>
                          <p className="text-xs" style={{ color:"var(--rs-muted)" }}>{ride.departureTime}</p>
                        </div>
                      </div>
                      <div className="text-sm" style={{ color:"var(--rs-muted)" }}>{formatDate(ride.createdAt)}</div>
                      <div><span className={statusCls[ride.status] ?? "rs-badge rs-badge-muted"}>{ride.status}</span></div>
                      <div className="text-right font-bold text-sm" style={{ color:"var(--rs-dark)" }}>₹{ride.pricePerSeat}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* AI Match Banner */}
          <div className="col-span-12 animate-fade-up" style={{ animationDelay:"400ms" }}>
            <Link to="/AI_Match">
              <div className="p-8 rounded-[var(--rs-radius-lg)] flex items-center gap-8 relative overflow-hidden cursor-pointer group"
                style={{ background:"linear-gradient(120deg,#1A1D18 0%,#2D3128 60%,#1E2A1F 100%)", border:"1px solid rgba(255,255,255,0.07)" }}>
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
                  style={{ background:"linear-gradient(120deg,rgba(45,106,79,0.12) 0%,rgba(82,183,136,0.06) 100%)" }} />
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 animate-float"
                  style={{ background:"rgba(82,183,136,0.12)", border:"1px solid rgba(82,183,136,0.2)" }}>
                  <span className="material-symbols-outlined text-[32px]" style={{ color:"#52B788" }}>psychology</span>
                </div>
                <div className="flex-1 relative z-10">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color:"rgba(82,183,136,0.7)" }}>AI-Powered</p>
                  <h4 className="text-xl font-bold text-white mb-1.5" style={{ fontFamily:"'Playfair Display',serif" }}>Route Intelligence</h4>
                  <p className="text-sm" style={{ color:"rgba(255,255,255,0.4)" }}>Smart matching to find the best carpool partners for your commute.</p>
                </div>
                <span className="flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-xl shrink-0 relative z-10"
                  style={{ background:"rgba(82,183,136,0.12)", color:"#52B788", border:"1px solid rgba(82,183,136,0.2)" }}>
                  Try AI Match <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </span>
              </div>
            </Link>
          </div>

        </div>
      </main>

      <Link to="/Post_a_Ride">
        <button className="fixed bottom-10 right-10 w-14 h-14 text-white rounded-full flex items-center justify-center z-40 transition-all hover:scale-110 active:scale-95"
          style={{ background:"linear-gradient(135deg,#2D6A4F,#52B788)", boxShadow:"0 12px 40px rgba(45,106,79,0.4)" }}>
          <span className="material-symbols-outlined text-2xl">add</span>
        </button>
      </Link>
    </Layout>
  );
}
