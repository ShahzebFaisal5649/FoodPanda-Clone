import { Button } from './Button';

/** A photographed placeholder with a clear next step. */
export function EmptyState({ title, text, action, onAction, photo = 'counter', className = '' }) {
  return (
    <div className={`rise flex flex-col items-center text-center gap-3 px-6 py-14 ${className}`}>
      <img src={`/photos/${photo}.webp`} alt="" className="w-full max-w-xs h-40 object-cover rounded-[20px] mb-2" style={{ boxShadow: '0 22px 34px -24px rgb(20 10 5 / .7)' }} />
      <p className="text-lg font-extrabold" style={{ color: 'var(--color-text-primary)' }}>{title}</p>
      <p className="text-sm max-w-xs" style={{ color: 'var(--color-text-secondary)' }}>{text}</p>
      {action && <Button onClick={onAction}>{action}</Button>}
    </div>
  );
}
