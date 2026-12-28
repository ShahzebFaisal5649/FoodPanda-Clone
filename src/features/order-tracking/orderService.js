import { db } from '../../shared/services/db';
import { delay } from '../../shared/utils/delay';

export async function createOrder(data) {
  await delay();
  const id = await db.orders.add({
    ...data,
    placedAt: new Date(),
    status: 'placed',
  });
  return id;
}

export async function fetchOrderById(id) {
  await delay(100, 300);
  return db.orders.get(Number(id));
}

export async function fetchOrdersByUser(userId) {
  await delay();
  const orders = await db.orders.where('userId').equals(Number(userId)).toArray();
  return orders.sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));
}

export async function fetchAllOrders() {
  await delay();
  const orders = await db.orders.toArray();
  return orders.sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));
}

export async function updateOrderStatus(id, status) {
  await delay(200, 400);
  await db.orders.update(Number(id), { status, manualAt: status === 'cancelled' ? null : new Date() });
}

// Stage labels; timing lives in tracking.js
export const ORDER_STATUS_STEPS = [
  { key: 'placed', label: 'Order placed', desc: 'We received your order' },
  { key: 'preparing', label: 'Preparing', desc: 'The kitchen is preparing your food' },
  { key: 'picked_up', label: 'Picked up', desc: 'Your rider has collected the order' },
  { key: 'on_the_way', label: 'On the way', desc: 'Your order is heading to you' },
  { key: 'delivered', label: 'Delivered', desc: 'Your order has been delivered. Enjoy!' },
];

const PICKUP_STEPS = {
  picked_up: { label: 'Packed', desc: 'Your order is bagged at the counter' },
  on_the_way: { label: 'Ready', desc: 'Ready for you to collect' },
  delivered: { label: 'Collected', desc: 'Enjoy your meal!' },
};

export const stepsFor = (order) =>
  order?.deliveryType === 'pickup' ? ORDER_STATUS_STEPS.map((s) => ({ ...s, ...PICKUP_STEPS[s.key] })) : ORDER_STATUS_STEPS;

export function getStatusIndex(status) {
  return ORDER_STATUS_STEPS.findIndex(s => s.key === status);
}

export async function validatePromoCode(code, subtotal) {
  await delay(200, 400);
  const promo = await db.promoCodes.where('code').equals(code.toUpperCase().trim()).first();
  if (!promo) throw new Error('Promo code not found.');
  if (!promo.isActive) throw new Error('This promo code is no longer active.');
  if (new Date(promo.expiresAt) < new Date()) throw new Error('This promo code has expired.');
  if (subtotal < promo.minOrderValue) {
    throw new Error(`Minimum order of ₨\u00a0${promo.minOrderValue.toLocaleString()} required for this code.`);
  }
  return promo;
}
