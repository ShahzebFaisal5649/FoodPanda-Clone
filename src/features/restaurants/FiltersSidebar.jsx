import { useState, useMemo } from 'react';
import { X, Search } from 'lucide-react';
import { Button } from '../../shared/components/Button';

const INITIAL_CUISINE_COUNT = 8;

export function FiltersSidebar({
  isOpen,
  onClose,
  sortBy,
  setSortBy = () => {},
  selectedCuisines = [],
  setSelectedCuisines = () => {},
  minRating,
  setMinRating = () => {},
  priceRanges = [],
  setPriceRanges = () => {},
  hasOffers,
  setHasOffers = () => {},
  cuisines = [],
  onClear = () => {},
  mode,
}) {
  const [cuisineSearch, setCuisineSearch] = useState('');
  const [showAllCuisines, setShowAllCuisines] = useState(false);

  function handlePriceToggle(range) {
    if (priceRanges.includes(range)) {
      setPriceRanges(priceRanges.filter(r => r !== range));
    } else {
      setPriceRanges([...priceRanges, range]);
    }
  }

  function handleCuisineToggle(c) {
    if (selectedCuisines.includes(c)) {
      setSelectedCuisines(selectedCuisines.filter(x => x !== c));
    } else {
      setSelectedCuisines([...selectedCuisines, c]);
    }
  }

  const sortOptionsList = mode === 'pickup'
    ? [
        { value: 'default', label: 'Relevance' },
        { value: 'delivery_fee', label: 'Lowest delivery fee' },
        { value: 'rating', label: 'Top rated' },
        { value: 'min_order', label: 'Lowest min. order' },
      ]
    : [
        { value: 'default', label: 'Relevance' },
        { value: 'delivery_time', label: 'Fastest delivery' },
        { value: 'delivery_fee', label: 'Lowest delivery fee' },
        { value: 'rating', label: 'Top rated' },
      ];

  const filteredCuisines = useMemo(() => {
    return cuisineSearch
      ? cuisines.filter(c => c.toLowerCase().includes(cuisineSearch.toLowerCase()))
      : cuisines;
  }, [cuisines, cuisineSearch]);

  const visibleCuisines = showAllCuisines ? filteredCuisines : filteredCuisines.slice(0, INITIAL_CUISINE_COUNT);

  return (
    <div className={`lg:block shrink-0 ${isOpen ? 'block' : 'hidden'} lg:w-72 lg:sticky lg:top-24 lg:self-start lg:z-10`}>
      {/* Backdrop (mobile only) */}
      <div
        className="fixed inset-0 z-40 transition-opacity lg:hidden"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)' }}
        onClick={onClose}
      />

      {/* Sidebar Panel */}
      <div
        className="fixed top-0 right-0 h-full w-full max-w-sm z-50 flex flex-col transition-transform duration-300 border-l lg:border-l-0 lg:border-r shadow-2xl lg:shadow-none lg:static lg:w-72 lg:h-auto lg:max-h-[calc(100vh-7rem)]"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <h2 className="text-lg font-black" style={{ color: 'var(--color-text-primary)' }}>Filters</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={onClear}
              className="text-xs font-bold transition-colors hover:opacity-80 px-2 py-1 rounded"
              style={{ color: 'var(--color-brand)' }}
            >
              Clear All
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors lg:hidden"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Sort By (radio list, matches real app) */}
          <div>
            <label className="block text-xs font-bold mb-2.5 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
              Sort by
            </label>
            <div className="space-y-1">
              {sortOptionsList.map(opt => {
                const active = sortBy === opt.value;
                return (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 py-1.5 cursor-pointer text-sm"
                    style={{ color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}
                  >
                    <input
                      type="radio"
                      name="sortBy"
                      checked={active}
                      onChange={() => setSortBy(opt.value)}
                      className="w-4 h-4"
                      style={{ accentColor: 'var(--color-brand)' }}
                    />
                    <span className={active ? 'font-semibold' : 'font-medium'}>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Quick filters */}
          <div>
            <label className="block text-xs font-bold mb-2.5 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
              Quick filters
            </label>
            <button
              onClick={() => setMinRating(minRating === '4.0' ? '' : '4.0')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={{
                backgroundColor: minRating === '4.0' ? 'var(--color-brand)' : 'var(--color-bg-secondary)',
                color: minRating === '4.0' ? '#fff' : 'var(--color-text-secondary)',
                border: `1px solid ${minRating === '4.0' ? 'var(--color-brand)' : 'var(--color-border)'}`,
              }}
            >
              Ratings 4+
            </button>
          </div>

          {/* Offers */}
          <div>
            <label className="block text-xs font-bold mb-2.5 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
              Offers
            </label>
            <label className="flex items-center gap-2.5 py-1 cursor-pointer text-sm" style={{ color: 'var(--color-text-primary)' }}>
              <input
                type="checkbox"
                checked={hasOffers}
                onChange={e => setHasOffers(e.target.checked)}
                className="w-4 h-4 rounded"
                style={{ accentColor: 'var(--color-brand)' }}
              />
              <span className="font-medium">Has offers</span>
            </label>
          </div>

          {/* Cuisines (searchable multi-select checklist, matches real app) */}
          <div>
            <label className="block text-xs font-bold mb-2.5 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
              Cuisines
            </label>
            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                value={cuisineSearch}
                onChange={e => setCuisineSearch(e.target.value)}
                placeholder="Search for cuisine"
                className="w-full pl-8 pr-3 py-2 rounded-lg text-xs focus:outline-none"
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
              />
            </div>
            <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
              {visibleCuisines.map(c => {
                const active = selectedCuisines.includes(c);
                return (
                  <label key={c} className="flex items-center gap-2.5 py-1 cursor-pointer text-sm" style={{ color: 'var(--color-text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => handleCuisineToggle(c)}
                      className="w-4 h-4 rounded"
                      style={{ accentColor: 'var(--color-brand)' }}
                    />
                    <span className="font-medium">{c}</span>
                  </label>
                );
              })}
              {filteredCuisines.length === 0 && (
                <p className="text-xs py-2" style={{ color: 'var(--color-text-muted)' }}>No cuisines match your search.</p>
              )}
            </div>
            {filteredCuisines.length > INITIAL_CUISINE_COUNT && (
              <button
                onClick={() => setShowAllCuisines(v => !v)}
                className="text-xs font-bold mt-2"
                style={{ color: 'var(--color-brand)' }}
              >
                {showAllCuisines ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>

          {/* Price */}
          <div>
            <label className="block text-xs font-bold mb-2.5 uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
              Price
            </label>
            <div className="flex gap-2">
              {[
                { value: 1, label: '$' },
                { value: 2, label: '$$' },
                { value: 3, label: '$$$' },
              ].map(opt => {
                const active = priceRanges.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    onClick={() => handlePriceToggle(opt.value)}
                    className="px-4 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{
                      backgroundColor: active ? 'var(--color-brand)' : 'var(--color-bg-secondary)',
                      color: active ? '#fff' : 'var(--color-text-secondary)',
                      border: `1px solid ${active ? 'var(--color-brand)' : 'var(--color-border)'}`,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer actions (mobile only) */}
        <div className="p-5 border-t flex gap-3 lg:hidden" style={{ borderColor: 'var(--color-border)' }}>
          <Button variant="ghost" className="flex-1" onClick={onClear}>Clear All</Button>
          <Button variant="primary" className="flex-1" onClick={onClose}>Apply Filters</Button>
        </div>
      </div>
    </div>
  );
}
