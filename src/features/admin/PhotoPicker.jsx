import { img } from '../../shared/utils/img';
import { Field } from './parts';

const PHOTOS = ['biryani', 'biryani-platter', 'curry-bowls', 'curry-naan', 'curry-rice', 'kofta', 'ribs', 'skillet', 'burger', 'chicken-burger', 'fries', 'katsu', 'dumplings', 'sushi-roll', 'maki', 'salmon', 'margherita', 'pizza-wood', 'pizza-cheese', 'penne', 'bread', 'croissant', 'cookies', 'cake', 'tiramisu', 'panna-cotta', 'coffee', 'coffee-pastry', 'tea', 'milk', 'orange-juice', 'mocktails', 'dining-hall', 'fine-dining', 'restaurant-dark'];

export function PhotoPicker({ value, onChange }) {
  return (
    <div>
      <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Photo</p>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {PHOTOS.map((name) => (
          <button key={name} type="button" onClick={() => onChange(img(name))} aria-label={name.replaceAll('-', ' ')} aria-pressed={value === img(name)} className="shrink-0 rounded-lg cursor-pointer" style={{ outline: value === img(name) ? '3px solid var(--color-brand)' : 'none', outlineOffset: -3 }}>
            <img src={img(name)} alt="" loading="lazy" className="w-16 h-12 object-cover rounded-lg" />
          </button>
        ))}
      </div>
      <Field label="Or an https address of your own photo" className="mt-1">
        <input className="admin-input" value={value.startsWith('/img/') ? '' : value} onChange={(e) => onChange(e.target.value)} placeholder="https://" />
      </Field>
    </div>
  );
}
