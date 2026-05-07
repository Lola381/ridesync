/**
 * Haversine formula — calculates great-circle distance between two
 * lat/lng points. Returns distance in km rounded to 1 decimal.
 */
function toRad(deg) {
  return deg * (Math.PI / 180);
}

export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R    = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = R * c;

  return Math.round(km * 10) / 10; // 1 decimal place
}
