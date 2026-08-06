import Dexie from 'dexie';

// ─── DB Class ────────────────────────────────────────────────────────────────

class FoodPandaDB extends Dexie {
  constructor() {
    super('FoodPandaDB');
    this.version(2).stores({
      users:      '++id, email, isAdmin',
      restaurants:'++id, city, isOpen, rating',
      menuItems:  '++id, restaurantId, category',
      orders:     '++id, userId, restaurantId, status, placedAt',
      reviews:    '++id, restaurantId, userId',
      promoCodes: '++id, code, isActive',
      favorites:  '++id, userId, restaurantId, type',
      carts:      '++id, cartKey',
      settings:   '++id, key',
      products:   '++id, category, section, isOnSale',
      shops:      '++id, shopType, hasOffers',
    });
  }
}

export const db = new FoodPandaDB();

// ─── Seed Data ───────────────────────────────────────────────────────────────

const SEED_KEY = 'seeded_v3';

export async function seedIfNeeded() {
  const setting = await db.settings.where('key').equals(SEED_KEY).first();
  if (setting) return;
  
  // Clear all stores to allow fresh multi-city seed data
  await db.transaction(
    'rw',
    [
      db.users, db.restaurants, db.menuItems, db.orders,
      db.reviews, db.promoCodes, db.favorites, db.carts, db.settings,
      db.products, db.shops,
    ],
    async () => {
      await db.users.clear();
      await db.restaurants.clear();
      await db.menuItems.clear();
      await db.orders.clear();
      await db.reviews.clear();
      await db.promoCodes.clear();
      await db.favorites.clear();
      await db.carts.clear();
      await db.settings.clear();
      await db.products.clear();
      await db.shops.clear();
    }
  );

  await performSeed();
  await db.settings.add({ key: SEED_KEY, value: 'true' });
}

export async function resetAndReseed() {
  await db.transaction(
    'rw',
    [
      db.users, db.restaurants, db.menuItems, db.orders,
      db.reviews, db.promoCodes, db.favorites, db.carts, db.settings,
      db.products, db.shops,
    ],
    async () => {
      await db.users.clear();
      await db.restaurants.clear();
      await db.menuItems.clear();
      await db.orders.clear();
      await db.reviews.clear();
      await db.promoCodes.clear();
      await db.favorites.clear();
      await db.carts.clear();
      await db.settings.clear();
      await db.products.clear();
      await db.shops.clear();
    }
  );
  await performSeed();
  await db.settings.add({ key: SEED_KEY, value: 'true' });
}

async function performSeed() {
  // ── Users ──────────────────────────────────────────────────────────────────
  const adminId = await db.users.add({
    name: 'Admin',
    email: 'admin@foodpanda.demo',
    password: 'admin123',
    isAdmin: true,
    createdAt: new Date('2024-01-01'),
  });

  const user1Id = await db.users.add({
    name: 'Ahmed Khan',
    email: 'ahmed@example.com',
    password: 'test123',
    isAdmin: false,
    createdAt: new Date('2024-02-15'),
  });

  const user2Id = await db.users.add({
    name: 'Sara Malik',
    email: 'sara@example.com',
    password: 'test123',
    isAdmin: false,
    createdAt: new Date('2024-03-10'),
  });

  // ── Promo Codes ────────────────────────────────────────────────────────────
  await db.promoCodes.bulkAdd([
    {
      code: 'PANDA20',
      discountType: 'percent',
      value: 20,
      minOrderValue: 0,
      isActive: true,
      expiresAt: new Date('2099-12-31'),
      description: '20% off your order',
    },
    {
      code: 'SAVE100',
      discountType: 'flat',
      value: 100,
      minOrderValue: 500,
      isActive: true,
      expiresAt: new Date('2099-12-31'),
      description: '₨100 off on orders above ₨500',
    },
    {
      code: 'BIGORDER',
      discountType: 'percent',
      value: 15,
      minOrderValue: 2000,
      isActive: true,
      expiresAt: new Date('2099-12-31'),
      description: '15% off on orders above ₨2000',
    },
    {
      code: 'EXPIRED50',
      discountType: 'flat',
      value: 50,
      minOrderValue: 0,
      isActive: false,
      expiresAt: new Date('2023-01-01'),
      description: '₨50 off — expired',
    },
  ]);

  // ── Restaurants ────────────────────────────────────────────────────────────
  const restaurants = [
    // Savour Foods branches
    {
      name: 'Savour Foods',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
      cuisines: ['Pakistani', 'BBQ', 'Grill'],
      rating: 4.7,
      reviewCount: 342,
      deliveryTimeMins: 35,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 2,
      city: 'Islamabad',
      distanceMocked: 1.2,
      hasOffers: true,
      description: 'Legendary Pakistani charcoal BBQ — perfectly marinated chicken karahi and seekh kebabs since 1980.',
      address: 'Blue Area, Islamabad',
      minOrder: 300,
    },
    {
      name: 'Savour Foods',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
      cuisines: ['Pakistani', 'BBQ', 'Grill'],
      rating: 4.7,
      reviewCount: 120,
      deliveryTimeMins: 20,
      deliveryFee: 29,
      isOpen: true,
      priceRange: 2,
      city: 'Rawalpindi',
      distanceMocked: 0.8,
      hasOffers: true,
      description: 'Legendary Pakistani charcoal BBQ branch in Rawalpindi.',
      address: 'Saddar, Rawalpindi',
      minOrder: 300,
    },
    // Monal Restaurant branches
    {
      name: 'Monal Restaurant',
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
      cuisines: ['Pakistani', 'Continental', 'Desi'],
      rating: 4.5,
      reviewCount: 518,
      deliveryTimeMins: 45,
      deliveryFee: 99,
      isOpen: true,
      priceRange: 3,
      city: 'Islamabad',
      distanceMocked: 3.8,
      hasOffers: false,
      description: 'Panoramic hilltop dining with award-winning continental and Pakistani fusion cuisine.',
      address: 'Margalla Hills, Islamabad',
      minOrder: 500,
    },
    {
      name: 'Monal Restaurant',
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
      cuisines: ['Pakistani', 'Continental', 'Desi'],
      rating: 4.6,
      reviewCount: 156,
      deliveryTimeMins: 30,
      deliveryFee: 59,
      isOpen: true,
      priceRange: 3,
      city: 'Rawalpindi',
      distanceMocked: 1.5,
      hasOffers: false,
      description: 'Award-winning continental and Pakistani fusion cuisine branch in Rawalpindi.',
      address: 'Saddar Road, Rawalpindi',
      minOrder: 500,
    },
    // Burning Brownie branches
    {
      name: 'Burning Brownie',
      image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
      cuisines: ['American', 'Burgers', 'Fast Food'],
      rating: 4.3,
      reviewCount: 287,
      deliveryTimeMins: 25,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 2,
      city: 'Lahore',
      distanceMocked: 0.9,
      hasOffers: true,
      description: 'Gourmet smash burgers and loaded fries — the best American-style fast food in town.',
      address: 'Gulberg III, Lahore',
      minOrder: 250,
    },
    {
      name: 'Burning Brownie',
      image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
      cuisines: ['American', 'Burgers', 'Fast Food'],
      rating: 4.4,
      reviewCount: 180,
      deliveryTimeMins: 20,
      deliveryFee: 39,
      isOpen: true,
      priceRange: 2,
      city: 'Islamabad',
      distanceMocked: 1.1,
      hasOffers: true,
      description: 'Gourmet smash burgers and loaded fries branch in Islamabad.',
      address: 'F-11 Markaz, Islamabad',
      minOrder: 250,
    },
    // Fujiyama branches
    {
      name: 'Fujiyama',
      image: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=600&q=80',
      cuisines: ['Japanese', 'Sushi', 'Asian'],
      rating: 4.6,
      reviewCount: 193,
      deliveryTimeMins: 40,
      deliveryFee: 149,
      isOpen: true,
      priceRange: 3,
      city: 'Karachi',
      distanceMocked: 2.1,
      hasOffers: false,
      description: "Authentic sushi, ramen and teppanyaki — Karachi's finest Japanese dining experience.",
      address: 'Clifton Block 8, Karachi',
      minOrder: 600,
    },
    {
      name: 'Fujiyama',
      image: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=600&q=80',
      cuisines: ['Japanese', 'Sushi', 'Asian'],
      rating: 4.5,
      reviewCount: 88,
      deliveryTimeMins: 35,
      deliveryFee: 99,
      isOpen: true,
      priceRange: 3,
      city: 'Islamabad',
      distanceMocked: 2.8,
      hasOffers: false,
      description: "Authentic sushi, ramen and teppanyaki branch in Islamabad.",
      address: 'Blue Area, Islamabad',
      minOrder: 600,
    },
    // Pizza Hut branches
    {
      name: 'Pizza Hut',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
      cuisines: ['Pizza', 'Italian', 'Fast Food'],
      rating: 4.1,
      reviewCount: 924,
      deliveryTimeMins: 30,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 2,
      city: 'Lahore',
      distanceMocked: 1.5,
      hasOffers: true,
      description: "Pakistan's favourite pizza chain — classic pan pizzas, pasta and sides.",
      address: 'Main Boulevard, Gulberg, Lahore',
      minOrder: 400,
    },
    {
      name: 'Pizza Hut',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
      cuisines: ['Pizza', 'Italian', 'Fast Food'],
      rating: 4.2,
      reviewCount: 310,
      deliveryTimeMins: 25,
      deliveryFee: 39,
      isOpen: true,
      priceRange: 2,
      city: 'Islamabad',
      distanceMocked: 1.4,
      hasOffers: true,
      description: "Pakistan's favourite pizza chain branch in Islamabad.",
      address: 'F-10 Markaz, Islamabad',
      minOrder: 400,
    },
    {
      name: 'Pizza Hut',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
      cuisines: ['Pizza', 'Italian', 'Fast Food'],
      rating: 4.0,
      reviewCount: 220,
      deliveryTimeMins: 20,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 2,
      city: 'Rawalpindi',
      distanceMocked: 0.9,
      hasOffers: true,
      description: "Pakistan's favourite pizza chain branch in Rawalpindi.",
      address: 'Murree Road, Rawalpindi',
      minOrder: 400,
    },
    {
      name: 'Pizza Hut',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
      cuisines: ['Pizza', 'Italian', 'Fast Food'],
      rating: 4.1,
      reviewCount: 450,
      deliveryTimeMins: 30,
      deliveryFee: 59,
      isOpen: true,
      priceRange: 2,
      city: 'Karachi',
      distanceMocked: 1.6,
      hasOffers: true,
      description: "Pakistan's favourite pizza chain branch in Karachi.",
      address: 'DHA Phase 6, Karachi',
      minOrder: 400,
    },
    // Nando's branches
    {
      name: "Nando's",
      image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c7?w=600&q=80',
      cuisines: ['Portuguese', 'Chicken', 'Grill'],
      rating: 4.4,
      reviewCount: 415,
      deliveryTimeMins: 35,
      deliveryFee: 79,
      isOpen: true,
      priceRange: 2,
      city: 'Karachi',
      distanceMocked: 1.8,
      hasOffers: true,
      description: 'Flame-grilled PERi-PERi chicken — the iconic South African-Portuguese taste.',
      address: 'Dolmen Mall, Clifton, Karachi',
      minOrder: 350,
    },
    {
      name: "Nando's",
      image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c7?w=600&q=80',
      cuisines: ['Portuguese', 'Chicken', 'Grill'],
      rating: 4.5,
      reviewCount: 198,
      deliveryTimeMins: 30,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 2,
      city: 'Islamabad',
      distanceMocked: 1.3,
      hasOffers: true,
      description: 'Flame-grilled PERi-PERi chicken branch in Islamabad.',
      address: 'F-6 Markaz, Islamabad',
      minOrder: 350,
    },
    // Cosa Nostra
    {
      name: 'Cosa Nostra',
      image: 'https://images.unsplash.com/photo-1551183053-bf91798d792e?w=600&q=80',
      cuisines: ['Italian', 'Pizza', 'Pasta'],
      rating: 4.8,
      reviewCount: 276,
      deliveryTimeMins: 40,
      deliveryFee: 99,
      isOpen: true,
      priceRange: 3,
      city: 'Lahore',
      distanceMocked: 2.6,
      hasOffers: false,
      description: "Wood-fired Neapolitan pizzas and authentic Italian pasta — a genuine taste of Italy in Lahore.",
      address: 'MM Alam Road, Gulberg, Lahore',
      minOrder: 500,
    },
    // Delhi Darbar
    {
      name: 'Delhi Darbar',
      image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80',
      cuisines: ['Indian', 'Mughlai', 'Biryani'],
      rating: 4.2,
      reviewCount: 389,
      deliveryTimeMins: 45,
      deliveryFee: 59,
      isOpen: true,
      priceRange: 2,
      city: 'Karachi',
      distanceMocked: 3.2,
      hasOffers: false,
      description: 'Authentic Mughlai cuisine — rich biryanis, butter chicken, and melt-in-mouth kebabs.',
      address: 'PECHS Block 2, Karachi',
      minOrder: 400,
    },
    // Hardee's branches
    {
      name: "Hardee's",
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
      cuisines: ['American', 'Burgers', 'Fast Food'],
      rating: 3.9,
      reviewCount: 612,
      deliveryTimeMins: 20,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 1,
      city: 'Rawalpindi',
      distanceMocked: 0.5,
      hasOffers: true,
      description: 'Big, juicy charbroiled burgers and crispy curly fries — classic American fast food.',
      address: 'Saddar, Rawalpindi',
      minOrder: 200,
    },
    {
      name: "Hardee's",
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
      cuisines: ['American', 'Burgers', 'Fast Food'],
      rating: 4.0,
      reviewCount: 150,
      deliveryTimeMins: 25,
      deliveryFee: 39,
      isOpen: true,
      priceRange: 1,
      city: 'Islamabad',
      distanceMocked: 1.1,
      hasOffers: true,
      description: 'Big, juicy charbroiled burgers and curly fries branch in Islamabad.',
      address: 'F-7 Markaz, Islamabad',
      minOrder: 200,
    },
    // Café Aylanto
    {
      name: 'Café Aylanto',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
      cuisines: ['Mediterranean', 'Continental', 'Café'],
      rating: 4.6,
      reviewCount: 231,
      deliveryTimeMins: 50,
      deliveryFee: 149,
      isOpen: false,
      priceRange: 3,
      city: 'Lahore',
      distanceMocked: 4.1,
      hasOffers: false,
      description: "Lahore's premier Mediterranean dining.",
      address: 'Y Block, DHA Phase 3, Lahore',
      minOrder: 600,
    },
    // Dumplings & More branches
    {
      name: 'Dumplings & More',
      image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=80',
      cuisines: ['Chinese', 'Dumplings', 'Asian'],
      rating: 4.3,
      reviewCount: 148,
      deliveryTimeMins: 35,
      deliveryFee: 79,
      isOpen: true,
      priceRange: 2,
      city: 'Islamabad',
      distanceMocked: 2.3,
      hasOffers: true,
      description: 'Handcrafted steamed and pan-fried dumplings, dim sum, and wonton soups.',
      address: 'F-7 Markaz, Islamabad',
      minOrder: 300,
    },
    {
      name: 'Dumplings & More',
      image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=80',
      cuisines: ['Chinese', 'Dumplings', 'Asian'],
      rating: 4.2,
      reviewCount: 56,
      deliveryTimeMins: 30,
      deliveryFee: 49,
      isOpen: true,
      priceRange: 2,
      city: 'Rawalpindi',
      distanceMocked: 1.2,
      hasOffers: true,
      description: 'Chinese dumplings and noodles branch in Rawalpindi.',
      address: 'Saddar, Rawalpindi',
      minOrder: 300,
    },
    // The Lassi Shop
    {
      name: 'The Lassi Shop',
      image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80',
      cuisines: ['Beverages', 'Desserts', 'Pakistani'],
      rating: 4.5,
      reviewCount: 567,
      deliveryTimeMins: 20,
      deliveryFee: 39,
      isOpen: false,
      priceRange: 1,
      city: 'Lahore',
      distanceMocked: 0.7,
      hasOffers: true,
      description: 'Traditional Lahori mango, rose, and salted lassi.',
      address: 'Liberty Market, Lahore',
      minOrder: 150,
    },
    // Kababjees branches
    {
      name: 'Kababjees',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
      cuisines: ['Pakistani', 'BBQ', 'Desi'],
      rating: 4.4,
      reviewCount: 328,
      deliveryTimeMins: 30,
      deliveryFee: 49,
      isOpen: false,
      priceRange: 2,
      city: 'Karachi',
      distanceMocked: 1.9,
      hasOffers: false,
      description: "Karachi's beloved BBQ joint — tikka, seekh kebab, bihari boti.",
      address: 'Bahadurabad, Karachi',
      minOrder: 350,
    },
    {
      name: 'Kababjees',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
      cuisines: ['Pakistani', 'BBQ', 'Desi'],
      rating: 4.5,
      reviewCount: 94,
      deliveryTimeMins: 25,
      deliveryFee: 39,
      isOpen: true,
      priceRange: 2,
      city: 'Islamabad',
      distanceMocked: 1.8,
      hasOffers: true,
      description: "Karachi's beloved BBQ joint branch in Islamabad.",
      address: 'F-8 Markaz, Islamabad',
      minOrder: 350,
    }
  ];

  const restaurantIdsByName = {};
  const restaurantIds = [];
  for (const r of restaurants) {
    const id = await db.restaurants.add(r);
    restaurantIds.push(id);
    if (!restaurantIdsByName[r.name]) {
      restaurantIdsByName[r.name] = [];
    }
    restaurantIdsByName[r.name].push(id);
  }

  const savourId = restaurantIdsByName['Savour Foods'][0];
  const monalId = restaurantIdsByName['Monal Restaurant'][0];
  const burningId = restaurantIdsByName['Burning Brownie'][0];
  const fujiyamaId = restaurantIdsByName['Fujiyama'][0];
  const pizzaHutId = restaurantIdsByName['Pizza Hut'][0];
  const nandosId = restaurantIdsByName["Nando's"][0];
  const cosaId = restaurantIdsByName['Cosa Nostra'][0];
  const delhiId = restaurantIdsByName['Delhi Darbar'][0];
  const hardeesId = restaurantIdsByName["Hardee's"][0];
  const aylantoId = restaurantIdsByName['Café Aylanto'][0];
  const dumplingsId = restaurantIdsByName['Dumplings & More'][0];
  const lassiId = restaurantIdsByName['The Lassi Shop'][0];
  const kababId = restaurantIdsByName['Kababjees'][0];

  // ── Menu Items ─────────────────────────────────────────────────────────────
  const menuItems = [
    // ── Savour Foods ──────────────────────────────────────────────────────────
    {
      restaurantId: savourId,
      category: 'BBQ Platters',
      name: 'Charcoal Chicken Platter',
      description: 'Half charcoal-grilled chicken marinated in house spices, served with naan and raita.',
      image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80',
      price: 850,
      isPopular: true,
      variants: [
        { name: 'Size', required: true, options: [{ label: 'Half', priceDelta: 0 }, { label: 'Full', priceDelta: 400 }] },
      ],
      addons: [{ name: 'Extra Naan', price: 30 }, { name: 'Extra Raita', price: 50 }],
    },
    {
      restaurantId: savourId,
      category: 'BBQ Platters',
      name: 'Seekh Kebab Platter',
      description: 'Juicy minced beef seekh kebabs on skewers, served with mint chutney and paratha.',
      image: 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=400&q=80',
      price: 650,
      isPopular: true,
      variants: [
        { name: 'Quantity', required: true, options: [{ label: '6 pcs', priceDelta: 0 }, { label: '12 pcs', priceDelta: 600 }] },
      ],
      addons: [{ name: 'Extra Paratha', price: 40 }],
    },
    {
      restaurantId: savourId,
      category: 'Karahi',
      name: 'Chicken Karahi',
      description: 'Slow-cooked chicken in a rich tomato-ginger gravy with a generous garnish of green chilli.',
      image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=400&q=80',
      price: 950,
      isPopular: true,
      variants: [
        { name: 'Spice Level', required: true, options: [{ label: 'Medium', priceDelta: 0 }, { label: 'Hot', priceDelta: 0 }, { label: 'Extra Hot', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Extra Naan (×2)', price: 60 }, { name: 'Salad', price: 80 }],
    },
    {
      restaurantId: savourId,
      category: 'Karahi',
      name: 'Mutton Karahi',
      description: 'Tender mutton pieces cooked in aromatic spices and fresh tomatoes — a weekend favourite.',
      image: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=80',
      price: 1450,
      isPopular: false,
      variants: [],
      addons: [{ name: 'Extra Naan (×2)', price: 60 }, { name: 'Raita', price: 50 }],
    },
    {
      restaurantId: savourId,
      category: 'Breads',
      name: 'Tandoori Naan',
      description: 'Freshly baked in a traditional clay oven — plain, buttered or garlic.',
      image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80',
      price: 30,
      isPopular: false,
      variants: [
        { name: 'Type', required: true, options: [{ label: 'Plain', priceDelta: 0 }, { label: 'Butter', priceDelta: 20 }, { label: 'Garlic', priceDelta: 30 }] },
      ],
      addons: [],
    },
    {
      restaurantId: savourId,
      category: 'Beverages',
      name: 'Rooh Afza Sharbat',
      description: 'Chilled rose-flavoured sharbat — the perfect desi refresher.',
      image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
      price: 120,
      isPopular: false,
      variants: [],
      addons: [],
    },

    // ── Burning Brownie ───────────────────────────────────────────────────────
    {
      restaurantId: burningId,
      category: 'Signature Burgers',
      name: 'Classic Smash Burger',
      description: 'Double smashed beef patty, American cheese, pickles, mustard, ketchup in a toasted brioche bun.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
      price: 650,
      isPopular: true,
      variants: [
        { name: 'Patty', required: true, options: [{ label: 'Single', priceDelta: -150 }, { label: 'Double', priceDelta: 0 }, { label: 'Triple', priceDelta: 150 }] },
      ],
      addons: [{ name: 'Extra Cheese', price: 60 }, { name: 'Jalapeños', price: 40 }, { name: 'Bacon (beef)', price: 80 }],
    },
    {
      restaurantId: burningId,
      category: 'Signature Burgers',
      name: 'Spicy Crispy Chicken Burger',
      description: 'Buttermilk-marinated crispy fried chicken fillet, sriracha mayo, coleslaw, pickles.',
      image: 'https://images.unsplash.com/photo-1513185158878-8d8c2a2a3da3?w=400&q=80',
      price: 590,
      isPopular: true,
      variants: [
        { name: 'Heat Level', required: true, options: [{ label: 'Mild', priceDelta: 0 }, { label: 'Spicy', priceDelta: 0 }, { label: 'Fire', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Extra Sauce', price: 30 }],
    },
    {
      restaurantId: burningId,
      category: 'Sides',
      name: 'Loaded Fries',
      description: 'Crispy fries topped with cheddar sauce, jalapeños, and crispy beef bacon bits.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
      price: 320,
      isPopular: true,
      variants: [
        { name: 'Size', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 80 }] },
      ],
      addons: [{ name: 'Extra Cheese Sauce', price: 50 }],
    },
    {
      restaurantId: burningId,
      category: 'Beverages',
      name: 'Thick Milkshake',
      description: 'Indulgent hand-spun milkshake in chocolate, strawberry, or vanilla.',
      image: 'https://images.unsplash.com/photo-1572490122747-3ab85f5d6c37?w=400&q=80',
      price: 380,
      isPopular: false,
      variants: [
        { name: 'Flavour', required: true, options: [{ label: 'Chocolate', priceDelta: 0 }, { label: 'Strawberry', priceDelta: 0 }, { label: 'Vanilla', priceDelta: 0 }, { label: 'Oreo', priceDelta: 50 }] },
      ],
      addons: [],
    },

    // ── Fujiyama ──────────────────────────────────────────────────────────────
    {
      restaurantId: fujiyamaId,
      category: 'Sushi Rolls',
      name: 'Dragon Roll',
      description: 'Prawn tempura, cucumber, avocado, topped with tuna and eel sauce.',
      image: 'https://images.unsplash.com/photo-1617196034738-26c5f7c977ce?w=400&q=80',
      price: 1200,
      isPopular: true,
      variants: [
        { name: 'Pieces', required: true, options: [{ label: '6 pcs', priceDelta: 0 }, { label: '12 pcs', priceDelta: 1100 }] },
      ],
      addons: [{ name: 'Extra Wasabi', price: 50 }, { name: 'Extra Soy Sauce', price: 30 }],
    },
    {
      restaurantId: fujiyamaId,
      category: 'Sushi Rolls',
      name: 'California Roll',
      description: 'Crab, avocado, cucumber wrapped in toasted sesame seeds — a classic.',
      image: 'https://images.unsplash.com/photo-1559410545-0bdcd187e0a6?w=400&q=80',
      price: 950,
      isPopular: true,
      variants: [],
      addons: [],
    },
    {
      restaurantId: fujiyamaId,
      category: 'Ramen',
      name: 'Tonkotsu Ramen',
      description: 'Rich pork-bone broth, soft-boiled egg, chashu pork, bamboo shoots, spring onion.',
      image: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=400&q=80',
      price: 1100,
      isPopular: true,
      variants: [
        { name: 'Broth', required: true, options: [{ label: 'Original', priceDelta: 0 }, { label: 'Spicy', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Extra Egg', price: 80 }, { name: 'Extra Chashu', price: 150 }],
    },
    {
      restaurantId: fujiyamaId,
      category: 'Teppanyaki',
      name: 'Beef Teppanyaki',
      description: 'Australian beef tenderloin flame-grilled on a hot iron plate with mixed vegetables and garlic butter.',
      image: 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=400&q=80',
      price: 2200,
      isPopular: false,
      variants: [
        { name: 'Doneness', required: true, options: [{ label: 'Medium Rare', priceDelta: 0 }, { label: 'Medium', priceDelta: 0 }, { label: 'Well Done', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Extra Garlic Butter', price: 100 }],
    },
    {
      restaurantId: fujiyamaId,
      category: 'Beverages',
      name: 'Matcha Latte',
      description: 'Ceremonial grade matcha whisked with steamed oat milk — earthy and smooth.',
      image: 'https://images.unsplash.com/photo-1515823662972-da6a2e4d3002?w=400&q=80',
      price: 450,
      isPopular: false,
      variants: [
        { name: 'Milk', required: true, options: [{ label: 'Oat Milk', priceDelta: 0 }, { label: 'Full Cream', priceDelta: -50 }] },
      ],
      addons: [],
    },

    // ── Pizza Hut ─────────────────────────────────────────────────────────────
    {
      restaurantId: pizzaHutId,
      category: 'Pizzas',
      name: 'Mighty Meat Pizza',
      description: 'Beef, chicken, pepperoni, mushrooms on a thick pan crust with rich tomato sauce.',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&q=80',
      price: 1299,
      isPopular: true,
      variants: [
        { name: 'Size', required: true, options: [{ label: 'Regular (9")', priceDelta: -300 }, { label: 'Medium (11")', priceDelta: 0 }, { label: 'Large (14")', priceDelta: 400 }] },
        { name: 'Crust', required: true, options: [{ label: 'Pan', priceDelta: 0 }, { label: 'Thin & Crispy', priceDelta: 0 }, { label: 'Stuffed Crust', priceDelta: 150 }] },
      ],
      addons: [{ name: 'Extra Cheese', price: 100 }, { name: 'Garlic Bread (4 pcs)', price: 149 }],
    },
    {
      restaurantId: pizzaHutId,
      category: 'Pasta',
      name: 'Chicken Alfredo Pasta',
      description: 'Grilled chicken strips tossed in creamy alfredo sauce with penne pasta.',
      image: 'https://images.unsplash.com/photo-1551183053-bf91798d792e?w=400&q=80',
      price: 749,
      isPopular: true,
      variants: [],
      addons: [{ name: 'Garlic Bread', price: 99 }],
    },
    {
      restaurantId: pizzaHutId,
      category: 'Sides',
      name: 'Garlic Bread',
      description: 'Warm toasted bread with garlic butter and herbs.',
      image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80',
      price: 149,
      isPopular: false,
      variants: [],
      addons: [],
    },

    // ── Nando's ───────────────────────────────────────────────────────────────
    {
      restaurantId: nandosId,
      category: 'PERi-PERi Chicken',
      name: 'Full Chicken',
      description: 'Whole flame-grilled PERi-PERi chicken — choose your heat level.',
      image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c7?w=400&q=80',
      price: 1699,
      isPopular: true,
      variants: [
        { name: 'Heat Level', required: true, options: [{ label: 'Lemon & Herb (Mild)', priceDelta: 0 }, { label: 'Medium', priceDelta: 0 }, { label: 'Hot', priceDelta: 0 }, { label: 'Extra Hot', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Peri Peri Sauce', price: 80 }, { name: 'Garlic Bread', price: 120 }],
    },
    {
      restaurantId: nandosId,
      category: 'PERi-PERi Chicken',
      name: 'Quarter Chicken',
      description: 'A quarter of our signature flame-grilled PERi-PERi chicken.',
      image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80',
      price: 649,
      isPopular: true,
      variants: [
        { name: 'Heat Level', required: true, options: [{ label: 'Lemon & Herb', priceDelta: 0 }, { label: 'Medium', priceDelta: 0 }, { label: 'Hot', priceDelta: 0 }] },
        { name: 'Cut', required: true, options: [{ label: 'Leg', priceDelta: 0 }, { label: 'Breast', priceDelta: 0 }] },
      ],
      addons: [],
    },
    {
      restaurantId: nandosId,
      category: 'Sides',
      name: 'PERi-PERi Chips',
      description: 'Crispy chips seasoned with PERi-PERi spice — addictively good.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
      price: 299,
      isPopular: true,
      variants: [
        { name: 'Size', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 100 }] },
      ],
      addons: [],
    },

    // ── Cosa Nostra ───────────────────────────────────────────────────────────
    {
      restaurantId: cosaId,
      category: 'Wood-Fired Pizzas',
      name: 'Margherita Classica',
      description: 'San Marzano tomatoes, fior di latte mozzarella, fresh basil, extra virgin olive oil.',
      image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&q=80',
      price: 1100,
      isPopular: true,
      variants: [
        { name: 'Size', required: true, options: [{ label: '10"', priceDelta: 0 }, { label: '14"', priceDelta: 500 }] },
      ],
      addons: [{ name: 'Truffle Oil Drizzle', price: 150 }, { name: 'Burrata Top', price: 300 }],
    },
    {
      restaurantId: cosaId,
      category: 'Pasta',
      name: 'Tagliatelle al Ragù',
      description: 'Slow-braised beef ragù on egg tagliatelle, finished with Parmigiano Reggiano.',
      image: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=80',
      price: 1250,
      isPopular: true,
      variants: [],
      addons: [{ name: 'Extra Parmigiano', price: 100 }],
    },
    {
      restaurantId: cosaId,
      category: 'Desserts',
      name: 'Tiramisu',
      description: 'Classic Italian tiramisu — espresso-soaked ladyfingers, mascarpone cream, cocoa dusting.',
      image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400&q=80',
      price: 550,
      isPopular: false,
      variants: [],
      addons: [],
    },

    // ── Delhi Darbar ──────────────────────────────────────────────────────────
    {
      restaurantId: delhiId,
      category: 'Biryani',
      name: 'Chicken Dum Biryani',
      description: 'Slow-cooked chicken with aromatic basmati rice in the traditional dum style — served with raita.',
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80',
      price: 750,
      isPopular: true,
      variants: [
        { name: 'Portion', required: true, options: [{ label: 'Half (1 person)', priceDelta: -200 }, { label: 'Full (2 persons)', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Extra Raita', price: 60 }, { name: 'Salan', price: 100 }],
    },
    {
      restaurantId: delhiId,
      category: 'Biryani',
      name: 'Mutton Biryani',
      description: 'Tender mutton pieces layered with fragrant saffron basmati rice — a royal Mughlai preparation.',
      image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&q=80',
      price: 1100,
      isPopular: true,
      variants: [],
      addons: [],
    },
    {
      restaurantId: delhiId,
      category: 'Curries',
      name: 'Butter Chicken',
      description: 'Creamy tomato-butter gravy with tandoori chicken — the quintessential Mughlai classic.',
      image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=400&q=80',
      price: 850,
      isPopular: true,
      variants: [
        { name: 'Spice Level', required: true, options: [{ label: 'Mild', priceDelta: 0 }, { label: 'Medium', priceDelta: 0 }] },
      ],
      addons: [{ name: 'Naan (×2)', price: 80 }],
    },

    // ── Hardee's ──────────────────────────────────────────────────────────────
    {
      restaurantId: hardeesId,
      category: 'Burgers',
      name: 'Original Thickburger',
      description: 'Charbroiled 100% beef, crispy lettuce, tomato, mustard, ketchup in a sesame seed bun.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
      price: 599,
      isPopular: true,
      variants: [],
      addons: [{ name: 'Extra Cheese', price: 50 }, { name: 'Bacon', price: 80 }],
    },
    {
      restaurantId: hardeesId,
      category: 'Combos',
      name: 'Combo Meal',
      description: 'Any burger + medium curly fries + medium drink — best value.',
      image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&q=80',
      price: 799,
      isPopular: true,
      variants: [
        { name: 'Burger Choice', required: true, options: [{ label: 'Original Thickburger', priceDelta: 0 }, { label: 'Spicy Chicken', priceDelta: 0 }] },
        { name: 'Drink', required: true, options: [{ label: 'Pepsi', priceDelta: 0 }, { label: '7Up', priceDelta: 0 }, { label: 'Miranda', priceDelta: 0 }] },
      ],
      addons: [],
    },
    {
      restaurantId: hardeesId,
      category: 'Sides',
      name: 'Curly Fries',
      description: 'Signature seasoned curly fries — crispy and golden.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80',
      price: 249,
      isPopular: false,
      variants: [
        { name: 'Size', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 80 }] },
      ],
      addons: [],
    },

    // ── Dumplings & More ──────────────────────────────────────────────────────
    {
      restaurantId: dumplingsId,
      category: 'Steamed Dumplings',
      name: 'Pork & Cabbage Dumplings',
      description: 'Hand-folded steamed dumplings filled with juicy pork and napa cabbage.',
      image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80',
      price: 480,
      isPopular: true,
      variants: [
        { name: 'Pieces', required: true, options: [{ label: '6 pcs', priceDelta: 0 }, { label: '12 pcs', priceDelta: 450 }] },
      ],
      addons: [{ name: 'Chilli Oil', price: 50 }, { name: 'Extra Dipping Sauce', price: 40 }],
    },
    {
      restaurantId: dumplingsId,
      category: 'Pan-Fried Dumplings',
      name: 'Beef Potstickers',
      description: 'Crispy-bottomed pan-fried beef dumplings — golden on one side, tender on top.',
      image: 'https://images.unsplash.com/photo-1609501676751-9e1a16ef5a97?w=400&q=80',
      price: 520,
      isPopular: true,
      variants: [],
      addons: [],
    },
    {
      restaurantId: dumplingsId,
      category: 'Noodles',
      name: 'Dan Dan Noodles',
      description: 'Spicy Sichuan sesame peanut sauce noodles with minced pork and crispy chilli oil.',
      image: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=400&q=80',
      price: 450,
      isPopular: true,
      variants: [
        { name: 'Spice Level', required: true, options: [{ label: 'Mild', priceDelta: 0 }, { label: 'Medium', priceDelta: 0 }, { label: 'Sichuan Numbing', priceDelta: 0 }] },
      ],
      addons: [],
    },

    // ── The Lassi Shop ────────────────────────────────────────────────────────
    {
      restaurantId: lassiId,
      category: 'Lassi',
      name: 'Mango Lassi',
      description: 'Fresh Alfonso mango blended with thick yoghurt — sweet, tangy and chilled.',
      image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&q=80',
      price: 220,
      isPopular: true,
      variants: [
        { name: 'Size', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 80 }] },
      ],
      addons: [],
    },
    {
      restaurantId: lassiId,
      category: 'Lassi',
      name: 'Rose Lassi',
      description: 'Lahori rose-infused yoghurt lassi topped with pistachio — the classic.',
      image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
      price: 180,
      isPopular: true,
      variants: [],
      addons: [],
    },
    {
      restaurantId: lassiId,
      category: 'Fresh Juices',
      name: 'Fresh Orange Juice',
      description: 'Cold-pressed seasonal oranges — no sugar, no water added.',
      image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=80',
      price: 250,
      isPopular: false,
      variants: [],
      addons: [],
    },

    // ── Kababjees ─────────────────────────────────────────────────────────────
    {
      restaurantId: kababId,
      category: 'Tikka & BBQ',
      name: 'Chicken Tikka',
      description: 'Juicy bone-in chicken pieces marinated in yoghurt and spices, grilled over charcoal.',
      image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&q=80',
      price: 780,
      isPopular: true,
      variants: [
        { name: 'Portion', required: true, options: [{ label: '4 pcs', priceDelta: 0 }, { label: '8 pcs', priceDelta: 750 }] },
      ],
      addons: [{ name: 'Mint Chutney', price: 40 }, { name: 'Paratha (×2)', price: 80 }],
    },
    {
      restaurantId: kababId,
      category: 'Tikka & BBQ',
      name: 'Bihari Boti',
      description: 'Slow-marinated tender beef boti in bihari spices — a Karachi speciality.',
      image: 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=400&q=80',
      price: 950,
      isPopular: true,
      variants: [],
      addons: [],
    },
    {
      restaurantId: kababId,
      category: 'Nihari & Haleem',
      name: 'Beef Nihari',
      description: 'Slow-simmered beef shank in rich spiced gravy — the iconic breakfast-turned-dinner.',
      image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80',
      price: 850,
      isPopular: true,
      variants: [],
      addons: [{ name: 'Naan', price: 30 }, { name: 'Shami Kebab', price: 120 }],
    },
  ];

  const brandToIdMap = {
    [savourId]: 'Savour Foods',
    [monalId]: 'Monal Restaurant',
    [burningId]: 'Burning Brownie',
    [fujiyamaId]: 'Fujiyama',
    [pizzaHutId]: 'Pizza Hut',
    [nandosId]: "Nando's",
    [cosaId]: 'Cosa Nostra',
    [delhiId]: 'Delhi Darbar',
    [hardeesId]: "Hardee's",
    [aylantoId]: 'Café Aylanto',
    [dumplingsId]: 'Dumplings & More',
    [lassiId]: 'The Lassi Shop',
    [kababId]: 'Kababjees',
  };

  const expandedMenuItems = [];
  for (const item of menuItems) {
    const brandName = brandToIdMap[item.restaurantId];
    const allBranchIds = restaurantIdsByName[brandName] || [];
    for (const bId of allBranchIds) {
      expandedMenuItems.push({
        ...item,
        restaurantId: bId,
      });
    }
  }
  await db.menuItems.bulkAdd(expandedMenuItems);

  // ── Seeded Reviews ─────────────────────────────────────────────────────────
  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 86400000);

  const reviews = [
    { restaurantId: savourId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: 'Absolutely the best chicken karahi in Islamabad! The charcoal flavour is unmatched. Delivery was super quick too.', createdAt: daysAgo(3) },
    { restaurantId: savourId, userId: user2Id, userName: 'Sara Malik', rating: 4, comment: 'Great food, seekh kebabs were fantastic. Delivery took slightly longer than expected but worth the wait.', createdAt: daysAgo(7) },
    { restaurantId: savourId, userId: adminId, userName: 'Admin', rating: 5, comment: 'Classic Savour — never disappoints. Mutton karahi is exceptional.', createdAt: daysAgo(14) },

    { restaurantId: monalId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: 'The continental options are superb. Steak was cooked to perfection. A bit pricey but totally worth it.', createdAt: daysAgo(5) },
    { restaurantId: monalId, userId: user2Id, userName: 'Sara Malik', rating: 4, comment: 'Ambiance is lovely but the delivery packaging could be better for the premium price point.', createdAt: daysAgo(12) },

    { restaurantId: burningId, userId: user2Id, userName: 'Sara Malik', rating: 5, comment: 'BEST smash burgers in Lahore, full stop. The loaded fries are unreal. Ordering again tomorrow!', createdAt: daysAgo(1) },
    { restaurantId: burningId, userId: user1Id, userName: 'Ahmed Khan', rating: 4, comment: 'Solid burgers, good quality beef. The milkshakes are thick and delicious. Worth every rupee.', createdAt: daysAgo(6) },

    { restaurantId: fujiyamaId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: 'Dragon rolls arrived still cool with the ice pack. Freshest sushi in Karachi by far!', createdAt: daysAgo(2) },
    { restaurantId: fujiyamaId, userId: user2Id, userName: 'Sara Malik', rating: 4, comment: 'Tonkotsu ramen is amazing — rich broth and perfectly cooked noodles. Delivery time is a bit long.', createdAt: daysAgo(9) },
    { restaurantId: fujiyamaId, userId: adminId, userName: 'Admin', rating: 5, comment: 'Teppanyaki beef was outstanding. Fantastic Japanese dining experience delivered at home.', createdAt: daysAgo(20) },

    { restaurantId: pizzaHutId, userId: user2Id, userName: 'Sara Malik', rating: 4, comment: 'Consistent quality as always. Stuffed crust is my go-to. Delivery always on time.', createdAt: daysAgo(4) },
    { restaurantId: pizzaHutId, userId: user1Id, userName: 'Ahmed Khan', rating: 3, comment: 'Good pizza but arrived a bit cold this time. Normally very happy with Pizza Hut.', createdAt: daysAgo(11) },

    { restaurantId: nandosId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: 'Extra hot quarter chicken — absolutely fire! PERi-PERi chips are addictive. Fast delivery!', createdAt: daysAgo(2) },
    { restaurantId: nandosId, userId: user2Id, userName: 'Sara Malik', rating: 4, comment: 'Always reliable. The lemon & herb is perfect for those who prefer mild. Good portion sizes.', createdAt: daysAgo(8) },

    { restaurantId: cosaId, userId: user2Id, userName: 'Sara Malik', rating: 5, comment: "Margherita Classica is authentic Neapolitan — thin, charred, perfect. Tiramisu is divine. Lahore's best Italian!", createdAt: daysAgo(3) },
    { restaurantId: cosaId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: 'Diavola pizza with the spicy nduja is out of this world. The tagliatelle ragù is comfort food perfection.', createdAt: daysAgo(10) },

    { restaurantId: delhiId, userId: user1Id, userName: 'Ahmed Khan', rating: 4, comment: 'Chicken dum biryani is fragrant and beautifully spiced. Butter chicken is rich and creamy. Great Mughlai food!', createdAt: daysAgo(5) },
    { restaurantId: delhiId, userId: user2Id, userName: 'Sara Malik', rating: 3, comment: 'Food is good but delivery was late by 20 minutes. The biryani was still warm though.', createdAt: daysAgo(13) },

    { restaurantId: hardeesId, userId: user1Id, userName: 'Ahmed Khan', rating: 4, comment: 'Classic charbroiled taste. Curly fries are always crispy. Best value fast food in Rawalpindi.', createdAt: daysAgo(6) },

    { restaurantId: dumplingsId, userId: user2Id, userName: 'Sara Malik', rating: 5, comment: 'The pork dumplings are INCREDIBLE — so juicy and well-seasoned. Dan dan noodles are spicy perfection!', createdAt: daysAgo(1) },
    { restaurantId: dumplingsId, userId: user1Id, userName: 'Ahmed Khan', rating: 4, comment: 'Beef potstickers were crispy and flavourful. Wonton soup is light and comforting. Great Chinese food!', createdAt: daysAgo(7) },

    { restaurantId: lassiId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: "Mango lassi is the best I've had in Lahore — thick, creamy, not too sweet. Rose lassi is divine too!", createdAt: daysAgo(4) },
    { restaurantId: lassiId, userId: user2Id, userName: 'Sara Malik', rating: 5, comment: 'Fresh, authentic, fast delivery. The large mango lassi is such great value. Ordering every week now!', createdAt: daysAgo(9) },

    { restaurantId: kababId, userId: user2Id, userName: 'Sara Malik', rating: 4, comment: 'Chicken tikka is properly smoky and well-marinated. Bihari boti is tender and unique. Solid BBQ!', createdAt: daysAgo(8) },
    { restaurantId: kababId, userId: user1Id, userName: 'Ahmed Khan', rating: 5, comment: "Nihari is rich, slow-cooked perfection. Lamb karahi was outstanding. Kababjees never disappoints!", createdAt: daysAgo(16) },
  ];

  const expandedReviews = [];
  for (const rev of reviews) {
    const brandName = brandToIdMap[rev.restaurantId];
    const allBranchIds = restaurantIdsByName[brandName] || [];
    for (const bId of allBranchIds) {
      expandedReviews.push({
        ...rev,
        restaurantId: bId,
      });
    }
  }
  await db.reviews.bulkAdd(expandedReviews);

  // ── Seeded Grocery Products ───────────────────────────────────────────────
  const products = [
    // Beverages
    {
      name: 'Red Bull Energy Drink 250ml',
      image: 'https://images.unsplash.com/photo-1622543953495-6d7af2495029?w=400&q=80',
      price: 320,
      originalPrice: 320,
      category: 'Beverages',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Red Bull Sugarfree 250ml',
      image: 'https://images.unsplash.com/photo-1622543953495-6d7af2495029?w=400&q=80',
      price: 330,
      originalPrice: 350,
      category: 'Beverages',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Coca-Cola 1.5 Litre',
      image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&q=80',
      price: 170,
      originalPrice: 170,
      category: 'Beverages',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Pepsi 1.5 Litre',
      image: 'https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=400&q=80',
      price: 165,
      originalPrice: 165,
      category: 'Beverages',
      isOnSale: false,
      section: 'everyday'
    },
    {
      name: 'Tapal Danedar Tea 450g',
      image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&q=80',
      price: 550,
      originalPrice: 620,
      category: 'Beverages',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Lipton Yellow Label Tea 500g',
      image: 'https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=400&q=80',
      price: 680,
      originalPrice: 720,
      category: 'Beverages',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Nescafe Classic Coffee 100g',
      image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&q=80',
      price: 850,
      originalPrice: 950,
      category: 'Beverages',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Rooh Afza Syrup 800ml',
      image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
      price: 380,
      originalPrice: 380,
      category: 'Beverages',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Nestlé Fruita Vitals Orange 1L',
      image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=80',
      price: 280,
      originalPrice: 280,
      category: 'Beverages',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Pakola Cream Soda 1.5L',
      image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
      price: 150,
      originalPrice: 150,
      category: 'Beverages',
      isOnSale: false,
      section: 'everyday'
    },

    // Dairy
    {
      name: 'Nestlé Milkpak 1 Litre',
      image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80',
      price: 295,
      originalPrice: 320,
      category: 'Dairy Products',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Olper\'s Milk 1 Litre',
      image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80',
      price: 290,
      originalPrice: 290,
      category: 'Dairy Products',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Adam\'s Cheese Slices 200g',
      image: 'https://images.unsplash.com/photo-1528256447444-245c43d2c8c4?w=400&q=80',
      price: 420,
      originalPrice: 420,
      category: 'Dairy Products',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Nestlé Everyday Powder 1kg',
      image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80',
      price: 1650,
      originalPrice: 1800,
      category: 'Dairy Products',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Nurpur Butter 200g',
      image: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&q=80',
      price: 350,
      originalPrice: 350,
      category: 'Dairy Products',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Anhaar Fresh Milk 1L',
      image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80',
      price: 260,
      originalPrice: 260,
      category: 'Dairy Products',
      isOnSale: false,
      section: 'everyday'
    },

    // Snacks
    {
      name: 'Lays Masala Chips 65g',
      image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&q=80',
      price: 100,
      originalPrice: 100,
      category: 'Snacks & Confectionery',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Kurkure Red Chilli 50g',
      image: 'https://images.unsplash.com/photo-1599490659213-e2b9527b0876?w=400&q=80',
      price: 60,
      originalPrice: 60,
      category: 'Snacks & Confectionery',
      isOnSale: false,
      section: 'everyday'
    },
    {
      name: 'Chocolicious Chocolate Chip Cookies',
      image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400&q=80',
      price: 120,
      originalPrice: 150,
      category: 'Snacks & Confectionery',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Peek Freans Sooper Biscuits Pack',
      image: 'https://images.unsplash.com/photo-1558961309-dbdf71798af5?w=400&q=80',
      price: 180,
      originalPrice: 180,
      category: 'Snacks & Confectionery',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Cadbury Dairy Milk Chocolate',
      image: 'https://images.unsplash.com/photo-1548907040-4d42b52125ca?w=400&q=80',
      price: 150,
      originalPrice: 150,
      category: 'Snacks & Confectionery',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Kolson Slanty Salted 40g',
      image: 'https://images.unsplash.com/photo-1599490659213-e2b9527b0876?w=400&q=80',
      price: 50,
      originalPrice: 50,
      category: 'Snacks & Confectionery',
      isOnSale: false,
      section: 'everyday'
    },

    // Personal Care
    {
      name: 'Lux Velvet Touch Soap 150g',
      image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400&q=80',
      price: 140,
      originalPrice: 160,
      category: 'Personal Care',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Safeguard Lemon Fresh Soap',
      image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400&q=80',
      price: 145,
      originalPrice: 145,
      category: 'Personal Care',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Sunsilk Black Shine Shampoo 360ml',
      image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&q=80',
      price: 550,
      originalPrice: 600,
      category: 'Personal Care',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Head & Shoulders Shampoo 360ml',
      image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=400&q=80',
      price: 680,
      originalPrice: 680,
      category: 'Personal Care',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Colgate MaxFresh Toothpaste 150g',
      image: 'https://images.unsplash.com/photo-1559599101-f09722fb4948?w=400&q=80',
      price: 290,
      originalPrice: 320,
      category: 'Personal Care',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Dettol Handwash Liquid 250ml',
      image: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?w=400&q=80',
      price: 220,
      originalPrice: 220,
      category: 'Personal Care',
      isOnSale: false,
      section: 'everyday'
    },

    // Household
    {
      name: 'Surf Excel Easy Wash 1kg',
      image: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400&q=80',
      price: 580,
      originalPrice: 650,
      category: 'Household Essentials',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Ariel Original Detergent 1kg',
      image: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400&q=80',
      price: 610,
      originalPrice: 610,
      category: 'Household Essentials',
      isOnSale: false,
      section: 'freshly-picked'
    },
    {
      name: 'Max Lemon Dishwash Liquid 475ml',
      image: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?w=400&q=80',
      price: 270,
      originalPrice: 270,
      category: 'Household Essentials',
      isOnSale: false,
      section: 'everyday'
    },
    {
      name: 'Harpic Toilet Cleaner 500ml',
      image: 'https://images.unsplash.com/photo-1584813470613-5a193c048f7d?w=400&q=80',
      price: 350,
      originalPrice: 390,
      category: 'Household Essentials',
      isOnSale: true,
      section: 'sale'
    },
    {
      name: 'Dettol Antiseptic Liquid 250ml',
      image: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=400&q=80',
      price: 420,
      originalPrice: 420,
      category: 'Household Essentials',
      isOnSale: false,
      section: 'featured'
    },
    {
      name: 'Rose Petal Multi-Purpose Tissues',
      image: 'https://images.unsplash.com/photo-1584473457406-6240486418e9?w=400&q=80',
      price: 230,
      originalPrice: 230,
      category: 'Household Essentials',
      isOnSale: false,
      section: 'everyday'
    }
  ];

  await db.products.bulkAdd(products);

  // ── Seeded Non-Restaurant Shops ────────────────────────────────────────────
  const shops = [
    {
      name: 'D. Watson Pharmacy',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=400&q=80',
      shopType: 'Pharmacy',
      deliveryTimeMins: 20,
      deliveryFee: 49,
      city: 'Islamabad',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'D. Watson Pharmacy',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=400&q=80',
      shopType: 'Pharmacy',
      deliveryTimeMins: 15,
      deliveryFee: 29,
      city: 'Rawalpindi',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Shaheen Chemist',
      image: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?w=400&q=80',
      shopType: 'Pharmacy',
      deliveryTimeMins: 25,
      deliveryFee: 39,
      city: 'Islamabad',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Shaheen Chemist',
      image: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?w=400&q=80',
      shopType: 'Pharmacy',
      deliveryTimeMins: 20,
      deliveryFee: 49,
      city: 'Lahore',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Metro Cash & Carry',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 45,
      deliveryFee: 99,
      city: 'Lahore',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Metro Cash & Carry',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 30,
      deliveryFee: 79,
      city: 'Islamabad',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Metro Cash & Carry',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 40,
      deliveryFee: 89,
      city: 'Karachi',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Al-Fatah Store',
      image: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 35,
      deliveryFee: 59,
      city: 'Lahore',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Al-Fatah Store',
      image: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 25,
      deliveryFee: 39,
      city: 'Islamabad',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Saeed Ghani Beauty',
      image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400&q=80',
      shopType: 'Beauty',
      deliveryTimeMins: 30,
      deliveryFee: 49,
      city: 'Karachi',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Saeed Ghani Beauty',
      image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400&q=80',
      shopType: 'Beauty',
      deliveryTimeMins: 25,
      deliveryFee: 39,
      city: 'Lahore',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'The Body Shop',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&q=80',
      shopType: 'Beauty',
      deliveryTimeMins: 30,
      deliveryFee: 99,
      city: 'Islamabad',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'The Body Shop',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&q=80',
      shopType: 'Beauty',
      deliveryTimeMins: 25,
      deliveryFee: 89,
      city: 'Karachi',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Tehzeeb Bakers',
      image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
      shopType: 'Bakery & Dessert',
      deliveryTimeMins: 15,
      deliveryFee: 49,
      city: 'Rawalpindi',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Tehzeeb Bakers',
      image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
      shopType: 'Bakery & Dessert',
      deliveryTimeMins: 20,
      deliveryFee: 39,
      city: 'Islamabad',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Gourmet Bakers',
      image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&q=80',
      shopType: 'Bakery & Dessert',
      deliveryTimeMins: 20,
      deliveryFee: 39,
      city: 'Lahore',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Kitchen Cuisine',
      image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&q=80',
      shopType: 'Bakery & Dessert',
      deliveryTimeMins: 25,
      deliveryFee: 59,
      city: 'Islamabad',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Fresh Bazaar',
      image: 'https://images.unsplash.com/photo-1610348725511-29a825de0497?w=400&q=80',
      shopType: 'Fresh Bazaar',
      deliveryTimeMins: 20,
      deliveryFee: 29,
      city: 'Islamabad',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Fresh Bazaar',
      image: 'https://images.unsplash.com/photo-1610348725511-29a825de0497?w=400&q=80',
      shopType: 'Fresh Bazaar',
      deliveryTimeMins: 15,
      deliveryFee: 19,
      city: 'Rawalpindi',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Green Grocery',
      image: 'https://images.unsplash.com/photo-1573244514399-f39c57a35260?w=400&q=80',
      shopType: 'Fruits & Vegetables',
      deliveryTimeMins: 30,
      deliveryFee: 49,
      city: 'Karachi',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Green Grocery',
      image: 'https://images.unsplash.com/photo-1573244514399-f39c57a35260?w=400&q=80',
      shopType: 'Fruits & Vegetables',
      deliveryTimeMins: 25,
      deliveryFee: 39,
      city: 'Islamabad',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'K&N\'s Chicken Store',
      image: 'https://images.unsplash.com/photo-1587593817642-4b93d0538c4a?w=400&q=80',
      shopType: 'Frozen Food',
      deliveryTimeMins: 25,
      deliveryFee: 49,
      city: 'Lahore',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Imtiaz Super Market',
      image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 40,
      deliveryFee: 79,
      city: 'Karachi',
      hasOffers: true,
      isFavorite: false
    },
    {
      name: 'Watson Health & Beauty',
      image: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=400&q=80',
      shopType: 'Health & Beauty',
      deliveryTimeMins: 20,
      deliveryFee: 49,
      city: 'Rawalpindi',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Watson Health & Beauty',
      image: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=400&q=80',
      shopType: 'Health & Beauty',
      deliveryTimeMins: 15,
      deliveryFee: 39,
      city: 'Islamabad',
      hasOffers: false,
      isFavorite: false
    },
    {
      name: 'Jalal Sons Store',
      image: 'https://images.unsplash.com/photo-1534723328310-e82dad3ee43f?w=400&q=80',
      shopType: 'Convenience',
      deliveryTimeMins: 30,
      deliveryFee: 59,
      city: 'Lahore',
      hasOffers: true,
      isFavorite: false
    }
  ];

  await db.shops.bulkAdd(shops);
}
