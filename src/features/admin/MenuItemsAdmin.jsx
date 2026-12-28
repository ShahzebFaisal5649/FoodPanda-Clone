import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { forgetCatalogue } from '../restaurants/restaurantService';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { img } from '../../shared/utils/img';
import { useMyKitchens } from './RestaurantsAdmin';
import { Title, Empty, Dialog, Field, card } from './parts';
import { PhotoPicker } from './PhotoPicker';

const EMPTY = { category: '', name: '', description: '', image: img('skillet'), price: '', isPopular: false, isVeg: false, available: true, large: '', extras: '' };

// The form keeps the common case simple: an optional large portion and a list of extras.
const toForm = (item) => ({
  ...item,
  large: item.variants[0]?.options[1]?.priceDelta ?? '',
  extras: item.addons.map((a) => `${a.name}:${a.price}`).join(', '),
});
const toBody = (form) => ({
  ...form,
  variants: form.large === '' ? [] : [{ name: 'Portion', required: true, options: [{ label: 'Regular', priceDelta: 0 }, { label: 'Large', priceDelta: Number(form.large) }] }],
  addons: String(form.extras).split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [name, price] = s.split(':'); return { name: name.trim(), price: Number(price ?? NaN) }; }),
});

export function MenuItemsAdmin() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { data: kitchens, error } = useMyKitchens();
  const id = params.get('kitchen') || (kitchens?.length === 1 ? String(kitchens[0].id) : '');
  const [form, setForm] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const check = (key) => (e) => setForm({ ...form, [key]: e.target.checked });

  const menu = useQuery({ queryKey: ['manage', 'menu', id], queryFn: () => api(`/manage/restaurants/${id}/menu`).then((d) => d.items), enabled: !!id, staleTime: 0 });
  const run = useMutation({
    mutationFn: ({ path, method, body }) => api(path, { method, body }),
    onSuccess: (_, v) => { forgetCatalogue(); client.invalidateQueries({ queryKey: ['manage'] }); client.invalidateQueries({ queryKey: ['restaurant'] }); toast.success(v.done); setForm(null); },
    onError: (e) => toast.error(e.message),
  });
  const save = () => run.mutate(form.id
    ? { path: `/manage/menu/${form.id}`, method: 'PATCH', body: toBody(form), done: 'Dish saved' }
    : { path: `/manage/restaurants/${id}/menu`, method: 'POST', body: toBody(form), done: 'Dish added' });

  if (error) return <Empty title="Could not load menus" text={error.message} />;
  if (!kitchens) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  if (!kitchens.length) return <Empty title="Add a kitchen first" text="A menu belongs to a kitchen." action={<Link to="/admin/restaurants"><Button>Add your kitchen</Button></Link>} />;

  return (
    <div className="space-y-4">
      <Title note="Changes show to customers straight away." action={id && <Button size="sm" onClick={() => setForm(EMPTY)}><Plus className="w-4 h-4" />Add dish</Button>}>Menus</Title>
      <select className="admin-input w-full max-w-xs" aria-label="Kitchen" value={id} onChange={(e) => setParams(e.target.value ? { kitchen: e.target.value } : {})}>
        <option value="">Choose a kitchen</option>
        {kitchens.map((r) => <option key={r.id} value={r.id}>{r.name}, {r.city}</option>)}
      </select>

      {menu.error && <Empty title="Could not load this menu" text={menu.error.message} />}
      {id && menu.isLoading && <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>}
      {menu.data && !menu.data.length && <Empty title="This menu is empty" text="Add the first dish, then publish the kitchen." action={<Button onClick={() => setForm(EMPTY)}>Add dish</Button>} />}
      {menu.data?.map((item) => (
        <article key={item.id} className="rounded-xl border p-3 flex items-center gap-3" style={card}>
          <img src={item.image} alt="" loading="lazy" className="w-14 h-14 rounded-lg object-cover shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm truncate">{item.name}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{item.category} · {formatCurrency(item.price)}{item.isPopular && ' · Popular'}{item.isVeg && ' · Vegetarian'}{!item.available && ' · Hidden'}</p>
          </div>
          <button aria-label={`Edit ${item.name}`} onClick={() => setForm(toForm(item))} className="p-2 cursor-pointer"><Edit className="w-4 h-4" /></button>
          <button aria-label={`Delete ${item.name}`} onClick={() => window.confirm(`Delete ${item.name}?`) && run.mutate({ path: `/manage/menu/${item.id}`, method: 'DELETE', done: 'Dish deleted' })} className="p-2 cursor-pointer" style={{ color: 'var(--color-error)' }}><Trash2 className="w-4 h-4" /></button>
        </article>
      ))}

      {form && (
        <Dialog title={form.id ? 'Edit dish' : 'Add dish'} onClose={() => setForm(null)} footer={<>
          <Button variant="ghost" className="flex-1" onClick={() => setForm(null)}>Cancel</Button>
          <Button className="flex-1" loading={run.isPending} onClick={save}>{form.id ? 'Save' : 'Add dish'}</Button>
        </>}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" className="col-span-2"><input className="admin-input" value={form.name} onChange={set('name')} /></Field>
            <Field label="Category"><input className="admin-input" value={form.category} onChange={set('category')} placeholder="Mains" /></Field>
            <Field label="Price (Rs)"><input type="number" className="admin-input" value={form.price} onChange={set('price')} /></Field>
          </div>
          <PhotoPicker value={form.image} onChange={(image) => setForm({ ...form, image })} />
          <Field label="Description"><textarea rows={2} className="admin-input resize-none" value={form.description} onChange={set('description')} /></Field>
          <Field label="Extra cost for a large portion (leave empty for one size)"><input type="number" className="admin-input" value={form.large} onChange={set('large')} /></Field>
          <Field label="Extras as name:price, separated by commas"><input className="admin-input" value={form.extras} onChange={set('extras')} placeholder="Extra Sauce:60, Side Salad:120" /></Field>
          <div className="flex flex-wrap gap-4 text-sm">
            {[['isPopular', 'Popular'], ['isVeg', 'Vegetarian'], ['available', 'Available to order']].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2"><input type="checkbox" checked={form[key]} onChange={check(key)} style={{ accentColor: 'var(--color-brand)' }} /> {label}</label>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}
