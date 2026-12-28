/**
 * The coil a serpent stands in, on the ground (docs/BOSS_MOTION.md; 2026-12-28). It lies where it was laid, whatever is done with the
 * trunk that rears out of it. What it is to follow it follows as such a body can: turned, it runs round along its own curve, each bend
 * going where the one next to it was, a little after him and on for a moment as he stops; moved, it is picked up joint by joint, from
 * the trunk back, carried over the ground and set down. Nothing that is down goes sideways. What its clip raises off the ground is the
 * clip's. Pure numbers in the body's own space, level.
 */

import { SERPENT } from '../../../data/motion/motionTuning';
import { chase, near, smooth } from './drift';
import { wrap } from './pace';

export interface Ring {
  x: Float32Array; // where each joint is
  z: Float32Array;
  up: Float32Array; // how high it is held, metres
  fromX: Float32Array; // a joint that is being carried: where it was picked up,
  fromZ: Float32Array;
  at: Float32Array; // how far through that it is (0 to 1; less than nought: it lies),
  over: Float32Array; // the seconds it takes,
  high: Float32Array; // and how high it goes
  spin: number; // how fast the coil runs round, radians a second
  spins: boolean;
  off: number; // how far round it is from where it is to be
  wide: Float32Array; // each joint's way from the middle, metres, and which way that is
  way: Float32Array;
}

export const createRing = (count: number): Ring => ({
  x: new Float32Array(count), z: new Float32Array(count), up: new Float32Array(count), fromX: new Float32Array(count), fromZ: new Float32Array(count),
  at: new Float32Array(count).fill(-1), over: new Float32Array(count), high: new Float32Array(count), spin: 0, spins: false, off: 0, wide: new Float32Array(count), way: new Float32Array(count),
});

/** What the coil is asked for this picture. */
export interface Coiling {
  x: Float32Array; // where its clip has each joint
  z: Float32Array;
  links: Float32Array; // how long the link up to each joint is, metres
  raised: Float32Array; // how far its clip has that off the ground, 0 to 1
  hurry: number; // 0 to 1: how soon it has to be there (a blow is struck with it)
  whips: number; // 0 to 1: what is raised is a blow's, and goes as the clip has it
  slow: number; // the time its size takes, against a man's
}

/** Lets go of all it was about: it lies as it is drawn. */
export function settleRing(r: Ring): void {
  r.at.fill(-1);
  r.up.fill(0);
  r.spin = 0;
  r.spins = false;
}

const HEART: [number, number, number, number] = [0, 0, 0, 0];
const RUNS: [number, number] = [0, 0];

/** The middle of the joints that lie, as they are and as they are to be, into `HEART`; and how far round from the one the other is. */
function turned(r: Ring, c: Coiling, from: number, count: number): number {
  let [ax, az, bx, bz, sum] = [0, 0, 0, 0, 0];
  for (let i = from; i < count; i++) {
    const w = 1 - c.raised[i];
    [ax, az, bx, bz, sum] = [ax + r.x[i] * w, az + r.z[i] * w, bx + c.x[i] * w, bz + c.z[i] * w, sum + w];
  }
  if (sum < 0.5) return 0;
  [ax, az, bx, bz] = [ax / sum, az / sum, bx / sum, bz / sum];
  let [cross, dot] = [0, 0];
  for (let i = from; i < count; i++) {
    const w = 1 - c.raised[i];
    const [ux, uz, vx, vz] = [r.x[i] - ax, r.z[i] - az, c.x[i] - bx, c.z[i] - bz];
    cross += (vx * uz - vz * ux) * w;
    dot += (vx * ux + vz * uz) * w;
  }
  [HEART[0], HEART[1], HEART[2], HEART[3]] = [ax, az, bx, bz];
  return Math.atan2(cross, dot);
}

/** The furthest any joint that lies is from where it is to be, the coil as a whole turned to fit: metres. */
export function astray(r: Ring, c: Coiling, from: number, count: number): number {
  const off = turned(r, c, from, count);
  const [cs, sn] = [Math.cos(off), Math.sin(off)];
  let most = 0;
  for (let i = from; i < count; i++) {
    const [ux, uz] = [c.x[i] - HEART[2], c.z[i] - HEART[3]];
    most = Math.max(most, (1 - c.raised[i]) * Math.hypot(HEART[2] + ux * cs - uz * sn - r.x[i], HEART[3] + ux * sn + uz * cs - r.z[i]));
  }
  return most;
}

/**
 * One picture on. The joints from `from` to `last` lie in the coil, and what comes after them is the end of him; those before it are the span between them and the trunk. `long`: each joint's level way
 * to the next; `height`, the body's.
 */
export function stepRing(r: Ring, c: Coiling, from: number, last: number, count: number, dt: number, height: number): void {
  // round along its own curve
  const { spins } = SERPENT;
  let off = turned(r, c, from, count);
  const stands = spins.stands + (spins.hurries - spins.stands) * c.hurry;
  if (Math.abs(off) > stands) r.spins = true;
  else if (Math.abs(off) < spins.done && Math.abs(r.spin) < 0.15) r.spins = false;
  chase(RUNS, 0, r.spin, r.spins ? off : 0, spins.gathers * (1 + 2 * c.hurry) / c.slow, dt);
  if (!r.spins) RUNS[1] *= Math.exp(-dt / 0.08);
  let by = r.spins ? RUNS[0] : RUNS[1] * dt;
  if (Math.abs(off - by) > spins.most) by = off - Math.sign(off - by) * spins.most; // (it is dragged round, past that)
  r.spin = dt > 0 ? by / dt : 0;
  const [cb, sb] = [Math.cos(by), Math.sin(by)];
  const [hx, hz] = [HEART[0], HEART[1]];
  for (let i = from; i < count; i++) r.wide[i] = Math.hypot(r.x[i] - hx, r.z[i] - hz);
  for (let i = from; i < count; i++) r.way[i] = Math.atan2(r.x[i] - hx, r.z[i] - hz);
  for (let i = from; i < count; i++) {
    const [ux, uz] = [r.x[i] - hx, r.z[i] - hz];
    const next = i > last ? i : Math.min(last, Math.max(from, by < 0 ? i + 1 : i - 1)); // (he winds to his right: turned that way each goes to where the next one lay)
    const on = next === i ? 0 : Math.min(1, Math.abs(by) / Math.max(0.1, Math.abs(wrap(r.way[next] - r.way[i]))));
    const wide = 1 + ((r.wide[next] - r.wide[i]) * on) / Math.max(0.1, r.wide[i]);
    r.x[i] = hx + (ux * cb + uz * sb) * wide;
    r.z[i] = hz + (uz * cb - ux * sb) * wide;
    const [fx, fz] = [r.fromX[i] - hx, r.fromZ[i] - hz];
    r.fromX[i] = hx + fx * cb + fz * sb;
    r.fromZ[i] = hz + fz * cb - fx * sb;
  }
  off -= by;
  r.off = off;
  // and over the ground, joint by joint
  const [cs, sn] = [Math.cos(off), Math.sin(off)];
  const { steps } = SERPENT;
  for (let i = from; i < count; i++) {
    const [ux, uz] = [c.x[i] - HEART[2], c.z[i] - HEART[3]];
    const raised = c.raised[i];
    const [tx, tz] = [HEART[2] + ux * cs - uz * sn, HEART[3] + ux * sn + uz * cs]; // (where it is to be, but for how far round the coil has yet to come)
    if (raised > 0.02) { // in the air: its clip's
      const share = Math.max(raised, c.whips);
      const over = steps.air * (1 - c.whips) + steps.whips * c.whips;
      const k = near(over, dt) * share;
      const [gx, gz] = [tx + (c.x[i] - tx) * c.whips, tz + (c.z[i] - tz) * c.whips];
      r.x[i] += (gx - r.x[i]) * k;
      r.z[i] += (gz - r.z[i]) * k;
    }
    const far = Math.hypot(tx - r.x[i], tz - r.z[i]);
    if (r.at[i] < 0) {
      if (raised > 0.5) continue;
      const lets = (i > last ? steps.far : steps.stands) * height * (1 - 0.6 * c.hurry); // (the end of him trails after the rest, and is not laid down link by link)
      const [before, after] = [i > from ? r.at[i - 1] : 1, i + 1 < count ? r.at[i + 1] : -1];
      const next = Math.min(steps.next, (steps.apart * height) / far); // (the further they go the closer upon each other, or they would be heaped up)
      const turn = i === from || before > next || after > next || before < 0 && !waits(r, c, from, i, lets, cs, sn);
      if (far < lets || (!turn && far < steps.far * height)) continue;
      r.at[i] = 0;
      r.fromX[i] = r.x[i];
      r.fromZ[i] = r.z[i];
      r.over[i] = (steps.over * c.slow * (1 - 0.45 * c.hurry)) * Math.min(1.6, 0.8 + far / height);
      r.high[i] = Math.min(steps.rears * c.links[i], Math.min(steps.high[1], steps.high[0] + 0.3 * (far / height)) * height);
    }
    r.at[i] += dt / Math.max(0.05, r.over[i]);
    const u = Math.min(1, r.at[i]);
    const on = smooth((u - 0.16) / 0.68); // (up before it goes anywhere, and there before it is down)
    r.x[i] = r.fromX[i] + (tx - r.fromX[i]) * on;
    r.z[i] = r.fromZ[i] + (tz - r.fromZ[i]) * on;
    r.up[i] = r.high[i] * Math.sin(Math.PI * u) ** 2 * (1 - raised);
    if (u >= 1) {
      r.at[i] = -1;
      r.up[i] = 0;
    }
  }
}

/** Whether a joint nearer the trunk than `i` has yet to be picked up, whose turn it is before. */
function waits(r: Ring, c: Coiling, from: number, i: number, lets: number, cs: number, sn: number): boolean {
  const k = i - 1;
  if (k < from || c.raised[k] > 0.5) return false;
  const [ux, uz] = [c.x[k] - HEART[2], c.z[k] - HEART[3]];
  return Math.hypot(HEART[2] + ux * cs - uz * sn - r.x[k], HEART[3] + ux * sn + uz * cs - r.z[k]) > lets;
}
