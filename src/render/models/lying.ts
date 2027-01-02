/**
 * What comes down to the ground lies on it (docs/BOSS_MOTION.md; 2026-12-28): the tail of one that sits down, a rope let fall, the end of
 * a tendril. Till then such a limb went on through the floor. Each link of it is raised about its own joint until its far end lies as high
 * as the thickness of it holds it; one that comes down steeply from above is laid over in a bow before it gets there, and is folded at no
 * joint like a hook. The ground is as high as the feet its body stands on. Pure numbers, no Three.js.
 */

import { LIES } from '../../data/motion/motionTuning';
import { hangsOn } from './hangsOn';
import type { CreatureModel } from './modelFormat';

const DEG = Math.PI / 180;

export interface Lying {
  tall: number; // how high its body is, metres
  on: Uint8Array; // which bones are of such a limb...
  first: Uint8Array; // ...and which is the first of its limb
  dir: Float32Array; // which way each one's link goes on from its joint at rest, a unit vector
  long: Float32Array; // how long that link is, metres
  over: Float32Array; // how high over the ground its far end lies on it
  up: Int16Array; // what bears it
  root: Int16Array; // the first bone of its limb
  reach: Float32Array; // how long the limb is from there to its end, metres
  under: Uint8Array; // whether it has gone down into the ground with its body, or comes up out of it...
  sunk: Float32Array; // ...and how far it is there as its clip has it
  kept: Uint8Array; // whether it was kept from going as it would when it was last drawn: 1 bent no further, 2 on the ground
  way: Float32Array; // which way it was drawn then, in the world
  round: Float32Array; // how fast its end was coming round on the ground then, radians a second
  was: Float32Array; // which way it would have pointed then with no ground under it...
  goes: Float32Array; // ...and how fast it went from that, up and round: the sine of it and radians a second
  free: Float32Array; // and how it would be turned with no ground under it: what it bears goes on from that (a tail raised at its root does not stand up)
}

const known = new WeakMap<CreatureModel, Map<string, Omit<Lying, 'kept' | 'way' | 'round' | 'was' | 'goes' | 'free' | 'sunk' | 'under'>>>();

/** How far the skin of bone `b` goes down from the line of its link, `way` from its joint at rest: all but the tenth of it that goes furthest, metres. */
function hangsBelow(model: CreatureModel, b: number, way: readonly number[]): number {
  const skin = model.lods[0];
  if (!skin) return 0;
  const { pos, weights } = skin;
  const { at } = model.bones[b];
  const long2 = way[0] ** 2 + way[1] ** 2 + way[2] ** 2 || 1;
  const down: number[] = [];
  for (const v of hangsOn(model).get(b) ?? []) {
    if (Math.max(weights[v * 4], weights[v * 4 + 1], weights[v * 4 + 2], weights[v * 4 + 3]) < 128) continue; // (what hangs as much on its neighbours is theirs too)
    const [x, y, z] = [pos[v * 3] - at[0], pos[v * 3 + 1] - at[1], pos[v * 3 + 2] - at[2]];
    down.push((way[1] * (x * way[0] + y * way[1] + z * way[2])) / long2 - y);
  }
  return down.length ? down.sort((p, q) => p - q)[Math.floor(0.9 * (down.length - 1))] : 0;
}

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
      // (a fin or a keel under it is no part of any volume, and lies on the ground before the rest of it does)
      const lies0 = Math.max(LIES.least * height, LIES.sinks * (thick[next[i] >= 0 ? next[i] : i] || thick[i] || (up >= 0 ? thick[up] : 0)), LIES.keel * hangsBelow(model, next[i] >= 0 ? next[i] : i, way));
      over[i] = Math.min(lies0, Math.max(LIES.least * height, from[1] + way[1])); // (never higher than it lies at rest)
    }
    const up = Int16Array.from(bones, (b) => b.parent);
    const root = Int16Array.from(bones, (_, i) => i);
    for (let i = 0; i < n; i++) if (on[i] && !first[i]) root[i] = root[up[i]];
    const reach = long.slice();
    for (let i = n - 1; i >= 0; i--) if (next[i] >= 0) reach[i] += reach[next[i]];
    had.set(lies.source, (set = { tall: height, on, first, dir, long, over, up, root, reach }));
  }
  return { ...set, kept: new Uint8Array(n), way: new Float32Array(n * 3), round: new Float32Array(n), was: new Float32Array(n * 3), goes: new Float32Array(n * 2), free: new Float32Array(n * 4), sunk: new Float32Array(n), under: new Uint8Array(n) };
}

/** How far below the level a link `long` metres long points whose joint is `high` over where it is to lie, straight to the ground or up again to it: the sine of it. */
const straight = (high: number, long: number): number => Math.max(-LIES.rises, Math.min(1, high / long));

/** And how far it may, that comes down to it in a bow. */
export function steepest(high: number, long: number): number {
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
  const bends = l.first[i] ? BENDS : bendable(l, i);
  const least = -steepest(over, long);
  const sunk = sinks(l, i, high, scale, least, dt);
  l.kept[i] = long < 1e-6 ? 0 : (!l.first[i] && unfold(borne, dir, o, bends) ? 1 : 0) + (down(l, i, least, dt) ? 2 : 0);
  if (l.kept[i] < 2) l.round[i] = 0;
  const drawn = !swings && !l.first[i]; // (after the one before it)
  if (drawn && l.kept[i]) drawnRound(borne, dir, o, bends);
  if (dt >= 0) eased(l, i, ux, uy, uz, -straight(over, long), dt, swings);
  // (each of them swept round at its own pace, the one would be folded back flat upon the other; and under one that comes down steeply there is the ground)
  if (drawn && unfold(borne, dir, o, Math.min(bends, FOLDS))) raised(-straight(high + LIES.gives * l.tall * scale, long));
  if (sunk) astray(ux, uy, uz, sunk);
  l.was[o] = ux;
  l.was[o + 1] = uy;
  l.was[o + 2] = uz;
  const [x, y, z] = [V.x, V.y, V.z];
  way[o] = x;
  way[o + 1] = y;
  way[o + 2] = z;
  // carried by what bears it, with the twist its clip gives it about its own length, and turned from there by the least that brings it to lie so:
  // it is not wrung. (From how its clip turns it there is no least turn to the other side: till 2027-01-01 a tip that curled that way was spun round.)
  const [lx, ly, lz, lw] = twist(own, dir, o);
  const [px, py, pz, pw] = borne;
  const qx = pw * lx + px * lw + py * lz - pz * ly;
  const qy = pw * ly - px * lz + py * lw + pz * lx;
  const qz = pw * lz + px * ly - py * lx + pz * lw;
  const qw = pw * lw - px * lx - py * ly - pz * lz;
  return led([qx, qy, qz, qw], dir, o, x, y, z) ?? free;
}

/**
 * How far bone `i` is still down in the ground, 0 to 1. One whose whole limb is further down than it is long has gone under with its body, and
 * hangs there as its clip has it till it comes up again; once the limb begins in the open it is let down on the
 * ground as it gets clear of that (`least`), or is drawn out. (Till 2027-01-01 Cthulhu's feelers stood up like weeds on his face under the sea, and came out of it before him.)
 */
function sinks(l: Lying, i: number, high: number, scale: number, least: number, dt: number): number {
  const { sunk } = l;
  const root = l.root[i];
  const under = l.first[i] ? high < (l.under[i] ? 0 : -l.reach[i] * scale) : l.under[root] === 1;
  l.under[i] = under ? 1 : 0;
  if (under) sunk[i] = 1; // (at once: so deep down it is seen by nobody)
  else if (sunk[i]) sunk[i] = dt < 0 || V.y >= least || sunk[i] < 1e-3 ? 0 : sunk[i] * Math.exp((-LIES.hauls * dt) / Math.sqrt(l.reach[root] * scale));
  return sunk[i];
}

/** How much of the turn is about what lies along `dir` at `o`. */
const TWIST: [number, number, number, number] = [0, 0, 0, 1];
function twist([x, y, z, w]: Turn, dir: Float32Array, o: number): Turn {
  const along = x * dir[o] + y * dir[o + 1] + z * dir[o + 2];
  const n = Math.hypot(along, w);
  const by = n < 1e-4 ? 0 : along / n;
  TWIST[0] = dir[o] * by;
  TWIST[1] = dir[o + 1] * by;
  TWIST[2] = dir[o + 2] * by;
  TWIST[3] = n < 1e-4 ? 1 : w / n;
  return TWIST;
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
const FOLDS = Math.cos(LIES.folds * DEG);

/** The cosine of how far the joint of bone `i` may be bent: as far as any bends, or as it is of itself with no ground under either link (it curls, or is flung out through the air: `V`), if that is further. */
function bendable(l: Lying, i: number): number {
  const { x, y, z } = V;
  const u = l.up[i] * 4;
  pointed([l.free[u], l.free[u + 1], l.free[u + 2], l.free[u + 3]], l.dir, i * 3);
  const own = V.x * x + V.y * y + V.z * z;
  [V.x, V.y, V.z] = [x, y, z];
  return Math.min(BENDS, own);
}

/** Brings `V` no further round than it bends at one joint (`bends`) from how it rests on what bears it: past that its skin folds up like paper. Whether it had to. */
function unfold(borne: Turn, dir: Float32Array, o: number, bends: number): boolean {
  const { x, y, z } = V;
  pointed(borne, dir, o);
  const [ux, uy, uz] = [V.x, V.y, V.z];
  const dot = ux * x + uy * y + uz * z;
  const [ox, oy, oz] = [x - ux * dot, y - uy * dot, z - uz * dot];
  const n = Math.hypot(ox, oy, oz);
  const past = dot < bends - 1e-4 && n > 1e-4;
  const by = Math.sqrt(1 - bends * bends) / n;
  [V.x, V.y, V.z] = past ? [ux * bends + ox * by, uy * bends + oy * by, uz * bends + oz * by] : [x, y, z];
  return past;
}

/** `V` brought up to the level `least` the way it goes over the ground. */
function raised(least: number): void {
  const flat = Math.hypot(V.x, V.z);
  if (V.y >= least || flat < 1e-4) return;
  const by = Math.sqrt(1 - least * least) / flat;
  [V.x, V.y, V.z] = [V.x * by, least, V.z * by];
}

/** `V` brought so far (`share`, 0 to 1) to (x, y, z). */
function astray(x: number, y: number, z: number, share: number): void {
  const [ax, ay, az] = [V.x + (x - V.x) * share, V.y + (y - V.y) * share, V.z + (z - V.z) * share];
  const n = Math.hypot(ax, ay, az);
  [V.x, V.y, V.z] = n < 1e-3 ? [x, y, z] : [ax / n, ay / n, az / n];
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
function drawnRound(borne: Turn, dir: Float32Array, o: number, bends: number): void {
  const { x, y, z } = V;
  pointed(borne, dir, o);
  const [ux, uy, uz] = [V.x, V.y, V.z];
  [V.x, V.y, V.z] = [x, y, z];
  if (ux * x + uy * y + uz * z >= bends) return;
  const [level, flat] = [Math.hypot(ux, uz), Math.hypot(x, z)];
  if (level < 1e-3 || flat < 1e-3) return;
  const to = Math.atan2(ux, uz);
  let off = Math.atan2(x, z) - to;
  off -= 2 * Math.PI * Math.round(off / (2 * Math.PI));
  const most = Math.acos(Math.min(1, Math.max(-1, (bends - uy * y) / (level * flat))));
  if (Math.abs(off) <= most) return;
  const at = to + Math.sign(off) * most;
  [V.x, V.z] = [Math.sin(at) * flat, Math.cos(at) * flat];
}

/** Into `C`: the direction at `o` of `v`, turned by the least that brings the direction at `o` of `from` to (x, y, z). */
const C: [number, number, number] = [0, 0, 0];
export function carriedOn(v: Float32Array, from: Float32Array, o: number, x: number, y: number, z: number): typeof C {
  const [ax, ay, az] = [from[o], from[o + 1], from[o + 2]];
  const [vx, vy, vz] = [v[o], v[o + 1], v[o + 2]];
  const far = 1 + ax * x + ay * y + az * z;
  if (far < 1e-3) [C[0], C[1], C[2]] = [vx, vy, vz]; // (straight back: there is no least turn)
  else {
    const [bx, by, bz] = [ax + x, ay + y, az + z]; // (turned half round about the line between the two, and half round about where it ends)
    const m = (bx * vx + by * vy + bz * vz) / far;
    const [hx, hy, hz] = [bx * m - vx, by * m - vy, bz * m - vz];
    const n = 2 * (x * hx + y * hy + z * hz);
    [C[0], C[1], C[2]] = [x * n - hx, y * n - hy, z * n - hz];
  }
  return C;
}

/**
 * What the ground makes of it comes on and goes off again in a moment and not at once: `V`, where it is to be, that would have pointed the way
 * (ux, uy, uz) and may be no lower than `least`. From where it was, carried on by as much as it moves of itself, it goes up or down, and round
 * over the ground, each by itself: never through the ground from the one side of it to the other, and no faster than such a thing is swept
 * round. (Till 2026-12-31 it went there straight, and a lash that hung down over the place it had lain on was thrown right over in one frame.)
 * What hangs loose (`swings`) has its own weight to ease it (modelPose.ts): it is only kept from being thrown over.
 */
function eased(l: Lying, i: number, ux: number, uy: number, uz: number, least: number, dt: number, swings: boolean): void {
  const { goes } = l;
  const g = i * 2;
  const [toX, toY, toZ] = [V.x, V.y, V.z];
  const [x, y, z] = carriedOn(l.way, l.was, i * 3, ux, uy, uz);
  const to = Math.atan2(toX, toZ);
  let off = Math.atan2(x, z) - to;
  off -= 2 * Math.PI * Math.round(off / (2 * Math.PI));
  const e = swings ? 0 : Math.exp(-LIES.eases * dt);
  const up = Math.min(y, Math.max(toY, l.way[i * 3 + 1])) - toY; // (as what bears it comes down it would turn up, and lies where it lay: it is not carried on up off the ground by that)
  const rises = (goes[g] + LIES.eases * up) * dt;
  const high = Math.min(1, Math.max(-1, Math.max(least, toY + (up + rises) * e)));
  goes[g] = (goes[g] - LIES.eases * rises) * e;
  const flat = Math.sqrt(1 - high * high);
  const most = LIES.sweeps / Math.max(0.05, flat, Math.hypot(x, z)); // (the more upright it is, the less there is of it to bring round)
  const runs = (goes[g + 1] + LIES.eases * off) * dt;
  const left = off + Math.max(-most * dt, Math.min(most * dt, (off + runs) * e - off));
  goes[g + 1] = Math.max(-most, Math.min(most, (goes[g + 1] - LIES.eases * runs) * e));
  [V.x, V.y, V.z] = [Math.sin(to + left) * flat, high, Math.cos(to + left) * flat];
}
