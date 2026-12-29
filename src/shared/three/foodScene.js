// The home page table: a photoscanned burger and fries served on a thick board on a wooden top.
// The camera drifts, follows the pointer, can be dragged round and moves in as the page scrolls.
import { Color, Fog, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage } from './stage';
import { contactShadow, loadModel, loadTexture } from './models';

export const NIGHT = 0x15100d;
// The scanned serving mat is 8.2 by 5.79 units; the board under it matches, with real thickness.
const BOARD = { width: 8.2, depth: 5.79, height: 0.46 };

export function createFoodScene(host) {
  const stage = createStage(host, { fov: 30, shadow: 9, background: NIGHT, exposure: 0.92, room: '/3d/room.hdr', roomIntensity: 0.8 });
  const { scene, camera, sun, sky } = stage;
  scene.fog = new Fog(new Color(NIGHT), 20, 36);
  sun.color.set(0xffe3bd);
  sun.intensity = 2.3;
  sun.position.set(-7, 9, 4);
  sky.intensity = 0.25;

  const table = new Group();
  scene.add(table);
  let gone = false;
  let loaded = false;

  Promise.all([
    loadTexture('wood_diff.jpg', 4, true), loadTexture('wood_nor.jpg', 4), loadTexture('wood_rough.jpg', 4),
    loadModel('board', BOARD.width),
  ]).then(([map, normalMap, roughnessMap, meal]) => {
    if (gone) return;
    const top = new Mesh(new PlaneGeometry(60, 60), new MeshStandardMaterial({ map, normalMap, roughnessMap, color: 0xffffff, envMapIntensity: 1.3 }));
    top.rotation.x = -Math.PI / 2;
    top.receiveShadow = true;
    // The board's edges use the same grain, brightened to the pale tone of its top.
    const edge = new MeshStandardMaterial({ map: map.clone(), normalMap, roughness: 0.55 });
    edge.map.repeat.set(1, 0.25);
    edge.color.setRGB(6.2, 6.6, 5.2);
    const block = new Mesh(new RoundedBoxGeometry(BOARD.width, BOARD.height, BOARD.depth, 3, 0.07), edge);
    block.position.y = BOARD.height / 2;
    block.castShadow = block.receiveShadow = true;
    // The mat's surface is a little above its lowest point, so it is sunk onto the board.
    meal.position.y = BOARD.height - 0.02;
    const shade = contactShadow(BOARD.width * 0.86, BOARD.depth * 0.86, 0.9);
    table.add(top, shade, block, meal);
    loaded = true;
    stage.request();
  }).catch(() => {
    // A scan or texture did not arrive: show a photograph of a table instead.
    if (gone) return;
    stage.canvas.style.display = 'none';
    host.style.background = 'url(/photos/together.webp) center / cover';
  });

  const turned = stage.drag(1.1);
  let px = 0;
  let py = 0;
  let x = 0;
  let y = 0;
  const move = (e) => {
    const box = stage.canvas.getBoundingClientRect();
    px = (e.clientX - box.left) / box.width - 0.5;
    py = (e.clientY - box.top) / box.height - 0.5;
  };
  stage.canvas.addEventListener('pointermove', move);

  let start = null;
  stage.animate((time, _, still) => {
    if (!loaded) return true;
    start ??= time;
    const t = still ? 60 : time - start;
    const intro = still ? 1 : 1 - (1 - Math.min(1, t / 2.4)) ** 3;
    x += (px - x) * 0.05;
    y += (py - y) * 0.05;
    const scroll = Math.min(1, window.scrollY / 600);
    // Narrow screens stand further back so the whole board stays in frame.
    const wide = host.clientWidth >= 960;
    const distance = (wide ? 15.2 : Math.max(11, 14.1 / camera.aspect)) * (1.22 - 0.22 * intro) * (1 - 0.12 * scroll);
    const angle = turned() * 0.6 + x * 0.22 + (still ? 0 : Math.sin(t * 0.17) * 0.09);
    const height = 0.52 - y * 0.08 + scroll * 0.1;
    camera.position.set(Math.sin(angle) * distance * 0.85, distance * height + 0.6, Math.cos(angle) * distance * 0.85);
    camera.lookAt(wide ? 0.35 : 0.45, 0.9, 0);
    // On a wide screen the words sit on the left, so the picture is slid to the right of them.
    const { clientWidth: w, clientHeight: h } = host;
    if (w >= 960) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.clearViewOffset();
    return true;
  });

  return { dispose() { gone = true; stage.dispose(); } };
}
