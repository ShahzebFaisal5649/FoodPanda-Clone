import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.ADMIN_EMAIL = 'team@zestrun.test';
process.env.ADMIN_PASSWORD = 'admin-password-123';
const { handle } = await import('../server/app.js');
const { connectPglite, migrate } = await import('../server/db.js');

let db;
before(async () => { db = await migrate(await connectPglite()); });
after(() => db.close());

// A tiny client with its own cookie jar.
function client(ip) {
  let cookie = '';
  return async (method, path, body) => {
    const res = await handle({ method, path, body, ip, headers: { cookie, 'x-requested-with': 'zestrun' } }, db);
    if (res.headers['Set-Cookie']) cookie = res.headers['Set-Cookie'].split(';')[0];
    return { status: res.status, data: JSON.parse(res.body) };
  };
}

const diner = client('a'), rival = client('b'), partner = client('c'), admin = client('d'), other = client('e'), guest = client('f');
let kitchen, dish, sized, order, own;
const key = () => `k-${Math.random().toString(36).slice(2)}-xx`;
const basket = (extra = {}) => ({
  restaurantId: kitchen.id, items: [{ menuItemId: sized.id, qty: 2, variantLabel: 'Large + Extra Sauce' }],
  phone: '0300 1234567', address: 'House 4, Street 2, Islamabad', clientKey: key(), ...extra,
});

test('every table is created in the zestrun schema and none in public', async () => {
  const tables = await db.query("select table_schema as s, table_name as t from information_schema.tables where table_schema in ('public','zestrun')");
  assert.equal(tables.filter((r) => r.s === 'public').length, 0);
  assert.ok(tables.filter((r) => r.s === 'zestrun').length >= 14);
  await migrate(db); // a second cold start changes nothing
  assert.equal((await db.query('select count(*)::int as n from zestrun.restaurants'))[0].n, 36);
});

test('the catalogue is public and starts with no reviews, ratings or accounts for shoppers', async () => {
  const list = (await guest('GET', '/restaurants')).data.restaurants;
  assert.equal(list.length, 36);
  assert.ok(list.every((r) => r.rating === 0 && r.reviewCount === 0));
  assert.equal((await guest('GET', '/products')).data.products.length, 16);
  assert.equal((await guest('GET', '/shops')).data.shops.length, 32);
  assert.equal((await db.query('select count(*)::int as n from zestrun.users'))[0].n, 1); // the admin from the environment
  kitchen = list.find((r) => r.isOpen);
  const detail = (await guest('GET', `/restaurants/${kitchen.id}`)).data;
  sized = detail.items.find((i) => i.variants.length);
  dish = detail.items.find((i) => !i.variants.length);
});

test('accounts: hashing, duplicate email, CSRF header, roles cannot be chosen freely', async () => {
  const res = await diner('POST', '/signup', { name: 'Dina Diner', email: 'dina@example.com', password: 'a-long-password' });
  assert.equal(res.status, 200);
  assert.equal(res.data.user.role, 'customer');
  assert.match((await db.query("select password_hash from zestrun.users where email='dina@example.com'"))[0].password_hash, /^scrypt\$/);
  assert.equal((await rival('POST', '/signup', { name: 'Again', email: 'DINA@example.com', password: 'a-long-password' })).status, 409);
  assert.equal((await rival('POST', '/signup', { name: 'Eve', email: 'eve@example.com', password: 'a-long-password', role: 'admin' })).status, 400);
  assert.equal((await rival('POST', '/signup', { name: 'Ravi Rival', email: 'ravi@example.com', password: 'a-long-password' })).status, 200);
  assert.equal((await handle({ method: 'POST', path: '/signin', headers: {}, body: {} }, db)).status, 403);
  assert.equal((await guest('GET', '/orders')).status, 401);
  assert.equal((await client('z')('POST', '/signin', { email: 'dina@example.com', password: 'wrong-password' })).status, 401);
});

test('the server prices the order and ignores prices sent by the browser', async () => {
  const body = basket({ total: 1, subtotal: 1, items: [{ menuItemId: sized.id, qty: 2, variantLabel: 'Large + Extra Sauce', price: 1 }], tip: 100 });
  const res = await diner('POST', '/orders', body);
  assert.equal(res.status, 200, res.data.error);
  order = res.data.order;
  const unit = sized.price + 250 + 60;
  assert.equal(order.subtotal, unit * 2);
  assert.equal(order.total, unit * 2 + kitchen.deliveryFee + 100);
  assert.equal(order.paymentMethod, 'cod');
  assert.equal((await diner('POST', '/orders', body)).data.order.id, order.id, 'a double submit makes one order');
});

test('bad orders are refused', async () => {
  const bad = async (extra, status) => assert.equal((await diner('POST', '/orders', basket(extra))).status, status, JSON.stringify(extra));
  await bad({ items: [] }, 400);
  await bad({ items: [{ menuItemId: sized.id, qty: -3, variantLabel: 'Large' }] }, 400);
  await bad({ items: [{ menuItemId: sized.id, qty: 1, variantLabel: 'Gigantic' }] }, 409);
  await bad({ items: [{ menuItemId: 999999, qty: 1 }] }, 409);
  await bad({ tip: -500 }, 400);
  await bad({ phone: 'abc' }, 400);
  await bad({ address: '' }, 400);
  await bad({ promoCode: 'NOPE' }, 404);
});

test('promo codes and pickup change the total on the server', async () => {
  const res = await diner('POST', '/orders', basket({ promoCode: 'zest20', deliveryType: 'pickup', tip: 100 }));
  const o = res.data.order;
  assert.equal(o.discount, Math.round(o.subtotal * 0.2));
  assert.equal(o.deliveryFee, 0);
  assert.equal(o.tip, 0);
  assert.equal(o.total, o.subtotal - o.discount);
  const pantry = await diner('POST', '/orders', { kind: 'pantry', items: [{ id: 1, qty: 2 }], phone: '03001234567', address: 'House 4, Islamabad', clientKey: key() });
  assert.equal(pantry.data.order.total, 840 + 49 + 42);
});

test('a second account cannot see or touch the first one', async () => {
  assert.equal((await rival('GET', '/orders')).data.orders.length, 0);
  assert.equal((await rival('GET', `/orders/${order.id}`)).status, 404);
  assert.equal((await rival('POST', `/orders/${order.id}/cancel`)).status, 404);
  const added = await diner('POST', '/addresses', { label: 'Home', city: 'Islamabad', line: 'House 4, Street 2' });
  const id = added.data.addresses[0].id;
  assert.equal((await rival('DELETE', `/addresses/${id}`)).status, 404);
  assert.equal((await rival('GET', '/addresses')).data.addresses.length, 0);
  await diner('POST', '/favorites', { type: 'restaurant', id: kitchen.id });
  assert.equal((await diner('GET', '/favorites')).data.favorites.length, 1);
  assert.equal((await rival('GET', '/favorites')).data.favorites.length, 0);
  await diner('PUT', '/cart', { items: [{ menuItemId: dish.id, qty: 1, name: dish.name }], pantry: [] });
  assert.equal((await diner('GET', '/cart')).data.items.length, 1);
  assert.equal((await rival('GET', '/cart')).data.items.length, 0);
  assert.equal((await rival('GET', '/manage/orders')).status, 403);
  assert.equal((await rival('GET', '/admin/users')).status, 403);
});

test('reviews need an order, and the rating comes only from real reviews', async () => {
  assert.equal((await rival('POST', `/restaurants/${kitchen.id}/reviews`, { rating: 5, comment: 'Never ordered' })).status, 403);
  assert.equal((await diner('POST', `/restaurants/${kitchen.id}/reviews`, { rating: 4, comment: 'Not here yet' })).status, 403, 'ordered but not delivered');
  await db.query("update zestrun.orders set placed_at = now() - interval '3 hours' where id = $1", [order.id - 0]);
  await db.query("update zestrun.orders set placed_at = now() - interval '3 hours' where restaurant_id = $1 and status <> 'cancelled'", [kitchen.id]);
  assert.equal((await diner('POST', `/restaurants/${kitchen.id}/reviews`, { rating: 4, comment: 'Arrived warm' })).status, 200);
  assert.equal((await diner('POST', `/restaurants/${kitchen.id}/reviews`, { rating: 2, comment: 'Changed my mind' })).status, 200);
  const r = (await guest('GET', `/restaurants/${kitchen.id}`)).data.restaurant;
  assert.equal(r.reviewCount, 1);
  assert.equal(r.rating, 2);
});

test('cancelling works once and only early', async () => {
  order = (await diner('POST', '/orders', basket())).data.order;
  assert.equal((await diner('POST', `/orders/${order.id}/cancel`)).data.order.status, 'cancelled');
  assert.equal((await diner('POST', `/orders/${order.id}/cancel`)).status, 409);
});

test('a partner lists a kitchen, takes an order and moves it forward', async () => {
  await partner('POST', '/signup', { name: 'Pia Partner', email: 'pia@example.com', password: 'a-long-password', role: 'partner' });
  const made = await partner('POST', '/manage/restaurants', { name: 'Pia Kitchen', cuisines: 'Desi', city: 'Lahore', priceRange: 2, image: '/img/curry-bowls.jpg', deliveryTimeMins: 30, deliveryFee: 50, minOrder: 100, address: '12 Canal Road' });
  assert.equal(made.status, 200, made.data.error);
  own = made.data.restaurant;
  assert.equal(own.status, 'draft');
  assert.equal((await guest('GET', `/restaurants/${own.id}`)).status, 404);
  assert.equal((await partner('PATCH', `/manage/restaurants/${own.id}`, { status: 'live' })).status, 409);
  const item = (await partner('POST', `/manage/restaurants/${own.id}/menu`, { name: 'Daal', category: 'Mains', price: 300, image: '/img/curry-rice.jpg' })).data.item;
  assert.equal((await partner('PATCH', `/manage/restaurants/${own.id}`, { status: 'live' })).status, 200);
  assert.equal((await partner('PATCH', `/manage/restaurants/${kitchen.id}`, { isOpen: false })).status, 404, 'not their kitchen');
  assert.equal((await partner('GET', `/orders/${order.id}`)).status, 404, 'not their order');

  const placed = (await diner('POST', '/orders', { restaurantId: own.id, items: [{ menuItemId: item.id, qty: 1 }], phone: '03001234567', address: 'House 9, Lahore', clientKey: key() })).data.order;
  assert.equal(placed.auto, false);
  assert.equal(placed.total, 350);
  assert.equal((await partner('GET', '/manage/orders')).data.orders.length, 1);
  assert.equal((await partner('GET', '/notifications')).data.notifications.length, 1);
  assert.equal((await partner('PATCH', `/manage/orders/${placed.id}`, { status: 'preparing' })).status, 200);
  assert.equal((await partner('PATCH', `/manage/orders/${placed.id}`, { status: 'placed' })).status, 409);
  assert.match((await diner('GET', '/notifications')).data.notifications[0].title, /being prepared/);
  assert.equal((await other('POST', '/signup', { name: 'Other Partner', email: 'o@example.com', password: 'a-long-password', role: 'partner' })).status, 200);
  assert.equal((await other('GET', '/manage/orders')).data.orders.length, 0);
  assert.equal((await other('PATCH', `/manage/orders/${placed.id}`, { status: 'delivered' })).status, 404);
  assert.equal((await partner('GET', '/manage/summary')).data.orders, 1);
  assert.equal((await partner('DELETE', `/manage/restaurants/${own.id}`)).status, 409);
});

test('the admin from the environment manages codes, users and listings', async () => {
  assert.equal((await admin('POST', '/signin', { email: 'team@zestrun.test', password: 'admin-password-123' })).data.user.role, 'admin');
  assert.equal((await admin('POST', '/admin/promos', { code: 'NEW10', discountType: 'percent', value: 120, minOrderValue: 0, expiresAt: '2099-01-01' })).status, 400);
  assert.equal((await admin('POST', '/admin/promos', { code: 'NEW10', discountType: 'percent', value: 10, minOrderValue: 0, expiresAt: '2099-01-01' })).status, 200);
  assert.equal((await admin('GET', '/admin/users')).data.users.length, 5);
  assert.equal((await admin('GET', '/manage/restaurants')).data.restaurants.length, 37);
  assert.equal((await admin('PATCH', `/manage/restaurants/${own.id}`, { status: 'suspended' })).status, 200);
  assert.equal((await partner('PATCH', `/manage/restaurants/${own.id}`, { status: 'live' })).status, 403);
});

test('sign-in is rate limited in the database and sign-out ends the session', async () => {
  const attacker = client('brute');
  let last;
  for (let i = 0; i < 10; i++) last = await attacker('POST', '/signin', { email: 'dina@example.com', password: 'nope-nope' });
  assert.equal(last.status, 429);
  assert.equal((await diner('POST', '/signout')).status, 200);
  assert.equal((await diner('GET', '/orders')).status, 401);
});

test('a recovery code resets a forgotten password once', async () => {
  const first = client('r1'), later = client('r2'), email = 'lost@example.com';
  const made = (await first('POST', '/signup', { name: 'Lee Lost', email, password: 'first-password' })).data;
  assert.match(made.recoveryCode, /^([A-HJ-NP-Z2-9]{4}-){3}[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(made.user.hasRecovery, true);
  assert.equal((await later('POST', '/reset', { email, code: 'AAAA-AAAA-AAAA-AAAA', password: 'second-password' })).status, 400);
  const reset = await later('POST', '/reset', { email, code: made.recoveryCode.toLowerCase().replaceAll('-', ' '), password: 'second-password' });
  assert.equal(reset.status, 200);
  assert.equal((await first('GET', '/me')).data.user, null);
  assert.equal((await client('r3')('POST', '/reset', { email, code: made.recoveryCode, password: 'third-password' })).status, 400);
  assert.equal((await later('POST', '/me/recovery-code', { current: 'wrong-password' })).status, 400);
  const fresh = (await later('POST', '/me/recovery-code', { current: 'second-password' })).data.recoveryCode;
  assert.equal((await client('r4')('POST', '/reset', { email, code: reset.data.recoveryCode, password: 'third-password' })).status, 400);
  assert.equal((await client('r5')('POST', '/reset', { email, code: fresh, password: 'third-password' })).status, 200);
});

test('version 3 adds the recovery column to an existing database without reseeding', async () => {
  const count = async () => (await db.query('select count(*)::int as n from zestrun.restaurants'))[0].n;
  const before = await count();
  await db.query('alter table zestrun.users drop column recovery_hash');
  await db.query('update zestrun.meta set version = 2');
  await migrate(db);
  assert.equal(await count(), before);
  assert.ok((await db.query('select count(*)::int as n from zestrun.users where recovery_hash is null'))[0].n > 0);
});
