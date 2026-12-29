// Sales figures for a kitchen, worked out from its own orders. Times are Pakistan time.
import { PKT } from './hours.js';
import { liveState } from './tracking.js';

export function insights(orders, { days = 30, now = Date.now() } = {}) {
  const day = (t) => Math.floor((t + PKT) / 86400000);
  const from = day(now) - (days - 1);
  const inRange = orders.map((o) => ({ ...o, live: liveState(o, now).status, at: new Date(o.placedAt).getTime() }))
    .filter((o) => day(o.at) >= from);
  const kept = inRange.filter((o) => o.live !== 'cancelled');
  const delivered = kept.filter((o) => o.live === 'delivered');
  const sales = delivered.reduce((s, o) => s + o.total - o.tip, 0);

  const dishes = new Map();
  for (const o of kept) {
    for (const i of o.items) {
      const row = dishes.get(i.name) || { name: i.name, qty: 0, value: 0 };
      row.qty += i.qty;
      row.value += i.qty * i.priceAtOrder;
      dishes.set(i.name, row);
    }
  }
  const hours = Array.from({ length: 24 }, () => 0);
  const weekdays = Array.from({ length: 7 }, () => 0);
  const customers = new Map();
  for (const o of kept) {
    const local = new Date(o.at + PKT);
    hours[local.getUTCHours()] += 1;
    weekdays[local.getUTCDay()] += 1;
    customers.set(o.userId, (customers.get(o.userId) || 0) + 1);
  }
  const daily = Array.from({ length: days }, (_, i) => {
    const d = from + i;
    const list = kept.filter((o) => day(o.at) === d);
    return { day: new Date(d * 86400000).toISOString().slice(0, 10), orders: list.length, value: list.reduce((s, o) => s + o.total - o.tip, 0) };
  });

  return {
    orders: inRange.length,
    cancelled: inRange.length - kept.length,
    delivered: delivered.length,
    sales,
    average: delivered.length ? Math.round(sales / delivered.length) : 0,
    customers: customers.size,
    returning: [...customers.values()].filter((n) => n > 1).length,
    dishes: [...dishes.values()].sort((a, b) => b.qty - a.qty || b.value - a.value).slice(0, 10),
    hours, weekdays, daily,
  };
}

// A leading =, +, -, @ or tab would run as a formula in a spreadsheet.
const cell = (value) => {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export function ordersCsv(orders, now = Date.now()) {
  const head = ['Order', 'Placed (Pakistan time)', 'Kitchen', 'Status', 'Method', 'Items', 'Subtotal', 'Discount', 'Points', 'Credit', 'Delivery fee', 'Tip', 'Cash total', 'Promo code'];
  const rows = orders.map((o) => [
    o.id, new Date(new Date(o.placedAt).getTime() + PKT).toISOString().slice(0, 16).replace('T', ' '), o.restaurantName, liveState(o, now).status,
    o.deliveryType, o.items.map((i) => `${i.qty} x ${i.name}`).join('; '), o.subtotal, o.discount, o.pointsUsed || 0, o.creditUsed || 0, o.deliveryFee, o.tip, o.total, o.promoCode || '',
  ]);
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
