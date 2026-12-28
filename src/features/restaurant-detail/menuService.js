import { db } from '../../shared/services/db';
import { delay } from '../../shared/utils/delay';

export async function fetchMenuItems(restaurantId) {
  await delay(100, 300);
  return db.menuItems.where('restaurantId').equals(Number(restaurantId)).toArray();
}

export async function fetchReviews(restaurantId) {
  await delay(100, 300);
  return db.reviews.where('restaurantId').equals(Number(restaurantId)).toArray();
}

// Keeps the restaurant's headline rating in step with its reviews.
async function adjustRating(restaurantId, rating, step) {
  const r = await db.restaurants.get(Number(restaurantId));
  if (!r) return;
  const reviewCount = Math.max(0, r.reviewCount + step);
  const next = reviewCount ? (r.rating * r.reviewCount + rating * step) / reviewCount : 0;
  await db.restaurants.update(r.id, { reviewCount, rating: Math.min(5, Math.max(0, next)) });
}

export async function addReview(data) {
  await delay();
  const id = await db.reviews.add({ ...data, createdAt: new Date() });
  await adjustRating(data.restaurantId, data.rating, 1);
  return id;
}

export async function deleteReview(id) {
  await delay();
  const review = await db.reviews.get(Number(id));
  if (!review) return;
  await db.reviews.delete(review.id);
  await adjustRating(review.restaurantId, review.rating, -1);
}

export async function addMenuItem(data) {
  await delay();
  return db.menuItems.add(data);
}

export async function updateMenuItem(id, data) {
  await delay();
  return db.menuItems.update(Number(id), data);
}

export async function deleteMenuItem(id) {
  await delay();
  await db.menuItems.delete(Number(id));
}
