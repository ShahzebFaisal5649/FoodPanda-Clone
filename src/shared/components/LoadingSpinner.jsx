import { clsx } from 'clsx';

export function LoadingSpinner({ size = 'md', className }) {
  const sizeMap = {
    sm: 'w-4 h-4',
    md: 'w-7 h-7',
    lg: 'w-12 h-12',
  };

  return (
    <div
      role="status"
      aria-label="Loading"
      className={clsx('rounded-full animate-spin border-2', sizeMap[size], className)}
      style={{
        borderColor: 'var(--color-brand)',
        borderTopColor: 'transparent',
      }}
    />
  );
}
