import { DAYS, clock } from '../../../shared/hours';

const minutes = (text) => { const [h, m] = text.split(':').map(Number); return h * 60 + m; };
const usual = () => DAYS.map(() => [11 * 60, 23 * 60]);

/** Weekly opening hours. null means the kitchen takes orders at any time. */
export function HoursEditor({ value, onChange }) {
  return (
    <fieldset>
      <legend className="text-xs font-bold mb-2">Opening hours (Pakistan time)</legend>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!value} onChange={(e) => onChange(e.target.checked ? null : usual())} /> Take orders at any time</label>
      {value && (
        <ul className="mt-2 space-y-1.5">
          {DAYS.map((day, i) => (
            <li key={day} className="flex items-center gap-2 text-sm">
              <label className="w-24 flex items-center gap-1.5"><input type="checkbox" checked={!!value[i]} onChange={(e) => onChange(value.map((d, k) => (k === i ? (e.target.checked ? [660, 1380] : null) : d)))} />{day.slice(0, 3)}</label>
              {value[i] ? (
                <>
                  {[0, 1].map((end) => (
                    <input key={end} type="time" required aria-label={`${day} ${end ? 'closes' : 'opens'}`} className="admin-input min-w-0" value={clock(value[i][end])}
                      onChange={(e) => e.target.value && onChange(value.map((d, k) => (k === i ? d.map((m, n) => (n === end ? minutes(e.target.value) : m)) : d)))} />
                  ))}
                </>
              ) : <span style={{ color: 'var(--color-text-secondary)' }}>Closed</span>}
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
