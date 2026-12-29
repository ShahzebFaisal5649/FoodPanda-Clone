import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react';
import { fetchProducts, fetchShops } from './catalogueService';
import { Button } from '../../shared/components/Button';
import { usePantryStore } from '../pantry/usePantryStore';
import { pantryTotals } from '../../../shared/pricing';
import { formatCurrency } from '../../shared/utils/formatCurrency';

// Which pantry aisles each kind of shop stocks.
const AISLES = {
  Pharmacy: ['Health & Beauty'],
  Beauty: ['Health & Beauty'],
  'Health & Beauty': ['Health & Beauty'],
  'Bakery & Dessert': ['Bakery & Sweets'],
  'Frozen Food': ['Dairy Products'],
  'Fresh Bazaar': ['Fresh Produce', 'Dairy Products'],
  'Fruits & Vegetables': ['Fresh Produce'],
};

export function ShopDetailPage() {
  const { id } = useParams();
  const { items, addItem, removeItem } = usePantryStore();

  const { data: shop, isLoading } = useQuery({
    queryKey: ['shop', id],
    queryFn: () => fetchShops().then((list) => list.find((s) => s.id === Number(id)) ?? null),
  });
  const { data: products = [] } = useQuery({ queryKey: ['pantry-products'], queryFn: fetchProducts });

  if (isLoading) return null;
  if (!shop) {
    return (
      <div className="p-8">
        <p className="mb-3">Shop not found.</p>
        <Link to="/shops" style={{ color: 'var(--color-brand)' }}>Back to shops</Link>
      </div>
    );
  }

  const aisles = AISLES[shop.shopType];
  const shelf = aisles ? products.filter((p) => aisles.includes(p.category)) : products;
  const { total } = pantryTotals(items);
  const card = { borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="rounded-[28px] p-6 mb-6 border-2" style={card}>
        <h1 className="text-2xl font-extrabold mb-1">{shop.name}</h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          {shop.shopType} · {shop.city} · about {shop.deliveryTimeMins} min
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {shelf.map((p) => {
          const qty = items.find((i) => i.id === p.id)?.qty ?? 0;
          return (
            <div key={p.id} data-reveal="" className="lift border-2 rounded-[22px] p-3" style={card}>
              <img src={p.image} alt={p.name} className="w-full aspect-[4/3] object-cover rounded-lg mb-3" />
              <h3 className="font-bold text-sm">{p.name}</h3>
              <p className="text-sm font-bold my-2" style={{ color: 'var(--color-brand)' }}>{formatCurrency(p.price)}</p>
              {qty === 0 ? (
                <Button size="sm" className="w-full" onClick={() => addItem(p)}>Add</Button>
              ) : (
                <div className="flex items-center justify-between">
                  <button aria-label={`Remove one ${p.name}`} onClick={() => removeItem(p.id)} className="p-2"><Minus className="w-4 h-4" /></button>
                  <span className="font-bold text-sm">{qty}</span>
                  <button aria-label={`Add one ${p.name}`} onClick={() => addItem(p)} className="p-2"><Plus className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {items.length > 0 && (
        <Link to="/pantry" className="sticky bottom-4 mt-6 block text-center rounded-2xl p-4 font-bold text-white" style={{ backgroundColor: 'var(--color-brand-solid)' }}>
          Review pantry basket · {formatCurrency(total)}
        </Link>
      )}
    </div>
  );
}
