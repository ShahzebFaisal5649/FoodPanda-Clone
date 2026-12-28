import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, ChevronRight, Clock } from 'lucide-react';
import { fetchOrdersByUser, ORDER_STATUS_STEPS, getStatusIndex } from './orderService';
import { useAuthStore } from '../auth/store/useAuthStore';
import { liveState } from './tracking';
import { useNow } from './useLiveOrders';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { Button } from '../../shared/components/Button';

const STATUS_COLORS = {
  placed: { bg: 'var(--color-info-bg)', text: 'var(--color-info)' },
  preparing: { bg: '#FFF8E1', text: '#F57F17' },
  picked_up: { bg: '#E8F5E9', text: '#2E7D32' },
  on_the_way: { bg: 'var(--color-brand-light)', text: 'var(--color-brand)' },
  delivered: { bg: 'var(--color-success-bg)', text: 'var(--color-success)' },
  cancelled: { bg: 'var(--color-error-bg)', text: 'var(--color-error)' },
};

export function OrderHistoryPage() {
  const { user } = useAuthStore();
  const now = useNow();
  const navigate = useNavigate();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => fetchOrdersByUser(user.id),
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div
      className="min-h-[calc(100vh-64px)] py-8"
      style={{ backgroundColor: 'var(--color-bg-secondary)' }}
    >
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <h1 className="text-2xl font-black mb-6" style={{ color: 'var(--color-text-primary)' }}>
          My Orders
        </h1>

        {orders.length === 0 ? (
          <div
            className="rounded-2xl p-12 text-center"
            style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          >
            <ClipboardList className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-text-muted)' }} />
            <p className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              No orders yet
            </p>
            <p className="text-sm mt-1 mb-5" style={{ color: 'var(--color-text-secondary)' }}>
              Your order history will appear here.
            </p>
            <Button onClick={() => navigate('/')}>
              Browse Restaurants
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map(order => {
              const { status } = liveState(order, now);
              const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.placed;
              const stepIdx = getStatusIndex(status);
              const currentStep = ORDER_STATUS_STEPS[stepIdx];

              return (
                <Link
                  key={order.id}
                  to={`/order-tracking/${order.id}`}
                  className="block rounded-2xl p-5 transition-all hover:-translate-y-0.5"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-start justify-between mb-3 gap-3">
                    <div>
                      <p className="font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                        {order.restaurantName}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                        Order #{order.id} · {formatDateTime(order.placedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="px-2.5 py-1 rounded-full text-xs font-semibold"
                        style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}
                      >
                        {currentStep?.icon} {currentStep?.label || status}
                      </span>
                      <ChevronRight className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} />
                    </div>
                  </div>

                  <p className="text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                    {order.items.map(i => `${i.qty}× ${i.name}`).join(' · ')}
                  </p>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      <Clock className="w-3.5 h-3.5" />
                      {order.deliveryType === 'pickup' ? 'Pickup' : 'Delivery'}
                    </span>
                    <span className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
