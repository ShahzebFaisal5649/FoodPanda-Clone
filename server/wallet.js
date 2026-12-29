// A customer's points and credit at one kitchen, always worked out from the records themselves.
import { orderOut } from './lib.js';
import { liveState } from '../shared/tracking.js';
import { earnedPoints } from '../shared/rewards.js';

export async function wallets(q, userId) {
  // A kitchen's own team earns nothing from it.
  const orders = (await q(
    `select o.* from zestrun.orders o join zestrun.restaurants r on r.id = o.restaurant_id
     where o.user_id = $1 and r.owner_id is distinct from $1`, [userId])).map(orderOut);
  const credits = await q(
    'select restaurant_id, sum(credit)::int as n from zestrun.tickets where user_id = $1 and restaurant_id is not null group by restaurant_id', [userId]);
  const byKitchen = new Map();
  const of = (id) => byKitchen.get(id) || byKitchen.set(id, { restaurantId: id, points: 0, pending: 0, credit: 0 }).get(id);
  for (const o of orders) {
    const status = liveState(o).status;
    if (status === 'cancelled') continue;
    const w = of(o.restaurantId);
    w.points -= o.pointsUsed;
    w.credit -= o.creditUsed;
    if (status === 'delivered') w.points += earnedPoints(o);
    else w.pending += earnedPoints(o);
  }
  for (const c of credits) of(c.restaurant_id).credit += c.n;
  return [...byKitchen.values()].map((w) => ({ ...w, points: Math.max(0, w.points), credit: Math.max(0, w.credit) }));
}

export const walletFor = async (q, userId, restaurantId) =>
  (await wallets(q, userId)).find((w) => w.restaurantId === restaurantId) || { restaurantId, points: 0, pending: 0, credit: 0 };
