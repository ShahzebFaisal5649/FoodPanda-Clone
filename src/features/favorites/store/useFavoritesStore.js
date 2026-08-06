import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useFavoritesStore = create(
  persist(
    (set, get) => ({
      // Map of userId → Set of restaurantIds (stored as array for JSON compat)
      // Shape: { [userId]: number[] }
      favorites: {},

      isFavorite(userId, targetId, type = 'restaurant') {
        if (!userId) return false;
        const list = get().favorites[userId] || [];
        return list.some(item => {
          if (typeof item === 'number') {
            return type === 'restaurant' && item === targetId;
          }
          return item.id === targetId && item.type === type;
        });
      },

      toggle(userId, targetId, type = 'restaurant') {
        if (!userId) return;
        const current = get().favorites[userId] || [];
        const exists = current.some(item => {
          if (typeof item === 'number') {
            return type === 'restaurant' && item === targetId;
          }
          return item.id === targetId && item.type === type;
        });

        let updated;
        if (exists) {
          updated = current.filter(item => {
            if (typeof item === 'number') {
              return !(type === 'restaurant' && item === targetId);
            }
            return !(item.id === targetId && item.type === type);
          });
        } else {
          updated = [...current, { id: targetId, type }];
        }

        set({
          favorites: {
            ...get().favorites,
            [userId]: updated,
          },
        });
        return !exists;
      },

      getFavoriteIds(userId, type = 'restaurant') {
        if (!userId) return [];
        const list = get().favorites[userId] || [];
        return list
          .filter(item => {
            if (typeof item === 'number') {
              return type === 'restaurant';
            }
            return item.type === type;
          })
          .map(item => (typeof item === 'number' ? item : item.id));
      },

      clearForUser(userId) {
        const { [userId]: _, ...rest } = get().favorites;
        set({ favorites: rest });
      },
    }),
    {
      name: 'fp-favorites',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
