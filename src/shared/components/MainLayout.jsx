import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { CommandPalette } from './CommandPalette';
import { CartDrawer } from '../../features/cart/CartDrawer';
import { useReveal } from '../hooks/useReveal';

export function MainLayout() {
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();

  // Each page starts at the top.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useReveal(pathname);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen flex flex-col has-tabbar" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <Header onCartOpen={() => setCartOpen(true)} onSearchOpen={() => setSearchOpen(true)} />
      <main className="flex-1">
        <div key={pathname} className="page-in"><Outlet /></div>
      </main>
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
      {searchOpen && <CommandPalette onClose={() => setSearchOpen(false)} />}
      <Footer />
    </div>
  );
}
