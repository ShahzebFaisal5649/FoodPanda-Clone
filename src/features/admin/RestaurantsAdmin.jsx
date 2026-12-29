import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { forgetCatalogue } from '../restaurants/restaurantService';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { img } from '../../shared/utils/img';
import { useAuthStore } from '../auth/store/useAuthStore';
import { Title, Empty, Dialog, Field, card } from './parts';
import { PhotoPicker } from './PhotoPicker';
import { HoursEditor } from './HoursEditor';
import { todayLabel } from '../../../shared/hours';

const EMPTY = { name: '', image: img('restaurant-dark'), cuisines: '', city: 'Islamabad', priceRange: 2, deliveryTimeMins: 30, deliveryFee: 49, minOrder: 300, address: '', description: '', hasOffers: false };
export const STATUS_LABEL = { draft: 'Draft', live: 'Published', suspended: 'Suspended' };

export function useMyKitchens() {
  return useQuery({ queryKey: ['manage', 'restaurants'], queryFn: () => api('/manage/restaurants').then((d) => d.restaurants), staleTime: 0 });
}

export function RestaurantsAdmin() {
  const client = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { data: kitchens, error } = useMyKitchens();
  const [form, setForm] = useState(null);
  const [find, setFind] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const refresh = () => { forgetCatalogue(); client.invalidateQueries({ queryKey: ['manage'] }); client.invalidateQueries({ queryKey: ['restaurants'] }); };
  const run = useMutation({
    mutationFn: ({ path, method, body }) => api(path, { method, body }),
    onSuccess: (_, v) => { refresh(); if (v.done) toast.success(v.done); setForm(null); },
    onError: (e) => toast.error(e.message),
  });
  const save = () => run.mutate(form.id
    ? { path: `/manage/restaurants/${form.id}`, method: 'PATCH', body: form, done: 'Kitchen saved' }
    : { path: '/manage/restaurants', method: 'POST', body: form, done: 'Kitchen added. Add dishes, then publish it.' });
  const patch = (r, body, done) => run.mutate({ path: `/manage/restaurants/${r.id}`, method: 'PATCH', body, done });

  if (error) return <Empty title="Could not load kitchens" text={error.message} />;
  if (!kitchens) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  const shown = kitchens.filter((r) => `${r.name} ${r.city}`.toLowerCase().includes(find.toLowerCase()));

  return (
    <div className="space-y-4">
      <Title note="Publish a kitchen once its menu has at least one dish." action={<Button size="sm" onClick={() => setForm(EMPTY)}><Plus className="w-4 h-4" />Add kitchen</Button>}>Kitchens</Title>
      {kitchens.length > 6 && <input className="admin-input w-full max-w-xs" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Filter by name or city" aria-label="Filter kitchens" />}
      {!kitchens.length && <Empty title="No kitchen yet" text="Add your kitchen to start building its menu." action={<Button onClick={() => setForm(EMPTY)}>Add your kitchen</Button>} />}

      <div className="grid gap-3 lg:grid-cols-2">
        {shown.map((r) => (
          <article key={r.id} className="rounded-2xl border p-4 flex gap-4 min-w-0" style={card}>
            <img src={r.image} alt="" loading="lazy" className="w-20 h-20 rounded-xl object-cover shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold truncate">{r.name}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{r.city} · {r.cuisines.join(', ')} · min {formatCurrency(r.minOrder)}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: r.status === 'live' ? 'var(--color-success)' : 'var(--color-error)' }}>{STATUS_LABEL[r.status]} · {r.isOpen ? 'Taking orders' : 'Paused'} · {todayLabel(r.hours)}</p>
              <label className="mt-1.5 flex items-center gap-2 text-xs font-bold">Busy now?
                <select className="admin-input !py-1 !text-xs" value={r.busyMins} onChange={(e) => patch(r, { busyMins: Number(e.target.value) }, 'Preparation time updated')}>
                  <option value={0}>Normal time</option><option value={10}>+10 min</option><option value={20}>+20 min</option><option value={30}>+30 min</option>
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-2 text-xs font-bold">
                <button className="cursor-pointer underline" onClick={() => patch(r, { isOpen: !r.isOpen })}>{r.isOpen ? 'Pause orders' : 'Resume orders'}</button>
                {r.status === 'draft' && <button className="cursor-pointer underline" style={{ color: 'var(--color-brand)' }} onClick={() => patch(r, { status: 'live' }, `${r.name} is published`)}>Publish</button>}
                {r.status === 'live' && <button className="cursor-pointer underline" onClick={() => patch(r, { status: 'draft' }, 'Moved to draft')}>Unpublish</button>}
                {user.isAdmin && <button className="cursor-pointer underline" onClick={() => patch(r, { status: r.status === 'suspended' ? 'draft' : 'suspended' })}>{r.status === 'suspended' ? 'Lift suspension' : 'Suspend'}</button>}
                <Link to={`/admin/menu-items?kitchen=${r.id}`} className="underline">Menu</Link>
                <Link to={`/restaurant/${r.id}`} className="underline">View</Link>
                <button aria-label={`Edit ${r.name}`} className="cursor-pointer" onClick={() => setForm({ ...r, cuisines: r.cuisines.join(', ') })}><Edit className="w-4 h-4" /></button>
                <button aria-label={`Delete ${r.name}`} className="cursor-pointer" style={{ color: 'var(--color-error)' }} onClick={() => window.confirm(`Delete "${r.name}"? This cannot be undone.`) && run.mutate({ path: `/manage/restaurants/${r.id}`, method: 'DELETE', done: 'Kitchen deleted' })}><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {form && (
        <Dialog title={form.id ? 'Edit kitchen' : 'Add kitchen'} onClose={() => setForm(null)} footer={<>
          <Button variant="ghost" className="flex-1" onClick={() => setForm(null)}>Cancel</Button>
          <Button className="flex-1" loading={run.isPending} onClick={save}>{form.id ? 'Save changes' : 'Add kitchen'}</Button>
        </>}>
          <Field label="Name"><input className="admin-input" value={form.name} onChange={set('name')} /></Field>
          <PhotoPicker value={form.image} onChange={(image) => setForm({ ...form, image })} />
          <Field label="Cuisines, separated by commas"><input className="admin-input" value={form.cuisines} onChange={set('cuisines')} placeholder="Pakistani, BBQ" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><select className="admin-input" value={form.city} onChange={set('city')}>{['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Peshawar', 'Quetta'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Price level"><select className="admin-input" value={form.priceRange} onChange={set('priceRange')}><option value={1}>$</option><option value={2}>$$</option><option value={3}>$$$</option></select></Field>
            <Field label="Delivery time (min)"><input type="number" className="admin-input" value={form.deliveryTimeMins} onChange={set('deliveryTimeMins')} /></Field>
            <Field label="Delivery fee (Rs)"><input type="number" className="admin-input" value={form.deliveryFee} onChange={set('deliveryFee')} /></Field>
            <Field label="Minimum order (Rs)"><input type="number" className="admin-input" value={form.minOrder} onChange={set('minOrder')} /></Field>
          </div>
          <Field label="Street address"><input className="admin-input" value={form.address} onChange={set('address')} /></Field>
          <Field label="Description"><textarea rows={3} className="admin-input resize-none" value={form.description} onChange={set('description')} /></Field>
          {form.id && <HoursEditor value={form.hours} onChange={(hours) => setForm({ ...form, hours })} />}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.hasOffers} onChange={(e) => setForm({ ...form, hasOffers: e.target.checked })} style={{ accentColor: 'var(--color-brand)' }} /> Show the Offers badge</label>
        </Dialog>
      )}
    </div>
  );
}
