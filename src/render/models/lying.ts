/**
 * What comes down to the ground lies on it (docs/BOSS_MOTION.md; 2026-12-28): the tail of one that sits down, a rope let fall, the end of
 * a tendril. Till then such a limb went on through the floor. Each link of it is raised about its own joint until its far end lies as high
 * as the thickness of it holds it; one that comes down steeply from above is laid over in a bow before it gets there, and is folded at no
 * joint like a hook. The ground is as high as the feet its body stands on. Pure numbers, no Three.js.
 */

import { LIES } from '../../data/motion/motionTuning';
import type { CreatureModel } from './modelFormat';

const DEG = Math.PI / 180;

export interface Lying {
  on: Uint8Array; // which bones are of such a limb...
  first: Uint8Array; // ...and which is the first of its limb
  dir: Float32Array; // which way each one's link goes on from its joint at rest, a unit vector
  long: Float32Array; // how long that link is, metres
  over: Float32Array; // how high over the ground its far end lies on it
  up: Int16Array; // what bears it
  kept: Uint8Array; // whether it was kept from going as it would when it was last drawn: 1 bent no further, 2 on the ground
  way: Float32Array; // which way it was drawn then, in the world
  round: Float32Array; // how fast its end was coming round on the ground then, radians a second
  off: Float32Array; // how far that was from the way it would have pointed with no ground under it...
  goes: Float32Array; // ...and how fast that changed
  free: Float32Array; // and how it would be turned with no ground under it: what it bears goes on from that (a tail raised at its root does not stand up)
  was: Float32Array; // and which way that pointed when it was last drawn
}

const known = new WeakMap<CreatureModel, Map<string, Omit<Lying, 'kept' | 'way' | 'round' | 'off' | 'goes' | 'free' | 'was'>>>();

/** What of `model` lies on the ground where it comes down to it: the bones of the names `lies`. */
export function lyingOf(model: CreatureModel, lies: RegExp): Lying {
  const { bones, height } = model;
  const n = bones.length;
  let had = known.get(model);
  if (!had) known.set(model, (had = new Map()));
  let set = had.get(lies.source);
  if (!set) {
    const [on, first, dir, long, over] = [new Uint8Array(n), new Uint8Array(n), new Float32Array(n * 3), new Float32Array(n), new Float32Array(n)];
    const thick = new Float32Array(n);
    const end = new Map<number, readonly [number, number, number]>(); // of a bone no other goes on from: the far end of its flesh
    for (const part of model.parts) for (const [bone, , , , x, y, z, r] of part.capsules) {
      thick[bone] = Math.max(thick[bone], r);
      end.set(bone, [x, y, z]);
    }
    const next = new Int16Array(n).fill(-1);
    for (let i = n - 1; i > 0; i--) if (bones[i].parent >= 0 && lies.test(bones[i].name)) next[bones[i].parent] = i; // (the first of them, as a chain goes on: modelPose.ts)
    for (let i = 0; i < n; i++) {
      if (!lies.test(bones[i].name)) continue;
      const up = bones[i].parent;
      on[i] = 1;
      if (up >= 0 && !on[up]) first[i] = 1;
      const from = bones[i].at;
      const to = next[i] >= 0 ? bones[next[i]].at : end.get(i) ?? null;
      let way = to ? from.map((v, c) => to[c] - v) : [0, 0, 0];
      if (Math.hypot(...way) < LIES.least * height && up >= 0) way = from.map((v, c) => 0.8 * (v - bones[up].at[c]));
      long[i] = Math.hypot(...way);
      way.forEach((v, c) => (dir[i * 3 + c] = v / (long[i] || 1)));
      const lies0 = Math.max(LIES.least * height, LIES.sinks * (thick[next[i] >= 0 ? next[i] : i] || thick[i] || (up >= 0 ? thick[up] : 0)));
      over[i] = Math.min(lies0, Math.max(LIES.least * height, from[1] + way[1])); // (never higher than it lies at rest)
    }
    had.set(lies.source, (set = { on, first, dir, long, over, up: Int16Array.from(bones, (b) => b.parent) }));
  }
  return { ...set, kept: new Uint8Array(n), way: new Float32Array(n * 3), round: new Float32Array(n), off: new Float32Array(n * 3), goes: new Float32Array(n * 3), free: new Float32Array(n * 4), was: new Float32Array(n * 3) };
}

/** How far below the level a link `long` metres long points whose joint is `high` over where it is to lie, straight to the ground or up again to it: the sine of it. */
const straight = (high: number, long: number): number => Math.max(-LIES.rises, Math.min(1, high / long));

/** And how far it may, that comes down to it in a bow. */
function steepest(high: number, long: number): number {
  const level = straight(high, long);
  const round = long / (LIES.bows * DEG); // the bow it comes down in
  const x = high / round;
  if (x <= 0 || x >= 2) return level;
  return Math.min(level, Math.sin(Math.min(Math.PI / 2, Math.max(0, Math.acos(1 - x) - long / (2 * round)))));
}

const V = { x: 0, y: 0, z: 0 };
export { V as POINTS };
const TURNED: [number, number, number, number] = [0, 0, 0, 1];
export type Turn = readonly [x: number, y: number, z: number, w: number];

/**
 * Bone `i` of such a limb, its joint `high` metres over the ground and its body at the size `scale`, as it is drawn: `free`, how it would be
 * turned in the world with no ground under it; `borne`, how what bears it is turned as that is drawn; `own`, its own turn from there; `dt`:
 * the seconds since it was last drawn (less than nought: it was not); `swings`: it hangs loose, and goes on from how it was drawn (modelPose.ts).
 */
export function laid(l: Lying, i: number, free: Turn, borne: Turn, own: Turn, high: number, scale: number, dt: number, swings: boolean): Turn {
  const { dir, way } = l;
  const o = i * 3;
  for (const c of [0, 1, 2, 3]) l.free[i * 4 + c] = free[c];
  pointed(free, dir, o);
  const long = l.long[i] * scale;
  const [ux, uy, uz] = [V.x, V.y, V.z];
  const over = high - l.over[i] * scale;
  l.kept[i] = long < 1e-6 ? 0 : (!l.first[i] && unfold(l, i, borne) ? 1 : 0) + (down(l, i, -steepest(over, long), dt) ? 2 : 0);
  if (l.kept[i] < 2) l.round[i] = 0;
  if (!swings && dt >= 0) eased(l, o, ux, uy, uz, -straight(over, long), dt);
  if (!swings && l.kept[i] && !l.first[i]) drawnRound(borne, dir, o);
  if (dt >= 0) goesOver(l, o, ux, uy, uz, -straight(over, long), dt);
  for (const [c, u] of [ux, uy, uz].entries()) l.was[o + c] = u;
  const [x, y, z] = [V.x, V.y, V.z];
  way[o] = x;
  way[o + 1] = y;
  way[o + 2] = z;
  // carried by what bears it, and turned from there by the least that brings it to lie so: it is not wrung about its own length
  const [px, py, pz, pw] = borne;
  const [lx, ly, lz, lw] = own;
  const qx = pw * lx + px * lw + py * lz - pz * ly;
  const qy = pw * ly - px * lz + py * lw + pz * lx;
  const qz = pw * lz + px * ly - py * lx + pz * lw;
  const qw = pw * lw - px * lx - py * ly - pz * lz;
  return led([qx, qy, qz, qw], dir, o, x, y, z) ?? free;
}

/** The turn (qx, qy, qz, qw), and from there the least that brings what lies along `dir` at `o` to point the way (x, y, z). Null: that is straight back, and there is no least turn. */
export function led([qx, qy, qz, qw]: Turn, dir: Float32Array, o: number, x: number, y: number, z: number): Turn | null {
  pointed([qx, qy, qz, qw], dir, o);
  const [ax, ay, az] = [V.x, V.y, V.z];
  let [rx, ry, rz, rw] = [ay * z - az * y, az * x - ax * z, ax * y - ay * x, 1 + ax * x + ay * y + az * z];
  const n = Math.hypot(rx, ry, rz, rw);
  if (n < 1e-3) return null;
  [rx, ry, rz, rw] = [rx / n, ry / n, rz / n, rw / n];
  TURNED[0] = rw * qx + rx * qw + ry * qz - rz * qy;
  TURNED[1] = rw * qy - rx * qz + ry * qw + rz * qx;
  TURNED[2] = rw * qz + rx * qy - ry * qx + rz * qw;
  TURNED[3] = rw * qw - rx * qx - ry * qy - rz * qz;
  return TURNED;
}

/** Into `V`: the direction at `o` of `dir`, turned as `q`. */
export function pointed([qx, qy, qz, qw]: Turn, dir: Float32Array, o: number): void {
  const [dx, dy, dz] = [dir[o], dir[o + 1], dir[o + 2]];
  const [cx, cy, cz] = [qy * dz - qz * dy, qz * dx - qx * dz, qx * dy - qy * dx];
  V.x = dx + 2 * (qw * cx + qy * cz - qz * cy);
  V.y = dy + 2 * (qw * cy + qz * cx - qx * cz);
  V.z = dz + 2 * (qw * cz + qx * cy - qy * cx);
}

const BENDS = Math.cos(LIES.bends * DEG);

/**
 * Brings `V`, the way bone `i` points, no further round than it bends at one joint from how it rests on what bears it: past that its skin
 * folds up like paper. Whether it had to. Where it bends further of itself, with no ground under either of them, it may (2027-01-01: Hastur's
 * rags, flung out through the air, were held to less than they swung, each from where the one before had been held, and flicked right over).
 */
function unfold(l: Lying, i: number, borne: Turn): boolean {
  const o = i * 3;
  const { x, y, z } = V;
  const u = l.up[i] * 4;
  pointed([l.free[u], l.free[u + 1], l.free[u + 2], l.free[u + 3]], l.dir, o);
  const most = Math.min(BENDS, V.x * x + V.y * y + V.z * z); // (the cosine of it)
  pointed(borne, l.dir, o);
  const [ux, uy, uz] = [V.x, V.y, V.z];
  const dot = ux * x + uy * y + uz * z;
  const [ox, oy, oz] = [x - ux * dot, y - uy * dot, z - uz * dot];
  const n = Math.hypot(ox, oy, oz);
  const past = dot < most - 1e-6 && n > 1e-4;
  const across = Math.sqrt(Math.max(0, 1 - most * most)) / (n || 1);
  if (!past) [V.x, V.y, V.z] = [x, y, z];
  else [V.x, V.y, V.z] = [ux * most + ox * across, uy * most + oy * across, uz * most + oz * across];
  return past;
}

/** Raises `V` to the level `least` the ground has it at (the sine of it). Whether it had to. */
function down(l: Lying, i: number, least: number, dt: number): boolean {
  if (V.y >= least) return false;
  // it falls over the way it goes, and the more it has to, the more the way the link before it does
  const [o, u] = [i * 3, l.up[i] * 3];
  const by = l.first[i] ? 0 : LIES.follows * Math.min(1, least - V.y);
  const [fx, fz] = by ? [V.x + l.way[u] * by, V.z + l.way[u + 2] * by] : [V.x, V.z];
  let to = Math.atan2(fx, fz);
  const flat = Math.sqrt(1 - least * least);
  if (dt >= 0) { // (its end drags on the ground: the straighter down it hangs, the less there is to bring that round from where it lay)
    const pulls = Math.min(1, Math.hypot(V.x, V.z) / Math.max(1e-4, flat));
    const was = Math.atan2(l.way[o], l.way[o + 2]);
    let off = was - to;
    off -= 2 * Math.PI * Math.round(off / (2 * Math.PI));
    const w = (LIES.swings * pulls) / Math.max(1e-3, 1 - pulls);
    const e = Math.exp(-w * dt);
    const by = (l.round[i] + w * off) * dt;
    to += (off + by) * e;
    l.round[i] = (l.round[i] - w * by) * e;
  }
  [V.x, V.y, V.z] = [Math.sin(to) * flat, least, Math.cos(to) * flat];
  return true;
}

/** A link that lies where it lay while the one before it is drawn round, bent as far as it goes at that joint, is drawn round after it: `V`, as high as it is. (Till 2026-12-28 Shub-Niggurath's ropes were folded back on themselves as she turned.) */
function drawnRound(borne: Turn, dir: Float32Array, o: number): void {
  const { x, y, z } = V;
  pointed(borne, dir, o);
  const [ux, uy, uz] = [V.x, V.y, V.z];
  [V.x, V.y, V.z] = [x, y, z];
  if (ux * x + uy * y + uz * z >= BENDS) return;
  const [level, flat] = [Math.hypot(ux, uz), Math.hypot(x, z)];
  if (level < 1e-3 || flat < 1e-3) return;
  const to = Math.atan2(ux, uz);
  let off = Math.atan2(x, z) - to;
  off -= 2 * Math.PI * Math.round(off / (2 * Math.PI));
  const most = Math.acos(Math.min(1, Math.max(-1, (BENDS - uy * y) / (level * flat))));
  if (Math.abs(off) <= most) return;
  const at = to + Math.sign(off) * most;
  [V.x, V.z] = [Math.sin(at) * flat, Math.cos(at) * flat];
}

/** What the ground makes of it comes on and goes off again in a moment and not at once: `V`, which would have pointed the way (ux, uy, uz), and no lower than `least`. */
function eased(l: Lying, o: number, ux: number, uy: number, uz: number, least: number, dt: number): void {
  const { off, goes } = l;
  const e = Math.exp(-LIES.eases * dt);
  const to = [V.x - ux, V.y - uy, V.z - uz];
  for (const c of [0, 1, 2]) {
    const far = off[o + c] - to[c];
    const by = (goes[o + c] + LIES.eases * far) * dt;
    off[o + c] = to[c] + (far + by) * e;
    goes[o + c] = (goes[o + c] - LIES.eases * by) * e;
  }
  const [x, y, z] = [ux + off[o], uy + off[o + 1], uz + off[o + 2]];
  const n = Math.hypot(x, y, z);
  if (n < 0.2) return; // (from the one way to the very other: there is no way between)
  [V.x, V.y, V.z] = [x / n, y / n, z / n];
  atLeast(least);
}

/** `V`, no lower than `least`. */
function atLeast(least: number): void {
  if (V.y >= least) return;
  const flat = Math.hypot(V.x, V.z);
  if (flat < 1e-4) return;
  const on = Math.sqrt(1 - least * least) / flat;
  [V.x, V.y, V.z] = [V.x * on, least, V.z * on];
}

const between = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): number => Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by + az * bz)));

/**
 * What lies held on the ground while the limb behind it goes on round is bent ever further to one side, and past straight back it is on a
 * sudden bent as far to the other: `V` comes over to that from how it was last drawn, and no faster than so far more than it goes of itself
 * (the way (ux, uy, uz), and before that `was`). (Till 2027-01-01 the end of a rope of Shub-Niggurath's flew over in one picture as she turned.)
 */
function goesOver(l: Lying, o: number, ux: number, uy: number, uz: number, least: number, dt: number): void {
  const { way, was } = l;
  const [ax, ay, az] = [way[o], way[o + 1], way[o + 2]];
  const far = between(ax, ay, az, V.x, V.y, V.z);
  const most = LIES.turns * dt + between(was[o], was[o + 1], was[o + 2], ux, uy, uz);
  if (far <= most) return;
  const over = Math.sin(far);
  if (over < 0.05) { // (straight back: round over the ground, and not up over itself)
    const [s, c] = [Math.sin(most), Math.cos(most)];
    [V.x, V.y, V.z] = [ax * c + az * s, ay, az * c - ax * s];
  } else {
    const [a, b] = [Math.sin(far - most) / over, Math.sin(most) / over];
    [V.x, V.y, V.z] = [ax * a + V.x * b, ay * a + V.y * b, az * a + V.z * b];
  }
  atLeast(least);
}
