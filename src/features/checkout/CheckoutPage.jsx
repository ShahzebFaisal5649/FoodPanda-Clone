import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../shared/services/api';
import { slots, slotLabel } from '../../../shared/hours';
import { applyWallet, MIN_REDEEM } from '../../../shared/rewards';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Banknote, Bike, Store, Tag, X, CheckCircle, ChevronRight, Phone,
} from 'lucide-react';
import { useCartStore } from '../cart/store/useCartStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { createOrder, validatePromoCode, newClientKey } from '../order-tracking/orderService';
import { TIPS, cartTotals } from '../../../shared/pricing';
import { useAddresses } from '../account/useAddresses';
import { fetchPromos } from '../shops/catalogueService';
import { forgetCatalogue } from '../restaurants/restaurantService';
import { useRestaurant } from '../cart/useRestaurant';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import toast from 'react-hot-toast';

export function CheckoutPage() {
  const cart = useCartStore();
  // A group checkout takes its dishes from the shared basket and leaves this device's cart alone.
  const groupCode = useSearchParams()[0].get('group');
  const { data: group, error: groupError } = useQuery({ queryKey: ['group', groupCode?.toUpperCase()], queryFn: () => api(`/groups/${groupCode}`).then((d) => d.group), enabled: !!groupCode, staleTime: 0, refetchInterval: 5000, retry: false });
  const [groupPromo, setGroupPromo] = useState(null);
  const items = !groupCode ? cart.items : group?.status === 'open' ? group.lines.filter((l) => l.price != null).map((l) => ({ menuItemId: l.menuItemId, name: `${l.name} (${l.mine ? 'you' : l.person})`, price: l.price, qty: l.qty, variantLabel: l.variantLabel, lineId: l.id })) : [];
  const restaurantId = groupCode ? group?.restaurant.id : cart.restaurantId;
  const restaurantName = groupCode ? group?.restaurant.name : cart.restaurantName;
  const promoCode = groupCode ? groupPromo : cart.promoCode;
  const setPromoCode = groupCode ? setGroupPromo : cart.setPromoCode;
  const removePromoCode = groupCode ? () => setGroupPromo(null) : cart.removePromoCode;
  const [when, setWhen] = useState('');
  const [usePoints, setUsePoints] = useState(false);
  const [useCredit, setUseCredit] = useState(true);
  const { user } = useAuthStore();
  const { address, city } = useLocationStore();
  const { addresses } = useAddresses();
  const { data: promos = [] } = useQuery({ queryKey: ['promos'], queryFn: fetchPromos });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [deliveryType, setDeliveryType] = useState('delivery');
  const [typed, setDeliveryAddress] = useState(null);
  const saved = addresses.find((a) => a.isDefault) || addresses[0];
  // Until the field is edited it shows the saved default, or the street picked in the header.
  const deliveryAddress = typed ?? (saved ? `${saved.line}, ${saved.city}` : address !== city ? `${address}, ${city}` : '');
  const [phone, setPhone] = useState(user.phone || '');
  const [clientKey] = useState(newClientKey);
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [tip, setTip] = useState(0);
  const [note, setNote] = useState('');

  const restaurant = useRestaurant(restaurantId);
  const { subtotal, discount, deliveryFee, total: before } = cartTotals(items, promoCode, restaurant?.deliveryFee ?? 0, deliveryType === 'pickup', tip);
  const { data: wallet } = useQuery({ queryKey: ['wallet', restaurantId], queryFn: () => api(`/rewards/${restaurantId}`).then((d) => d.wallet), enabled: !!restaurantId, staleTime: 0 });
  // Preview only: the server works the same figures out again from its own records.
  const { pointsUsed, creditUsed, total } = applyWallet({ subtotal, discount, total: before, tip: deliveryType === 'pickup' ? 0 : tip },
    { points: usePoints ? wallet?.points : 0, credit: useCredit ? wallet?.credit : 0 });
  const leadMins = restaurant ? (deliveryType === 'pickup' ? Math.max(10, Math.round(restaurant.deliveryTimeMins / 2)) : restaurant.deliveryTimeMins) + restaurant.busyMins : 30;
  const times = restaurant ? slots(restaurant.hours, Date.now(), leadMins) : [];
  const chosen = times.includes(Number(when)) ? Number(when) : restaurant && !restaurant.openNow ? times[0] : null;
  const tipPaid = deliveryType === 'pickup' ? 0 : tip;
  const blocker = !restaurant ? 'Loading restaurant'
    : !restaurant.isOpen ? `${restaurant.name} is closed right now`
    : !restaurant.openNow && !times.length ? `${restaurant.name} has no open times in the next three days`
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
    mutationFn: () => createOrder({
      restaurantId,
      items: items.map(({ menuItemId, qty, variantLabel }) => ({ menuItemId, qty, variantLabel })),
      deliveryType,
      address: deliveryAddress.trim(),
      phone: phone.trim(),
      note: note.trim(),
      tip: tipPaid,
      promoCode: discount > 0 ? promoCode.code : null,
      scheduledFor: chosen ? new Date(chosen).toISOString() : null,
      usePoints: pointsUsed > 0,
      useCredit: creditUsed > 0,
      groupCode,
      clientKey,
    }),
    onSuccess: ({ id: orderId }) => {
      if (!groupCode) cart.clearCart();
      forgetCatalogue();
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['group'] });
      queryClient.invalidateQueries({ queryKey: ['orders', user.id] });
      toast.success('Order placed');
      navigate(`/order-confirmation/${orderId}`);
    },
    onError: (e) => toast.error(e.message),
  });

  function handlePlaceOrder() {
    if (items.length === 0) { toast.error('Your cart is empty'); return; }
    if (blocker) { toast.error(blocker); return; }
    if (deliveryType === 'delivery' && !deliveryAddress.trim()) {
      toast.error('Please enter a delivery address'); return;
    }
    if (!/^\+?[0-9 ()-]{7,20}$/.test(phone.trim())) { toast.error('Enter a phone number the rider can call'); return; }
    placeOrder();
  }

  if (groupCode && !group && !groupError) return null;
  if (groupCode && items.length === 0 && !placingOrder) {
    return <EmptyState className="min-h-[60vh] justify-center" title="Nothing to check out" text={groupError?.message || 'This group order has no dishes, or it has already been placed.'} action="Back to the group" onAction={() => navigate(`/group/${groupCode}`)} />;
  }
  if (items.length === 0) {
    return (
      <EmptyState className="min-h-[60vh] justify-center" title="Your cart is empty" text="Add a dish or two and come back to check out." action="Browse restaurants" onAction={() => navigate('/restaurants')} />
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)]" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-4xl font-extrabold mb-6" style={{ color: 'var(--color-text-primary)' }}>Checkout</h1>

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

            <Section title="When">
              <select className="admin-input w-full max-w-xs" value={chosen ?? ''} onChange={(e) => setWhen(e.target.value)} aria-label="Delivery time">
                {restaurant?.openNow && <option value="">As soon as possible, about {leadMins} min</option>}
                {times.map((t) => <option key={t} value={t}>{slotLabel(t)}</option>)}
              </select>
              {restaurant && !restaurant.openNow && <p className="text-xs mt-1.5 font-semibold">The kitchen is closed right now, so choose a time.</p>}
            </Section>

            {(wallet?.points > 0 || wallet?.credit > 0 || wallet?.pending > 0) && (
              <Section title="Rewards at this kitchen">
                {wallet.credit > 0 && <label className="flex items-center gap-2 text-sm mb-2"><input type="checkbox" checked={useCredit} onChange={(e) => setUseCredit(e.target.checked)} /> Use my {formatCurrency(wallet.credit)} credit</label>}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={usePoints} disabled={wallet.points < MIN_REDEEM} onChange={(e) => setUsePoints(e.target.checked)} /> Spend my {wallet.points} points{wallet.points < MIN_REDEEM && ` (from ${MIN_REDEEM})`}</label>
                {wallet.pending > 0 && <p className="text-xs mt-1.5" style={{ color: 'var(--color-text-secondary)' }}>{wallet.pending} more points arrive with orders still on the way.</p>}
              </Section>
            )}

            {/* Delivery Address */}
            {deliveryType === 'delivery' && (
              <Section title="Delivery Address">
                {addresses.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {addresses.map((a) => (
                      <button key={a.id} type="button" onClick={() => setDeliveryAddress(`${a.line}, ${a.city}`)} aria-pressed={deliveryAddress === `${a.line}, ${a.city}`} className="press rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer" style={{ borderColor: deliveryAddress === `${a.line}, ${a.city}` ? 'var(--color-brand)' : 'var(--color-border)' }}>{a.label}</button>
                    ))}
                  </div>
                )}
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4" style={{ color: 'var(--color-brand)' }} />
                  <textarea
                    value={deliveryAddress}
                    aria-label="Delivery address"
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

            <Section title="Contact and payment">
              <label className="relative block mb-3">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-brand)' }} />
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Phone number" autoComplete="tel" placeholder="Phone number for the rider" className="input-base w-full pl-10 pr-4 py-2.5 text-sm" />
              </label>
              <p className="flex items-center gap-2 p-3 rounded-xl text-sm font-semibold" style={{ backgroundColor: 'var(--color-warning-bg)' }}>
                <Banknote className="w-4 h-4 shrink-0" aria-hidden="true" />
                {deliveryType === 'pickup' ? 'Pay with cash when you collect your order.' : 'Cash on delivery. Pay the rider at the door.'}
              </p>
              {restaurant && !restaurant.partner && (
                <p className="mt-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>This listing is illustrative: the order is recorded and tracked by estimate, and no food is dispatched.</p>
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
                  {TIPS.map(value => (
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
                  {promos.length > 0 && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>Current codes: {promos.map((p) => p.code).join(', ')}</p>
                  )}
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
                border: '2px solid var(--color-border)',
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
                  <div key={item.lineId ?? `${item.menuItemId}-${item.variantLabel}`} className="flex justify-between gap-2">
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
                {pointsUsed > 0 && <TotalRow label="Points" value={`-${formatCurrency(pointsUsed)}`} valueColor="var(--color-success)" />}
                {creditUsed > 0 && <TotalRow label="Kitchen credit" value={`-${formatCurrency(creditUsed)}`} valueColor="var(--color-success)" />}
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
      className="rounded-[24px] p-5"
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '2px solid var(--color-border)',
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
