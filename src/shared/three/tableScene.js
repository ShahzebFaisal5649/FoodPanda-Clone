// A group order as a table seen from above: one plate per person, filling with what they added.
import { CylinderGeometry, Group, MeshPhysicalMaterial, TorusGeometry, SphereGeometry, BoxGeometry } from 'three';
import { createStage } from './stage';
import { plate } from './food';

const FOOD = [0xd9822b, 0x7a4320, 0x5da02c, 0xc8323a, 0xf4b740, 0xf1dfbd];

export function createTableScene(host) {
  const stage = createStage(host, { fov: 30, shadow: 7 });
  const { add, scene, camera } = stage;
  stage.floor(30, 0.16, -0.5);
  const wood = new MeshPhysicalMaterial({ color: 0x9a6236, roughness: 0.5, clearcoat: 0.35 });
  add(new CylinderGeometry(3.6, 3.6, 0.3, 96), wood, 0, -0.16, 0);
  add(new TorusGeometry(3.6, 0.08, 12, 96), wood, 0, -0.08, 0).rotation.x = Math.PI / 2;
  add(new CylinderGeometry(0.85, 0.85, 0.02, 64), 0xffd23f, 0, 0, 0);

  const seats = new Group();
  scene.add(seats);
  let born = new Map();
  let now = 0;

  function update(people = []) {
    seats.traverse((o) => { o.geometry?.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } });
    seats.clear();
    const list = people.length ? people : [{ name: 'Add a dish', dishes: 0 }];
    list.slice(0, 12).forEach((person, i) => {
      const angle = (i / list.length) * Math.PI * 2 + Math.PI / 2;
      const size = list.length > 6 ? 0.55 : 0.82;
      const seat = new Group();
      seat.position.set(Math.cos(angle) * 2.4, 0, Math.sin(angle) * 2.4);
      seats.add(seat);
      seat.add(plate(add, size));
      for (let d = 0; d < Math.min(9, person.dishes); d++) {
        const key = `${person.name}:${d}`;
        if (!born.has(key)) born.set(key, now);
        const color = FOOD[(i + d) % FOOD.length];
        const x = ((d % 3) - 1) * size * 0.4, z = (Math.floor(d / 3) - 1) * size * 0.4;
        const piece = d % 3 === 1
          ? add(new BoxGeometry(size * 0.4, size * 0.24, size * 0.4), color, x, 0, z, seat)
          : add(new SphereGeometry(size * 0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), color, x, 0, z, seat);
        piece.userData.key = key;
      }
      const name = stage.tag(person.name, { height: 0.42 });
      name.position.set(0, size * 0.9 + 0.3, 0);
      seat.add(name);
    });
    stage.request();
  }

  const turned = stage.drag();
  stage.animate((time) => {
    now = time;
    let busy = false;
    seats.traverse((o) => {
      if (!o.userData.key) return;
      const k = time ? Math.min(1, Math.max(0, (time - born.get(o.userData.key)) / 0.6)) : 1;
      if (k < 1) busy = true;
      o.position.y = 0.1 + (1 - (1 - (1 - k) ** 3)) * 2.2;
    });
    scene.rotation.y = turned();
    const distance = Math.max(12.5, 16 / camera.aspect);
    camera.position.set(0, distance * 0.72, distance * 0.7);
    camera.lookAt(0, 0, 0.3);
    return busy;
  });

  return { update, dispose: stage.dispose };
}
