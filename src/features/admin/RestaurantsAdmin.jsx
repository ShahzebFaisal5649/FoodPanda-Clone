import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, X, Check, ToggleLeft, ToggleRight } from 'lucide-react';
import { fetchRestaurants, deleteRestaurant, updateRestaurant, createRestaurant } from '../restaurants/restaurantService';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import toast from 'react-hot-toast';
import { restaurantError } from '../../shared/utils/adminChecks';
import { img } from '../../shared/utils/img';

const EMPTY_FORM = {
  name: '', image: '', cuisines: '', city: 'Islamabad',
  rating: 4.0, reviewCount: 0, deliveryTimeMins: 30, deliveryFee: 49,
  minOrder: 300, priceRange: 2, isOpen: true, hasOffers: false,
  description: '', address: '', distanceMocked: 1.0,
};

export function RestaurantsAdmin() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: restaurants = [], isLoading } = useQuery({
    queryKey: ['restaurants', {}],
    queryFn: () => fetchRestaurants({}),
  });

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () => {
      const data = {
        ...form,
        image: form.image.trim() || img('restaurant-dark'),
        cuisines: form.cuisines.split(',').map(c => c.trim()).filter(Boolean),
        rating: parseFloat(form.rating),
        reviewCount: parseInt(form.reviewCount, 10),
        deliveryTimeMins: parseInt(form.deliveryTimeMins, 10),
        deliveryFee: parseInt(form.deliveryFee, 10),
        minOrder: parseInt(form.minOrder, 10),
        priceRange: parseInt(form.priceRange, 10),
      };
      if (editTarget) return updateRestaurant(editTarget.id, data);
      return createRestaurant(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] });
      toast.success(editTarget ? 'Restaurant updated' : 'Restaurant created');
      closeModal();
    },
    onError: (err) => toast.error(err.message),
  });

  const { mutate: remove } = useMutation({
    mutationFn: deleteRestaurant,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['restaurants'] }); toast.success('Restaurant deleted'); },
    onError: (err) => toast.error(err.message),
  });

  const { mutate: toggleOpen } = useMutation({
    mutationFn: ({ id, isOpen }) => updateRestaurant(id, { isOpen }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['restaurants'] }),
  });

  function openCreate() {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(r) {
    setEditTarget(r);
    setForm({ ...r, cuisines: r.cuisines.join(', ') });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditTarget(null);
    setForm(EMPTY_FORM);
  }

  function handleDelete(r) {
    if (window.confirm(`Delete "${r.name}"? This cannot be undone.`)) {
      remove(r.id);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>Restaurants</h1>
        <Button onClick={openCreate} size="sm"><Plus className="w-4 h-4" />Add Restaurant</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }}>
                {['Restaurant', 'City', 'Rating', 'Min Order', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {restaurants.map((r, idx) => (
                <tr
                  key={r.id}
                  style={{
                    borderBottom: idx < restaurants.length - 1 ? '1px solid var(--color-border)' : 'none',
                  }}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={r.image} alt={r.name} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <div>
                        <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{r.name}</p>
                        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{r.cuisines.join(', ')}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{r.city}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold" style={{ color: 'var(--color-rating)' }}>{Number(r.rating).toFixed(1)}</span>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{formatCurrency(r.minOrder)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleOpen({ id: r.id, isOpen: !r.isOpen })}
                      className="flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: r.isOpen ? 'var(--color-success)' : 'var(--color-text-muted)' }}
                    >
                      {r.isOpen ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      {r.isOpen ? 'Open' : 'Closed'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(r)} className="hover:opacity-70 transition-opacity" style={{ color: 'var(--color-brand)' }}>
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(r)} className="hover:opacity-70 transition-opacity" style={{ color: 'var(--color-error)' }}>
                        <Trash2 className="w-4 h-4" />
                      </button>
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
          <div className="w-full max-w-xl rounded-2xl overflow-hidden" style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-modal)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h2 className="font-bold" style={{ color: 'var(--color-text-primary)' }}>
                {editTarget ? 'Edit Restaurant' : 'Add Restaurant'}
              </h2>
              <button onClick={closeModal} style={{ color: 'var(--color-text-muted)' }}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <FormRow label="Name"><input className="admin-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></FormRow>
              <FormRow label="Image URL"><input className="admin-input" value={form.image} onChange={e => setForm(p => ({ ...p, image: e.target.value }))} /></FormRow>
              <FormRow label="Cuisines (comma-separated)"><input className="admin-input" value={form.cuisines} onChange={e => setForm(p => ({ ...p, cuisines: e.target.value }))} /></FormRow>
              <FormRow label="City">
                <select className="admin-input" value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))}>
                  {['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Peshawar', 'Quetta'].map(c => <option key={c}>{c}</option>)}
                </select>
              </FormRow>
              <div className="grid grid-cols-2 gap-4">
                <FormRow label="Rating"><input type="number" step="0.1" min="0" max="5" className="admin-input" value={form.rating} onChange={e => setForm(p => ({ ...p, rating: e.target.value }))} /></FormRow>
                <FormRow label="Delivery Time (mins)"><input type="number" className="admin-input" value={form.deliveryTimeMins} onChange={e => setForm(p => ({ ...p, deliveryTimeMins: e.target.value }))} /></FormRow>
                <FormRow label="Delivery Fee (₨)"><input type="number" className="admin-input" value={form.deliveryFee} onChange={e => setForm(p => ({ ...p, deliveryFee: e.target.value }))} /></FormRow>
                <FormRow label="Min Order (₨)"><input type="number" className="admin-input" value={form.minOrder} onChange={e => setForm(p => ({ ...p, minOrder: e.target.value }))} /></FormRow>
              </div>
              <FormRow label="Address"><input className="admin-input" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} /></FormRow>
              <FormRow label="Description"><textarea rows={3} className="admin-input resize-none" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></FormRow>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
                  <input type="checkbox" checked={form.isOpen} onChange={e => setForm(p => ({ ...p, isOpen: e.target.checked }))} style={{ accentColor: 'var(--color-brand)' }} />
                  Open now
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
                  <input type="checkbox" checked={form.hasOffers} onChange={e => setForm(p => ({ ...p, hasOffers: e.target.checked }))} style={{ accentColor: 'var(--color-brand)' }} />
                  Has Offers
                </label>
              </div>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <Button variant="ghost" onClick={closeModal} className="flex-1">Cancel</Button>
              <Button onClick={() => { const error = restaurantError(form); if (error) toast.error(error); else save(); }} loading={saving} className="flex-1">
                <Check className="w-4 h-4" />
                {editTarget ? 'Save Changes' : 'Create Restaurant'}
              </Button>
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
