import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, ChefHat, Store, Gift } from 'lucide-react';
import { allRestaurants } from '../restaurants/restaurantService';
import { RestaurantCard } from '../restaurants/RestaurantCard';
import { Offers } from '../restaurants/HomeSections';
import { DeliveryMap } from '../order-tracking/DeliveryMap';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { useAuthStore } from '../auth/store/useAuthStore';
import { Scene3D } from '../../shared/three/Scene3D';
import { CountUp } from '../../shared/components/CountUp';
import { img } from '../../shared/utils/img';

const loadFood = () => import('../../shared/three/foodScene').then((m) => m.createFoodScene);
const CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'];
const STAGES = [
  ['Choose', 'Pick a kitchen, filter by cuisine or search for one dish.', 0],
  ['Cooked', 'The kitchen starts on your order. You can still cancel.', 0],
  ['Collected', 'A rider picks it up and you can follow the route.', 0.55],
  ['Delivered', 'Pay the rider in cash. Reorder it any time in one step.', 1],
];
const MORE = [
  ['together', 'Order together', 'Send one link. Everyone adds their own dishes and you see who owes what.', '/group', 'lg:col-span-7'],
  ['clock', 'Order ahead', 'Book a time up to three days out, inside the kitchen’s opening hours.', '/restaurants', 'lg:col-span-5'],
  ['phone', 'Kitchen rewards', 'Points for every order that arrives, spent at the same kitchen.', '/rewards', 'lg:col-span-5'],
  ['plating', 'Help that answers', 'Report a problem on an order and talk to the kitchen that cooked it.', '/help', 'lg:col-span-7'],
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
      <section className="px-2 sm:px-4 pt-2 sm:pt-4">
        <div className="hero max-w-7xl mx-auto lg:min-h-[40rem]">
          <Scene3D load={loadFood} className="h-[22rem] sm:h-[30rem] lg:h-auto lg:!absolute lg:inset-0"
            label="A wooden table with a cheeseburger and fries on a bamboo board, noodles and a tray of chips"
            fallback={<img src="/photos/together.webp" alt="" className="h-80 w-full object-cover lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[58%]" />} />
          <div className="hero-copy rise px-5 sm:px-10 py-8 lg:py-16">
            <p className="font-bold" style={{ color: '#FFD23F' }}>{user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Delivery and pickup, cash on arrival'}</p>
            <h1 className="mt-3 text-5xl sm:text-7xl font-extrabold leading-[0.98]">Hot from <span style={{ color: '#FFD23F' }}>{city}</span> kitchens.</h1>
            <p className="mt-4 max-w-md text-white/85">Smash burgers, dum biryani, wood-fired pizza and more, followed all the way to your door.</p>
            <form className="mt-7 flex gap-2 max-w-md rounded-full bg-white p-1.5" style={{ boxShadow: '0 18px 36px -18px rgb(0 0 0 / .8)' }} onSubmit={(e) => { e.preventDefault(); navigate(text.trim() ? `/restaurants?q=${encodeURIComponent(text.trim())}` : '/restaurants'); }}>
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
                <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Search restaurants and dishes" placeholder="Dish or kitchen" className="w-full h-full rounded-full pl-11 pr-2 text-sm font-semibold outline-none bg-white text-neutral-900 focus-visible:outline-2" />
              </div>
              <button className="btn3d btn-tomato px-5 py-3 text-sm cursor-pointer whitespace-nowrap">Find food</button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="City">
              {CITIES.map((c) => (
                <button key={c} onClick={() => setLocation(c, c)} aria-pressed={city === c} className="press rounded-full px-4 py-1.5 text-sm font-bold cursor-pointer border" style={city === c ? { background: '#FFD23F', borderColor: '#FFD23F', color: '#15100d' } : { background: 'rgb(255 255 255 / .06)', borderColor: 'rgb(255 255 255 / .28)', color: '#fff' }}>{c}</button>
              ))}
            </div>
            <p className="mt-6 text-[11px] text-white/60">
              3D food scans by Keith Ito, rocknrodent and Emm, <a className="underline" href="/3d/CREDITS.md">CC BY 4.0</a>. Drag to look round the table.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <dl className="stat-strip">
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--color-text-secondary)' }}>{label}</dt>
              <dd className="text-4xl sm:text-5xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={n} /></dd>
            </div>
          ))}
        </dl>

        <section className="py-6" data-reveal="">
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-3xl sm:text-4xl font-extrabold">On tonight in {city}</h2>
            <Link to="/restaurants" className="chip shrink-0">See all <ArrowRight className="w-4 h-4" /></Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
          </div>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-12 gap-4 py-10" aria-label="More ways to order">
          {MORE.map(([photo, title, note, to, span]) => (
            <Link key={title} to={to} data-reveal="" className={`photo-card ${span}`}>
              <img src={`/photos/${photo}.webp`} alt="" loading="lazy" />
              <span className="photo-card-body">
                <h3 className="text-2xl font-extrabold">{title}</h3>
                <span className="mt-1 flex items-end justify-between gap-3">
                  <span className="text-sm text-white/85 max-w-sm">{note}</span>
                  <ArrowRight className="w-5 h-5 shrink-0" style={{ color: '#FFD23F' }} aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </section>

        <Offers />

        <section className="pt-4 grid lg:grid-cols-[1fr_1.4fr] gap-8 items-start" data-reveal="">
          <div>
            <h2 className="text-3xl sm:text-4xl font-extrabold">Watch it travel from pan to door</h2>
            <p className="mt-2 text-sm" style={{ color: 'var(--color-text-secondary)' }}>Choose a stage to move the rider.</p>
            <ol className="mt-5 space-y-2">
              {STAGES.map(([title, note], i) => (
                <li key={title}>
                  <button onClick={() => setStage(i)} aria-pressed={stage === i} className={`press w-full flex gap-4 rounded-[16px] px-4 py-3 text-left cursor-pointer ${stage === i ? 'block-ink' : 'panel'}`}>
                    <span className="text-xl font-extrabold w-4" style={{ fontFamily: 'var(--font-display)' }}>{i + 1}</span>
                    <span>
                      <span className="block font-extrabold">{title}</span>
                      {stage === i && <span className="rise block text-sm mt-0.5 font-semibold">{note}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <DeliveryMap city={city} progress={STAGES[stage][2]} from="Kitchen" />
        </section>

        <section className="grid lg:grid-cols-[1.4fr_1fr] gap-4 mt-12" data-reveal="">
          <div className="photo-banner">
            <img src="/photos/kitchen.webp" alt="" loading="lazy" />
            <div className="photo-banner-body">
            <h2 className="text-3xl sm:text-4xl font-extrabold" style={{ color: '#FFD23F' }}>Run a kitchen? Put it on Zestrun.</h2>
            <p className="text-white/85 text-sm mt-3 max-w-md">Publish your menu, set opening hours, move orders along, answer customers and see what sells.</p>
            <ul className="text-sm space-y-2 mt-5">
              {[[Store, 'Your page, menu, hours and busy mode'], [ChefHat, 'Live order board with printable tickets'], [Gift, 'Rewards that bring people back to you']].map(([Icon, line]) => (
                <li key={line} className="flex items-center gap-3"><Icon className="w-5 h-5 shrink-0" style={{ color: '#FFD23F' }} /> {line}</li>
              ))}
            </ul>
            <Link to={user && user.role !== 'customer' ? '/admin' : '/signup?as=partner'} className="btn3d btn-butter mt-7 inline-flex items-center gap-2 px-6 py-3 text-sm">
              {user && user.role !== 'customer' ? 'Open your studio' : 'List your kitchen'} <ArrowRight className="w-4 h-4" />
            </Link>
            </div>
          </div>
          <Link to="/pantry" className="zoom relative overflow-hidden rounded-[32px] min-h-72 block">
            <img src={img('produce')} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
            <span className="photo-card-body pinned">
              <span className="block text-2xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>Out of milk too?</span>
              <span className="block text-sm text-white/85">Groceries, bakery and health basics from Zest Pantry.</span>
            </span>
          </Link>
        </section>
      </div>
    </>
  );
}
