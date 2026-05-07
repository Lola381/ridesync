/**
 * Calculates CO2 saved by carpooling vs everyone driving alone.
 * Formula: distanceKm × 0.12 kg/km × (memberCount - 1 cars avoided)
 *
 * @param {number} distanceKm
 * @param {number} memberCount  total people in the cab (poster + joined)
 * @returns {number}  CO2 saved in kg, rounded to 2 decimals
 */
export function calculateCO2Saved(distanceKm, memberCount) {
  const kg = distanceKm * 0.12 * (memberCount - 1);
  return Math.round(kg * 100) / 100;
}
