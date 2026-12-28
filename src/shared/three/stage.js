// The shared three.js setup: lights, shadows, resize, off-screen pause and clean-up.
// Scenes supply frame(time, camera); it returns true while it still wants to animate.
import { DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

export function createStage(host, { fov = 32, shadow = 12, background } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: !background }); // throws without WebGL
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  if (background != null) renderer.setClearColor(background);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;touch-action:pan-y';
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1.6, 0.1, 200);
  const sky = new HemisphereLight(0xfff6e6, 0x8a7a66, 1.6);
  const sun = new DirectionalLight(0xffffff, 2);
  sun.position.set(-8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow });
  scene.add(sky, sun);

  const materials = new Map();
  const paint = (color) => {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.82 }));
    return materials.get(color);
  };
  const add = (geometry, color, x = 0, y = 0, z = 0, parent = scene) => {
    const mesh = new Mesh(geometry, paint(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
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

  return {
    scene, camera, canvas, add, paint, sun, sky, request,
    animate(fn) { step = fn; request(); },
    dispose() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      onScreen.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
