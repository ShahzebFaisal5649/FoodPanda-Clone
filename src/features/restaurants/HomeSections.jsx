import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, ArrowRight, Copy, Check, Utensils, Bike, Smile } from 'lucide-react';
import { img } from '../../shared/utils/img';

const CATEGORIES = [
  ['BBQ', 'ribs'], ['Burgers', 'burger'], ['Pizza', 'margherita'], ['Japanese', 'maki'], ['Chinese', 'dumplings'],
  ['Desi', 'biryani'], ['Desserts', 'cake'], ['Café', 'coffee-pastry'], ['Healthy', 'produce'], ['Beverages', 'mocktails'],
];

export function Hero({ name, greeting, city, search, onSearch }) {
  return (
    <section className="relative overflow-hidden rounded-3xl mb-8 text-white" style={{ background: 'linear-gradient(120deg,#062e2b 0%,#0f766e 62%,#14857b 100%)' }}>
      <div className="grid lg:grid-cols-[1.15fr_1fr] gap-6 items-center p-6 sm:p-10 lg:p-12">
        <div className="rise relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5" /> Delivering across {city}
          </p>
          <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold leading-[1.08]">
            {greeting}{name ? `, ${name}` : ''}.<br />
            <span style={{ color: '#fbbf24' }}>What sounds good?</span>
          </h1>
          <p className="mt-3 text-white/80 max-w-md">Charcoal grills, wood-fired pizza, fresh sushi and more, from neighbourhood kitchens to your door.</p>
          <form className="mt-6 flex gap-2 rounded-2xl bg-white p-2 max-w-lg shadow-2xl" onSubmit={(e) => { e.preventDefault(); document.getElementById('restaurants')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <Search className="w-5 h-5 self-center ml-2 shrink-0 text-neutral-400" />
            <input value={search} onChange={(e) => onSearch(e.target.value)} aria-label="Search restaurants" placeholder="Restaurant or cuisine" className="flex-1 min-w-0 bg-transparent text-sm text-neutral-900 outline-none" />
            <button className="rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer" style={{ backgroundColor: 'var(--color-brand)' }}>Find food</button>
          </form>
        </div>
        <div className="relative hidden lg:block h-80" aria-hidden="true">
          <img src={img('curry-bowls')} alt="" className="float absolute right-24 top-6 w-64 h-64 rounded-full object-cover ring-8 ring-white/15 shadow-2xl" />
          <img src={img('margherita')} alt="" className="float absolute right-0 top-0 w-32 h-32 rounded-full object-cover ring-4 ring-white/20 shadow-xl" style={{ animationDelay: '1.5s' }} />
          <img src={img('sushi-roll')} alt="" className="float absolute right-2 bottom-2 w-40 h-40 rounded-full object-cover ring-4 ring-white/20 shadow-xl" style={{ animationDelay: '3s' }} />
          <img src={img('burger')} alt="" className="float absolute left-2 bottom-0 w-32 h-32 rounded-full object-cover ring-4 ring-white/20 shadow-xl" style={{ animationDelay: '2.2s' }} />
        </div>
      </div>
    </section>
  );
}

export function Categories({ available, selected, onToggle }) {
  return (
    <section className="mb-8" aria-label="Cuisines">
      <h2 className="text-xl font-extrabold mb-4">Browse by craving</h2>
      <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 pt-1">
        {CATEGORIES.filter(([c]) => available.includes(c)).map(([cuisine, photo]) => {
          const on = selected.includes(cuisine);
          return (
            <button key={cuisine} onClick={() => onToggle(cuisine)} aria-pressed={on} className="zoom shrink-0 w-24 flex flex-col items-center gap-2 cursor-pointer">
              <span className="w-20 h-20 rounded-full overflow-hidden" style={{ boxShadow: on ? '0 0 0 3px var(--color-brand)' : 'var(--shadow-card)' }}>
                <img src={img(photo)} alt="" className="w-full h-full object-cover" />
              </span>
              <span className="text-xs font-bold" style={{ color: on ? 'var(--color-brand)' : 'var(--color-text-primary)' }}>{cuisine}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const OFFERS = [
  ['ZEST20', '20% off', 'On any order, big or small', 'pizza-cheese'],
  ['SAVE100', 'Rs 100 off', 'When you spend Rs 500 or more', 'chicken-burger'],
  ['BIGORDER', '15% off', 'For feasts above Rs 2000', 'biryani-platter'],
];

export function Offers() {
  const [copied, setCopied] = useState('');
  function copy(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
  }
  return (
    <section className="grid gap-4 sm:grid-cols-3 mb-10" aria-label="Offers">
      {OFFERS.map(([code, title, text, photo]) => (
        <button key={code} onClick={() => copy(code)} className="lift zoom relative h-36 overflow-hidden rounded-2xl text-left text-white cursor-pointer">
          <img src={img(photo)} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0" style={{ background: 'linear-gradient(90deg,rgba(6,30,28,.92),rgba(6,30,28,.25))' }} />
          <span className="relative block p-5">
            <span className="block text-2xl font-extrabold">{title}</span>
            <span className="block text-xs text-white/80 mb-3">{text}</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/60 px-2.5 py-1 text-xs font-bold">
              {code} {copied === code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </span>
          </span>
        </button>
      ))}
    </section>
  );
}

const STEPS = [
  [Utensils, 'Pick a kitchen', 'Filter by cuisine, rating, price and offers.'],
  [Bike, 'Follow your rider', 'Watch each stage of the order on its way.'],
  [Smile, 'Enjoy and rate', 'Leave a review and reorder favourites.'],
];

export function Closing() {
  return (
    <section className="mt-16">
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        {STEPS.map(([Icon, title, text], i) => (
          <div key={title} className="rounded-2xl p-6 border" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}>
            <span className="inline-flex w-11 h-11 items-center justify-center rounded-xl" style={{ backgroundColor: 'var(--color-brand-light)', color: 'var(--color-brand)' }}><Icon className="w-5 h-5" /></span>
            <p className="mt-4 font-extrabold">{i + 1}. {title}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>{text}</p>
          </div>
        ))}
      </div>
      <div className="relative overflow-hidden rounded-3xl text-white">
        <img src={img('produce')} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg,rgba(6,30,28,.94),rgba(6,30,28,.45))' }} />
        <div className="relative p-8 sm:p-10">
          <h2 className="text-2xl font-extrabold">Out of milk too?</h2>
          <p className="text-white/80 text-sm mt-1 mb-4">Groceries, bakery and health basics from Zest Pantry.</p>
          <Link to="/pantry" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold" style={{ color: '#0b514c' }}>Shop the pantry <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
    </section>
  );
}
