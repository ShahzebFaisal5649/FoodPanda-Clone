import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, ShoppingBag, Plus, Minus, Tag, ArrowRight } from 'lucide-react';
import { db } from '../../shared/services/db';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { usePandamartStore } from './store/usePandamartStore';
import { createOrder } from '../order-tracking/orderService';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { Modal } from '../../shared/components/Modal';
import { Button } from '../../shared/components/Button';
import toast from 'react-hot-toast';

const SIDEBAR_CATEGORIES = [
  { id: 'all', name: 'All Products', emoji: '🛒' },
  { id: 'sale', name: 'Offers & Discounts', emoji: '🏷️' },
  { id: 'beverages', name: 'Beverages', emoji: '🥤' },
  { id: 'dairy', name: 'Dairy Products', emoji: '🥛' },
  { id: 'snacks', name: 'Snacks & Sweets', emoji: '🍫' },
  { id: 'personal', name: 'Personal Care', emoji: '🧼' },
  { id: 'household', name: 'Household', emoji: '🧹' }
];

export function PandamartPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { address, city } = useLocationStore();

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  // Checkout Form state
  const [deliveryAddress, setDeliveryAddress] = useState(address || city || '');
  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' | 'card'

  // Cart Store hooks
  const cartItems = usePandamartStore(s => s.items);
  const addItem = usePandamartStore(s => s.addItem);
  const removeItem = usePandamartStore(s => s.removeItem);
  const clearCart = usePandamartStore(s => s.clearCart);
  const subtotal = usePandamartStore(s => s.subtotal);
  const deliveryFee = usePandamartStore(s => s.deliveryFee);
  const tax = usePandamartStore(s => s.tax);
  const total = usePandamartStore(s => s.total);

  // Query grocery products
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['pandamart-products'],
    queryFn: () => db.products.toArray(),
  });

  // Filter products by category & search
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeCategory === 'all') return matchesSearch;
    if (activeCategory === 'sale') return matchesSearch && p.isOnSale;
    
    let catSlug = '';
    if (p.category === 'Beverages') catSlug = 'beverages';
    else if (p.category === 'Dairy Products') catSlug = 'dairy';
    else if (p.category === 'Snacks & Confectionery') catSlug = 'snacks';
    else if (p.category === 'Personal Care') catSlug = 'personal';
    else if (p.category === 'Household Essentials') catSlug = 'household';
    
    return matchesSearch && catSlug === activeCategory;
  });

  // Groups of products
  const saleProducts = filteredProducts.filter(p => p.isOnSale);
  const freshlyPicked = filteredProducts.filter(p => p.section === 'freshly-picked');
  const featuredProducts = filteredProducts.filter(p => p.section === 'featured');
  const everydayEssentials = filteredProducts.filter(p => p.section === 'everyday');

  // Dev-only debug logging for filters
  useEffect(() => {
    if (import.meta.env && import.meta.env.DEV) {
      console.debug('[PandamartPage] Filters:', { activeCategory, searchQuery, matched: filteredProducts.length });
    }
  }, [activeCategory, searchQuery, filteredProducts.length]);

  // Place order mutation
  const { mutate: placeGroceryOrder, isPending: placingOrder } = useMutation({
    mutationFn: () => {
      return createOrder({
        userId: user.id,
        restaurantId: 99999, // Reserved ID for pandamart
        restaurantName: 'pandamart',
        items: cartItems.map(i => ({
          menuItemId: i.id,
          name: i.name,
          qty: i.qty,
          priceAtOrder: i.price,
          variantLabel: 'Grocery Item',
        })),
        subtotal,
        deliveryFee,
        discount: 0,
        total,
        status: 'placed',
        deliveryType: 'delivery',
        address: deliveryAddress,
        promoCode: null,
      });
    },
    onSuccess: (orderId) => {
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['orders', user.id] });
      setCheckoutModalOpen(false);
      toast.success('🎉 pandamart order placed successfully!');
      navigate(`/order-confirmation/${orderId}`);
    },
    onError: () => {
      toast.error('Failed to place order. Please try again.');
    }
  });

  function handleCheckoutClick() {
    if (!user) {
      navigate('/login?next=/pandamart');
      return;
    }
    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    setCheckoutModalOpen(true);
  }

  return (
    <div className="min-h-[calc(100vh-112px)] flex bg-neutral-50 dark:bg-neutral-900" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      {/* ── Left Sidebar ────────────────────────────────────────────────── */}
      <aside
        className="w-64 border-r hidden md:block shrink-0 p-5 space-y-2 sticky top-28 h-[calc(100vh-112px)] overflow-y-auto"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <h2 className="text-base font-extrabold mb-4 px-3" style={{ color: 'var(--color-text-primary)' }}>
          pandamart Catalog
        </h2>
        {SIDEBAR_CATEGORIES.map(c => {
          const isSel = activeCategory === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left cursor-pointer"
              style={{
                backgroundColor: isSel ? 'var(--color-brand-light)' : 'transparent',
                color: isSel ? 'var(--color-brand)' : 'var(--color-text-secondary)',
              }}
            >
              <span className="text-lg">{c.emoji}</span>
              <span>{c.name}</span>
            </button>
          );
        })}
      </aside>

      {/* ── Center Content ──────────────────────────────────────────────── */}
      <main className="flex-1 p-6 space-y-8 overflow-y-auto max-w-4xl">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search products (e.g. Milk, Coke, Soap)..."
            className="w-full pl-12 pr-4 py-3 rounded-2xl focus:outline-none border-2 font-medium"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-primary)',
            }}
          />
        </div>

        {/* Carousel Categories on Mobile */}
        <div className="md:hidden flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {SIDEBAR_CATEGORIES.map(c => {
            const isSel = activeCategory === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className="shrink-0 px-4 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: isSel ? 'var(--color-brand)' : 'var(--color-surface)',
                  color: isSel ? '#white' : 'var(--color-text-primary)',
                  borderColor: isSel ? 'var(--color-brand)' : 'var(--color-border)',
                }}
              >
                <span>{c.emoji}</span>
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>

        {isLoading ? (
          /* Skeletons */
          <div className="space-y-6">
            <h3 className="w-48 h-6 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="p-4 bg-white dark:bg-neutral-800 rounded-2xl border space-y-3 h-48 animate-pulse" />
              ))}
            </div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-5xl mb-4">🛒</p>
            <p className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>No products found</p>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>Try another search query.</p>
          </div>
        ) : (
          <>
            {/* SALE SECTION */}
            {saleProducts.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2 text-brand">
                  <Tag className="w-5 h-5 text-red-500 fill-red-500" />
                  <h3 className="text-lg font-black text-red-500">Deals & Offers</h3>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {saleProducts.map(p => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}

            {/* Freshly Picked */}
            {freshlyPicked.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Freshly Picked For You</h3>
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {freshlyPicked.map(p => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}

            {/* Featured */}
            {featuredProducts.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Popular Products</h3>
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {featuredProducts.map(p => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}

            {/* Everyday Essentials */}
            {everydayEssentials.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Everyday Essentials</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {everydayEssentials.map(p => (
                    <ProductCardGrid key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* ── Right Persistent Cart ───────────────────────────────────────── */}
      <aside
        className="w-80 border-l hidden lg:flex shrink-0 p-5 sticky top-28 h-[calc(100vh-112px)] flex-col justify-between"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <div className="flex flex-col flex-1 overflow-y-auto min-h-0">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <ShoppingBag className="w-5 h-5" style={{ color: 'var(--color-brand)' }} />
            <h3 className="font-extrabold text-base" style={{ color: 'var(--color-text-primary)' }}>
              pandamart Cart
            </h3>
            {cartItems.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                {cartItems.length} items
              </span>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3">
              <span className="text-4xl">🐼</span>
              <p className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>Your cart is empty</p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Add items from the store to checkout</p>
            </div>
          ) : (
            <div className="space-y-3 pr-1">
              {cartItems.map(item => (
                <div key={item.id} className="flex gap-3 items-center justify-between py-2 border-b" style={{ borderColor: 'var(--color-border)' }}>
                  <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold truncate" style={{ color: 'var(--color-text-primary)' }}>{item.name}</p>
                    <p className="text-xs font-bold text-brand" style={{ color: 'var(--color-brand)' }}>{formatCurrency(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="w-5 h-5 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-800 hover:opacity-80"
                    >
                      <Minus className="w-3 h-3 text-neutral-600 dark:text-neutral-300" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">{item.qty}</span>
                    <button
                      onClick={() => addItem(item)}
                      className="w-5 h-5 rounded-full flex items-center justify-center bg-brand text-white hover:opacity-80"
                      style={{ backgroundColor: 'var(--color-brand)' }}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t pt-4 space-y-3" style={{ borderColor: 'var(--color-border)' }}>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Delivery Fee</span>
                <span>{formatCurrency(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Taxes (5%)</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-sm font-black pt-1.5 border-t" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <Button onClick={handleCheckoutClick} className="w-full flex items-center justify-center gap-2" size="md">
              Checkout <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </aside>

      {/* Floating Checkout Button for Mobile */}
      {cartItems.length > 0 && (
        <div
          className="lg:hidden fixed bottom-4 left-4 right-4 z-40 p-4 rounded-2xl flex items-center justify-between text-white shadow-xl"
          style={{ backgroundColor: 'var(--color-brand)' }}
        >
          <div className="flex flex-col">
            <span className="text-xs opacity-80">{cartItems.length} items</span>
            <span className="text-sm font-black">{formatCurrency(total)}</span>
          </div>
          <button
            onClick={handleCheckoutClick}
            className="flex items-center gap-1.5 text-sm font-bold bg-white text-brand px-4 py-2 rounded-xl"
            style={{ color: 'var(--color-brand)' }}
          >
            Checkout <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Checkout Modal ──────────────────────────────────────────────── */}
      {checkoutModalOpen && (
        <Modal isOpen={true} onClose={() => setCheckoutModalOpen(false)} title="pandamart Checkout" size="md">
          <div className="p-5 space-y-5">
            <div>
              <p className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                Delivery Address
              </p>
              <textarea
                value={deliveryAddress}
                onChange={e => setDeliveryAddress(e.target.value)}
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl text-sm border focus:outline-none resize-none font-medium"
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
                placeholder="Enter complete delivery address..."
              />
            </div>

            <div>
              <p className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                Payment Method
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label
                  className="flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: paymentMethod === 'cod' ? 'var(--color-brand-light)' : 'var(--color-bg-secondary)',
                    borderColor: paymentMethod === 'cod' ? 'var(--color-brand)' : 'var(--color-border)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    style={{ accentColor: 'var(--color-brand)' }}
                  />
                  <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    Cash on Delivery
                  </span>
                </label>
                <label
                  className="flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: paymentMethod === 'card' ? 'var(--color-brand-light)' : 'var(--color-bg-secondary)',
                    borderColor: paymentMethod === 'card' ? 'var(--color-brand)' : 'var(--color-border)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    style={{ accentColor: 'var(--color-brand)' }}
                  />
                  <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    Credit/Debit Card
                  </span>
                </label>
              </div>
            </div>

            <div className="border-t pt-4 space-y-1.5" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Delivery & Platform Fee</span>
                <span>{formatCurrency(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Tax</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-base font-black pt-1.5 border-t" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
                <span>Total Amount</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button variant="ghost" onClick={() => setCheckoutModalOpen(false)}>Cancel</Button>
              <Button loading={placingOrder} onClick={() => placeGroceryOrder()}>Confirm & Place Order</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ── Product Card Component for Scrollable Rows ────────────────────────── */
function ProductCard({ product }) {
  const qty = usePandamartStore(s => s.getProductQty(product.id));
  const addItem = usePandamartStore(s => s.addItem);
  const removeItem = usePandamartStore(s => s.removeItem);

  const discountPercent = product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div
      className="w-40 shrink-0 snap-start rounded-2xl border p-3 flex flex-col justify-between h-64 relative group hover:shadow-md transition-shadow"
      style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
    >
      {/* Discount Badge */}
      {discountPercent > 0 && (
        <span className="absolute top-2 left-2 z-10 text-[10px] font-black text-white px-2 py-0.5 rounded-md" style={{ backgroundColor: 'var(--color-brand)' }}>
          {discountPercent}% OFF
        </span>
      )}

      {/* Image */}
      <div className="aspect-square w-full rounded-xl overflow-hidden mb-2 bg-neutral-100 flex items-center justify-center">
        <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
      </div>

      {/* Details */}
      <div className="flex-1 flex flex-col justify-between min-w-0">
        <div>
          <h4 className="text-xs font-bold line-clamp-2" style={{ color: 'var(--color-text-primary)' }}>
            {product.name}
          </h4>
          <p className="text-[10px] uppercase font-bold tracking-wider mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            {product.category}
          </p>
        </div>

        <div className="mt-2">
          {/* Price row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black" style={{ color: 'var(--color-brand)' }}>
              {formatCurrency(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-[10px] line-through" style={{ color: 'var(--color-text-muted)' }}>
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Stepper control */}
          <div className="mt-2.5 h-8 flex items-center justify-center">
            {qty === 0 ? (
              <button
                onClick={() => addItem(product)}
                className="w-full h-full rounded-xl flex items-center justify-center gap-1 text-xs font-black border text-brand cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                style={{ borderColor: 'var(--color-brand)', color: 'var(--color-brand)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            ) : (
              <div className="w-full h-full rounded-xl border flex items-center justify-between px-2" style={{ borderColor: 'var(--color-brand)' }}>
                <button onClick={() => removeItem(product.id)} className="p-1 cursor-pointer">
                  <Minus className="w-3 h-3 text-brand" style={{ color: 'var(--color-brand)' }} />
                </button>
                <span className="text-xs font-black text-brand" style={{ color: 'var(--color-brand)' }}>{qty}</span>
                <button onClick={() => addItem(product)} className="p-1 cursor-pointer">
                  <Plus className="w-3 h-3 text-brand" style={{ color: 'var(--color-brand)' }} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Product Card Component for Normal Grid Rows ───────────────────────── */
function ProductCardGrid({ product }) {
  const qty = usePandamartStore(s => s.getProductQty(product.id));
  const addItem = usePandamartStore(s => s.addItem);
  const removeItem = usePandamartStore(s => s.removeItem);

  return (
    <div
      className="rounded-2xl border p-3 flex gap-3 items-center group hover:shadow-sm transition-shadow"
      style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
    >
      <img src={product.image} alt={product.name} className="w-20 h-20 rounded-xl object-cover" />
      <div className="flex-1 min-w-0 flex flex-col justify-between h-20">
        <div>
          <h4 className="text-xs font-bold line-clamp-1" style={{ color: 'var(--color-text-primary)' }}>
            {product.name}
          </h4>
          <span className="text-xs font-black text-brand" style={{ color: 'var(--color-brand)' }}>
            {formatCurrency(product.price)}
          </span>
        </div>

        {/* Stepper control */}
        <div className="h-7 w-24 flex items-center justify-center">
          {qty === 0 ? (
            <button
              onClick={() => addItem(product)}
              className="w-full h-full rounded-xl flex items-center justify-center gap-1 text-xs font-black border text-brand cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              style={{ borderColor: 'var(--color-brand)', color: 'var(--color-brand)' }}
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          ) : (
            <div className="w-full h-full rounded-xl border flex items-center justify-between px-2" style={{ borderColor: 'var(--color-brand)' }}>
              <button onClick={() => removeItem(product.id)} className="p-1 cursor-pointer">
                <Minus className="w-3 h-3 text-brand" style={{ color: 'var(--color-brand)' }} />
              </button>
              <span className="text-xs font-black text-brand" style={{ color: 'var(--color-brand)' }}>{qty}</span>
              <button onClick={() => addItem(product)} className="p-1 cursor-pointer">
                <Plus className="w-3 h-3 text-brand" style={{ color: 'var(--color-brand)' }} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
