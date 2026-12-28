import { clsx } from 'clsx';
import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { label, error, helpText, leftIcon: LeftIcon, rightElement, className, id, ...props },
  ref
) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {LeftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <LeftIcon className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={clsx(
            'w-full rounded-lg px-4 py-2.5 text-sm transition-all duration-150',
            'border',
            'focus:outline-none',
            LeftIcon && 'pl-10',
            rightElement && 'pr-10',
            className
          )}
          style={{
            backgroundColor: 'var(--color-bg-secondary)',
            border: `1.5px solid ${error ? 'var(--color-error)' : 'var(--color-border)'}`,
            color: 'var(--color-text-primary)',
          }}
          onFocus={e => {
            e.target.style.borderColor = error ? 'var(--color-error)' : 'var(--color-brand)';
            e.target.style.boxShadow = error
              ? '0 0 0 3px rgba(187,40,0,0.12)'
              : '0 0 0 3px rgba(15,118,110,0.18)';
          }}
          onBlur={e => {
            e.target.style.borderColor = error ? 'var(--color-error)' : 'var(--color-border)';
            e.target.style.boxShadow = 'none';
          }}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p className="text-xs" style={{ color: 'var(--color-error)' }}>{error}</p>
      )}
      {helpText && !error && (
        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{helpText}</p>
      )}
    </div>
  );
});

export { Input };
