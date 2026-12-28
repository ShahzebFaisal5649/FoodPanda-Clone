import { db } from '../../shared/services/db';
import { delay } from '../../shared/utils/delay';

export async function fetchRestaurants({ city, search, cuisine, cuisines, sortBy, openOnly, minRating, priceRanges, hasOffers } = {}) {
  await delay();
  let query = db.restaurants.toCollection();

  const all = await query.toArray();

  let filtered = all;

  if (city) {
    filtered = filtered.filter(r => r.city.toLowerCase() === city.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase();
    // Dish names count too, so "biryani" finds every kitchen that cooks it.
    const dishes = new Map();
    for (const item of await db.menuItems.toArray()) {
      if (item.name.toLowerCase().includes(q) && !dishes.has(item.restaurantId)) dishes.set(item.restaurantId, item.name);
    }
    filtered = filtered
      .filter(r => r.name.toLowerCase().includes(q) || r.cuisines.some(c => c.toLowerCase().includes(q)) || dishes.has(r.id))
      .map(r => ({ ...r, matchedDish: dishes.get(r.id) }));
  }

  if (cuisine) {
    filtered = filtered.filter(r =>
      r.cuisines.some(c => c.toLowerCase() === cuisine.toLowerCase())
    );
  }

  if (cuisines && cuisines.length > 0) {
    const wanted = cuisines.map(c => c.toLowerCase());
    filtered = filtered.filter(r =>
      r.cuisines.some(c => wanted.includes(c.toLowerCase()))
    );
  }

  if (openOnly) {
    filtered = filtered.filter(r => r.isOpen);
  }

  if (minRating) {
    filtered = filtered.filter(r => r.rating >= parseFloat(minRating));
  }

  if (priceRanges && priceRanges.length > 0) {
    filtered = filtered.filter(r => priceRanges.includes(Number(r.priceRange)));
  }

  if (hasOffers) {
    filtered = filtered.filter(r => r.hasOffers);
  }

  // Sort
  if (sortBy === 'rating') {
    filtered = filtered.sort((a, b) => b.rating - a.rating);
  } else if (sortBy === 'delivery_time') {
    filtered = filtered.sort((a, b) => a.deliveryTimeMins - b.deliveryTimeMins);
  } else if (sortBy === 'delivery_fee') {
    filtered = filtered.sort((a, b) => a.deliveryFee - b.deliveryFee);
  } else if (sortBy === 'min_order') {
    filtered = filtered.sort((a, b) => a.minOrder - b.minOrder);
  } else if (sortBy === 'distance') {
    filtered = filtered.sort((a, b) => (a.distanceMocked || 0) - (b.distanceMocked || 0));
  } else {
    // Default: open first, then by rating
    filtered = filtered.sort((a, b) => {
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
      return b.rating - a.rating;
    });
  }

  return filtered;
}

export async function fetchRestaurantById(id) {
  await delay(100, 300);
  return db.restaurants.get(Number(id));
}

export async function createRestaurant(data) {
  await delay();
  return db.restaurants.add(data);
}

export async function updateRestaurant(id, data) {
  await delay();
  return db.restaurants.update(Number(id), data);
}

export async function deleteRestaurant(id) {
  await delay();
  // Check for existing orders first
  const orderCount = await db.orders.where('restaurantId').equals(Number(id)).count();
  if (orderCount > 0) {
    throw new Error('Cannot delete restaurant with existing orders.');
  }
  // Cascade delete menu items and reviews
  await db.menuItems.where('restaurantId').equals(Number(id)).delete();
  await db.reviews.where('restaurantId').equals(Number(id)).delete();
  await db.favorites.where('restaurantId').equals(Number(id)).delete();
  await db.restaurants.delete(Number(id));
}

export async function fetchAllCuisines() {
  const restaurants = await db.restaurants.toArray();
  const set = new Set();
  restaurants.forEach(r => r.cuisines.forEach(c => set.add(c)));
  return Array.from(set).sort();
}
