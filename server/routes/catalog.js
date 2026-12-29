// Public browsing.
import { fail, v, rateLimit, RATED, restaurantOut, itemOut, promoOut, orderOut } from '../lib.js';
import { findPromo } from './orders.js';
import { liveState } from '../../shared/tracking.js';

// Reviews are for food that has arrived, not for an order that was only placed.
export const hasReceived = async (q, userId, restaurantId) =>
  (await q('select * from zestrun.orders where user_id = $1 and restaurant_id = $2 order by id desc limit 50', [userId, restaurantId]))
    .some((o) => liveState(orderOut(o)).status === 'delivered');

const PROMO_COLUMNS = "id, code, discount_type, value, min_order_value, description, is_active, to_char(expires_at, 'YYYY-MM-DD') as expires";

export default [
  ['GET', '/restaurants', async ({ db }) => {
    const rows = await db.query(`${RATED} where r.status = 'live' order by r.id`);
    const dishes = await db.query(
      "select m.restaurant_id, m.name from zestrun.menu_items m join zestrun.restaurants r on r.id = m.restaurant_id where r.status = 'live' and m.available order by m.id");
    const byId = new Map();
    for (const d of dishes) byId.set(d.restaurant_id, [...(byId.get(d.restaurant_id) || []), d.name]);
    return { restaurants: rows.map((r) => ({ ...restaurantOut(r), dishes: byId.get(r.id) || [] })) };
  }, { public: true }],

  ['GET', '/restaurants/:id', async ({ db, me, params }) => {
    const id = v.id(params.id, 'Restaurant');
    const [row] = await db.query(`${RATED} where r.id = $1`, [id]);
    // A listing that is not live is visible to its owner and admins only.
    if (!row || (row.status !== 'live' && !(me && (me.role === 'admin' || me.id === row.owner_id)))) fail(404, 'Restaurant was not found.');
    const items = await db.query('select * from zestrun.menu_items where restaurant_id = $1 and available order by id', [id]);
    const reviews = await db.query(
      `select v.id, v.user_id, v.rating, v.comment, v.reply, v.created_at, u.name from zestrun.reviews v
       join zestrun.users u on u.id = v.user_id where v.restaurant_id = $1 order by v.created_at desc limit 100`, [id]);
    let canReview = false;
    if (me) {
      canReview = await hasReceived(db.query, me.id, id);
    }
    return {
      restaurant: restaurantOut(row), items: items.map(itemOut), canReview,
      // Only the first name is shown publicly.
      reviews: reviews.map((r) => ({ id: r.id, userId: r.user_id, userName: r.name.split(' ')[0], rating: r.rating, comment: r.comment, reply: r.reply, createdAt: r.created_at })),
    };
  }, { public: true }],

  ['GET', '/products', async ({ db }) => ({
    products: (await db.query('select * from zestrun.products order by id')).map((p) => ({
      id: p.id, name: p.name, category: p.category, section: p.section, isOnSale: p.is_on_sale, price: p.price, originalPrice: p.original_price, image: p.image })),
  }), { public: true }],

  ['GET', '/shops', async ({ db }) => ({
    shops: (await db.query('select * from zestrun.shops order by id')).map((s) => ({
      id: s.id, name: s.name, shopType: s.shop_type, city: s.city, image: s.image, deliveryTimeMins: s.delivery_time_mins,
      deliveryFee: s.delivery_fee, hasOffers: s.has_offers })),
  }), { public: true }],

  ['GET', '/promos', async ({ db }) => ({
    promos: (await db.query(`select ${PROMO_COLUMNS} from zestrun.promo_codes where is_active and expires_at >= current_date order by id limit 6`)).map(promoOut),
  }), { public: true }],

  ['POST', '/promos/check', async ({ db, body, ip }) => {
    await rateLimit(db, `promo:${ip}`, 30, 900); // codes are not for guessing
    return { promo: await findPromo(db.query, body.code, v.int(body.subtotal, 'Subtotal')) };
  }, { public: true }],
];
