import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const usePandamartStore = create(
  persist(
    (set, get) => ({
      items: [], // { id, name, image, price, originalPrice, qty, category }
      userId: null,

      setUserId(id) {
        set({ userId: id });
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

      get subtotal() {
        return get().items.reduce((sum, i) => sum + i.price * i.qty, 0);
      },

      get deliveryFee() {
        return get().items.length > 0 ? 49 : 0;
      },

      get tax() {
        return Math.round(get().subtotal * 0.05); // 5% tax
      },

      get total() {
        const sub = get().subtotal;
        if (sub === 0) return 0;
        return sub + get().deliveryFee + get().tax;
      },
    }),
    {
      name: 'fp-pandamart-cart',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
