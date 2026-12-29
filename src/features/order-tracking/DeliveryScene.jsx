import { useEffect, useRef, useState } from 'react';
import { RouteMap } from './RouteMap';

/** 3D view of the delivery. three.js is fetched only once this scrolls near the screen. */
export function DeliveryScene({ progress, from }) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const latest = useRef(progress);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    latest.current = progress;
    sceneRef.current?.setProgress(progress);
  }, [progress]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined; // the flat fallback is showing
    let cancelled = false;
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      try {
        const { createDeliveryScene } = await import('./deliveryScene3d');
        if (!cancelled) sceneRef.current = createDeliveryScene(host, { from, progress: latest.current });
      } catch {
        if (!cancelled) setFailed(true);
      }
    }, { rootMargin: '200px' });
    near.observe(host);
    return () => {
      cancelled = true;
      near.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [from, failed]);

  if (failed) return <RouteMap progress={progress} from={from} />;

  return (
    <figure className="m-0">
      <div
        ref={hostRef}
        className="relative w-full overflow-hidden rounded-2xl border aspect-[4/3] sm:aspect-[16/10]"
        style={{ borderColor: 'var(--color-border)', backgroundColor: '#FFF2BF' }}
        role="img"
        aria-label={`Model of the route from ${from}. Rider is ${Math.round(progress * 100)}% of the way.`}
      />
      <figcaption className="text-xs mt-1.5" style={{ color: 'var(--color-text-secondary)' }}>
        Illustrated neighbourhood, not a real map. Drag sideways to turn it.
      </figcaption>
    </figure>
  );
}
