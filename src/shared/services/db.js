import Dexie from 'dexie';
import { performSeed } from './seed';

export const db = new Dexie('ZestrunDB');
db.version(1).stores({
  users: '++id, &email, isAdmin',
  restaurants: '++id, city, isOpen, rating',
  menuItems: '++id, restaurantId, category',
  orders: '++id, userId, restaurantId, status, placedAt',
  reviews: '++id, restaurantId, userId',
  promoCodes: '++id, code, isActive',
  favorites: '++id, userId, restaurantId, type',
  carts: '++id, cartKey',
  settings: '++id, key',
  products: '++id, category, section, isOnSale',
  shops: '++id, shopType, hasOffers',
});

const SEED_KEY = 'seeded_v1';
let seeding = null;

async function seed(force) {
  if (!force && (await db.settings.where('key').equals(SEED_KEY).count())) return;
  await Promise.all(db.tables.map((t) => t.clear()));
  await performSeed(db);
  await db.settings.add({ key: SEED_KEY, value: 'true' });
}

// Memoised so React's double-invoked effects cannot seed twice.
export function seedIfNeeded() {
  seeding ??= seed(false).catch((err) => { seeding = null; throw err; });
  return seeding;
}

export const resetAndReseed = () => seed(true);
