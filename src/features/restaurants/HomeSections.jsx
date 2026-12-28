import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, Copy, Check } from 'lucide-react';
import { img } from '../../shared/utils/img';
import { DeliveryScene } from '../order-tracking/DeliveryScene';

const CATEGORIES = [
  ['BBQ', 'ribs'], ['Burgers', 'burger'], ['Pizza', 'margherita'], ['Japanese', 'maki'], ['Chinese', 'dumplings'],
  ['Desi', 'biryani'], ['Desserts', 'cake'], ['Café', 'coffee-pastry'], ['Healthy', 'produce'], ['Beverages', 'mocktails'],
];

export function Hero({ name, greeting, city, search, onSearch }) {
  return (
    <section className="grid lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-12 items-center mb-10 pb-10 border-b" style={{ borderColor: 'var(--color-border)' }}>
      <div className="rise">
        <p className="text-sm font-semibold" style={{ color: 'var(--color-brand)' }}>{greeting}{name ? `, ${name}` : ''}</p>
        <h1 className="mt-3 text-4xl sm:text-6xl font-extrabold leading-[1.02]">Dinner from the kitchens of {city}.</h1>
        <p className="mt-4 max-w-md" style={{ color: 'var(--color-text-secondary)' }}>Charcoal grills, wood-fired pizza, fresh sushi and more, brought to your door.</p>
        <form className="mt-7 flex gap-2 max-w-lg" onSubmit={(e) => { e.preventDefault(); document.getElementById('restaurants')?.scrollIntoView({ behavior: 'smooth' }); }}>
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--color-text-muted)' }} />
            <input value={search} onChange={(e) => onSearch(e.target.value)} aria-label="Search restaurants and dishes" placeholder="Dish, restaurant or cuisine" className="input-base w-full py-3 pl-11 pr-3 text-sm" />
          </div>
          <button className="rounded-lg px-5 text-sm font-bold text-white cursor-pointer" style={{ backgroundColor: 'var(--color-brand)' }}>Find food</button>
        </form>
      </div>
      <div className="hidden sm:grid grid-cols-3 grid-rows-2 gap-2 h-96" aria-hidden="true">
        <img src={img('curry-bowls')} alt="" className="col-span-2 row-span-2 w-full h-full object-cover rounded-2xl min-h-0" />
        <img src={img('margherita')} alt="" className="w-full h-full object-cover rounded-2xl min-h-0" />
        <img src={img('sushi-roll')} alt="" className="w-full h-full object-cover rounded-2xl min-h-0" />
      </div>
    </section>
  );
}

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
    <section className="grid gap-3 sm:grid-cols-3 mb-12" aria-label="Offers">
      {OFFERS.map(([code, title, text, photo]) => (
        <button key={code} onClick={() => copy(code)} className="zoom relative h-36 overflow-hidden rounded-2xl text-left text-white cursor-pointer">
          <img src={img(photo)} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 bg-black/60" />
          <span className="relative block p-5">
            <span className="block text-2xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>{title}</span>
            <span className="block text-xs text-white/85 mb-3">{text}</span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-white/70 px-2.5 py-1 text-xs font-bold">
              {code} {copied === code ? <><Check className="w-3.5 h-3.5" /> Copied</> : <Copy className="w-3.5 h-3.5" />}
            </span>
          </span>
        </button>
      ))}
    </section>
  );
}

const STAGES = [
  ['Order placed', 'Pick a kitchen and filter by cuisine, rating, price and offers.', 0],
  ['In the kitchen', 'Your order is cooked. You can still cancel at this stage.', 0],
  ['On the way', 'A rider collects it and you can follow the route.', 0.55],
  ['At your door', 'Rate the meal, or order it again in one step.', 1],
];

export function Closing() {
  const [stage, setStage] = useState(2);
  return (
    <>
      <section className="mt-16 pt-10 border-t grid lg:grid-cols-[1fr_1.4fr] gap-8 items-start" style={{ borderColor: 'var(--color-border)' }}>
        <div>
          <h2 className="text-3xl font-bold">Follow an order from kitchen to door</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>A preview of live tracking. Choose a stage to move the rider.</p>
          <ol className="mt-5">
            {STAGES.map(([title, text], i) => (
              <li key={title} className="border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={() => setStage(i)} aria-pressed={stage === i} className="w-full flex gap-4 py-3 text-left cursor-pointer">
                  <span className="font-bold w-4" style={{ color: stage === i ? 'var(--color-brand)' : 'var(--color-text-muted)', fontFamily: 'var(--font-display)' }}>{i + 1}</span>
                  <span>
                    <span className="block font-bold">{title}</span>
                    {stage === i && <span className="block text-sm mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{text}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <DeliveryScene progress={STAGES[stage][2]} from="Kitchen" />
      </section>
      <section className="mt-12 relative overflow-hidden rounded-3xl text-white">
        <img src={img('produce')} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/65" />
        <div className="relative p-8 sm:p-10">
          <h2 className="text-2xl font-bold">Out of milk too?</h2>
          <p className="text-white/85 text-sm mt-1 mb-4">Groceries, bakery and health basics from Zest Pantry.</p>
          <Link to="/pantry" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold" style={{ color: '#77260f' }}>Shop the pantry <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </section>
    </>
  );
}
