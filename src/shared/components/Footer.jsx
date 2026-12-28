import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { resetAndReseed } from '../services/db';
import toast from 'react-hot-toast';

export function Footer() {
  async function handleResetData() {
    if (window.confirm('Reset all demo data (restaurants, orders, reviews, users, promo codes)? All your manual changes will be lost.')) {
      try {
        await resetAndReseed();
        // Clear stores
        localStorage.removeItem('zr-cart');
        localStorage.removeItem('zr-favorites');
        localStorage.removeItem('zr-pantry');
        localStorage.removeItem('zr-location');
        sessionStorage.removeItem('zr-auth');
        toast.success('Demo data restored successfully! Reloading...');
        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      } catch (err) {
        toast.error('Failed to reset data');
      }
    }
  }

  return (
    <footer
      className="py-12 mt-16 border-t"
      style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link to="/" className="flex items-center gap-2 font-black" style={{ color: 'var(--color-brand)' }}><Logo size={28} /> Zestrun</Link>
          <nav className="flex gap-5 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            <Link to="/">Delivery</Link><Link to="/pickup">Pickup</Link><Link to="/pantry">Pantry</Link><Link to="/shops">Shops</Link>
          </nav>
        </div>

        <div className="pt-6 border-t text-center flex flex-col sm:flex-row items-center justify-between gap-4" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            <p className="text-xs text-left" style={{ color: 'var(--color-text-muted)' }}>
              Zestrun is a portfolio demo. Every business, person and price is made up.
            </p>
            <button
              onClick={handleResetData}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold hover:opacity-85 transition-opacity cursor-pointer text-white"
              style={{ backgroundColor: 'var(--color-brand)' }}
            >
              <RefreshCw className="w-3 h-3" />
              Reset Demo Data
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
