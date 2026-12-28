// Illustrated route (not a real map): the rider follows a fixed polyline.
const POINTS = [[40, 170], [40, 110], [170, 110], [170, 50], [330, 50], [330, 120], [460, 120], [460, 60]];
const LENGTHS = POINTS.slice(1).map((p, i) => Math.hypot(p[0] - POINTS[i][0], p[1] - POINTS[i][1]));
const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);

function pointAt(fraction) {
  let left = fraction * TOTAL;
  for (let i = 0; i < LENGTHS.length; i++) {
    if (left <= LENGTHS[i]) {
      const k = left / LENGTHS[i];
      return [0, 1].map((axis) => POINTS[i][axis] + (POINTS[i + 1][axis] - POINTS[i][axis]) * k);
    }
    left -= LENGTHS[i];
  }
  return POINTS[POINTS.length - 1];
}

export function RouteMap({ progress, from }) {
  const path = POINTS.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  const [x, y] = pointAt(progress);
  return (
    <svg viewBox="0 0 500 210" className="w-full rounded-2xl" role="img" aria-label={`Rider is ${Math.round(progress * 100)}% of the way`}
      style={{ backgroundColor: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)' }}>
      {[30, 80, 140, 190].map((h) => <rect key={h} x="0" y={h} width="500" height="6" fill="var(--color-surface)" opacity=".7" />)}
      {[100, 250, 400].map((w) => <rect key={w} x={w} y="0" width="6" height="210" fill="var(--color-surface)" opacity=".7" />)}
      <path d={path} fill="none" stroke="var(--color-border-strong)" strokeWidth="7" strokeLinejoin="round" />
      <path d={path} fill="none" stroke="var(--color-brand)" strokeWidth="7" strokeLinejoin="round"
        strokeDasharray={TOTAL} strokeDashoffset={TOTAL * (1 - progress)} />
      <text x="40" y="196" textAnchor="middle" fontSize="22">🍳</text>
      <text x="460" y="48" textAnchor="middle" fontSize="22">🏠</text>
      <text x="40" y="208" textAnchor="middle" fontSize="10" fill="var(--color-text-secondary)">{from}</text>
      <g style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform 1s linear' }}>
        <circle r="17" fill="#fff" stroke="var(--color-brand)" strokeWidth="3" />
        <text textAnchor="middle" y="7" fontSize="19">🛵</text>
      </g>
    </svg>
  );
}
