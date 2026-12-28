import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Banknote, CreditCard, Bike, Store, Tag, X, CheckCircle, ChevronRight,
} from 'lucide-react';
import { useCartStore } from '../cart/store/useCartStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { createOrder, validatePromoCode } from '../order-tracking/orderService';
import { cartTotals } from '../../shared/utils/pricing';
import { useRestaurant } from '../cart/useRestaurant';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Input } from '../../shared/components/Input';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import {
  formatCardNumber, formatExpiry,
  isValidCardNumber, isValidExpiry, isValidCVV,
} from '../../shared/utils/validators';
import toast from 'react-hot-toast';

export function CheckoutPage() {
  const { items, restaurantId, restaurantName, promoCode, clearCart, setPromoCode, removePromoCode } = useCartStore();
  const { user } = useAuthStore();
  const { address } = useLocationStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [deliveryType, setDeliveryType] = useState('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(address || '');
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [tip, setTip] = useState(0);
  const [note, setNote] = useState('');

  // Payment form
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [paymentErrors, setPaymentErrors] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('card'); // 'card' | 'cod'

  const restaurant = useRestaurant(restaurantId);
  const { subtotal, discount, deliveryFee, total } = cartTotals(items, promoCode, restaurant?.deliveryFee ?? 0, deliveryType === 'pickup', tip);
  const tipPaid = deliveryType === 'pickup' ? 0 : tip;
  const blocker = !restaurant ? 'Loading restaurant'
    : !restaurant.isOpen ? `${restaurant.name} is closed right now`
    : subtotal < restaurant.minOrder ? `Minimum order is ${formatCurrency(restaurant.minOrder)}`
    : null;

  const { mutate: applyPromo, isPending: applyingPromo } = useMutation({
    mutationFn: () => validatePromoCode(promoInput, subtotal),
    onSuccess: (promo) => {
      setPromoCode(promo);
      setPromoError('');
      setPromoInput('');
      toast.success(`${promo.code} applied: ${promo.description}`);
    },
    onError: (err) => {
      setPromoError(err.message);
    },
  });

  const { mutate: placeOrder, isPending: placingOrder } = useMutation({
    mutationFn: () => {
      return createOrder({
        userId: user.id,
        restaurantId,
        restaurantName,
        items: items.map(i => ({
          menuItemId: i.menuItemId,
          name: i.name,
          qty: i.qty,
          variantLabel: i.variantLabel,
          priceAtOrder: i.price,
        })),
        subtotal,
        deliveryFee,
        discount,
        total,
        tip: tipPaid,
        note: note.trim(),
        paymentMethod,
        status: 'placed',
        deliveryType,
        address: deliveryType === 'delivery' ? deliveryAddress : restaurantName,
        promoCode: discount > 0 ? promoCode.code : null,
      });
    },
    onSuccess: (orderId) => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['orders', user.id] });
      toast.success('Order placed');
      navigate(`/order-confirmation/${orderId}`);
    },
    onError: () => toast.error('Failed to place order. Please try again.'),
  });

  function validatePayment() {
    if (paymentMethod === 'cod') return true;
    const errs = {};
    if (!isValidCardNumber(cardNumber)) errs.cardNumber = 'Enter a valid 16-digit card number';
    if (!cardName.trim()) errs.cardName = 'Cardholder name is required';
    if (!isValidExpiry(expiry)) errs.expiry = 'Enter a valid expiry (MM/YY)';
    if (!isValidCVV(cvv)) errs.cvv = 'Enter a valid CVV (3-4 digits)';
    setPaymentErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handlePlaceOrder() {
    if (items.length === 0) { toast.error('Your cart is empty'); return; }
    if (blocker) { toast.error(blocker); return; }
    if (deliveryType === 'delivery' && !deliveryAddress.trim()) {
      toast.error('Please enter a delivery address'); return;
    }
    if (!validatePayment()) { toast.error('Please fix payment details'); return; }
    placeOrder();
  }

  if (items.length === 0) {
    return (
      <EmptyState className="min-h-[60vh] justify-center" title="Your cart is empty" text="Add a dish or two and come back to check out." action="Browse restaurants" onAction={() => navigate('/')} />
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)]" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-black mb-6" style={{ color: 'var(--color-text-primary)' }}>Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Left column ──────────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-5">

            {/* Delivery Type */}
            <Section title="Delivery Method">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'delivery', icon: Bike, label: 'Delivery', sub: `+${formatCurrency(restaurant?.deliveryFee ?? 0)} fee` },
                  { key: 'pickup', icon: Store, label: 'Pickup', sub: 'Free, you collect it' },
                ].map(({ key, icon: Icon, label, sub }) => (
                  <button
                    key={key}
                    onClick={() => setDeliveryType(key)}
                    className="flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left"
                    style={{
                      borderColor: deliveryType === key ? 'var(--color-brand)' : 'var(--color-border)',
                      backgroundColor: deliveryType === key ? 'var(--color-brand-light)' : 'var(--color-surface)',
                    }}
                  >
                    <Icon className="w-5 h-5" style={{ color: deliveryType === key ? 'var(--color-brand)' : 'var(--color-text-muted)' }} />
                    <div>
                      <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{label}</p>
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </Section>

            {/* Delivery Address */}
            {deliveryType === 'delivery' && (
              <Section title="Delivery Address">
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4" style={{ color: 'var(--color-brand)' }} />
                  <textarea
                    value={deliveryAddress}
                    onChange={e => setDeliveryAddress(e.target.value)}
                    rows={2}
                    placeholder="Enter your full delivery address..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none resize-none"
                    style={{
                      backgroundColor: 'var(--color-bg-secondary)',
                      border: '1.5px solid var(--color-border)',
                      color: 'var(--color-text-primary)',
                    }}
                  />
                </div>
              </Section>
            )}

            {/* Payment */}
            <Section title="Payment">
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  { key: 'card', icon: CreditCard, label: 'Credit or debit card' },
                  { key: 'cod', icon: Banknote, label: deliveryType === 'pickup' ? 'Cash at counter' : 'Cash on delivery' },
                ].map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setPaymentMethod(key)}
                    className="p-3 rounded-xl border-2 text-sm font-semibold transition-all"
                    style={{
                      borderColor: paymentMethod === key ? 'var(--color-brand)' : 'var(--color-border)',
                      backgroundColor: paymentMethod === key ? 'var(--color-brand-light)' : 'var(--color-surface)',
                      color: paymentMethod === key ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                    }}
                  >
                    <Icon className="inline w-4 h-4 mr-2 align-text-bottom" aria-hidden="true" />{label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'card' && (
                <div className="space-y-3">
                  <Input
                    id="card-number"
                    label="Card Number"
                    value={cardNumber}
                    onChange={e => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                    error={paymentErrors.cardNumber}
                  />
                  <Input
                    id="card-name"
                    label="Cardholder Name"
                    value={cardName}
                    onChange={e => { setCardName(e.target.value); setPaymentErrors(p => ({ ...p, cardName: '' })); }}
                    placeholder="Ayesha Demo"
                    error={paymentErrors.cardName}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      id="card-expiry"
                      label="Expiry (MM/YY)"
                      value={expiry}
                      onChange={e => setExpiry(formatExpiry(e.target.value))}
                      placeholder="MM/YY"
                      maxLength={5}
                      error={paymentErrors.expiry}
                    />
                    <Input
                      id="card-cvv"
                      label="CVV"
                      value={cvv}
                      onChange={e => { setCvv(e.target.value.replace(/\D/g, '').slice(0, 4)); setPaymentErrors(p => ({ ...p, cvv: '' })); }}
                      placeholder="123"
                      maxLength={4}
                      type="password"
                      error={paymentErrors.cvv}
                    />
                  </div>
                  <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Demo only. Card details stay on this device and no charge is made.
                  </p>
                </div>
              )}

              {paymentMethod === 'cod' && (
                <div
                  className="p-3 rounded-xl text-sm"
                  style={{ backgroundColor: 'var(--color-warning-bg)', color: 'var(--color-text-secondary)' }}
                >
                  {deliveryType === 'pickup' ? 'Pay with cash when you collect your order.' : 'Pay with cash when your order arrives at the door.'}
                </div>
              )}
            </Section>

            <Section title={deliveryType === 'pickup' ? 'Note for the kitchen' : 'Note and rider tip'}>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value.slice(0, 200))}
                rows={2}
                aria-label="Order note"
                placeholder={deliveryType === 'pickup' ? 'No onions, extra napkins...' : 'Gate code, no onions...'}
                className="input-base w-full px-4 py-2.5 text-sm resize-none"
              />
              {deliveryType === 'delivery' && (
                <div className="flex flex-wrap items-center gap-2 mt-3" role="group" aria-label="Rider tip">
                  {[0, 50, 100, 200].map(value => (
                    <button
                      key={value}
                      onClick={() => setTip(value)}
                      aria-pressed={tip === value}
                      className="px-4 py-2 rounded-lg border text-sm font-semibold cursor-pointer"
                      style={{
                        borderColor: tip === value ? 'var(--color-brand)' : 'var(--color-border)',
                        backgroundColor: tip === value ? 'var(--color-brand-light)' : 'transparent',
                      }}
                    >
                      {value ? formatCurrency(value) : 'No tip'}
                    </button>
                  ))}
                </div>
              )}
            </Section>

            {/* Promo Code */}
            <Section title="Promo Code">
              {promoCode ? (
                <div
                  className="flex items-center justify-between p-3 rounded-xl"
                  style={{ backgroundColor: 'var(--color-success-bg)', border: '1px solid var(--color-success)' }}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" style={{ color: 'var(--color-success)' }} />
                    <span className="text-sm font-semibold" style={{ color: 'var(--color-success)' }}>
                      {promoCode.code}: {promoCode.description}{discount === 0 && ' (order too small)'}
                    </span>
                  </div>
                  <button aria-label="Remove promo code" onClick={removePromoCode} style={{ color: 'var(--color-text-muted)' }}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      id="promo-code-input"
                      value={promoInput}
                      onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(''); }}
                      placeholder="Enter promo code"
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm focus:outline-none"
                      style={{
                        backgroundColor: 'var(--color-bg-secondary)',
                        border: `1.5px solid ${promoError ? 'var(--color-error)' : 'var(--color-border)'}`,
                        color: 'var(--color-text-primary)',
                      }}
                    />
                    <Button
                      onClick={() => applyPromo()}
                      loading={applyingPromo}
                      disabled={!promoInput.trim()}
                      size="md"
                    >
                      <Tag className="w-4 h-4" />
                      Apply
                    </Button>
                  </div>
                  {promoError && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-error)' }}>{promoError}</p>
                  )}
                  <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    Try: ZEST20, SAVE100, BIGORDER
                  </p>
                </div>
              )}
            </Section>
          </div>

          {/* ── Right column — Order Summary ─────────────────────────────── */}
          <div className="space-y-4">
            <div
              className="rounded-2xl p-5 sticky top-24"
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <h2 className="text-base font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                Order Summary
              </h2>
              <p className="text-sm font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>
                {restaurantName}
              </p>

              {/* Items */}
              <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                {items.map((item) => (
                  <div key={`${item.menuItemId}-${item.variantLabel}`} className="flex justify-between gap-2">
                    <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                      {item.qty}× {item.name}
                      {item.variantLabel && item.variantLabel !== '-' && (
                        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          {' '}({item.variantLabel})
                        </span>
                      )}
                    </span>
                    <span className="text-sm font-medium shrink-0" style={{ color: 'var(--color-text-primary)' }}>
                      {formatCurrency(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div
                className="space-y-2 pt-3 border-t"
                style={{ borderColor: 'var(--color-border)' }}
              >
                <TotalRow label="Subtotal" value={formatCurrency(subtotal)} />
                {discount > 0 && (
                  <TotalRow
                    label={`Discount (${promoCode?.code})`}
                    value={`-${formatCurrency(discount)}`}
                    valueColor="var(--color-success)"
                  />
                )}
                <TotalRow label={deliveryType === 'pickup' ? 'Pickup (Free)' : 'Delivery fee'} value={deliveryFee === 0 ? 'Free' : formatCurrency(deliveryFee)} />
                {tipPaid > 0 && <TotalRow label="Rider tip" value={formatCurrency(tipPaid)} />}
                <div className="pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                  <TotalRow label="Total" value={formatCurrency(total)} bold />
                </div>
              </div>

              {blocker && restaurant && <p className="text-xs font-semibold mt-3" style={{ color: 'var(--color-error)' }}>{blocker}</p>}
              <Button
                id="place-order-btn"
                disabled={!!blocker}
                onClick={handlePlaceOrder}
                loading={placingOrder}
                variant="primary"
                size="lg"
                className="w-full mt-5"
              >
                Place Order • {formatCurrency(total)}
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div
      className="rounded-2xl p-5"
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <h2 className="text-base font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>{title}</h2>
      {children}
    </div>
  );
}

function TotalRow({ label, value, bold, valueColor }) {
  return (
    <div className="flex justify-between items-center">
      <span className={`text-sm ${bold ? 'font-bold' : ''}`} style={{ color: bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}>
        {label}
      </span>
      <span className={`text-sm ${bold ? 'font-bold' : 'font-medium'}`} style={{ color: valueColor || (bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)') }}>
        {value}
      </span>
    </div>
  );
}
