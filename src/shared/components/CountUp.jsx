import { useEffect, useRef, useState } from 'react';

/** A number that rolls up to its value. */
export function CountUp({ value, format = (n) => n.toLocaleString('en-US') }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return undefined; }
    const start = performance.now();
    const base = from.current;
    let frame;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / 800);
      const next = Math.round(base + (value - base) * (1 - (1 - k) ** 3));
      from.current = next;
      setShown(next);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return format(shown);
}
