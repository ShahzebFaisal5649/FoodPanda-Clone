// The shared three.js setup: a studio environment, soft shadows, filmic tone mapping, resize,
// off-screen pause and clean-up. Scenes supply frame(time, camera, still); it returns true while animating.
import {
  ACESFilmicToneMapping, CanvasTexture, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Sprite, SpriteMaterial, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

export function createStage(host, { fov = 32, shadow = 12, background, exposure = 1, room: photo, roomIntensity = 0.55 } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: background == null }); // throws without WebGL
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  if (background != null) renderer.setClearColor(background);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;touch-action:pan-y';
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1.6, 0.1, 200);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = photo ? roomIntensity : 0.55;
  // A photographed room, when a scene asks for one, replaces the plain studio once it arrives.
  let lit = null;
  let gone = false;
  if (photo) {
    new HDRLoader().load(photo, (hdr) => {
      if (!gone) {
        lit = pmrem.fromEquirectangular(hdr);
        scene.environment = lit.texture;
        request();
      }
      hdr.dispose();
    });
  }
  const sky = new HemisphereLight(0xffffff, 0xb9a78c, 0.6);
  const sun = new DirectionalLight(0xfff4e2, 2.4);
  sun.position.set(-6, 12, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow });
  scene.add(sky, sun);

  const materials = new Map();
  const paint = (color, roughness = 0.62) => {
    const key = `${color}:${roughness}`;
    if (!materials.has(key)) materials.set(key, new MeshStandardMaterial({ color, roughness }));
    return materials.get(key);
  };
  // `color` is a hex number, or a ready-made material.
  const add = (geometry, color, x = 0, y = 0, z = 0, parent = scene) => {
    const mesh = new Mesh(geometry, color?.isMaterial ? color : paint(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  /** An invisible floor that only shows the shadows falling on it. */
  const floor = (size = 40, opacity = 0.18, y = 0) => {
    const mesh = new Mesh(new PlaneGeometry(size, size), new ShadowMaterial({ opacity }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  /** A name tag that always faces the camera. */
  const tag = (text, { ink = '#1a1a1a', paper = '#ffffff', height = 0.5 } = {}) => {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = '700 40px "Figtree", sans-serif';
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 48;
    c.height = 68;
    g.fillStyle = paper;
    g.beginPath();
    g.roundRect(0, 0, c.width, c.height, 34);
    g.fill();
    g.font = font;
    g.fillStyle = ink;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(text, c.width / 2, 37);
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    const sprite = new Sprite(new SpriteMaterial({ map, depthTest: false, toneMapped: false }));
    sprite.scale.set((height * c.width) / c.height, height, 1);
    sprite.renderOrder = 2;
    return sprite;
  };

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true;
  let frame = 0;
  let step = () => false;
  const tick = (now) => {
    frame = 0;
    const more = step(still.matches ? 0 : now / 1000, camera, still.matches);
    renderer.render(scene, camera);
    if (more && visible && !still.matches) request();
  };
  const request = () => { frame ||= requestAnimationFrame(tick); };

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

  /** Sideways dragging turns the model. Returns a getter for the current angle. */
  const drag = (limit = Infinity) => {
    let turn = 0;
    let from = null;
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (from === null) return;
      turn = Math.max(-limit, Math.min(limit, turn + (e.clientX - from) / 140));
      from = e.clientX;
      request();
    });
    const end = () => { from = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    return () => turn;
  };

  return {
    scene, camera, canvas, add, paint, floor, tag, drag, sun, sky, request,
    animate(fn) { step = fn; request(); },
    dispose() {
      gone = true;
      lit?.dispose();
      cancelAnimationFrame(frame);
      sizes.disconnect();
      onScreen.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); [o.material?.map, o.material?.normalMap, o.material?.roughnessMap, o.material?.metalnessMap, o.material?.aoMap].forEach((t) => t?.dispose()); o.material?.dispose(); });
      materials.forEach((m) => m.dispose());
      environment.dispose();
      pmrem.dispose();
      room.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
