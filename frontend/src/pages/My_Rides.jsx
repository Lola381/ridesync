import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import Layout from "../components/Layout";
import { finishRide } from "../logic/finishRide";

const STATUS_CFG = {
  upcoming:  { label:"Upcoming",  dot:"#2D6A4F", bg:"rgba(45,106,79,0.1)",  text:"var(--rs-green)" },
  active:    { label:"Active",    dot:"#52B788", bg:"rgba(82,183,136,0.1)", text:"#2D6A4F" },
  completed: { label:"Completed", dot:"#9CA3AF", bg:"rgba(0,0,0,0.05)",     text:"var(--rs-muted)" },
  cancelled: { label:"Cancelled", dot:"#E74C3C", bg:"rgba(231,76,60,0.08)", text:"#c0392b" },
};

const LEFT_BORDER = {
  upcoming:  "#52B788",
  active:    "#2D6A4F",
  completed: "rgba(0,0,0,0.08)",
  cancelled: "#E74C3C",
};

export default function My_Rides() {
  const { currentUser } = useAuth();
  const [tab,          setTab]          = useState("offered");
  const [offeredRides, setOfferedRides] = useState([]);
  const [takenRides,   setTakenRides]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [finishing,    setFinishing]    = useState(null);

  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      try {
        const [s1, s2] = await Promise.all([
          getDocs(query(collection(db,"rides"), where("postedBy","==",currentUser.uid))),
          getDocs(query(collection(db,"rides"), where("joinedMembers","array-contains",currentUser.uid))),
        ]);
        const sort = arr => arr.sort((a,b) => (b.createdAt?.toMillis?.()??0)-(a.createdAt?.toMillis?.()??0));
        setOfferedRides(sort(s1.docs.map(d => ({ id:d.id, ...d.data() }))));
        setTakenRides(sort(s2.docs.map(d => ({ id:d.id, ...d.data() }))));
      } catch(e){ console.error(e); } finally { setLoading(false); }
    })();
  }, [currentUser]);

  const rides = tab === "offered" ? offeredRides : takenRides;

  const handleFinish = async (e, rideId) => {
    e.preventDefault();
    if (!window.confirm("Mark this ride as completed?")) return;
    setFinishing(rideId);
    try {
      const res = await finishRide(currentUser.uid, rideId);
      if (res.success) setOfferedRides(prev => prev.map(r => r.id === rideId ? { ...r, status:"completed" } : r));
      else alert(res.error);
    } catch(err){ alert(err.message); } finally { setFinishing(null); }
  };

  const fmt = ts => {
    if (!ts) return "—";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString("en-IN", { day:"numeric", month:"short" });
  };

  const fmtTime = ts => {
    if (!ts) return "—";
    if (typeof ts === "string") return ts;
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });
  };

  return (
    <Layout>
      <main className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between animate-fade-up">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color:"var(--rs-muted)" }}>History</p>
            <h2 className="text-3xl font-bold" style={{ fontFamily:"'Playfair Display',serif", color:"var(--rs-dark)" }}>My Rides</h2>
          </div>
          <Link to="/Post_a_Ride">
            <button className="rs-btn-primary flex items-center gap-2 text-sm">
              <span className="material-symbols-outlined text-[17px]">add</span> New Ride
            </button>
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 mb-6 border-b animate-fade-up" style={{ animationDelay:"60ms", borderColor:"var(--rs-border)" }}>
          {[
            { key:"offered", label:"Offered as Driver", count: offeredRides.length, icon:"directions_car" },
            { key:"taken",   label:"Taken as Passenger", count: takenRides.length,  icon:"hail" },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="flex items-center gap-2 px-5 py-3 text-sm font-bold relative transition-all"
              style={{ color: tab===t.key ? "var(--rs-green)" : "var(--rs-muted)", borderBottom: tab===t.key ? `2px solid var(--rs-green)` : "2px solid transparent", marginBottom:"-1px" }}
            >
              <span className="material-symbols-outlined text-[17px]" style={{ fontVariationSettings: tab===t.key ? "'FILL' 1" : "'FILL' 0" }}>{t.icon}</span>
              {t.label}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: tab===t.key ? "rgba(45,106,79,0.1)" : "rgba(0,0,0,0.05)", color: tab===t.key ? "var(--rs-green)" : "var(--rs-muted)" }}>
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-[var(--rs-radius-md)] p-5 flex items-center gap-4 border" style={{ border:"1px solid var(--rs-border)" }}>
                <div className="skeleton w-10 h-10 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2"><div className="skeleton h-3.5 w-52 rounded" /><div className="skeleton h-2.5 w-36 rounded" /></div>
                <div className="skeleton h-5 w-20 rounded-full" />
                <div className="skeleton h-4 w-14 rounded" />
              </div>
            ))}
          </div>
        ) : rides.length === 0 ? (
          <div className="rs-card p-14 text-center" style={{ borderStyle:"dashed", borderWidth:2, borderColor:"rgba(0,0,0,0.08)", boxShadow:"none" }}>
            <span className="material-symbols-outlined text-5xl" style={{ color:"rgba(0,0,0,0.1)" }}>
              {tab === "offered" ? "directions_car" : "hail"}
            </span>
            <p className="text-base font-semibold mt-4" style={{ color:"var(--rs-dark)" }}>
              {tab === "offered" ? "No rides offered yet." : "No rides joined yet."}
            </p>
            <p className="text-sm mt-1" style={{ color:"var(--rs-muted)" }}>
              {tab === "offered" ? "Post your first ride and start earning." : "Find a ride and join your first trip."}
            </p>
            <Link to={tab === "offered" ? "/Post_a_Ride" : "/Find_a_Ride"}>
              <button className="rs-btn-primary mt-4 text-sm px-6 py-2.5">
                {tab === "offered" ? "Post a Ride" : "Find a Ride"}
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3 stagger-children">
            {rides.map((ride, i) => {
              const sc   = STATUS_CFG[ride.status] ?? STATUS_CFG.completed;
              const lbdr = LEFT_BORDER[ride.status] ?? LEFT_BORDER.completed;
              const from = ride.pickupAreaName ?? ride.from ?? "?";
              const to   = ride.destination    ?? ride.to   ?? "?";
              return (
                <Link key={ride.id} to={`/Ride_Detail/${ride.id}`}>
                  <div className="bg-white rounded-[var(--rs-radius-md)] border overflow-hidden flex transition-all animate-fade-up"
                    style={{
                      border:"1px solid var(--rs-border)",
                      boxShadow:"var(--rs-shadow-sm)",
                      animationDelay:`${i*60}ms`,
                    }}
                    onMouseEnter={e => { e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="var(--rs-shadow-md)"; e.currentTarget.style.borderColor="rgba(45,106,79,0.2)"; }}
                    onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow="var(--rs-shadow-sm)"; e.currentTarget.style.borderColor="var(--rs-border)"; }}
                  >
                    {/* Colored left border */}
                    <div className="w-1 shrink-0 rounded-l" style={{ background: lbdr }} />

                    <div className="flex-1 grid grid-cols-12 items-center px-6 py-5 gap-4">
                      {/* Route */}
                      <div className="col-span-5 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ background:"rgba(45,106,79,0.08)", color:"var(--rs-green)" }}>
                          <span className="material-symbols-outlined text-[18px]">{tab==="offered" ? "directions_car" : "hail"}</span>
                        </div>
                        <div>
                          <p className="font-bold text-sm" style={{ color:"var(--rs-dark)" }}>{from} → {to}</p>
                          <p className="text-xs mt-0.5" style={{ color:"var(--rs-muted)" }}>{fmtTime(ride.departureTime)} · {ride.date}</p>
                        </div>
                      </div>

                      {/* Date */}
                      <div className="col-span-2 text-sm" style={{ color:"var(--rs-muted)" }}>{fmt(ride.createdAt)}</div>

                      {/* Status + Complete btn */}
                      <div className="col-span-3 flex flex-col gap-2 items-start">
                        <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full"
                          style={{ background: sc.bg, color: sc.text }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot }} />
                          {sc.label}
                        </span>
                        {tab === "offered" && ride.status === "active" && (
                          <button
                            onClick={e => handleFinish(e, ride.id)}
                            disabled={finishing === ride.id}
                            className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all"
                            style={{ background:"var(--rs-green)", color:"white", opacity: finishing===ride.id ? 0.7 : 1 }}
                          >
                            {finishing === ride.id
                              ? <span className="material-symbols-outlined text-[12px] animate-spin-slow">progress_activity</span>
                              : <span className="material-symbols-outlined text-[12px]">check_circle</span>
                            }
                            Complete
                          </button>
                        )}
                      </div>

                      {/* Seats + Fare */}
                      <div className="col-span-2 text-right">
                        <p className="font-bold text-sm" style={{ color:"var(--rs-dark)" }}>₹{Math.round(ride.farePerPerson ?? ride.pricePerSeat ?? 0)}</p>
                        <p className="text-xs mt-0.5" style={{ color:"var(--rs-muted)" }}>
                          {ride.seatsLeft ?? ride.seatsAvailable ?? 0}/{ride.totalSeats ?? ride.seats ?? "?"} seats
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </Layout>
  );
}
