import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingCart, ChevronRight, Tag } from 'lucide-react';
import { useCartStore } from './store/useCartStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { cartTotals } from '../../shared/utils/pricing';
import { useRestaurant } from './useRestaurant';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { Button } from '../../shared/components/Button';
import { validatePromoCode } from '../order-tracking/orderService';
import toast from 'react-hot-toast';

export function CartDrawer({ isOpen, onClose }) {
  const drawerRef = useRef(null);
  const items = useCartStore(s => s.items);
  const restaurantName = useCartStore(s => s.restaurantName);
  const promoCode = useCartStore(s => s.promoCode);
  const { updateQty, removeItem, clearCart, setPromoCode, removePromoCode } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);

  const restaurant = useRestaurant(useCartStore(s => s.restaurantId));
  const { subtotal, discount, deliveryFee, total } = cartTotals(items, promoCode, restaurant?.deliveryFee ?? 0);
  const shortBy = restaurant ? Math.max(0, restaurant.minOrder - subtotal) : 0;

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  async function handleApplyPromo(e) {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    try {
      const promo = await validatePromoCode(promoInput, subtotal);
      setPromoCode(promo);
      setPromoInput('');
      toast.success(`🎉 ${promo.code} applied! ${promo.description}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPromoLoading(false);
    }
  }

  function handleCheckout() {
    if (!user) {
      onClose();
      navigate('/login?next=/checkout');
      return;
    }
    onClose();
    navigate('/checkout');
  }

  function handleRemove(item) {
    removeItem(item.menuItemId, item.variantLabel);
    toast.success(`${item.name} removed`, { duration: 2000 });
  }

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          style={{ backgroundColor: 'var(--color-surface-overlay)' }}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <aside
        id="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        className="fixed top-0 right-0 z-50 h-full w-full max-w-sm flex flex-col"
        style={{
          backgroundColor: 'var(--color-surface)',
          boxShadow: 'var(--shadow-drawer)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.3s cubic-bezier(0,0,0.1,1)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
              Your Cart
            </h2>
            {restaurantName && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                {restaurantName}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-70 transition-opacity"
            style={{ backgroundColor: 'var(--color-bg-tertiary)', color: 'var(--color-text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Items or Empty state */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--color-bg-secondary)' }}
              >
                <ShoppingCart className="w-9 h-9" style={{ color: 'var(--color-text-muted)' }} />
              </div>
              <div>
                <p className="font-semibold text-base" style={{ color: 'var(--color-text-primary)' }}>
                  Your cart is empty
                </p>
                <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  Add items from a restaurant to get started
                </p>
              </div>
              <Button onClick={onClose} variant="primary" size="sm">
                Browse Restaurants
              </Button>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {items.map((item) => (
                <CartItem
                  key={`${item.menuItemId}-${item.variantLabel}`}
                  item={item}
                  onQtyChange={(qty) => updateQty(item.menuItemId, item.variantLabel, qty)}
                  onRemove={() => handleRemove(item)}
                />
              ))}

              {/* Clear cart */}
              <button
                onClick={() => { clearCart(); toast('Cart cleared', { icon: '🗑️' }); }}
                className="flex items-center gap-2 text-xs py-1 hover:opacity-70 transition-opacity"
                style={{ color: 'var(--color-text-muted)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear cart
              </button>
            </div>
          )}
        </div>

        {/* Summary + CTA */}
        {items.length > 0 && (
          <div
            className="shrink-0 border-t p-5 space-y-4"
            style={{ borderColor: 'var(--color-border)' }}
          >
            {/* Promo Code Input */}
            {promoCode ? (
              <div
                className="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
                style={{ backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)' }}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <Tag className="w-3.5 h-3.5" />
                  <span>{promoCode.code} {discount > 0 ? 'applied' : 'needs a bigger order'} ({promoCode.description})</span>
                </div>
                <button onClick={removePromoCode} className="hover:opacity-75 transition-opacity">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={e => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Enter promo code..."
                  className="flex-1 px-3 py-1.5 rounded-lg text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--color-bg-secondary)',
                    border: '1.5px solid var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={promoLoading || !promoInput.trim()}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--color-brand)' }}
                >
                  {promoLoading ? '...' : 'Apply'}
                </button>
              </form>
            )}

            {/* Price rows */}
            <div className="space-y-1.5">
              <PriceLine label="Subtotal" value={formatCurrency(subtotal)} />
              {discount > 0 && <PriceLine label="Discount" value={`-${formatCurrency(discount)}`} valueColor="var(--color-success)" />}
              <PriceLine label="Delivery fee" value={formatCurrency(deliveryFee)} />
              <div className="border-t pt-2 mt-1" style={{ borderColor: 'var(--color-border)' }}>
                <PriceLine label="Total" value={formatCurrency(total)} bold />
              </div>
            </div>

            {shortBy > 0 && (
              <p className="text-xs font-semibold" style={{ color: 'var(--color-error)' }}>Add {formatCurrency(shortBy)} more to reach the minimum order.</p>
            )}

            {/* Checkout or go to restaurant */}
            <Button
              id="cart-checkout-btn"
              onClick={handleCheckout}
              variant="primary"
              size="lg"
              className="w-full"
              disabled={shortBy > 0}
            >
              {user ? 'Proceed to Checkout' : 'Login to Checkout'}
              <ChevronRight className="w-4 h-4" />
            </Button>

            <Link
              to={`/restaurant/${items[0]?.restaurantId ?? ''}`}
              onClick={onClose}
              className="block text-center text-sm font-medium hover:opacity-70 transition-opacity"
              style={{ color: 'var(--color-brand)' }}
            >
              + Add more items
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}

function CartItem({ item, onQtyChange, onRemove }) {
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl"
      style={{ backgroundColor: 'var(--color-bg-secondary)' }}
    >
      {/* Image */}
      <img
        src={item.image}
        alt={item.name}
        className="w-14 h-14 rounded-lg object-cover shrink-0"
      />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--color-text-primary)' }}>
          {item.name}
        </p>
        {item.variantLabel && item.variantLabel !== '-' && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
            {item.variantLabel}
          </p>
        )}
        <p className="text-sm font-bold mt-1" style={{ color: 'var(--color-brand)' }}>
          {formatCurrency(item.price * item.qty)}
        </p>
      </div>

      {/* Qty controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={() => item.qty === 1 ? onRemove() : onQtyChange(item.qty - 1)}
          className="w-7 h-7 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
          style={{
            backgroundColor: item.qty === 1 ? 'var(--color-error-bg)' : 'var(--color-bg-tertiary)',
            color: item.qty === 1 ? 'var(--color-error)' : 'var(--color-text-primary)',
          }}
          aria-label="Decrease quantity"
        >
          {item.qty === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
        </button>

        <span className="w-6 text-center text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
          {item.qty}
        </span>

        <button
          onClick={() => onQtyChange(item.qty + 1)}
          className="w-7 h-7 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
          style={{ backgroundColor: 'var(--color-brand)', color: '#fff' }}
          aria-label="Increase quantity"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function PriceLine({ label, value, bold, valueColor }) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={`text-sm ${bold ? 'font-bold' : ''}`}
        style={{ color: bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}
      >
        {label}
      </span>
      <span
        className={`text-sm ${bold ? 'font-bold' : 'font-medium'}`}
        style={{ color: valueColor || (bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)') }}
      >
        {value}
      </span>
    </div>
  );
}
