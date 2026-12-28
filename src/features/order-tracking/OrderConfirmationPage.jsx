import { useParams, Link, useNavigate } from 'react-router-dom';
import { liveState } from './tracking';
import { useNow } from './useLiveOrders';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, ClipboardList, Bike } from 'lucide-react';
import { fetchOrderById, ORDER_STATUS_STEPS, getStatusIndex } from './orderService';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { Button } from '../../shared/components/Button';

export function OrderConfirmationPage() {
  const { id } = useParams();

  const { user } = useAuthStore();
  const navigate = useNavigate();
  const now = useNow();
  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrderById(id).then((o) => o ?? null),
  });

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!order || (order.userId !== user.id && !user.isAdmin)) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center gap-3">
        <p style={{ color: 'var(--color-text-primary)' }}>Order not found.</p>
        <Link to="/" style={{ color: 'var(--color-brand)' }}>Go Home</Link>
      </div>
    );
  }

  const statusIdx = getStatusIndex(liveState(order, now).status);

  return (
    <div
      className="min-h-[calc(100vh-64px)] py-12 px-4"
      style={{ backgroundColor: 'var(--color-bg-secondary)' }}
    >
      <div className="max-w-lg mx-auto space-y-6">
        {/* Success header */}
        <div
          className="rounded-2xl p-8 text-center"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            boxShadow: 'var(--shadow-modal)',
          }}
        >
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: 'var(--color-success-bg)' }}
          >
            <CheckCircle className="w-10 h-10" style={{ color: 'var(--color-success)' }} />
          </div>
          <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--color-text-primary)' }}>
            Order Confirmed! 🎉
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Order #{order.id} · {formatDateTime(order.placedAt)}
          </p>
          <p className="text-sm mt-1 font-medium" style={{ color: 'var(--color-brand)' }}>
            {order.restaurantName}
          </p>
        </div>

        {/* Status tracker */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <h2 className="text-base font-bold mb-5" style={{ color: 'var(--color-text-primary)' }}>
            Order Status
          </h2>
          <div className="space-y-4">
            {ORDER_STATUS_STEPS.map((step, idx) => {
              const done = idx <= statusIdx;
              const active = idx === statusIdx;
              return (
                <div key={step.key} className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-lg font-bold transition-all"
                      style={{
                        backgroundColor: done ? 'var(--color-brand)' : 'var(--color-bg-tertiary)',
                        color: done ? '#fff' : 'var(--color-text-muted)',
                      }}
                    >
                      {done ? step.icon : idx + 1}
                    </div>
                    {idx < ORDER_STATUS_STEPS.length - 1 && (
                      <div
                        className="w-0.5 h-6 mt-1"
                        style={{ backgroundColor: done ? 'var(--color-brand)' : 'var(--color-border)' }}
                      />
                    )}
                  </div>
                  <div className="pt-1.5">
                    <p
                      className={`text-sm font-semibold ${active ? 'font-bold' : ''}`}
                      style={{ color: done ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}
                    >
                      {step.label}
                      {active && (
                        <span
                          className="ml-2 text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ backgroundColor: 'var(--color-brand-light)', color: 'var(--color-brand)' }}
                        >
                          Current
                        </span>
                      )}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order summary */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <h2 className="text-base font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>
            Order Details
          </h2>
          <div className="space-y-2 mb-4">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm gap-2">
                <span style={{ color: 'var(--color-text-secondary)' }}>
                  {item.qty}× {item.name}
                  {item.variantLabel && item.variantLabel !== '-' && (
                    <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}> ({item.variantLabel})</span>
                  )}
                </span>
                <span className="font-medium shrink-0" style={{ color: 'var(--color-text-primary)' }}>
                  {formatCurrency(item.priceAtOrder * item.qty)}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--color-border)' }}>
            <SummaryRow label="Subtotal" value={formatCurrency(order.subtotal)} />
            {order.discount > 0 && (
              <SummaryRow label="Discount" value={`-${formatCurrency(order.discount)}`} valueColor="var(--color-success)" />
            )}
            <SummaryRow label="Delivery fee" value={order.deliveryFee === 0 ? 'Free' : formatCurrency(order.deliveryFee)} />
            <div className="pt-1.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <SummaryRow label="Total paid" value={formatCurrency(order.total)} bold />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => navigate('/orders')}
          >
            <ClipboardList className="w-4 h-4" />
            My Orders
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => navigate(`/order-tracking/${order.id}`)}
          >
            <Bike className="w-4 h-4" />
            Track live
          </Button>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, bold, valueColor }) {
  return (
    <div className="flex justify-between text-sm">
      <span style={{ color: bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', fontWeight: bold ? 700 : 400 }}>{label}</span>
      <span style={{ color: valueColor || (bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'), fontWeight: bold ? 700 : 500 }}>{value}</span>
    </div>
  );
}
