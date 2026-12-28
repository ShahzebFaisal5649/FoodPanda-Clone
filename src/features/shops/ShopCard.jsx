import { Heart, Clock, Bike, Star } from 'lucide-react';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useFavoritesStore } from '../favorites/store/useFavoritesStore';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export function ShopCard({ shop }) {
  const { user } = useAuthStore();
  const { isFavorite, toggle } = useFavoritesStore();
  const navigate = useNavigate();

  const isFav = isFavorite(user?.id, shop.id, 'shop');

  function handleFavorite(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate(`/login?next=/shops`);
      return;
    }
    const added = toggle(user.id, shop.id, 'shop');
    toast(added ? `❤️ Saved ${shop.name} to favorites` : `Removed ${shop.name} from favorites`, { duration: 2000 });
  }

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/shops/${shop.id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/shops/${shop.id}`)}
      className="cursor-pointer group relative rounded-2xl overflow-hidden border transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Image Container */}
      <div className="relative aspect-video overflow-hidden bg-neutral-100">
        <img
          src={shop.image}
          alt={shop.name}
          className="w-full h-full object-cover transition-transform duration-350 group-hover:scale-105"
          loading="lazy"
        />

        {/* Shop Type Badge */}
        <span
          className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg text-[10px] font-black text-white"
          style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
        >
          {shop.shopType}
        </span>

        {/* Special Offer badge */}
        {shop.hasOffers && (
          <span
            className="absolute top-2.5 left-28 px-2.5 py-0.5 rounded-lg text-[10px] font-black text-white"
            style={{ backgroundColor: 'var(--color-brand)' }}
          >
            OFFERS
          </span>
        )}

        {/* Favorite heart icon */}
        <button
          onClick={handleFavorite}
          type="button"
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
        >
          <Heart
            className="w-4 h-4"
            style={{
              color: isFav ? '#fb7185' : '#fff',
              fill: isFav ? '#fb7185' : 'none',
            }}
          />
        </button>
      </div>

      {/* Details */}
      <div className="p-3.5 space-y-2">
        <h3
          className="font-bold text-sm leading-tight line-clamp-1"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {shop.name}
        </h3>

        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            {shop.deliveryTimeMins} mins
          </span>
          <span className="flex items-center gap-1">
            <Bike className="w-3.5 h-3.5 text-neutral-400" />
            {shop.deliveryFee === 0 ? 'Free' : formatCurrency(shop.deliveryFee)}
          </span>
        </div>
      </div>
    </div>
  );
}
