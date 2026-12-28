// A customer's own things. Every query is scoped to the signed-in user.
import { fail, v, rateLimit } from '../lib.js';

const favouritesOf = async (q, userId) =>
  ({ favorites: (await q('select type, target_id from zestrun.favorites where user_id = $1', [userId])).map((f) => ({ type: f.type, id: f.target_id })) });

const addressesOf = async (q, userId) => ({
  addresses: (await q('select id, label, city, line, is_default from zestrun.addresses where user_id = $1 order by is_default desc, id', [userId]))
    .map((a) => ({ id: a.id, label: a.label, city: a.city, line: a.line, isDefault: a.is_default })),
});

// Keeps only the fields the basket needs; prices here are previews and are never trusted at checkout.
function cleanCart(data) {
  const lines = (list, keys) => (Array.isArray(list) ? list.slice(0, 40) : []).map((l) => Object.fromEntries(keys.map((k) => {
    const value = l?.[k];
    return [k, typeof value === 'string' ? value.slice(0, 400) : Number.isFinite(value) ? value : null];
  })));
  return {
    items: lines(data?.items, ['menuItemId', 'restaurantId', 'restaurantName', 'name', 'image', 'price', 'qty', 'variantLabel']),
    pantry: lines(data?.pantry, ['id', 'name', 'image', 'price', 'originalPrice', 'qty', 'category']),
  };
}

export default [
  ['GET', '/cart', async ({ db, me }) => {
    const [row] = await db.query('select data from zestrun.carts where user_id = $1', [me.id]);
    return row?.data || { items: [], pantry: [] };
  }],
  ['PUT', '/cart', async ({ db, me, body }) => {
    await db.query(
      `insert into zestrun.carts (user_id, data) values ($1, $2::jsonb)
       on conflict (user_id) do update set data = excluded.data, updated_at = now()`, [me.id, JSON.stringify(cleanCart(body))]);
    return { ok: true };
  }],

  ['GET', '/favorites', async ({ db, me }) => favouritesOf(db.query, me.id)],
  ['POST', '/favorites', async ({ db, me, body }) => {
    const type = v.oneOf(body.type, ['restaurant', 'shop'], 'Type');
    const id = v.id(body.id);
    const gone = await db.query('delete from zestrun.favorites where user_id = $1 and type = $2 and target_id = $3 returning 1', [me.id, type, id]);
    if (!gone.length) {
      const table = type === 'shop' ? 'zestrun.shops' : 'zestrun.restaurants';
      if (!(await db.query(`select 1 from ${table} where id = $1`, [id])).length) fail(404, 'That place was not found.');
      await db.query('insert into zestrun.favorites (user_id, type, target_id) values ($1,$2,$3) on conflict do nothing', [me.id, type, id]);
    }
    return { added: !gone.length, ...(await favouritesOf(db.query, me.id)) };
  }],

  ['GET', '/addresses', async ({ db, me }) => addressesOf(db.query, me.id)],
  ['POST', '/addresses', async ({ db, me, body }) => {
    await rateLimit(db, `address:${me.id}`, 40, 3600);
    const label = v.str(body.label || 'Home', 'Label', { max: 30 });
    const city = v.str(body.city, 'City', { max: 40 });
    const line = v.str(body.line, 'Address', { min: 5, max: 200 });
    const count = (await db.query('select count(*)::int as n from zestrun.addresses where user_id = $1', [me.id]))[0].n;
    if (count >= 10) fail(400, 'You can save up to 10 addresses. Remove one first.');
    await db.query('insert into zestrun.addresses (user_id, label, city, line, is_default) values ($1,$2,$3,$4,$5)', [me.id, label, city, line, count === 0]);
    return addressesOf(db.query, me.id);
  }],
  ['POST', '/addresses/:id/default', async ({ db, me, params }) => {
    const id = v.id(params.id, 'Address');
    if (!(await db.query('select 1 from zestrun.addresses where id = $1 and user_id = $2', [id, me.id])).length) fail(404, 'Address was not found.');
    await db.query('update zestrun.addresses set is_default = (id = $1) where user_id = $2', [id, me.id]);
    return addressesOf(db.query, me.id);
  }],
  ['DELETE', '/addresses/:id', async ({ db, me, params }) => {
    const gone = await db.query('delete from zestrun.addresses where id = $1 and user_id = $2 returning 1', [v.id(params.id, 'Address'), me.id]);
    if (!gone.length) fail(404, 'Address was not found.');
    return addressesOf(db.query, me.id);
  }],

  ['GET', '/notifications', async ({ db, me }) => ({
    notifications: (await db.query('select id, title, body, link, read, created_at from zestrun.notifications where user_id = $1 order by id desc limit 30', [me.id]))
      .map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, read: n.read, createdAt: n.created_at })),
  })],
  ['POST', '/notifications/read', async ({ db, me }) => {
    await db.query('update zestrun.notifications set read = true where user_id = $1', [me.id]);
    return { ok: true };
  }],

  ['POST', '/restaurants/:id/reviews', async ({ db, me, params, body }) => {
    const id = v.id(params.id, 'Restaurant');
    await rateLimit(db, `review:${me.id}`, 20, 3600);
    const rating = v.int(body.rating, 'Rating', 1, 5);
    const comment = v.str(body.comment, 'Review', { min: 3, max: 500 });
    const [r] = await db.query('select owner_id, name from zestrun.restaurants where id = $1', [id]);
    if (!r) fail(404, 'Restaurant was not found.');
    if (r.owner_id === me.id) fail(403, 'You cannot review your own kitchen.');
    const [bought] = await db.query("select 1 from zestrun.orders where user_id = $1 and restaurant_id = $2 and status <> 'cancelled' limit 1", [me.id, id]);
    if (!bought) fail(403, 'You can review a kitchen after ordering from it.');
    await db.query(
      `insert into zestrun.reviews (restaurant_id, user_id, rating, comment) values ($1,$2,$3,$4)
       on conflict (restaurant_id, user_id) do update set rating = excluded.rating, comment = excluded.comment, reply = '', created_at = now()`,
      [id, me.id, rating, comment]);
    return { ok: true };
  }],
  ['DELETE', '/reviews/:id', async ({ db, me, params }) => {
    const gone = await db.query('delete from zestrun.reviews where id = $1 and (user_id = $2 or $3) returning 1',
      [v.id(params.id, 'Review'), me.id, me.role === 'admin']);
    if (!gone.length) fail(404, 'Review was not found.');
    return { ok: true };
  }],
];
