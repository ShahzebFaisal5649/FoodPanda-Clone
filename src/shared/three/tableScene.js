// A group order as a wooden table: one plate per person, filling with what they added. Burgers, fries
// and noodles are 3D scans; any other dish is shown by its menu photograph.
import { CircleGeometry, CylinderGeometry, Group, LatheGeometry, MeshBasicMaterial, SRGBColorSpace, TextureLoader, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry, Vector2 } from 'three';
import { createStage } from './stage';
import { contactShadow, loadModel, loadTexture } from './models';

const SCANS = [['burger', 0.95, /burger|stack/i], ['fries', 1.05, /fries|chips/i], ['yakisoba', 1.2, /noodle|yakisoba|chow mein/i]];
// Profile of a shallow ceramic plate, from the centre of the well to the underside of the rim.
const PLATE = [[0, 0.05], [0.66, 0.05], [0.74, 0.07], [0.97, 0.14], [1, 0.135], [0.98, 0.11], [0.72, 0.02], [0.62, 0], [0, 0]];

export function createTableScene(host) {
  const stage = createStage(host, { fov: 30, shadow: 7, background: 0x15100d, room: '/3d/room.hdr', roomIntensity: 1.1, exposure: 1.1 });
  const { scene, camera, sun, sky } = stage;
  sun.color.set(0xffe3bd);
  sun.intensity = 2.8;
  sky.intensity = 0.3;

  const wood = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const top = new Mesh(new CylinderGeometry(3.75, 3.7, 0.24, 96), wood);
  top.position.y = -0.12;
  top.receiveShadow = true;
  const edge = new Mesh(new TorusGeometry(3.74, 0.05, 12, 96), wood);
  edge.rotation.x = Math.PI / 2;
  edge.position.y = -0.03;
  scene.add(top, edge);

  const china = new MeshPhysicalMaterial({ color: 0xf4f1ea, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 });
  const plateGeometry = new LatheGeometry(PLATE.map(([x, y]) => new Vector2(x, y)).reverse(), 64);
  const seats = new Group();
  scene.add(seats);
  const born = new Map();
  let now = 0;
  let list = [];
  let models = null;
  let gone = false;
  // Menu photographs, cut round to sit in the well of a plate.
  const disc = new CircleGeometry(1, 48);
  const photos = new Map();
  const photo = (url) => {
    if (!photos.has(url)) {
      const map = new TextureLoader().load(url, () => stage.request());
      map.colorSpace = SRGBColorSpace;
      // Crop the middle square of the picture.
      map.repeat.set(0.66, 1);
      map.offset.set(0.17, 0);
      photos.set(url, new MeshBasicMaterial({ map, toneMapped: false }));
    }
    return photos.get(url);
  };

  const clearSeats = () => {
    seats.traverse((o) => {
      if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); }
      if (o.userData.shade) { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); }
    });
    seats.clear();
  };

  function lay() {
    clearSeats();
    const people = list.length ? list : [{ name: 'Add a dish', dishes: [] }];
    people.slice(0, 12).forEach((person, i) => {
      const angle = (i / people.length) * Math.PI * 2 + Math.PI / 2;
      const size = people.length > 6 ? 0.7 : 1.2;
      const seat = new Group();
      seat.position.set(Math.cos(angle) * 2.45, 0, Math.sin(angle) * 2.45);
      const shade = contactShadow(size * 2, size * 2, 0.45);
      shade.userData.shade = true;
      const plate = new Mesh(plateGeometry, china);
      plate.scale.setScalar(size);
      plate.position.y = 0.01;
      plate.receiveShadow = plate.castShadow = true;
      seat.add(shade, plate);
      const count = Math.min(3, person.dishes.length);
      for (let d = 0; models && d < count; d++) {
        const dish = person.dishes[d];
        const key = `${person.name}:${dish.name}:${d}`;
        if (!born.has(key)) born.set(key, now);
        const kind = SCANS.findIndex(([, , match]) => match.test(dish.name));
        const holder = new Group();
        const a = (d / count) * Math.PI * 2 + i;
        const r = count > 1 ? size * 0.36 : 0;
        const scale = size * (count > 1 ? 0.78 : 1.12);
        let food;
        if (kind >= 0) {
          food = models[kind].clone();
          food.scale.setScalar(scale);
          food.rotation.y = a;
        } else {
          food = new Mesh(disc, photo(dish.image));
          food.rotation.x = -Math.PI / 2;
          food.scale.setScalar(scale * 0.56);
          food.position.y = 0.01 + d * 0.012;
        }
        holder.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        holder.add(food);
        holder.userData.key = key;
        seat.add(holder);
      }
      const name = stage.tag(person.name, { height: 0.4, paper: '#15100d', ink: '#ffffff' });
      name.position.set(0, size * 0.55 + 0.45, 0);
      seat.add(name);
      seats.add(seat);
    });
    stage.request();
  }

  Promise.all([
    loadTexture('wood_diff.jpg', 1, true), loadTexture('wood_nor.jpg', 1),
    ...SCANS.map(([name, width]) => loadModel(name, width)),
  ]).then(([map, normalMap, ...found]) => {
    if (gone) return;
    wood.map = map;
    wood.normalMap = normalMap;
    wood.needsUpdate = true;
    models = found;
    lay();
  }).catch(() => {});

  const turned = stage.drag();
  stage.animate((time) => {
    now = time;
    let busy = false;
    seats.traverse((o) => {
      if (!o.userData.key) return;
      const k = time ? Math.min(1, Math.max(0, (time - born.get(o.userData.key)) / 0.7)) : 1;
      if (k < 1) busy = true;
      o.position.y = 0.06 + (1 - k) ** 3 * 2;
    });
    scene.rotation.y = turned();
    const distance = Math.max(11.2, 13.8 / camera.aspect);
    camera.position.set(0, distance * 0.66, distance * 0.72);
    camera.lookAt(0, 0, 0.3);
    return busy;
  });

  return {
    update(people = []) { list = people; lay(); },
    dispose() { gone = true; china.dispose(); plateGeometry.dispose(); disc.dispose(); photos.forEach((m) => { m.map.dispose(); m.dispose(); }); stage.dispose(); },
  };
}
