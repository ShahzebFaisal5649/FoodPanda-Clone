import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchRestaurantDetail } from '../restaurants/restaurantService';
import { fetchProducts } from '../shops/catalogueService';
import { useCartStore } from '../cart/store/useCartStore';
import { usePantryStore } from '../pantry/usePantryStore';
import { matchReorder } from './reorder';

/** Puts a past order's lines back in the basket, at today's menu prices. */
export function useReorder() {
  const navigate = useNavigate();

  return async function reorder(order) {
    try {
      if (order.kind === 'pantry') {
        const { lines, missing } = matchReorder(order, await fetchProducts());
        if (!lines.length) return toast.error('Those products are no longer sold');
        for (const { item, qty } of lines) for (let i = 0; i < qty; i++) usePantryStore.getState().addItem(item);
        toast.success(missing ? `Basket filled. ${missing} product(s) are no longer sold.` : 'Basket filled');
        return navigate('/pantry');
      }

      const { restaurant, items } = await fetchRestaurantDetail(order.restaurantId);
      if (!restaurant.isOpen) return toast.error(`${restaurant.name} is closed right now`);
      const { lines, missing } = matchReorder(order, items);
      if (!lines.length) return toast.error('Those dishes are no longer on the menu');
      for (const { item, qty, price, variantLabel } of lines) {
        const result = useCartStore.getState().addItem({
          menuItemId: item.id, restaurantId: restaurant.id, restaurantName: restaurant.name,
          name: item.name, image: item.image, price, variantLabel,
        }, qty);
        if (result === 'cancelled') return undefined;
      }
      toast.success(missing ? `Added to cart. ${missing} dish(es) have changed.` : 'Added to cart');
      return navigate('/checkout');
    } catch (e) {
      return toast.error(e.status === 404 ? 'That kitchen is no longer listed' : e.message);
    }
  };
}
