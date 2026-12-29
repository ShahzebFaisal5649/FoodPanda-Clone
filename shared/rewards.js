// Kitchen rewards. Points are earned and spent at the same kitchen, so one kitchen never pays
// for another's loyalty. One point is worth one rupee off food.
export const RUPEES_PER_POINT = 20;
export const MIN_REDEEM = 50;

export const earnedPoints = (order) =>
  Math.max(0, Math.floor((order.subtotal - order.discount - (order.pointsUsed || 0) - (order.creditUsed || 0)) / RUPEES_PER_POINT));

/** Takes points and kitchen credit off a basket total. Neither ever covers the rider's tip. */
export function applyWallet({ subtotal, discount, total, tip = 0 }, { points = 0, credit = 0 } = {}) {
  const pointsUsed = points >= MIN_REDEEM ? Math.min(points, Math.max(0, subtotal - discount)) : 0;
  const creditUsed = Math.min(Math.max(0, credit), Math.max(0, total - tip - pointsUsed));
  return { pointsUsed, creditUsed, total: total - pointsUsed - creditUsed };
}
