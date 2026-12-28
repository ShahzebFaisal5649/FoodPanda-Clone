import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, Check } from 'lucide-react';
import { img } from '../../shared/utils/img';
import { fetchPromos } from '../shops/catalogueService';

const CATEGORIES = [
  ['BBQ', 'ribs'], ['Burgers', 'burger'], ['Pizza', 'margherita'], ['Japanese', 'maki'], ['Chinese', 'dumplings'],
  ['Desi', 'biryani'], ['Desserts', 'cake'], ['Café', 'coffee-pastry'], ['Healthy', 'produce'], ['Beverages', 'mocktails'],
];

export function Categories({ available, selected, onToggle }) {
  return (
    <section className="mb-10" aria-label="Cuisines">
      <h2 className="text-2xl font-bold mb-4">Browse by cuisine</h2>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 pt-1 px-1">
        {CATEGORIES.filter(([c]) => available.includes(c)).map(([cuisine, photo]) => {
          const on = selected.includes(cuisine);
          return (
            <button key={cuisine} onClick={() => onToggle(cuisine)} aria-pressed={on} className="zoom shrink-0 w-28 text-left cursor-pointer">
              <span className="block w-28 h-20 rounded-lg overflow-hidden" style={{ boxShadow: on ? '0 0 0 3px var(--color-brand)' : 'none' }}>
                <img src={img(photo)} alt="" className="w-full h-full object-cover" />
              </span>
              <span className="block mt-2 text-sm font-semibold" style={{ color: on ? 'var(--color-brand)' : 'var(--color-text-primary)' }}>{cuisine}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const PHOTOS = ['pizza-cheese', 'chicken-burger', 'biryani-platter'];

export function Offers() {
  const [copied, setCopied] = useState('');
  const { data: promos = [] } = useQuery({ queryKey: ['promos'], queryFn: fetchPromos });
  if (!promos.length) return null;
  function copy(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
  }
  return (
    <section className="grid gap-3 sm:grid-cols-3 mb-12" aria-label="Offers">
      {promos.slice(0, 3).map((p, i) => (
        <button key={p.code} data-reveal="" onClick={() => copy(p.code)} className="zoom relative h-36 overflow-hidden rounded-2xl text-left text-white cursor-pointer">
          <img src={img(PHOTOS[i])} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 bg-black/60" />
          <span className="relative block p-5">
            <span className="block text-2xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>{p.discountType === 'flat' ? `Rs ${p.value} off` : `${p.value}% off`}</span>
            <span className="block text-xs text-white/85 mb-3">{p.description}</span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-white/70 px-2.5 py-1 text-xs font-bold">
              {p.code} {copied === p.code ? <><Check className="w-3.5 h-3.5" /> Copied</> : <Copy className="w-3.5 h-3.5" />}
            </span>
          </span>
        </button>
      ))}
    </section>
  );
}
