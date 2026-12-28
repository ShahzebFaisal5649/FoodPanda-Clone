import { useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Star, Clock, Bike, Heart, MapPin, Plus,
  Send, Trash2,
} from 'lucide-react';
import { fetchRestaurantById } from '../restaurants/restaurantService';
import { fetchMenuItems, fetchReviews, addReview, deleteReview } from './menuService';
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

  const [activeCategory, setActiveCategory] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'reviews'
  const [dishQuery, setDishQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const categoryRefs = useRef({});

  const { data: restaurant, isLoading: loadingRestaurant } = useQuery({
    queryKey: ['restaurant', id],
    queryFn: () => fetchRestaurantById(id),
  });

  const { data: menuItems = [], isLoading: loadingMenu } = useQuery({
    queryKey: ['menu', id],
    queryFn: () => fetchMenuItems(id),
    enabled: !!id,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => fetchReviews(id),
    enabled: !!id,
  });

  const term = dishQuery.trim().toLowerCase();
  const shownItems = menuItems.filter(i => (!vegOnly || i.isVeg) && (!term || `${i.name} ${i.description}`.toLowerCase().includes(term)));
  const categories = [...new Set(shownItems.map(i => i.category))];
  const currentCategory = categories.includes(activeCategory) ? activeCategory : categories[0];

  // Review mutation
  const { mutate: submitReview, isPending: submittingReview } = useMutation({
    mutationFn: () => addReview({
      restaurantId: Number(id),
      userId: user.id,
      userName: user.name,
      rating: reviewRating,
      comment: reviewText.trim(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['restaurant', id] });
      setReviewText('');
      setReviewRating(5);
      toast.success('Review submitted!');
    },
    onError: () => toast.error('Failed to submit review.'),
  });

  const { mutate: removeReview } = useMutation({
    mutationFn: deleteReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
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

  function handleQuickAdd(item) {
    if (!restaurant.isOpen) { toast.error('This restaurant is closed right now'); return; }
    if (item.variants.length === 0 && item.addons.length === 0) {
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
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>Restaurant not found</p>
        <Link to="/" className="text-sm font-medium" style={{ color: 'var(--color-brand)' }}>← Back to listing</Link>
      </div>
    );
  }

  const avgRating = restaurant.rating.toFixed(1);

  return (
    <div style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      {/* ── Hero image ─────────────────────────────────────────────────────── */}
      <div className="relative h-60 sm:h-96 overflow-hidden">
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
          className="-mt-8 relative z-10 rounded-2xl p-5 sm:p-6 mb-2"
          style={{
            backgroundColor: 'var(--color-surface)',
            boxShadow: 'var(--shadow-modal)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-black mb-1" style={{ color: 'var(--color-text-primary)' }}>
                {restaurant.name}
              </h1>
              <p className="text-sm mb-3" style={{ color: 'var(--color-text-secondary)' }}>
                {restaurant.cuisines.join(' · ')}
              </p>

              {/* Stats grid */}
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <Stat icon={Star} iconColor="var(--color-rating)" label={`${avgRating} (${restaurant.reviewCount} reviews)`} />
                <Stat icon={Clock} label={formatDeliveryTime(restaurant.deliveryTimeMins)} />
                <Stat icon={Bike} label={restaurant.deliveryFee === 0 ? 'Free delivery' : `${formatCurrency(restaurant.deliveryFee)} delivery`} />
                <Stat icon={MapPin} label={restaurant.address} />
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

        {/* ── Tabs ─────────────────────────────────────────────────────────── */}
        <div
          className="flex border-b mb-6 sticky top-16 z-20 pt-2"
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
                              onAdd={() => handleQuickAdd(item)}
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

            <OrderPanel restaurant={restaurant} />
          </div>
        ) : (
          /* ── Reviews tab ─────────────────────────────────────────────── */
          <div className="max-w-2xl pb-16 space-y-6">
            <div
              className={`p-5 rounded-2xl ${!user ? 'cursor-pointer hover:shadow-sm transition-all' : ''}`}
              onClick={!user ? () => navigate(`/login?next=/restaurant/${id}`) : undefined}
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
              }}
            >
              <h3 className="text-base font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>
                Write a review
              </h3>
              {/* Star picker */}
              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map(s => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`${s} of 5 stars`}
                    onClick={user ? (e) => { e.stopPropagation(); setReviewRating(s); } : undefined}
                    style={{ cursor: !user ? 'pointer' : 'default' }}
                  >
                    <Star
                      className="w-6 h-6 transition-colors"
                      style={{
                        color: s <= (user ? reviewRating : 5) ? 'var(--color-rating)' : 'var(--color-border)',
                        fill: s <= (user ? reviewRating : 5) ? 'var(--color-rating)' : 'none',
                      }}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={user ? reviewText : ''}
                onChange={user ? e => setReviewText(e.target.value) : undefined}
                readOnly={!user}
                rows={3}
                placeholder="Share your experience..."
                className={`w-full px-4 py-3 rounded-xl text-sm focus:outline-none resize-none ${!user ? 'cursor-pointer pointer-events-none' : ''}`}
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  border: '1.5px solid var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
              />
              <Button
                onClick={user ? (e) => {
                  e.stopPropagation();
                  if (!reviewText.trim()) { toast.error('Please write something'); return; }
                  submitReview();
                } : undefined}
                loading={user ? submittingReview : false}
                className="mt-2"
                size="sm"
                style={{ pointerEvents: !user ? 'none' : 'auto' }}
              >
                <Send className="w-3.5 h-3.5" />
                Submit Review
              </Button>
            </div>

            {/* Review list */}
            {reviews.length === 0 ? (
              <p className="text-sm py-6 text-center" style={{ color: 'var(--color-text-muted)' }}>
                No reviews yet — be the first!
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
                        style={{ backgroundColor: 'var(--color-brand)' }}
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
      className="flex gap-4 p-4 rounded-2xl transition-all hover:shadow-md"
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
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
            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
            style={{ backgroundColor: 'var(--color-brand)' }}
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
