import { useNavigate } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCartStore } from '../cart/store/useCartStore';
import { cartTotals } from '../../shared/utils/pricing';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { Button } from '../../shared/components/Button';

/** Desktop side panel: the current order and progress to the minimum. */
export function OrderPanel({ restaurant }) {
  const { items, restaurantId, promoCode } = useCartStore();
  const navigate = useNavigate();
  const mine = restaurantId === restaurant.id ? items : [];
  const { subtotal, discount, deliveryFee, total } = cartTotals(mine, promoCode, restaurant.deliveryFee);
  const shortBy = Math.max(0, restaurant.minOrder - subtotal);

  return (
    <aside className="hidden xl:block w-80 shrink-0">
      <div className="sticky top-36 rounded-3xl p-5 border" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-card)' }}>
        <h2 className="flex items-center gap-2 font-extrabold mb-4"><ShoppingBag className="w-5 h-5" style={{ color: 'var(--color-brand)' }} /> Your order</h2>
        {mine.length === 0 ? (
          <p className="text-sm py-6 text-center" style={{ color: 'var(--color-text-secondary)' }}>
            Nothing here yet. Tap + on a dish to start your order.
          </p>
        ) : (
          <ul className="space-y-3 mb-4">
            {mine.map((i) => (
              <li key={`${i.menuItemId}-${i.variantLabel}`} className="rise flex items-center gap-3 text-sm">
                <img src={i.image} alt="" className="w-11 h-11 rounded-lg object-cover" />
                <span className="flex-1 min-w-0"><span className="block font-bold truncate">{i.qty}× {i.name}</span></span>
                <span className="font-semibold">{formatCurrency(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-tertiary)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / restaurant.minOrder) * 100)}%`, backgroundColor: shortBy ? 'var(--color-warning)' : 'var(--color-brand)' }} />
        </div>
        <p className="text-xs mt-2 mb-4" style={{ color: 'var(--color-text-secondary)' }}>
          {shortBy ? `Add ${formatCurrency(shortBy)} to reach the minimum order` : 'Minimum order reached'}
        </p>
        {mine.length > 0 && (
          <>
            <div className="text-sm space-y-1 mb-4" style={{ color: 'var(--color-text-secondary)' }}>
              <p className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></p>
              {discount > 0 && <p className="flex justify-between"><span>Discount</span><span>-{formatCurrency(discount)}</span></p>}
              <p className="flex justify-between"><span>Delivery</span><span>{formatCurrency(deliveryFee)}</span></p>
              <p className="flex justify-between text-base font-extrabold" style={{ color: 'var(--color-text-primary)' }}><span>Total</span><span>{formatCurrency(total)}</span></p>
            </div>
            <Button className="w-full" size="lg" disabled={shortBy > 0} onClick={() => navigate('/checkout')}>Checkout</Button>
          </>
        )}
      </div>
    </aside>
  );
}
