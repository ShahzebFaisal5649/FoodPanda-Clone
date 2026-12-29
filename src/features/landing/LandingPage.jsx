import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, ChefHat, Store, Users, Gift, CalendarClock, LifeBuoy } from 'lucide-react';
import { allRestaurants } from '../restaurants/restaurantService';
import { RestaurantCard } from '../restaurants/RestaurantCard';
import { Offers } from '../restaurants/HomeSections';
import { DeliveryScene } from '../order-tracking/DeliveryScene';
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
  [Users, 'Order together', 'Send one link. Everyone adds their own dishes and you see who owes what.', '/group', 'block-ink', 'sm:col-span-2'],
  [CalendarClock, 'Order ahead', 'Book a time up to three days out, inside the kitchen’s opening hours.', '/restaurants', 'block-butter', ''],
  [Gift, 'Kitchen rewards', 'Points for every order that arrives, spent at the same kitchen.', '/rewards', 'block-butter', ''],
  [LifeBuoy, 'Help that answers', 'Report a problem on an order and talk to the kitchen that cooked it.', '/help', 'block-tomato', 'sm:col-span-2'],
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
        <div className="max-w-7xl mx-auto block-butter rounded-[36px] overflow-hidden grid lg:grid-cols-[1fr_1.1fr] items-center">
          <div className="rise px-5 sm:px-10 pt-8 lg:py-12">
            <p className="font-extrabold">{user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Delivery and pickup, cash on arrival'}</p>
            <h1 className="mt-3 text-5xl sm:text-7xl font-extrabold leading-[0.98]">Hot from <span style={{ color: '#9C1529' }}>{city}</span> kitchens.</h1>
            <p className="mt-4 max-w-md font-semibold">Smash burgers, dum biryani, wood-fired pizza and more, followed all the way to your door.</p>
            <form className="mt-6 flex gap-2 max-w-lg rounded-full bg-white p-1.5" style={{ boxShadow: '0 5px 0 #B98F00' }} onSubmit={(e) => { e.preventDefault(); navigate(text.trim() ? `/restaurants?q=${encodeURIComponent(text.trim())}` : '/restaurants'); }}>
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
                <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Search restaurants and dishes" placeholder="Dish or kitchen" className="w-full h-full rounded-full pl-11 pr-2 text-sm font-semibold outline-none bg-white text-neutral-900 focus-visible:outline-2" />
              </div>
              <button className="btn3d btn-tomato px-5 py-3 text-sm cursor-pointer whitespace-nowrap">Find food</button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="City">
              {CITIES.map((c) => (
                <button key={c} onClick={() => setLocation(c, c)} aria-pressed={city === c} className="press rounded-full px-4 py-1.5 text-sm font-bold cursor-pointer" style={{ background: city === c ? '#1A1A1A' : '#fff', color: city === c ? '#FFD23F' : '#1A1A1A' }}>{c}</button>
              ))}
            </div>
          </div>
          <figure className="m-0 min-w-0">
            <Scene3D load={loadFood} className="h-80 sm:h-[28rem] lg:h-[36rem]" label="A tray with a layered burger, fries and a drink"
              fallback={<img src={img('burger')} alt="" className="w-full h-80 sm:h-[28rem] object-cover" />} />
            <figcaption className="text-center text-xs font-bold pb-3 px-4">Drag to turn the tray. Point at it or scroll to open the burger.</figcaption>
          </figure>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <dl className="grid grid-cols-3 gap-3 py-8">
          {stats.map(([n, label], i) => (
            <div key={label} className={`flex flex-col-reverse rounded-[24px] p-4 sm:p-6 ${i === 0 ? 'block-tomato' : 'panel'}`}>
              <dt className="text-xs sm:text-sm font-bold">{label}</dt>
              <dd className="text-4xl sm:text-6xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={n} /></dd>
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

        <section className="grid sm:grid-cols-3 gap-4 py-10" aria-label="More ways to order">
          {MORE.map(([Icon, title, note, to, look, span]) => (
            <Link key={title} to={to} data-reveal="" className={`lift rounded-[28px] p-6 sm:p-8 border-2 border-transparent ${look} ${span}`}>
              <Icon className="w-9 h-9" aria-hidden="true" />
              <h3 className="mt-4 text-2xl sm:text-3xl font-extrabold">{title}</h3>
              <p className="mt-2 font-semibold max-w-sm">{note}</p>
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
                  <button onClick={() => setStage(i)} aria-pressed={stage === i} className={`press w-full flex gap-4 rounded-[20px] px-4 py-3 text-left cursor-pointer ${stage === i ? 'block-butter' : 'panel'}`}>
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
          <DeliveryScene progress={STAGES[stage][2]} from="Kitchen" />
        </section>

        <section className="grid lg:grid-cols-[1.4fr_1fr] gap-4 mt-12" data-reveal="">
          <div className="block-ink rounded-[32px] p-8 sm:p-10">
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
          <Link to="/pantry" className="zoom relative overflow-hidden rounded-[32px] min-h-72 block">
            <img src={img('produce')} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
            <span className="absolute left-4 right-4 bottom-4 block-butter rounded-[22px] p-5">
              <span className="block text-2xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>Out of milk too?</span>
              <span className="block text-sm font-semibold">Groceries, bakery and health basics from Zest Pantry.</span>
            </span>
          </Link>
        </section>
      </div>
    </>
  );
}
