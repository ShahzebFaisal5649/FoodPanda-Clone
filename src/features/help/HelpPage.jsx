import { PhotoBanner } from '../../shared/components/PhotoBanner';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { EmptyState } from '../../shared/components/EmptyState';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { REASONS } from '../../../shared/support';
import { Thread } from './Thread';

export function HelpPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { data: tickets, error } = useQuery({ queryKey: ['tickets'], queryFn: () => api('/tickets').then((d) => d.tickets), refetchInterval: 8000, staleTime: 0 });
  useEffect(() => { document.title = 'Order help | Zestrun'; }, []);
  if (error) return <EmptyState className="min-h-[60vh] justify-center" title="Could not load your requests" text={error.message} />;
  if (!tickets) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const send = (id) => (body) => api(`/tickets/${id}/messages`, { method: 'POST', body: { body } })
    .then(() => { client.invalidateQueries({ queryKey: ['tickets'] }); return true; }, (e) => { toast.error(e.message); return false; });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <PhotoBanner photo="plating" title="Order help">
        <p className="mt-3 max-w-xl font-semibold text-white/90">
          Something wrong with an order? Open it from your orders and choose Report a problem. Replies land here.
        </p>
      </PhotoBanner>
      {!tickets.length && <EmptyState title="No requests" text="Nothing has gone wrong, or you have not told us yet." action="My orders" onAction={() => navigate('/orders')} />}
      <div className="mt-5 space-y-4">
        {tickets.map((t) => (
          <article key={t.id} className="panel p-4 sm:p-5 rise">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="text-lg font-bold">{REASONS.find(([k]) => k === t.reason)?.[1]}</h2>
              <span className="tag">{t.status === 'open' ? 'Open' : 'Resolved'}</span>
            </div>
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}><Link to={`/order-tracking/${t.orderId}`} className="underline">Order #{t.orderId}</Link>, {t.restaurantName}</p>
            {t.credit > 0 && <p className="mt-2 rounded-2xl px-4 py-2 text-sm font-bold" style={{ backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)' }}>{formatCurrency(t.credit)} credit added for your next order from this kitchen.</p>}
            <Thread ticket={t} staff={false} onSend={send(t.id)} />
          </article>
        ))}
      </div>
    </div>
  );
}
