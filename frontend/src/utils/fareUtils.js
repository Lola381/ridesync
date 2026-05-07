/**
 * Calculates fare each person pays.
 * Formula: totalFare ÷ (joinedMembersCount + 2)
 * (+2 accounts for poster + driver as base occupants)
 *
 * @param {number} totalFare
 * @param {number} joinedMembersCount  length of joinedMembers[]
 * @returns {number}
 */
export function calculateFarePerPerson(totalFare, joinedMembersCount) {
  const divisor = joinedMembersCount + 2;
  return Math.round((totalFare / divisor) * 100) / 100;
}
