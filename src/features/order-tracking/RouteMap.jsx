// Illustrated neighbourhood (not a real map): the rider follows a fixed route.
const POINTS = [[60, 250], [60, 170], [220, 170], [220, 80], [400, 80], [400, 190], [540, 190], [540, 70]];
const LENGTHS = POINTS.slice(1).map((p, i) => Math.hypot(p[0] - POINTS[i][0], p[1] - POINTS[i][1]));
const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
const PATH = POINTS.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
const BLOCKS = [[10, 10, 80, 60], [104, 10, 90, 55], [84, 92, 112, 56], [84, 192, 112, 80], [244, 102, 132, 50], [244, 192, 130, 80], [424, 12, 92, 46], [424, 100, 92, 68], [562, 96, 30, 70], [424, 212, 100, 60], [10, 90, 30, 140]];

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
  const [x, y] = pointAt(progress);
  return (
    <svg viewBox="0 0 600 290" className="w-full rounded-3xl" role="img" aria-label={`Rider is ${Math.round(progress * 100)}% of the way`}
      style={{ backgroundColor: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-card)' }}>
      {BLOCKS.map(([bx, by, w, h]) => <rect key={`${bx}-${by}`} x={bx} y={by} width={w} height={h} rx="8" fill="var(--color-surface)" />)}
      <rect x="244" y="10" width="140" height="48" rx="14" fill="#34d399" opacity=".28" />
      {[266, 296, 330, 362].map((cx, i) => <circle key={cx} cx={cx} cy={i % 2 ? 40 : 28} r="9" fill="#059669" opacity=".55" />)}
      <path d="M0 282C140 262 210 300 340 280S520 250 600 268" fill="none" stroke="#38bdf8" strokeWidth="14" opacity=".35" />
      <text x="314" y="180" fontSize="10" textAnchor="middle" fill="var(--color-text-muted)">JACARANDA AVENUE</text>
      <path d={PATH} fill="none" stroke="var(--color-border-strong)" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
      <path d={PATH} fill="none" stroke="var(--color-brand)" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round"
        strokeDasharray={TOTAL} strokeDashoffset={TOTAL * (1 - progress)} />
      {[[60, 250, '🍽️', from], [540, 70, '🏠', 'You']].map(([px, py, icon, label]) => (
        <g key={icon}>
          <circle cx={px} cy={py} r="18" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="3" />
          <text x={px} y={py + 6} textAnchor="middle" fontSize="17">{icon}</text>
          <text x={px} y={py + 33} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text-primary)">{label}</text>
        </g>
      ))}
      <g style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform 1s linear' }}>
        <circle r="26" fill="var(--color-brand)" opacity=".2"><animate attributeName="r" values="18;30;18" dur="2s" repeatCount="indefinite" /></circle>
        <circle r="18" fill="#fff" stroke="var(--color-brand)" strokeWidth="3" />
        <text textAnchor="middle" y="7" fontSize="19">🛵</text>
      </g>
    </svg>
  );
}
