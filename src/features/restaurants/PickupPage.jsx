import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchRestaurants, fetchAllCuisines } from './restaurantService';
import { RestaurantCard } from './RestaurantCard';
import { RestaurantCardSkeleton } from './RestaurantCardSkeleton';
import { FiltersSidebar } from './FiltersSidebar';
import { ScrollableRow } from '../../shared/components/ScrollableRow';
import { img } from '../../shared/utils/img';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { SlidersHorizontal } from 'lucide-react';

export function PickupPage() {
  const [showSidebar, setShowSidebar] = useState(false);
  const [sortBy, setSortBy] = useState('distance');
  const [selectedCuisines, setSelectedCuisines] = useState([]);
  const [minRating, setMinRating] = useState('');
  const [priceRanges, setPriceRanges] = useState([]);
  const [hasOffers, setHasOffers] = useState(false);

  const city = useLocationStore((s) => s.city);
  const filters = {
    city,
    sortBy,
    cuisines: selectedCuisines.length ? selectedCuisines : undefined,
    minRating: minRating || undefined,
    priceRanges: priceRanges.length ? priceRanges : undefined,
    hasOffers: hasOffers || undefined,
  };

  const { data: restaurants = [], isLoading } = useQuery({ queryKey: ['restaurants-pickup', filters], queryFn: () => fetchRestaurants(filters) });

  // Previously this page never fetched cuisines, so the Cuisines filter list
  // rendered empty on the Pickup page even though the sidebar supported it.
  const { data: allCuisines = [] } = useQuery({ queryKey: ['cuisines'], queryFn: fetchAllCuisines });

  function handleClear() {
    setSelectedCuisines([]);
    setMinRating('');
    setPriceRanges([]);
    setHasOffers(false);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="relative overflow-hidden rounded-3xl mb-8 text-white">
        <img src={img('dining-hall')} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg,rgba(6,30,28,.94),rgba(6,30,28,.35))' }} />
        <div className="relative p-8 sm:p-12">
          <h2 className="text-3xl font-extrabold">Skip the queue</h2>
          <p className="mt-1 text-white/80">Order ahead, walk in and collect. No delivery fee on pickup.</p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Pickup</h1>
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
          mode="pickup"
        />

        <div className="flex-1 min-w-0">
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
              {restaurants.map(r => <RestaurantCard key={r.id} restaurant={r} mode="pickup" />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PickupPage;
