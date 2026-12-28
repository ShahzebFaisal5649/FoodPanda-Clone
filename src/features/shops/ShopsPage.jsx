import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, ChevronDown, Store, X, Heart } from 'lucide-react';
import { db } from '../../shared/services/db';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useFavoritesStore } from '../favorites/store/useFavoritesStore';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { ShopCard } from './ShopCard';
import { RestaurantCardSkeleton } from '../restaurants/RestaurantCardSkeleton';
import { Button } from '../../shared/components/Button';

const SHOP_TYPES = [
  'Pharmacy',
  'Convenience',
  'Beauty',
  'Bakery & Dessert',
  'Fresh Bazaar',
  'Fruits & Vegetables',
  'Frozen Food',
  'Health & Beauty'
];

export function ShopsPage() {
  const { user } = useAuthStore();
  const { getFavoriteIds } = useFavoritesStore();
  const favIds = getFavoriteIds(user?.id, 'shop');
  const { city } = useLocationStore();

  const [selectedTypes, setSelectedTypes] = useState([]);
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [search, setSearch] = useState('');

  // Fetch shops
  const { data: allShops = [], isLoading } = useQuery({
    queryKey: ['shops', city],
    queryFn: async () => {
      const shops = await db.shops.toArray();
      // Filter by city if set
      if (city) {
        return shops.filter(s => s.city.toLowerCase() === city.toLowerCase());
      }
      return shops;
    }
  });

  // Filtered shops for the main grid
  const filteredShops = allShops.filter(s => {
    const matchesSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.shopType.toLowerCase().includes(search.toLowerCase());
    const matchesOffers = !onlyOffers || s.hasOffers;
    const matchesType = selectedTypes.length === 0 || selectedTypes.includes(s.shopType);
    return matchesOffers && matchesType && matchesSearch;
  });

  // Popular Shops
  const popularShops = [...allShops].sort((a, b) => a.deliveryTimeMins - b.deliveryTimeMins);

  // Deals & Discounts
  const discountShops = allShops.filter(s => s.hasOffers);

  // Shop by store
  const shopByStore = [...allShops].sort((a, b) => a.name.localeCompare(b.name));

  // Favorites list
  const favoriteShops = allShops.filter(s => favIds.includes(s.id));

  function handleTypeToggle(type) {
    if (selectedTypes.includes(type)) {
      setSelectedTypes(selectedTypes.filter(t => t !== type));
    } else {
      setSelectedTypes([...selectedTypes, type]);
    }
  }

  function clearFilters() {
    setSelectedTypes([]);
    setOnlyOffers(false);
  }

  const hasActiveFilters = selectedTypes.length > 0 || onlyOffers;

  useEffect(() => {
    if (import.meta.env && import.meta.env.DEV) {
      console.debug('[ShopsPage] Debug:', {
        selectedTypes,
        onlyOffers,
        search,
        totalShops: allShops.length,
        matchedShops: filteredShops.length,
      });
    }
  }, [selectedTypes, onlyOffers, search, allShops.length, filteredShops.length]);

  return (
    <div className="min-h-[calc(100vh-112px)] flex bg-neutral-50 dark:bg-neutral-900" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      
      {/* ── Left Filters Sidebar (Desktop) ────────────────────────────────── */}
      <aside
        className="w-64 border-r hidden md:block shrink-0 p-5 space-y-6 sticky top-28 h-[calc(100vh-112px)] overflow-y-auto"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <div>
          <h3 className="text-base font-extrabold mb-4 px-1" style={{ color: 'var(--color-text-primary)' }}>
            Shop Filters
          </h3>
          
          {/* Offers toggle */}
          <label className="flex items-center justify-between p-3 rounded-xl cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800 border" style={{ borderColor: 'var(--color-border)' }}>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-primary)' }}>Offers Only</span>
            <input
              type="checkbox"
              checked={onlyOffers}
              onChange={e => setOnlyOffers(e.target.checked)}
              className="w-4 h-4 accent-brand animate-fade-in"
              style={{ accentColor: 'var(--color-brand)' }}
            />
          </label>
        </div>

        {/* Shop Type Checklist */}
        <div>
          <label className="block text-xs font-bold mb-3 uppercase tracking-wider px-1 text-neutral-400">
            Shop Categories
          </label>
          <div className="space-y-2.5">
            {SHOP_TYPES.map(type => {
              const isChecked = selectedTypes.includes(type);
              return (
                <label key={type} className="flex items-center gap-2.5 text-sm font-semibold cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleTypeToggle(type)}
                    className="w-4 h-4 accent-brand rounded"
                    style={{ accentColor: 'var(--color-brand)' }}
                  />
                  <span>{type}</span>
                </label>
              );
            })}
          </div>
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" className="w-full" onClick={clearFilters}>Reset Filters</Button>
        )}
      </aside>

      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>
            Shops in {city || 'your area'}
          </h1>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search shops or categories"
                className="w-full pl-3 pr-10 py-2 rounded-xl text-sm focus:outline-none"
                style={{ backgroundColor: 'var(--color-bg-secondary)', border: '1.5px solid var(--color-border)', color: 'var(--color-text-primary)' }}
              />
            </div>
            <button
            onClick={() => setShowSidebar(true)}
            className="md:hidden flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm font-bold cursor-pointer"
            style={{
              borderColor: hasActiveFilters ? 'var(--color-brand)' : 'var(--color-border)',
              backgroundColor: hasActiveFilters ? 'var(--color-brand-light)' : 'var(--color-surface)',
              color: hasActiveFilters ? 'var(--color-brand)' : 'var(--color-text-primary)'
            }}
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
          </div>
        </div>

        {/* Favorites list promo banner */}
        {!bannerDismissed && favoriteShops.length === 0 && (
          <div
            className="p-5 rounded-2xl flex items-start justify-between gap-4 border relative"
            style={{ backgroundColor: 'var(--color-brand-light)', borderColor: 'var(--color-brand)' }}
          >
            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--color-brand)' }}>
                <Heart className="w-5 h-5 text-white fill-white animate-pulse" />
              </div>
              <div>
                <h4 className="text-sm font-black" style={{ color: 'var(--color-brand)' }}>
                  Build your Favourites list
                </h4>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                  Save the places you love. Click the heart on any vendor to add it to your Favourites.
                </p>
                <button
                  onClick={() => {
                    const el = document.getElementById('full-shops-grid');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="mt-2.5 px-4 py-1.5 rounded-xl text-xs font-black text-white hover:opacity-90 transition-opacity cursor-pointer"
                  style={{ backgroundColor: 'var(--color-brand)' }}
                >
                  Start exploring
                </button>
              </div>
            </div>
            <button
              onClick={() => setBannerDismissed(true)}
              className="text-neutral-400 hover:text-neutral-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {isLoading ? (
          /* Skeletons */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <RestaurantCardSkeleton key={i} />
            ))}
          </div>
        ) : allShops.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-5xl mb-4">🏪</p>
            <p className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>No shops found</p>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>Try selecting another city.</p>
          </div>
        ) : (
          <>
            {/* Favorites shops list */}
            {user && favoriteShops.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Your Favorite Shops</h3>
                <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {favoriteShops.map(s => (
                    <div key={s.id} className="w-72 shrink-0 snap-start">
                      <ShopCard shop={s} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Popular Shops */}
            {!hasActiveFilters && popularShops.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Popular Shops</h3>
                <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {popularShops.map(s => (
                    <div key={s.id} className="w-72 shrink-0 snap-start">
                      <ShopCard shop={s} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Deals & Discounts Here */}
            {!hasActiveFilters && discountShops.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Deals & Discounts Here!</h3>
                <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {discountShops.map(s => (
                    <div key={s.id} className="w-72 shrink-0 snap-start">
                      <ShopCard shop={s} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Shop by store */}
            {!hasActiveFilters && shopByStore.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>Shop by Store</h3>
                <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x">
                  {shopByStore.map(s => (
                    <div key={s.id} className="w-72 shrink-0 snap-start">
                      <ShopCard shop={s} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Full grid */}
            <section id="full-shops-grid" className="border-t pt-8 space-y-4" style={{ borderColor: 'var(--color-border)' }}>
              <h3 className="text-lg font-extrabold animate-fade-in" style={{ color: 'var(--color-text-primary)' }}>
                {hasActiveFilters ? 'Filtered Shops' : 'All Shops'}
              </h3>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                {filteredShops.length} shop{filteredShops.length !== 1 ? 's' : ''} available
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredShops.map(s => (
                  <ShopCard key={s.id} shop={s} />
                ))}
                {filteredShops.length === 0 && (
                  <div className="col-span-full py-16 text-center">
                    <p className="text-sm font-bold" style={{ color: 'var(--color-text-secondary)' }}>No shops match these filter criteria.</p>
                    <button onClick={clearFilters} className="mt-3 text-xs font-bold text-brand" style={{ color: 'var(--color-brand)' }}>
                      Reset filters
                    </button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* ── Mobile Filters Sidebar Overlay ────────────────────────────────── */}
      {showSidebar && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setShowSidebar(false)} />
          <div
            className="fixed top-0 right-0 h-full w-80 max-w-[85vw] z-50 p-5 flex flex-col justify-between"
            style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-drawer)' }}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <h3 className="font-extrabold text-base" style={{ color: 'var(--color-text-primary)' }}>Filters</h3>
                <button onClick={() => setShowSidebar(false)} className="cursor-pointer">
                  <X className="w-5 h-5 text-neutral-400" />
                </button>
              </div>

              {/* Offers toggle */}
              <label className="flex items-center justify-between p-3 rounded-xl cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800 border" style={{ borderColor: 'var(--color-border)' }}>
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-primary)' }}>Offers Only</span>
                <input
                  type="checkbox"
                  checked={onlyOffers}
                  onChange={e => setOnlyOffers(e.target.checked)}
                  className="w-4 h-4 accent-brand"
                  style={{ accentColor: 'var(--color-brand)' }}
                />
              </label>

              {/* Shop types */}
              <div>
                <label className="block text-xs font-bold mb-3 uppercase tracking-wider px-1 text-neutral-400">
                  Shop Categories
                </label>
                <div className="space-y-2.5 max-h-[50vh] overflow-y-auto">
                  {SHOP_TYPES.map(type => {
                    const isChecked = selectedTypes.includes(type);
                    return (
                      <label key={type} className="flex items-center gap-2.5 text-sm font-semibold cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleTypeToggle(type)}
                          className="w-4 h-4 accent-brand rounded"
                          style={{ accentColor: 'var(--color-brand)' }}
                        />
                        <span>{type}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <Button variant="ghost" className="flex-1" onClick={() => { clearFilters(); setShowSidebar(false); }}>Reset</Button>
              <Button className="flex-1" onClick={() => setShowSidebar(false)}>Apply</Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
