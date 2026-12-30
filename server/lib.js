import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { isOpenAt } from '../shared/hours.js';

const scryptAsync = promisify(scrypt);

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [, salt, key] = (stored || '').split('$');
  if (!key) return false;
  const expected = Buffer.from(key, 'base64');
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length);
  return timingSafeEqual(actual, expected);
}

export const newToken = () => randomBytes(32).toString('base64url');
export const tokenHash = (t) => createHash('sha256').update(t).digest('hex');

// Recovery codes are shown to their owner once and stored only as a hash. No look-alike characters.
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newRecoveryCode = () =>
  Array.from({ length: 16 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('').replace(/(.{4})(?=.)/g, '$1-');
// Spacing, dashes and letter case do not matter when it is typed back.
export const recoveryHash = (code) => tokenHash(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));

// The administrator is whoever controls the deployment: set ADMIN_EMAIL and ADMIN_PASSWORD.
export async function bootstrapAdmin(db) {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 10) return;
  const [user] = await db.query('select id, role from zestrun.users where email = $1', [email]);
  if (user?.role === 'admin') return;
  const hash = await hashPassword(password);
  if (user) {
    // Someone registered this address first: take it over and end their sessions.
    await db.query('delete from zestrun.sessions where user_id = $1', [user.id]);
    await db.query("update zestrun.users set role = 'admin', password_hash = $2, recovery_hash = null where id = $1", [user.id, hash]);
  } else {
    await db.query("insert into zestrun.users (name, email, password_hash, role) values ('Zestrun team', $1, $2, 'admin') on conflict (email) do nothing", [email, hash]);
  }
}

export const v = {
  str(value, label, { min = 1, max = 200 } = {}) {
    const s = typeof value === 'string' ? value.trim() : '';
    if (s.length < min) fail(400, min > 1 ? `${label} needs at least ${min} characters.` : `${label} is required.`);
    if (s.length > max) fail(400, `${label} is too long (${max} characters at most).`);
    return s;
  },
  opt(value, label, max = 200) { return value == null || value === '' ? '' : v.str(value, label, { min: 0, max }); },
  email(value) {
    const s = v.str(value, 'Email', { max: 120 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) fail(400, 'Enter a valid email address.');
    return s;
  },
  password(value) {
    if (typeof value !== 'string' || value.length < 8) fail(400, 'Use a password with at least 8 characters.');
    if (value.length > 128) fail(400, 'Password is too long.');
    return value;
  },
  phone(value) {
    const s = v.str(value, 'Phone number', { min: 7, max: 20 });
    if (!/^\+?[0-9 ()-]{7,20}$/.test(s)) fail(400, 'Enter a valid phone number.');
    return s;
  },
  int(value, label, min = 0, max = 1e6) {
    const n = Number(value);
    if (value === '' || value == null || !Number.isInteger(n) || n < min || n > max) fail(400, `${label} must be a whole number between ${min} and ${max}.`);
    return n;
  },
  id(value, label = 'Item') {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 2147483647) fail(404, `${label} was not found.`);
    return n;
  },
  oneOf(value, list, label) {
    if (!list.includes(value)) fail(400, `${label} is not valid.`);
    return value;
  },
  // A photo from the built-in library, or a secure web address.
  image(value) {
    const s = v.str(value, 'Photo', { max: 400 });
    if (!/^\/img\/[a-z0-9-]+\.jpg$/.test(s) && !/^https:\/\/[^\s"'<>]+$/.test(s)) fail(400, 'The photo must be from the library or an https address.');
    return s;
  },
};

export async function rateLimit(db, key, limit, seconds) {
  const [row] = await db.query(
    `insert into zestrun.rate_limits as r (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when r.reset_at < now() then 1 else r.count + 1 end,
       reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
     returning count`, [key, seconds]);
  if (row.count > limit) fail(429, 'Too many attempts. Wait a few minutes and try again.');
}

export const notify = (q, userId, title, body = '', link = '') =>
  userId ? q('insert into zestrun.notifications (user_id, title, body, link) values ($1,$2,$3,$4)', [userId, title, body, link]) : null;

/* ---------- Row shapes ---------- */

export const restaurantOut = (r) => ({
  id: r.id, name: r.name, cuisines: r.cuisines, city: r.city, priceRange: r.price_range, description: r.description,
  image: r.image, deliveryTimeMins: r.delivery_time_mins, deliveryFee: r.delivery_fee, minOrder: r.min_order, address: r.address,
  hasOffers: r.has_offers, isOpen: r.is_open, hours: r.hours, busyMins: r.busy_mins, openNow: r.is_open && isOpenAt(r.hours), status: r.status, partner: r.owner_id != null,
  rating: r.rating == null ? 0 : Number(r.rating), reviewCount: r.review_count ?? 0,
});

export const itemOut = (i) => ({
  id: i.id, restaurantId: i.restaurant_id, category: i.category, name: i.name, price: i.price, description: i.description,
  image: i.image, isPopular: i.is_popular, isVeg: i.is_veg, variants: i.variants, addons: i.addons, available: i.available,
});

export const promoOut = (p) => ({
  id: p.id, code: p.code, discountType: p.discount_type, value: p.value, minOrderValue: p.min_order_value,
  description: p.description, isActive: p.is_active, expiresAt: p.expires,
});

export const orderOut = (o) => ({
  id: o.id, userId: o.user_id, restaurantId: o.restaurant_id, kind: o.kind, restaurantName: o.restaurant_name,
  customerName: o.customer_name, phone: o.phone, items: o.items, subtotal: o.subtotal, discount: o.discount,
  deliveryFee: o.delivery_fee, tax: o.tax, tip: o.tip, total: o.total, promoCode: o.promo_code, deliveryType: o.delivery_type,
  address: o.address, note: o.note, status: o.status, auto: o.auto, etaMins: o.eta_mins, placedAt: o.placed_at, statusAt: o.status_at,
  scheduledFor: o.scheduled_for, pointsUsed: o.points_used, creditUsed: o.credit_used,
  paymentMethod: 'cod',
});

export const RATED = `select r.*, v.rating, coalesce(v.n, 0)::int as review_count from zestrun.restaurants r
  left join (select restaurant_id, round(avg(rating), 2) as rating, count(*) as n from zestrun.reviews group by restaurant_id) v on v.restaurant_id = r.id`;
