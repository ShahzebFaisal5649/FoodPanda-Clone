// Studio overview: the last fourteen days of orders as blocks you can read and turn.
import { BoxGeometry, CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { createStage } from './stage';

function label(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  g.font = '700 34px "Instrument Sans", sans-serif';
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 32);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map: texture, depthTest: false }));
  sprite.scale.set(1.1, 0.55, 1);
  return sprite;
}

export function createBarsScene(host, { days }) {
  const stage = createStage(host, { fov: 28, shadow: 10 });
  const { add, scene, camera } = stage;
  const ink = document.documentElement.classList.contains('dark') ? '#f0f1f2' : '#211b15';
  add(new BoxGeometry(15, 0.2, 3), 0xd8ccb6, 0, -0.11, 0);
  const max = Math.max(1, ...days.map((d) => d.orders));
  const bars = days.map((d, i) => {
    const x = (i - (days.length - 1) / 2) * 1.02;
    const height = d.orders ? 0.4 + (d.orders / max) * 3.4 : 0.05;
    const mesh = add(new BoxGeometry(0.66, 1, 0.9), d.orders ? (i === days.length - 1 ? 0xf2b233 : 0xb03a18) : 0xb9a58c, x, 0, 0);
    const date = label(String(Number(d.day.slice(8))), ink);
    date.position.set(x, -0.1, 1.9);
    const count = label(String(d.orders), ink);
    count.visible = d.orders > 0;
    scene.add(date, count);
    return { mesh, count, height, x, delay: i * 0.05 };
  });

  let turn = 0, drag = null, start = null;
  stage.canvas.style.cursor = 'grab';
  stage.canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; stage.canvas.setPointerCapture(e.pointerId); });
  stage.canvas.addEventListener('pointermove', (e) => {
    if (drag === null) return;
    turn = Math.max(-0.8, Math.min(0.8, turn - (e.clientX - drag) / 260));
    drag = e.clientX;
    stage.request();
  });
  stage.canvas.addEventListener('pointerup', () => { drag = null; });

  stage.animate((time, _, stillness) => {
    start ??= time;
    let growing = false;
    for (const b of bars) {
      const k = stillness ? 1 : Math.min(1, Math.max(0, (time - start - b.delay) / 0.9));
      if (k < 1) growing = true;
      const h = Math.max(0.05, b.height * (1 - (1 - k) ** 3));
      b.mesh.scale.y = h;
      b.mesh.position.y = h / 2;
      b.count.position.set(b.x, h + 0.35, 0);
    }
    const distance = Math.max(20, 58 / camera.aspect);
    camera.position.set(Math.sin(turn) * distance, distance * 0.36, Math.cos(turn) * distance);
    camera.lookAt(0, 1.2, 0);
    return growing;
  });

  return { dispose: stage.dispose };
}
