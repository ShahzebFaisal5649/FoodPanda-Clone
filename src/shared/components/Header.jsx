import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin, ChevronDown, Search, ShoppingBag, Heart, LogOut, ClipboardList, ChefHat, UserRound,
  Gift, LifeBuoy, Users, Home, Store, Bike, ShoppingBasket, Menu, X,
} from 'lucide-react';
import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { useCartStore } from '../../features/cart/store/useCartStore';
import { useLocationStore } from '../store/useLocationStore';
import { Logo } from './Logo';
import { signOut } from '../../features/auth/session';
import { Notifications } from './Notifications';
import { ThemeToggle } from './ThemeToggle';
import { AddressModal } from '../../features/address/AddressModal';

const TABS = [
  ['/restaurants', 'Delivery', (p) => p.startsWith('/restaurant')],
  ['/pickup', 'Pickup', (p) => p === '/pickup'],
  ['/group', 'Group order', (p) => p.startsWith('/group')],
  ['/pantry', 'Pantry', (p) => p === '/pantry'],
  ['/shops', 'Shops', (p) => p.startsWith('/shops')],
];

const accountLinks = (user) => [
  ['/orders', ClipboardList, 'My orders'],
  ['/rewards', Gift, 'Rewards'],
  ['/help', LifeBuoy, 'Order help'],
  ['/favorites', Heart, 'Favourites'],
  ['/account', UserRound, 'Account'],
  ...(user.role !== 'customer' ? [['/admin', ChefHat, 'Kitchen studio']] : []),
];

export function Header({ onCartOpen, onSearchOpen }) {
  const { user } = useAuthStore();
  const items = useCartStore((s) => s.items);
  const cartCount = items.reduce((sum, i) => sum + i.qty, 0);
  const { city, address } = useLocationStore();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [addressOpen, setAddressOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    setMenuOpen(false);
    await signOut();
    navigate('/');
  }

  return (
    <>
      <header id="main-header" className="sticky top-0 z-40 w-full border-b-2" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center gap-2 sm:gap-3">
          <Link to="/" id="header-logo" className="flex items-center gap-2 shrink-0 group">
            <span className="transition-transform group-hover:-rotate-12"><Logo size={36} /></span>
            <span className="text-2xl font-extrabold leading-none pt-1" style={{ fontFamily: 'var(--font-display)' }}>zestrun</span>
          </Link>

          <button id="header-address-btn" onClick={() => setAddressOpen(true)} className="chip ml-1 sm:ml-3 min-w-0 max-w-[8.5rem] sm:max-w-[13rem] cursor-pointer" aria-label={`Deliver to ${address || city}. Change`}>
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--color-brand)' }} />
            <span className="truncate hidden sm:inline">{address || city}</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
          </button>

          <nav aria-label="Main" className="hidden lg:flex items-center gap-1 mx-auto rounded-full p-1" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
            {TABS.map(([to, label, active]) => (
              <Link key={to} to={to} aria-current={active(pathname) ? 'page' : undefined}
                className={`rounded-full px-4 py-1.5 text-sm font-bold whitespace-nowrap transition-colors ${active(pathname) ? 'block-butter' : 'hover:underline underline-offset-4'}`}>{label}</Link>
            ))}
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1 ml-auto lg:ml-0">
            <button onClick={onSearchOpen} aria-label="Search, Ctrl K" className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:opacity-70"><Search className="w-5 h-5" /></button>
            <span className="hidden sm:block"><ThemeToggle /></span>
            {user && <Notifications />}
            <button id="header-cart-btn" data-cart-target="" aria-label={`Basket, ${cartCount} items`} onClick={onCartOpen} className="btn3d btn-tomato relative h-10 px-3 flex items-center gap-1.5 text-sm cursor-pointer">
              <ShoppingBag className="w-4.5 h-4.5" />
              <span key={cartCount} className="pop tabular-nums">{cartCount}</span>
            </button>
            {user ? (
              <div className="relative">
                <button id="header-user-menu-btn" aria-expanded={menuOpen} aria-label="Your account" onClick={() => setMenuOpen((o) => !o)} className="ml-1 w-10 h-10 rounded-full block-butter flex items-center justify-center text-base font-extrabold cursor-pointer" style={{ fontFamily: 'var(--font-display)' }}>
                  {user.name.charAt(0).toUpperCase()}
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="rise absolute right-0 top-full mt-2 w-56 panel overflow-hidden z-20" style={{ boxShadow: 'var(--shadow-modal)' }}>
                      <div className="px-4 py-3 block-butter">
                        <p className="text-sm font-extrabold truncate">{user.name}</p>
                        <p className="text-xs truncate">{user.email}</p>
                      </div>
                      <div className="py-1">
                        {accountLinks(user).map(([to, Icon, label]) => (
                          <Link key={to} to={to} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold hover:opacity-60"><Icon className="w-4 h-4" />{label}</Link>
                        ))}
                        <button onClick={logout} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm font-semibold cursor-pointer hover:opacity-60" style={{ color: 'var(--color-error)' }}><LogOut className="w-4 h-4" />Log out</button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" id="header-login-btn" className="ml-1 px-2 sm:px-3 py-2 text-sm font-bold whitespace-nowrap">Log in</Link>
                <Link to="/signup" id="header-signup-btn" className="btn3d btn-butter hidden sm:inline-flex h-10 items-center px-4 text-sm">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <TabBar user={user} pathname={pathname} />
      <AddressModal isOpen={addressOpen} onClose={() => setAddressOpen(false)} />
    </>
  );
}

// On phones the main sections sit under the thumb.
function TabBar({ user, pathname }) {
  const [more, setMore] = useState(false);
  const tabs = [['/', Home, 'Home', pathname === '/'], ['/restaurants', Bike, 'Delivery', pathname.startsWith('/restaurant')], ['/pickup', Store, 'Pickup', pathname === '/pickup'], ['/group', Users, 'Group', pathname.startsWith('/group')]];
  const rest = [['/pantry', ShoppingBasket, 'Pantry'], ['/shops', Store, 'Shops'], ...(user ? accountLinks(user) : [['/signup', UserRound, 'Sign up']])];
  return (
    <>
      {more && (
        <>
          <div className="md:hidden fixed inset-0 z-40" style={{ backgroundColor: 'var(--color-surface-overlay)' }} onClick={() => setMore(false)} />
          <div className="rise md:hidden fixed bottom-[76px] left-3 right-3 z-50 panel p-3 grid grid-cols-3 gap-2" style={{ boxShadow: 'var(--shadow-modal)' }}>
            {rest.map(([to, Icon, label]) => (
              <Link key={to} to={to} onClick={() => setMore(false)} className="flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-bold" style={{ backgroundColor: 'var(--color-bg-secondary)' }}><Icon className="w-5 h-5" />{label}</Link>
            ))}
            <span className="flex flex-col items-center gap-1 rounded-2xl py-2 text-xs font-bold" style={{ backgroundColor: 'var(--color-bg-secondary)' }}><ThemeToggle />Theme</span>
          </div>
        </>
      )}
      <nav aria-label="Sections" className="md:hidden fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 border-t-2" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabs.map(([to, Icon, label, on]) => (
          <Link key={to} to={to} onClick={() => setMore(false)} aria-current={on ? 'page' : undefined} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold">
            <span className={`rounded-full px-3 py-1 ${on ? 'block-butter' : ''}`}><Icon className="w-5 h-5" /></span>{label}
          </Link>
        ))}
        <button onClick={() => setMore((o) => !o)} aria-expanded={more} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold cursor-pointer">
          <span className="rounded-full px-3 py-1">{more ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}</span>More
        </button>
      </nav>
    </>
  );
}
