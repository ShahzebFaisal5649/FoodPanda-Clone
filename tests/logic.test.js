import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cartTotals, discountFor, pantryTotals } from '../src/shared/utils/pricing.js';
import { liveState, canCancel } from '../src/features/order-tracking/tracking.js';
import { matchReorder } from '../src/features/order-tracking/reorder.js';
import { menuItemError, promoError, restaurantError } from '../src/shared/utils/adminChecks.js';
import { hashPassword } from '../src/shared/utils/password.js';

const items = [{ price: 400, qty: 2 }, { price: 100, qty: 1 }];

test('cart totals add the delivery fee and drop it for pickup', () => {
  assert.deepEqual(cartTotals(items, null, 59), { subtotal: 900, discount: 0, deliveryFee: 59, total: 959 });
  assert.equal(cartTotals(items, null, 59, true).total, 900);
  assert.equal(cartTotals([], null, 59).total, 0);
});

test('promos respect their minimum and never exceed the subtotal', () => {
  const flat = { discountType: 'flat', value: 100, minOrderValue: 500 };
  assert.equal(discountFor(flat, 900), 100);
  assert.equal(discountFor(flat, 400), 0);
  assert.equal(discountFor({ discountType: 'flat', value: 999 }, 300), 300);
  assert.equal(discountFor({ discountType: 'percent', value: 20 }, 900), 180);
});

test('pantry totals follow the basket', () => {
  assert.deepEqual(pantryTotals(items), { subtotal: 900, deliveryFee: 49, tax: 45, total: 994 });
  assert.equal(pantryTotals([]).total, 0);
});

test('orders advance with time and honour admin and cancel states', () => {
  const t0 = Date.parse('2026-01-01T00:00:00Z');
  const order = { status: 'placed', placedAt: new Date(t0) };
  assert.equal(liveState(order, t0).status, 'placed');
  assert.equal(liveState(order, t0 + 5000).status, 'preparing');
  assert.equal(liveState(order, t0 + 27000).ride, 0.5);
  assert.equal(liveState(order, t0 + 999000).status, 'delivered');
  assert.equal(liveState({ ...order, status: 'on_the_way', manualAt: new Date(t0) }, t0).status, 'on_the_way');
  assert.equal(liveState({ ...order, status: 'cancelled' }, t0 + 999000).status, 'cancelled');
  assert.equal(canCancel(order, t0), true);
  assert.equal(canCancel(order, t0 + 30000), false);
});

test('passwords are hashed per account', async () => {
  const a = await hashPassword('demo123', 'A@x.demo');
  assert.equal(a, await hashPassword('demo123', 'a@x.demo'));
  assert.notEqual(a, await hashPassword('demo123', 'b@x.demo'));
  assert.equal(a.length, 64);
});

test('a tip is added to delivery orders only', () => {
  assert.equal(cartTotals(items, null, 59, false, 100).total, 1059);
  assert.equal(cartTotals(items, null, 59, true, 100).total, 900);
});

test('reorder uses current prices and reports missing dishes', () => {
  const menu = [{ id: 1, name: 'Pizza', price: 1000, variants: [{ options: [{ label: 'Large', priceDelta: 250 }] }], addons: [{ name: 'Extra Sauce', price: 60 }] }];
  const { lines, missing } = matchReorder({ items: [{ menuItemId: 1, name: 'Pizza', qty: 2, variantLabel: 'Large + Extra Sauce' }, { menuItemId: 9, name: 'Gone', qty: 1 }] }, menu);
  assert.deepEqual([lines[0].price, lines[0].qty, missing], [1310, 2, 1]);
});

test('admin forms reject impossible values', () => {
  const promo = { code: 'NEW10', discountType: 'percent', value: 10, minOrderValue: 0, expiresAt: '2099-01-01' };
  assert.equal(promoError(promo), null);
  assert.ok(promoError({ ...promo, value: 120 }));
  assert.ok(promoError(promo, [{ code: 'NEW10' }]));
  assert.ok(menuItemError({ name: 'A', category: 'B', price: '' }));
  assert.ok(restaurantError({ name: 'A', cuisines: 'B', deliveryFee: -1, minOrder: 0, deliveryTimeMins: 10, rating: 4 }));
});
