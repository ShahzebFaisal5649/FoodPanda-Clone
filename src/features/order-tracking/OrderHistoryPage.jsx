import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Clock } from 'lucide-react';
import { fetchMyOrders, stepsFor, getStatusIndex } from './orderService';
import { useAuthStore } from '../auth/store/useAuthStore';
import { liveState } from '../../../shared/tracking';
import { useNow } from './useLiveOrders';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { EmptyState } from '../../shared/components/EmptyState';
import { useReorder } from './useReorder';
import { slotLabel } from '../../../shared/hours';

const STATUS_COLORS = {
  placed: { bg: 'var(--color-info-bg)', text: 'var(--color-info)' },
  preparing: { bg: 'var(--color-warning-bg)', text: 'var(--color-text-primary)' },
  picked_up: { bg: 'var(--color-success-bg)', text: 'var(--color-success)' },
  on_the_way: { bg: 'var(--color-brand-light)', text: 'var(--color-brand)' },
  delivered: { bg: 'var(--color-success-bg)', text: 'var(--color-success)' },
  cancelled: { bg: 'var(--color-error-bg)', text: 'var(--color-error)' },
};

export function OrderHistoryPage() {
  const { user } = useAuthStore();
  const now = useNow();
  const navigate = useNavigate();
  const reorder = useReorder();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: fetchMyOrders,
    refetchInterval: 15000,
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
        <h1 className="text-4xl font-extrabold mb-6" style={{ color: 'var(--color-text-primary)' }}>
          My Orders
        </h1>

        {orders.length === 0 ? (
          <EmptyState title="No orders yet" text="Your orders and live tracking will show up here." action="Order something" onAction={() => navigate('/restaurants')} />
        ) : (
          <div className="space-y-4">
            {orders.map(order => {
              const { status } = liveState(order, now);
              const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.placed;
              const stepIdx = getStatusIndex(status);
              const currentStep = stepsFor(order)[stepIdx];

              return (
                <div key={order.id} data-reveal="">
                <Link
                  to={`/order-tracking/${order.id}`}
                  className="lift block rounded-[24px] p-5"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '2px solid var(--color-border)',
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
                        {currentStep?.label || 'Cancelled'}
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
                      {order.scheduledFor && status === 'placed' && `, booked for ${slotLabel(new Date(order.scheduledFor).getTime(), now)}`}
                    </span>
                    <span className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </Link>
                <button onClick={() => reorder(order)} className="mt-1.5 text-sm font-semibold underline underline-offset-4 cursor-pointer" style={{ color: 'var(--color-brand)' }}>
                  Reorder these items
                </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
