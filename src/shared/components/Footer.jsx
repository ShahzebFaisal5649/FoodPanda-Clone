import { Link } from 'react-router-dom';
import { Logo } from './Logo';

const COLUMNS = [
  ['Order', [['/restaurants', 'Delivery'], ['/pickup', 'Pickup'], ['/group', 'Group order'], ['/pantry', 'Pantry'], ['/shops', 'Shops']]],
  ['Yours', [['/orders', 'Orders'], ['/rewards', 'Rewards'], ['/help', 'Order help'], ['/favorites', 'Favourites']]],
  ['Kitchens', [['/signup?as=partner', 'List your kitchen'], ['/admin', 'Kitchen studio']]],
];

export function Footer() {
  return (
    <footer className="block-ink mt-16 rounded-t-[36px]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 pt-12 pb-8">
        <div className="grid gap-8 grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2 text-3xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}><Logo size={36} /> zestrun</Link>
            <p className="mt-3 text-sm text-white/75 max-w-xs">Food from local kitchens, followed from the pan to your door. Pay in cash.</p>
          </div>
          {COLUMNS.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-lg font-bold mb-2" style={{ color: '#FFD23F' }}>{title}</h2>
              <ul className="space-y-1.5 text-sm">
                {links.map(([to, label]) => <li key={to}><Link to={to} className="text-white/80 hover:text-white hover:underline underline-offset-4">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 pt-5 border-t border-white/15 text-xs text-white/70">
          © {new Date().getFullYear()} Zestrun. Cash on delivery only. A portfolio service: the kitchens listed by Zestrun are illustrative and no food is dispatched from them. Photos from Unsplash and CC0 sources; 3D scans under CC BY 4.0; maps by OpenFreeMap and OpenStreetMap contributors.
        </p>
      </div>
    </footer>
  );
}
