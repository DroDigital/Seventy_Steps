/**
 * Muslin in the wind, as cloth (2026-12-27; tools/film_lay.page.js, src/render/film/muslin.ts): two sheets that hang from their rod by pleats and are held there. The night wind comes in by the open window in gusts,
 * with eddies in it that travel as it does, spreads into the room and dies away; what of it meets the muslin squarely presses on it, and what runs along it hardly drags. It lies against the open casement, the wall,
 * the other sheet, and gives way to the lens.
 */

import { hung, MUSLIN } from '../../../src/render/film/muslin';
import { BACK, WINDOWS } from '../../../src/render/film/readingHall';
import { limb, stands } from './meets';
import { createCloth, STUFFS } from './solver';

const HZ = 60;
const STEPS = 14;
const WARM = 4; // seconds the wind has blown when it is first seen
const PRESS = 0.5 * 1.2 * 1.15; // of a wind of 1 m/s that meets it squarely, newtons to a square metre...
const DRAG = 0.5 * 1.2 * 0.03; // ...and of one that runs along it
const DEEP = 0.34;
const LENS = 0.13; // metres round the lens that nothing hangs in

const { x: MID, wide: WIDE, sill, head } = WINDOWS[1];
const smooth = (x, a, b) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** The wind at a place, metres a second: in at the window, a little up and toward the room's middle. */
function wind(x, y, z, t, into) {
  const gust = 1.5 + 0.5 * Math.sin(0.83 * t + 1) + 0.3 * Math.sin(2.1 * t + 2.3) + 0.14 * Math.sin(4.7 * t);
  const far = Math.max(0, z - BACK); // from the wall
  const spread = 0.1 + 0.35 * far;
  const open = smooth(WIDE / 2 - Math.abs(x - MID), -spread, 0.08) * smooth(y, sill - 0.1 - spread, sill + 0.1) * (1 - smooth(y, head + 0.4, head + 1.1 + spread));
  const blows = gust * open / (1 + 0.55 * far);
  const run = z - 1.2 * t; // (its eddies are carried in with it)
  into[0] = blows * (0.1 + 0.34 * Math.sin(2.1 * run + 1.7 * y) + 0.2 * Math.sin(4.3 * run - 2.6 * y + 3.1 * x));
  into[1] = blows * (0.16 + 0.3 * Math.sin(2.6 * run - 1.3 * x + 0.8) + 0.22 * Math.sin(5.2 * run + 2.2 * y));
  into[2] = blows * (1 + 0.34 * Math.sin(2.9 * run + 1.1 * y + 2.2 * x) + 0.22 * Math.sin(6.1 * run - 1.9 * y));
}

/** `lens`: where the lens is `t` seconds into the scene. It is first seen at `from`. */
export function blowing(from, lens) {
  const { cols, rows, sheets, full } = MUSLIN;
  const s = STUFFS.sheer;
  const rest = hung();
  const count = rest.length / 3;
  const cloth = createCloth(count, s.air);
  cloth.apart = 0.014;
  sheets.forEach(({ broad, long }, n) => {
    const [across, down] = [(broad * full) / (cols - 1), long / (rows - 1)];
    const slant = Math.hypot(across, down);
    const mean = Math.sqrt(across * down);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const o = (n * rows + j) * cols + i;
      const hem = j > rows - 4 ? 2.5 : 1; // (it is turned up at the bottom, and heavier)
      cloth.light[o] = 1 / (s.weight * hem * across * down * (i === 0 || i === cols - 1 ? 0.6 : 1));
      if (i < cols - 1) cloth.thread(o, o + 1, across, s.gives);
      if (j < rows - 1) cloth.thread(o, o + cols, down, s.gives);
      if (i < cols - 1 && j < rows - 1) {
        cloth.thread(o, o + cols + 1, slant, s.slants);
        cloth.thread(o + 1, o + cols, slant, s.slants);
      }
      if (i > 0 && i < cols - 1) cloth.bend(o - 1, o, o + 1, (hem * s.stiff * mean) / across ** 3);
      if (j > 0 && j < rows - 1) cloth.bend(o - cols, o, o + cols, (hem * s.stiff * mean) / down ** 3);
    }
  });
  const { p, q, v, light } = cloth;
  p.set(rest);
  q.set(rest);
  const n = sheets.length;
  for (let k = 0; k < n; k++) for (let i = 0; i < cols; i++) {
    const o = k * rows * cols + i;
    cloth.hold(o, rest[o * 3], rest[o * 3 + 1], rest[o * 3 + 2], 1);
  }

  let t = from - WARM;
  const h = 1 / HZ / STEPS;
  const air = [0, 0, 0];
  const blow = { // before each step
    only: [],
    push() {},
    step() {
      t += h;
      const calm = smooth(t, from - WARM, from - WARM + 1.5);
      for (let k = 0; k < n; k++) for (let j = 1; j < rows; j++) for (let i = 0; i < cols; i++) {
        const o = ((k * rows + j) * cols + i) * 3;
        const [l, r] = [o - (i > 0 ? 3 : 0), o + (i < cols - 1 ? 3 : 0)];
        const [u, d] = [o - cols * 3, o + (j < rows - 1 ? cols * 3 : 0)];
        const [ax, ay, az] = [p[d] - p[u], p[d + 1] - p[u + 1], p[d + 2] - p[u + 2]];
        const [bx, by, bz] = [p[r] - p[l], p[r + 1] - p[l + 1], p[r + 2] - p[l + 2]];
        let [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        const big = Math.hypot(nx, ny, nz) || 1;
        [nx, ny, nz] = [nx / big, ny / big, nz / big];
        const area = big / (((r - l) / 3) * ((d - u) / 3 / cols));
        wind(p[o], p[o + 1], p[o + 2], t, air);
        const [wx, wy, wz] = [air[0] * calm - v[o], air[1] * calm - v[o + 1], air[2] * calm - v[o + 2]];
        const on = wx * nx + wy * ny + wz * nz;
        const by_ = area * light[o / 3] * h;
        const [press, drag] = [PRESS * Math.abs(on) * on * by_, DRAG * Math.hypot(wx, wy, wz) * by_];
        v[o] += press * nx + drag * wx;
        v[o + 1] += press * ny + drag * wy;
        v[o + 2] += press * nz + drag * wz;
      }
    },
  };
  const leaf = MID - WIDE / 2 + 0.05; // the casement on their side stands open into the room, across the wall
  const about = [
    stands((x, y, z, into) => { // the wall, and past it the reveal of the window: they hang before it
      [into[0], into[1], into[2]] = [0, 0, 1];
      const inside = Math.abs(x - MID) < WIDE / 2 && y > sill && y < head + WIDE / 2;
      return z - (inside ? BACK - DEEP + 0.05 : BACK + 0.01);
    }, s.thick, s.rubs),
    stands((x, y, z, into) => {
      if (y < sill || y > head || z > BACK - DEEP + 1.08) return 1;
      [into[0], into[1], into[2]] = [1, 0, 0];
      const off = x - (leaf + 0.03);
      return off < -0.1 ? 1 : off; // (what hangs on its other side stays there)
    }, s.thick, s.rubs),
  ];
  const eye = limb([LENS, LENS], [LENS, LENS], s.thick, 0.05);
  const tick = () => {
    const [x, y, z] = lens(t + 1 / HZ);
    eye.to({ a: [x, y, z - 0.03], b: [x, y, z + 0.12], ax: [1, 0, 0], az: [0, 1, 0], bx: [1, 0, 0], bz: [0, 1, 0] });
    cloth.frame(1 / HZ, STEPS, [blow, ...about, eye]);
  };
  for (let k = 0; k < WARM * HZ; k++) tick();
  return {
    on: tick,
    lies() {
      const key = new Float32Array(count * 3);
      for (let i = 0; i < key.length; i++) key[i] = p[i] - rest[i];
      return key;
    },
    cloth,
  };
}
