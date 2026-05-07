import { createContext, useContext, useEffect, useState, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { ref, onValue } from "firebase/database";
import { auth, db, rtdb } from "../firebase";

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [currentUser,  setCurrentUser]  = useState(undefined); // undefined = still loading
  const [userProfile,  setUserProfile]  = useState(null);
  const [activeRide,   setActiveRide]   = useState(null);
  const [userCoords,   setUserCoords]   = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);

  // Cleanup refs so we can unsubscribe listeners on user change
  const profileUnsub  = useRef(null);
  const rtdbUnsub     = useRef(null);

  // ── Geolocation (watch continuously) ────────────────────────────
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      ()    => setUserCoords(null),   // denied — never crash the app
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // ── Auth state → wire Firestore + RTDB listeners ────────────────
  useEffect(() => {
    const authUnsub = onAuthStateChanged(auth, (user) => {
      // Tear down previous listeners
      profileUnsub.current?.();
      rtdbUnsub.current?.();
      setUserProfile(null);
      setActiveRide(null);

      if (!user) {
        setCurrentUser(null);
        setLoading(false);
        return;
      }

      setCurrentUser(user);

      // ── Firestore user profile (real-time) ──────────────────────
      profileUnsub.current = onSnapshot(
        doc(db, "users", user.uid),
        (snap) => {
          if (!snap.exists()) { setLoading(false); return; }
          const profile = { id: snap.id, ...snap.data() };
          setUserProfile(profile);

          // ── RTDB active ride (real-time) ───────────────────────
          // Re-subscribe every time profile changes activeRideId
          rtdbUnsub.current?.();
          const activeRef = ref(rtdb, `active_rides/${user.uid}`);
          rtdbUnsub.current = onValue(activeRef, (rtSnap) => {
            if (!rtSnap.exists()) { setActiveRide(null); setLoading(false); return; }
            const data = rtSnap.val();
            if (data.expiresAt > Date.now()) {
              setActiveRide(data);
            } else {
              setActiveRide(null);
            }
            setLoading(false);
          }, (err) => {
            console.error("RTDB activeRide error:", err);
            setActiveRide(null);
            setLoading(false);
          });
        },
        (err) => {
          console.error("Firestore profile error:", err);
          setError(err.message);
          setLoading(false);
        }
      );
    });

    return () => {
      authUnsub();
      profileUnsub.current?.();
      rtdbUnsub.current?.();
    };
  }, []);

  const value = {
    currentUser,
    userProfile,
    activeRide,
    userCoords,
    loading,
    error,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
