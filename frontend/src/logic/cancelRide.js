import {
  doc, getDoc, updateDoc, writeBatch,
  addDoc, collection, serverTimestamp,
} from "firebase/firestore";
import { ref, remove } from "firebase/database";
import { db, rtdb } from "../firebase";

/**
 * Cancel a ride (poster only). Updates all joined members' records.
 * @param {string} userId  must be the poster
 * @param {string} rideId
 * @returns {Promise<{success:boolean, error?:string}>}
 */
export async function cancelRide(userId, rideId) {
  // ── Verify ownership ──────────────────────────────────────────────
  const rideRef  = doc(db, "rides", rideId);
  const rideSnap = await getDoc(rideRef);

  if (!rideSnap.exists()) return { success: false, error: "Ride not found." };

  const ride = rideSnap.data();

  if (ride.postedBy !== userId) {
    return { success: false, error: "Only the poster can cancel this ride." };
  }
  if (ride.status === "cancelled") {
    return { success: false, error: "This ride is already cancelled." };
  }

  // ── Batch Firestore writes ────────────────────────────────────────
  const batch = writeBatch(db);

  // Mark ride cancelled
  batch.update(rideRef, { status: "cancelled" });

  // Clear poster's activeRideId
  batch.update(doc(db, "users", userId), { activeRideId: null });

  // Update poster's ridesPosted subcollection
  batch.update(doc(db, "users", userId, "ridesPosted", rideId), { status: "cancelled" });

  // Update each joined member
  const members = ride.joinedMembers ?? [];
  for (const memberId of members) {
    // Clear their activeRideId
    batch.update(doc(db, "users", memberId), { activeRideId: null });
    // Update their ridesTaken subcollection
    batch.update(doc(db, "users", memberId, "ridesTaken", rideId), { status: "cancelled" });
  }

  await batch.commit();

  // ── Clear RTDB active nodes ───────────────────────────────────────
  await remove(ref(rtdb, `active_rides/${userId}`));
  for (const memberId of members) {
    await remove(ref(rtdb, `active_rides/${memberId}`));
  }

  // ── Post system message to Firestore chat ────────────────────────
  try {
    await addDoc(collection(db, "chats", rideId, "messages"), {
      userId:    "system",
      userName:  "System",
      message:   "🚫 This ride has been cancelled by the poster.",
      timestamp: serverTimestamp(),
      type:      "system",
    });
  } catch (err) {
    console.warn("chat system message (cancel) failed:", err);
  }

  return { success: true };
}
