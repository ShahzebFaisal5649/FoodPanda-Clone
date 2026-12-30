// Everything that must happen when someone signs in or out.
import { api } from '../../shared/services/api';
import { useAuthStore } from './store/useAuthStore';
import { useCartStore } from '../cart/store/useCartStore';
import { usePantryStore } from '../pantry/usePantryStore';
import { useFavoritesStore } from '../favorites/store/useFavoritesStore';

export async function syncAccount(user) {
  if (!user) return;
  const [saved, favourites] = await Promise.all([api('/cart'), api('/favorites')]);
  useFavoritesStore.getState().set(favourites.favorites);
  useCartStore.getState().adopt(user.id, saved.items);
  usePantryStore.getState().adopt(saved.pantry);
  saveBaskets();
}

export function saveBaskets() {
  if (!useAuthStore.getState().user) return;
  const { items } = useCartStore.getState();
  api('/cart', { method: 'PUT', body: { items, pantry: usePantryStore.getState().items } }).catch(() => {});
}

export async function signIn(path, body) {
  const { user } = await api(path, { method: 'POST', body });
  return arrive(user);
}

// Used on its own when a new recovery code has to be shown before the app moves on.
export async function arrive(user) {
  useAuthStore.getState().setUser(user);
  await syncAccount(user).catch(() => {});
  return user;
}

export async function signOut() {
  await useAuthStore.getState().logout();
  useCartStore.getState().reset();
  usePantryStore.getState().reset();
  useFavoritesStore.getState().set([]);
}

let timer;
const later = () => { clearTimeout(timer); timer = setTimeout(saveBaskets, 400); };
useCartStore.subscribe((s, p) => { if (s.items !== p.items) later(); });
usePantryStore.subscribe((s, p) => { if (s.items !== p.items) later(); });
