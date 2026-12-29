// The landing scene: a few city blocks with kitchens and homes, riders doing their rounds.
// The camera drifts, leans with the pointer and lifts as the page scrolls.
import { BoxGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { createStage } from './stage';

const BRAND = 0xd7263d;
const ROADS_X = [-7.5, -2.5, 2.5, 7.5];
const ROADS_Z = [-5, 0, 5];

export function createCityScene(host) {
  const stage = createStage(host, { fov: 30, shadow: 16 });
  const { add, scene, camera } = stage;
  const box = (w, h, d, color, x, y, z, parent) => add(new BoxGeometry(w, h, d), color, x, y, z, parent);

  box(19, 0.5, 14, 0xf1ede4, 0, -0.27, 0);
  for (const x of ROADS_X) box(0.9, 0.04, 14, 0x3a3836, x, 0, 0);
  for (const z of ROADS_Z) box(19, 0.042, 0.9, 0x3a3836, 0, 0.001, z);
  for (const x of ROADS_X) for (let z = -6.5; z < 7; z += 0.9) box(0.06, 0.01, 0.4, 0xefe7d8, x, 0.028, z);

  // Deterministic block filler, so the city looks the same every visit.
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tones = [0xffffff, 0xf6f1e7, 0xffd23f, 0xe4ded2, 0xfbf7ee, 0xffffff];
  const pins = [];
  [-5, 0, 5].forEach((cx, i) => [-2.5, 2.5].forEach((cz, j) => {
    for (const ox of [-1, 1]) for (const oz of [-0.9, 0.9]) {
      const x = cx + ox, z = cz + oz;
      const kitchen = (i + j) % 2 === 0 && ox === 1 && oz === 0.9;
      if (kitchen) {
        box(1.5, 0.9, 1.3, BRAND, x, 0.45, z);
        box(1.65, 0.12, 1.45, 0x211b15, x, 0.96, z);
        for (let s = 0; s < 6; s++) box(0.24, 0.07, 0.34, s % 2 ? 0xffffff : 0xffd23f, x - 0.6 + s * 0.24, 0.62, z + 0.8);
        box(0.4, 0.42, 0.02, 0x211b15, x, 0.21, z + 0.66);
        const pin = new Group();
        pin.position.set(x, 1.9, z);
        scene.add(pin);
        add(new SphereGeometry(0.24, 16, 12), BRAND, 0, 0.18, 0, pin);
        add(new ConeGeometry(0.16, 0.34, 16), BRAND, 0, -0.14, 0, pin).rotation.x = Math.PI;
        add(new SphereGeometry(0.09, 12, 8), 0xffffff, 0, 0.2, 0.2, pin);
        pins.push(pin);
      } else if (random() < 0.16) {
        for (let t = 0; t < 3; t++) {
          const tx = x + (random() - 0.5) * 0.9, tz = z + (random() - 0.5) * 0.8;
          add(new CylinderGeometry(0.05, 0.07, 0.3), 0x6b4f35, tx, 0.15, tz);
          add(new SphereGeometry(0.28, 10, 8), 0x5f7a4a, tx, 0.52, tz);
        }
      } else {
        const h = 0.6 + random() * 1.9;
        const color = tones[Math.floor(random() * tones.length)];
        box(1.5, h, 1.3, color, x, h / 2, z);
        box(1, 0.1, 0.8, 0x8d7b66, x, h + 0.05, z);
        for (let f = 0.35; f < h - 0.2; f += 0.42) box(1.2, 0.14, 0.02, 0x4a3b2c, x, f, z + 0.66);
      }
    }
  }));

  const riders = [
    [[-7.5, -5], [2.5, -5], [2.5, 0], [-7.5, 0]],
    [[7.5, 5], [7.5, 0], [-2.5, 0], [-2.5, 5]],
    [[2.5, 5], [-7.5, 5], [-7.5, 0], [2.5, 0]],
    [[7.5, -5], [7.5, 5], [2.5, 5], [2.5, -5]],
  ].map((corners, i) => {
    const rider = new Group();
    scene.add(rider);
    for (const x of [-0.3, 0.32]) add(new TorusGeometry(0.14, 0.055, 8, 16), 0x211b15, x, 0.19, 0, rider);
    box(0.55, 0.13, 0.22, BRAND, -0.02, 0.28, 0, rider);
    box(0.08, 0.42, 0.24, BRAND, 0.27, 0.42, 0, rider);
    box(0.34, 0.34, 0.36, 0xffd23f, -0.34, 0.56, 0, rider);
    add(new CapsuleGeometry(0.11, 0.2, 4, 8), 0x2f4a5a, 0, 0.58, 0, rider).rotation.z = -0.25;
    add(new SphereGeometry(0.12, 12, 10), 0xffffff, 0.07, 0.87, 0, rider);
    rider.scale.setScalar(1.15);
    const points = corners.map(([x, z]) => new Vector3(x, 0.02, z));
    const lengths = points.map((p, k) => p.distanceTo(points[(k + 1) % points.length]));
    return { rider, points, lengths, total: lengths.reduce((a, b) => a + b, 0), offset: i * 7.3, speed: 1.5 + i * 0.22 };
  });

  let px = 0, py = 0, ax = 0, ay = 0;
  const move = (e) => {
    const r = host.getBoundingClientRect();
    px = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    py = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
    stage.request();
  };
  window.addEventListener('pointermove', move, { passive: true });

  stage.animate((time) => {
    for (const r of riders) {
      let left = (time * r.speed + r.offset) % r.total;
      let k = 0;
      while (left > r.lengths[k]) { left -= r.lengths[k]; k += 1; }
      const a = r.points[k], b = r.points[(k + 1) % r.points.length];
      r.rider.position.lerpVectors(a, b, left / r.lengths[k]);
      r.rider.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    }
    pins.forEach((p, i) => { p.position.y = 1.9 + Math.sin(time * 2 + i * 1.7) * 0.12; p.rotation.y = time * 0.6; });
    ax += (px - ax) * 0.04;
    ay += (py - ay) * 0.04;
    const scroll = Math.min(1, window.scrollY / 700);
    const angle = 0.55 + Math.sin(time * 0.08) * 0.25 + ax * 0.18;
    const distance = Math.max(25, 36 / camera.aspect);
    camera.position.set(Math.sin(angle) * distance * 0.68, distance * (0.56 + scroll * 0.3 + ay * 0.04), Math.cos(angle) * distance * 0.68);
    camera.lookAt(0, 0.2, 0);
    return true;
  });

  return { dispose() { window.removeEventListener('pointermove', move); stage.dispose(); } };
}
