import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin, ChevronDown, Search, ShoppingCart, Heart,
  User, LogOut, ClipboardList, Shield, Menu, X,
} from 'lucide-react';
import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { useCartStore } from '../../features/cart/store/useCartStore';
import { useLocationStore } from '../store/useLocationStore';
import { Logo } from './Logo';
import { usePantryStore } from '../../features/pantry/usePantryStore';
import { ThemeToggle } from './ThemeToggle';
import { AddressModal } from '../../features/address/AddressModal';

export function Header({ onCartOpen }) {
  const { user, logout } = useAuthStore();
  const items = useCartStore(s => s.items);
  const cartCount = items.reduce((sum, i) => sum + i.qty, 0);
  const { city, address } = useLocationStore();
  const location = useLocation();

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setMobileMenuOpen(false);
    }
  }

  function handleLogout() {
    logout();
    useCartStore.getState().resetForGuest();
    usePantryStore.getState().clearCart();
    setUserMenuOpen(false);
    navigate('/');
  }

  return (
    <>
      <header
        id="main-header"
        className="sticky top-0 z-40 w-full"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
          boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center h-16 gap-3">

            {/* ── Logo ──────────────────────────────────────────────────── */}
            <Link to="/" id="header-logo" className="flex items-center gap-2 shrink-0">
              <Logo />
              <span
                className="hidden sm:block text-lg font-black tracking-tight"
                style={{ color: 'var(--color-brand)' }}
              >
                Zestrun
              </span>
            </Link>

            {/* ── Address picker ─────────────────────────────────────────── */}
            <button
              id="header-address-btn"
              onClick={() => setAddressModalOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:opacity-80 transition-opacity min-w-0 max-w-xs"
              style={{ backgroundColor: 'var(--color-bg-secondary)' }}
            >
              <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--color-brand)' }} />
              <span
                className="text-sm font-medium truncate"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {address || city}
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
            </button>

            {/* ── Search bar ────────────────────────────────────────────── */}
            <form onSubmit={handleSearch} className="flex-1 hidden md:block">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                  style={{ color: 'var(--color-text-muted)' }}
                />
                <input
                  id="header-search"
                  type="search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search restaurants or cuisines..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl text-sm transition-all duration-150 focus:outline-none"
                  style={{
                    backgroundColor: 'var(--color-bg-secondary)',
                    border: '1.5px solid var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                  onFocus={e => {
                    e.target.style.borderColor = 'var(--color-brand)';
                    e.target.style.boxShadow = '0 0 0 3px rgba(15,118,110,0.18)';
                  }}
                  onBlur={e => {
                    e.target.style.borderColor = 'var(--color-border)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </form>

            {/* ── Right actions ──────────────────────────────────────────── */}
            <div className="flex items-center gap-1 ml-auto md:ml-0">
              <ThemeToggle />

              {/* Favorites — requires login */}
              <Link
                to={user ? '/favorites' : '/login?next=/favorites'}
                id="header-favorites-btn"
                aria-label="Favorites"
                className="relative w-9 h-9 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <Heart className="w-5 h-5" />
              </Link>

              {/* Cart */}
              <button
                id="header-cart-btn"
                aria-label={`Cart — ${cartCount} items`}
                onClick={onCartOpen}
                className="relative w-9 h-9 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ fontSize: '10px', backgroundColor: 'var(--color-brand)' }}
                  >
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>

              {/* User menu / Login */}
              {user ? (
                <div className="relative hidden md:block">
                  <button
                    id="header-user-menu-btn"
                    onClick={() => setUserMenuOpen(o => !o)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:opacity-80 transition-opacity"
                    style={{ backgroundColor: 'var(--color-bg-secondary)' }}
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: 'var(--color-brand)' }}
                    >
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium max-w-20 truncate" style={{ color: 'var(--color-text-primary)' }}>
                      {user.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
                  </button>

                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                      <div
                        className="absolute right-0 top-full mt-2 w-52 rounded-xl overflow-hidden z-20"
                        style={{
                          backgroundColor: 'var(--color-surface)',
                          border: '1px solid var(--color-border)',
                          boxShadow: 'var(--shadow-modal)',
                          animation: 'slideInUp 0.15s ease',
                        }}
                      >
                        <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
                          <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{user.name}</p>
                          <p className="text-xs truncate" style={{ color: 'var(--color-text-secondary)' }}>{user.email}</p>
                        </div>
                        <div className="py-1">
                          <MenuLink to="/orders" icon={ClipboardList} label="My Orders" onClick={() => setUserMenuOpen(false)} />
                          <MenuLink to="/favorites" icon={Heart} label="Favorites" onClick={() => setUserMenuOpen(false)} />
                          {user.isAdmin && (
                            <MenuLink to="/admin" icon={Shield} label="Admin Panel" onClick={() => setUserMenuOpen(false)} />
                          )}
                          <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm transition-opacity hover:opacity-70"
                            style={{ color: 'var(--color-error)' }}
                          >
                            <LogOut className="w-4 h-4" />
                            Logout
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    to="/login"
                    id="header-login-btn"
                    className="px-4 py-1.5 text-sm font-semibold rounded-lg border-2 transition-colors hover:opacity-80"
                    style={{ borderColor: 'var(--color-brand)', color: 'var(--color-brand)' }}
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    id="header-signup-btn"
                    className="px-4 py-1.5 text-sm font-semibold rounded-lg text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--color-brand)' }}
                  >
                    Sign up
                  </Link>
                </div>
              )}

              {/* Mobile menu button */}
              <button
                className="md:hidden w-9 h-9 rounded-full flex items-center justify-center"
                style={{ color: 'var(--color-text-secondary)' }}
                onClick={() => setMobileMenuOpen(o => !o)}
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* ── Mobile search + menu ────────────────────────────────────── */}
          {mobileMenuOpen && (
            <div
              className="md:hidden border-t pb-4"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <form onSubmit={handleSearch} className="pt-3 pb-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--color-text-muted)' }} />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search restaurants..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--color-bg-secondary)',
                      border: '1.5px solid var(--color-border)',
                      color: 'var(--color-text-primary)',
                    }}
                  />
                </div>
              </form>

              <button
                onClick={() => { setAddressModalOpen(true); setMobileMenuOpen(false); }}
                className="flex items-center gap-2 w-full px-1 py-2 text-sm"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <MapPin className="w-4 h-4" style={{ color: 'var(--color-brand)' }} />
                <span className="truncate">{address || city}</span>
              </button>

              {user ? (
                <div className="space-y-1 pt-1 border-t mt-2" style={{ borderColor: 'var(--color-border)' }}>
                  <p className="px-1 pt-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                    {user.name}
                  </p>
                  <MobileMenuLink to="/orders" label="My Orders" onClick={() => setMobileMenuOpen(false)} />
                  <MobileMenuLink to="/favorites" label="Favorites" onClick={() => setMobileMenuOpen(false)} />
                  {user.isAdmin && <MobileMenuLink to="/admin" label="Admin Panel" onClick={() => setMobileMenuOpen(false)} />}
                  <button onClick={handleLogout} className="w-full text-left px-1 py-2 text-sm" style={{ color: 'var(--color-error)' }}>
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2 text-sm font-semibold text-center rounded-lg border-2"
                    style={{ borderColor: 'var(--color-brand)', color: 'var(--color-brand)' }}>
                    Log in
                  </Link>
                  <Link to="/signup" onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2 text-sm font-semibold text-center rounded-lg text-white"
                    style={{ backgroundColor: 'var(--color-brand)' }}>
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation tabs row */}
        <div className="border-t" style={{ borderColor: 'var(--color-border)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <nav className="flex items-center gap-6 h-12 overflow-x-auto scrollbar-hide">
              <TabLink to="/" label="Delivery" isActive={location.pathname === '/'} />
              <TabLink to="/pickup" label="Pickup" isActive={location.pathname === '/pickup'} />
              <TabLink to="/pantry" label="Pantry" isActive={location.pathname === '/pantry'} />
              {user && <TabLink to="/orders" label="Orders" isActive={location.pathname.startsWith('/order')} />}
              <TabLink to="/shops" label="Shops" isActive={location.pathname === '/shops'} />
            </nav>
          </div>
        </div>
      </header>

      <AddressModal isOpen={addressModalOpen} onClose={() => setAddressModalOpen(false)} />
    </>
  );
}

function TabLink({ to, label, isActive }) {
  return (
    <Link
      to={to}
      className="relative flex items-center h-full px-1 text-sm font-bold transition-colors whitespace-nowrap"
      style={{
        color: isActive ? 'var(--color-brand)' : 'var(--color-text-secondary)',
      }}
    >
      {label}
      {isActive && (
        <span
          className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full"
          style={{ backgroundColor: 'var(--color-brand)' }}
        />
      )}
    </Link>
  );
}

function MenuLink({ to, icon: Icon, label, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 text-sm transition-opacity hover:opacity-70"
      style={{ color: 'var(--color-text-primary)' }}
    >
      <Icon className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} />
      {label}
    </Link>
  );
}

function MobileMenuLink({ to, label, onClick }) {
  return (
    <Link to={to} onClick={onClick}
      className="block px-1 py-2 text-sm font-medium"
      style={{ color: 'var(--color-text-primary)' }}>
      {label}
    </Link>
  );
}
