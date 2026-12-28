import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAllOrders, updateOrderStatus, ORDER_STATUS_STEPS } from '../order-tracking/orderService';
import { liveState } from '../order-tracking/tracking';
import { useNow } from '../order-tracking/useLiveOrders';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  placed: { bg: '#EFF6FF', text: '#3B82F6' },
  preparing: { bg: '#FFFBEB', text: '#F59E0B' },
  picked_up: { bg: '#ECFDF5', text: '#10B981' },
  on_the_way: { bg: 'var(--color-brand-light)', text: 'var(--color-brand)' },
  delivered: { bg: '#F0FDF4', text: '#22C55E' },
  cancelled: { bg: '#FEF2F2', text: '#EF4444' },
};

export function OrdersAdmin() {
  const qc = useQueryClient();
  const now = useNow();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: fetchAllOrders,
  });

  const { mutate: changeStatus } = useMutation({
    mutationFn: ({ id, status }) => updateOrderStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success('Order status updated');
    },
    onError: () => toast.error('Failed to update status'),
  });

  if (isLoading) {
    return <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>Orders</h1>
        <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{orders.length} total</span>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl p-12 text-center" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          <p style={{ color: 'var(--color-text-muted)' }}>No orders yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(order => {
            const { status } = liveState(order, now);
            const sc = STATUS_COLORS[status] || STATUS_COLORS.placed;
            return (
              <div
                key={order.id}
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                      Order #{order.id} · {order.restaurantName}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      {formatDateTime(order.placedAt)} · User #{order.userId}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize"
                      style={{ backgroundColor: sc.bg, color: sc.text }}
                    >
                      {status.replaceAll('_', ' ')}
                    </span>
                    <span className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>

                <p className="text-xs mb-3" style={{ color: 'var(--color-text-secondary)' }}>
                  {order.items?.map(i => `${i.qty}× ${i.name}`).join(' · ')}
                </p>

                {/* Status updater */}
                <div className="flex flex-wrap gap-2">
                  {ORDER_STATUS_STEPS.map(step => (
                    <button
                      key={step.key}
                      onClick={() => changeStatus({ id: order.id, status: step.key })}
                      className="px-3 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80"
                      style={{
                        backgroundColor: status === step.key ? 'var(--color-brand)' : 'var(--color-bg-secondary)',
                        color: status === step.key ? '#fff' : 'var(--color-text-secondary)',
                        border: `1px solid ${status === step.key ? 'var(--color-brand)' : 'var(--color-border)'}`,
                      }}
                    >
                      {step.icon} {step.label}
                    </button>
                  ))}
                  <button
                    onClick={() => changeStatus({ id: order.id, status: 'cancelled' })}
                    className="px-3 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: order.status === 'cancelled' ? 'var(--color-error)' : 'var(--color-error-bg)',
                      color: order.status === 'cancelled' ? '#fff' : 'var(--color-error)',
                    }}
                  >
                    ❌ Cancel
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
