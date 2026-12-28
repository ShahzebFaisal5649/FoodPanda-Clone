import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, UtensilsCrossed, ArrowRight, Soup } from 'lucide-react';
import { allRestaurants } from '../../features/restaurants/restaurantService';
import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { useLocationStore } from '../store/useLocationStore';

/** Ctrl+K: jump to a kitchen, a dish or a page. */
export function CommandPalette({ onClose }) {
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const city = useLocationStore((s) => s.city);
  const { data: restaurants = [] } = useQuery({ queryKey: ['restaurants', 'all'], queryFn: () => allRestaurants() });

  const q = text.trim().toLowerCase();
  const local = restaurants.filter((r) => r.city === city);
  const pages = [
    ['All restaurants', '/restaurants'], ['Pickup', '/pickup'], ['Zest Pantry', '/pantry'], ['Shops', '/shops'],
    ...(user ? [['My orders', '/orders'], ['Favourites', '/favorites'], ['Account settings', '/account']] : [['Log in', '/login'], ['Create account', '/signup']]),
    ...(user && user.role !== 'customer' ? [['Kitchen studio', '/admin']] : []),
  ].filter(([label]) => label.toLowerCase().includes(q)).map(([label, to]) => ({ label, to, hint: 'Page', icon: ArrowRight }));
  const places = local.filter((r) => r.name.toLowerCase().includes(q) || r.cuisines.some((c) => c.toLowerCase().includes(q)))
    .slice(0, 5).map((r) => ({ label: r.name, to: `/restaurant/${r.id}`, hint: r.cuisines.join(', '), icon: UtensilsCrossed }));
  const dishes = q.length < 2 ? [] : local.flatMap((r) => r.dishes.filter((d) => d.toLowerCase().includes(q))
    .map((d) => ({ label: d, to: `/restaurant/${r.id}`, hint: r.name, icon: Soup }))).slice(0, 6);
  const results = q ? [...places, ...dishes, ...pages] : [...pages, ...places.slice(0, 3)];
  const current = Math.min(at, Math.max(0, results.length - 1));

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const go = (r) => { if (r) { navigate(r.to); onClose(); } };

  function onKey(e) {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((current + 1) % Math.max(1, results.length)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((current - 1 + results.length) % Math.max(1, results.length)); }
    if (e.key === 'Enter') go(results[current]);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[10vh]" style={{ backgroundColor: 'var(--color-surface-overlay)' }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rise w-full max-w-lg rounded-2xl overflow-hidden" role="dialog" aria-modal="true" aria-label="Search" style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-modal)' }}>
        <label className="flex items-center gap-3 px-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <Search className="w-5 h-5" style={{ color: 'var(--color-text-muted)' }} />
          <input autoFocus value={text} onChange={(e) => { setText(e.target.value); setAt(0); }} onKeyDown={onKey} placeholder={`Search kitchens and dishes in ${city}`} aria-label="Search" className="flex-1 bg-transparent py-4 text-sm outline-none min-w-0" />
        </label>
        <ul className="max-h-[55vh] overflow-y-auto p-2">
          {results.map((r, i) => (
            <li key={`${r.to}-${r.label}-${r.hint}`}>
              <button onClick={() => go(r)} onMouseEnter={() => setAt(i)} className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm cursor-pointer" style={{ backgroundColor: i === current ? 'var(--color-brand-light)' : 'transparent' }}>
                <r.icon className="w-4 h-4 shrink-0" style={{ color: 'var(--color-brand)' }} />
                <span className="font-semibold truncate">{r.label}</span>
                <span className="ml-auto text-xs truncate" style={{ color: 'var(--color-text-secondary)' }}>{r.hint}</span>
              </button>
            </li>
          ))}
          {!results.length && <li className="px-3 py-6 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>Nothing found for that.</li>}
        </ul>
      </div>
    </div>
  );
}
