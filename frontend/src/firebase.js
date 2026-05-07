import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDRDFl8fX3huZTLlWp0B0GVZwyPcvEM_Vw",
  authDomain: "ridesyncq381.firebaseapp.com",
  databaseURL: "https://ridesyncq381-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ridesyncq381",
  storageBucket: "ridesyncq381.firebasestorage.app",
  messagingSenderId: "766922195539",
  appId: "1:766922195539:web:4e2ab924424d8d665bbca6",
  measurementId: "G-YDN5JWVEK9",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db   = getFirestore(app);
export const rtdb = getDatabase(app);
export default app;
