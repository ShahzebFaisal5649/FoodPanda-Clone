import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { ORDER_STATUS_STEPS, stepsFor } from '../order-tracking/orderService';
import { liveState, STAGES } from '../../../shared/tracking';
import { useNow } from '../order-tracking/useLiveOrders';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { Title, Empty, card } from './parts';
import { slotLabel } from '../../../shared/hours';

function printTicket(el) {
  el.classList.add('ticket');
  document.body.classList.add('printing-ticket');
  window.print();
  document.body.classList.remove('printing-ticket');
  el.classList.remove('ticket');
}

export function OrdersAdmin() {
  const client = useQueryClient();
  const now = useNow();
  const [view, setView] = useState('open');
  const { data: orders, error } = useQuery({ queryKey: ['manage', 'orders'], queryFn: () => api('/manage/orders').then((d) => d.orders), refetchInterval: 10000, staleTime: 0 });
  const { mutate, isPending } = useMutation({
    mutationFn: ({ id, status }) => api(`/manage/orders/${id}`, { method: 'PATCH', body: { status } }),
    onSuccess: () => toast.success('Order updated. The customer has been notified.'),
    onError: (e) => toast.error(e.message),
    onSettled: () => client.invalidateQueries({ queryKey: ['manage'] }),
  });

  if (error) return <Empty title="Could not load orders" text={error.message} />;
  if (!orders) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  const withState = orders.map((o) => ({ ...o, live: liveState(o, now).status }));
  const closed = (o) => o.live === 'delivered' || o.live === 'cancelled';
  const list = withState.filter((o) => (view === 'open' ? !closed(o) : closed(o)));

  return (
    <div className="space-y-4">
      <Title note="This board refreshes by itself." action={
        <div className="flex gap-1" role="group" aria-label="Show">
          {[['open', 'Open'], ['done', 'Finished']].map(([key, label]) => (
            <button key={key} onClick={() => setView(key)} aria-pressed={view === key} className="rounded-lg px-3 py-1.5 text-sm font-semibold border cursor-pointer" style={{ borderColor: view === key ? 'var(--color-brand)' : 'var(--color-border)', color: view === key ? 'var(--color-brand)' : 'var(--color-text-secondary)' }}>{label} ({withState.filter((o) => (key === 'open') !== closed(o)).length})</button>
          ))}
        </div>
      }>Orders</Title>

      {!list.length && <Empty title={view === 'open' ? 'No open orders' : 'Nothing finished yet'} text={view === 'open' ? 'New orders appear here and in your notifications.' : 'Delivered and cancelled orders are kept here.'} />}

      {list.map((o) => {
        const steps = stepsFor(o);
        return (
          <article key={o.id} className="rise rounded-[24px] border-2 p-4 sm:p-5" style={card}>
            {o.scheduledFor && <p className="tag mb-2">Booked for {slotLabel(new Date(o.scheduledFor).getTime(), now)}</p>}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold">#{o.id} · {o.restaurantName}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{formatDateTime(o.placedAt)} · {o.deliveryType === 'pickup' ? 'Pickup' : 'Delivery'} · {o.live === 'cancelled' ? 'Cancelled' : steps.find((s) => s.key === o.live)?.label}{o.auto ? ' (estimated)' : ''}</p>
              </div>
              <p className="font-extrabold">{formatCurrency(o.total)} <span className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>cash</span></p>
            </div>
            <ul className="mt-3 text-sm">
              {o.items.map((i, n) => <li key={n}>{i.qty}× {i.name}{i.variantLabel !== '-' && <span style={{ color: 'var(--color-text-secondary)' }}> ({i.variantLabel})</span>}</li>)}
            </ul>
            <p className="mt-2 text-sm">{o.customerName} · <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a> · {o.address}</p>
            {o.note && <p className="mt-1 text-sm"><strong>Note:</strong> {o.note}</p>}
            <button className="chip mt-3 no-print" onClick={(e) => printTicket(e.currentTarget.closest('article'))}>Print ticket</button>
            {!closed(o) && (
              <div className="mt-3 flex flex-wrap gap-2 no-print">
                {ORDER_STATUS_STEPS.map((s, i) => STAGES.indexOf(o.live) < i && (
                  <button key={s.key} disabled={isPending} onClick={() => mutate({ id: o.id, status: s.key })} className="press rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer" style={{ borderColor: 'var(--color-border-strong)', ...(i === STAGES.indexOf(o.live) + 1 && { backgroundColor: 'var(--color-brand-solid)', borderColor: 'var(--color-brand)', color: '#fff' }) }}>{steps[i].label}</button>
                ))}
                <button disabled={isPending} onClick={() => window.confirm(`Cancel order #${o.id}?`) && mutate({ id: o.id, status: 'cancelled' })} className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer" style={{ color: 'var(--color-error)' }}>Cancel order</button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
