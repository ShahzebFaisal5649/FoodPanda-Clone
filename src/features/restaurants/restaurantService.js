import { api } from '../../shared/services/api';

// The catalogue is small, so it is fetched once and filtered here.
let cache = { at: 0, promise: null };
export function allRestaurants(fresh = false) {
  if (fresh || Date.now() - cache.at > 30000 || !cache.promise) {
    cache = { at: Date.now(), promise: api('/restaurants').then((d) => d.restaurants) };
    cache.promise.catch(() => { cache.at = 0; });
  }
  return cache.promise;
}
export const forgetCatalogue = () => { cache.at = 0; };

const SORTS = {
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  delivery_time: (a, b) => a.deliveryTimeMins - b.deliveryTimeMins,
  delivery_fee: (a, b) => a.deliveryFee - b.deliveryFee,
  min_order: (a, b) => a.minOrder - b.minOrder,
};

export async function fetchRestaurants({ city, search, cuisines, sortBy, minRating, priceRanges, hasOffers } = {}) {
  let list = await allRestaurants();
  if (city) list = list.filter((r) => r.city.toLowerCase() === city.toLowerCase());
  if (search) {
    const q = search.toLowerCase();
    // Dish names count too, so "biryani" finds every kitchen that cooks it.
    list = list
      .map((r) => ({ ...r, matchedDish: r.dishes.find((d) => d.toLowerCase().includes(q)) }))
      .filter((r) => r.matchedDish || r.name.toLowerCase().includes(q) || r.cuisines.some((c) => c.toLowerCase().includes(q)));
  }
  if (cuisines?.length) {
    const wanted = cuisines.map((c) => c.toLowerCase());
    list = list.filter((r) => r.cuisines.some((c) => wanted.includes(c.toLowerCase())));
  }
  if (minRating) list = list.filter((r) => r.rating >= Number(minRating));
  if (priceRanges?.length) list = list.filter((r) => priceRanges.includes(r.priceRange));
  if (hasOffers) list = list.filter((r) => r.hasOffers);
  const sort = SORTS[sortBy] || ((a, b) => b.isOpen - a.isOpen || b.rating - a.rating);
  return [...list].sort(sort);
}

export const fetchAllCuisines = async () => [...new Set((await allRestaurants()).flatMap((r) => r.cuisines))].sort();

export const fetchRestaurantDetail = (id) => api(`/restaurants/${Number(id) || 0}`);
export const fetchRestaurantById = (id) => fetchRestaurantDetail(id).then((d) => d.restaurant, (e) => { if (e.status === 404) return null; throw e; });
