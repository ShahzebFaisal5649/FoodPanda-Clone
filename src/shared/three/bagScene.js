// Order confirmation: each line of the order drops into a paper bag, which then turns gently.
import { BoxGeometry, CylinderGeometry, Group, TorusGeometry, SphereGeometry, PlaneGeometry } from 'three';
import { createStage } from './stage';

const COLORS = [0xf2b233, 0x5f7a4a, 0xfbf7ee, 0x2f4a5a, 0xd25430, 0xe9d9c0];

export function createBagScene(host, { count = 3 } = {}) {
  const stage = createStage(host, { fov: 30, shadow: 5 });
  const { add, scene, camera } = stage;
  const bag = new Group();
  scene.add(bag);
  const box = (w, h, d, color, x, y, z, parent = bag) => add(new BoxGeometry(w, h, d), color, x, y, z, parent);
  const kraft = 0xc39a6b;
  box(1.8, 0.08, 1.1, kraft, 0, 0.04, 0);
  box(1.8, 1.5, 0.06, kraft, 0, 0.75, -0.55);
  box(0.06, 1.5, 1.1, 0xb88d5e, -0.9, 0.75, 0);
  box(0.06, 1.5, 1.1, 0xb88d5e, 0.9, 0.75, 0);
  box(1.8, 1.05, 0.06, kraft, 0, 0.52, 0.55);
  box(0.7, 0.45, 0.02, 0xb03a18, 0, 0.55, 0.59);
  box(0.36, 0.06, 0.02, 0xffffff, 0, 0.55, 0.61);
  for (const z of [-0.55, 0.55]) add(new TorusGeometry(0.34, 0.035, 8, 24, Math.PI), 0x6b4f35, 0, z < 0 ? 1.5 : 1.05, z, bag);
  add(new PlaneGeometry(9, 9), 0xe9e2d6, 0, 0, 0).rotation.x = -Math.PI / 2;

  const items = Array.from({ length: Math.max(1, Math.min(6, count)) }, (_, i) => {
    const color = COLORS[i % COLORS.length];
    const g = new Group();
    bag.add(g);
    if (i % 3 === 0) { box(0.62, 0.3, 0.5, color, 0, 0, 0, g); box(0.66, 0.06, 0.54, 0xffffff, 0, 0.18, 0, g); }
    else if (i % 3 === 1) { add(new CylinderGeometry(0.2, 0.15, 0.62, 20), color, 0, 0, 0, g); add(new CylinderGeometry(0.22, 0.22, 0.06, 20), 0xffffff, 0, 0.33, 0, g); add(new CylinderGeometry(0.02, 0.02, 0.4, 8), 0xb03a18, 0.06, 0.52, 0, g); }
    else { add(new CylinderGeometry(0.3, 0.3, 0.18, 20), 0xd9a25f, 0, 0, 0, g); add(new SphereGeometry(0.27, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xe2b26c, 0, 0.09, 0, g); }
    const col = i % 3, row = Math.floor(i / 3);
    return { g, x: (col - 1) * 0.55, y: 1.15 + row * 0.38, z: row ? 0.1 : -0.12, delay: 0.35 + i * 0.28 };
  });

  let start = null;
  stage.animate((time, _, stillness) => {
    start ??= time;
    const t = stillness ? 60 : time - start;
    for (const it of items) {
      const k = Math.min(1, Math.max(0, (t - it.delay) / 0.6));
      it.g.visible = k > 0;
      const bounce = k < 1 ? 1 - (1 - k) ** 3 : 1;
      it.g.position.set(it.x, it.y + (1 - bounce) * 2.4, it.z);
      it.g.rotation.y = (1 - bounce) * 2;
    }
    bag.rotation.y = Math.sin(t * 0.5) * 0.35;
    const distance = Math.max(6.4, 8 / camera.aspect);
    camera.position.set(0, distance * 0.5, distance * 0.92);
    camera.lookAt(0, 0.9, 0);
    return true;
  });

  return { dispose: stage.dispose };
}
