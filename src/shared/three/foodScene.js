// The home page table: photoscanned dishes on a wooden top, lit by a photographed room.
// The camera drifts, follows the pointer, can be dragged round and moves in as the page scrolls.
import { Color, Fog, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { createStage } from './stage';
import { contactShadow, loadModel, loadTexture } from './models';

export const NIGHT = 0x15100d;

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
    loadModel('board', 8.2), loadModel('yakisoba', 4.6), loadModel('fries', 3.2),
  ]).then(([map, normalMap, roughnessMap, board, noodles, chips]) => {
    if (gone) return;
    const top = new Mesh(new PlaneGeometry(60, 60), new MeshStandardMaterial({ map, normalMap, roughnessMap, color: 0xffffff, envMapIntensity: 1.3 }));
    top.rotation.x = -Math.PI / 2;
    top.receiveShadow = true;
    table.add(top);
    const place = (model, x, z, turn, w, d) => {
      const shade = contactShadow(w, d, 0.85);
      shade.position.x = x;
      shade.position.z = z;
      model.position.set(x, 0.012, z);
      model.rotation.y = turn;
      table.add(shade, model);
    };
    place(board, 0, 0.6, 0, 6.6, 5);
    place(noodles, -3.4, -4.1, 0.45, 3.9, 2.8);
    place(chips, 3.9, -3.4, -0.55, 2.8, 2);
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
    const distance = Math.max(host.clientWidth >= 960 ? 17.5 : 13.6, 14.8 / camera.aspect) * (1.22 - 0.22 * intro) * (1 - 0.14 * scroll);
    const angle = turned() * 0.6 + x * 0.22 + (still ? 0 : Math.sin(t * 0.17) * 0.09);
    const height = 0.56 - y * 0.08 + scroll * 0.1;
    camera.position.set(Math.sin(angle) * distance * 0.82, distance * height, Math.cos(angle) * distance * 0.82);
    camera.lookAt(0, 0.5, -0.35);
    // On a wide screen the words sit on the left, so the picture is slid to the right of them.
    const { clientWidth: w, clientHeight: h } = host;
    if (w >= 960) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    else camera.clearViewOffset();
    return true;
  });

  return { dispose() { gone = true; stage.dispose(); } };
}
