import { useQuery } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { useFavoritesStore } from './store/useFavoritesStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { fetchRestaurants } from '../restaurants/restaurantService';
import { RestaurantCard } from '../restaurants/RestaurantCard';
import { RestaurantCardSkeleton } from '../restaurants/RestaurantCardSkeleton';
import { EmptyState } from '../../shared/components/EmptyState';
import { useNavigate } from 'react-router-dom';

export function FavoritesPage() {
  const { user } = useAuthStore();
  const getFavoriteIds = useFavoritesStore((s) => s.getFavoriteIds);
  useFavoritesStore((s) => s.list);
  const navigate = useNavigate();

  const favIds = getFavoriteIds(user?.id);

  const { data: allRestaurants = [], isLoading } = useQuery({
    queryKey: ['restaurants', {}],
    queryFn: () => fetchRestaurants({}),
  });

  const favorites = allRestaurants.filter(r => favIds.includes(r.id));

  return (
    <div className="min-h-[calc(100vh-64px)]" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      {/* Header */}
      <div
        className="border-b py-6 px-4 sm:px-6"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--color-brand-light)' }}
          >
            <Heart className="w-5 h-5" style={{ color: 'var(--color-brand)', fill: 'var(--color-brand)' }} />
          </div>
          <div>
            <h1 className="text-xl font-black" style={{ color: 'var(--color-text-primary)' }}>My favourites</h1>
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              {favIds.length} saved restaurant{favIds.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => <RestaurantCardSkeleton key={i} />)}
          </div>
        ) : favorites.length === 0 ? (
          <EmptyState title="No favourites yet" text="Tap the heart on any restaurant and it will wait for you here." action="Browse restaurants" onAction={() => navigate('/restaurants')} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {favorites.map(r => <RestaurantCard key={r.id} restaurant={r} />)}
          </div>
        )}
      </div>
    </div>
  );
}
