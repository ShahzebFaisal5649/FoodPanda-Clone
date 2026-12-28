import { db } from '../../shared/services/db';
import { hashPassword } from '../../shared/utils/password';
import { delay } from '../../shared/utils/delay';

export async function loginUser(email, password) {
  await delay();
  const user = await db.users.where('email').equals(email.toLowerCase().trim()).first();
  if (!user) throw new Error('No account found with this email.');
  if (user.password !== (await hashPassword(password, user.email))) throw new Error('Incorrect password.');
  return { id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin };
}

export async function signupUser(name, email, password) {
  await delay();
  const existing = await db.users.where('email').equals(email.toLowerCase().trim()).first();
  if (existing) throw new Error('An account with this email already exists.');
  const id = await db.users.add({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: await hashPassword(password, email),
    isAdmin: false,
    createdAt: new Date(),
  });
  return { id, name: name.trim(), email: email.toLowerCase().trim(), isAdmin: false };
}
