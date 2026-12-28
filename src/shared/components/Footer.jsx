import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer
      className="py-12 mt-16 border-t"
      style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link to="/" className="flex items-center gap-2 font-black" style={{ color: 'var(--color-brand)' }}><Logo size={28} /> Zestrun</Link>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            <Link to="/restaurants">Delivery</Link><Link to="/pickup">Pickup</Link><Link to="/pantry">Pantry</Link><Link to="/shops">Shops</Link><Link to="/signup?as=partner">List your kitchen</Link>
          </nav>
        </div>

        <p className="pt-6 border-t text-xs" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
          © {new Date().getFullYear()} Zestrun. Cash on delivery only. A portfolio service: the kitchens listed by Zestrun are illustrative and no food is dispatched from them. Photos from Unsplash.
        </p>
      </div>
    </footer>
  );
}
