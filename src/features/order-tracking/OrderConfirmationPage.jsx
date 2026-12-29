import { useParams, Link, useNavigate } from 'react-router-dom';
import { liveState } from '../../../shared/tracking';
import { Scene3D } from '../../shared/three/Scene3D';
import { useNow } from './useLiveOrders';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, ClipboardList, Bike } from 'lucide-react';
import { fetchOrderById, stepsFor, getStatusIndex } from './orderService';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { Button } from '../../shared/components/Button';
import { useReorder } from './useReorder';
import { STEP_ICONS } from './stepIcons';
import { Printer, RotateCcw } from 'lucide-react';
import { slotLabel } from '../../../shared/hours';

const loadBag = () => import('../../shared/three/bagScene').then((m) => m.createBagScene);

export function OrderConfirmationPage() {
  const { id } = useParams();

  const navigate = useNavigate();
  const now = useNow();
  const reorder = useReorder();
  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrderById(id),
  });

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center gap-3">
        <p style={{ color: 'var(--color-text-primary)' }}>Order not found.</p>
        <Link to="/" style={{ color: 'var(--color-brand)' }}>Go Home</Link>
      </div>
    );
  }

  const status = liveState(order, now).status;
  const statusIdx = getStatusIndex(status);
  const steps = stepsFor(order);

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
          {status === 'cancelled' ? null : (
            <Scene3D load={loadBag} options={{ count: order.items.length }} className="h-52 -mt-4 mb-2 no-print" label="Your dishes dropping into a delivery bag"
              fallback={<CheckCircle className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />} />
          )}
          <h1 className="text-2xl font-black mb-1" style={{ color: 'var(--color-text-primary)' }}>
            {status === 'cancelled' ? 'Order cancelled' : 'Order received'}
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
            {steps.map((step, idx) => {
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
                      {done ? <StepIcon step={step.key} /> : idx + 1}
                    </div>
                    {idx < steps.length - 1 && (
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
            {order.pointsUsed > 0 && <SummaryRow label="Points" value={`-${formatCurrency(order.pointsUsed)}`} valueColor="var(--color-success)" />}
              {order.creditUsed > 0 && <SummaryRow label="Kitchen credit" value={`-${formatCurrency(order.creditUsed)}`} valueColor="var(--color-success)" />}
              {order.scheduledFor && <SummaryRow label="Booked for" value={slotLabel(new Date(order.scheduledFor).getTime())} />}
              {order.discount > 0 && (
              <SummaryRow label="Discount" value={`-${formatCurrency(order.discount)}`} valueColor="var(--color-success)" />
            )}
            <SummaryRow label="Delivery fee" value={order.deliveryFee === 0 ? 'Free' : formatCurrency(order.deliveryFee)} />
            {order.tax > 0 && <SummaryRow label="Tax" value={formatCurrency(order.tax)} />}
            {order.tip > 0 && <SummaryRow label="Rider tip" value={formatCurrency(order.tip)} />}
            <div className="pt-1.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <SummaryRow label="Total" value={formatCurrency(order.total)} bold />
            </div>
          </div>
        </div>

        <p className="text-sm text-center" style={{ color: 'var(--color-text-secondary)' }}>
          Cash {order.deliveryType === 'pickup' ? 'at the counter' : 'on delivery'}: {formatCurrency(order.total)}
        </p>

        {/* Actions */}
        <div className="no-print flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            Receipt
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => reorder(order)}>
            <RotateCcw className="w-4 h-4" />
            Reorder
          </Button>
        </div>
        <div className="no-print flex gap-3">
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

function StepIcon({ step }) {
  const Icon = STEP_ICONS[step];
  return <Icon className="w-4 h-4" aria-hidden="true" />;
}
