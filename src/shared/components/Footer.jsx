import { Globe, RefreshCw } from 'lucide-react';
import { resetAndReseed } from '../services/db';
import toast from 'react-hot-toast';

export function Footer() {
  async function handleResetData() {
    if (window.confirm('Reset all demo data (restaurants, orders, reviews, users, promo codes)? All your manual changes will be lost.')) {
      try {
        await resetAndReseed();
        // Clear stores
        localStorage.removeItem('fp-cart');
        localStorage.removeItem('fp-favorites');
        localStorage.removeItem('fp-location');
        sessionStorage.removeItem('fp-auth');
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8 text-sm">
          <div>
            <h4 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Popular Cities</h4>
            <ul className="space-y-2" style={{ color: 'var(--color-text-secondary)' }}>
              <li><a href="#" className="hover:text-brand transition-colors">Food Delivery Islamabad</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Food Delivery Lahore</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Food Delivery Karachi</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Food Delivery Rawalpindi</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Customer Support</h4>
            <ul className="space-y-2" style={{ color: 'var(--color-text-secondary)' }}>
              <li><a href="#" className="hover:text-brand transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Refunds &amp; Returns</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Partner with Us</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Careers</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Terms &amp; Policies</h4>
            <ul className="space-y-2" style={{ color: 'var(--color-text-secondary)' }}>
              <li><a href="#" className="hover:text-brand transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">Security Information</a></li>
              <li><a href="#" className="hover:text-brand transition-colors">All Cuisines</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Language &amp; Region</h4>
            <div className="flex items-center gap-2 p-2.5 rounded-lg border w-fit" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }}>
              <Globe className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>English (Pakistan)</span>
            </div>
            <div className="mt-4 flex gap-3 text-2xl">
              <span>🇵🇰</span>
              <span>🐼</span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t text-center flex flex-col sm:flex-row items-center justify-between gap-4" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            <p className="text-xs text-left" style={{ color: 'var(--color-text-muted)' }}>
              © 2026 foodpanda Clone — built for internal skills demonstration purposes only.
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
          <div className="flex gap-4 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            <a href="#" className="hover:text-brand transition-colors">Press</a>
            <a href="#" className="hover:text-brand transition-colors">Security</a>
            <a href="#" className="hover:text-brand transition-colors">Sitemap</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
