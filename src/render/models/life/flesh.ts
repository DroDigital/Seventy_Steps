/**
 * Flesh with no bone in it struck (docs/BOSS_MOTION.md): it is driven in where the blow lands and the dent goes out through it in a ring,
 * each lobe thrown and squeezed as the ring comes to it and quivering after; what no steel can find anything in opens about the blade and
 * closes again. And the feelers, eyes and pods near a wound shrink from it, whatever was struck. Pure numbers, no Three.js.
 */

import type { MotionDent, MotionShy } from '../../../data/motion/motionTypes';
import { JOLT } from '../../../data/motion/woundTuning';
import type { CreatureModel } from '../modelFormat';
import { isGlobes, type Pose } from '../modelPose';
import { joltAt } from './jolt';
import { carryBone, turnedBy, type Lay, type Stand } from './stand';

const DEG = Math.PI / 180;
const RINGS = 4; // at once
const OUTWARD = 0.4; // how much of the push goes out from the spot, the rest the way the blow went (its own: `out`)
const PRESSED = 0.45; // and the most a ball is pressed flat
const CLINGS = 0.08; // how much of its way along the ground what lies on it still goes (its own: `lies`)
const SOFTENS = 8; // how many times longer the ring takes to drive what is the whole height off
const WAY = new Float32Array(3);

const HARDEST = 1.5; // against a plain blow

interface Ring {
  at: readonly [number, number, number];
  way: readonly [number, number, number];
  hard: number;
  from: number; // how far from the place the joint of the lobe lies that was struck, of the height: it is that lobe's own skin, and has it at once
  age: number;
}

export interface Flesh {
  spec: MotionDent;
  lobes: readonly number[];
  globes: boolean; // each of them is a ball of one size every way (shaders/globes.ts): it is pressed smaller, not flat
  goes: Float32Array; // how much of its way along the ground each goes: all of it, but what clings there
  rings: Ring[];
  by: Float32Array; // how far each lobe is off by them, metres
}

export function fleshOf(model: CreatureModel, spec: MotionDent): Flesh {
  return { spec, lobes: model.bones.flatMap((b, i) => (spec.bones.test(b.name) ? [i] : [])), globes: isGlobes(model), goes: Float32Array.from(model.bones, (b) => (spec.lies?.test(b.name) ? CLINGS : 1)), rings: [], by: new Float32Array(model.bones.length * 3) };
}

/** How far the joint of the lobe nearest to `at` is from there, metres. */
function nearest({ lobes }: Flesh, { p }: Stand, at: Ring['at']): number {
  let least = Infinity;
  for (const b of lobes) least = Math.min(least, Math.hypot(p[b * 3] - at[0], p[b * 3 + 1] - at[1], p[b * 3 + 2] - at[2]));
  return least;
}

/** It is struck at `at`, as it stands in `stand`; `height`: the body's, metres. */
export function dent(f: Flesh, stand: Stand, height: number, at: Ring['at'], way: Ring['way'], hard: number): void {
  if (f.rings.length >= RINGS) f.rings.shift();
  f.rings.push({ at, way, hard, from: nearest(f, stand, at) / height, age: 0 });
}

/** How far a blow as `hard` as that drives in the very place, along its way, metres. */
export function dentOf(f: Flesh, stand: Stand, height: number, at: Ring['at'], hard: number): number {
  const { push, out, parts, reach } = f.spec;
  return push * height * Math.min(HARDEST, hard) * Math.exp(-nearest(f, stand, at) / height / reach) * (1 - (out ?? (parts ? 1 : OUTWARD)));
}

/** `root`: the time its size takes. `stand`: its joints as its clip has them. */
export function layFlesh(f: Flesh, model: CreatureModel, pose: Pose, stand: Stand, dt: number, amount: number, root: number): void {
  if (!f.rings.length) return;
  const { spec, lobes, globes, goes, by } = f;
  const { p, q } = stand;
  const height = model.height;
  const outward = spec.out ?? (spec.parts ? 1 : OUTWARD);
  const slow = Math.max(1, root * Math.sqrt(spec.size ?? 1)); // (a globe of a great body shakes as a thing of the globe's size does)
  const w = (2 * Math.PI * spec.hz) / slow;
  const z = Math.min(0.95, spec.damp);
  for (let i = f.rings.length - 1; i >= 0; i--) {
    f.rings[i].age += dt;
    if (f.rings[i].age * w * z > 7 + (w * z * 2) / spec.speed) f.rings.splice(i, 1);
  }
  for (const b of lobes) {
    const o = b * 3;
    let [x, y, u, wide] = [0, 0, 0, 0];
    const flat: [number, number, number] = [0, 0, 0]; // (of a ball, by its own axes)
    for (const r of f.rings) {
      const [dx, dy, dz] = [p[o] - r.at[0], p[o + 1] - r.at[1], p[o + 2] - r.at[2]];
      const off = Math.hypot(dx, dy, dz) / height;
      const ran = Math.max(0, off - r.from); // (the ring, from the lobe it was struck in)
      const age = r.age - (ran / spec.speed) * slow;
      if (age <= 0) continue;
      const fall = Math.exp(-off / spec.reach) * r.hard * amount;
      const k = joltAt(age, w, spec.parts ? 1 : z, JOLT.over * (1 + SOFTENS * ran), JOLT.stays); // (driven in at once where the blade went, and softer the further the ring has run)
      const n = 1 / Math.max(1e-6, off * height);
      const along = spec.parts ? dx * r.way[0] + dy * r.way[1] + dz * r.way[2] : 0; // (it opens to the sides of the blade's way)
      const out = outward * Math.min(1, off * 12) * n;
      const on = 1 - outward; // (and what is no more than smoke is drawn along after the blade)
      const much = spec.push * height * fall * k;
      x += much * ((dx - r.way[0] * along) * out + r.way[0] * on);
      y += much * ((dy - r.way[1] * along) * out + r.way[1] * on);
      u += much * ((dz - r.way[2] * along) * out + r.way[2] * on);
      wide -= spec.girth * fall * k;
      if (!spec.ball) continue;
      if (globes) {
        flat[0] -= spec.ball * fall * k;
        continue;
      }
      turnedBy([-q[b * 4], -q[b * 4 + 1], -q[b * 4 + 2], q[b * 4 + 3]], 0, r.way, WAY);
      for (const c of [0, 1, 2] as const) flat[c] += spec.ball * fall * k * (0.5 - 1.5 * WAY[c] * WAY[c]);
    }
    const go = goes[b];
    if (spec.ball) for (const c of globes ? [0] : [0, 1, 2]) pose.scl[o + c] *= 1 + Math.max(-PRESSED, Math.min(PRESSED, flat[c])) * go;
    [by[o], by[o + 1], by[o + 2]] = [x * go, y, u * go];
    if (wide) {
      const s = Math.max(-0.45, Math.min(0.45, wide)) * go;
      pose.scl[o] *= 1 + s;
      pose.scl[o + 1] *= 1 - 0.6 * s;
      pose.scl[o + 2] *= 1 + s;
    }
  }
  for (const b of lobes) { // (each is moved by what it is off further than what bears it)
    const [o, up] = [b * 3, model.bones[b].parent * 3];
    const [px, py, pz] = up >= 0 ? [by[up], by[up + 1], by[up + 2]] : [0, 0, 0];
    carryBone(model, pose, stand, b, by[o] - px, by[o + 1] - py, by[o + 2] - pz);
  }
  if (!f.rings.length) by.fill(0);
}

interface Feeler { bone: number; root: number; tip: number; depth: number; spec: MotionShy }

export interface Shying {
  list: readonly Feeler[];
  off: Float32Array;
  v: Float32Array;
  to: Float32Array;
  wait: Float32Array;
  stay: Float32Array;
  live: boolean;
}

export function shyingOf(model: CreatureModel, specs: readonly MotionShy[], except: ReadonlySet<number>): Shying {
  const list: Feeler[] = [];
  for (const spec of specs) {
    const depth = new Int16Array(model.bones.length).fill(-1);
    const first = new Int16Array(model.bones.length).fill(-1);
    const own: number[] = [];
    model.bones.forEach((b, i) => {
      if (except.has(i) || !spec.bones.test(b.name)) return;
      const on = b.parent >= 0 && depth[b.parent] >= 0;
      depth[i] = on ? depth[b.parent] + 1 : 0;
      first[i] = on ? first[b.parent] : i;
      own.push(i);
    });
    const tips = new Map<number, number>();
    for (const i of own) if (depth[i] >= depth[tips.get(first[i]) ?? first[i]]) tips.set(first[i], i);
    for (const i of own) list.push({ bone: i, root: first[i], tip: tips.get(first[i])!, depth: depth[i], spec });
  }
  const n = list.length;
  return { list, off: new Float32Array(n * 3), v: new Float32Array(n * 3), to: new Float32Array(n * 3), wait: new Float32Array(n), stay: new Float32Array(n), live: false };
}

const FOE = 0.7; // of the height: how far out from the wound, against the way the blow drove, whoever dealt it is taken to be

/** Every feeler near `at` is bidden to draw back from it, or to go for it, or for what drove it `way`. */
export function shy(s: Shying, model: CreatureModel, stand: Stand, at: readonly [number, number, number], way: readonly [number, number, number], hard: number, root: number): void {
  const { p } = stand;
  s.list.forEach((f, i) => {
    const { after, reach, deg } = f.spec;
    const [r, t] = [f.root * 3, f.tip * 3];
    let [ex, ey, ez] = [(p[r] + p[t]) / 2 - at[0], (p[r + 1] + p[t + 1]) / 2 - at[1], (p[r + 2] + p[t + 2]) / 2 - at[2]]; // from the wound to it
    const near = 1 - Math.hypot(ex, ey, ez) / (reach * model.height);
    if (near <= 0) return;
    if (after) { // (and from it to what it goes for)
      const out = after === 'foe' ? FOE * model.height : 0;
      [ex, ey, ez] = [at[0] - way[0] * out - p[r], at[1] - way[1] * out - p[r + 1], at[2] - way[2] * out - p[r + 2]];
    }
    let [lx, ly, lz] = [p[t] - p[r], p[t + 1] - p[r + 1], p[t + 2] - p[r + 2]];
    if (f.tip === f.root) { // (one of a single bone lies on from what bears it)
      const up = model.bones[f.root].parent * 3;
      [lx, ly, lz] = up >= 0 ? [p[r] - p[up], p[r + 1] - p[up + 1], p[r + 2] - p[up + 2]] : [0, 1, 0];
    }
    const [x, y, z] = [ly * ez - lz * ey, lz * ex - lx * ez, lx * ey - ly * ex]; // (it is turned from the way it lies toward that)
    const n = Math.hypot(x, y, z);
    if (n < 1e-6) return;
    const joints = 1 + (s.list.find((g) => g.bone === f.tip && g.spec === f.spec)?.depth ?? 0);
    const wide = after ? Math.atan2(n, lx * ex + ly * ey + lz * ez) / joints : Infinity; // (and no further than to what it goes for)
    const k = Math.min(wide, deg * DEG * near * Math.min(1.4, hard)) / n;
    const o = i * 3;
    if (Math.hypot(s.to[o], s.to[o + 1], s.to[o + 2]) > k * n && s.stay[i] > 0) return;
    [s.to[o], s.to[o + 1], s.to[o + 2]] = [x * k, y * k, z * k];
    s.wait[i] = (0.03 + 0.06 * (1 - near) + 0.028 * f.depth) * root;
    s.stay[i] = s.wait[i] + (0.16 + 0.12 * near) * root;
    s.live = true;
  });
}

export function layShying(s: Shying, lay: Lay, dt: number, amount: number, root: number): void {
  if (!s.live) return;
  let any = false;
  s.list.forEach((f, i) => {
    s.wait[i] -= dt;
    s.stay[i] -= dt;
    const drawn = s.wait[i] <= 0 && s.stay[i] > 0;
    if (s.stay[i] > 0) any = true;
    const w = (drawn ? 30 : 6.5) / root;
    const e = Math.exp(-w * dt);
    for (let c = 0; c < 3; c++) {
      const o = i * 3 + c;
      const to = drawn ? s.to[o] : 0;
      const [x, v] = [s.off[o] - to, s.v[o]];
      const k = (v + w * x) * dt;
      [s.off[o], s.v[o]] = [to + (x + k) * e, (v - w * k) * e];
      if (Math.abs(s.off[o]) > 1e-4) any = true;
      lay.turn[f.bone * 3 + c] += s.off[o] * amount;
    }
  });
  if (!any) {
    s.live = false;
    s.off.fill(0);
    s.v.fill(0);
  }
}
