import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../shared/services/api';
import { Scene3D } from '../../shared/three/Scene3D';
import { CountUp } from '../../shared/components/CountUp';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { Button } from '../../shared/components/Button';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { formatDateTime } from '../../shared/utils/formatTime';
import { useAuthStore } from '../auth/store/useAuthStore';
import { Title, Empty, card } from './parts';

const loadBars = () => import('../../shared/three/barsScene').then((m) => m.createBarsScene);

export function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data, error } = useQuery({ queryKey: ['manage', 'summary'], queryFn: () => api('/manage/summary'), refetchInterval: 20000, staleTime: 0 });
  if (error) return <Empty title="Could not load the overview" text={error.message} />;
  if (!data) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;

  const stats = [
    ['Open orders', data.open], ['All orders', data.orders], ['Delivered value', data.revenue, formatCurrency],
    ['Kitchens', data.restaurants], ['Reviews', data.reviews], ...(user.isAdmin ? [['Accounts', data.users]] : []),
  ];

  return (
    <div className="space-y-6">
      <Title note={user.isAdmin ? 'Everything across Zestrun.' : 'Your kitchens and their orders.'}>Overview</Title>
      {!data.restaurants && (
        <Empty title="Start with your kitchen" text="Add its details and a few dishes, then publish it so people can order." action={<Link to="/admin/restaurants"><Button>Add your kitchen</Button></Link>} />
      )}
      <dl className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats.map(([label, value, format]) => (
          <div key={label} className="rise rounded-[22px] border-2 p-4" style={card}>
            <dt className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>{label}</dt>
            <dd className="text-2xl font-extrabold mt-1" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={value} format={format} /></dd>
          </div>
        ))}
      </dl>

      <section className="rounded-[24px] border-2 p-4 sm:p-5" style={card}>
        <h2 className="font-bold">Orders, last 14 days</h2>
        {data.days.some((d) => d.orders) ? (
          <>
            <Scene3D key={JSON.stringify(data.days)} load={loadBars} options={{ days: data.days }} className="h-64 sm:h-80" label={`Orders per day: ${data.days.map((d) => `${d.day} ${d.orders}`).join(', ')}`}
              fallback={<ul className="text-sm mt-2">{data.days.filter((d) => d.orders).map((d) => <li key={d.day}>{d.day}: {d.orders} orders, {formatCurrency(d.value)}</li>)}</ul>} />
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Day of the month below each block, orders above it. Today is in yellow. Drag to turn.</p>
          </>
        ) : <p className="text-sm py-8 text-center" style={{ color: 'var(--color-text-secondary)' }}>The chart fills in with your first order.</p>}
      </section>

      <section className="rounded-[24px] border-2 p-4 sm:p-5" style={card}>
        <div className="flex justify-between gap-3 mb-2">
          <h2 className="font-bold">Latest orders</h2>
          <Link to="/admin/orders" className="text-sm font-bold" style={{ color: 'var(--color-brand)' }}>All orders</Link>
        </div>
        {!data.recent.length && <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No orders yet.</p>}
        {data.recent.map((o) => (
          <div key={o.id} className="flex items-center justify-between gap-3 py-3 border-t text-sm" style={{ borderColor: 'var(--color-border)' }}>
            <div className="min-w-0">
              <p className="font-semibold truncate">#{o.id} · {o.restaurantName}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{formatDateTime(o.placedAt)} · {o.live.replaceAll('_', ' ')}</p>
            </div>
            <span className="font-bold shrink-0">{formatCurrency(o.total)}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
