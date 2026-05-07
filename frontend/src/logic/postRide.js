import {
  doc, getDoc, setDoc, updateDoc, collection,
  addDoc, serverTimestamp, Timestamp,
} from "firebase/firestore";
import { ref, set, remove } from "firebase/database";
import { db, rtdb } from "../firebase";
import { OFFICE } from "../constants/office";

/**
 * Posts a new ride.
 * @param {string} userId
 * @param {object} params  { pickupAreaName, destinationAreaName, pickupLat, pickupLng, departureTime, totalSeats, totalFare }
 * @param {object} userProfile  current user's Firestore profile
 * @returns {Promise<{success:boolean, rideId?:string, error?:string}>}
 */
export async function postRide(userId, params, userProfile) {
  const { pickupAreaName, destinationAreaName, pickupLat, pickupLng, departureTime, totalSeats, totalFare } = params;

  // ── Step 1: Active-ride check ────────────────────────────────────
  const userRef  = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) return { success: false, error: "User not found." };

  const userData      = userSnap.data();
  const activeRideId  = userData.activeRideId;

  if (activeRideId) {
    const existingRideSnap = await getDoc(doc(db, "rides", activeRideId));
    if (existingRideSnap.exists()) {
      const existing = existingRideSnap.data();
      const expiresAt = existing.expiresAt?.toDate?.() ?? new Date(existing.expiresAt);
      if (expiresAt > new Date()) {
        return { success: false, error: "You already have an active ride. It must expire before you can post another." };
      }
      // Expired — clear stale ref and proceed
      await updateDoc(userRef, { activeRideId: null });
      await remove(ref(rtdb, `active_rides/${userId}`));
    } else {
      // Ride doc missing — clean up
      await updateDoc(userRef, { activeRideId: null });
    }
  }

  // ── Step 2: Build ride object ────────────────────────────────────
  const depDate   = new Date(`${departureTime}`);   // departureTime = ISO string or "YYYY-MM-DDTHH:mm"
  const expiresAt = new Date(depDate.getTime() + 30 * 60 * 1000); // +30 min

  const rideData = {
    // New schema fields
    postedBy:          userId,
    posterName:        userProfile?.displayName  ?? "",
    posterDepartment:  userProfile?.jobTitle     ?? userProfile?.company ?? "",
    pickupAreaName,
    pickupLat,
    pickupLng,
    destination:       destinationAreaName || OFFICE.name,
    destinationLat:    OFFICE.lat,
    destinationLng:    OFFICE.lng,
    departureTime:     params.departureTimeString || depDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }), // legacy string format
    departureTimestamp: Timestamp.fromDate(depDate),
    expiresAt:         Timestamp.fromDate(expiresAt),
    totalSeats:        totalSeats + 1,
    seatsLeft:         totalSeats,       // totalSeats parameter from UI is actually available seats
    totalFare,
    status:            "active",
    joinedMembers:     [],
    joinedMemberNames: [],
    createdAt:         serverTimestamp(),

    // Legacy fields for backwards compatibility with UI
    driverId:          userId,
    from:              pickupAreaName,
    to:                destinationAreaName || OFFICE.name,
    date:              depDate.toLocaleDateString("en-CA"), // YYYY-MM-DD
    seatsAvailable:    totalSeats,
    pricePerSeat:      totalFare / totalSeats,
    passengers:        [],
  };

  // ── Step 3: Write to Firestore ───────────────────────────────────
  const ridesCol  = collection(db, "rides");
  const rideRef   = await addDoc(ridesCol, rideData);
  const rideId    = rideRef.id;

  // Try to update user doc, subcollections, and RTDB (may fail due to strict Firestore/RTDB rules)
  try {
    // Update user doc
    await updateDoc(userRef, { activeRideId: rideId });

    // ridesPosted subcollection
    await setDoc(doc(db, "users", userId, "ridesPosted", rideId), {
      rideId,
      date:            depDate.toISOString(),
      pickupAreaName,
      destination:     OFFICE.name,
      totalFare,
      partnersCount:   0,
      status:          "upcoming",
    });

    // RTDB active ride node (for real-time dashboard widget)
    await set(ref(rtdb, `active_rides/${userId}`), {
      rideId,
      from:            pickupAreaName,
      to:              OFFICE.name,
      departureTime:   depDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      date:            depDate.toLocaleDateString("en-IN"),
      seatsAvailable:  totalSeats,
      expiresAt:       expiresAt.getTime(),
    });
  } catch (err) {
    console.warn("Could not write to user tracking nodes (rules restricted), but ride was created.", err);
  }

  return { success: true, rideId };
}
