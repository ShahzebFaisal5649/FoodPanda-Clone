import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshStandardMaterial, PerspectiveCamera, PCFSoftShadowMap, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
  TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { ACESFilmicToneMapping, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BLOCKS, LENGTHS, POINTS, TOTAL, pointAt } from './route';

const SCALE = 1 / 30;
const world = (x, y) => new Vector3((x - 300) * SCALE, 0, (y - 160) * SCALE);
const BRAND = 0xd7263d;

function label(text) {
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  const font = '700 40px "Figtree", sans-serif';
  g.font = font;
  canvas.width = Math.ceil(g.measureText(text).width) + 40;
  canvas.height = 64;
  g.fillStyle = '#1a1a1a';
  g.fillRect(0, 0, canvas.width, 64);
  g.font = font;
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillText(text, canvas.width / 2, 34);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map: texture, depthTest: false }));
  sprite.scale.set(canvas.width / 100, 0.64, 1);
  sprite.renderOrder = 1;
  return sprite;
}

export function createDeliveryScene(host, { from, progress }) {
  const renderer = new WebGLRenderer({ antialias: true }); // throws without WebGL
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0xfff2bf);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;touch-action:pan-y;cursor:grab';
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1.6, 0.1, 200);
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.5;
  scene.add(new HemisphereLight(0xffffff, 0xb9a78c, 0.8));
  const sun = new DirectionalLight(0xffffff, 2);
  sun.position.set(-8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10 });
  scene.add(sun);

  const materials = new Map();
  const paint = (color) => {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.6 }));
    return materials.get(color);
  };
  const add = (geometry, color, x, y, z, parent = scene) => {
    const mesh = new Mesh(geometry, paint(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w, h, d, color, x, y, z, parent) => add(new BoxGeometry(w, h, d), color, x, y, z, parent);

  box(21, 0.4, 10.6, 0xf1ede4, 0, -0.22, 0);

  // Buildings, set back from the kerb.
  const tones = [0xffffff, 0xf6f1e7, 0xffd23f, 0xe4ded2, 0xfbf7ee];
  BLOCKS.forEach(([x, y, w, h], i) => {
    const centre = world(x + w / 2, y + h / 2);
    const width = w * SCALE - 0.3;
    const depth = h * SCALE - 0.3;
    const height = 0.45 + ((i * 7) % 5) * 0.22;
    box(width, height, depth, tones[i % tones.length], centre.x, height / 2, centre.z);
    box(width * 0.7, 0.12, depth * 0.6, 0x8d7b66, centre.x, height + 0.06, centre.z);
  });

  // Road and the travelled part of it.
  const travelled = POINTS.slice(1).map((end, i) => {
    const a = world(...POINTS[i]);
    const b = world(...end);
    const length = a.distanceTo(b);
    const flat = a.x === b.x;
    box(flat ? 0.5 : length + 0.5, 0.04, flat ? length + 0.5 : 0.5, 0x3a3836, (a.x + b.x) / 2, 0.01, (a.z + b.z) / 2);
    const done = box(flat ? 0.16 : 1, 0.04, flat ? 1 : 0.16, BRAND, a.x, 0.045, a.z);
    return { done, a, b, length, flat };
  });

  // Kitchen at the start: a shopfront with a striped awning.
  const start = world(...POINTS[0]);
  const shop = new Group();
  shop.position.set(start.x - 0.75, 0, start.z + 0.15);
  scene.add(shop);
  box(1, 1, 1.1, BRAND, 0, 0.5, 0, shop);
  box(1.1, 0.14, 1.2, 0x1a1a1a, 0, 1.07, 0, shop);
  for (let i = 0; i < 6; i++) box(0.3, 0.05, 0.18, i % 2 ? 0xffffff : 0xffd23f, 0.62, 0.68, -0.45 + i * 0.18, shop);
  box(0.02, 0.42, 0.3, 0x1a1a1a, 0.51, 0.22, 0, shop);

  // Home at the end: pitched roof and door.
  const end = world(...POINTS[POINTS.length - 1]);
  const home = new Group();
  home.position.set(end.x + 0.85, 0, end.z);
  scene.add(home);
  box(1, 0.8, 1, 0xfbf7ee, 0, 0.4, 0, home);
  add(new ConeGeometry(0.85, 0.6, 4), 0x4a3b2c, 0, 1.1, 0, home).rotation.y = Math.PI / 4;
  box(0.02, 0.45, 0.28, BRAND, -0.51, 0.23, 0, home);

  // A few trees.
  for (const [x, y] of [[250, 30], [285, 45], [320, 25], [355, 42], [575, 225], [575, 255], [30, 40]]) {
    const at = world(x, y);
    add(new CylinderGeometry(0.05, 0.07, 0.3), 0x6b4f35, at.x, 0.15, at.z);
    add(new SphereGeometry(0.28, 10, 8), 0x5f7a4a, at.x, 0.52, at.z);
  }

  // Scooter and rider, built facing +x.
  const rider = new Group();
  scene.add(rider);
  for (const x of [-0.3, 0.32]) add(new TorusGeometry(0.14, 0.055, 8, 16), 0x1a1a1a, x, 0.19, 0, rider);
  box(0.55, 0.13, 0.22, BRAND, -0.02, 0.28, 0, rider);
  box(0.08, 0.42, 0.24, BRAND, 0.27, 0.42, 0, rider);
  box(0.3, 0.3, 0.32, 0xffd23f, -0.32, 0.55, 0, rider);
  add(new CapsuleGeometry(0.11, 0.2, 4, 8), 0x2f4a5a, 0, 0.58, 0, rider).rotation.z = -0.25;
  add(new SphereGeometry(0.12, 12, 10), 0xffffff, 0.07, 0.87, 0, rider);
  rider.scale.setScalar(1.25);

  const shopName = label(from.length > 22 ? `${from.slice(0, 21)}…` : from);
  shopName.position.set(shop.position.x + 0.6, 1.8, shop.position.z);
  const you = label('You');
  you.position.set(home.position.x, 1.95, home.position.z);
  scene.add(shopName, you);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let target = progress;
  let shown = progress;
  let azimuth = -0.18;
  let visible = true;
  let frame = 0;

  function render() {
    frame = 0;
    shown = still.matches ? target : shown + (target - shown) * 0.06;
    if (Math.abs(target - shown) < 0.0005) shown = target;

    const at = pointAt(shown);
    const here = world(at.x, at.y);
    rider.position.set(here.x, 0, here.z);
    rider.rotation.y = Math.atan2(-at.dy, at.dx);

    let left = shown * TOTAL;
    travelled.forEach((part, i) => {
      const k = Math.min(1, Math.max(0, left / LENGTHS[i]));
      left -= LENGTHS[i];
      part.done.visible = k > 0;
      part.done.position.lerpVectors(part.a, part.b, k / 2).setY(0.045);
      part.done.scale[part.flat ? 'z' : 'x'] = Math.max(0.001, part.length * k);
    });

    const distance = Math.max(28, 48 / camera.aspect); // keeps kitchen and home in frame
    camera.position.set(Math.sin(azimuth) * distance * 0.62, distance * 0.7, Math.cos(azimuth) * distance * 0.62);
    camera.lookAt(-0.3, -0.4, 0.4);
    renderer.render(scene, camera);
    if (shown !== target && visible) request();
  }
  const request = () => { frame ||= requestAnimationFrame(render); };

  let dragX = null;
  canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    azimuth = Math.max(-1, Math.min(1, azimuth - (e.clientX - dragX) / 250));
    dragX = e.clientX;
    request();
  });
  canvas.addEventListener('pointerup', () => { dragX = null; });
  canvas.addEventListener('pointercancel', () => { dragX = null; });

  const sizes = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  });
  sizes.observe(host);
  const onScreen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
  onScreen.observe(host);

  return {
    setProgress(value) { target = value; if (visible) request(); },
    dispose() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      onScreen.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
