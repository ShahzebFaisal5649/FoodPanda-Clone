import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Cart line item structure:
// { menuItemId, restaurantId, name, image, price (final after variants), qty,
//   variantLabel (display string), addonsLabel }


export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],         // CartLineItem[]
      restaurantId: null,
      restaurantName: '',
      promoCode: null,    // { code, discountType, value, description }

      owner: null,        // user id the basket belongs to, null for a guest

      // Called after sign-in: what was just picked wins, otherwise the saved basket comes back.
      adopt(userId, saved = []) {
        const mine = get().owner === null || get().owner === userId ? get().items : [];
        const items = mine.length ? mine : saved;
        set({
          owner: userId,
          items,
          restaurantId: items[0]?.restaurantId ?? null,
          restaurantName: items[0]?.restaurantName ?? '',
          promoCode: mine.length ? get().promoCode : null,
        });
      },

      // Add item — enforces single-restaurant rule
      addItem(item, qty = 1) {
        const { items, restaurantId } = get();

        // If cart has items from a different restaurant, clear first
        if (restaurantId && restaurantId !== item.restaurantId) {
          const proceed = window.confirm(
            `Starting a new order will clear your current cart from ${get().restaurantName} — continue?`
          );
          if (!proceed) {
            return 'cancelled';
          }
          set({
            items: [{ ...item, qty }],
            restaurantId: item.restaurantId,
            restaurantName: item.restaurantName,
            promoCode: null,
          });
          return 'switched';
        }

        const existing = items.find(
          i => i.menuItemId === item.menuItemId && i.variantLabel === item.variantLabel
        );

        if (existing) {
          set({
            items: items.map(i =>
              i.menuItemId === item.menuItemId && i.variantLabel === item.variantLabel
                ? { ...i, qty: i.qty + qty }
                : i
            ),
          });
        } else {
          set({
            items: [...items, { ...item, qty }],
            restaurantId: item.restaurantId,
            restaurantName: item.restaurantName,
          });
        }
        return 'added';
      },

      removeItem(menuItemId, variantLabel) {
        const items = get().items.filter(
          i => !(i.menuItemId === menuItemId && i.variantLabel === variantLabel)
        );
        set({
          items,
          restaurantId: items.length === 0 ? null : get().restaurantId,
          restaurantName: items.length === 0 ? '' : get().restaurantName,
          promoCode: items.length === 0 ? null : get().promoCode,
        });
      },

      updateQty(menuItemId, variantLabel, qty) {
        if (qty < 1) {
          get().removeItem(menuItemId, variantLabel);
          return;
        }
        set({
          items: get().items.map(i =>
            i.menuItemId === menuItemId && i.variantLabel === variantLabel
              ? { ...i, qty }
              : i
          ),
        });
      },

      clearCart() {
        set({ items: [], restaurantId: null, restaurantName: '', promoCode: null });
      },

      setPromoCode(promo) {
        set({ promoCode: promo });
      },

      removePromoCode() {
        set({ promoCode: null });
      },

      reset() {
        set({ items: [], restaurantId: null, restaurantName: '', promoCode: null, owner: null });
      },
    }),
    {
      name: 'zr-basket',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
