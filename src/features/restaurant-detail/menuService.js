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

export async function addReview(data) {
  await delay();
  const id = await db.reviews.add({ ...data, createdAt: new Date() });
  return id;
}

export async function deleteReview(id) {
  await delay();
  await db.reviews.delete(Number(id));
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
