import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { api } from '../../shared/services/api';
import { Scene3D } from '../../shared/three/Scene3D';
import { CountUp } from '../../shared/components/CountUp';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { ordersCsv } from '../../../shared/insights';
import { DAYS, clock } from '../../../shared/hours';
import { useMyKitchens } from './RestaurantsAdmin';
import { Title, Empty, card } from './parts';

const loadBars = () => import('../../shared/three/barsScene').then((m) => m.createBarsScene);

export function InsightsAdmin() {
  const [kitchen, setKitchen] = useState(0);
  const [days, setDays] = useState(30);
  const { data: kitchens = [] } = useMyKitchens();
  const { data, error } = useQuery({ queryKey: ['manage', 'insights', kitchen, days], queryFn: () => api(`/manage/insights/${kitchen}/${days}`), staleTime: 0 });

  function download() {
    const url = URL.createObjectURL(new Blob(['﻿', ordersCsv(data.orders)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `zestrun-orders-${days}-days.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const s = data?.insights;
  const busiest = s ? Math.max(1, ...s.hours) : 1;
  const weekMax = s ? Math.max(1, ...s.weekdays) : 1;

  return (
    <div className="space-y-5">
      <Title note="What sold, when, and who came back. Pakistan time." action={
        <Button size="sm" onClick={download} disabled={!data?.orders.length}><Download className="w-4 h-4" />Orders CSV</Button>
      }>Insights</Title>
      <div className="flex flex-wrap items-center gap-2">
        <select className="admin-input max-w-full" value={kitchen} onChange={(e) => setKitchen(Number(e.target.value))} aria-label="Kitchen">
          <option value={0}>All kitchens</option>
          {kitchens.map((k) => <option key={k.id} value={k.id}>{k.name}, {k.city}</option>)}
        </select>
        {[7, 30, 90].map((d) => <button key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{d} days</button>)}
      </div>

      {error && <Empty title="Could not load insights" text={error.message} />}
      {!data && !error && <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>}
      {s && !s.orders && <Empty title="No orders in this period" text="Figures appear as soon as customers order." />}
      {s?.orders > 0 && (
        <>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[['Delivered sales', s.sales, formatCurrency], ['Average order', s.average, formatCurrency], ['Orders', s.orders], ['Cancelled', s.cancelled], ['Delivered', s.delivered], ['Customers', s.customers], ['Came back', s.returning], ['Orders per customer', s.customers ? Math.round((10 * (s.orders - s.cancelled)) / s.customers) / 10 : 0, (n) => String(Math.round(n * 10) / 10)]].map(([label, value, format], i) => (
              <div key={label} className={`rise rounded-[22px] p-4 flex flex-col-reverse ${i === 0 ? 'block-butter' : 'panel'}`}>
                <dt className="text-xs font-bold">{label}</dt>
                <dd className="text-2xl sm:text-3xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={value} format={format} /></dd>
              </div>
            ))}
          </dl>

          <section className="rounded-[24px] border-2 p-4 sm:p-5" style={card}>
            <h2 className="text-lg font-bold">Orders per day, last 14 days shown</h2>
            <Scene3D key={`${kitchen}-${days}`} load={loadBars} options={{ days: s.daily.slice(-14) }} className="h-64 sm:h-80"
              label={s.daily.slice(-14).map((d) => `${d.day}: ${d.orders}`).join(', ')}
              fallback={<ul className="text-sm">{s.daily.filter((d) => d.orders).map((d) => <li key={d.day}>{d.day}: {d.orders} orders, {formatCurrency(d.value)}</li>)}</ul>} />
          </section>

          <div className="grid lg:grid-cols-2 gap-4">
            <section className="rounded-[24px] border-2 p-5" style={card}>
              <h2 className="text-lg font-bold mb-3">Top dishes</h2>
              <ol className="space-y-2.5">
                {s.dishes.map((d) => (
                  <li key={d.name} className="text-sm">
                    <p className="flex justify-between gap-3"><span className="font-semibold truncate">{d.name}</span><span className="shrink-0">{d.qty} sold, {formatCurrency(d.value)}</span></p>
                    <div className="h-2.5 rounded-full mt-1" style={{ width: `${(d.qty / s.dishes[0].qty) * 100}%`, backgroundColor: 'var(--color-brand-solid)' }} />
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-[24px] border-2 p-5" style={card}>
              <h2 className="text-lg font-bold mb-3">Busy hours</h2>
              <div className="flex items-end gap-0.5 h-32" role="img" aria-label={s.hours.map((n, h) => (n ? `${clock(h * 60)}: ${n}` : '')).filter(Boolean).join(', ')}>
                {s.hours.map((n, h) => <div key={h} title={`${clock(h * 60)}: ${n}`} className="flex-1 rounded-t-md" style={{ height: `${Math.max(3, (n / busiest) * 100)}%`, backgroundColor: n === busiest ? 'var(--color-brand-solid)' : n ? '#FFD23F' : 'var(--color-bg-tertiary)' }} />)}
              </div>
              <p className="flex justify-between text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}><span>00:00</span><span>12:00</span><span>23:00</span></p>
              <h2 className="text-lg font-bold mt-5 mb-2">By weekday</h2>
              {s.weekdays.map((n, d) => (
                <p key={d} className="flex items-center gap-2 text-xs font-semibold py-0.5">
                  <span className="w-10">{DAYS[d].slice(0, 3)}</span>
                  <span className="h-2.5 rounded-full" style={{ width: `${(n / weekMax) * 70}%`, backgroundColor: n ? '#FFD23F' : 'transparent' }} />
                  <span>{n}</span>
                </p>
              ))}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
