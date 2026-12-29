// A real street map (OpenStreetMap data, OpenFreeMap tiles) with 3D buildings, a road route
// and a rider drawn part of the way along it. Loaded only when a map is on screen.
import { LngLatBounds, Map, Marker, NavigationControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

const metres = (a, b) => Math.hypot((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 111320;

/** The point a fraction of the way along a line, and the part of the line already covered. */
function along(line, fraction) {
  const parts = line.slice(1).map((p, i) => metres(line[i], p));
  let left = Math.min(1, Math.max(0, fraction)) * parts.reduce((a, b) => a + b, 0);
  for (let i = 0; i < parts.length; i++) {
    if (left <= parts[i] || i === parts.length - 1) {
      const k = parts[i] ? Math.min(1, left / parts[i]) : 0;
      const [a, b] = [line[i], line[i + 1]];
      const at = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      return { at, done: [...line.slice(0, i + 1), at] };
    }
    left -= parts[i];
  }
  return { at: line[0], done: [line[0]] };
}

const pin = (className, label) => {
  const el = document.createElement('div');
  el.className = `map-pin ${className}`;
  const text = document.createElement('span');
  text.textContent = label;
  el.append(text);
  return el;
};

const feature = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } });

export function createStreetMap(host, { route, from, to, progress = 0, pins, onPick, onReady, onFail }) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const points = route || pins.map((p) => p.at);
  const bounds = points.reduce((b, p) => b.extend(p), new LngLatBounds(points[0], points[0]));
  const map = new Map({ container: host, style: STYLE, bounds, fitBoundsOptions: { padding: host.clientWidth < 500 ? 34 : 56, maxZoom: 16 }, pitch: 52, bearing: -18, cooperativeGestures: true, attributionControl: { compact: false } }); // throws without WebGL
  map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');

  let shown = progress;
  let target = progress;
  let frame = 0;
  let rider = null;
  let failed = false;
  const fail = () => { if (!failed && !map.isStyleLoaded()) { failed = true; onFail?.(); } };
  map.on('error', fail);

  // After the overview the camera closes in on the rider and stays with them, unless the
  // reader takes hold of the map.
  let follow = false;
  let chase = 0;
  const letGo = () => { follow = false; clearTimeout(chase); };
  map.on('dragstart', letGo);
  map.on('wheel', letGo);
  map.on('touchstart', letGo);
  const close = () => {
    const { at, done } = along(route, shown);
    const behind = done.length > 1 ? done[done.length - 2] : at;
    const ahead = along(route, Math.min(1, shown + 0.03)).at;
    const bearing = (Math.atan2((ahead[0] - behind[0]) * Math.cos((at[1] * Math.PI) / 180), ahead[1] - behind[1]) * 180) / Math.PI;
    map.easeTo({ center: at, zoom: 16.4, pitch: 60, bearing: Number.isFinite(bearing) ? bearing - 25 : -18, duration: still ? 0 : 2600, essential: false });
  };

  const draw = () => {
    const { at, done } = along(route, shown);
    if (follow) map.setCenter(at);
    rider.setLngLat(at);
    map.getSource('done')?.setData(feature(done.length > 1 ? done : [done[0], done[0]]));
  };
  const step = () => {
    frame = 0;
    shown += still ? target - shown : (target - shown) * 0.04;
    if (Math.abs(target - shown) < 0.001) shown = target;
    draw();
    if (shown !== target) frame = requestAnimationFrame(step);
  };
  const closeIn = (wait) => {
    follow = false;
    clearTimeout(chase);
    chase = setTimeout(() => { close(); chase = setTimeout(() => { follow = true; }, 2700); }, still ? 0 : wait);
  };

  map.on('load', () => {
    if (route) {
      const line = (id, data, color, width) => {
        map.addSource(id, { type: 'geojson', data: feature(data) });
        map.addLayer({ id: `${id}-case`, type: 'line', source: id, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': width + 4 } });
        map.addLayer({ id, type: 'line', source: id, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width } });
      };
      line('route', route, '#5a524c', 5);
      line('done', [route[0], route[0]], '#D7263D', 6);
      new Marker({ element: pin('map-from', from), anchor: 'bottom' }).setLngLat(route[0]).addTo(map);
      new Marker({ element: pin('map-to', to), anchor: 'bottom' }).setLngLat(route[route.length - 1]).addTo(map);
      const el = document.createElement('div');
      el.className = 'map-rider';
      // A scooter, drawn flat so it reads at map scale.
      el.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M8 18h8l1-6-2-6h-3M2 13c2-4 8-4 8 0v2H5"/></svg>';
      rider = new Marker({ element: el }).setLngLat(route[0]).addTo(map);
      shown = still ? target : Math.max(0, target - 0.08);
      step();
      closeIn(2200);
    } else {
      pins.forEach((p) => {
        const el = pin('map-from map-kitchen', p.label);
        el.addEventListener('click', () => onPick?.(p));
        new Marker({ element: el, anchor: 'bottom' }).setLngLat(p.at).addTo(map);
      });
    }
    onReady?.();
  });

  const sizes = new ResizeObserver(() => map.resize());
  sizes.observe(host);

  return {
    setProgress(value) {
      const jumped = Math.abs(value - target) > 0.05;
      target = value;
      if (rider && jumped) closeIn(1500);
      if (rider && !frame) frame = requestAnimationFrame(step);
    },
    dispose() {
      cancelAnimationFrame(frame);
      clearTimeout(chase);
      sizes.disconnect();
      map.remove();
    },
  };
}
