import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div
      className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6 text-center"
      style={{ backgroundColor: 'var(--color-bg-primary)' }}
    >
      <div className="text-8xl mb-6">🧭</div>
      <h1 className="text-5xl font-black mb-3" style={{ color: 'var(--color-brand)' }}>404</h1>
      <p className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
        Page not found
      </p>
      <p className="text-sm mb-8 max-w-xs" style={{ color: 'var(--color-text-secondary)' }}>
        Looks like this page went out for delivery and never came back.
      </p>
      <Link
        to="/"
        className="px-6 py-3 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
        style={{ backgroundColor: 'var(--color-brand)' }}
      >
        Back to Home
      </Link>
    </div>
  );
}
