import { PhotoBanner } from '../../shared/components/PhotoBanner';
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
import { Categories, Offers } from './HomeSections';
import { EmptyState } from '../../shared/components/EmptyState';
import { SlidersHorizontal, Search } from 'lucide-react';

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
  const favourites = useFavoritesStore((s) => s.list);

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
    const ids = user ? favourites.filter((f) => f.type === 'restaurant').map((f) => f.id) : [];
    return restaurants.filter(r => ids.includes(r.id));
  }, [user, restaurants, favourites]);

  function handleClear() {
    setSearch('');
    setSelectedCuisines([]);
    setMinRating('');
    setPriceRanges([]);
    setHasOffers(false);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <PhotoBanner photo="together" title={`Order in ${selectedCity}`} note="Delivery or pickup from local kitchens. Pay in cash." className="mb-8">
        <div className="relative mt-5 max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--color-text-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search restaurants and dishes" placeholder="Dish, restaurant or cuisine" className="input-base w-full py-3 pl-11 pr-3 text-sm !rounded-full" />
        </div>
      </PhotoBanner>
      <Categories
        available={allCuisines}
        selected={selectedCuisines}
        onToggle={(c) => setSelectedCuisines(selectedCuisines.includes(c) ? selectedCuisines.filter((x) => x !== c) : [...selectedCuisines, c])}
      />
      <Offers />

      <div id="restaurants" className="flex items-center justify-between mb-6 scroll-mt-32">
        <div>
          <h2 className="text-2xl font-extrabold">All restaurants in {selectedCity}</h2>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{isLoading ? 'Loading' : `${restaurants.length} ${restaurants.length === 1 ? 'place matches' : 'places match'}`}</p>
        </div>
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
              <h3 className="text-lg font-extrabold mb-3">Deals near you</h3>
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
            <div className="text-center" style={{ color: 'var(--color-text-secondary)' }}>
              <EmptyState title="Nothing matches yet" text="Try removing a filter or searching for another cuisine." action="Clear filters" onAction={handleClear} />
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

