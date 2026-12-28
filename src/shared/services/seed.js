// All businesses, people and products below are fictional demo data.
import { img } from '../utils/img';
import { hashPassword } from '../utils/password';

// name, cuisines, cover photo, price level, description, menu key
const KITCHENS = [
  ['Ember & Oak Grill', ['Pakistani', 'BBQ'], 'ribs', 2, 'Charcoal-fired chicken, ribs and kebabs, with naan straight from the tandoor.', 'grill'],
  ['Saffron Courtyard', ['Pakistani', 'Desi'], 'curry-bowls', 3, 'Slow-cooked karahi, dum biryani and courtyard classics for the whole table.', 'desi'],
  ['Smash District', ['Burgers', 'Fast Food'], 'burger', 2, 'Crisp-edged smashed patties, buttermilk chicken and properly loaded fries.', 'burger'],
  ['Paper Lantern', ['Chinese', 'Asian'], 'dumplings', 2, 'Hand-folded dumplings, wok-tossed rice and crisp katsu.', 'asian'],
  ['Little Basil Oven', ['Pizza', 'Italian'], 'pizza-wood', 3, 'Slow-proved dough, a wood-fired oven and fresh pasta.', 'pizza'],
  ['Tide & Rice', ['Japanese', 'Asian'], 'sushi-roll', 3, 'Sushi rolls pressed to order and seared salmon.', 'sushi'],
  ['Mango Cart', ['Beverages', 'Desserts'], 'mocktails', 1, 'Fresh coolers, lassi and chilled desserts.', 'sweet'],
  ['Crumb & Kettle', ['Café', 'Desserts'], 'coffee-pastry', 2, 'Flaky pastry, layered cakes and slow-brewed coffee.', 'cafe'],
  ['North Ridge Table', ['Continental', 'Healthy'], 'fine-dining', 3, 'Seasonal plates, grills and bright bowls.', 'continental'],
];
const AREAS = { Islamabad: 'Blue Area', Lahore: 'Gulberg', Karachi: 'Clifton', Rawalpindi: 'Saddar' };

// category | name | price | photo | description (a trailing * marks popular items)
const MENUS = {
  grill: ['Charcoal|Half Charcoal Chicken*|850|ribs|Overnight marinade, smoked over live coals.', 'Charcoal|Smoked Beef Ribs*|1650|ribs|Glazed ribs with pickled tomato and jus.', 'Charcoal|Seekh Kofta Plate|690|kofta|Hand-minced beef with herbs and mint chutney.', 'Skillets|Paneer Tikka Skillet|620|skillet|Charred paneer, peppers and basil.', 'Sides|Buttered Naan Basket|180|curry-naan|Three tandoor naans brushed with butter.', 'Drinks|Mint Margarita|260|mocktails|Crushed mint, lemon and soda.'],
  desi: ['Karahi|Chicken Karahi*|1150|curry-bowls|Tomato, ginger and green chilli, finished in the wok.', 'Karahi|Butter Chicken*|980|curry-naan|Silky tomato gravy with a smoky finish.', 'Biryani|Chicken Dum Biryani*|490|biryani|Aged basmati layered and sealed.', 'Biryani|Family Biryani Platter|1590|biryani-platter|Serves four, with raita and salad.', 'Mains|Coconut Chicken Curry|760|curry-rice|Mild and fragrant, over steamed rice.', 'Sweets|Saffron Panna Cotta|320|panna-cotta|Set cream with fresh berries.'],
  burger: ['Burgers|District Smash Burger*|650|burger|Two smashed patties, cheddar, pickles, house sauce.', 'Burgers|Crispy Chicken Stack*|590|chicken-burger|Buttermilk thigh, slaw and chilli mayo.', 'Sides|Parmesan Fries*|340|fries|Hand-cut, tossed with parmesan and herbs.', 'Sides|Chicken Katsu Bites|420|katsu|Panko crumb with tonkatsu sauce.', 'Drinks|Cold Brew|290|coffee|Steeped for eighteen hours.', 'Sweets|Triple Chunk Cookie|220|cookies|Warm, gooey centre.'],
  asian: ['Dumplings|Steamed Chicken Dumplings*|540|dumplings|Eight pieces with black vinegar dip.', 'Plates|Chicken Katsu*|780|katsu|Crisp cutlet, cabbage and sticky rice.', 'Plates|Golden Curry Rice|720|curry-rice|Japanese-style curry, rich and mellow.', 'Wok|Basil Tofu Claypot|690|skillet|Silken tofu, peppers and Thai basil.', 'Drinks|Jasmine Tea|180|tea|Whole-leaf, served hot.', 'Sweets|Coconut Pudding|300|panna-cotta|Chilled, with strawberry.'],
  pizza: ['Pizza|Margherita*|990|margherita|Tomato, fior di latte and basil.', 'Pizza|Smoked Chicken Pizza*|1290|pizza-wood|Caramelised onion and smoked chicken.', 'Pizza|Four Cheese|1390|pizza-cheese|Mozzarella, cheddar, parmesan, cream cheese.', 'Pasta|Penne Arrabbiata|790|penne|Slow tomato sauce with a chilli kick.', 'Sweets|Tiramisu|520|tiramisu|Espresso-soaked sponge and mascarpone.', 'Drinks|Fresh Orange Juice|320|orange-juice|Pressed to order.'],
  sushi: ['Rolls|Red Dragon Roll*|1250|sushi-roll|Prawn tempura topped with tuna.', 'Rolls|Salmon Maki*|890|maki|Six pieces, wasabi and ginger.', 'Plates|Citrus Seared Salmon*|1650|salmon|Pan-seared, lemon butter and dill.', 'Plates|Katsu Don|860|katsu|Cutlet and egg over rice.', 'Drinks|Green Tea|220|tea|Light and grassy.', 'Sweets|Matcha Cream Pot|380|panna-cotta|Cool and delicate.'],
  sweet: ['Coolers|Mango Cooler*|320|orange-juice|Ripe mango, ice and lime.', 'Coolers|Berry Sunset*|350|mocktails|Strawberry, citrus and soda.', 'Coolers|Sweet Lassi|250|milk|Thick, chilled and cardamom scented.', 'Desserts|Strawberry Panna Cotta*|340|panna-cotta|Vanilla cream and fresh berries.', 'Desserts|Chocolate Drip Cake|480|cake|Dense sponge, dark ganache.', 'Desserts|Cookie Stack|300|cookies|Three chocolate chunk cookies.'],
  cafe: ['Coffee|Flat White*|390|coffee-pastry|Double ristretto, velvet milk.', 'Coffee|Black Americano|290|coffee|Single origin, medium roast.', 'Bakery|Butter Croissant*|280|croissant|Laminated over two days.', 'Bakery|Sourdough Loaf|520|bread|Crackling crust, open crumb.', 'Cakes|Chocolate Drip Cake*|520|cake|A slice of our signature layer cake.', 'Cakes|Classic Tiramisu|540|tiramisu|Coffee and cocoa.'],
  continental: ['Plates|Lemon Butter Salmon*|1850|salmon|With charred greens.', 'Plates|Herb Meatballs*|920|kofta|Beef meatballs on leaf salad.', 'Plates|Braised Ribs|2100|ribs|Six-hour braise, rich pan jus.', 'Bowls|Garden Paneer Bowl|760|skillet|Paneer, peppers, basil and grains.', 'Bowls|Penne Primavera|840|penne|Seasonal vegetables and parmesan.', 'Sweets|Panna Cotta|450|panna-cotta|Vanilla bean.'],
};
const VEGETARIAN = new Set(['Paneer Tikka Skillet', 'Buttered Naan Basket', 'Mint Margarita', 'Saffron Panna Cotta', 'Parmesan Fries', 'Cold Brew',
  'Triple Chunk Cookie', 'Basil Tofu Claypot', 'Jasmine Tea', 'Coconut Pudding', 'Margherita', 'Four Cheese', 'Penne Arrabbiata', 'Tiramisu', 'Fresh Orange Juice',
  'Green Tea', 'Matcha Cream Pot', 'Mango Cooler', 'Berry Sunset', 'Sweet Lassi', 'Strawberry Panna Cotta', 'Chocolate Drip Cake', 'Cookie Stack', 'Flat White',
  'Black Americano', 'Butter Croissant', 'Sourdough Loaf', 'Classic Tiramisu', 'Garden Paneer Bowl', 'Penne Primavera', 'Panna Cotta']);
const SIZE = { name: 'Portion', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: 250 }] };
const EXTRAS = [{ name: 'Extra Sauce', price: 60 }, { name: 'Side Salad', price: 120 }];
const SIZED = ['Charcoal', 'Karahi', 'Burgers', 'Pizza', 'Plates'];

// category | name | price | photo
const PRODUCTS = [
  'Beverages|Fresh Orange Juice 1L|420|orange-juice', 'Beverages|Loose Black Tea 450g|640|tea', 'Beverages|Ground Coffee 250g|980|coffee', 'Beverages|Citrus Mocktail Mix|520|mocktails',
  'Dairy Products|Farm Fresh Milk 1L|260|milk', 'Dairy Products|Salted Butter 200g|540|butter', 'Dairy Products|Vanilla Dessert Pots x4|460|panna-cotta',
  'Bakery & Sweets|Sourdough Loaf|520|bread', 'Bakery & Sweets|Butter Croissants x4|640|croissant', 'Bakery & Sweets|Chocolate Chunk Cookies|380|cookies', 'Bakery & Sweets|Chocolate Celebration Cake|1850|cake',
  'Fresh Produce|Seasonal Veg Box|890|produce', 'Fresh Produce|Greens Market Bag|450|veg-bag',
  'Health & Beauty|Daily Multivitamins|720|vitamins', 'Health & Beauty|First Aid Essentials|960|medicine-shelf', 'Health & Beauty|Everyday Makeup Set|1650|cosmetics',
];
const SECTIONS = ['sale', 'freshly-picked', 'featured', 'everyday'];

const SHOPS = [
  ['Cedar Care Pharmacy', 'Pharmacy', 'medicine-shelf'], ['Corner Lantern Mart', 'Convenience', 'aisle'], ['Bloom Beauty Bar', 'Beauty', 'cosmetics'],
  ['Crumb & Candle Bakery', 'Bakery & Dessert', 'bread'], ['Morning Stall Bazaar', 'Fresh Bazaar', 'supermarket'], ['Orchard Lane Produce', 'Fruits & Vegetables', 'produce'],
  ['Frost Pantry', 'Frozen Food', 'aisle'], ['Wellspring Studio', 'Health & Beauty', 'spa'],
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
    for (const [index, [name, cuisines, cover, priceRange, description, menu]] of KITCHENS.entries()) {
      n += 1;
      const restaurantId = await db.restaurants.add({
        name, cuisines, city, priceRange, description,
        image: img(cover),
        rating: 3.9 + (n % 10) / 10,
        reviewCount: 40 + ((n * 37) % 400),
        deliveryTimeMins: 20 + ((n * 7) % 30),
        deliveryFee: [29, 49, 59, 99][n % 4],
        isOpen: n % 14 !== 0,
        distanceMocked: 0.6 + ((n * 3) % 40) / 10,
        hasOffers: n % 3 === 0 || index === 2,
        address: `${area}, ${city}`,
        minOrder: [200, 300, 500][priceRange - 1],
      });
      await db.menuItems.bulkAdd(MENUS[menu].map((row) => {
        const [category, title, price, photo, about] = row.split('|');
        const sized = SIZED.includes(category);
        return {
          restaurantId, category, name: title.replace('*', ''), price: Number(price), isPopular: title.endsWith('*'),
          description: about, image: img(photo), isVeg: VEGETARIAN.has(title.replace('*', '')), variants: sized ? [SIZE] : [], addons: sized ? EXTRAS : [],
        };
      }));
      await db.reviews.bulkAdd([
        { restaurantId, userId: dinerId, userName: 'Ayesha Demo', rating: 5, comment: 'Arrived hot, well packed and full of flavour.', createdAt: daysAgo(3) },
        { restaurantId, userId: guestId, userName: 'Bilal Sample', rating: 4, comment: 'Good portions, would order again.', createdAt: daysAgo(11) },
      ]);
    }
  }

  await db.products.bulkAdd(PRODUCTS.map((row, i) => {
    const [category, name, price, photo] = row.split('|');
    const section = SECTIONS[i % SECTIONS.length];
    const isOnSale = section === 'sale';
    return { name, category, section, isOnSale, price: Number(price), originalPrice: isOnSale ? Math.round(Number(price) * 1.2) : Number(price), image: img(photo) };
  }));

  await db.shops.bulkAdd(Object.keys(AREAS).flatMap((city, c) => SHOPS.map(([name, shopType, photo], i) => ({
    name, shopType, city, image: img(photo), deliveryTimeMins: 15 + ((i * 5 + c * 3) % 25),
    deliveryFee: [29, 39, 49, 59][(i + c) % 4], hasOffers: (i + c) % 3 === 0, isFavorite: false,
  }))));
}
