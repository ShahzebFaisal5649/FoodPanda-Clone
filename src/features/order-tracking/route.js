// An illustrated neighbourhood (not a real map): the rider follows a fixed route.
export const POINTS = [[60, 250], [60, 170], [220, 170], [220, 80], [400, 80], [400, 190], [540, 190], [540, 70]];
export const LENGTHS = POINTS.slice(1).map((p, i) => Math.hypot(p[0] - POINTS[i][0], p[1] - POINTS[i][1]));
export const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
export const BLOCKS = [[10, 10, 80, 60], [104, 10, 90, 55], [84, 92, 112, 56], [84, 192, 112, 80], [244, 102, 132, 50], [244, 192, 130, 80], [424, 12, 92, 46], [424, 100, 92, 68], [562, 96, 30, 70], [424, 212, 100, 60], [10, 90, 30, 140]];

/** Position and travel direction at a fraction of the route. */
export function pointAt(fraction) {
  let left = Math.min(1, Math.max(0, fraction)) * TOTAL;
  for (let i = 0; i < LENGTHS.length; i++) {
    if (left <= LENGTHS[i] || i === LENGTHS.length - 1) {
      const k = Math.min(1, left / LENGTHS[i]);
      const [a, b] = [POINTS[i], POINTS[i + 1]];
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / LENGTHS[i], dy: (b[1] - a[1]) / LENGTHS[i], segment: i };
    }
    left -= LENGTHS[i];
  }
}
