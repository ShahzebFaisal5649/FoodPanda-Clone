// The kitchen studio. A partner sees only their own kitchens; an admin sees everything.
import { fail, v, rateLimit, notify, RATED, restaurantOut, itemOut, orderOut, promoOut } from '../lib.js';
import { STAGES, liveState } from '../../shared/tracking.js';
import { insights } from '../../shared/insights.js';

export const needStaff = (me) => me.role === 'partner' || me.role === 'admin' || fail(403, 'This area is for kitchen partners.');
const needAdmin = (me) => me.role === 'admin' || fail(403, 'Only the Zestrun team can do that.');
const CITY_LIST = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Peshawar', 'Quetta'];

export async function ownRestaurant(q, me, id) {
  needStaff(me);
  const [r] = await q('select * from zestrun.restaurants where id = $1', [v.id(id, 'Restaurant')]);
  if (!r || (me.role !== 'admin' && r.owner_id !== me.id)) fail(404, 'Restaurant was not found.');
  return r;
}

const ownOrders = (q, me) => q(
  `select o.* from zestrun.orders o left join zestrun.restaurants r on r.id = o.restaurant_id
   where $1 or r.owner_id = $2 order by o.placed_at desc, o.id desc limit 500`, [me.role === 'admin', me.id]);

function restaurantFields(body) {
  const cuisines = (Array.isArray(body.cuisines) ? body.cuisines : String(body.cuisines || '').split(','))
    .map((c) => String(c).trim()).filter(Boolean);
  if (!cuisines.length || cuisines.length > 4) fail(400, 'Add one to four cuisines.');
  return [
    v.str(body.name, 'Name', { min: 2, max: 60 }), JSON.stringify(cuisines.map((c) => v.str(c, 'Cuisine', { max: 24 }))),
    v.oneOf(body.city, CITY_LIST, 'City'), v.int(body.priceRange, 'Price level', 1, 3), v.opt(body.description, 'Description', 300),
    v.image(body.image), v.int(body.deliveryTimeMins, 'Delivery time', 10, 120), v.int(body.deliveryFee, 'Delivery fee', 0, 1000),
    v.int(body.minOrder, 'Minimum order', 0, 10000), v.str(body.address, 'Street address', { min: 4, max: 160 }), !!body.hasOffers,
  ];
}
const COLUMNS = 'name, cuisines, city, price_range, description, image, delivery_time_mins, delivery_fee, min_order, address, has_offers';

function hoursValue(hours) {
  if (hours == null) return null;
  if (!Array.isArray(hours) || hours.length !== 7) fail(400, 'Give opening hours for all seven days.');
  const week = hours.map((day) => {
    if (day == null) return null;
    if (!Array.isArray(day) || day.length !== 2) fail(400, 'Each day needs an opening and a closing time.');
    const [from, to] = [v.int(day[0], 'Opening time', 0, 1439), v.int(day[1], 'Closing time', 0, 1439)];
    if (from === to) fail(400, 'Opening and closing times cannot be the same.');
    return [from, to];
  });
  if (week.every((d) => d === null)) fail(400, 'Keep at least one day open, or close the kitchen instead.');
  return JSON.stringify(week);
}

function options(list, label, shape) {
  if (list == null) return [];
  if (!Array.isArray(list) || list.length > 8) fail(400, `${label}: eight at most.`);
  return list.map(shape);
}

function itemFields(body) {
  const variants = options(body.variants, 'Choices', (g) => ({
    name: v.str(g?.name, 'Choice name', { max: 24 }), required: !!g?.required,
    options: options(g?.options, 'Options', (o) => ({ label: v.str(o?.label, 'Option', { max: 24 }).replace(/[,+]/g, ' '), priceDelta: v.int(o?.priceDelta ?? 0, 'Extra cost', 0, 5000) })),
  })).filter((g) => g.options.length);
  const addons = options(body.addons, 'Extras', (a) => ({ name: v.str(a?.name, 'Extra', { max: 24 }).replace(/[,+]/g, ' '), price: v.int(a?.price, 'Extra price', 0, 5000) }));
  return [
    v.str(body.category, 'Category', { max: 30 }), v.str(body.name, 'Dish name', { min: 2, max: 60 }), v.int(body.price, 'Price', 1, 100000),
    v.opt(body.description, 'Description', 200), v.image(body.image), !!body.isPopular, !!body.isVeg,
    JSON.stringify(variants), JSON.stringify(addons), body.available !== false,
  ];
}
const ITEM_COLUMNS = 'category, name, price, description, image, is_popular, is_veg, variants, addons, available';

export default [
  ['GET', '/manage/summary', async ({ db, me }) => {
    needStaff(me);
    const orders = (await ownOrders(db.query, me)).map(orderOut).map((o) => ({ ...o, live: liveState(o).status }));
    const [counts] = await db.query(
      `select (select count(*) from zestrun.restaurants where $1 or owner_id = $2)::int as restaurants,
              (select count(*) from zestrun.reviews v join zestrun.restaurants r on r.id = v.restaurant_id where $1 or r.owner_id = $2)::int as reviews,
              (select count(*) from zestrun.users where $1)::int as users`, [me.role === 'admin', me.id]);
    const days = [];
    for (let back = 13; back >= 0; back--) {
      const day = new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
      const list = orders.filter((o) => new Date(o.placedAt).toISOString().slice(0, 10) === day && o.live !== 'cancelled');
      days.push({ day, orders: list.length, value: list.reduce((s, o) => s + o.total, 0) });
    }
    return {
      ...counts, orders: orders.length, open: orders.filter((o) => !['delivered', 'cancelled'].includes(o.live)).length,
      revenue: orders.filter((o) => o.live === 'delivered').reduce((s, o) => s + o.total - o.tip, 0),
      days, recent: orders.slice(0, 6),
    };
  }],

  ['GET', '/manage/restaurants', async ({ db, me }) => {
    needStaff(me);
    const rows = await db.query(`${RATED} where $1 or r.owner_id = $2 order by r.owner_id is null, r.id`, [me.role === 'admin', me.id]);
    return { restaurants: rows.map(restaurantOut) };
  }],
  ['POST', '/manage/restaurants', async ({ db, me, body }) => {
    needStaff(me);
    await rateLimit(db, `listing:${me.id}`, 20, 3600);
    const count = (await db.query('select count(*)::int as n from zestrun.restaurants where owner_id = $1', [me.id]))[0].n;
    if (me.role !== 'admin' && count >= 5) fail(400, 'A partner account can hold five kitchens.');
    const fields = restaurantFields(body);
    const [r] = await db.query(
      `insert into zestrun.restaurants (${COLUMNS}, owner_id) values ($1,$2::jsonb,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
      [...fields, me.role === 'admin' ? null : me.id]);
    return { restaurant: restaurantOut(r) };
  }],
  ['PATCH', '/manage/restaurants/:id', async ({ db, me, params, body }) => {
    const r = await ownRestaurant(db.query, me, params.id);
    if ('name' in body) {
      await db.query(`update zestrun.restaurants set (${COLUMNS}) = ($2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10,$11,$12) where id = $1`, [r.id, ...restaurantFields(body)]);
    }
    if ('hours' in body) await db.query('update zestrun.restaurants set hours = $2::jsonb where id = $1', [r.id, hoursValue(body.hours)]);
    if ('busyMins' in body) await db.query('update zestrun.restaurants set busy_mins = $2 where id = $1', [r.id, v.oneOf(Number(body.busyMins), [0, 10, 20, 30], 'Extra preparation time')]);
    if ('isOpen' in body) await db.query('update zestrun.restaurants set is_open = $2 where id = $1', [r.id, !!body.isOpen]);
    if ('status' in body && body.status !== r.status) {
      const status = v.oneOf(body.status, ['draft', 'live', 'suspended'], 'Status');
      if ((status === 'suspended' || r.status === 'suspended') && me.role !== 'admin') fail(403, 'Only the Zestrun team can change a suspended listing.');
      if (status === 'live' && !(await db.query('select 1 from zestrun.menu_items where restaurant_id = $1 and available limit 1', [r.id])).length) {
        fail(409, 'Add at least one dish before publishing.');
      }
      await db.query('update zestrun.restaurants set status = $2 where id = $1', [r.id, status]);
      if (me.role === 'admin') await notify(db.query, r.owner_id, `${r.name} is now ${status}`, '', '/admin/restaurants');
    }
    const [next] = await db.query(`${RATED} where r.id = $1`, [r.id]);
    return { restaurant: restaurantOut(next) };
  }],
  ['DELETE', '/manage/restaurants/:id', async ({ db, me, params }) => {
    const r = await ownRestaurant(db.query, me, params.id);
    if ((await db.query('select 1 from zestrun.orders where restaurant_id = $1 limit 1', [r.id])).length) {
      fail(409, 'This kitchen has orders, so it cannot be deleted. Close it or move it back to draft.');
    }
    await db.query("delete from zestrun.favorites where type = 'restaurant' and target_id = $1", [r.id]);
    await db.query('delete from zestrun.restaurants where id = $1', [r.id]);
    return { ok: true };
  }],

  ['GET', '/manage/restaurants/:id/menu', async ({ db, me, params }) => {
    const r = await ownRestaurant(db.query, me, params.id);
    return { items: (await db.query('select * from zestrun.menu_items where restaurant_id = $1 order by id', [r.id])).map(itemOut) };
  }],
  ['POST', '/manage/restaurants/:id/menu', async ({ db, me, params, body }) => {
    const r = await ownRestaurant(db.query, me, params.id);
    const count = (await db.query('select count(*)::int as n from zestrun.menu_items where restaurant_id = $1', [r.id]))[0].n;
    if (count >= 120) fail(400, 'A menu can hold 120 dishes.');
    const [row] = await db.query(
      `insert into zestrun.menu_items (restaurant_id, ${ITEM_COLUMNS}) values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11) returning *`,
      [r.id, ...itemFields(body)]);
    return { item: itemOut(row) };
  }],
  ['PATCH', '/manage/menu/:id', async ({ db, me, params, body }) => {
    const [item] = await db.query('select * from zestrun.menu_items where id = $1', [v.id(params.id, 'Dish')]);
    if (!item) fail(404, 'Dish was not found.');
    await ownRestaurant(db.query, me, item.restaurant_id);
    const [row] = await db.query(
      `update zestrun.menu_items set (${ITEM_COLUMNS}) = ($2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11) where id = $1 returning *`,
      [item.id, ...itemFields(body)]);
    return { item: itemOut(row) };
  }],
  ['DELETE', '/manage/menu/:id', async ({ db, me, params }) => {
    const [item] = await db.query('select * from zestrun.menu_items where id = $1', [v.id(params.id, 'Dish')]);
    if (!item) fail(404, 'Dish was not found.');
    await ownRestaurant(db.query, me, item.restaurant_id);
    await db.query('delete from zestrun.menu_items where id = $1', [item.id]);
    return { ok: true };
  }],

  ['GET', '/manage/orders', async ({ db, me }) => {
    needStaff(me);
    return { orders: (await ownOrders(db.query, me)).map(orderOut) };
  }],
  ['PATCH', '/manage/orders/:id', async ({ db, me, params, body }) => {
    needStaff(me);
    const status = v.oneOf(body.status, [...STAGES, 'cancelled'], 'Status');
    return db.tx(async (q) => {
      const [row] = await q('select * from zestrun.orders where id = $1 for update', [v.id(params.id, 'Order')]);
      if (!row) fail(404, 'Order was not found.');
      if (me.role !== 'admin') {
        const [r] = await q('select owner_id from zestrun.restaurants where id = $1', [row.restaurant_id]);
        if (r?.owner_id !== me.id) fail(404, 'Order was not found.');
      }
      const current = liveState(orderOut(row)).status;
      if (current === 'cancelled' || current === 'delivered') fail(409, `This order is already ${current}.`);
      if (status !== 'cancelled' && STAGES.indexOf(status) <= STAGES.indexOf(current)) fail(409, 'An order can only move forward.');
      const [next] = await q('update zestrun.orders set status = $2, status_at = now() where id = $1 returning *', [row.id, status]);
      const pickup = row.delivery_type === 'pickup';
      const words = { preparing: 'is being prepared', picked_up: pickup ? 'is packed' : 'was picked up', on_the_way: pickup ? 'is ready to collect' : 'is on the way', delivered: pickup ? 'was collected' : 'was delivered', cancelled: 'was cancelled by the kitchen' };
      await notify(q, row.user_id, `Order #${row.id} ${words[status]}`, row.restaurant_name, `/order-tracking/${row.id}`);
      return { order: orderOut(next) };
    });
  }],

  ['GET', '/manage/reviews', async ({ db, me }) => {
    needStaff(me);
    const rows = await db.query(
      `select v.id, v.rating, v.comment, v.reply, v.created_at, u.name, r.name as restaurant, r.id as restaurant_id from zestrun.reviews v
       join zestrun.restaurants r on r.id = v.restaurant_id join zestrun.users u on u.id = v.user_id
       where $1 or r.owner_id = $2 order by v.created_at desc limit 200`, [me.role === 'admin', me.id]);
    return { reviews: rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, reply: r.reply, createdAt: r.created_at, userName: r.name.split(' ')[0], restaurant: r.restaurant, restaurantId: r.restaurant_id })) };
  }],
  ['POST', '/manage/reviews/:id/reply', async ({ db, me, params, body }) => {
    const [row] = await db.query('select v.*, r.name from zestrun.reviews v join zestrun.restaurants r on r.id = v.restaurant_id where v.id = $1', [v.id(params.id, 'Review')]);
    if (!row) fail(404, 'Review was not found.');
    await ownRestaurant(db.query, me, row.restaurant_id);
    await db.query('update zestrun.reviews set reply = $2 where id = $1', [row.id, v.str(body.reply, 'Reply', { min: 2, max: 400 })]);
    await notify(db.query, row.user_id, `${row.name} replied to your review`, '', `/restaurant/${row.restaurant_id}`);
    return { ok: true };
  }],

  ['GET', '/admin/promos', async ({ db, me }) => {
    needAdmin(me);
    return { promos: (await db.query("select *, to_char(expires_at, 'YYYY-MM-DD') as expires from zestrun.promo_codes order by id")).map(promoOut) };
  }],
  ['POST', '/admin/promos', async ({ db, me, body }) => {
    needAdmin(me);
    const code = v.str(body.code, 'Code', { max: 16 }).toUpperCase();
    if (!/^[A-Z0-9]{3,16}$/.test(code)) fail(400, 'A code is 3 to 16 letters or digits.');
    const type = v.oneOf(body.discountType, ['percent', 'flat'], 'Type');
    const value = v.int(body.value, 'Value', 1, type === 'percent' ? 100 : 10000);
    const min = v.int(body.minOrderValue, 'Minimum order', 0, 100000);
    const expires = v.str(body.expiresAt, 'Expiry date', { max: 10 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expires) || Number.isNaN(Date.parse(expires))) fail(400, 'Choose an expiry date.');
    const added = await db.query(
      `insert into zestrun.promo_codes (code, discount_type, value, min_order_value, description, expires_at)
       values ($1,$2,$3,$4,$5,$6::date) on conflict (code) do nothing returning id`,
      [code, type, value, min, v.opt(body.description, 'Description', 100), expires]);
    if (!added.length) fail(409, 'That code already exists.');
    return { ok: true };
  }],
  ['PATCH', '/admin/promos/:id', async ({ db, me, params, body }) => {
    needAdmin(me);
    await db.query('update zestrun.promo_codes set is_active = $2 where id = $1', [v.id(params.id, 'Code'), !!body.isActive]);
    return { ok: true };
  }],
  ['DELETE', '/admin/promos/:id', async ({ db, me, params }) => {
    needAdmin(me);
    await db.query('delete from zestrun.promo_codes where id = $1', [v.id(params.id, 'Code')]);
    return { ok: true };
  }],

  ['GET', '/admin/users', async ({ db, me }) => {
    needAdmin(me);
    const rows = await db.query('select id, name, email, role, created_at from zestrun.users order by id desc limit 500');
    return { users: rows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.created_at })) };
  }],
];

export const insightRoutes = [
  // :id is one kitchen, or 0 for all of the caller's kitchens.
  ['GET', '/manage/insights/:id/:days', async ({ db, me, params }) => {
    needStaff(me);
    const days = v.oneOf(Number(params.days), [7, 30, 90], 'Period');
    const id = Number(params.id) ? (await ownRestaurant(db.query, me, params.id)).id : null;
    const orders = (await ownOrders(db.query, me)).map(orderOut).filter((o) => (id ? o.restaurantId === id : true));
    return { insights: insights(orders, { days }), orders: orders.filter((o) => Date.now() - new Date(o.placedAt).getTime() < days * 86400000)
      .map((o) => ({ ...o, userId: undefined, customerName: undefined, phone: undefined, address: undefined, note: undefined })) };
  }],
];
