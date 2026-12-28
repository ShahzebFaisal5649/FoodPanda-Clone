import { useEffect, useRef, useState } from 'react';

/**
 * Mounts a three.js scene once it scrolls near the screen. `load` returns the scene factory,
 * so three is downloaded only when needed. Without WebGL the fallback is shown.
 */
export function Scene3D({ load, options, update, fallback = null, label, className = '', style }) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const latest = useRef({ options, update });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    latest.current = { options, update };
    sceneRef.current?.update?.(update);
  }, [options, update]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let gone = false;
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      try {
        const create = await load();
        if (gone) return;
        sceneRef.current = create(host, latest.current.options);
        sceneRef.current.update?.(latest.current.update);
      } catch {
        if (!gone) setFailed(true);
      }
    }, { rootMargin: '200px' });
    near.observe(host);
    return () => {
      gone = true;
      near.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // The scene is built once; later changes arrive through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) return fallback;
  return <div ref={hostRef} className={`relative overflow-hidden ${className}`} style={style} role="img" aria-label={label} />;
}
