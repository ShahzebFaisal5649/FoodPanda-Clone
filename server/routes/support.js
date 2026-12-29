// The order help desk. A customer reports a problem with their own order; the kitchen that cooked it
// (or the Zestrun team) replies and may give credit, which can only be spent at that kitchen.
import { fail, v, rateLimit, notify, orderOut } from '../lib.js';
import { liveState } from '../../shared/tracking.js';
import { REASONS } from '../../shared/support.js';
import { needStaff } from './manage.js';

const DAYS = 7;

async function threads(q, where, params) {
  const rows = await q(
    `select t.*, o.restaurant_name, o.total, o.tip, o.placed_at, u.name as customer from zestrun.tickets t
     join zestrun.orders o on o.id = t.order_id join zestrun.users u on u.id = t.user_id
     left join zestrun.restaurants r on r.id = t.restaurant_id where ${where} order by t.status, t.updated_at desc limit 100`, params);
  const messages = rows.length ? await q(
    'select * from zestrun.ticket_messages where ticket_id in (select value::int from jsonb_array_elements_text($1::jsonb)) order by id',
    [JSON.stringify(rows.map((t) => t.id))]) : [];
  return rows.map((t) => ({
    id: t.id, orderId: t.order_id, restaurantId: t.restaurant_id, restaurantName: t.restaurant_name, customer: t.customer.split(' ')[0],
    reason: t.reason, status: t.status, credit: t.credit, paid: t.total - t.tip, createdAt: t.created_at, updatedAt: t.updated_at,
    messages: messages.filter((m) => m.ticket_id === t.id).map((m) => ({ id: m.id, fromStaff: m.from_staff, body: m.body, createdAt: m.created_at })),
  }));
}

// The customer, the owner of the kitchen, or an admin. Anyone else learns nothing.
async function ticketFor(q, me, id, lock = false) {
  const [t] = await q(`select * from zestrun.tickets where id = $1${lock ? ' for update' : ''}`, [v.id(id, 'Request')]);
  if (!t) fail(404, 'Request was not found.');
  const [r] = t.restaurant_id ? await q('select owner_id from zestrun.restaurants where id = $1', [t.restaurant_id]) : [];
  const staff = me.role === 'admin' || (!!r && r.owner_id === me.id);
  if (!staff && t.user_id !== me.id) fail(404, 'Request was not found.');
  return { t, staff: staff && t.user_id !== me.id, owner: r?.owner_id ?? null };
}

export default [
  ['GET', '/tickets', async ({ db, me }) => ({ tickets: await threads(db.query, 't.user_id = $1', [me.id]) })],

  ['POST', '/orders/:id/ticket', async ({ db, me, params, body }) => {
    await rateLimit(db, `ticket:${me.id}`, 10, 3600);
    const reason = v.oneOf(body.reason, REASONS.map(([key]) => key), 'Reason');
    const message = v.str(body.message, 'Message', { min: 5, max: 600 });
    return db.tx(async (q) => {
      const [order] = await q('select * from zestrun.orders where id = $1 and user_id = $2', [v.id(params.id, 'Order'), me.id]);
      if (!order) fail(404, 'Order was not found.');
      if (liveState(orderOut(order)).status === 'cancelled') fail(409, 'This order was cancelled, so there is nothing to report.');
      if (Date.now() - new Date(order.placed_at).getTime() > DAYS * 86400000) fail(409, `Problems can be reported for ${DAYS} days after ordering.`);
      const [t] = await q(
        'insert into zestrun.tickets (order_id, user_id, restaurant_id, reason) values ($1,$2,$3,$4) on conflict (order_id) do nothing returning id',
        [order.id, me.id, order.restaurant_id, reason]);
      if (!t) fail(409, 'You have already reported this order. Reply in that conversation.');
      await q('insert into zestrun.ticket_messages (ticket_id, author_id, body) values ($1,$2,$3)', [t.id, me.id, message]);
      const [r] = order.restaurant_id ? await q('select owner_id from zestrun.restaurants where id = $1', [order.restaurant_id]) : [];
      const to = r?.owner_id ? [r.owner_id] : (await q("select id from zestrun.users where role = 'admin'")).map((u) => u.id);
      for (const id of to) await notify(q, id, `Problem reported on order #${order.id}`, order.restaurant_name, '/admin/support');
      return { ticketId: t.id };
    });
  }],

  ['POST', '/tickets/:id/messages', async ({ db, me, params, body }) => {
    await rateLimit(db, `ticket-message:${me.id}`, 40, 3600);
    const message = v.str(body.body, 'Message', { min: 2, max: 600 });
    const { t, staff, owner } = await ticketFor(db.query, me, params.id);
    const count = (await db.query('select count(*)::int as n from zestrun.ticket_messages where ticket_id = $1', [t.id]))[0].n;
    if (count >= 60) fail(400, 'This conversation is full.');
    await db.query('insert into zestrun.ticket_messages (ticket_id, author_id, from_staff, body) values ($1,$2,$3,$4)', [t.id, me.id, staff, message]);
    await db.query("update zestrun.tickets set updated_at = now(), status = case when $2 then status else 'open' end where id = $1", [t.id, staff || t.credit > 0]);
    await notify(db.query, staff ? t.user_id : owner, staff ? `Reply about order #${t.order_id}` : `New message on order #${t.order_id}`, '', staff ? '/help' : '/admin/support');
    return { ok: true };
  }],

  ['GET', '/manage/tickets', async ({ db, me }) => {
    needStaff(me);
    return { tickets: await threads(db.query, '($1 or r.owner_id = $2)', [me.role === 'admin', me.id]) };
  }],

  ['POST', '/manage/tickets/:id/resolve', async ({ db, me, params, body }) => {
    needStaff(me);
    return db.tx(async (q) => {
      const { t, staff } = await ticketFor(q, me, params.id, true);
      if (!staff) fail(403, 'Only the kitchen or the Zestrun team can close a request.');
      if (t.status !== 'open') fail(409, 'This request is already resolved.');
      const credit = v.int(body.credit ?? 0, 'Credit', 0, 100000);
      if (credit) {
        if (t.credit) fail(409, 'Credit was already given for this order.');
        if (!t.restaurant_id) fail(409, 'Credit can only be given for a kitchen order.');
        const [order] = await q('select * from zestrun.orders where id = $1', [t.order_id]);
        if (liveState(orderOut(order)).status !== 'delivered') fail(409, 'Credit can be given once the order has been delivered.');
        if (credit > order.total - order.tip) fail(400, `Credit cannot be more than what was paid for the order (Rs ${order.total - order.tip}).`);
      }
      await q("update zestrun.tickets set status = 'resolved', credit = credit + $2, updated_at = now() where id = $1", [t.id, credit]);
      await notify(q, t.user_id, `Order #${t.order_id}: your request is resolved`, credit ? `Rs ${credit} credit for your next order from this kitchen.` : '', '/help');
      return { ok: true };
    });
  }],
];
