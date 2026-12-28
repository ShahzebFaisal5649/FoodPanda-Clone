// Flat drawing of the route, used where WebGL is not available.
import { BLOCKS, POINTS, TOTAL, pointAt } from './route';

const PATH = POINTS.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');

export function RouteMap({ progress, from }) {
  const { x, y } = pointAt(progress);
  return (
    <svg viewBox="0 0 600 290" className="w-full rounded-2xl" role="img" aria-label={`Rider is ${Math.round(progress * 100)}% of the way`}
      style={{ backgroundColor: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)' }}>
      {BLOCKS.map(([bx, by, w, h]) => <rect key={`${bx}-${by}`} x={bx} y={by} width={w} height={h} rx="4" fill="var(--color-surface)" />)}
      <path d={PATH} fill="none" stroke="var(--color-border-strong)" strokeWidth="9" strokeLinejoin="round" />
      <path d={PATH} fill="none" stroke="var(--color-brand)" strokeWidth="6" strokeLinejoin="round" strokeDasharray={TOTAL} strokeDashoffset={TOTAL * (1 - progress)} />
      {[[60, 250, from], [540, 70, 'You']].map(([px, py, label]) => (
        <g key={label}>
          <rect x={px - 8} y={py - 8} width="16" height="16" fill="var(--color-text-primary)" />
          <text x={px} y={py + 26} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text-primary)">{label}</text>
        </g>
      ))}
      <circle cx={x} cy={y} r="11" fill="var(--color-brand)" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}
