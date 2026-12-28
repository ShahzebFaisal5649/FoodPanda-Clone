import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, ChefHat, Bike, ClipboardCheck, Store, BellRing, RotateCcw } from 'lucide-react';
import { allRestaurants } from '../restaurants/restaurantService';
import { RestaurantCard } from '../restaurants/RestaurantCard';
import { Offers } from '../restaurants/HomeSections';
import { DeliveryScene } from '../order-tracking/DeliveryScene';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { Scene3D } from '../../shared/three/Scene3D';
import { CountUp } from '../../shared/components/CountUp';
import { img } from '../../shared/utils/img';
import { useState } from 'react';

const loadCity = () => import('../../shared/three/cityScene').then((m) => m.createCityScene);
const CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'];
const STAGES = [
  ['Choose', 'Pick a kitchen, filter by cuisine or search for one dish.', 0],
  ['Cooked', 'The kitchen starts on your order. You can still cancel.', 0],
  ['Collected', 'A rider picks it up and you can follow the route.', 0.55],
  ['Delivered', 'Pay the rider in cash. Reorder it any time in one step.', 1],
];
const WHY = [
  [BellRing, 'Told at every step', 'Status changes from the kitchen reach your notifications as they happen.'],
  [ClipboardCheck, 'The total you see is the total', 'Prices, fees and discounts are worked out on our side and shown before you order.'],
  [RotateCcw, 'Your usual, again', 'Saved addresses, favourites and one-step reorder follow your account to any device.'],
];

export function LandingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { city, setLocation } = useLocationStore();
  const [stage, setStage] = useState(2);
  const [text, setText] = useState('');
  const { data: restaurants = [] } = useQuery({ queryKey: ['restaurants', 'all'], queryFn: () => allRestaurants() });
  useEffect(() => { document.title = 'Zestrun | Food delivery from local kitchens'; }, []);

  const here = restaurants.filter((r) => r.city === city);
  const featured = [...here].sort((a, b) => b.isOpen - a.isOpen || b.rating - a.rating || Number(b.hasOffers) - Number(a.hasOffers)).slice(0, 4);
  const stats = [
    [here.length, `kitchens in ${city}`],
    [here.reduce((n, r) => n + r.dishes.length, 0), 'dishes on their menus'],
    [new Set(here.flatMap((r) => r.cuisines)).size, 'cuisines'],
  ];

  return (
    <>
      <section className="border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[1fr_1.15fr] gap-6 items-center py-8 lg:py-4">
          <div className="rise">
            <p className="text-sm font-semibold" style={{ color: 'var(--color-brand)' }}>{user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Delivery and pickup, cash on arrival'}</p>
            <h1 className="mt-3 text-4xl sm:text-6xl font-extrabold leading-[1.02]">Dinner from the kitchens of {city}.</h1>
            <p className="mt-4 max-w-md" style={{ color: 'var(--color-text-secondary)' }}>Charcoal grills, wood-fired pizza, fresh sushi and more, brought to your door and followed all the way.</p>
            <form className="mt-7 flex gap-2 max-w-lg" onSubmit={(e) => { e.preventDefault(); navigate(text.trim() ? `/restaurants?q=${encodeURIComponent(text.trim())}` : '/restaurants'); }}>
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--color-text-muted)' }} />
                <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Search restaurants and dishes" placeholder="Dish, restaurant or cuisine" className="input-base w-full py-3 pl-11 pr-3 text-sm" />
              </div>
              <button className="press rounded-lg px-5 text-sm font-bold text-white cursor-pointer" style={{ backgroundColor: 'var(--color-brand)' }}>Find food</button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="City">
              {CITIES.map((c) => (
                <button key={c} onClick={() => setLocation(c, c)} aria-pressed={city === c} className="press rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer" style={{ borderColor: city === c ? 'var(--color-brand)' : 'var(--color-border)', color: city === c ? 'var(--color-brand)' : 'var(--color-text-secondary)' }}>{c}</button>
              ))}
            </div>
          </div>
          <Scene3D load={loadCity} className="h-72 sm:h-96 lg:h-[34rem]" label="A model of the city with riders travelling between kitchens and homes"
            fallback={<img src={img('curry-bowls')} alt="" className="w-full h-72 sm:h-96 object-cover rounded-2xl" />} />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <dl className="grid grid-cols-3 gap-4 py-8 border-b" style={{ borderColor: 'var(--color-border)' }}>
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs sm:text-sm" style={{ color: 'var(--color-text-secondary)' }}>{label}</dt>
              <dd className="text-3xl sm:text-5xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={n} /></dd>
            </div>
          ))}
        </dl>

        <section className="py-12" data-reveal="">
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-2xl sm:text-3xl font-bold">On tonight in {city}</h2>
            <Link to="/restaurants" className="inline-flex items-center gap-1.5 text-sm font-bold shrink-0" style={{ color: 'var(--color-brand)' }}>See all <ArrowRight className="w-4 h-4" /></Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
          </div>
        </section>

        <section className="grid grid-cols-3 grid-rows-2 gap-2 h-72 sm:h-96 mb-12" data-reveal="" aria-hidden="true">
          <img src={img('curry-bowls')} alt="" className="col-span-2 row-span-2 w-full h-full object-cover rounded-2xl min-h-0" />
          <img src={img('margherita')} alt="" className="w-full h-full object-cover rounded-2xl min-h-0" />
          <img src={img('sushi-roll')} alt="" className="w-full h-full object-cover rounded-2xl min-h-0" />
        </section>

        <Offers />

        <section className="pt-10 border-t grid lg:grid-cols-[1fr_1.4fr] gap-8 items-start" style={{ borderColor: 'var(--color-border)' }} data-reveal="">
          <div>
            <h2 className="text-3xl font-bold">Follow an order from kitchen to door</h2>
            <p className="mt-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>Choose a stage to move the rider.</p>
            <ol className="mt-5">
              {STAGES.map(([title, note], i) => (
                <li key={title} className="border-t" style={{ borderColor: 'var(--color-border)' }}>
                  <button onClick={() => setStage(i)} aria-pressed={stage === i} className="w-full flex gap-4 py-3 text-left cursor-pointer">
                    <span className="font-bold w-4" style={{ color: stage === i ? 'var(--color-brand)' : 'var(--color-text-muted)', fontFamily: 'var(--font-display)' }}>{i + 1}</span>
                    <span>
                      <span className="block font-bold">{title}</span>
                      {stage === i && <span className="rise block text-sm mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{note}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <DeliveryScene progress={STAGES[stage][2]} from="Kitchen" />
        </section>

        <section className="grid md:grid-cols-3 gap-x-10 gap-y-8 py-14" data-reveal="">
          {WHY.map(([Icon, title, note]) => (
            <div key={title} className="border-t-2 pt-4" style={{ borderColor: 'var(--color-text-primary)' }}>
              <Icon className="w-6 h-6 mb-3" style={{ color: 'var(--color-brand)' }} />
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{note}</p>
            </div>
          ))}
        </section>

        <section className="relative overflow-hidden rounded-3xl text-white mb-12" data-reveal="">
          <img src={img('dining-hall')} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/70" />
          <div className="relative p-8 sm:p-12 grid md:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <h2 className="text-3xl font-bold">Run a kitchen? Put it on Zestrun.</h2>
              <p className="text-white/85 text-sm mt-2 max-w-md">Publish your menu, take orders, move them along and reply to reviews from one studio.</p>
              <Link to={user && user.role !== 'customer' ? '/admin' : '/signup?as=partner'} className="press mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold" style={{ color: '#77260f' }}>
                {user && user.role !== 'customer' ? 'Open your studio' : 'List your kitchen'} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <ul className="text-sm space-y-3">
              {[[Store, 'Your own page, menu and opening switch'], [ChefHat, 'Live order board with status controls'], [Bike, 'Delivery fee and minimum order you set']].map(([Icon, line]) => (
                <li key={line} className="flex items-center gap-3"><Icon className="w-5 h-5 shrink-0" /> {line}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-3xl text-white mb-4" data-reveal="">
          <img src={img('produce')} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/65" />
          <div className="relative p-8 sm:p-10">
            <h2 className="text-2xl font-bold">Out of milk too?</h2>
            <p className="text-white/85 text-sm mt-1 mb-4">Groceries, bakery and health basics from Zest Pantry.</p>
            <Link to="/pantry" className="press inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold" style={{ color: '#77260f' }}>Shop the pantry <ArrowRight className="w-4 h-4" /></Link>
          </div>
        </section>
      </div>
    </>
  );
}
