import { api } from '../../shared/services/api';

export const createOrder = (body) => api('/orders', { method: 'POST', body }).then((d) => d.order);
export const fetchOrderById = (id) =>
  api(`/orders/${Number(id) || 0}`).then((d) => d.order, (e) => { if (e.status === 404) return null; throw e; });
export const fetchMyOrders = () => api('/orders').then((d) => d.orders);
export const cancelOrder = (id) => api(`/orders/${id}/cancel`, { method: 'POST' });
export const validatePromoCode = (code, subtotal) => api('/promos/check', { method: 'POST', body: { code, subtotal } }).then((d) => d.promo);
export const newClientKey = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Stage labels; timing lives in shared/tracking.js
export const ORDER_STATUS_STEPS = [
  { key: 'placed', label: 'Order placed', desc: 'The kitchen has your order' },
  { key: 'preparing', label: 'Preparing', desc: 'Your food is being cooked' },
  { key: 'picked_up', label: 'Picked up', desc: 'A rider has collected the order' },
  { key: 'on_the_way', label: 'On the way', desc: 'Your order is heading to you' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your meal' },
];

const PICKUP_STEPS = {
  picked_up: { label: 'Packed', desc: 'Your order is bagged at the counter' },
  on_the_way: { label: 'Ready', desc: 'Ready for you to collect' },
  delivered: { label: 'Collected', desc: 'Enjoy your meal' },
};

export const stepsFor = (order) =>
  order?.deliveryType === 'pickup' ? ORDER_STATUS_STEPS.map((s) => ({ ...s, ...PICKUP_STEPS[s.key] })) : ORDER_STATUS_STEPS;

export const getStatusIndex = (status) => ORDER_STATUS_STEPS.findIndex((s) => s.key === status);
export const etaLabel = (sec) => (sec >= 90 ? `${Math.ceil(sec / 60)} min` : sec > 0 ? 'under 2 min' : '');
