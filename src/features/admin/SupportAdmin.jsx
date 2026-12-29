import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { REASONS } from '../../../shared/support';
import { Thread } from '../help/Thread';
import { Title, Empty } from './parts';

export function SupportAdmin() {
  const client = useQueryClient();
  const { data: tickets, error } = useQuery({ queryKey: ['manage', 'tickets'], queryFn: () => api('/manage/tickets').then((d) => d.tickets), refetchInterval: 8000, staleTime: 0 });
  if (error) return <Empty title="Could not load requests" text={error.message} />;
  if (!tickets) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;

  const call = (path, body, done) => api(path, { method: 'POST', body }).then(
    () => { client.invalidateQueries({ queryKey: ['manage'] }); if (done) toast.success(done); return true; },
    (e) => { toast.error(e.message); return false; });

  return (
    <div className="space-y-4 max-w-3xl">
      <Title note="Problems customers reported. Reply, then resolve, with credit if it is owed.">Help requests</Title>
      {!tickets.length && <Empty title="No requests" text="When a customer reports a problem with an order, it appears here." />}
      {tickets.map((t) => <Ticket key={t.id} ticket={t} call={call} />)}
    </div>
  );
}

function Ticket({ ticket: t, call }) {
  const [credit, setCredit] = useState('0');
  return (
    <article className="panel p-4 sm:p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="text-lg font-bold">{REASONS.find(([k]) => k === t.reason)?.[1]}</h2>
        <span className="tag">{t.status === 'open' ? 'Open' : 'Resolved'}</span>
      </div>
      <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Order #{t.orderId}, {t.restaurantName}, {t.customer}, paid {formatCurrency(t.paid)}{t.credit ? `, credit given ${formatCurrency(t.credit)}` : ''}</p>
      <Thread ticket={t} staff onSend={(body) => call(`/tickets/${t.id}/messages`, { body })} />
      {t.status === 'open' && (
        <form className="mt-3 flex flex-wrap items-end gap-3 border-t pt-3" style={{ borderColor: 'var(--color-border)' }} onSubmit={(e) => { e.preventDefault(); call(`/manage/tickets/${t.id}/resolve`, { credit: Number(credit) || 0 }, 'Request resolved'); }}>
          {!t.credit && t.restaurantId && (
            <label className="text-xs font-bold">Credit (Rs, optional)
              <input type="number" min="0" max={t.paid} value={credit} onChange={(e) => setCredit(e.target.value)} className="admin-input block w-32 mt-1" />
            </label>
          )}
          <Button type="submit" variant="secondary" size="sm">Resolve</Button>
        </form>
      )}
    </article>
  );
}
