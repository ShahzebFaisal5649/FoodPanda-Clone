import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { db } from '../../shared/services/db';
import { PANTRY_ORDER_ID } from '../../shared/brand';
import { useCartStore } from '../cart/store/useCartStore';
import { usePantryStore } from '../pantry/usePantryStore';
import { matchReorder } from './reorder';

/** Puts a past order's lines back in the basket, at today's menu prices. */
export function useReorder() {
  const navigate = useNavigate();

  return async function reorder(order) {
    if (order.restaurantId === PANTRY_ORDER_ID) {
      const { lines, missing } = matchReorder(order, await db.products.toArray());
      if (!lines.length) return toast.error('Those products are no longer sold');
      for (const { item, qty } of lines) for (let i = 0; i < qty; i++) usePantryStore.getState().addItem(item);
      toast.success(missing ? `Basket filled. ${missing} product(s) are no longer sold.` : 'Basket filled');
      return navigate('/pantry');
    }

    const restaurant = await db.restaurants.get(order.restaurantId);
    if (!restaurant?.isOpen) return toast.error(restaurant ? `${restaurant.name} is closed right now` : 'That kitchen is no longer listed');
    const { lines, missing } = matchReorder(order, await db.menuItems.where('restaurantId').equals(restaurant.id).toArray());
    if (!lines.length) return toast.error('Those dishes are no longer on the menu');
    for (const { item, qty, price, variantLabel } of lines) {
      const result = useCartStore.getState().addItem({
        menuItemId: item.id, restaurantId: restaurant.id, restaurantName: restaurant.name,
        name: item.name, image: item.image, price, variantLabel,
      }, qty);
      if (result === 'cancelled') return;
    }
    toast.success(missing ? `Added to cart. ${missing} dish(es) are no longer offered.` : 'Added to cart');
    return navigate('/checkout');
  };
}
