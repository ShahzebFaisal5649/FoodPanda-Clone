import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { db } from '../../../shared/services/db';

// Cart line item structure:
// { menuItemId, restaurantId, name, image, price (final after variants), qty,
//   variantLabel (display string), addonsLabel }

function getCartKey(userId) {
  return userId ? `user-${userId}` : 'guest';
}

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],         // CartLineItem[]
      restaurantId: null,
      restaurantName: '',
      cartKey: 'guest',
      promoCode: null,    // { code, discountType, value, description }

      async saveToDB() {
        const { cartKey, items, restaurantId, restaurantName } = get();
        if (cartKey === 'guest') return;
        try {
          const existing = await db.carts.where('cartKey').equals(cartKey).first();
          if (existing) {
            await db.carts.update(existing.id, { items, restaurantId, restaurantName });
          } else {
            await db.carts.add({ cartKey, items, restaurantId, restaurantName });
          }
        } catch (err) {
          console.error('Failed to save cart to IndexedDB:', err);
        }
      },

      setCartKey(userId) {
        set({ cartKey: getCartKey(userId) });
      },

      async setCartKeyAndMerge(userId) {
        const guestItems = [...get().items];
        const guestRestaurantId = get().restaurantId;
        const guestRestaurantName = get().restaurantName;
        const newKey = getCartKey(userId);

        try {
          const userCartRecord = await db.carts.where('cartKey').equals(newKey).first();
          if (userCartRecord) {
            const userItems = userCartRecord.items || [];
            const userRestaurantId = userCartRecord.restaurantId;

            if (guestItems.length === 0) {
              set({
                cartKey: newKey,
                items: userItems,
                restaurantId: userRestaurantId,
                restaurantName: userCartRecord.restaurantName || '',
              });
            } else if (!userRestaurantId || userRestaurantId === guestRestaurantId) {
              // Same restaurant, merge items (sum matching items, append new ones)
              const merged = [...userItems];
              guestItems.forEach(gItem => {
                const match = merged.find(
                  uItem => uItem.menuItemId === gItem.menuItemId && uItem.variantLabel === gItem.variantLabel
                );
                if (match) {
                  match.qty += gItem.qty;
                } else {
                  merged.push(gItem);
                }
              });
              set({
                cartKey: newKey,
                items: merged,
                restaurantId: guestRestaurantId,
                restaurantName: guestRestaurantName,
              });
              await db.carts.update(userCartRecord.id, {
                items: merged,
                restaurantId: guestRestaurantId,
                restaurantName: guestRestaurantName,
              });
            } else {
              // Different restaurants: prompt before prioritizing guest cart (active intent)
              const proceed = window.confirm(
                `Starting a new order will clear your current cart from ${userCartRecord.restaurantName || 'the other restaurant'} — continue?`
              );
              if (proceed) {
                set({
                  cartKey: newKey,
                  items: guestItems,
                  restaurantId: guestRestaurantId,
                  restaurantName: guestRestaurantName,
                });
                await db.carts.update(userCartRecord.id, {
                  items: guestItems,
                  restaurantId: guestRestaurantId,
                  restaurantName: guestRestaurantName,
                });
              } else {
                // Keep saved user cart, discard guest items
                set({
                  cartKey: newKey,
                  items: userItems,
                  restaurantId: userRestaurantId,
                  restaurantName: userCartRecord.restaurantName || '',
                });
              }
            }
          } else {
            // No saved cart for user, save current guest cart as user's cart
            set({ cartKey: newKey });
            if (guestItems.length > 0) {
              await db.carts.add({
                cartKey: newKey,
                items: guestItems,
                restaurantId: guestRestaurantId,
                restaurantName: guestRestaurantName,
              });
            }
          }
        } catch (err) {
          console.error('Error merging user cart:', err);
          set({ cartKey: newKey });
        }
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
          get().saveToDB();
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
        get().saveToDB();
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
        get().saveToDB();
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
        get().saveToDB();
      },

      clearCart() {
        set({ items: [], restaurantId: null, restaurantName: '', promoCode: null });
        get().saveToDB();
      },

      setPromoCode(promo) {
        set({ promoCode: promo });
        get().saveToDB();
      },

      removePromoCode() {
        set({ promoCode: null });
        get().saveToDB();
      },

      // Called on logout: the saved copy stays in IndexedDB, the screen is emptied.
      resetForGuest() {
        set({ items: [], restaurantId: null, restaurantName: '', promoCode: null, cartKey: 'guest' });
      },
    }),
    {
      name: 'zr-cart',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
