import { useEffect, useRef, useState } from 'react';

/** Loads the map once it scrolls near the screen; `children` is shown if it cannot be drawn. */
export function StreetMap({ options, progress, label, className = '', children = null }) {
  const hostRef = useRef(null);
  const mapRef = useRef(null);
  const latest = useRef(progress);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify([options.route?.[options.route.length - 1], options.from, options.pins]);

  useEffect(() => {
    latest.current = progress;
    mapRef.current?.setProgress(progress);
  }, [progress]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let gone = false;
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      try {
        const { createStreetMap } = await import('./mapEngine');
        if (!gone) mapRef.current = createStreetMap(host, { ...options, progress: latest.current, onFail: () => !gone && setFailed(true) });
      } catch {
        if (!gone) setFailed(true);
      }
    }, { rootMargin: '200px' });
    near.observe(host);
    return () => {
      gone = true;
      near.disconnect();
      mapRef.current?.dispose();
      mapRef.current = null;
    };
    // Rebuilt only when the places change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, failed]);

  if (failed) return children || <p className={`panel flex items-center justify-center p-6 text-sm font-semibold ${className}`}>The map could not be loaded.</p>;
  return <div ref={hostRef} className={`street-map ${className}`} role="region" aria-label={label} />;
}
