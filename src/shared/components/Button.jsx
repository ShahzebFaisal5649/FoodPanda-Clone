import { clsx } from 'clsx';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  disabled,
  loading,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-all duration-150 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'text-white hover:-translate-y-px active:translate-y-0',
    secondary:
      'border-2 hover:opacity-80',
    ghost:
      'hover:opacity-70 active:opacity-50',
    danger:
      'text-white hover:-translate-y-px',
  };

  const sizes = {
    xs: 'px-3 py-1.5 text-xs',
    sm: 'px-4 py-2 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const variantStyles = {
    primary: { backgroundColor: 'var(--color-brand)', color: '#fff' },
    secondary: { borderColor: 'var(--color-brand)', color: 'var(--color-brand)' },
    ghost: { color: 'var(--color-text-secondary)' },
    danger: { backgroundColor: 'var(--color-error)', color: '#fff' },
  };

  return (
    <button
      className={clsx(base, variants[variant], sizes[size], className)}
      style={variantStyles[variant]}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span
          className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'currentColor', borderTopColor: 'transparent' }}
        />
      )}
      {children}
    </button>
  );
}
