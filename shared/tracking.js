// Order stages. Kitchens with their own team move an order by hand. For listings that Zestrun
// manages itself the stage is an estimate from the time the order was placed.
export const STAGES = ['placed', 'preparing', 'picked_up', 'on_the_way', 'delivered'];
const AT = { placed: 0, preparing: 0.05, picked_up: 0.45, on_the_way: 0.5, delivered: 1 };

export function liveState(order, now = Date.now()) {
  if (order.status === 'cancelled') return { status: 'cancelled', ride: 0, etaSec: 0 };
  const eta = (order.etaMins || 30) * 60;
  // An order booked ahead starts cooking just in time for its slot.
  const due = order.scheduledFor ? new Date(order.scheduledFor).getTime() - eta * 1000 : 0;
  const since = order.statusAt ? new Date(order.statusAt).getTime() : Math.max(new Date(order.placedAt).getTime(), due);
  const wait = Math.max(0, (since - now) / 1000);
  const elapsed = Math.max(0, (now - since) / 1000);
  let t = AT[order.status] ?? 0;
  if (order.auto) t = Math.min(1, t + elapsed / eta);
  else if (order.status === 'on_the_way') t = Math.min(0.97, t + elapsed / eta);
  const status = order.auto ? [...STAGES].reverse().find((s) => t >= AT[s]) : order.status;
  const ride = status === 'delivered' ? 1 : Math.min(1, Math.max(0, (t - AT.picked_up) / (1 - AT.picked_up)));
  const etaSec = status === 'delivered' ? 0 : Math.ceil((1 - t) * eta + wait);
  return { status, ride, etaSec };
}

export const canCancel = (order, now = Date.now()) => ['placed', 'preparing'].includes(liveState(order, now).status);
