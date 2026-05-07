import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, remove } from "firebase/database";
import { db, rtdb } from "../firebase";

/**
 * A) Before Post a Ride — check if user's activeRideId is stale and clear it.
 * Returns true if the user is free to post.
 */
export async function clearExpiredActiveRide(userId) {
  const userRef  = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) return true;

  const activeRideId = userSnap.data().activeRideId;
  if (!activeRideId) return true;

  const rideSnap = await getDoc(doc(db, "rides", activeRideId));
  if (!rideSnap.exists()) {
    // Ride document gone — clean up reference
    await updateDoc(userRef, { activeRideId: null });
    await remove(ref(rtdb, `active_rides/${userId}`));
    return true;
  }

  const ride      = rideSnap.data();
  const expiresAt = ride.expiresAt?.toDate?.() ?? new Date(ride.expiresAt);

  if (expiresAt <= new Date()) {
    // Expired — clear and allow posting
    await updateDoc(userRef, { activeRideId: null });
    await remove(ref(rtdb, `active_rides/${userId}`));
    return true;
  }

  // Still active
  return false;
}

/**
 * B) Client-side expiry pruner for a local rides array.
 * Removes any ride whose expiresAt has passed.
 * Call this inside onSnapshot callbacks or on a timer.
 */
export function pruneExpiredRides(rides) {
  const now = Date.now();
  return rides.filter((r) => {
    const exp = r.expiresAt?.toDate?.()?.getTime?.() ?? r.expiresAt;
    return exp > now;
  });
}
