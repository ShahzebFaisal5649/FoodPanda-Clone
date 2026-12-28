import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, Tag, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { Title, Empty, Dialog, Field, card } from './parts';

const EMPTY = { code: '', discountType: 'percent', value: 10, minOrderValue: 0, description: '', expiresAt: '2099-12-31' };

export function PromoCodesAdmin() {
  const client = useQueryClient();
  const [form, setForm] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const { data: promos, error } = useQuery({ queryKey: ['manage', 'promos'], queryFn: () => api('/admin/promos').then((d) => d.promos), staleTime: 0 });
  const run = useMutation({
    mutationFn: ({ path, method, body }) => api(path, { method, body }),
    onSuccess: () => { client.invalidateQueries({ queryKey: ['manage', 'promos'] }); client.invalidateQueries({ queryKey: ['promos'] }); setForm(null); },
    onError: (e) => toast.error(e.message),
  });

  if (error) return <Empty title="Could not load codes" text={error.message} />;
  if (!promos) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="space-y-4">
      <Title note="Active codes show on the home page." action={<Button size="sm" onClick={() => setForm(EMPTY)}><Plus className="w-4 h-4" />Add code</Button>}>Promo codes</Title>
      {!promos.length && <Empty title="No codes" text="Create one to offer a discount." />}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {promos.map((p) => (
          <article key={p.id} className="rounded-2xl border p-4" style={{ ...card, opacity: p.isActive ? 1 : 0.65 }}>
            <p className="flex items-center gap-2 font-extrabold tracking-wider" style={{ color: 'var(--color-brand)' }}><Tag className="w-4 h-4" /> {p.code}</p>
            <p className="text-sm font-semibold mt-2">{p.discountType === 'flat' ? `${formatCurrency(p.value)} off` : `${p.value}% off`}{p.minOrderValue > 0 && ` over ${formatCurrency(p.minOrderValue)}`}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{p.description} · {p.isActive ? 'Active' : 'Off'} · until {p.expiresAt}</p>
            <div className="flex items-center gap-3 mt-3 text-xs font-bold">
              <button className="cursor-pointer underline" onClick={() => run.mutate({ path: `/admin/promos/${p.id}`, method: 'PATCH', body: { isActive: !p.isActive } })}>{p.isActive ? 'Turn off' : 'Turn on'}</button>
              <button aria-label={`Delete ${p.code}`} className="cursor-pointer" style={{ color: 'var(--color-error)' }} onClick={() => window.confirm(`Delete ${p.code}?`) && run.mutate({ path: `/admin/promos/${p.id}`, method: 'DELETE' })}><Trash2 className="w-4 h-4" /></button>
            </div>
          </article>
        ))}
      </div>
      {form && (
        <Dialog title="New promo code" onClose={() => setForm(null)} footer={<>
          <Button variant="ghost" className="flex-1" onClick={() => setForm(null)}>Cancel</Button>
          <Button className="flex-1" loading={run.isPending} onClick={() => run.mutate({ path: '/admin/promos', method: 'POST', body: form })}>Create code</Button>
        </>}>
          <Field label="Code"><input className="admin-input uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select className="admin-input" value={form.discountType} onChange={set('discountType')}><option value="percent">Percent</option><option value="flat">Rupees</option></select></Field>
            <Field label="Value"><input type="number" className="admin-input" value={form.value} onChange={set('value')} /></Field>
            <Field label="Minimum order (Rs)"><input type="number" className="admin-input" value={form.minOrderValue} onChange={set('minOrderValue')} /></Field>
            <Field label="Expires"><input type="date" className="admin-input" value={form.expiresAt} onChange={set('expiresAt')} /></Field>
          </div>
          <Field label="Description"><input className="admin-input" value={form.description} onChange={set('description')} /></Field>
        </Dialog>
      )}
    </div>
  );
}
