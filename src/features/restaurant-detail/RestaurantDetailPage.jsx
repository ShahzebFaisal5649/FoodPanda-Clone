import { useState, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../shared/services/api';
import { flyToCart } from '../../shared/utils/flyToCart';
import { todayLabel } from '../../../shared/hours';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Star, Clock, Bike, Heart, MapPin, Plus,
  Send, Trash2, Users,
} from 'lucide-react';
import { fetchRestaurantDetail } from '../restaurants/restaurantService';
import { addReview, deleteReview } from './menuService';
import { useCartStore } from '../cart/store/useCartStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useFavoritesStore } from '../favorites/store/useFavoritesStore';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDeliveryTime, formatRelativeTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { StarRating } from '../../shared/components/StarRating';
import { Button } from '../../shared/components/Button';
import { OrderPanel } from './OrderPanel';
import { AddItemModal } from './AddItemModal';
import toast from 'react-hot-toast';

export function RestaurantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isFavorite, toggle } = useFavoritesStore();
  const addItem = useCartStore(s => s.addItem);
  const cartItems = useCartStore(s => s.items);
  const queryClient = useQueryClient();
  const groupCode = useSearchParams()[0].get('group');

  async function addToGroup(line) {
    try {
      const { group } = await api(`/groups/${groupCode}/lines`, { method: 'POST', body: line });
      queryClient.setQueryData(['group', group.code], group);
      toast.success('Added to the group basket');
    } catch (e) { toast.error(e.message); }
  }

  async function startGroup() {
    if (!user) { navigate(`/login?next=/restaurant/${id}`); return; }
    try {
      const { group } = await api('/groups', { method: 'POST', body: { restaurantId: Number(id) } });
      navigate(`/group/${group.code}`);
    } catch (e) { toast.error(e.message); }
  }

  const [activeCategory, setActiveCategory] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'reviews'
  const [dishQuery, setDishQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const categoryRefs = useRef({});

  const { data, isLoading: loadingRestaurant, error } = useQuery({
    queryKey: ['restaurant', id, user?.id ?? null],
    queryFn: () => fetchRestaurantDetail(id),
    retry: false,
  });
  const restaurant = data?.restaurant;
  const menuItems = data?.items ?? [];
  const reviews = data?.reviews ?? [];
  const loadingMenu = loadingRestaurant;
  const canReview = !!data?.canReview;

  const term = dishQuery.trim().toLowerCase();
  const shownItems = menuItems.filter(i => (!vegOnly || i.isVeg) && (!term || `${i.name} ${i.description}`.toLowerCase().includes(term)));
  const categories = [...new Set(shownItems.map(i => i.category))];
  const currentCategory = categories.includes(activeCategory) ? activeCategory : categories[0];

  // Review mutation
  const { mutate: submitReview, isPending: submittingReview } = useMutation({
    mutationFn: () => addReview(id, { rating: reviewRating, comment: reviewText.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['restaurant', id] });
      queryClient.invalidateQueries({ queryKey: ['restaurants'] });
      setReviewText('');
      setReviewRating(5);
      toast.success('Review submitted!');
    },
    onError: (e) => toast.error(e.message),
  });

  const { mutate: removeReview } = useMutation({
    mutationFn: deleteReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['restaurant', id] });
      toast.success('Review deleted');
    },
  });

  const isFav = isFavorite(user?.id, restaurant?.id);

  function handleFavorite() {
    if (!user) { navigate(`/login?next=/restaurant/${id}`); return; }
    const added = toggle(user.id, restaurant.id);
    toast(added ? 'Added to favourites' : 'Removed from favourites', { duration: 2000 });
  }

  function handleQuickAdd(item, from) {
    if (!restaurant.isOpen) { toast.error('This restaurant is closed right now'); return; }
    if (item.variants.length === 0 && item.addons.length === 0) {
      if (groupCode) { addToGroup({ menuItemId: item.id, qty: 1 }); return; }
      const result = addItem({
        menuItemId: item.id,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        name: item.name,
        image: item.image,
        price: item.price,
        variantLabel: '-',
      });
      if (result === 'switched') {
        toast('Cart cleared for the new restaurant', { duration: 3000 });
      } else if (result === 'added') {
        flyToCart(from, item.image);
        toast.success(`${item.name} added to cart!`, { duration: 2000 });
      }
    } else {
      setSelectedItem(item);
    }
  }

  function scrollToCategory(cat) {
    setActiveCategory(cat);
    const el = categoryRefs.current[cat];
    if (el) {
      const offset = 180;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }

  function getItemCartQty(itemId) {
    return cartItems
      .filter(i => i.menuItemId === itemId && i.restaurantId === restaurant?.id)
      .reduce((sum, i) => sum + i.qty, 0);
  }

  if (loadingRestaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!restaurant) {
    const missing = !error || error.status === 404;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{missing ? 'Restaurant not found' : error.message}</p>
        <Link to="/restaurants" className="text-sm font-medium" style={{ color: 'var(--color-brand)' }}>← Back to listing</Link>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      {/* ── Hero image ─────────────────────────────────────────────────────── */}
      <div className="relative h-56 sm:h-80 overflow-hidden rounded-b-[36px]">
        <img src={restaurant.image} alt={restaurant.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/20" />

        {/* Back */}
        <button
          onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))}
          aria-label="Go back"
          className="absolute top-4 left-4 w-9 h-9 rounded-full flex items-center justify-center bg-black/40 text-white hover:opacity-80 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        {/* Fav */}
        <button
          onClick={handleFavorite}
          aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-black/40 hover:opacity-80 transition-opacity"
        >
          <Heart
            className="w-4 h-4"
            style={{ color: isFav ? '#fb7185' : '#fff', fill: isFav ? '#fb7185' : 'none' }}
          />
        </button>

        {/* Status badge */}
        {!restaurant.isOpen && (
          <div
            className="absolute bottom-4 left-4 px-3 py-1 rounded-full text-sm font-bold"
            style={{ backgroundColor: 'rgba(0,0,0,0.65)', color: '#fff' }}
          >
            Currently Closed
          </div>
        )}
      </div>

      {/* ── Restaurant info card ────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div
          className="rise -mt-12 relative z-10 rounded-[28px] p-5 sm:p-7 mb-2"
          style={{
            backgroundColor: 'var(--color-surface)',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--color-border)',
          }}
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl sm:text-4xl font-extrabold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                {restaurant.name}
              </h1>
              <p className="text-sm mb-3" style={{ color: 'var(--color-text-secondary)' }}>
                {restaurant.cuisines.join(' · ')}
              </p>

              {/* Stats grid */}
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <Stat icon={Star} iconColor="var(--color-rating)" label={restaurant.reviewCount ? `${restaurant.rating.toFixed(1)} (${restaurant.reviewCount} ${restaurant.reviewCount === 1 ? 'review' : 'reviews'})` : 'No reviews yet'} />
                <Stat icon={Clock} label={formatDeliveryTime(restaurant.deliveryTimeMins + restaurant.busyMins)} />
                <Stat icon={Bike} label={restaurant.deliveryFee === 0 ? 'Free delivery' : `${formatCurrency(restaurant.deliveryFee)} delivery`} />
                <Stat icon={MapPin} label={restaurant.address} />
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="tag">{todayLabel(restaurant.hours)}</span>
                {restaurant.busyMins > 0 && <span className="tag">Busy: allow {restaurant.busyMins} more minutes</span>}
                {restaurant.isOpen && !restaurant.openNow && <span className="tag">Closed now, order ahead at checkout</span>}
                {!groupCode && <button onClick={startGroup} className="chip"><Users className="w-4 h-4" />Start a group order</button>}
              </div>
            </div>

            {/* Min order */}
            <div
              className="text-center px-4 py-3 rounded-xl shrink-0"
              style={{ backgroundColor: 'var(--color-bg-secondary)' }}
            >
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Min. order</p>
              <p className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
                {formatCurrency(restaurant.minOrder)}
              </p>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm mt-4" style={{ color: 'var(--color-text-secondary)' }}>
            {restaurant.description}
          </p>
        </div>

        {groupCode && (
          <div className="block-butter rounded-[22px] px-5 py-3 my-3 flex flex-wrap items-center justify-between gap-3">
            <p className="font-bold">You are adding to a group order. Dishes go to the shared basket.</p>
            <Link to={`/group/${groupCode}`} className="btn3d btn-ink px-4 py-2 text-sm">Back to the group</Link>
          </div>
        )}

        {/* ── Tabs ─────────────────────────────────────────────────────────── */}
        <div
          className="flex border-b-2 mb-6 sticky top-16 z-20 pt-2"
          style={{ backgroundColor: 'var(--color-bg-primary)', borderColor: 'var(--color-border)' }}
        >
          {['menu', 'reviews'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-5 py-3 text-sm font-semibold capitalize border-b-2 transition-colors mr-2"
              style={{
                borderColor: activeTab === tab ? 'var(--color-brand)' : 'transparent',
                color: activeTab === tab ? 'var(--color-brand)' : 'var(--color-text-secondary)',
              }}
            >
              {tab === 'reviews' ? `Reviews (${reviews.length})` : 'Menu'}
            </button>
          ))}
        </div>

        {activeTab === 'menu' ? (
          <div className="flex gap-6 pb-16">
            {/* ── Category sidebar (desktop) ──────────────────────────── */}
            <aside className="hidden lg:block w-52 shrink-0">
              <div className="sticky top-36 space-y-1">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => scrollToCategory(cat)}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
                    style={{
                      backgroundColor: currentCategory === cat ? 'var(--color-brand-light)' : 'transparent',
                      color: currentCategory === cat ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </aside>

            {/* ── Menu items ─────────────────────────────────────────── */}
            <div className="flex-1 min-w-0">
              {/* Mobile category scroll */}
              <div className="lg:hidden flex gap-2 overflow-x-auto pb-3 mb-4">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => scrollToCategory(cat)}
                    className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: currentCategory === cat ? 'var(--color-brand)' : 'var(--color-bg-secondary)',
                      color: currentCategory === cat ? '#fff' : 'var(--color-text-secondary)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 mb-5">
                <input
                  type="search"
                  value={dishQuery}
                  onChange={e => setDishQuery(e.target.value)}
                  placeholder="Search this menu"
                  aria-label="Search this menu"
                  className="input-base flex-1 min-w-40 px-4 py-2 text-sm"
                />
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input type="checkbox" checked={vegOnly} onChange={e => setVegOnly(e.target.checked)} style={{ accentColor: 'var(--color-brand)' }} />
                  Vegetarian only
                </label>
              </div>

              {!loadingMenu && shownItems.length === 0 && (
                <p className="py-10 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>No dishes match. Try another word or turn off the vegetarian filter.</p>
              )}

              {loadingMenu ? (
                <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
              ) : (
                <div className="space-y-8">
                  {categories.map(cat => {
                    const items = shownItems.filter(i => i.category === cat);
                    return (
                      <div key={cat} ref={el => categoryRefs.current[cat] = el}>
                        <h2
                          className="text-lg font-bold mb-4"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {cat}
                        </h2>
                        <div className="space-y-3">
                          {items.map(item => (
                            <MenuItemRow
                              key={item.id}
                              item={item}
                              cartQty={getItemCartQty(item.id)}
                              isRestaurantOpen={restaurant.isOpen}
                              onAdd={(e) => handleQuickAdd(item, e.currentTarget)}
                              onCustomize={() => (restaurant.isOpen ? setSelectedItem(item) : toast.error('This restaurant is closed right now'))}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {!groupCode && <OrderPanel restaurant={restaurant} />}
          </div>
        ) : (
          /* ── Reviews tab ─────────────────────────────────────────────── */
          <div className="max-w-2xl pb-16 space-y-6">
            {canReview ? (
              <form className="p-5 rounded-2xl border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
                onSubmit={(e) => { e.preventDefault(); if (reviewText.trim().length < 3) toast.error('Please write a few words'); else submitReview(); }}>
                <h3 className="text-base font-bold mb-3">Rate your experience</h3>
                <div className="flex gap-1 mb-3">
                  {[1, 2, 3, 4, 5].map(s => (
                    <button key={s} type="button" aria-label={`${s} of 5 stars`} aria-pressed={reviewRating === s} onClick={() => setReviewRating(s)} className="cursor-pointer transition-transform hover:scale-110">
                      <Star className="w-6 h-6" style={{ color: s <= reviewRating ? 'var(--color-rating)' : 'var(--color-border-strong)', fill: s <= reviewRating ? 'var(--color-rating)' : 'none' }} />
                    </button>
                  ))}
                </div>
                <textarea value={reviewText} onChange={e => setReviewText(e.target.value.slice(0, 500))} rows={3} aria-label="Your review" placeholder="Share your experience..." className="input-base w-full px-4 py-3 text-sm resize-none" />
                <Button type="submit" loading={submittingReview} className="mt-2" size="sm"><Send className="w-3.5 h-3.5" />Submit review</Button>
              </form>
            ) : (
              <p className="p-5 rounded-2xl border text-sm" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
                {user ? 'You can review this kitchen after you order from it.' : <><Link to={`/login?next=/restaurant/${id}`} className="font-semibold underline" style={{ color: 'var(--color-brand)' }}>Log in</Link> to review kitchens you have ordered from.</>}
              </p>
            )}

            {/* Review list */}
            {reviews.length === 0 ? (
              <p className="text-sm py-6 text-center" style={{ color: 'var(--color-text-muted)' }}>
                No reviews yet.
              </p>
            ) : (
              reviews.map(review => (
                <div
                  key={review.id}
                  className="p-5 rounded-2xl"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: 'var(--color-brand-solid)' }}
                      >
                        {review.userName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                          {review.userName}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          {formatRelativeTime(new Date(review.createdAt))}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StarRating rating={review.rating} size="sm" />
                      {(user?.id === review.userId || user?.isAdmin) && (
                        <button
                          onClick={() => removeReview(review.id)}
                          className="hover:opacity-70 transition-opacity"
                          style={{ color: 'var(--color-error)' }}
                          aria-label="Delete review"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {review.comment}
                  </p>
                  {review.reply && (
                    <p className="mt-3 pl-3 border-l-2 text-sm" style={{ borderColor: 'var(--color-brand)', color: 'var(--color-text-secondary)' }}>
                      <strong className="block" style={{ color: 'var(--color-text-primary)' }}>Reply from {restaurant.name}</strong>{review.reply}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* AddItemModal */}
      {selectedItem && (
        <AddItemModal
          item={selectedItem}
          restaurant={restaurant}
          onAdd={groupCode ? addToGroup : undefined}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, iconColor }) {
  return (
    <span className="flex items-center gap-1.5">
      <Icon
        className="w-4 h-4 shrink-0"
        style={{ color: iconColor || 'var(--color-text-muted)', fill: iconColor ? iconColor : 'none' }}
      />
      <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{label}</span>
    </span>
  );
}

function MenuItemRow({ item, cartQty, isRestaurantOpen, onAdd, onCustomize }) {
  const hasVariants = item.variants.length > 0 || item.addons.length > 0;

  return (
    <div
      className="lift zoom flex gap-4 p-4 rounded-[22px]" data-reveal=""
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '2px solid var(--color-border)',
      }}
    >
      {/* Item details */}
      <div className="flex-1 min-w-0">
        {item.isPopular && (
          <span
            className="inline-block mb-1 px-2 py-0.5 rounded-full text-xs font-semibold"
            style={{ backgroundColor: 'var(--color-brand-light)', color: 'var(--color-brand)' }}
          >
            Popular{item.isVeg ? ' · Vegetarian' : ''}
          </span>
        )}
        <h3 className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
          {item.name}
        </h3>
        <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--color-text-secondary)' }}>
          {item.description}
        </p>
        <p className="text-sm font-bold mt-2" style={{ color: 'var(--color-brand)' }}>
          {formatCurrency(item.price)}
        </p>
      </div>

      {/* Image + Add button */}
      <div className="relative shrink-0">
        <img
          src={item.image}
          alt={item.name}
          className="w-24 h-24 sm:w-32 sm:h-28 rounded-xl object-cover"
        />
        {isRestaurantOpen && (
          <button
            onClick={hasVariants ? onCustomize : onAdd}
            className="absolute -bottom-2 -right-2 btn3d w-9 h-9 flex items-center justify-center text-white cursor-pointer"
            style={{ backgroundColor: 'var(--color-brand-solid)' }}
            aria-label={`Add ${item.name} to cart`}
          >
            {cartQty > 0 ? (
              <span className="text-xs font-bold">{cartQty}</span>
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
