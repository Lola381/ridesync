import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import Layout from "../components/Layout";
import { subscribeToRides } from "../logic/findRides";
import { joinRide as joinRideLogic } from "../logic/joinRide";
import { useApp } from "../context/AppContext";

export default function Find_a_Ride() {
  const { currentUser, userProfile } = useAuth();
  const { userCoords } = useApp();
  const [rides,   setRides]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(null);
  const [joinError, setJoinError] = useState("");
  const [search,  setSearch]  = useState("");
  const [radiusFilterEnabled, setRadiusFilterEnabled] = useState(false);
  const [maxRadius, setMaxRadius] = useState(10);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    const latToUse = radiusFilterEnabled ? (userCoords?.lat ?? null) : null;
    const lngToUse = radiusFilterEnabled ? (userCoords?.lng ?? null) : null;
    const unsub = subscribeToRides(
      currentUser.uid, latToUse, lngToUse,
      radiusFilterEnabled ? { maxPickupDistance: maxRadius, ignoreDirectionality: true } : {},
      results => { setRides(results); setLoading(false); }
    );
    return () => unsub();
  }, [currentUser, userCoords, radiusFilterEnabled, maxRadius]);

  async function handleJoin(ride) {
    if ((ride.seatsLeft ?? 0) <= 0) return;
    if ((ride.joinedMembers ?? []).includes(currentUser.uid)) return;
    setJoining(ride.id); setJoinError("");
    const result = await joinRideLogic(currentUser.uid, ride.id, userProfile, {
      distanceKm: ride.distanceKm ?? 0, detourKm: ride.detourKm ?? 0,
    });
    if (!result.success) setJoinError(result.error ?? "Could not join ride.");
    setJoining(null);
  }

  const formatTime = ts => {
    if (!ts) return "—";
    if (typeof ts === "string") return ts;
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });
  };

  const filtered = rides.filter(r =>
    !search.trim() ||
    (r.pickupAreaName ?? r.from ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (r.destination    ?? r.to   ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (r.posterName     ?? r.driverName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <main className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-6 animate-fade-up">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color:"var(--rs-muted)" }}>Explore</p>
          <h2 className="text-3xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>
            Find a Ride
          </h2>
        </div>

        {/* Search + Filter bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 animate-fade-up" style={{ animationDelay:"80ms" }}>
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[18px] pointer-events-none" style={{ color:"var(--rs-muted)" }}>search</span>
            <input
              className="w-full py-3.5 pl-11 pr-4 rounded-[var(--rs-radius-sm)] text-sm font-medium transition-all outline-none"
              style={{
                background:"white", border:"1px solid var(--rs-border)",
                boxShadow:"var(--rs-shadow-sm)", color:"var(--rs-dark)",
              }}
              onFocus={e => { e.currentTarget.style.borderColor="rgba(45,106,79,0.4)"; e.currentTarget.style.boxShadow="0 0 0 3px rgba(45,106,79,0.1)"; }}
              onBlur={e  => { e.currentTarget.style.borderColor="var(--rs-border)"; e.currentTarget.style.boxShadow="var(--rs-shadow-sm)"; }}
              placeholder="Search by location or driver…"
              value={search} onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Distance filter */}
          <div className="bg-white px-5 py-3 rounded-[var(--rs-radius-sm)] border flex flex-col justify-center min-w-[260px]"
            style={{ border:"1px solid var(--rs-border)", boxShadow:"var(--rs-shadow-sm)" }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]" style={{ color:"var(--rs-green)" }}>radar</span>
                <span className="text-xs font-bold" style={{ color:"var(--rs-dark)" }}>Distance Filter</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" checked={radiusFilterEnabled} onChange={e => setRadiusFilterEnabled(e.target.checked)} />
                <div className="w-9 h-5 bg-zinc-200 rounded-full peer peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
              </label>
            </div>
            {radiusFilterEnabled && (
              <div className="mt-2.5 pt-2.5 border-t flex items-center gap-3" style={{ borderColor:"var(--rs-border-light)" }}>
                <input type="range" min="1" max="50" value={maxRadius} onChange={e => setMaxRadius(+e.target.value)}
                  className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-600" style={{ background:"rgba(0,0,0,0.08)" }} />
                <span className="text-xs font-bold w-10 text-right" style={{ color:"var(--rs-green)" }}>{maxRadius} km</span>
              </div>
            )}
          </div>
        </div>

        {/* Error banner */}
        {joinError && (
          <div className="mb-4 flex items-center gap-2.5 text-sm px-4 py-3 rounded-xl animate-fade-up"
            style={{ background:"rgba(220,53,69,0.07)", border:"1px solid rgba(220,53,69,0.15)", color:"#c0392b" }}>
            <span className="material-symbols-outlined text-[18px]">error</span>
            {joinError}
            <button onClick={() => setJoinError("")} className="ml-auto"><span className="material-symbols-outlined text-[16px]">close</span></button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-[var(--rs-radius-md)] p-6 border flex items-start gap-4" style={{ border:"1px solid var(--rs-border)" }}>
                <div className="skeleton w-12 h-12 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2.5"><div className="skeleton h-4 w-40 rounded" /><div className="skeleton h-3 w-64 rounded" /><div className="skeleton h-3 w-48 rounded" /></div>
                <div className="space-y-2 text-right"><div className="skeleton h-7 w-16 rounded ml-auto" /><div className="skeleton h-9 w-20 rounded" /></div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rs-card p-14 text-center" style={{ borderStyle:"dashed", borderWidth:2, borderColor:"rgba(0,0,0,0.08)", boxShadow:"none" }}>
            <span className="material-symbols-outlined text-5xl" style={{ color:"rgba(0,0,0,0.1)" }}>search_off</span>
            <p className="text-base font-semibold mt-4" style={{ color:"var(--rs-dark)" }}>No rides found</p>
            <p className="text-sm mt-1" style={{ color:"var(--rs-muted)" }}>
              {search ? "Try a different search term." : "Check back soon — rides are added throughout the day."}
            </p>
          </div>
        ) : (
          <div className="space-y-4 stagger-children">
            {filtered.map((ride, idx) => {
              const alreadyJoined = (ride.joinedMembers ?? []).includes(currentUser.uid);
              const posterName    = ride.posterName ?? ride.driverName ?? "Driver";
              const initials      = posterName.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
              const from          = ride.pickupAreaName ?? ride.from ?? "?";
              const to            = ride.destination    ?? ride.to   ?? "?";
              const seatsLeft     = ride.seatsLeft      ?? ride.seatsAvailable ?? 0;
              const totalSeats    = ride.totalSeats     ?? ride.seats          ?? seatsLeft;
              const fare          = ride.farePerPerson  ?? ride.pricePerSeat   ?? 0;
              const pct           = totalSeats > 0 ? ((totalSeats - seatsLeft) / totalSeats) * 100 : 0;

              return (
                <div key={ride.id} className="rs-card p-6 animate-fade-up" style={{ animationDelay:`${idx*60}ms` }}>
                  <div className="flex items-start justify-between gap-4">

                    {/* Left — driver + route */}
                    <div className="flex items-start gap-4 flex-1">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-bold shrink-0"
                        style={{ background:"linear-gradient(135deg,rgba(45,106,79,0.15),rgba(82,183,136,0.1))", color:"var(--rs-green)", border:"1px solid rgba(45,106,79,0.15)" }}>
                        {initials}
                      </div>

                      <div className="flex-1">
                        <p className="font-bold text-sm mb-2" style={{ color:"var(--rs-dark)" }}>{posterName}</p>

                        {/* Route journey */}
                        <div className="flex items-center gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <div className="journey-dot-from" style={{ width:8, height:8 }} />
                            <span className="text-sm font-medium" style={{ color:"var(--rs-dark)" }}>{from}</span>
                          </div>
                          <div className="flex-1 h-px" style={{ background:"repeating-linear-gradient(to right,#52B788 0,#52B788 4px,transparent 4px,transparent 8px)", minWidth:24 }} />
                          <div className="flex items-center gap-2">
                            <div className="journey-dot-to" style={{ width:8, height:8 }} />
                            <span className="text-sm font-medium" style={{ color:"var(--rs-dark)" }}>{to}</span>
                          </div>
                        </div>

                        {/* Meta chips */}
                        <div className="flex flex-wrap items-center gap-2">
                          {[
                            { icon:"calendar_today", label: ride.date },
                            { icon:"schedule",       label: formatTime(ride.departureTimestamp ?? ride.departureTime) },
                            { icon:"event_seat",     label: `${seatsLeft}/${totalSeats} seats` },
                          ].map(({ icon, label }) => (
                            <span key={icon} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg"
                              style={{ background:"rgba(0,0,0,0.04)", color:"var(--rs-muted)" }}>
                              <span className="material-symbols-outlined text-[13px]">{icon}</span>
                              {label}
                            </span>
                          ))}
                          {ride.preferences?.length > 0 && ride.preferences.map(p => (
                            <span key={p} className="rs-badge rs-badge-green text-[9px]">{p}</span>
                          ))}
                        </div>

                        {/* Seat fill bar */}
                        <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ background:"rgba(0,0,0,0.06)" }}>
                          <div className="h-full rounded-full transition-all" style={{ width:`${pct}%`, background:"var(--rs-green-mid)" }} />
                        </div>
                      </div>
                    </div>

                    {/* Right — fare + action */}
                    <div className="text-right shrink-0 ml-2 flex flex-col items-end gap-3">
                      <div>
                        <p className="text-2xl font-bold counter-number" style={{ color:"var(--rs-dark)" }}>₹{Math.round(fare)}</p>
                        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color:"var(--rs-muted)" }}>per person</p>
                      </div>

                      {alreadyJoined ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl"
                          style={{ background:"rgba(45,106,79,0.1)", color:"var(--rs-green)" }}>
                          <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings:"'FILL' 1" }}>check_circle</span> Joined
                        </span>
                      ) : seatsLeft <= 0 ? (
                        <span className="text-xs font-bold px-4 py-2 rounded-xl" style={{ background:"rgba(0,0,0,0.05)", color:"var(--rs-muted)" }}>Full</span>
                      ) : (
                        <button onClick={() => handleJoin(ride)} disabled={joining === ride.id}
                          className="flex items-center gap-1.5 text-sm font-bold px-5 py-2.5 rounded-xl transition-all"
                          style={{ background:"var(--rs-green)", color:"white", boxShadow:"0 4px 14px rgba(45,106,79,0.3)", opacity: joining===ride.id ? 0.7 : 1 }}>
                          {joining === ride.id
                            ? <span className="material-symbols-outlined text-[16px] animate-spin-slow">progress_activity</span>
                            : <span className="material-symbols-outlined text-[16px]">person_add</span>
                          }
                          {joining === ride.id ? "Joining…" : "Join"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </Layout>
  );
}
