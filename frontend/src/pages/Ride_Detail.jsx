import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc, arrayUnion, increment } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import Layout from "../components/Layout";

export default function Ride_Detail() {
  const { rideId } = useParams();
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();

  const [ride,    setRide]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!rideId) { setLoading(false); return; }
    (async () => {
      try {
        const snap = await getDoc(doc(db, "rides", rideId));
        if (snap.exists()) setRide({ id: snap.id, ...snap.data() });
      } catch(e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [rideId]);

  async function joinRide() {
    if (!ride || ride.seatsAvailable <= 0) return;
    if (ride.passengers?.includes(currentUser.uid)) return;
    setJoining(true);
    try {
      await updateDoc(doc(db, "rides", ride.id), {
        passengers:     arrayUnion(currentUser.uid),
        passengerNames: arrayUnion(userProfile?.displayName ?? currentUser.email),
        seatsAvailable: increment(-1),
      });
      await updateDoc(doc(db, "users", currentUser.uid), { totalRidesAsPassenger: increment(1) });
      setRide(prev => ({
        ...prev,
        seatsAvailable: prev.seatsAvailable - 1,
        passengers:     [...(prev.passengers||[]), currentUser.uid],
        passengerNames: [...(prev.passengerNames||[]), userProfile?.displayName ?? currentUser.email],
      }));
    } catch(e) { console.error(e); }
    finally { setJoining(false); }
  }

  if (loading) return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-[60vh] gap-3">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center animate-float" style={{ background:"rgba(45,106,79,0.08)" }}>
          <span className="material-symbols-outlined text-3xl animate-spin-slow" style={{ color:"var(--rs-green)" }}>progress_activity</span>
        </div>
        <p className="text-sm font-medium" style={{ color:"var(--rs-muted)" }}>Loading ride details…</p>
      </div>
    </Layout>
  );

  if (!ride) return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center">
        <span className="material-symbols-outlined text-6xl" style={{ color:"rgba(0,0,0,0.1)" }}>search_off</span>
        <p className="text-base font-semibold" style={{ color:"var(--rs-dark)" }}>Ride not found.</p>
        <Link to="/Dashboard"><button className="rs-btn-primary text-sm px-5 py-2.5">Back to Dashboard</button></Link>
      </div>
    </Layout>
  );

  const driverInitials = (ride.driverName ?? "Driver").split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2);
  const isDriver = ride.driverId === currentUser.uid;
  const isJoined = ride.passengers?.includes(currentUser.uid);
  const statusCfg = {
    upcoming:  { bg:"rgba(45,106,79,0.1)", color:"var(--rs-green)", label:"Upcoming" },
    active:    { bg:"rgba(45,106,79,0.1)", color:"var(--rs-green)", label:"Active" },
    completed: { bg:"rgba(0,0,0,0.05)",    color:"var(--rs-muted)", label:"Completed" },
    cancelled: { bg:"rgba(220,53,69,0.08)",color:"#c0392b",         label:"Cancelled" },
  }[ride.status] ?? { bg:"rgba(0,0,0,0.05)", color:"var(--rs-muted)", label: ride.status };

  const from = ride.pickupAreaName ?? ride.from ?? "?";
  const to   = ride.destination    ?? ride.to   ?? "?";

  return (
    <Layout>
      <main className="p-8 max-w-6xl mx-auto">

        {/* Back link */}
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm font-semibold mb-6 animate-fade-up transition-all"
          style={{ color:"var(--rs-muted)" }}
          onMouseEnter={e => e.currentTarget.style.color="var(--rs-dark)"}
          onMouseLeave={e => e.currentTarget.style.color="var(--rs-muted)"}
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
        </button>

        <div className="grid grid-cols-12 gap-6">

          {/* ── LEFT: Route + Itinerary ─────────────────────────── */}
          <div className="col-span-12 lg:col-span-8 space-y-5">

            {/* Route card */}
            <div className="rs-card p-8 animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)" }}>
              <div className="flex items-start justify-between mb-6">
                <div>
                  <span className="rs-badge" style={{ background: statusCfg.bg, color: statusCfg.color }}>
                    ● {statusCfg.label}
                  </span>
                  <h2 className="text-2xl font-bold mt-3" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>
                    {from} → {to}
                  </h2>
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-4 gap-3 mb-6">
                {[
                  { label:"Departure", value: ride.departureTime,           icon:"schedule" },
                  { label:"Date",      value: ride.date,                    icon:"calendar_today" },
                  { label:"Seats Left",value: `${ride.seatsAvailable ?? 0} / ${ride.seats ?? "?"}`, icon:"event_seat" },
                  { label:"Price",     value: `₹${ride.pricePerSeat ?? 0}`, icon:"payments" },
                ].map(({ label, value, icon }) => (
                  <div key={label} className="p-4 rounded-2xl" style={{ background:"rgba(0,0,0,0.03)", border:"1px solid var(--rs-border-light)" }}>
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="material-symbols-outlined text-[14px]" style={{ color:"var(--rs-green)" }}>{icon}</span>
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em]" style={{ color:"var(--rs-muted)" }}>{label}</p>
                    </div>
                    <p className="text-base font-bold" style={{ color:"var(--rs-dark)" }}>{value}</p>
                  </div>
                ))}
              </div>

              {/* Preferences */}
              {ride.preferences?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] mb-2" style={{ color:"var(--rs-muted)" }}>Preferences</p>
                  <div className="flex flex-wrap gap-2">
                    {ride.preferences.map(p => (
                      <span key={p} className="rs-badge rs-badge-green">{p}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Itinerary card */}
            <div className="rs-card p-8 animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)", animationDelay:"80ms" }}>
              <h3 className="text-lg font-bold mb-6" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>Itinerary</h3>
              <div className="flex gap-5">
                {/* Journey line */}
                <div className="flex flex-col items-center pt-1 gap-0">
                  <div className="journey-dot-from" />
                  <div className="journey-line" style={{ minHeight:48 }} />
                  <div className="journey-dot-to" />
                </div>
                <div className="flex flex-col gap-8">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] mb-0.5" style={{ color:"var(--rs-muted)" }}>Pickup</p>
                    <p className="font-bold" style={{ color:"var(--rs-dark)" }}>{from}</p>
                    <p className="text-sm mt-0.5" style={{ color:"var(--rs-muted)" }}>{ride.departureTime}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] mb-0.5" style={{ color:"var(--rs-muted)" }}>Drop-off</p>
                    <p className="font-bold" style={{ color:"var(--rs-dark)" }}>{to}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT: Driver + Passengers + CTA ───────────────── */}
          <div className="col-span-12 lg:col-span-4 space-y-5">

            {/* Driver card */}
            <div className="rs-card p-6 animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)", animationDelay:"160ms" }}>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] mb-4" style={{ color:"var(--rs-muted)" }}>
                {isDriver ? "Your Ride" : "Driver"}
              </p>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold"
                  style={{ background:"linear-gradient(135deg,#2D6A4F,#52B788)", color:"white" }}>
                  {driverInitials}
                </div>
                <div>
                  <p className="font-bold" style={{ color:"var(--rs-dark)" }}>{ride.driverName ?? "Driver"}</p>
                  {isDriver && (
                    <span className="rs-badge rs-badge-green mt-1" style={{ fontSize:"9px" }}>You</span>
                  )}
                </div>
              </div>
            </div>

            {/* Passengers */}
            <div className="rs-card p-6 animate-fade-up" style={{ borderRadius:"var(--rs-radius-lg)", animationDelay:"220ms" }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold" style={{ color:"var(--rs-dark)" }}>Passengers</h3>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full" style={{ background:"rgba(0,0,0,0.05)", color:"var(--rs-muted)" }}>
                  {ride.passengerNames?.length ?? 0} / {ride.seats ?? "?"}
                </span>
              </div>

              {/* Seat fill bar */}
              <div className="h-1.5 rounded-full mb-4 overflow-hidden" style={{ background:"rgba(0,0,0,0.06)" }}>
                <div className="h-full rounded-full"
                  style={{ width:`${((ride.passengerNames?.length ?? 0) / (ride.seats ?? 1)) * 100}%`, background:"var(--rs-green-mid)" }} />
              </div>

              {ride.passengerNames?.length > 0 ? (
                <div className="space-y-2.5">
                  {ride.passengerNames.map((n, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background:"rgba(45,106,79,0.08)", color:"var(--rs-green)" }}>
                        {n.split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2)}
                      </div>
                      <span className="text-sm font-medium" style={{ color:"var(--rs-dark)" }}>{n}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-center py-3" style={{ color:"var(--rs-muted)" }}>No passengers yet.</p>
              )}
            </div>

            {/* CTA card */}
            <div className="animate-fade-up rounded-[var(--rs-radius-lg)] p-6 overflow-hidden relative"
              style={{ background:"linear-gradient(135deg,#2D6A4F,#1A3D2B)", animationDelay:"280ms" }}>
              <div className="blob" style={{ width:160, height:160, background:"rgba(82,183,136,0.15)", top:"-40px", right:"-40px" }} />
              <div className="relative z-10">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color:"rgba(255,255,255,0.5)" }}>Price per Seat</p>
                <p className="text-4xl font-bold text-white mb-6 counter-number">₹{ride.pricePerSeat ?? 0}</p>

                {isDriver ? (
                  <div className="flex items-center justify-center gap-2 text-sm font-bold py-3 rounded-xl"
                    style={{ background:"rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.7)" }}>
                    <span className="material-symbols-outlined text-[16px]">directions_car</span> This is your ride
                  </div>
                ) : isJoined ? (
                  <div className="flex items-center justify-center gap-2 text-sm font-bold py-3 rounded-xl"
                    style={{ background:"rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.8)" }}>
                    <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings:"'FILL' 1" }}>check_circle</span>
                    You've joined this ride
                  </div>
                ) : (
                  <button onClick={joinRide} disabled={joining || (ride.seatsAvailable ?? 0) <= 0}
                    className="w-full py-3.5 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                    style={{ background:"white", color:"var(--rs-green)", opacity: (joining || (ride.seatsAvailable ?? 0) <= 0) ? 0.6 : 1 }}>
                    {joining
                      ? <><span className="material-symbols-outlined text-[16px] animate-spin-slow">progress_activity</span>Joining…</>
                      : <><span className="material-symbols-outlined text-[16px]">person_add</span>Request to Join</>
                    }
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      </main>
    </Layout>
  );
}
