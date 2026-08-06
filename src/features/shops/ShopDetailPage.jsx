import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../../shared/services/db';
import { useEffect } from 'react';
import { Button } from '../../shared/components/Button';

export default function ShopDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: shop } = useQuery({
    queryKey: ['shop', id],
    queryFn: async () => {
      if (!id) return null;
      return db.shops.get(Number(id));
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products-for-shop', id],
    queryFn: async () => {
      // For now show all products as a simple storefront; later this will be scoped per-shop
      return db.products.toArray();
    },
  });

  useEffect(() => {
    if (import.meta.env && import.meta.env.DEV) {
      console.debug('[ShopDetailPage] Opened shop', { id, shop, productsCount: products.length });
    }
  }, [id, shop, products.length]);

  if (!shop) {
    return (
      <div className="p-8">
        <p className="text-sm text-neutral-500">Shop not found.</p>
        <Button variant="ghost" onClick={() => navigate('/shops')}>Back to Shops</Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex gap-8">
      <div className="w-full lg:w-3/4">
        <div className="rounded-2xl p-6 mb-6 border" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}>
          <h1 className="text-2xl font-extrabold mb-1">{shop.name}</h1>
          <p className="text-sm text-neutral-500 mb-2">{shop.shopType} • {shop.city}</p>
          <p className="text-sm text-neutral-600">Delivery {shop.deliveryTimeMins} mins • Fee ₨{shop.deliveryFee}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.slice(0, 24).map(p => (
            <div key={p.name} className="border rounded-xl p-3 bg-white">
              <img src={p.image} alt={p.name} className="w-full h-40 object-cover rounded-md mb-3" />
              <h3 className="font-bold text-sm mb-1">{p.name}</h3>
              <p className="text-xs text-neutral-500 mb-2">{p.category}</p>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">₨{p.price}</div>
                  {p.originalPrice && p.originalPrice > p.price && (
                    <div className="text-xs text-neutral-400 line-through">₨{p.originalPrice}</div>
                  )}
                </div>
                <Button size="sm">Add</Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <aside className="w-80 sticky top-24 self-start">
        <div className="border rounded-xl p-4" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}>
          <h4 className="font-extrabold mb-2">Your Cart</h4>
          <p className="text-sm text-neutral-500">Cart functionality is available in the global cart.</p>
          <Button className="mt-4" onClick={() => navigate('/checkout')}>Go to Checkout</Button>
        </div>
      </aside>
    </div>
  );
}
