import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchRestaurants, fetchAllCuisines } from './restaurantService';
import { RestaurantCard } from './RestaurantCard';
import { RestaurantCardSkeleton } from './RestaurantCardSkeleton';
import { FiltersSidebar } from './FiltersSidebar';
import { useDebouncedValue } from '../../shared/hooks/useDebounce';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { ScrollableRow } from '../../shared/components/ScrollableRow';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useFavoritesStore } from '../favorites/store/useFavoritesStore';
import { SlidersHorizontal } from 'lucide-react';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function RestaurantListPage() {
  const { city: locationCity } = useLocationStore();
  const [searchParams] = useSearchParams();
  // The header search box navigates to /?q=..., so we read it here to actually apply it.
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const selectedCity = locationCity || 'Islamabad';
  const [sortBy, setSortBy] = useState('default');
  const [selectedCuisines, setSelectedCuisines] = useState([]);
  const [minRating, setMinRating] = useState('');
  const [priceRanges, setPriceRanges] = useState([]);
  const [hasOffers, setHasOffers] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 350);

  const { user } = useAuthStore();
  const { getFavoriteIds } = useFavoritesStore();

  // Keep the search box in sync if the header search is used again after landing on this page.
  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  const filters = {
    city: selectedCity === 'All Cities' ? undefined : selectedCity,
    search: debouncedSearch || undefined,
    cuisines: selectedCuisines.length ? selectedCuisines : undefined,
    sortBy,
    minRating: minRating || undefined,
    priceRanges: priceRanges.length ? priceRanges : undefined,
    hasOffers: hasOffers || undefined,
  };

  const { data: restaurants = [], isLoading } = useQuery({ queryKey: ['restaurants', filters], queryFn: () => fetchRestaurants(filters) });

  const { data: allCuisines = [] } = useQuery({ queryKey: ['cuisines'], queryFn: fetchAllCuisines });

  const favoriteRestaurants = useMemo(() => {
    if (!user) return [];
    const favIds = getFavoriteIds(user.id, 'restaurant');
    return restaurants.filter(r => favIds.includes(r.id));
  }, [user, restaurants, getFavoriteIds]);

  function handleClear() {
    setSearch('');
    setSelectedCuisines([]);
    setMinRating('');
    setPriceRanges([]);
    setHasOffers(false);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Greeting / promo banner — full width, sits above the Filters + grid row */}
      <div
        className="rounded-2xl overflow-hidden mb-6 relative"
        style={{ background: 'linear-gradient(110deg,#134e4a,#0f766e 55%,#b45309)', padding: '28px' }}
      >
        <h2 className="text-3xl font-extrabold text-white">{greeting()}{user ? `, ${user.name.split(' ')[0]}` : ''}</h2>
        <p className="text-white/90 mt-1">What are you craving today?</p>
        <div className="mt-4">
          <ScrollableRow>
            {(allCuisines || []).slice(0, 12).map(c => {
              const active = selectedCuisines.includes(c);
              return (
                <button
                  key={c}
                  onClick={() => setSelectedCuisines(active ? selectedCuisines.filter(x => x !== c) : [...selectedCuisines, c])}
                  className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap ${active ? 'bg-white text-brand' : 'bg-white/80 text-black'}`}
                >
                  {c}
                </button>
              );
            })}
          </ScrollableRow>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Restaurants</h1>
        <button
          onClick={() => setShowSidebar(true)}
          className="lg:hidden flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-semibold"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>
      </div>

      <div className="flex gap-8 min-w-0">
        <FiltersSidebar
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          sortBy={sortBy}
          setSortBy={setSortBy}
          selectedCuisines={selectedCuisines}
          setSelectedCuisines={setSelectedCuisines}
          minRating={minRating}
          setMinRating={setMinRating}
          priceRanges={priceRanges}
          setPriceRanges={setPriceRanges}
          hasOffers={hasOffers}
          setHasOffers={setHasOffers}
          cuisines={allCuisines}
          onClear={handleClear}
        />

        {/* min-w-0 is required here: without it, a flex child containing an
            overflow-x-auto scroller (ScrollableRow) refuses to shrink below
            its content width, which pushes the cards off the right edge of
            the screen instead of scrolling within their own container. */}
        <div className="flex-1 min-w-0">
          {/* Favorites row */}
          {favoriteRestaurants.length > 0 && (
            <section className="mb-8">
              <h3 className="text-lg font-extrabold mb-3">Your Favorites</h3>
              <ScrollableRow>
                {favoriteRestaurants.map(r => (
                  <div key={r.id} className="w-72 sm:w-80 shrink-0">
                    <RestaurantCard restaurant={r} />
                  </div>
                ))}
              </ScrollableRow>
            </section>
          )}

          {/* Deals banner */}
          {restaurants.some(r => r.hasOffers) && (
            <section className="mb-8">
              <h3 className="text-lg font-extrabold mb-3">Flash Deals</h3>
              <ScrollableRow>
                {restaurants.filter(r => r.hasOffers).slice(0, 8).map(r => (
                  <div key={r.id} className="w-72 sm:w-80 shrink-0">
                    <RestaurantCard restaurant={r} />
                  </div>
                ))}
              </ScrollableRow>
            </section>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => <RestaurantCardSkeleton key={i} />)}
            </div>
          ) : restaurants.length === 0 ? (
            <div className="text-center py-16" style={{ color: 'var(--color-text-secondary)' }}>
              <p className="font-semibold">No restaurants match your filters.</p>
              <button onClick={handleClear} className="mt-2 text-sm font-bold" style={{ color: 'var(--color-brand)' }}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {restaurants.map(r => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RestaurantListPage;
