import { X } from 'lucide-react';
import { useEffect } from 'react';

export const card = { backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' };

export function Title({ children, note, action }) {
  return (
    <div className="flex items-start justify-between flex-wrap gap-3">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold">{children}</h1>
        {note && <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{note}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, text, action }) {
  return (
    <div className="rise rounded-2xl border p-10 text-center" style={card}>
      <p className="font-bold text-lg">{title}</p>
      <p className="text-sm mt-1 mb-4" style={{ color: 'var(--color-text-secondary)' }}>{text}</p>
      {action}
    </div>
  );
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-1 text-xs font-semibold ${className}`} style={{ color: 'var(--color-text-secondary)' }}>
      {label}
      {children}
    </label>
  );
}

export function Dialog({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3" style={{ backgroundColor: 'var(--color-surface-overlay)' }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="rise w-full max-w-xl rounded-2xl flex flex-col max-h-[92vh]" style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-modal)' }}>
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <h2 className="font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto">{children}</div>
        <div className="flex gap-3 px-5 py-4 border-t" style={{ borderColor: 'var(--color-border)' }}>{footer}</div>
      </div>
    </div>
  );
}
