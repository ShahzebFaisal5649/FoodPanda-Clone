import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MapPin } from 'lucide-react';
import { fetchOrderById, updateOrderStatus, stepsFor, getStatusIndex } from './orderService';
import { liveState, canCancel } from './tracking';
import { useNow } from './useLiveOrders';
import { DeliveryScene } from './DeliveryScene';
import { STEP_ICONS } from './stepIcons';
import { useAuthStore } from '../auth/store/useAuthStore';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';

export function OrderTrackingPage() {
  const { id } = useParams();

  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const now = useNow();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrderById(id).then((o) => o ?? null),
    refetchInterval: 5000, // picks up admin changes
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
        <Link to="/orders" style={{ color: 'var(--color-brand)' }}>← My Orders</Link>
      </div>
    );
  }

  const live = liveState(order, now);
  const steps = stepsFor(order);
  const statusIdx = getStatusIndex(live.status);
  const cancelled = live.status === 'cancelled';
  const currentStep = cancelled
    ? { key: 'cancelled', label: 'Order cancelled', desc: 'Nothing will be delivered or charged.' }
    : steps[statusIdx];
  const CurrentIcon = STEP_ICONS[currentStep.key];
  const pickup = order.deliveryType === 'pickup';

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return;
    await updateOrderStatus(order.id, 'cancelled');
    queryClient.invalidateQueries({ queryKey: ['order', id] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
  }

  return (
    <div className="min-h-[calc(100vh-64px)]" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      {/* Header */}
      <div
        className="sticky top-16 z-10 px-4 sm:px-6 py-4 border-b flex items-center gap-3"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <Link
          to="/orders"
          className="w-9 h-9 rounded-full flex items-center justify-center hover:opacity-70 transition-opacity"
          style={{ backgroundColor: 'var(--color-bg-tertiary)', color: 'var(--color-text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
            Track Order #{order.id}
          </h1>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            {order.restaurantName} · {formatDateTime(order.placedAt)}
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Live status banner */}
        <div
          className="rounded-2xl p-6 flex items-center gap-5"
          style={{
            background: 'var(--color-brand)',
            color: '#fff',
          }}
        >
          <CurrentIcon className="w-9 h-9 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold text-lg">{currentStep.label}</p>
            <p className="text-sm opacity-85 mt-0.5">{currentStep.desc}</p>
          </div>
          {!cancelled && live.etaSec > 0 && (
            <p className="ml-auto text-right shrink-0"><span className="block text-2xl font-black tabular-nums">0:{String(live.etaSec).padStart(2, '0')}</span><span className="text-xs opacity-80">{pickup ? 'ready in' : 'arriving in'}</span></p>
          )}
        </div>

        {!cancelled && !pickup && <DeliveryScene progress={live.ride} from={order.restaurantName} />}

        {!cancelled && !pickup && statusIdx >= 2 && (
          <div className="rise flex items-center gap-4 rounded-2xl p-4 border" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}>
            <span className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-white" style={{ background: '#4a3b2c' }}>HR</span>
            <p className="text-sm"><span className="block font-extrabold">Hamza R. · your rider</span><span style={{ color: 'var(--color-text-secondary)' }}>Motorbike · simulated rider</span></p>
          </div>
        )}

        {canCancel(order, now) && (
          <button onClick={cancel} className="w-full py-2.5 rounded-xl text-sm font-bold cursor-pointer" style={{ border: '1.5px solid var(--color-error)', color: 'var(--color-error)' }}>
            Cancel order
          </button>
        )}

        {/* Step tracker */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div className="flex items-center justify-between">
            {steps.map((step, idx) => {
              const done = idx <= statusIdx;
              const active = idx === statusIdx;
              return (
                <div key={step.key} className="flex flex-col items-center flex-1 relative">
                  {/* Connector line */}
                  {idx < steps.length - 1 && (
                    <div
                      className="absolute top-4 left-1/2 w-full h-0.5"
                      style={{
                        backgroundColor: idx < statusIdx ? 'var(--color-brand)' : 'var(--color-border)',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <div
                    className="relative z-10 w-9 h-9 rounded-full flex items-center justify-center text-lg transition-all"
                    style={{
                      backgroundColor: done ? 'var(--color-brand)' : 'var(--color-bg-tertiary)',
                      boxShadow: active ? '0 0 0 4px rgba(176,58,24,0.25)' : 'none',
                    }}
                  >
                    <StepIcon step={step.key} done={done} />
                  </div>
                  <p
                    className="text-xs mt-2 text-center leading-tight"
                    style={{
                      color: done ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                      fontWeight: active ? 700 : 400,
                      maxWidth: '64px',
                    }}
                  >
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery address */}
        <div
          className="rounded-2xl p-5"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--color-brand-light)' }}
            >
              <MapPin className="w-4 h-4" style={{ color: 'var(--color-brand)' }} />
            </div>
            <div>
              <p className="text-xs font-semibold mb-0.5 uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                {pickup ? 'Pickup From' : 'Delivering to'}
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{order.address}</p>
            </div>
          </div>
        </div>

        {order.note && (
          <p className="rounded-2xl p-5 text-sm border" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}>
            <strong>Your note:</strong> {order.note}
          </p>
        )}

        {/* Order items */}
        <div
          className="rounded-2xl p-5"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <h2 className="text-sm font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Your Order</h2>
          <div className="space-y-2">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm gap-2">
                <span style={{ color: 'var(--color-text-secondary)' }}>
                  {item.qty}× {item.name}
                </span>
                <span className="font-medium shrink-0" style={{ color: 'var(--color-text-primary)' }}>
                  {formatCurrency(item.priceAtOrder * item.qty)}
                </span>
              </div>
            ))}
          </div>
          {order.tip > 0 && (
            <div className="flex justify-between text-sm mt-2" style={{ color: 'var(--color-text-secondary)' }}>
              <span>Rider tip</span><span>{formatCurrency(order.tip)}</span>
            </div>
          )}
          <div
            className="mt-3 pt-3 border-t flex justify-between text-sm font-bold"
            style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
          >
            <span>Total</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepIcon({ step, done }) {
  const Icon = STEP_ICONS[step];
  return <Icon className="w-4 h-4" style={{ color: done ? '#fff' : 'var(--color-text-muted)' }} aria-hidden="true" />;
}
