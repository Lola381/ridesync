import {
  doc, getDoc, updateDoc, setDoc, writeBatch,
  addDoc, collection, serverTimestamp, increment,
} from "firebase/firestore";
import { ref, remove } from "firebase/database";
import { db, rtdb } from "../firebase";

/**
 * Finish a ride (poster only). Updates all joined members' records and increments profile stats.
 * @param {string} userId  must be the poster
 * @param {string} rideId
 * @returns {Promise<{success:boolean, error?:string}>}
 */
export async function finishRide(userId, rideId) {
  // ── Verify ownership ──────────────────────────────────────────────
  const rideRef  = doc(db, "rides", rideId);
  const rideSnap = await getDoc(rideRef);

  if (!rideSnap.exists()) return { success: false, error: "Ride not found." };

  const ride = rideSnap.data();

  if (ride.postedBy !== userId) {
    return { success: false, error: "Only the poster can complete this ride." };
  }
  if (ride.status === "completed" || ride.status === "cancelled") {
    return { success: false, error: `This ride is already ${ride.status}.` };
  }

  // ── Core batch: ride doc + poster doc (must be atomic) ───────────
  const batch = writeBatch(db);

  // Mark ride completed
  batch.update(rideRef, { status: "completed" });

  // Clear poster's activeRideId and increment driver stat
  batch.update(doc(db, "users", userId), {
    activeRideId: null,
    totalRidesAsDriver: increment(1),
  });

  // Update poster's ridesPosted subcollection (set with merge so it works even if missing)
  batch.set(doc(db, "users", userId, "ridesPosted", rideId), { status: "completed" }, { merge: true });

  await batch.commit();

  // ── Member updates: done individually so one failure doesn't block others ──
  const members = ride.joinedMembers ?? [];
  for (const memberId of members) {
    try {
      // Increment passenger stat and clear their active ride
      await updateDoc(doc(db, "users", memberId), {
        activeRideId: null,
        totalRidesAsPassenger: increment(1),
      });
    } catch (err) { console.warn(`Failed to update member ${memberId} profile:`, err); }

    try {
      // Use set+merge so this works even if ridesTaken doc doesn't exist
      await setDoc(doc(db, "users", memberId, "ridesTaken", rideId), { status: "completed" }, { merge: true });
    } catch (err) { console.warn(`Failed to update member ${memberId} ridesTaken:`, err); }
  }

  // ── Clear RTDB active nodes ───────────────────────────────────────
  try { await remove(ref(rtdb, `active_rides/${userId}`)); } catch (_) {}
  for (const memberId of members) {
    try { await remove(ref(rtdb, `active_rides/${memberId}`)); } catch (_) {}
  }

  // ── Post system message to Firestore chat ────────────────────────
  try {
    await addDoc(collection(db, "chats", rideId, "messages"), {
      userId:    "system",
      userName:  "System",
      message:   "✅ This ride has been completed by the driver. Hope you had a great trip!",
      timestamp: serverTimestamp(),
      type:      "system",
    });
  } catch (err) {
    console.warn("chat system message (complete) failed:", err);
  }

  return { success: true };
}
