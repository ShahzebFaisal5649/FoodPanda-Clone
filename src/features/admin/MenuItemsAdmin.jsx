import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, X, Check, ChevronDown } from 'lucide-react';
import { fetchRestaurants } from '../restaurants/restaurantService';
import { fetchMenuItems, addMenuItem, updateMenuItem, deleteMenuItem } from '../restaurant-detail/menuService';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import toast from 'react-hot-toast';
import { menuItemError } from '../../shared/utils/adminChecks';
import { img } from '../../shared/utils/img';

const EMPTY = {
  restaurantId: '', category: '', name: '',
  description: '', image: '', price: '', isPopular: false,
};

export function MenuItemsAdmin() {
  const qc = useQueryClient();
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const { data: restaurants = [] } = useQuery({
    queryKey: ['restaurants', {}],
    queryFn: () => fetchRestaurants({}),
  });

  const { data: menuItems = [], isLoading } = useQuery({
    queryKey: ['menu', selectedRestaurantId],
    queryFn: () => fetchMenuItems(selectedRestaurantId),
    enabled: !!selectedRestaurantId,
  });

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () => {
      const data = {
        ...form,
        restaurantId: Number(form.restaurantId || selectedRestaurantId),
        price: parseFloat(form.price),
        image: form.image?.trim() || img('skillet'),
        variants: form.variants || [],
        addons: form.addons || [],
      };
      if (editTarget) return updateMenuItem(editTarget.id, data);
      return addMenuItem(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu', selectedRestaurantId] });
      toast.success(editTarget ? 'Item updated' : 'Item created');
      closeModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const { mutate: remove } = useMutation({
    mutationFn: deleteMenuItem,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu', selectedRestaurantId] });
      toast.success('Item deleted');
    },
  });

  function openCreate() {
    setEditTarget(null);
    setForm({ ...EMPTY, restaurantId: selectedRestaurantId });
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditTarget(item);
    setForm({ ...item, price: item.price.toString() });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditTarget(null);
    setForm(EMPTY);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>Menu Items</h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              className="pl-3 pr-8 py-2 rounded-xl text-sm font-medium appearance-none focus:outline-none"
              style={{
                backgroundColor: 'var(--color-bg-secondary)',
                border: '1.5px solid var(--color-border)',
                color: 'var(--color-text-primary)',
                minWidth: '200px',
              }}
              value={selectedRestaurantId}
              onChange={e => setSelectedRestaurantId(e.target.value)}
            >
              <option value="">— Select Restaurant —</option>
              {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: 'var(--color-text-muted)' }} />
          </div>
          {selectedRestaurantId && (
            <Button onClick={openCreate} size="sm"><Plus className="w-4 h-4" />Add Item</Button>
          )}
        </div>
      </div>

      {!selectedRestaurantId ? (
        <div className="rounded-2xl p-12 text-center" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          <p style={{ color: 'var(--color-text-muted)' }}>Select a restaurant to manage its menu items.</p>
        </div>
      ) : isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }}>
                {['Item', 'Category', 'Price', 'Popular', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {menuItems.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: idx < menuItems.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <div>
                        <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{item.name}</p>
                        <p className="text-xs line-clamp-1" style={{ color: 'var(--color-text-muted)' }}>{item.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{item.category}</td>
                  <td className="px-4 py-3 font-semibold" style={{ color: 'var(--color-brand)' }}>{formatCurrency(item.price)}</td>
                  <td className="px-4 py-3">
                    {item.isPopular ? (
                      <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: 'var(--color-brand-light)', color: 'var(--color-brand)' }}>Yes</span>
                    ) : (
                      <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)} style={{ color: 'var(--color-brand)' }} className="hover:opacity-70"><Edit className="w-4 h-4" /></button>
                      <button aria-label={`Delete ${item.name}`} onClick={() => window.confirm('Delete this item?') && remove(item.id)} style={{ color: 'var(--color-error)' }} className="hover:opacity-70"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'var(--color-surface-overlay)' }}>
          <div className="w-full max-w-lg rounded-2xl overflow-hidden" style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-modal)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h2 className="font-bold" style={{ color: 'var(--color-text-primary)' }}>{editTarget ? 'Edit Item' : 'Add Item'}</h2>
              <button onClick={closeModal}><X className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} /></button>
            </div>
            <div className="p-6 space-y-4">
              <FormRow label="Name"><input className="admin-input w-full" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></FormRow>
              <FormRow label="Category"><input className="admin-input w-full" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} /></FormRow>
              <FormRow label="Price (₨)"><input type="number" className="admin-input w-full" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} /></FormRow>
              <FormRow label="Image URL"><input className="admin-input w-full" value={form.image} onChange={e => setForm(p => ({ ...p, image: e.target.value }))} /></FormRow>
              <FormRow label="Description"><textarea rows={3} className="admin-input w-full resize-none" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></FormRow>
              <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
                <input type="checkbox" checked={form.isPopular} onChange={e => setForm(p => ({ ...p, isPopular: e.target.checked }))} style={{ accentColor: 'var(--color-brand)' }} />
                Mark as popular
              </label>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <Button variant="ghost" onClick={closeModal} className="flex-1">Cancel</Button>
              <Button onClick={() => { const error = menuItemError(form); if (error) toast.error(error); else save(); }} loading={saving} className="flex-1"><Check className="w-4 h-4" />{editTarget ? 'Save' : 'Create'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormRow({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>{label}</label>
      {children}
    </div>
  );
}
