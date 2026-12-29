// Order ahead, rewards, group orders, the help desk and kitchen insights, against a real database.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { isOpenAt, slots, PKT } from '../shared/hours.js';
import { applyWallet, earnedPoints } from '../shared/rewards.js';
import { splitShares } from '../shared/group.js';
import { ordersCsv, insights } from '../shared/insights.js';

const { handle } = await import('../server/app.js');
const { connectPglite, migrate } = await import('../server/db.js');

let db;
before(async () => { db = await migrate(await connectPglite()); });
after(() => db.close());

function client(ip) {
  let cookie = '';
  return async (method, path, body) => {
    const res = await handle({ method, path, body, ip, headers: { cookie, 'x-requested-with': 'zestrun' } }, db);
    if (res.headers['Set-Cookie']) cookie = res.headers['Set-Cookie'].split(';')[0];
    return { status: res.status, data: JSON.parse(res.body) };
  };
}
const ok = async (promise) => { const res = await promise; assert.equal(res.status, 200, res.data.error); return res.data; };
const key = () => `k-${Math.random().toString(36).slice(2)}-xx`;
const signup = (who, name, role = 'customer') => ok(who('POST', '/signup', { name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, password: 'a-long-password', role }));

const chef = client('chef'), amna = client('amna'), bilal = client('bilal'), stranger = client('stranger');
let kitchen, daal, karahi;
const place = (who, extra = {}) => who('POST', '/orders', { restaurantId: kitchen.id, items: [{ menuItemId: karahi.id, qty: 1 }], phone: '03001234567', address: 'House 9, Lahore', clientKey: key(), ...extra });
const deliver = (id) => ok(chef('PATCH', `/manage/orders/${id}`, { status: 'delivered' }));

test('set up a kitchen with its own team', async () => {
  await signup(chef, 'Chef Cook', 'partner');
  await signup(amna, 'Amna Shah');
  await signup(bilal, 'Bilal Raza');
  await signup(stranger, 'Sana Other', 'partner');
  kitchen = (await ok(chef('POST', '/manage/restaurants', { name: 'Test Kitchen', cuisines: 'Desi', city: 'Lahore', priceRange: 2, image: '/img/curry-bowls.jpg', deliveryTimeMins: 30, deliveryFee: 50, minOrder: 100, address: '12 Canal Road' }))).restaurant;
  karahi = (await ok(chef('POST', `/manage/restaurants/${kitchen.id}/menu`, { name: 'Karahi', category: 'Mains', price: 2000, image: '/img/curry-rice.jpg' }))).item;
  daal = (await ok(chef('POST', `/manage/restaurants/${kitchen.id}/menu`, { name: '=Daal', category: 'Mains', price: 305, image: '/img/curry-rice.jpg' }))).item;
  await ok(chef('PATCH', `/manage/restaurants/${kitchen.id}`, { status: 'live' }));
});

test('opening hours and slots are worked out in Pakistan time', () => {
  const at = (day, h, m = 0) => Date.UTC(2026, 11, day, h, m) - PKT; // 27 Dec 2026 is a Sunday
  const week = [[660, 1380], null, null, null, null, [1080, 120], null];
  assert.ok(isOpenAt(week, at(27, 11)) && !isOpenAt(week, at(27, 23)) && !isOpenAt(week, at(28, 12)));
  assert.ok(isOpenAt(week, at(26, 1)), 'Friday night runs past midnight'); // 26th is Saturday
  assert.ok(isOpenAt(null, 0));
  const list = slots(week, at(27, 10), 30);
  assert.equal(list[0], at(27, 11));
  assert.ok(list.every((t) => isOpenAt(week, t)));
});

test('orders can be booked ahead, only inside opening hours', async () => {
  const soon = slots(null, Date.now(), 30)[2];
  const o = (await ok(place(amna, { scheduledFor: new Date(soon).toISOString() }))).order;
  assert.equal(new Date(o.scheduledFor).getTime(), soon);
  for (const bad of [Date.now() - 3600000, Date.now() + 10 * 86400000, soon + 60000]) {
    assert.equal((await place(amna, { scheduledFor: new Date(bad).toISOString() })).status, 409);
  }
  assert.equal((await place(amna, { scheduledFor: 'soon' })).status, 409);
  await ok(amna('POST', `/orders/${o.id}/cancel`));
  // Open only on a day that is not today: ordering now is refused, a slot on that day is accepted.
  const today = new Date(Date.now() + PKT).getUTCDay();
  const hours = Array.from({ length: 7 }, (_, d) => (d === (today + 1) % 7 ? [600, 1200] : null));
  assert.equal((await stranger('PATCH', `/manage/restaurants/${kitchen.id}`, { hours })).status, 404);
  assert.equal((await chef('PATCH', `/manage/restaurants/${kitchen.id}`, { hours: [[1, 1]] })).status, 400);
  await ok(chef('PATCH', `/manage/restaurants/${kitchen.id}`, { hours }));
  assert.equal((await place(amna)).status, 409);
  const later = (await ok(place(amna, { scheduledFor: new Date(slots(hours, Date.now(), 30)[0]).toISOString() }))).order;
  await ok(amna('POST', `/orders/${later.id}/cancel`));
  const busy = (await ok(chef('PATCH', `/manage/restaurants/${kitchen.id}`, { hours: null, busyMins: 20 }))).restaurant;
  assert.equal(busy.busyMins, 20);
  assert.equal((await ok(place(amna, { scheduledFor: null }))).order.etaMins, 50);
  assert.equal((await chef('PATCH', `/manage/restaurants/${kitchen.id}`, { busyMins: 500 })).status, 400);
  await ok(chef('PATCH', `/manage/restaurants/${kitchen.id}`, { busyMins: 0 }));
  await db.query("update zestrun.orders set status = 'cancelled' where status <> 'cancelled'");
});

test('rewards are earned on delivery, spent once, and only at the same kitchen', async () => {
  const first = (await ok(place(amna))).order;
  assert.equal((await ok(amna('GET', `/rewards/${kitchen.id}`))).wallet.points, 0);
  await deliver(first.id);
  assert.equal((await ok(amna('GET', `/rewards/${kitchen.id}`))).wallet.points, 100);
  assert.equal((await ok(bilal('GET', `/rewards/${kitchen.id}`))).wallet.points, 0);
  const spent = (await ok(place(amna, { usePoints: true, points: 99999 }))).order;
  assert.equal(spent.pointsUsed, 100);
  assert.equal(spent.total, 2000 + 50 - 100);
  assert.equal((await ok(place(amna, { usePoints: true }))).order.pointsUsed, 0, 'already spent');
  await ok(amna('POST', `/orders/${spent.id}/cancel`));
  assert.equal((await ok(amna('GET', `/rewards/${kitchen.id}`))).wallet.points, 100, 'cancelling gives them back');
  assert.equal(earnedPoints({ subtotal: 390, discount: 0, pointsUsed: 0 }), 19);
  assert.deepEqual(applyWallet({ subtotal: 100, discount: 0, total: 200, tip: 50 }, { points: 500, credit: 500 }), { pointsUsed: 100, creditUsed: 50, total: 50 });
  assert.equal(applyWallet({ subtotal: 100, discount: 0, total: 100 }, { points: 49 }).pointsUsed, 0);
});

test('the help desk is private to the customer and the kitchen, and credit is capped', async () => {
  const o = (await ok(place(bilal))).order;
  const path = `/orders/${o.id}/ticket`;
  assert.equal((await amna('POST', path, { reason: 'missing', message: 'Not my order' })).status, 404);
  assert.equal((await bilal('POST', path, { reason: 'bogus', message: 'Hello there' })).status, 400);
  const { ticketId } = await ok(bilal('POST', path, { reason: 'missing', message: 'The naan was missing.' }));
  assert.equal((await bilal('POST', path, { reason: 'missing', message: 'Again please' })).status, 409);
  assert.equal((await amna('GET', '/tickets')).data.tickets.length, 0);
  assert.equal((await stranger('GET', '/manage/tickets')).data.tickets.length, 0);
  assert.equal((await stranger('POST', `/tickets/${ticketId}/messages`, { body: 'Let me in' })).status, 404);
  assert.equal((await stranger('POST', `/manage/tickets/${ticketId}/resolve`, { credit: 10 })).status, 404);
  assert.equal((await amna('GET', '/manage/tickets')).status, 403);
  assert.equal((await chef('POST', `/manage/tickets/${ticketId}/resolve`, { credit: 100 })).status, 409, 'not delivered yet');
  await deliver(o.id);
  await ok(chef('POST', `/tickets/${ticketId}/messages`, { body: 'Sorry about that.' }));
  assert.equal((await chef('POST', `/manage/tickets/${ticketId}/resolve`, { credit: 999999 })).status, 400);
  assert.equal((await chef('POST', `/manage/tickets/${ticketId}/resolve`, { credit: -5 })).status, 400);
  await ok(chef('POST', `/manage/tickets/${ticketId}/resolve`, { credit: 200 }));
  assert.equal((await chef('POST', `/manage/tickets/${ticketId}/resolve`, { credit: 200 })).status, 409);
  await ok(bilal('POST', `/tickets/${ticketId}/messages`, { body: 'Thank you' }));
  const [t] = (await ok(bilal('GET', '/tickets'))).tickets;
  assert.equal(t.status, 'resolved', 'a thank-you does not reopen a request that got credit');
  assert.equal(t.messages.length, 3);
  const next = (await ok(place(bilal, { useCredit: true }))).order;
  assert.equal(next.creditUsed, 200);
  assert.equal(next.total, 2000 + 50 - 200);
  assert.equal((await ok(bilal('GET', `/rewards/${kitchen.id}`))).wallet.credit, 0);
});

test('a group order is built from the group basket, and only the host can place it', async () => {
  const { group } = await ok(amna('POST', '/groups', { restaurantId: kitchen.id }));
  const code = group.code;
  assert.equal((await client('nobody')('GET', `/groups/${code}`)).status, 401);
  assert.equal((await amna('GET', '/groups/AAAAAAAAAA')).status, 404);
  await ok(amna('POST', `/groups/${code}/lines`, { menuItemId: karahi.id, qty: 1 }));
  const joined = await ok(bilal('POST', `/groups/${code.toLowerCase()}/lines`, { menuItemId: daal.id, qty: 2, price: 1 }));
  assert.equal(joined.group.lines.find((l) => l.mine).price, 305);
  assert.equal((await bilal('POST', `/groups/${code}/lines`, { menuItemId: daal.id, qty: 30 })).status, 409);
  assert.equal((await bilal('POST', `/groups/${code}/lines`, { menuItemId: 1, qty: 1 })).status, 409, 'another kitchen\'s dish');
  const amnaLine = joined.group.lines.find((l) => !l.mine);
  assert.equal((await bilal('DELETE', `/groups/${code}/lines/${amnaLine.id}`)).status, 404);
  assert.equal((await bilal('PATCH', `/groups/${code}`, { locked: true })).status, 403);
  assert.equal((await place(bilal, { groupCode: code })).status, 403);
  await ok(amna('PATCH', `/groups/${code}`, { locked: true }));
  assert.equal((await bilal('POST', `/groups/${code}/lines`, { menuItemId: daal.id })).status, 409);
  const o = (await ok(place(amna, { groupCode: code, items: [{ menuItemId: karahi.id, qty: 30 }], tip: 100 }))).order;
  assert.equal(o.subtotal, 2000 + 610);
  assert.equal(o.total, 2610 + 50 + 100);
  assert.equal((await place(amna, { groupCode: code })).status, 409, 'placed once');
  const after = (await ok(bilal('GET', `/groups/${code}`))).group;
  assert.equal(after.status, 'ordered');
  assert.equal(after.orderId, null, 'members do not get the order itself');
  assert.equal((await bilal('GET', `/orders/${o.id}`)).status, 404);
  const shares = splitShares([{ id: 1, host: true, subtotal: 2000 }, { id: 2, subtotal: 610 }], o);
  assert.equal(shares.reduce((s, m) => s + m.owes, 0), o.total);
});

test('insights and the spreadsheet cover the kitchen\'s own orders only', async () => {
  assert.equal((await stranger('GET', `/manage/insights/${kitchen.id}/30`)).status, 404);
  assert.equal((await amna('GET', '/manage/insights/0/30')).status, 403);
  assert.equal((await chef('GET', '/manage/insights/0/400')).status, 400);
  assert.equal((await ok(stranger('GET', '/manage/insights/0/30'))).insights.orders, 0);
  const data = await ok(chef('GET', `/manage/insights/${kitchen.id}/30`));
  assert.ok(data.insights.delivered >= 2 && data.insights.cancelled >= 1);
  assert.equal(data.insights.dishes[0].name, 'Karahi');
  assert.equal(data.insights.daily.length, 30);
  assert.ok(data.orders.every((o) => o.phone === undefined && o.address === undefined));
  const csv = ordersCsv(data.orders);
  assert.match(csv.split('\r\n')[0], /^Order,/);
  assert.match(ordersCsv([{ ...data.orders[0], restaurantName: '=HYPERLINK("x")' }]), /"'=HYPERLINK\(""x""\)"/);
  assert.equal(insights([], { days: 7 }).average, 0);
});
