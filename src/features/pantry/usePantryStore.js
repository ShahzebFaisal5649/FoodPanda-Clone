import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const usePantryStore = create(
  persist(
    (set, get) => ({
      items: [], // { id, name, image, price, originalPrice, qty, category }

      adopt(saved = []) {
        if (!get().items.length) set({ items: saved });
      },

      reset() {
        set({ items: [] });
      },

      getProductQty(productId) {
        const item = get().items.find(i => i.id === productId);
        return item ? item.qty : 0;
      },

      addItem(product) {
        const { items } = get();
        const existing = items.find(i => i.id === product.id);

        if (existing) {
          set({
            items: items.map(i =>
              i.id === product.id ? { ...i, qty: i.qty + 1 } : i
            ),
          });
        } else {
          set({
            items: [...items, { ...product, qty: 1 }],
          });
        }
      },

      removeItem(productId) {
        const { items } = get();
        const existing = items.find(i => i.id === productId);

        if (existing) {
          if (existing.qty <= 1) {
            set({
              items: items.filter(i => i.id !== productId),
            });
          } else {
            set({
              items: items.map(i =>
                i.id === productId ? { ...i, qty: i.qty - 1 } : i
              ),
            });
          }
        }
      },

      updateQty(productId, qty) {
        const { items } = get();
        if (qty <= 0) {
          set({
            items: items.filter(i => i.id !== productId),
          });
          return;
        }

        set({
          items: items.map(i =>
            i.id === productId ? { ...i, qty } : i
          ),
        });
      },

      clearCart() {
        set({ items: [] });
      },

    }),
    {
      name: 'zr-groceries',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
