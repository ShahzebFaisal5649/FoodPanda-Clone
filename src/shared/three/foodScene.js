// The home page meal: a burger, fries and a drink on a tray. The burger drops in layer by layer,
// opens up as the page scrolls (or when pointed at), and the tray turns by dragging.
import { Group, MeshPhysicalMaterial, CylinderGeometry, TorusGeometry } from 'three';
import { createStage } from './stage';
import { burger, cup, fries, tomatoBall } from './food';

export function createFoodScene(host) {
  const stage = createStage(host, { fov: 28, shadow: 7, exposure: 1.05 });
  const { add, scene, camera } = stage;
  const meal = new Group();
  scene.add(meal);
  stage.floor(30, 0.16, -0.22);

  const tray = new MeshPhysicalMaterial({ color: 0xffd23f, roughness: 0.32, clearcoat: 0.6 });
  add(new CylinderGeometry(3.25, 3.1, 0.18, 96), tray, 0, -0.1, 0, meal);
  add(new TorusGeometry(3.19, 0.09, 16, 96), tray, 0, 0, 0, meal).rotation.x = Math.PI / 2;
  add(new CylinderGeometry(2.7, 2.7, 0.012, 64), 0xfff7e8, 0, 0, 0, meal);

  const main = burger(add);
  main.position.set(-0.55, 0.02, 0.45);
  meal.add(main);
  const chips = fries(add);
  chips.position.set(1.35, 0.02, -0.35);
  chips.rotation.y = -0.45;
  meal.add(chips);
  const drink = cup(add);
  drink.position.set(-0.75, 0.02, -1.6);
  meal.add(drink);
  for (const [x, z] of [[1.35, 1.35], [1.85, 0.9]]) {
    const t = tomatoBall(add);
    t.position.set(x, 0, z);
    meal.add(t);
  }

  const turned = stage.drag();
  let pointed = 0;
  let spread = 0;
  const enter = () => { pointed = 1; stage.request(); };
  const leave = () => { pointed = 0; stage.request(); };
  stage.canvas.addEventListener('pointerenter', enter);
  stage.canvas.addEventListener('pointerleave', leave);

  let start = null;
  const parts = [chips, drink];
  stage.animate((time, _, still) => {
    start ??= time;
    const t = still ? 60 : time - start;
    const want = Math.max(pointed * 0.65, Math.min(1, window.scrollY / 420));
    spread += still ? want - spread : (want - spread) * 0.07;
    // Each layer of the burger settles in turn, then answers to the scroll.
    const drop = Math.max(0, 1 - t / 1.5);
    main.userData.spread(spread + drop * drop * 2.2);
    parts.forEach((part, i) => {
      const k = Math.min(1, Math.max(0, (t - 0.25 - i * 0.2) / 0.7));
      const bounce = k === 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
      part.scale.setScalar(Math.max(0.001, bounce));
    });
    meal.rotation.y = turned() + Math.sin(t * 0.25) * 0.22;
    const distance = Math.max(14.5, 16 / camera.aspect);
    camera.position.set(0, distance * 0.46 + spread * 0.6, distance * 0.89);
    camera.lookAt(0, 0.95 + spread * 0.75, 0);
    return true;
  });

  return { dispose: stage.dispose };
}
