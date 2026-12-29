// Group orders: the host shares a code, everyone adds their own dishes, the host checks out once.
// The code is the invitation, so it is long and random; prices always come from the menu.
import { randomBytes } from 'node:crypto';
import { fail, v, rateLimit, restaurantOut, orderOut, RATED } from '../lib.js';
import { unitPrice } from '../../shared/pricing.js';
import { liveState } from '../../shared/tracking.js';

const HOURS = 24;
const MAX_LINES = 30;
const MAX_PEOPLE = 12;

const newCode = () => [...randomBytes(10)].map((b) => 'ABCDEFGHJKMNPQRSTVWXYZ23456789'[b % 30]).join('');

async function find(q, code, lock = false) {
  const clean = String(code || '').toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(clean)) fail(404, 'That group order was not found.');
  const [g] = await q(`select * from zestrun.group_orders where code = $1${lock ? ' for update' : ''}`, [clean]);
  if (!g) fail(404, 'That group order was not found.');
  return g;
}

const openOnly = (g) => {
  if (g.status !== 'open') fail(409, 'This group order has already been closed.');
  if (new Date(g.expires_at) < new Date()) fail(409, 'This group order has expired. Start a new one.');
};

const linesOf = (q, code) => q(
  `select l.*, u.name as person, m.name, m.price, m.variants, m.addons, m.image, m.available from zestrun.group_lines l
   join zestrun.users u on u.id = l.user_id left join zestrun.menu_items m on m.id = l.menu_item_id where l.code = $1 order by l.id`, [code]);

/** The host's checkout: the basket is whatever the group added, never what the browser sends. */
export async function groupBasket(q, me, code) {
  const g = await find(q, code, true);
  if (g.host_id !== me.id) fail(403, 'Only the person who started the group order can place it.');
  openOnly(g);
  const merged = new Map();
  for (const l of await linesOf(q, g.code)) {
    const key = `${l.menu_item_id}|${l.variant_label}`;
    const row = merged.get(key) || { menuItemId: l.menu_item_id, variantLabel: l.variant_label, qty: 0 };
    row.qty += l.qty;
    merged.set(key, row);
  }
  if (!merged.size) fail(400, 'Nobody has added a dish yet.');
  return { code: g.code, restaurantId: g.restaurant_id, items: [...merged.values()] };
}

async function view(db, me, g) {
  const [r] = await db.query(`${RATED} where r.id = $1`, [g.restaurant_id]);
  const lines = (await linesOf(db.query, g.code)).map((l) => {
    const price = l.available ? unitPrice(l, l.variant_label) : null;
    return { id: l.id, userId: l.user_id, person: l.person.split(' ')[0], menuItemId: l.menu_item_id, name: l.name || 'A dish no longer sold',
      image: l.image, variantLabel: l.variant_label, qty: l.qty, price, mine: l.user_id === me.id };
  });
  let status = g.status;
  if (status === 'open' && new Date(g.expires_at) < new Date()) status = 'expired';
  let stage = null;
  if (g.order_id) {
    const [order] = await db.query('select * from zestrun.orders where id = $1', [g.order_id]);
    if (order) stage = liveState(orderOut(order)).status;
  }
  const [host] = await db.query('select name from zestrun.users where id = $1', [g.host_id]);
  return {
    group: {
      code: g.code, status, locked: g.locked, isHost: g.host_id === me.id, hostId: g.host_id, hostName: host.name.split(' ')[0],
      orderId: g.host_id === me.id ? g.order_id : null, stage, expiresAt: g.expires_at, restaurant: restaurantOut(r), lines,
    },
  };
}

export default [
  ['POST', '/groups', async ({ db, me, body }) => {
    await rateLimit(db, `group:${me.id}`, 10, 3600);
    const [r] = await db.query("select id from zestrun.restaurants where id = $1 and status = 'live'", [v.id(body.restaurantId, 'Restaurant')]);
    if (!r) fail(404, 'That kitchen is no longer listed.');
    const [g] = await db.query(
      'insert into zestrun.group_orders (code, host_id, restaurant_id, expires_at) values ($1,$2,$3, now() + make_interval(hours => $4)) returning *',
      [newCode(), me.id, r.id, HOURS]);
    return view(db, me, g);
  }],
  ['GET', '/groups/:code', async ({ db, me, params }) => {
    await rateLimit(db, `group-read:${me.id}`, 1200, 900);
    return view(db, me, await find(db.query, params.code));
  }],
  ['POST', '/groups/:code/lines', async ({ db, me, params, body }) => {
    await rateLimit(db, `group-line:${me.id}`, 120, 3600);
    const g = await db.tx(async (q) => {
      const g = await find(q, params.code, true);
      openOnly(g);
      if (g.locked && g.host_id !== me.id) fail(409, 'The host has locked the basket.');
      const [dish] = await q('select * from zestrun.menu_items where id = $1 and restaurant_id = $2 and available', [v.id(body.menuItemId, 'Dish'), g.restaurant_id]);
      if (!dish) fail(409, 'That dish is not on this menu.');
      const label = typeof body.variantLabel === 'string' ? body.variantLabel.slice(0, 200) : '-';
      if (unitPrice(dish, label) == null) fail(409, `Choose the options for ${dish.name}.`);
      const qty = v.int(body.qty ?? 1, 'Quantity', 1, 30);
      const lines = await q('select * from zestrun.group_lines where code = $1', [g.code]);
      const people = new Set(lines.map((l) => l.user_id));
      if (!people.has(me.id) && people.size >= MAX_PEOPLE) fail(409, `A group order takes ${MAX_PEOPLE} people at most.`);
      const same = lines.filter((l) => l.menu_item_id === dish.id && l.variant_label === label);
      if (same.reduce((s, l) => s + l.qty, 0) + qty > 30) fail(409, 'That is as many of one dish as an order can hold.');
      const mine = same.find((l) => l.user_id === me.id);
      if (mine) await q('update zestrun.group_lines set qty = qty + $2 where id = $1', [mine.id, qty]);
      else {
        if (lines.length >= MAX_LINES) fail(409, 'This group order is full.');
        await q('insert into zestrun.group_lines (code, user_id, menu_item_id, qty, variant_label) values ($1,$2,$3,$4,$5)', [g.code, me.id, dish.id, qty, label]);
      }
      return g;
    });
    return view(db, me, g);
  }],
  ['DELETE', '/groups/:code/lines/:id', async ({ db, me, params }) => {
    const g = await find(db.query, params.code);
    openOnly(g);
    if (g.locked && g.host_id !== me.id) fail(409, 'The host has locked the basket.');
    const gone = await db.query('delete from zestrun.group_lines where id = $1 and code = $2 and (user_id = $3 or $4) returning 1',
      [v.id(params.id, 'Line'), g.code, me.id, g.host_id === me.id]);
    if (!gone.length) fail(404, 'That dish is not yours to remove.');
    return view(db, me, g);
  }],
  ['PATCH', '/groups/:code', async ({ db, me, params, body }) => {
    const g = await find(db.query, params.code);
    if (g.host_id !== me.id) fail(403, 'Only the host can do that.');
    openOnly(g);
    const [next] = await db.query('update zestrun.group_orders set locked = $2, status = $3 where code = $1 returning *',
      [g.code, 'locked' in body ? !!body.locked : g.locked, body.close ? 'closed' : g.status]);
    return view(db, me, next);
  }],
];
