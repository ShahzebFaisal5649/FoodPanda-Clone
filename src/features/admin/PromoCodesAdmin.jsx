import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, Tag, Plus, X, Check } from 'lucide-react';
import { useState } from 'react';
import { db } from '../../shared/services/db';
import { delay } from '../../shared/utils/delay';
import { Button } from '../../shared/components/Button';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import toast from 'react-hot-toast';
import { promoError } from '../../shared/utils/adminChecks';

async function fetchPromoCodes() {
  await delay(100, 300);
  return db.promoCodes.toArray();
}

async function createPromoCode(data) {
  await delay();
  return db.promoCodes.add({ ...data, isActive: true });
}

async function togglePromoActive(id, isActive) {
  await delay(100, 200);
  return db.promoCodes.update(Number(id), { isActive });
}

async function deletePromoCode(id) {
  await delay();
  return db.promoCodes.delete(Number(id));
}

const EMPTY = {
  code: '', discountType: 'percent', value: 10,
  minOrderValue: 0, description: '', expiresAt: '2099-12-31',
};

export function PromoCodesAdmin() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const { data: promos = [], isLoading } = useQuery({
    queryKey: ['promo-codes'],
    queryFn: fetchPromoCodes,
  });

  const { mutate: create, isPending: creating } = useMutation({
    mutationFn: () => createPromoCode({
      ...form,
      code: form.code.toUpperCase().trim(),
      value: parseFloat(form.value),
      minOrderValue: parseFloat(form.minOrderValue),
      expiresAt: new Date(form.expiresAt),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['promo-codes'] });
      toast.success('Promo code created!');
      setModalOpen(false);
      setForm(EMPTY);
    },
    onError: (err) => toast.error(err.message),
  });

  const { mutate: toggle } = useMutation({
    mutationFn: ({ id, isActive }) => togglePromoActive(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promo-codes'] }),
  });

  const { mutate: remove } = useMutation({
    mutationFn: deletePromoCode,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['promo-codes'] });
      toast.success('Promo code deleted');
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>Promo Codes</h1>
        <Button onClick={() => setModalOpen(true)} size="sm"><Plus className="w-4 h-4" />Add Code</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <p style={{ color: 'var(--color-text-muted)' }}>Loading…</p>
        ) : promos.map(promo => (
          <div
            key={promo.id}
            className="rounded-2xl p-5"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: `1.5px solid ${promo.isActive ? 'var(--color-brand)' : 'var(--color-border)'}`,
              opacity: promo.isActive ? 1 : 0.6,
            }}
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                style={{ backgroundColor: 'var(--color-brand-light)' }}
              >
                <Tag className="w-4 h-4" style={{ color: 'var(--color-brand)' }} />
                <span className="font-black text-sm tracking-wider" style={{ color: 'var(--color-brand)' }}>
                  {promo.code}
                </span>
              </div>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={{
                  backgroundColor: promo.isActive ? 'var(--color-success-bg)' : 'var(--color-error-bg)',
                  color: promo.isActive ? 'var(--color-success)' : 'var(--color-error)',
                }}
              >
                {promo.isActive ? 'Active' : 'Disabled'}
              </span>
            </div>

            <p className="text-sm font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
              {promo.discountType === 'flat'
                ? `${formatCurrency(promo.value)} off`
                : `${promo.value}% off`}
            </p>
            <p className="text-xs mb-1" style={{ color: 'var(--color-text-secondary)' }}>{promo.description}</p>
            {promo.minOrderValue > 0 && (
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                Min order: {formatCurrency(promo.minOrderValue)}
              </p>
            )}
            <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
              Expires: {new Date(promo.expiresAt).toLocaleDateString()}
            </p>

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => toggle({ id: promo.id, isActive: !promo.isActive })}
                className="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: promo.isActive ? 'var(--color-error-bg)' : 'var(--color-success-bg)',
                  color: promo.isActive ? 'var(--color-error)' : 'var(--color-success)',
                }}
              >
                {promo.isActive ? 'Disable' : 'Enable'}
              </button>
              <button
                onClick={() => window.confirm('Delete this promo code?') && remove(promo.id)}
                className="p-1.5 rounded-lg hover:opacity-80 transition-opacity"
                style={{ backgroundColor: 'var(--color-error-bg)', color: 'var(--color-error)' }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'var(--color-surface-overlay)' }}>
          <div className="w-full max-w-md rounded-2xl overflow-hidden" style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-modal)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h2 className="font-bold" style={{ color: 'var(--color-text-primary)' }}>New Promo Code</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-4 h-4" style={{ color: 'var(--color-text-muted)' }} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Code</label>
                <input className="admin-input w-full uppercase" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="e.g. SAVE50" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Type</label>
                  <select className="admin-input w-full" value={form.discountType} onChange={e => setForm(p => ({ ...p, discountType: e.target.value }))}>
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat (₨)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Value</label>
                  <input type="number" className="admin-input w-full" value={form.value} onChange={e => setForm(p => ({ ...p, value: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Min Order (₨)</label>
                <input type="number" className="admin-input w-full" value={form.minOrderValue} onChange={e => setForm(p => ({ ...p, minOrderValue: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Description</label>
                <input className="admin-input w-full" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Expires At</label>
                <input type="date" className="admin-input w-full" value={form.expiresAt} onChange={e => setForm(p => ({ ...p, expiresAt: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <Button variant="ghost" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={() => { const error = promoError(form, promos); if (error) toast.error(error); else create(); }} loading={creating} className="flex-1">
                <Check className="w-4 h-4" />Create Code
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
