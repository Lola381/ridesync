import {
  doc, getDoc, updateDoc,
  runTransaction,
  addDoc, collection, serverTimestamp,
} from "firebase/firestore";
import { ref, remove } from "firebase/database";
import { db, rtdb } from "../firebase";
import { calculateFarePerPerson } from "../utils/fareUtils";

/**
 * Leave a ride atomically.
 * @param {string} userId
 * @param {string} rideId
 * @param {string} userName  display name for socket broadcast
 * @returns {Promise<{success:boolean, error?:string}>}
 */
export async function leaveRide(userId, rideId, userName) {
  // ── Atomic transaction ────────────────────────────────────────────
  let finalRide;
  try {
    await runTransaction(db, async (tx) => {
      const rideRef  = doc(db, "rides", rideId);
      const rideSnap = await tx.get(rideRef);

      if (!rideSnap.exists()) throw new Error("Ride not found.");

      const ride = rideSnap.data();

      if (!(ride.joinedMembers ?? []).includes(userId)) {
        throw new Error("You are not a member of this ride.");
      }

      const newMembers = ride.joinedMembers.filter((id) => id !== userId);
      const newNames   = (ride.joinedMemberNames ?? []).filter((_, i) =>
        ride.joinedMembers[i] !== userId
      );

      tx.update(rideRef, {
        joinedMembers:     newMembers,
        joinedMemberNames: newNames,
        seatsLeft:         (ride.seatsLeft ?? 0) + 1,
      });

      finalRide = { ...ride, joinedMembers: newMembers, seatsLeft: (ride.seatsLeft ?? 0) + 1 };
    });
  } catch (err) {
    return { success: false, error: err.message };
  }

  // ── Outside transaction ───────────────────────────────────────────
  // Clear user's active ride
  await updateDoc(doc(db, "users", userId), { activeRideId: null });
  await remove(ref(rtdb, `active_rides/${userId}`));

  // Update ridesTaken subcollection status
  try {
    await updateDoc(doc(db, "users", userId, "ridesTaken", rideId), { status: "cancelled" });
  } catch (_) { /* subcollection may not exist yet */ }

  // Update poster's ridesPosted subcollection
  try {
    await updateDoc(
      doc(db, "users", finalRide.postedBy, "ridesPosted", rideId),
      { partnersCount: finalRide.joinedMembers.length }
    );
  } catch (_) {}

  // ── Post system message to Firestore chat ────────────────────────
  try {
    await addDoc(collection(db, "chats", rideId, "messages"), {
      userId:    "system",
      userName:  "System",
      message:   `🚪 ${userName} left the ride`,
      timestamp: serverTimestamp(),
      type:      "system",
    });
  } catch (err) {
    console.warn("chat system message (leave) failed:", err);
  }

  return { success: true };
}
