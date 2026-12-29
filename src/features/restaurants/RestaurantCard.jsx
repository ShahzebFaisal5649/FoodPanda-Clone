import { Link, useNavigate } from 'react-router-dom';
import { Clock, Bike, Heart, BadgePercent, Star } from 'lucide-react';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useFavoritesStore } from '../favorites/store/useFavoritesStore';
import { formatDeliveryTime } from '../../shared/utils/formatTime';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import toast from 'react-hot-toast';

export function RestaurantCard({ restaurant, mode }) {
  const { user } = useAuthStore();
  const { isFavorite, toggle } = useFavoritesStore();
  const navigate = useNavigate();

  const isFav = isFavorite(user?.id, restaurant.id, 'restaurant');

  function handleFavorite(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    const added = toggle(user.id, restaurant.id, 'restaurant');
    toast(added ? 'Added to favourites' : 'Removed from favourites', { duration: 2000 });
  }

  const priceRangeLabel = ['', '$', '$$', '$$$'][restaurant.priceRange] || '$$';

  return (
    <Link
      to={`/restaurant/${restaurant.id}`}
      id={`restaurant-card-${restaurant.id}`}
      className="group lift block rounded-[26px] overflow-hidden"
      data-reveal=""
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '2px solid var(--color-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
        <img
          src={restaurant.image}
          alt={restaurant.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />

        {/* Overlay badges */}
        <div className="absolute top-2.5 left-2.5 flex gap-1.5 flex-wrap">
          {!(restaurant.isOpen && restaurant.openNow) && (
            <span
              className="px-2 py-0.5 rounded-md text-xs font-semibold"
              style={{ backgroundColor: 'rgba(0,0,0,0.65)', color: '#fff' }}
            >
              {restaurant.isOpen ? 'Order ahead' : 'Closed'}
            </span>
          )}
          {restaurant.hasOffers && restaurant.isOpen && (
            <span
              className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold"
              style={{ backgroundColor: 'var(--color-brand-solid)', color: '#fff' }}
            >
              <BadgePercent className="w-3 h-3" />
              Offers
            </span>
          )}
        </div>

        {/* Favorite button */}
        <button
          onClick={handleFavorite}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 hover:scale-110"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
        >
          <Heart
            className="w-4 h-4"
            style={{
              color: isFav ? '#ff8a66' : '#fff',
              fill: isFav ? '#ff8a66' : 'none',
            }}
          />
        </button>

        {restaurant.isOpen && (
          <span className="absolute bottom-0 left-0 rounded-tr-2xl px-3.5 py-1.5 text-sm font-extrabold" style={{ background: '#FFD23F', color: '#1A1A1A', fontFamily: 'var(--font-display)' }}>
            {formatDeliveryTime(restaurant.deliveryTimeMins + restaurant.busyMins)}
          </span>
        )}

        {/* Closed overlay */}
        {!restaurant.isOpen && (
          <div className="absolute inset-0 bg-black/30" />
        )}
      </div>

      {/* Body */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3
            className="font-bold text-xl leading-tight line-clamp-1"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {restaurant.name}
          </h3>
          <span className="text-sm shrink-0" style={{ color: 'var(--color-text-muted)' }}>
            {priceRangeLabel}
          </span>
        </div>

        <p className="text-sm mb-2.5 line-clamp-1" style={{ color: 'var(--color-text-secondary)' }}>
          {restaurant.cuisines.join(' · ')}
        </p>

        {restaurant.matchedDish && (
          <p className="text-sm mb-2 font-semibold" style={{ color: 'var(--color-brand)' }}>Serves {restaurant.matchedDish}</p>
        )}

        {/* Stats row */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Rating */}
          <span className="flex items-center gap-1">
            <Star className="w-4 h-4" style={{ color: 'var(--color-rating)', fill: restaurant.reviewCount ? 'var(--color-rating)' : 'none' }} />
            {restaurant.reviewCount ? (
              <>
                <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{restaurant.rating.toFixed(1)}</span>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>({restaurant.reviewCount})</span>
              </>
            ) : <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>No reviews yet</span>}
          </span>

          {mode === 'pickup' ? (
            /* Pickup Stats: time + distance */
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
              <span className="text-sm font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                Ready in about {Math.max(10, Math.round(restaurant.deliveryTimeMins / 2)) + restaurant.busyMins} min
              </span>
            </span>
          ) : (
            <>
              {/* Delivery time */}
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  {formatDeliveryTime(restaurant.deliveryTimeMins + restaurant.busyMins)}
                </span>
              </span>

              {/* Delivery fee */}
              <span className="flex items-center gap-1">
                <Bike className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  {restaurant.deliveryFee === 0 ? 'Free' : formatCurrency(restaurant.deliveryFee)}
                </span>
              </span>
            </>
          )}
        </div>

        {/* Min order */}
        <p className="text-sm mt-2" style={{ color: 'var(--color-text-muted)' }}>
          Min. order: {formatCurrency(restaurant.minOrder)}
        </p>
      </div>
    </Link>
  );
}
