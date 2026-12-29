// Placing and following orders. Prices, fees, discounts and totals are all worked out here from the
// database; the browser only says what was chosen.
import { fail, v, rateLimit, notify, orderOut, promoOut } from '../lib.js';
import { TIPS, cartTotals, discountFor, pantryTotals, unitPrice } from '../../shared/pricing.js';
import { canCancel } from '../../shared/tracking.js';
import { isOpenAt, isSlot } from '../../shared/hours.js';
import { applyWallet } from '../../shared/rewards.js';
import { walletFor } from '../wallet.js';
import { groupBasket } from './groups.js';

export async function findPromo(q, code, subtotal) {
  const clean = v.str(code, 'Promo code', { max: 16 }).toUpperCase();
  const [row] = await q(
    `select id, code, discount_type, value, min_order_value, description, is_active, to_char(expires_at, 'YYYY-MM-DD') as expires,
     expires_at < current_date as expired from zestrun.promo_codes where code = $1`, [clean]);
  if (!row) fail(404, 'Promo code not found.');
  if (!row.is_active) fail(400, 'This promo code is no longer active.');
  if (row.expired) fail(400, 'This promo code has expired.');
  if (subtotal < row.min_order_value) fail(400, `This code needs an order of at least Rs ${row.min_order_value.toLocaleString('en-US')}.`);
  return promoOut(row);
}

function readLines(list, idKey) {
  if (!Array.isArray(list) || !list.length) fail(400, 'Your basket is empty.');
  if (list.length > 30) fail(400, 'That is too many different lines for one order.');
  return list.map((l) => ({ id: v.id(l?.[idKey], 'Dish'), qty: v.int(l?.qty, 'Quantity', 1, 30), label: typeof l?.variantLabel === 'string' ? l.variantLabel : '-' }));
}

async function foodOrder(q, me, body, pickup) {
  const [r] = await q('select * from zestrun.restaurants where id = $1', [v.id(body.restaurantId, 'Restaurant')]);
  if (!r || r.status !== 'live') fail(404, 'That kitchen is no longer listed.');
  if (!r.is_open) fail(409, `${r.name} is closed right now.`);
  const eta = (pickup ? Math.max(10, Math.round(r.delivery_time_mins / 2)) : r.delivery_time_mins) + r.busy_mins;
  let scheduledFor = null;
  if (body.scheduledFor) {
    const when = Date.parse(body.scheduledFor);
    if (!isSlot(r.hours, when, Date.now(), eta)) fail(409, 'That time is not available. Choose another slot.');
    scheduledFor = new Date(when).toISOString();
  } else if (!isOpenAt(r.hours)) {
    fail(409, `${r.name} is outside its opening hours. Schedule the order for later.`);
  }
  const wanted = readLines(body.items, 'menuItemId');
  const menu = await q('select * from zestrun.menu_items where restaurant_id = $1 and available', [r.id]);
  const items = wanted.map((line) => {
    const dish = menu.find((m) => m.id === line.id);
    if (!dish) fail(409, 'A dish in your cart is no longer available. Remove it and try again.');
    const price = unitPrice(dish, line.label);
    if (price == null) fail(409, `The options for ${dish.name} have changed. Add it again.`);
    return { menuItemId: dish.id, name: dish.name, qty: line.qty, variantLabel: line.label, priceAtOrder: price };
  });
  const priced = items.map((i) => ({ price: i.priceAtOrder, qty: i.qty }));
  const tip = v.oneOf(Number(body.tip || 0), TIPS, 'Tip');
  let promo = null;
  const subtotal = priced.reduce((s, i) => s + i.price * i.qty, 0);
  if (subtotal < r.min_order) fail(409, `The minimum order at ${r.name} is Rs ${r.min_order.toLocaleString('en-US')}.`);
  if (body.promoCode) promo = await findPromo(q, body.promoCode, subtotal);
  const totals = cartTotals(priced, promo, r.delivery_fee, pickup, tip);
  // The balance is read inside the order's transaction, with the customer's row locked.
  const balance = body.usePoints || body.useCredit ? await walletFor(q, me.id, r.id) : null;
  const wallet = applyWallet({ subtotal, discount: discountFor(promo, subtotal), total: totals.total, tip: totals.tip || 0 },
    { points: body.usePoints ? balance.points : 0, credit: body.useCredit ? balance.credit : 0 });
  return {
    restaurant: r, items, scheduledFor, pointsUsed: wallet.pointsUsed, creditUsed: wallet.creditUsed, eta, kind: 'food', name: r.name, tax: 0, tip: totals.tip || 0,
    subtotal, discount: discountFor(promo, subtotal), deliveryFee: totals.deliveryFee, total: wallet.total,
    promoCode: promo?.code ?? null, auto: r.owner_id == null,
  };
}

async function pantryOrder(q, body) {
  const wanted = readLines(body.items, 'id');
  const products = await q('select * from zestrun.products');
  const items = wanted.map((line) => {
    const p = products.find((x) => x.id === line.id);
    if (!p) fail(409, 'A product in your basket is no longer sold.');
    return { menuItemId: p.id, name: p.name, qty: line.qty, variantLabel: '-', priceAtOrder: p.price };
  });
  const totals = pantryTotals(items.map((i) => ({ price: i.priceAtOrder, qty: i.qty })));
  return { restaurant: null, scheduledFor: null, pointsUsed: 0, creditUsed: 0, items, kind: 'pantry', name: 'Zest Pantry', tip: 0, discount: 0, promoCode: null, auto: true, eta: 35, ...totals };
}

export default [
  ['POST', '/orders', async ({ db, me, body }) => {
    await rateLimit(db, `order:${me.id}`, 30, 3600);
    const kind = v.oneOf(body.kind || 'food', ['food', 'pantry'], 'Order type');
    const deliveryType = kind === 'pantry' ? 'delivery' : v.oneOf(body.deliveryType || 'delivery', ['delivery', 'pickup'], 'Delivery method');
    const pickup = deliveryType === 'pickup';
    const phone = v.phone(body.phone);
    const note = v.opt(body.note, 'Note', 200);
    const clientKey = v.str(body.clientKey, 'Order reference', { min: 8, max: 64 });

    return db.tx(async (q) => {
      // One checkout at a time per customer, so points and credit cannot be spent twice.
      await q('select id from zestrun.users where id = $1 for no key update', [me.id]);
      // A repeated submit of the same checkout returns the order already made.
      const [again] = await q('select * from zestrun.orders where user_id = $1 and client_key = $2', [me.id, clientKey]);
      if (again) return { order: orderOut(again) };
      const group = kind === 'food' && body.groupCode ? await groupBasket(q, me, body.groupCode) : null;
      const wanted = group ? { ...body, restaurantId: group.restaurantId, items: group.items } : body;
      const o = kind === 'pantry' ? await pantryOrder(q, body) : await foodOrder(q, me, wanted, pickup);
      const address = pickup ? `${o.name}, ${o.restaurant.address}` : v.str(body.address, 'Delivery address', { min: 5, max: 200 });
      const [row] = await q(
        `insert into zestrun.orders (user_id, restaurant_id, kind, restaurant_name, customer_name, phone, items, subtotal, discount,
           delivery_fee, tax, tip, total, promo_code, delivery_type, address, note, auto, eta_mins, client_key, scheduled_for, points_used, credit_used)
         values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23) returning *`,
        [me.id, o.restaurant?.id ?? null, o.kind, o.name, me.name, phone, JSON.stringify(o.items), o.subtotal, o.discount,
          o.deliveryFee, o.tax, o.tip, o.total, o.promoCode, deliveryType, address, note, o.auto, o.eta, clientKey, o.scheduledFor, o.pointsUsed, o.creditUsed]);
      if (group) await q("update zestrun.group_orders set status = 'ordered', order_id = $2 where code = $1", [group.code, row.id]);
      if (!me.phone) await q('update zestrun.users set phone = $2 where id = $1', [me.id, phone]);
      if (o.restaurant?.owner_id) await notify(q, o.restaurant.owner_id, `New order #${row.id}`, `Rs ${o.total.toLocaleString('en-US')} at ${o.name}`, '/admin/orders');
      return { order: orderOut(row) };
    });
  }],

  ['GET', '/orders', async ({ db, me }) => ({
    orders: (await db.query('select * from zestrun.orders where user_id = $1 order by placed_at desc, id desc limit 100', [me.id])).map(orderOut),
  })],

  ['GET', '/orders/:id', async ({ db, me, params }) => {
    const [row] = await db.query(
      `select o.* from zestrun.orders o left join zestrun.restaurants r on r.id = o.restaurant_id
       where o.id = $1 and (o.user_id = $2 or $3 or r.owner_id = $2)`, [v.id(params.id, 'Order'), me.id, me.role === 'admin']);
    if (!row) fail(404, 'Order was not found.');
    return { order: orderOut(row) };
  }],

  ['POST', '/orders/:id/cancel', async ({ db, me, params }) => db.tx(async (q) => {
    const [row] = await q('select * from zestrun.orders where id = $1 and user_id = $2 for update', [v.id(params.id, 'Order'), me.id]);
    if (!row) fail(404, 'Order was not found.');
    if (!canCancel(orderOut(row))) fail(409, 'This order can no longer be cancelled.');
    const [next] = await q("update zestrun.orders set status = 'cancelled', status_at = now() where id = $1 returning *", [row.id]);
    if (row.restaurant_id) {
      const [r] = await q('select owner_id from zestrun.restaurants where id = $1', [row.restaurant_id]);
      await notify(q, r?.owner_id, `Order #${row.id} was cancelled`, 'The customer cancelled it.', '/admin/orders');
    }
    return { order: orderOut(next) };
  })],
];
