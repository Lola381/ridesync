import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { ref, set, get } from "firebase/database";
import { db, rtdb } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useApp } from "../context/AppContext";
import Layout from "../components/Layout";

import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapModal({ isOpen, onClose, onSelect, initialPos }) {
  const [pos, setPos] = useState(initialPos || { lat: 28.6139, lng: 77.2090 });
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);

  function MapClickHandler() {
    useMapEvents({ click(e) { setPos(e.latlng); } });
    return null;
  }

  function MapRecenter({ position }) {
    const map = useMap();
    useEffect(() => {
      map.setView(position);
    }, [position, map]);
    return null;
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (data && data.length > 0) {
        setPos({ lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) });
      } else {
        alert("Location not found. Please try a different search.");
      }
    } catch (err) {
      console.error("Geocoding error:", err);
    }
    setSearching(false);
  }

  async function handleConfirm() {
    setLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.lat}&lon=${pos.lng}`);
      const data = await res.json();
      let addressName = data.display_name.split(',')[0];
      if (data.address?.city || data.address?.town || data.address?.state) {
        addressName += ", " + (data.address.city || data.address.town || data.address.state);
      }
      onSelect(addressName, pos);
    } catch (e) {
      console.error(e);
      onSelect(`${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`, pos);
    }
    setLoading(false);
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-[#2D2D2A]">Select Location</h3>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input 
            className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/30" 
            placeholder="Search for a place..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
          />
          <button type="submit" disabled={searching} className="bg-zinc-100 hover:bg-zinc-200 text-zinc-600 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1 transition-all disabled:opacity-50">
            {searching ? <span className="material-symbols-outlined text-[16px] animate-spin">sync</span> : <span className="material-symbols-outlined text-[16px]">search</span>}
            Search
          </button>
        </form>

        <div className="h-[300px] w-full rounded-xl overflow-hidden mb-4 border border-zinc-200 relative z-0">
          <MapContainer center={pos} zoom={13} style={{ height: "100%", width: "100%" }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={pos} />
            <MapClickHandler />
            <MapRecenter position={pos} />
          </MapContainer>
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-zinc-600 bg-zinc-100 rounded-xl hover:bg-zinc-200">Cancel</button>
          <button onClick={handleConfirm} disabled={loading} className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2">
            {loading ? <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span> : null}
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Post_a_Ride() {
  const { currentUser, userProfile } = useAuth();
  const { userCoords } = useApp();
  const navigate = useNavigate();

  const [from, setFrom]             = useState("");
  const [to, setTo]                 = useState("");
  
  // Default to 30 minutes from now to prevent instant expiration
  const [time, setTime]             = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 30);
    return d.toTimeString().slice(0, 5);
  });
  
  const [date, setDate]             = useState("");
  const [seats, setSeats]           = useState(3);
  const [price, setPrice]           = useState("");
  const [prefs, setPrefs]           = useState(["No Smoking"]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [hasActive, setHasActive]   = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  
  const [mapOpen, setMapOpen]       = useState(false);
  const [mapTarget, setMapTarget]   = useState(null); // 'from' or 'to'
  const [manualCoords, setManualCoords] = useState(null);

  // Set default date to today
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setDate(today);
  }, []);

  // Check if user already has an active ride
  useEffect(() => {
    if (!currentUser) return;
    get(ref(rtdb, `active_rides/${currentUser.uid}`)).then(snap => {
      if (snap.exists() && snap.val().expiresAt > Date.now()) {
        setHasActive(true);
      }
    });
  }, [currentUser]);

  function togglePref(p) {
    setPrefs(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!from.trim() || !to.trim()) return setError("Enter both starting point and destination.");
    if (!price || isNaN(parseFloat(price))) return setError("Enter a valid price per seat.");
    if (hasActive) return setError("You already have an active ride. Wait for it to expire or cancel it first.");

    setError(""); setLoading(true); setSuccessMsg("");
    try {
      // Build departure timestamp for expiry
      const depDate = new Date(`${date}T${time}:00`);
      
      const { postRide } = await import("../logic/postRide");
      const res = await postRide(currentUser.uid, {
        pickupAreaName: from.trim(),
        destinationAreaName: to.trim(),
        pickupLat: manualCoords ? manualCoords.lat : (userCoords?.lat ?? null),
        pickupLng: manualCoords ? manualCoords.lng : (userCoords?.lng ?? null),
        departureTime: depDate.toISOString(),
        departureTimeString: time,
        totalSeats: seats,
        totalFare: parseFloat(price) * seats, // Total fare is price per seat * total seats in this UI context
      }, userProfile);

      if (!res.success) {
        throw new Error(res.error || "Failed to publish ride.");
      }

      setSuccessMsg("Successfully published ride!");
      setTimeout(() => {
        navigate("/My_Rides");
      }, 1500);

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to publish ride. Please try again.");
    } finally { setLoading(false); }
  }

  const prefOptions = [
    { icon: "smoke_free",  label: "No Smoking" },
    { icon: "pets",        label: "Pets Welcome" },
    { icon: "music_note",  label: "Quiet Ride" },
    { icon: "ac_unit",     label: "AC Required" },
  ];

  const inputClass = "w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-11 pr-4 text-sm text-[#2D2D2A] focus:ring-1 focus:ring-emerald-600/30 focus:outline-none transition-all";

  return (
    <Layout>
      <main className="p-8 max-w-6xl mx-auto">

        {hasActive && (
          <div className="mb-6 flex items-center gap-2 bg-amber-50 border border-amber-100 text-amber-700 text-sm px-4 py-3 rounded-xl">
            <span className="material-symbols-outlined text-[18px]">warning</span>
            You already have an active ride. You can post a new one after it expires.
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-center gap-2 bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">
            <span className="material-symbols-outlined text-[18px]">error</span>
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-6 flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm px-4 py-3 rounded-xl">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-12 gap-6">
          {/* ── Form ──────────────────────────────────────────────── */}
          <div className="col-span-12 lg:col-span-7">
            <div className="bg-white p-8 rounded-[24px] shadow-[0_4px_20px_rgba(45,45,42,0.04)] border border-zinc-100">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-[#2D2D2A]">Ride Details</h2>
                <p className="text-sm text-zinc-500 mt-1">Fill in your commute preferences for the community.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Starting Point</label>
                    <div className="relative">
                      <button type="button" onClick={() => { setMapTarget('from'); setMapOpen(true); }} className="absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-emerald-50 transition-colors" title="Select on map">
                        <span className="material-symbols-outlined text-emerald-600 text-[18px]">location_on</span>
                      </button>
                      <input className={inputClass} placeholder="e.g. Connaught Place" value={from} onChange={e => setFrom(e.target.value)} required />
                    </div>
                    {manualCoords ? (
                      <p className="text-[10px] text-emerald-600 mt-1.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">push_pin</span>
                        Using custom map location
                      </p>
                    ) : userCoords ? (
                      <p className="text-[10px] text-emerald-600 mt-1.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">my_location</span>
                        Using precise device location
                      </p>
                    ) : (
                      <p className="text-[10px] text-zinc-400 mt-1.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px] animate-spin">sync</span>
                        Fetching device location…
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Destination</label>
                    <div className="relative">
                      <button type="button" onClick={() => { setMapTarget('to'); setMapOpen(true); }} className="absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 transition-colors" title="Select on map">
                        <span className="material-symbols-outlined text-red-400 text-[18px]">flag</span>
                      </button>
                      <input className={inputClass} placeholder="e.g. Cyber Hub, Gurgaon" value={to} onChange={e => setTo(e.target.value)} required />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Departure Time</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[18px]">schedule</span>
                      <input className={inputClass} type="time" value={time} onChange={e => setTime(e.target.value)} required />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Date</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[18px]">calendar_today</span>
                      <input className={inputClass} type="date" value={date} onChange={e => setDate(e.target.value)} required />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Available Seats</label>
                    <div className="flex items-center gap-4 bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-2">
                      <button type="button" onClick={() => setSeats(s => Math.max(1, s - 1))} className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-zinc-200 transition-colors">
                        <span className="material-symbols-outlined">remove</span>
                      </button>
                      <span className="flex-1 text-center text-2xl font-bold text-[#2D2D2A]">{seats}</span>
                      <button type="button" onClick={() => setSeats(s => Math.min(6, s + 1))} className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-zinc-200 transition-colors">
                        <span className="material-symbols-outlined">add</span>
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Price per Seat (₹)</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-[18px]">payments</span>
                      <input className={inputClass} type="number" placeholder="e.g. 150" value={price} onChange={e => setPrice(e.target.value)} required />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-2">Preferences</label>
                  <div className="flex flex-wrap gap-3">
                    {prefOptions.map(({ icon, label }) => (
                      <button key={label} type="button" onClick={() => togglePref(label)}
                        className={`px-4 py-2 rounded-full border text-sm font-medium flex items-center gap-2 transition-colors ${
                          prefs.includes(label)
                            ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                            : "border-zinc-200 text-zinc-500 hover:border-emerald-600"
                        }`}>
                        <span className="material-symbols-outlined text-[16px]">{icon}</span>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" disabled={loading || hasActive}
                  className="w-full bg-emerald-700 text-white font-semibold py-4 rounded-xl shadow-lg shadow-emerald-700/20 hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-50">
                  {loading
                    ? <><span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>Publishing…</>
                    : <><span className="material-symbols-outlined">rocket_launch</span>Publish Ride</>
                  }
                </button>
              </form>
            </div>
          </div>

          {/* ── Live Preview ──────────────────────────────────────── */}
          <div className="col-span-12 lg:col-span-5">
            <div className="sticky top-24">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Preview</span>
                <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />LIVE
                </span>
              </div>

              <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.06)] overflow-hidden p-8 flex flex-col gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm">
                    {(userProfile?.displayName ?? "?").split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2)}
                  </div>
                  <div>
                    <p className="font-bold text-[#2D2D2A]">{userProfile?.displayName ?? "You"}</p>
                    <p className="text-xs text-zinc-400">{userProfile?.rating?.toFixed(1) ?? "5.0"} ★</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex flex-col items-center pt-1">
                    <div className="w-3 h-3 rounded-full border-2 border-emerald-600 bg-white" />
                    <div className="w-0.5 h-10 bg-zinc-200" />
                    <div className="w-3 h-3 rounded-full bg-emerald-600" />
                  </div>
                  <div className="flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[10px] text-zinc-400 uppercase font-bold">Pickup</p>
                      <p className="text-sm font-semibold text-[#2D2D2A]">{from || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-400 uppercase font-bold">Drop-off</p>
                      <p className="text-sm font-semibold text-[#2D2D2A]">{to || "—"}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-zinc-50 p-4 rounded-2xl">
                    <p className="text-[10px] text-zinc-400 uppercase font-bold mb-1">Departure</p>
                    <p className="text-base font-bold text-[#2D2D2A]">{time || "—"}</p>
                  </div>
                  <div className="bg-zinc-50 p-4 rounded-2xl">
                    <p className="text-[10px] text-zinc-400 uppercase font-bold mb-1">Seats</p>
                    <p className="text-base font-bold text-[#2D2D2A]">{seats} Available</p>
                  </div>
                  <div className="bg-emerald-700 p-4 rounded-2xl col-span-2 flex justify-between items-center text-white shadow-md">
                    <span className="text-[10px] uppercase tracking-widest font-bold opacity-80">Per Seat</span>
                    <span className="text-2xl font-bold">₹{price || "0"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <MapModal 
        isOpen={mapOpen} 
        initialPos={userCoords || null}
        onClose={() => { setMapOpen(false); setMapTarget(null); }}
        onSelect={(addr, pos) => {
          if (mapTarget === 'from') {
            setFrom(addr);
            setManualCoords(pos);
          } else {
            setTo(addr);
          }
          setMapOpen(false);
          setMapTarget(null);
        }}
      />
    </Layout>
  );
}
