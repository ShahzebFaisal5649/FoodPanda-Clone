// Photoscanned food and surface textures. Sources and licences: public/3d/CREDITS.md.
import { Box3, Group, Mesh, MeshBasicMaterial, CanvasTexture, PlaneGeometry, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** A scan, centred, standing on y = 0 and `width` units across. */
export async function loadModel(name, width) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync(`/3d/${name}.glb`);
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene);
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const k = width / Math.max(size.x, size.z);
  scene.scale.setScalar(k);
  scene.position.set(-centre.x * k, -box.min.y * k, -centre.z * k);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = false;
    if (o.material.map) o.material.map.anisotropy = 8;
  });
  const model = new Group();
  model.add(scene);
  return model;
}

/** A tiling photographed texture. `colour` marks the albedo map. */
export async function loadTexture(file, repeat = 1, colour = false) {
  const map = await new TextureLoader().loadAsync(`/3d/${file}`);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 8;
  if (colour) map.colorSpace = SRGBColorSpace;
  return map;
}

/** The soft darkening where something rests on a surface. */
export function contactShadow(width, depth = width, opacity = 0.55) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  // Drawn as a blurred disc: the canvas shadow is offset so only the blur lands inside.
  g.shadowColor = '#000';
  g.shadowBlur = 30;
  g.shadowOffsetX = 256;
  g.beginPath();
  g.arc(64 - 256, 64, 34, 0, Math.PI * 2);
  g.fill();
  const mesh = new Mesh(new PlaneGeometry(width * 1.7, depth * 1.7), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, opacity, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  mesh.renderOrder = -1;
  return mesh;
}
