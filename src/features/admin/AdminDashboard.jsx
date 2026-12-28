import { liveState } from '../order-tracking/tracking';
import { useQuery } from '@tanstack/react-query';
import { UtensilsCrossed, ShoppingBag, Users, Star, DollarSign } from 'lucide-react';
import { db } from '../../shared/services/db';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';

async function fetchDashboardStats() {
  const [restaurants, orders, users, reviews] = await Promise.all([
    db.restaurants.count(),
    db.orders.toArray().then((list) => list.map((o) => ({ ...o, status: liveState(o).status }))),
    db.users.count(),
    db.reviews.count(),
  ]);
  const revenue = orders
    .filter(o => o.status === 'delivered')
    .reduce((sum, o) => sum + (o.total || 0), 0);
  const recent = orders
    .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt))
    .slice(0, 5);
  return { restaurants, orders: orders.length, users, reviews, revenue, recent };
}

const STATUS_COLORS = {
  placed: '#3B82F6',
  preparing: '#F59E0B',
  picked_up: '#10B981',
  on_the_way: '#B03A18',
  delivered: '#22C55E',
  cancelled: '#EF4444',
};

export function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: fetchDashboardStats,
  });

  const stats = [
    { label: 'Restaurants', value: data?.restaurants ?? '—', icon: UtensilsCrossed, color: '#B03A18' },
    { label: 'Total Orders', value: data?.orders ?? '—', icon: ShoppingBag, color: '#3B82F6' },
    { label: 'Users', value: data?.users ?? '—', icon: Users, color: '#10B981' },
    { label: 'Reviews', value: data?.reviews ?? '—', icon: Star, color: '#F59E0B' },
    { label: 'Delivered Revenue', value: data?.revenue != null ? formatCurrency(data.revenue) : '—', icon: DollarSign, color: '#6B5B3E' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>Orders, restaurants and customers at a glance.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map(s => (
          <div
            key={s.label}
            className="rounded-2xl p-5"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
              style={{ backgroundColor: `${s.color}18` }}
            >
              <s.icon className="w-5 h-5" style={{ color: s.color }} />
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>{s.label}</p>
            <p className="text-xl font-black mt-0.5" style={{ color: 'var(--color-text-primary)' }}>
              {isLoading ? '…' : s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <div
        className="rounded-2xl p-5"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        <h2 className="text-base font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>Recent Orders</h2>
        {data?.recent?.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>No orders yet.</p>
        ) : (
          <div className="space-y-3">
            {(data?.recent || []).map(order => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl"
                style={{ backgroundColor: 'var(--color-bg-secondary)' }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    #{order.id} · {order.restaurantName}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    {formatDateTime(order.placedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-semibold capitalize"
                    style={{
                      backgroundColor: `${STATUS_COLORS[order.status] || '#6B7280'}18`,
                      color: STATUS_COLORS[order.status] || '#6B7280',
                    }}
                  >
                    {order.status.replaceAll('_', ' ')}
                  </span>
                  <span className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
