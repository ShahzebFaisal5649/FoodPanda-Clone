import { Suspense } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { LayoutDashboard, UtensilsCrossed, Pizza, Tag, ShoppingBag, Users, LogOut, Star, ArrowLeft, BarChart3, LifeBuoy } from 'lucide-react';
import { useAuthStore } from '../auth/store/useAuthStore';
import { signOut } from '../auth/session';
import { Logo } from '../../shared/components/Logo';
import { ThemeToggle } from '../../shared/components/ThemeToggle';
import { Notifications } from '../../shared/components/Notifications';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/insights', label: 'Insights', icon: BarChart3 },
  { to: '/admin/support', label: 'Help requests', icon: LifeBuoy },
  { to: '/admin/restaurants', label: 'Kitchens', icon: UtensilsCrossed },
  { to: '/admin/menu-items', label: 'Menus', icon: Pizza },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/promo-codes', label: 'Promo codes', icon: Tag, admin: true },
  { to: '/admin/users', label: 'Users', icon: Users, admin: true },
];

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      <aside className="block-ink w-full md:w-60 md:h-screen md:sticky md:top-0 flex flex-col shrink-0 min-w-0">
        <div className="flex items-center gap-2 p-4">
          <Logo size={32} />
          <div className="min-w-0">
            <p className="text-lg font-extrabold leading-tight" style={{ fontFamily: 'var(--font-display)', color: '#FFD23F' }}>Kitchen studio</p>
            <p className="text-xs truncate text-white/70">{user.name}</p>
          </div>
          <div className="ml-auto flex md:hidden items-center gap-1">
            <ThemeToggle />
            <Link to="/" aria-label="Back to the shop" className="w-9 h-9 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></Link>
          </div>
        </div>
        <nav className="flex md:flex-col gap-1 px-2 pb-2 overflow-x-auto scrollbar-hide">
          {navItems.filter((n) => !n.admin || user.isAdmin).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="flex items-center gap-2.5 px-3.5 py-2 rounded-full text-sm font-bold whitespace-nowrap"
              style={({ isActive }) => ({ backgroundColor: isActive ? '#FFD23F' : 'transparent', color: isActive ? '#1A1A1A' : '#E9E5DE' })}>
              <Icon className="w-4 h-4" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden md:block mt-auto p-3 border-t border-white/15 text-sm font-semibold space-y-1">
          <div className="flex items-center gap-1"><ThemeToggle /><Notifications /></div>
          <Link to="/" className="flex items-center gap-2.5 px-3 py-2"><ArrowLeft className="w-4 h-4" /> Back to the shop</Link>
          <button onClick={async () => { await signOut(); navigate('/'); }} className="flex items-center gap-2.5 px-3 py-2 cursor-pointer" style={{ color: '#FF9AA5' }}><LogOut className="w-4 h-4" /> Log out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div key={pathname} className="page-in">
          <Suspense fallback={<div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>}><Outlet /></Suspense>
        </div>
      </main>
    </div>
  );
}
