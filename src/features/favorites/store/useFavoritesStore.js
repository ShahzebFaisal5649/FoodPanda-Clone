import { create } from 'zustand';
import toast from 'react-hot-toast';
import { api } from '../../../shared/services/api';

// Favourites of the signed-in account, as [{ type, id }].
export const useFavoritesStore = create((setState, get) => ({
  list: [],
  set: (list) => setState({ list }),
  isFavorite: (userId, id, type = 'restaurant') => !!userId && get().list.some((f) => f.id === id && f.type === type),
  getFavoriteIds: (userId, type = 'restaurant') => (userId ? get().list.filter((f) => f.type === type).map((f) => f.id) : []),
  // Updates the screen at once and puts it back if the server refuses.
  toggle(userId, id, type = 'restaurant') {
    if (!userId) return false;
    const before = get().list;
    const had = before.some((f) => f.id === id && f.type === type);
    setState({ list: had ? before.filter((f) => !(f.id === id && f.type === type)) : [...before, { id, type }] });
    api('/favorites', { method: 'POST', body: { id, type } }).catch((e) => { setState({ list: before }); toast.error(e.message); });
    return !had;
  },
}));
