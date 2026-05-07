import {
  doc, getDoc, updateDoc, setDoc,
  runTransaction, serverTimestamp,
  addDoc, collection,
} from "firebase/firestore";
import { ref, set, remove } from "firebase/database";
import { db, rtdb } from "../firebase";
import { calculateFarePerPerson } from "../utils/fareUtils";

/**
 * Join a ride atomically.
 * @param {string} userId
 * @param {string} rideId
 * @param {object} userProfile
 * @param {object} rideCoords  { distanceKm, detourKm } — from findRides pipeline
 * @returns {Promise<{success:boolean, error?:string}>}
 */
export async function joinRide(userId, rideId, userProfile, rideCoords = {}) {
  // ── Step 1: Check user has no unexpired active ride ───────────────
  const userRef  = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) return { success: false, error: "User not found." };

  const userData     = userSnap.data();
  const activeRideId = userData.activeRideId;

  if (activeRideId && activeRideId !== rideId) {
    const existSnap = await getDoc(doc(db, "rides", activeRideId));
    if (existSnap.exists()) {
      const expiresAt = existSnap.data().expiresAt?.toDate?.() ?? new Date(existSnap.data().expiresAt);
      if (expiresAt > new Date()) {
        return { success: false, error: "Leave your current ride first before joining another." };
      }
      // Expired — clear it
      await updateDoc(userRef, { activeRideId: null });
      await remove(ref(rtdb, `active_rides/${userId}`));
    }
  }

  // ── Step 2: Atomic Firestore transaction ──────────────────────────
  let finalRide;
  try {
    await runTransaction(db, async (tx) => {
      const rideRef  = doc(db, "rides", rideId);
      const rideSnap = await tx.get(rideRef);

      if (!rideSnap.exists()) throw new Error("Ride not found.");

      const ride      = rideSnap.data();
      const expiresAt = ride.expiresAt?.toDate?.() ?? new Date(ride.expiresAt);

      if (ride.seatsLeft <= 0)                        throw new Error("Ride is full.");
      if (expiresAt <= new Date())                    throw new Error("Ride has expired.");
      if ((ride.joinedMembers ?? []).includes(userId)) throw new Error("You have already joined this ride.");

      const newMembers = [...(ride.joinedMembers ?? []), userId];
      const newNames   = [...(ride.joinedMemberNames ?? []), userProfile?.displayName ?? "Unknown"];

      tx.update(rideRef, {
        joinedMembers:     newMembers,
        joinedMemberNames: newNames,
        seatsLeft:         ride.seatsLeft - 1,
      });

      finalRide = { ...ride, joinedMembers: newMembers, seatsLeft: ride.seatsLeft - 1 };
    });
  } catch (err) {
    return { success: false, error: err.message };
  }

  // ── Step 3: Outside transaction writes ───────────────────────────
  try {
    await updateDoc(userRef, { activeRideId: rideId });
  } catch (err) { console.warn("Failed to update activeRideId:", err); }

  try {
    // RTDB active ride
    await set(ref(rtdb, `active_rides/${userId}`), {
      rideId,
      from:          finalRide.pickupAreaName,
      to:            finalRide.destination,
      departureTime: finalRide.departureTime?.toDate?.()?.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) ?? "",
      date:          finalRide.departureTime?.toDate?.()?.toLocaleDateString("en-IN") ?? "",
      seatsAvailable: finalRide.seatsLeft,
      expiresAt:     finalRide.expiresAt?.toDate?.()?.getTime() ?? 0,
    });
  } catch (err) { console.warn("Failed to set RTDB active ride:", err); }

  try {
    // ridesTaken subcollection
    const farePaid = calculateFarePerPerson(finalRide.totalFare, finalRide.joinedMembers.length);
    await setDoc(doc(db, "users", userId, "ridesTaken", rideId), {
      rideId,
      date:          finalRide.departureTime?.toDate?.()?.toISOString() ?? "",
      pickupAreaName: finalRide.pickupAreaName,
      destination:   finalRide.destination,
      distanceKm:    rideCoords.distanceKm ?? 0,
      detourKm:      rideCoords.detourKm   ?? 0,
      farePaid,
      status:        "upcoming",
    });
  } catch (err) { console.warn("Failed to update ridesTaken:", err); }

  try {
    // Update poster's ridesPosted subcollection
    const posterRef = doc(db, "users", finalRide.postedBy, "ridesPosted", rideId);
    await updateDoc(posterRef, { partnersCount: finalRide.joinedMembers.length });
  } catch (err) { console.warn("Failed to update poster's ridesPosted:", err); }

  // ── Step 4: Post-join chat messages ──────────────────────────────
  // Written AFTER the transaction so the user is already in joinedMembers
  // and isRideMember() in the security rules will pass correctly.
  try {
    const messagesRef = collection(db, "chats", rideId, "messages");
    await addDoc(messagesRef, {
      userId:   "system",
      userName: "System",
      message:  `👋 ${userProfile?.displayName ?? "Someone"} joined the ride`,
      timestamp: serverTimestamp(),
      type:     "system",
    });
    await addDoc(messagesRef, {
      userId:   userId,
      userName: userProfile?.displayName ?? "Passenger",
      message:  `Hi! I've joined the ride. Looking forward to it! 🚗`,
      timestamp: serverTimestamp(),
      type:     "user",
    });
  } catch (err) { console.warn("Failed to write join chat messages:", err); }

  return { success: true };
}
