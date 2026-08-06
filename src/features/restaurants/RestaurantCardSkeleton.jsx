export function RestaurantCardSkeleton() {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Image skeleton */}
      <div className="aspect-video skeleton" />

      {/* Content skeleton */}
      <div className="p-3.5 space-y-2.5">
        <div className="h-4 rounded-lg skeleton" style={{ width: '70%' }} />
        <div className="h-3 rounded-lg skeleton" style={{ width: '50%' }} />
        <div className="flex gap-3">
          <div className="h-3 rounded-lg skeleton" style={{ width: '30%' }} />
          <div className="h-3 rounded-lg skeleton" style={{ width: '25%' }} />
          <div className="h-3 rounded-lg skeleton" style={{ width: '20%' }} />
        </div>
        <div className="h-3 rounded-lg skeleton" style={{ width: '40%' }} />
      </div>
    </div>
  );
}
