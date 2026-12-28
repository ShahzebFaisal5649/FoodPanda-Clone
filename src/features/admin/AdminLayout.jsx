import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, UtensilsCrossed, Pizza, Tag, ShoppingBag, Users, LogOut } from 'lucide-react';
import { useAuthStore } from '../../features/auth/store/useAuthStore';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/restaurants', label: 'Restaurants', icon: UtensilsCrossed },
  { to: '/admin/menu-items', label: 'Menu Items', icon: Pizza },
  { to: '/admin/promo-codes', label: 'Promo Codes', icon: Tag },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/users', label: 'Users', icon: Users },
];

export function AdminLayout() {
  const { logout, user } = useAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      {/* Sidebar */}
      <aside className="w-full md:w-64 md:min-h-screen flex flex-col shrink-0" style={{ backgroundColor: 'var(--color-surface)', borderRight: '1px solid var(--color-border)' }}>
        <div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: 'var(--color-brand)' }}>
              Z
            </div>
            <div>
              <p className="font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>Admin Panel</p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{user?.name}</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-2 md:p-4 flex md:block gap-1 md:space-y-1 overflow-x-auto">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-white'
                    : ''
                }`
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--color-brand)' : 'transparent',
                color: isActive ? '#fff' : 'var(--color-text-secondary)',
              })}
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium w-full transition-colors hover:opacity-80"
            style={{ color: 'var(--color-error)' }}
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 p-8 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
