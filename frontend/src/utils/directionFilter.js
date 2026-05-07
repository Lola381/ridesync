import { calculateDistance } from "./haversine";

/**
 * Checks whether a ride pickup is reasonably in the direction of the office,
 * measured as extra km (detour) compared to driving straight to office.
 *
 * D1 = user → office  (baseline straight-line distance)
 * D2 = user → ride pickup
 * D3 = ride pickup → office
 * detourKm = (D2 + D3) - D1
 *
 * @param {number} userLat
 * @param {number} userLng
 * @param {number} rideLat       ride pickup lat
 * @param {number} rideLng       ride pickup lng
 * @param {number} officeLat
 * @param {number} officeLng
 * @param {number} threshold     max acceptable detour in km (default 2.0)
 * @returns {{ passes: boolean, detourKm: number }}
 */
export function isRideInDirection(
  userLat, userLng,
  rideLat, rideLng,
  officeLat, officeLng,
  threshold = 2.0
) {
  const D1 = calculateDistance(userLat, userLng, officeLat, officeLng);
  const D2 = calculateDistance(userLat, userLng, rideLat,   rideLng);
  const D3 = calculateDistance(rideLat, rideLng, officeLat, officeLng);

  const detourKm = (D2 + D3) - D1;
  const rounded  = Math.round(detourKm * 10) / 10;

  return { passes: rounded <= threshold, detourKm: rounded };
}
