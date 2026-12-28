import { Button } from './Button';

/** Illustrated placeholder with a clear next step. */
export function EmptyState({ title, text, action, onAction, className = '' }) {
  return (
    <div className={`rise flex flex-col items-center text-center gap-3 px-6 py-14 ${className}`}>
      <svg viewBox="0 0 200 140" className="w-44" aria-hidden="true">
        <ellipse cx="100" cy="126" rx="70" ry="8" fill="var(--color-bg-tertiary)" />
        <circle cx="100" cy="68" r="52" fill="var(--color-brand-light)" />
        <circle cx="100" cy="68" r="36" fill="var(--color-surface)" stroke="var(--color-brand)" strokeWidth="3" />
        <circle cx="88" cy="62" r="3.5" fill="var(--color-brand)" /><circle cx="112" cy="62" r="3.5" fill="var(--color-brand)" />
        <path d="M84 78q16 16 32 0" fill="none" stroke="var(--color-brand)" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M34 36v64M27 36v18a7 7 0 0 0 14 0V36M168 36c-12 8-12 30 0 34v30" fill="none" stroke="var(--color-text-secondary)" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <p className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>{title}</p>
      <p className="text-sm max-w-xs" style={{ color: 'var(--color-text-secondary)' }}>{text}</p>
      {action && <Button onClick={onAction}>{action}</Button>}
    </div>
  );
}
