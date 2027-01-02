/**
 * How a serpent that has stopped lays its body round itself again (docs/BOSS_MOTION.md; 2026-12-28). A coil about a trunk cannot be shut
 * by drawing the body in along its line, nor may the whole of it be swept round over the ground. So it is laid as a snake lays it, and a
 * man a hose: a bend goes round the trunk; inside of that the coil lies where it is to stay, outside of it the rest of the body runs in
 * along its own line, drawn from where it lay behind him, the end last; and only the bend itself is lifted over the ground. Here is the
 * way over the ground all that makes together, for the joints to be set down along (serpentLine.ts). Pure numbers in the body's own
 * space, level; ways about the middle of the coil are angles, 0 ahead, + to his left.
 */

import { SERPENT } from '../../../data/motion/motionTuning';
import { smooth } from './drift';
import { wrap } from './pace';
import { addTo, createWay, wayBack, type Track, type Way } from './serpentLine';

/** The coil as it is to lie. */
export interface Coil {
  x: Float32Array; // its joints, in the body's own space
  z: Float32Array;
  first: number; // the first and the last of them that lie in it
  last: number;
  heart: readonly [x: number, z: number];
  round: number; // how wide it is, metres from the middle
  begins: number; // the way its first joint is from the middle, and its last: less than that, for it goes round to his right
  ends: number;
}

export interface Winding {
  on: boolean;
  at: number; // where the bend is
  out: number; // which way the body lies off from him
  wide: number; // how far what he lay in has bowed out into the loop about the trunk, to 1
  left: number; // where the middle of the coil is off where it is to be (he has been moved): it lies where it is laid
  ahead: number;
  off: number; // and how far round
  speed: number; // how fast the bend goes round, radians a second
  cut: number; // the point of the track at which that runs in to the loop
}
export const createWinding = (): Winding => ({ on: false, at: 0, out: 0, wide: 1, left: 0, ahead: 0, off: 0, speed: 0, cut: 0 });

const TURN = Math.PI * 2;

/** Where the track goes out of the way of the loop, on from the point `at` of it and at most `most` further back: the last that is within. */
function leaves(t: Track, x: number, z: number, within: number, at: number, most = t.n): number {
  const far = (i: number): number => Math.hypot(t.x[i] - x, t.z[i] - z);
  for (let k = 0; k < most && at > 0 && far(at - 1) < within; k++) at--;
  while (at < t.n - 1 && far(at) > within) at++;
  return at;
}

const heartOf = (w: Winding, coil: Coil): [number, number] => {
  const [c, s] = [Math.cos(w.off), Math.sin(w.off)];
  return [coil.heart[0] * c - coil.heart[1] * s + w.left, coil.heart[0] * s + coil.heart[1] * c + w.ahead];
};

/** How far outside of the coil the rest of him runs in, at the angle `at` round it: that way stays where it is, whatever has gone along it. */
const bendAt = (w: Winding, coil: Coil, at: number): number =>
  SERPENT.winds.bend * smooth((w.out - at) / SERPENT.winds.grows) * (1 - 0.35 * smooth((coil.begins - at) / (coil.begins - coil.ends)));

/** He has stopped, the track behind him: the coil is begun. */
export function beginWinding(w: Winding, coil: Coil, t: Track): void {
  Object.assign(w, createWinding(), { on: true });
  const [hx, hz] = heartOf(w, coil);
  const cut = leaves(t, hx, hz, coil.round * 1.1, t.n - 1);
  w.cut = cut;
  // out by the shorter way: round with the coil, or back from where that begins
  let out = Math.atan2(t.x[cut] - hx, t.z[cut] - hz);
  while (out < coil.begins - SERPENT.winds.round) out += TURN;
  while (out > coil.begins - SERPENT.winds.round + TURN) out -= TURN;
  w.out = out;
  w.at = bendsAt(w, coil, coil.begins);
  w.wide = 0;
}

/** Where the bend is that is at `at`, at the furthest on: it goes before where the rest of him runs in, by as much as it takes to be as wide as it is to be. */
const bendsAt = (w: Winding, coil: Coil, at: number): number => Math.max(coil.ends, Math.min(at, w.out - SERPENT.winds.grows));

/** He has gone on by (left, ahead) and come round by `yaw`: what is laid stays. */
export function carryWinding(w: Winding, left: number, ahead: number, yaw: number): void {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const [x, z] = [w.left, w.ahead];
  w.left = x * c - z * s - left;
  w.ahead = x * s + z * c - ahead;
  w.off += yaw;
}

const LAY = createWay(); // the way he lay in as he stopped

/** The loop is not there at once: what he lay in, up to the point `cut` of the track, is bowed out into `way`, `by` how much of it (0 to 1); and beyond that he lies as he lay. */
function bow(way: Way, t: Track, x: number, z: number, cut: number, by: number): void {
  LAY.n = 0;
  addTo(LAY, x, z, 0);
  wayBack(t, x, z, LAY);
  const ends = Math.max(1, Math.min(LAY.n - 1, t.n - cut)); // (the point of it that `cut` is)
  if (by < 1) {
    const long = lengthOf(way, way.n - 1);
    const lay = lengthOf(LAY, ends);
    let [k, gone, on] = [1, 0, 0]; // where on that he is, how far along it that is, and how far along the loop
    for (let i = 1; i < way.n; i++) {
      const [px, pz] = i === 1 ? [x, z] : [WAS[0], WAS[1]];
      [WAS[0], WAS[1]] = [way.x[i], way.z[i]];
      on += Math.hypot(way.x[i] - px, way.z[i] - pz);
      const to = (on / long) * lay;
      let part = Math.hypot(LAY.x[k] - LAY.x[k - 1], LAY.z[k] - LAY.z[k - 1]);
      while (gone + part < to && k < ends) {
        gone += part;
        k++;
        part = Math.hypot(LAY.x[k] - LAY.x[k - 1], LAY.z[k] - LAY.z[k - 1]);
      }
      const u = Math.min(1, (to - gone) / (part || 1));
      const at = (a: Float32Array): number => a[k - 1] + (a[k] - a[k - 1]) * u;
      way.x[i] += (at(LAY.x) - way.x[i]) * (1 - by);
      way.z[i] += (at(LAY.z) - way.z[i]) * (1 - by);
      way.up[i] += (at(LAY.up) - way.up[i]) * (1 - by);
    }
  }
  for (let i = ends + 1; i < LAY.n; i++) addTo(way, LAY.x[i], LAY.z[i], LAY.up[i] * (1 - by));
}
const WAS: [number, number] = [0, 0];

/** How long a way is, up to its point `to`: metres. */
function lengthOf(way: Way, to: number): number {
  let long = 0;
  for (let i = 1; i <= to; i++) long += Math.hypot(way.x[i] - way.x[i - 1], way.z[i] - way.z[i - 1]);
  return long || 1;
}

/** One picture on, and the way it all makes from the trunk's foot at (x, z). Whether there is more of it to come. */
export function wind(w: Winding, coil: Coil, t: Track, x: number, z: number, way: Way, dt: number, hurry: number, slow: number): boolean {
  const { winds } = SERPENT;
  // the coil comes round after him, and its bend goes on
  w.off -= w.off * (1 - Math.exp(-dt / (winds.turns * slow)));
  w.wide = Math.min(1, w.wide + (dt * (1 + hurry)) / (winds.opens * slow));
  const most = (winds.speed * (1 + winds.hurries * hurry)) / slow;
  const left = w.at - coil.ends;
  w.speed += (Math.min(most, 0.8 + left * 5) - w.speed) * Math.min(1, dt / 0.1);
  if (w.wide > 0.8) w.at -= w.speed * dt;
  const [hx, hz] = heartOf(w, coil);
  const r = coil.round;
  const cut = leaves(t, hx, hz, r + bendAt(w, coil, w.at) + 0.1, w.cut, Math.max(1, Math.round((winds.takes * dt) / SERPENT.gap)));
  w.cut = cut;
  w.out += wrap(Math.atan2(t.x[cut] - hx, t.z[cut] - hz) + w.off - w.out);
  w.at = bendsAt(w, coil, w.at);
  const bend = bendAt(w, coil, w.at);
  // the trunk's foot, the span down to the coil, and the coil as far as it is laid
  way.n = 0;
  const put = (angle: number, far: number, up: number): void => {
    const a = angle - w.off;
    addTo(way, hx + Math.sin(a) * far, hz + Math.cos(a) * far, up);
  };
  addTo(way, x, z, 0);
  const [c, s] = [Math.cos(w.off), Math.sin(w.off)];
  for (let i = 1; i < coil.first; i++) {
    const [dx, dz] = [coil.x[i], coil.z[i]];
    addTo(way, dx * c - dz * s + w.left, dx * s + dz * c + w.ahead, 0);
  }
  const lift = winds.high * smooth(bend / winds.bend);
  const near = (off: number): number => 0.55 * lift * (1 - smooth((off * r) / winds.eases)); // (what lies next to the bend is taken up with it)
  for (let a = coil.begins; a > w.at; a -= 0.14) put(a, r, near(a - w.at));
  put(w.at, r, near(0));
  // the bend
  if (bend > 0.05) {
    for (let k = 1; k < 8; k++) {
      const u = (k / 8) * Math.PI;
      const far = r + (bend / 2) * (1 - Math.cos(u));
      put(w.at - ((bend / 2) * Math.sin(u)) / far, far, lift * (0.55 + 0.45 * Math.sin(u)));
    }
  }
  // and what runs in outside of it, from where it lay
  for (let a = w.at; a < w.out; a += 0.16) put(a, r + bendAt(w, coil, a), near(a - w.at));
  put(w.out, r, 0);
  bow(way, t, x, z, cut, smooth(w.wide));
  return w.at > coil.ends + 0.02 || w.wide < 1;
}
