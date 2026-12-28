// Demo timeline: an order moves through every stage in under a minute.
export const TIMELINE = [
  { key: 'placed', at: 0 },
  { key: 'preparing', at: 4 },
  { key: 'picked_up', at: 10 },
  { key: 'on_the_way', at: 14 },
  { key: 'delivered', at: 44 },
];
const RIDE_START = TIMELINE[2].at;
const DONE = TIMELINE[TIMELINE.length - 1].at;

/**
 * Live state of an order at `now`. A status set by an admin (`manualAt`) or a
 * cancellation wins; the clock then continues from that stage.
 */
export function liveState(order, now = Date.now()) {
  if (order.status === 'cancelled') return { status: 'cancelled', ride: 0, etaSec: 0 };
  const manual = TIMELINE.find((s) => s.key === order.status);
  const from = order.manualAt && manual ? manual.at : 0;
  const since = new Date(order.manualAt || order.placedAt).getTime();
  const t = Math.min(DONE, from + Math.max(0, (now - since) / 1000));
  const status = [...TIMELINE].reverse().find((s) => t >= s.at).key;
  const ride = Math.min(1, Math.max(0, (t - RIDE_START) / (DONE - RIDE_START)));
  return { status, ride, etaSec: Math.ceil(DONE - t) };
}

export const canCancel = (order, now = Date.now()) =>
  ['placed', 'preparing'].includes(liveState(order, now).status);
