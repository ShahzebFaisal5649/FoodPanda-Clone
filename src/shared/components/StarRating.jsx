import { Star } from 'lucide-react';

export function StarRating({ rating, size = 'sm', showValue = true }) {
  const sizeMap = { sm: 'w-3.5 h-3.5', md: 'w-4 h-4', lg: 'w-5 h-5' };
  const textSize = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' };

  return (
    <span className="inline-flex items-center gap-0.5">
      <Star
        className={sizeMap[size]}
        style={{ color: 'var(--color-rating)', fill: 'var(--color-rating)' }}
      />
      {showValue && (
        <span
          className={`font-semibold ${textSize[size]}`}
          style={{ color: 'var(--color-text-primary)' }}
        >
          {rating.toFixed(1)}
        </span>
      )}
    </span>
  );
}
