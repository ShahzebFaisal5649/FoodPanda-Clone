import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchRestaurants, fetchAllCuisines } from './restaurantService';
import { RestaurantCard } from './RestaurantCard';
import { RestaurantCardSkeleton } from './RestaurantCardSkeleton';
import { FiltersSidebar } from './FiltersSidebar';
import { Scene3D } from '../../shared/three/Scene3D';
import { img } from '../../shared/utils/img';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { SlidersHorizontal } from 'lucide-react';

const loadCity = () => import('../../shared/three/cityScene').then((m) => m.createCityScene);

export function PickupPage() {
  const [showSidebar, setShowSidebar] = useState(false);
  const [sortBy, setSortBy] = useState('default');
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
      <div className="block-butter rounded-[32px] overflow-hidden mb-8 grid md:grid-cols-[1fr_1.2fr] items-center rise">
        <div className="p-7 sm:p-10">
          <h2 className="text-4xl font-extrabold">Skip the queue</h2>
          <p className="mt-2 font-semibold">Order ahead, walk in and collect. No delivery fee on pickup.</p>
        </div>
        <Scene3D load={loadCity} className="h-60 md:h-72" label="A model of city blocks with kitchens and riders"
          fallback={<img src={img('dining-hall')} alt="" className="w-full h-60 md:h-72 object-cover" />} />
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

