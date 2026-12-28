// All businesses, people and products below are fictional demo data.
import { art } from '../utils/art';
import { hashPassword } from '../utils/password';

// name, cuisines, glyph, price level, description
const KITCHENS = [
  ['Ember & Oak Grill', ['Pakistani', 'BBQ'], '🍗', 2, 'Charcoal chicken, seekh kebabs and fresh naan.'],
  ['Saffron Courtyard', ['Pakistani', 'Desi'], '🍛', 3, 'Slow-cooked karahi and fragrant biryani.'],
  ['Smash District', ['Burgers', 'Fast Food'], '🍔', 2, 'Double smashed patties and loaded fries.'],
  ['Paper Lantern', ['Chinese', 'Asian'], '🥟', 2, 'Hand-folded dumplings and wok noodles.'],
  ['Little Basil Oven', ['Pizza', 'Italian'], '🍕', 3, 'Wood-fired pizza and fresh pasta.'],
  ['Tide & Rice', ['Japanese', 'Asian'], '🍣', 3, 'Sushi rolls and warming ramen bowls.'],
  ['Mango Cart Lassi', ['Beverages', 'Desserts'], '🥭', 1, 'Thick lassi, shakes and kulfi.'],
  ['Green Fork Bowls', ['Healthy', 'Continental'], '🥗', 2, 'Grain bowls, salads and soups.'],
];
const AREAS = { Islamabad: 'Blue Area', Lahore: 'Gulberg', Karachi: 'Clifton', Rawalpindi: 'Saddar' };

// category, name, price, glyph, popular
const MENUS = {
  '🍗': [['Grill', 'Charcoal Half Chicken', 850, '🍗', true], ['Grill', 'Seekh Kebab Platter', 650, '🍢', true], ['Breads', 'Tandoori Naan', 40, '🫓'], ['Drinks', 'Mint Cooler', 180, '🍹']],
  '🍛': [['Mains', 'Chicken Biryani', 420, '🍛', true], ['Mains', 'Chicken Karahi', 950, '🍲', true], ['Breads', 'Garlic Naan', 70, '🫓'], ['Sweets', 'Cardamom Kheer', 220, '🍮']],
  '🍔': [['Burgers', 'District Smash Burger', 650, '🍔', true], ['Burgers', 'Crispy Chicken Stack', 590, '🍔', true], ['Sides', 'Loaded Fries', 320, '🍟'], ['Drinks', 'Vanilla Shake', 380, '🥤']],
  '🥟': [['Dumplings', 'Steamed Chicken Dumplings', 520, '🥟', true], ['Wok', 'Chilli Garlic Noodles', 560, '🍜', true], ['Soups', 'Hot and Sour Soup', 340, '🍲'], ['Drinks', 'Jasmine Iced Tea', 190, '🧋']],
  '🍕': [['Pizza', 'Margherita', 990, '🍕', true], ['Pizza', 'Smoked Chicken Pizza', 1290, '🍕', true], ['Pasta', 'Creamy Penne', 790, '🍝'], ['Sweets', 'Tiramisu Cup', 450, '🍰']],
  '🍣': [['Sushi', 'Prawn Tempura Roll', 1200, '🍣', true], ['Ramen', 'Chicken Shoyu Ramen', 1100, '🍜', true], ['Sides', 'Edamame', 420, '🫛'], ['Drinks', 'Green Tea', 220, '🍵']],
  '🥭': [['Lassi', 'Mango Lassi', 280, '🥭', true], ['Lassi', 'Rose Lassi', 250, '🌹', true], ['Sweets', 'Pistachio Kulfi', 200, '🍨'], ['Shakes', 'Date Shake', 320, '🥤']],
  '🥗': [['Bowls', 'Chicken Grain Bowl', 780, '🥗', true], ['Bowls', 'Falafel Bowl', 690, '🧆', true], ['Soups', 'Tomato Basil Soup', 390, '🍅'], ['Drinks', 'Green Smoothie', 450, '🥝']],
};
const SIZE = { name: 'Portion', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 200 }] };
const EXTRAS = [{ name: 'Extra Sauce', price: 50 }, { name: 'Side Salad', price: 90 }];

const PRODUCTS = {
  Beverages: [['Sparkling Lime 1L', 180, '🍋'], ['Orchard Apple Juice 1L', 320, '🧃'], ['Hillside Black Tea 450g', 640, '🍵'], ['Still Water 1.5L', 90, '💧']],
  'Dairy Products': [['Meadow Fresh Milk 1L', 260, '🥛'], ['Farmhouse Yogurt 500g', 180, '🥣'], ['Cheddar Block 200g', 690, '🧀'], ['Salted Butter 200g', 540, '🧈']],
  'Snacks & Confectionery': [['Sea Salt Crisps', 150, '🥔'], ['Cocoa Bar 90g', 310, '🍫'], ['Butter Cookies', 280, '🍪'], ['Roasted Almonds 150g', 620, '🥜']],
  'Personal Care': [['Oat Soap Bar', 140, '🧼'], ['Mint Toothpaste', 260, '🪥'], ['Herbal Shampoo 200ml', 590, '🧴'], ['Cotton Buds', 120, '🌼']],
  'Household Essentials': [['Dish Liquid 500ml', 290, '🫧'], ['Kitchen Roll x2', 380, '🧻'], ['Sponge Pack', 160, '🧽'], ['Bin Bags x30', 250, '🗑️']],
};
const SECTIONS = ['sale', 'freshly-picked', 'featured', 'everyday'];

const SHOPS = [
  ['Cedar Care Pharmacy', 'Pharmacy', '💊'], ['Corner Lantern Mart', 'Convenience', '🏪'], ['Bloom Beauty Bar', 'Beauty', '💄'],
  ['Crumb & Candle Bakery', 'Bakery & Dessert', '🧁'], ['Morning Stall Bazaar', 'Fresh Bazaar', '🧺'], ['Orchard Lane Produce', 'Fruits & Vegetables', '🍎'],
  ['Frost Pantry', 'Frozen Food', '🧊'], ['Wellspring Health', 'Health & Beauty', '🧴'],
];

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

export async function performSeed(db) {
  const addUser = async (name, email, password, isAdmin) =>
    db.users.add({ name, email, password: await hashPassword(password, email), isAdmin, createdAt: daysAgo(90) });
  await addUser('Demo Admin', 'admin@zestrun.demo', 'admin123', true);
  const dinerId = await addUser('Ayesha Demo', 'diner@zestrun.demo', 'demo123', false);
  const guestId = await addUser('Bilal Sample', 'bilal@zestrun.demo', 'demo123', false);

  const promo = (code, discountType, value, minOrderValue, description) =>
    ({ code, discountType, value, minOrderValue, description, isActive: true, expiresAt: new Date('2099-12-31') });
  await db.promoCodes.bulkAdd([
    promo('ZEST20', 'percent', 20, 0, '20% off your order'),
    promo('SAVE100', 'flat', 100, 500, 'Rs 100 off orders above Rs 500'),
    promo('BIGORDER', 'percent', 15, 2000, '15% off orders above Rs 2000'),
  ]);

  let n = 0;
  for (const [city, area] of Object.entries(AREAS)) {
    for (const [index, [name, cuisines, glyph, priceRange, description]] of KITCHENS.entries()) {
      n += 1;
      const restaurantId = await db.restaurants.add({
        name, cuisines, city, priceRange, description,
        image: art(glyph, index),
        rating: 3.9 + (n % 10) / 10,
        reviewCount: 40 + ((n * 37) % 400),
        deliveryTimeMins: 20 + ((n * 7) % 30),
        deliveryFee: [29, 49, 59, 99][n % 4],
        isOpen: n % 13 !== 0,
        distanceMocked: 0.6 + ((n * 3) % 40) / 10,
        hasOffers: n % 3 === 0 || index === 2,
        address: `${area}, ${city}`,
        minOrder: [200, 300, 500][priceRange - 1],
      });
      await db.menuItems.bulkAdd(MENUS[glyph].map(([category, item, price, icon, isPopular], i) => ({
        restaurantId, category, name: item, price, isPopular: !!isPopular,
        description: `${item}, made to order at ${name}.`,
        image: art(icon, index + i),
        variants: i === 0 ? [SIZE] : [],
        addons: i < 2 ? EXTRAS : [],
      })));
      await db.reviews.bulkAdd([
        { restaurantId, userId: dinerId, userName: 'Ayesha Demo', rating: 5, comment: 'Arrived hot and well packed. (Sample review)', createdAt: daysAgo(3) },
        { restaurantId, userId: guestId, userName: 'Bilal Sample', rating: 4, comment: 'Good portions, would order again. (Sample review)', createdAt: daysAgo(11) },
      ]);
    }
  }

  let p = 0;
  await db.products.bulkAdd(Object.entries(PRODUCTS).flatMap(([category, list]) => list.map(([name, price, glyph]) => {
    const section = SECTIONS[p % SECTIONS.length];
    const isOnSale = section === 'sale';
    p += 1;
    return { name, category, section, isOnSale, price, originalPrice: isOnSale ? Math.round(price * 1.2) : price, image: art(glyph, p) };
  })));

  await db.shops.bulkAdd(Object.keys(AREAS).flatMap((city, c) => SHOPS.map(([name, shopType, glyph], i) => ({
    name, shopType, city, image: art(glyph, i + c), deliveryTimeMins: 15 + ((i * 5 + c * 3) % 25),
    deliveryFee: [29, 39, 49, 59][(i + c) % 4], hasOffers: (i + c) % 3 === 0, isFavorite: false,
  }))));
}
