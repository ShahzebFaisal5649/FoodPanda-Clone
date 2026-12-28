import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from '../../features/cart/CartDrawer';

export function MainLayout() {
  const [cartOpen, setCartOpen] = useState(false);
  const { pathname } = useLocation();

  // Each page starts at the top.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <Header onCartOpen={() => setCartOpen(true)} />

      <main className="flex-1">
        <Outlet />
      </main>

      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />

      <Footer />
    </div>
  );
}
