// What each person in a group order owes. Food is their own; the discount and rewards are shared
// in proportion to it; delivery fee and tip are split evenly. The host absorbs the odd rupees.
export function splitShares(members, order) {
  const eating = members.filter((m) => m.subtotal > 0);
  if (!eating.length) return [];
  const food = eating.reduce((s, m) => s + m.subtotal, 0);
  const off = (order.discount || 0) + (order.pointsUsed || 0) + (order.creditUsed || 0);
  const extra = (order.deliveryFee || 0) + (order.tip || 0);
  const total = food - off + extra;
  const shares = eating.map((m) => ({ ...m, owes: Math.max(0, Math.floor(m.subtotal - (off * m.subtotal) / food + extra / eating.length)) }));
  const host = shares.find((m) => m.host) || shares[0];
  host.owes += total - shares.reduce((s, m) => s + m.owes, 0);
  return shares;
}
