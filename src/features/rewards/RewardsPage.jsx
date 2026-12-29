import { PhotoBanner } from '../../shared/components/PhotoBanner';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../shared/services/api';
import { CountUp } from '../../shared/components/CountUp';
import { EmptyState } from '../../shared/components/EmptyState';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { MIN_REDEEM, RUPEES_PER_POINT } from '../../../shared/rewards';

export function RewardsPage() {
  const navigate = useNavigate();
  const { data: rewards, error } = useQuery({ queryKey: ['rewards'], queryFn: () => api('/rewards').then((d) => d.rewards), staleTime: 0 });
  useEffect(() => { document.title = 'Rewards | Zestrun'; }, []);
  if (error) return <EmptyState className="min-h-[60vh] justify-center" title="Could not load rewards" text={error.message} />;
  if (!rewards) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  const sum = (key) => rewards.reduce((s, r) => s + r[key], 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <PhotoBanner photo="reward" title="Rewards">
        <p className="mt-3 max-w-xl font-semibold text-white/90">
          Every {formatCurrency(RUPEES_PER_POINT)} of food earns one point once the order arrives. A point is worth {formatCurrency(1)} at the same kitchen, from {MIN_REDEEM} points.
        </p>
      </PhotoBanner>
      <dl className="grid grid-cols-3 gap-3 mt-6">
        {[['points', 'Points ready', 'panel'], ['pending', 'On the way', 'panel'], ['credit', 'Kitchen credit (Rs)', 'panel']].map(([k, label, look]) => (
          <div key={k} className={`rise rounded-[24px] p-4 sm:p-6 flex flex-col-reverse ${look}`}>
            <dt className="text-xs sm:text-sm font-bold">{label}</dt>
            <dd className="text-3xl sm:text-5xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={sum(k)} /></dd>
          </div>
        ))}
      </dl>
      {!rewards.length && <EmptyState title="Nothing earned yet" text="Points appear here after your first order from a kitchen arrives." action="Find a kitchen" onAction={() => navigate('/restaurants')} />}
      <ul className="mt-6 space-y-3">
        {rewards.map((r) => (
          <li key={r.restaurantId} data-reveal="" className="panel p-4 flex gap-4 items-center">
            <img src={r.image} alt="" className="w-16 h-16 rounded-2xl object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold truncate">{r.name}, {r.city}</h2>
              <p className="text-sm font-semibold">{r.points} points{r.pending ? `, ${r.pending} more on the way` : ''}{r.credit ? `, ${formatCurrency(r.credit)} credit` : ''}</p>
              <div className="h-2.5 rounded-full mt-2 overflow-hidden" style={{ backgroundColor: 'var(--color-bg-tertiary)' }}>
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (r.points / MIN_REDEEM) * 100)}%`, backgroundColor: '#FFD23F' }} />
              </div>
            </div>
            <Link to={`/restaurant/${r.restaurantId}`} className="btn3d btn-tomato px-4 py-2 text-sm shrink-0">Order</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
