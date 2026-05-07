import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser]   = useState(null);
  const [userProfile, setUserProfile]   = useState(null);
  const [loading,     setLoading]       = useState(true);

  const fetchProfile = useCallback(async (uid) => {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists()) setUserProfile({ id: snap.id, ...snap.data() });
    } catch (e) {
      console.error("fetchProfile:", e);
    }
  }, []);

  async function signup(email, password, displayName, phone = "", company = "", jobTitle = "") {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName });
    const profileData = {
      displayName,
      email,
      phone,
      company,
      jobTitle,
      bio: "",
      memberSince: serverTimestamp(),
      rating: 5.0,
      totalRidesAsDriver: 0,
      totalRidesAsPassenger: 0,
    };
    await setDoc(doc(db, "users", user.uid), profileData);
    setUserProfile({ id: user.uid, ...profileData });
    return user;
  }

  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function logout() {
    setUserProfile(null);
    return signOut(auth);
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) await fetchProfile(user.uid);
      else setUserProfile(null);
      setLoading(false);
    });
    return unsub;
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, signup, login, logout, fetchProfile }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
