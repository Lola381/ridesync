import {
  collection, query, where, Timestamp, getDocs, onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase";
import { isRideInDirection } from "../utils/directionFilter";
import { calculateDistance } from "../utils/haversine";
import { calculateFarePerPerson } from "../utils/fareUtils";
import { OFFICE } from "../constants/office";

const DEFAULT_MAX_PICKUP_KM = 3.0;
const DEFAULT_THRESHOLD_KM  = 2.0;
const EXPANDED_THRESHOLD_KM = 4.0;
const MIN_DIRECTION_MATCHES  = 3;

/**
 * Applies the full filter + direction + distance + sort pipeline to raw rides.
 * @param {object[]} rawRides     docs from Firestore
 * @param {string}   currentUid
 * @param {number|null} userLat
 * @param {number|null} userLng
 * @param {object}   filters  { maxPickupDistance?, preferredTime?, seatsNeeded?, maxFare? }
 * @returns {object[]} enriched + sorted rides
 */
function applyPipeline(rawRides, currentUid, userLat, userLng, filters = {}) {
  const {
    maxPickupDistance = DEFAULT_MAX_PICKUP_KM,
    preferredTime,   // ISO string or null
    seatsNeeded,
    maxFare,
    ignoreDirectionality = false,
  } = filters;

  const now = Date.now();

  // ── Step 1: Basic Firestore-side guards (client re-check) ────────
  let candidates = rawRides.filter((r) => {
    const expiresAt = r.expiresAt?.toDate?.()?.getTime() ?? r.expiresAt;
    return (
      r.status === "active" &&
      expiresAt > now &&
      r.seatsLeft > 0 &&
      r.postedBy !== currentUid
    );
  });

  // ── Step 2: Direction filter (only if coords available) ──────────
  if (userLat != null && userLng != null) {
    if (!ignoreDirectionality) {
      const withDirection = candidates.map((r) => {
        const result = isRideInDirection(
          userLat, userLng,
          r.pickupLat, r.pickupLng,
          OFFICE.lat,  OFFICE.lng,
          DEFAULT_THRESHOLD_KM
        );
        return { ...r, ...result };
      });

      let passed = withDirection.filter((r) => r.passes);

      if (passed.length < MIN_DIRECTION_MATCHES) {
        // Expand threshold
        passed = withDirection.map((r) => {
          const expanded = isRideInDirection(
            userLat, userLng,
            r.pickupLat, r.pickupLng,
            OFFICE.lat,  OFFICE.lng,
            EXPANDED_THRESHOLD_KM
          );
          return { ...r, ...expanded, expandedMatch: !r.passes && expanded.passes };
        }).filter((r) => r.passes);
      }

      candidates = passed;
    } else {
      // If ignoring directionality, just ensure the detourKm and other fields exist if needed for sort
      candidates = candidates.map(r => ({ ...r, detourKm: 0 }));
    }

    // ── Step 3: Pickup distance filter ────────────────────────────
    candidates = candidates.filter((r) => {
      const d2 = calculateDistance(userLat, userLng, r.pickupLat, r.pickupLng);
      r.distanceKm = d2;
      return d2 <= maxPickupDistance;
    });
  }

  // ── Step 4: Stack optional filters ───────────────────────────────
  if (preferredTime) {
    const pref = new Date(preferredTime).getTime();
    candidates = candidates.filter((r) => {
      const ts = r.departureTimestamp || r.departureTime;
      const dep = ts?.toDate?.()?.getTime() ?? 0;
      return Math.abs(dep - pref) <= 30 * 60 * 1000; // ±30 min
    });
  }
  if (seatsNeeded) {
    candidates = candidates.filter((r) => r.seatsLeft >= seatsNeeded);
  }

  // ── Step 5: Attach computed fields ───────────────────────────────
  candidates = candidates.map((r) => ({
    ...r,
    farePerPerson: calculateFarePerPerson(r.totalFare, (r.joinedMembers ?? []).length),
  }));

  if (maxFare) {
    candidates = candidates.filter((r) => r.farePerPerson <= maxFare);
  }

  // ── Step 6: Sort ─────────────────────────────────────────────────
  candidates.sort((a, b) => {
    if ((a.detourKm ?? 0)  !== (b.detourKm ?? 0))   return (a.detourKm ?? 0)  - (b.detourKm ?? 0);
    if ((a.distanceKm ?? 0) !== (b.distanceKm ?? 0)) return (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
    
    const tsA = a.departureTimestamp || a.departureTime;
    const tsB = b.departureTimestamp || b.departureTime;
    const aT = tsA?.toDate?.()?.getTime() ?? 0;
    const bT = tsB?.toDate?.()?.getTime() ?? 0;
    
    if (aT !== bT) return aT - bT;
    return a.farePerPerson - b.farePerPerson;
  });

  return candidates;
}

/**
 * One-shot fetch of filtered rides.
 */
export async function findRides(currentUid, userLat, userLng, filters = {}) {
  const q = query(
    collection(db, "rides"),
    where("status", "==", "active")
  );
  const snap = await getDocs(q);
  const raw  = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return applyPipeline(raw, currentUid, userLat, userLng, filters);
}

/**
 * Real-time subscription that re-runs the full pipeline on every update.
 * Returns an unsubscribe function.
 */
export function subscribeToRides(currentUid, userLat, userLng, filters = {}, onUpdate) {
  const q = query(
    collection(db, "rides"),
    where("status", "==", "active")
  );

  return onSnapshot(q, (snap) => {
    const raw     = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const results = applyPipeline(raw, currentUid, userLat, userLng, filters);
    onUpdate(results);
  });
}
