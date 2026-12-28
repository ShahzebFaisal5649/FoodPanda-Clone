import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cartTotals, discountFor, pantryTotals, unitPrice } from '../shared/pricing.js';
import { liveState, canCancel } from '../shared/tracking.js';
import { matchReorder } from '../src/features/order-tracking/reorder.js';

const items = [{ price: 400, qty: 2 }, { price: 100, qty: 1 }];

test('cart totals add the delivery fee and drop it for pickup', () => {
  assert.deepEqual(cartTotals(items, null, 59), { subtotal: 900, discount: 0, deliveryFee: 59, total: 959 });
  assert.equal(cartTotals(items, null, 59, true).total, 900);
  assert.equal(cartTotals([], null, 59).total, 0);
  assert.equal(cartTotals(items, null, 59, false, 100).total, 1059);
  assert.equal(cartTotals(items, null, 59, true, 100).total, 900);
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

test('estimated orders advance with time; kitchen-run orders wait for the kitchen', () => {
  const t0 = Date.parse('2026-01-01T00:00:00Z');
  const order = { status: 'placed', auto: true, etaMins: 30, placedAt: new Date(t0) };
  assert.equal(liveState(order, t0).status, 'placed');
  assert.equal(liveState(order, t0 + 3 * 60000).status, 'preparing');
  assert.equal(liveState(order, t0 + 31 * 60000).status, 'delivered');
  assert.equal(liveState({ ...order, auto: false }, t0 + 31 * 60000).status, 'placed');
  assert.equal(liveState({ ...order, status: 'cancelled' }, t0).status, 'cancelled');
  assert.equal(canCancel(order, t0), true);
  assert.equal(canCancel(order, t0 + 20 * 60000), false);
});

test('option labels are priced strictly', () => {
  const dish = { price: 1000, variants: [{ required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 250 }] }], addons: [{ name: 'Extra Sauce', price: 60 }] };
  assert.equal(unitPrice(dish, 'Large + Extra Sauce'), 1310);
  assert.equal(unitPrice(dish, 'Regular'), 1000);
  assert.equal(unitPrice(dish, '-'), null);
  assert.equal(unitPrice(dish, 'Regular + Free Stuff'), null);
  assert.equal(unitPrice(dish, 'Large + Extra Sauce, Extra Sauce'), null);
  assert.equal(unitPrice({ price: 200 }, '-'), 200);
});

test('reorder uses current prices and reports missing dishes', () => {
  const menu = [{ id: 1, name: 'Pizza', price: 1000, variants: [{ options: [{ label: 'Large', priceDelta: 250 }] }], addons: [{ name: 'Extra Sauce', price: 60 }] }];
  const { lines, missing } = matchReorder({ items: [{ menuItemId: 1, name: 'Pizza', qty: 2, variantLabel: 'Large + Extra Sauce' }, { menuItemId: 9, name: 'Gone', qty: 1 }] }, menu);
  assert.deepEqual([lines[0].price, lines[0].qty, missing], [1310, 2, 1]);
});
