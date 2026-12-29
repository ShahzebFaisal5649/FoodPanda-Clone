// Food modelled from code, shared by the scenes: a burger in real layers, fries, a cup and a plate.
import {
  BoxGeometry, BufferAttribute, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, Vector2,
} from 'three';

let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lathe = (points, segments = 64) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments);

/** Colours each vertex from its position, which is how crusts and grill marks are done. */
function shade(geometry, pick) {
  const p = geometry.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    pick(c, p.getX(i), p.getY(i), p.getZ(i));
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}
const vertex = (options) => new MeshPhysicalMaterial({ vertexColors: true, ...options });
const crumb = new Color(0xf0c277);
const crust = new Color(0xa8561a);
const bake = (top) => (c, x, y, z) => c.copy(crumb).lerp(crust, Math.min(1, Math.max(0, y / top))).offsetHSL(0, 0, (Math.sin(x * 19 + z * 7) * Math.cos(z * 23 - x * 11)) * 0.022);

export function burger(add) {
  const whole = new Group();
  const layers = [];
  const layer = (y) => { const g = new Group(); g.position.y = y; whole.add(g); layers.push({ g, y }); return g; };
  const bread = vertex({ roughness: 0.48, clearcoat: 0.22, clearcoatRoughness: 0.5 });

  add(shade(lathe([[0, 0], [0.95, 0], [1.08, 0.08], [1.1, 0.2], [1.02, 0.28], [0, 0.29]]), bake(0.9)), bread, 0, 0, 0, layer(0));

  // Patty: a puck with a ragged, seared edge.
  const meat = new CylinderGeometry(1.1, 1.12, 0.28, 72, 4);
  const p = meat.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.5) {
      const k = 1 + Math.sin(Math.atan2(z, x) * 23) * 0.012 + Math.sin(Math.atan2(z, x) * 9 + y * 30) * 0.022;
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
  }
  meat.computeVertexNormals();
  add(shade(meat, (c, x, y, z) => c.set(0x5a2c14).offsetHSL(0, 0, Math.sin(x * 31 + y * 17) * Math.cos(z * 29) * 0.05 + (random() - 0.5) * 0.04)),
    vertex({ roughness: 0.62, clearcoat: 0.3 }), 0, 0, 0, layer(0.43));

  // Cheese: a square slice that droops over the edge of the patty.
  const slice = new BoxGeometry(1.9, 0.055, 1.9, 24, 1, 24);
  const s = slice.attributes.position;
  for (let i = 0; i < s.count; i++) {
    const over = Math.max(0, Math.hypot(s.getX(i), s.getZ(i)) - 1.05);
    s.setY(i, s.getY(i) - over * over * 1.5 - over * 0.12);
  }
  slice.computeVertexNormals();
  const cheese = layer(0.61);
  add(slice, new MeshPhysicalMaterial({ color: 0xffb21c, roughness: 0.34, clearcoat: 0.4 }), 0, 0, 0, cheese).rotation.y = 0.5;

  const tomato = layer(0.74);
  const skin = new MeshPhysicalMaterial({ color: 0xc81f25, roughness: 0.25, clearcoat: 0.7 });
  const flesh = new MeshStandardMaterial({ color: 0xe8584a, roughness: 0.4 });
  for (const [x, z] of [[-0.45, 0.28], [0.5, 0.12], [-0.05, -0.5]]) {
    add(new CylinderGeometry(0.56, 0.56, 0.13, 40), skin, x, random() * 0.03, z, tomato);
    add(new CylinderGeometry(0.47, 0.47, 0.135, 40), flesh, x, random() * 0.03 + 0.002, z, tomato);
  }

  const onion = layer(0.86);
  for (const [x, z, r] of [[0.3, 0.4, 0.45], [-0.4, -0.2, 0.38], [0.35, -0.4, 0.3]]) {
    add(new TorusGeometry(r, 0.045, 10, 48), new MeshPhysicalMaterial({ color: 0x9c3f7a, roughness: 0.3, clearcoat: 0.5 }), x, 0, z, onion).rotation.x = Math.PI / 2;
  }

  // Lettuce: a ruffled leaf.
  const leaf = new CircleGeometry(1.3, 90, 0, Math.PI * 2);
  const l = leaf.attributes.position;
  for (let i = 1; i < l.count; i++) {
    const a = Math.atan2(l.getY(i), l.getX(i));
    const wave = Math.sin(a * 11) * 0.1 + Math.sin(a * 17 + 1) * 0.05;
    l.setXYZ(i, l.getX(i) * (1 + wave * 0.35), l.getY(i) * (1 + wave * 0.35), wave);
  }
  leaf.computeVertexNormals();
  const greens = layer(0.98);
  const green = new MeshPhysicalMaterial({ color: 0x5da02c, roughness: 0.55, side: DoubleSide, sheen: 0.4 });
  add(leaf, green, 0, 0, 0, greens).rotation.x = -Math.PI / 2;

  const lid = layer(1.04);
  add(shade(lathe([[0, 0], [1.02, 0], [1.14, 0.12], [1.13, 0.3], [1, 0.52], [0.74, 0.7], [0.4, 0.8], [0, 0.83]]), bake(0.72)), bread, 0, 0, 0, lid);
  const seeds = new InstancedMesh(new SphereGeometry(0.035, 8, 6), new MeshStandardMaterial({ color: 0xfbe9bd, roughness: 0.45 }), 90);
  const at = new Object3D();
  const height = (r) => (r < 0.4 ? 0.83 - r * r * 0.19 : r < 0.74 ? 0.8 - ((r - 0.4) / 0.34) * 0.1 : 0.7 - ((r - 0.74) / 0.26) * 0.18);
  for (let i = 0; i < 90; i++) {
    const r = Math.sqrt((i + 0.5) / 90) * 0.92;
    const a = i * 2.39996;
    at.position.set(Math.cos(a) * r, height(r) + 0.008, Math.sin(a) * r);
    at.rotation.set(Math.sin(a) * r * 0.7, random() * 6, -Math.cos(a) * r * 0.7);
    at.scale.set(1.5, 0.55, 0.85);
    at.updateMatrix();
    seeds.setMatrixAt(i, at.matrix);
  }
  seeds.castShadow = true;
  lid.add(seeds);

  /** 0 is stacked, 1 pulls the layers apart. */
  whole.userData.spread = (k) => layers.forEach(({ g, y }, i) => { g.position.y = y + k * i * 0.34; g.rotation.y = k * (i % 2 ? 0.3 : -0.3); });
  return whole;
}

export function fries(add) {
  const g = new Group();
  const carton = new MeshPhysicalMaterial({ color: 0xd7263d, roughness: 0.4, clearcoat: 0.3, side: DoubleSide });
  const body = new CylinderGeometry(0.66, 0.46, 1.05, 4, 1, true, Math.PI / 4);
  add(body, carton, 0, 0.53, 0, g).scale.z = 0.62;
  add(new CylinderGeometry(0.47, 0.47, 0.04, 4, 1, false, Math.PI / 4), carton, 0, 0.03, 0, g).scale.z = 0.62;
  add(new BoxGeometry(0.62, 0.16, 0.02), 0xffd23f, 0, 0.55, 0.36, g).rotation.x = 0.11;
  const gold = [0xf4b740, 0xeaa52c, 0xfac85c].map((color) => new MeshStandardMaterial({ color, roughness: 0.55 }));
  for (let i = 0; i < 46; i++) {
    const x = (random() - 0.5) * 0.72, z = (random() - 0.5) * 0.36, len = 0.75 + random() * 0.45;
    const fry = add(new BoxGeometry(0.085, len, 0.085), gold[i % 3], x, 0.92 + random() * 0.18, z, g);
    fry.rotation.set(z * 0.7, random(), -x * 0.55 + (random() - 0.5) * 0.12);
  }
  return g;
}

export function cup(add) {
  const g = new Group();
  const paper = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.3 });
  add(lathe([[0, 0], [0.4, 0], [0.56, 1.5], [0.59, 1.52]]), paper, 0, 0, 0, g);
  add(new CylinderGeometry(0.545, 0.47, 0.6, 48, 1, true), new MeshStandardMaterial({ color: 0xd7263d, roughness: 0.5 }), 0, 0.78, 0, g);
  add(lathe([[0, 1.62], [0.4, 1.66], [0.58, 1.58], [0.63, 1.52], [0.56, 1.5]]), new MeshPhysicalMaterial({ color: 0x222222, roughness: 0.25, clearcoat: 0.8, side: DoubleSide }), 0, 0, 0, g);
  const straw = add(new CylinderGeometry(0.05, 0.05, 1, 16), 0xffd23f, 0.14, 2.05, 0, g);
  straw.rotation.z = -0.16;
  return g;
}

export function tomatoBall(add) {
  const g = new Group();
  add(new SphereGeometry(0.22, 32, 24), new MeshPhysicalMaterial({ color: 0xd21f2b, roughness: 0.18, clearcoat: 1 }), 0, 0.2, 0, g).scale.y = 0.9;
  add(new CylinderGeometry(0.015, 0.025, 0.12, 8), 0x3f6b23, 0, 0.44, 0, g);
  return g;
}

export function plate(add, radius = 1, color = 0xffffff) {
  return add(lathe([[0, 0], [radius * 0.7, 0], [radius, radius * 0.12], [radius * 0.98, radius * 0.14], [radius * 0.68, radius * 0.05], [0, radius * 0.05]]),
    new MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 0.8, side: DoubleSide }));
}
