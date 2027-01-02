/**
 * A severed limb with no bone in it (2026-12-22, Phase 17a; docs/creature_models/star_spawn.md). Every other piece falls stiff, as it was
 * held when it was cut (modelGore.ts); this one falls limp. It is a cord of its own joints that drops, lies down along the ground, and
 * then draws itself back to its body in pulls, its cut end before it and each joint going where the one before it went, until it is wound
 * up where the body lies; only then does it go. Its bones turn as the cord turns there, so the skin follows as it did on the living
 * body. Whose pieces do so, and how fast: `CREEPS` (data/gore.ts). Pure numbers, no Three.js.
 */

import type { CreatureModel } from './modelFormat';
import { partJoints } from './modelParts';
import { carryTexels, pointOn } from './modelPose';

export const LIMP = {
  hertz: 120, // steps of the cord a second
  passes: 10, // times a step it is drawn back to its lengths
  air: 0.6, // how much of its speed the air takes, a second
  grip: 10, // and the ground it lies on
  rises: 2.5, // metres a second it is brought up out of ground it was under (the uphill side of a slope), and no faster
  bend: 0.86, // two joints with one between them stay this share of their whole length apart: flesh curves, it does not fold
  tumble: 0.15, // the share of a stiff piece's tumble that whips through it
  topple: 1.2, // metres a second its middle goes over to the side it is thrown to: an arch held at both ends would stand
  lies: [0.45, 1.0] as const, // seconds after the cut it begins to draw itself back: once it is down, and at the latest
  pulls: 11, // radians a second of its pulls
  snake: [0.55, 5.5] as const, // how far its cut end swings off the way home, radians, and how fast, radians a second
  hump: [0.1, 1.1] as const, // the swell that runs down its length as it crawls: metres off the ground, and radians from one joint to the next
  follows: 14, // how closely a joint keeps to the way the one before it went, a second
  beside: 0.65, // metres from the middle of its body its cut end goes round
  wound: 1.2, // and within this its other end is home
  most: 4.2, // seconds after the cut it is let go wherever it has got to
  goes: 0.7, // seconds it takes to go
};

const GRAVITY = 9.8;

/** How a piece is thrown from its body: its speed, and the axis and the rate it turns over at. */
export interface Thrown { vel: readonly number[]; axis: readonly number[]; rate: number }

export interface Cord {
  of: Int16Array; // for each bone of the body, the joint of the cord it goes with
  at: Float64Array; // its joints, then its end: x, y, z, measured from the body's own place, as everything here is
  vel: Float64Array; // metres a second
  from: Float64Array; // where they were at the cut
  far: Float64Array; // how far each is from the next
  thick: Float64Array; // how far the middle of each lies above the ground
  way: Float64Array; // the way each bone points
  turn: Float64Array; // each bone's turn since the cut, a quaternion
  home: { x: number; z: number }; // the middle of its body
  path: number[]; // the ground its length lay on, x, y, z after x, y, z, from its end to its cut end, and on along the way that went
  age: number; // seconds since the cut
  lay: number; // its age when it began to draw itself back (Infinity: not yet)
  done: number; // and when it was home
}

const P = { x: 0, y: 0, z: 0 };

/** The bones of what hangs from `part`, from its joint to its end; null when they are not one line. */
function lineOf(model: CreatureModel, part: number): number[] | null {
  const joint = partJoints(model)[part];
  const held = joint.below.flatMap((p) => model.parts[p].bones);
  const line = [joint.bone];
  for (;;) {
    const next = held.filter((b) => model.bones[b].parent === line[line.length - 1]);
    if (next.length > 1) return null;
    if (next.length === 0) return line.length === held.length ? line : null;
    line.push(next[0]);
  }
}

/** What hangs from `part` as a cord, lying as the bones' matrices have it for a body at `place` drawn at `scale`, and thrown so; null if it is no one line of bones. `cut`: the bone of it a blade went through, and where (in the rest pose): it begins there, and may be the last hand's breadth of it. */
export function cordOf(model: CreatureModel, part: number, mats: Float32Array, place: readonly number[], scale: number, thrown: Thrown, cut?: { bone: number; at: readonly [number, number, number] }): Cord | null {
  const whole = lineOf(model, part);
  const line = whole && cut ? whole.slice(Math.max(0, whole.indexOf(cut.bone))) : whole;
  if (!line || line.length < (cut ? 1 : 3)) return null;
  const n = line.length;
  const at = new Float64Array((n + 1) * 3);
  const put = (i: number, bone: number, q: readonly [number, number, number]): void => {
    pointOn(mats, 0, bone, q, P);
    at.set([P.x - place[0], P.y - place[1], P.z - place[2]], i * 3);
  };
  line.forEach((b, i) => put(i, b, i === 0 && cut ? cut.at : model.bones[b].at));
  const capsules = new Map(partJoints(model)[part].below.flatMap((p) => model.parts[p].capsules).map((c) => [c[0], c] as const));
  put(n, line[n - 1], endOf(model, line, capsules.get(line[n - 1])));
  const of = new Int16Array(model.bones.length); // (a bone that is not its own goes with its cut end: the skin there is held by both)
  line.forEach((b, i) => (of[b] = i));
  const cord: Cord = {
    of, at, vel: new Float64Array(at.length), from: at.slice(), far: new Float64Array(n), way: new Float64Array(n * 3),
    thick: Float64Array.from({ length: n + 1 }, (_, i) => 0.8 * scale * (capsules.get(line[Math.min(i, n - 1)])?.[7] ?? 0.08)), // (it lies a little flattened)
    turn: Float64Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 1 : 0)),
    home: { x: 0, z: 0 }, path: [], age: 0, lay: Infinity, done: Infinity,
  };
  const [ax, ay, az] = thrown.axis.map((v) => v * thrown.rate * LIMP.tumble);
  const [ex, ez] = [at[n * 3] - at[0], at[n * 3 + 2] - at[2]];
  const side = ((ez * thrown.vel[0] - ex * thrown.vel[2] < 0 ? -1 : 1) * LIMP.topple) / Math.max(1e-6, Math.hypot(ex, ez));
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = [at[i * 3] - at[0], at[i * 3 + 1] - at[1], at[i * 3 + 2] - at[2]];
    const over = side * Math.sin((Math.PI * i) / n);
    cord.vel.set([thrown.vel[0] + ay * z - az * y + ez * over, thrown.vel[1] + az * x - ax * z, thrown.vel[2] + ax * y - ay * x - ex * over], i * 3);
    if (i < n) cord.far[i] = pointed(cord, i);
  }
  return cord;
}

/** Where the last bone of a line ends, in the rest pose: its capsule's far end, or as far on again as it is from the one before. */
function endOf(model: CreatureModel, line: readonly number[], capsule: readonly number[] | undefined): [number, number, number] {
  const end = line[line.length - 1];
  const [last, before] = [model.bones[end].at, model.bones[line[line.length - 2] ?? model.bones[end].parent].at];
  if (!capsule) return [2 * last[0] - before[0], 2 * last[1] - before[1], 2 * last[2] - before[2]];
  const ends = [capsule.slice(1, 4), capsule.slice(4, 7)] as [number, number, number][];
  const off = (q: readonly number[]): number => Math.hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]);
  return off(ends[0]) > off(ends[1]) ? ends[0] : ends[1];
}

/** The way bone `i` points now, kept in the cord's `way`; and its length. */
function pointed(c: Cord, i: number): number {
  const [x, y, z] = [c.at[i * 3 + 3] - c.at[i * 3], c.at[i * 3 + 4] - c.at[i * 3 + 1], c.at[i * 3 + 5] - c.at[i * 3 + 2]];
  const far = Math.max(1e-6, Math.hypot(x, y, z));
  c.way.set([x / far, y / far, z / far], i * 3);
  return far;
}

/** One step of `h` seconds of its cut end, on ground `y` high, toward its body, in pulls and swinging from side to side; beside it, round it. */
function lead(c: Cord, h: number, creep: number, y: number): void {
  const t = c.age - c.lay;
  const [dx, dz] = [c.home.x - c.at[0], c.home.z - c.at[2]];
  const off = Math.min(1, Math.max(0, (Math.hypot(dx, dz) - LIMP.beside) / LIMP.beside));
  const heading = Math.atan2(dx, dz) + off * LIMP.snake[0] * Math.sin(t * LIMP.snake[1]) + ((1 - off) * Math.PI) / 2;
  const go = creep * (1 - Math.cos(t * LIMP.pulls)) * h;
  c.at[0] += Math.sin(heading) * go;
  c.at[2] += Math.cos(heading) * go;
  const k = c.path.length - 3;
  if (Math.hypot(c.at[0] - c.path[k], c.at[2] - c.path[k + 2]) > 0.03) c.path.push(c.at[0], y, c.at[2]);
}

/** Every joint after its cut end (on ground `y` high) drawn to its own place along the way that went. */
function follow(c: Cord, h: number, y: number): void {
  const near = Math.min(1, LIMP.follows * h);
  let k = c.path.length - 3;
  let q = [c.at[0], y, c.at[2]];
  for (let i = 1; i < c.thick.length; i++) {
    for (let left = c.far[i - 1]; left > 0 && k >= 0;) {
      const way = q.map((v, a) => c.path[k + a] - v);
      const d = Math.hypot(...way);
      q = d > left ? q.map((v, a) => v + (way[a] * left) / d) : c.path.slice(k, k + 3);
      if (d <= left) k -= 3;
      left -= Math.min(left, d);
    }
    c.at[i * 3] += (q[0] - c.at[i * 3]) * near;
    c.at[i * 3 + 2] += (q[2] - c.at[i * 3 + 2]) * near;
  }
}

/** Joints `i` and `j` drawn to `far` from one another, or no nearer than that (`least`); a cut end that leads (`led`) gives nothing. */
function tie(c: Cord, i: number, j: number, far: number, least: boolean, led: boolean): void {
  const [a, b] = [i * 3, j * 3];
  const [x, y, z] = [c.at[b] - c.at[a], c.at[b + 1] - c.at[a + 1], c.at[b + 2] - c.at[a + 2]];
  const is = Math.max(1e-6, Math.hypot(x, y, z));
  if (least && is >= far) return;
  const k = (is - far) / is;
  const mine = led && i === 0 ? 0 : 0.5;
  for (const [o, share] of [[a, mine], [b, mine - 1]] as const) {
    c.at[o] += x * k * share;
    c.at[o + 1] += y * k * share;
    c.at[o + 2] += z * k * share;
  }
}

/** `dt` seconds of it: it falls and lies, and then draws itself back to `home` at `creep` metres a second. `ground`: how high the ground is there. */
export function stepCord(c: Cord, dt: number, ground: (x: number, z: number, y?: number) => number, creep: number): void {
  if (dt <= 0) return;
  const n = c.thick.length;
  const floor = Float64Array.from(c.thick, (r, i) => ground(c.at[i * 3], c.at[i * 3 + 2]) + r);
  const steps = Math.max(1, Math.round(dt * LIMP.hertz));
  const h = dt / steps;
  for (let s = 0; s < steps; s++) {
    c.age += h;
    const was = c.at.slice();
    const led = c.age > c.lay;
    for (let i = 0; i < n; i++) {
      const y = i * 3 + 1;
      const slow = Math.exp(-h * LIMP.air);
      const held = c.at[y] < floor[i] + 0.02 ? slow * Math.exp(-h * LIMP.grip) : slow;
      c.at[y - 1] += c.vel[y - 1] * held * h;
      c.at[y] += (c.vel[y] * slow - GRAVITY * h) * h;
      c.at[y + 1] += c.vel[y + 1] * held * h;
    }
    if (led) {
      [c.at[0], c.at[2]] = [was[0], was[2]];
      lead(c, h, creep, floor[0] - c.thick[0]);
      follow(c, h, floor[0] - c.thick[0]);
    }
    const least = floor.map((y, i) => Math.min(y + (led ? LIMP.hump[0] * Math.max(0, Math.sin((c.age - c.lay) * LIMP.pulls - i * LIMP.hump[1])) : 0), was[i * 3 + 1] + LIMP.rises * h));
    for (let k = 0; k < LIMP.passes; k++) {
      for (let i = 0; i < n - 1; i++) tie(c, i, i + 1, c.far[i], false, led);
      for (let i = 0; i < n - 2; i++) tie(c, i, i + 2, LIMP.bend * (c.far[i] + c.far[i + 1]), true, led);
      for (let i = 0; i < n; i++) c.at[i * 3 + 1] = Math.max(c.at[i * 3 + 1], least[i]);
    }
    for (let i = 0; i < c.at.length; i++) c.vel[i] = (c.at[i] - was[i]) / h;
    rest(c, floor, ground);
  }
  for (let i = 0; i < n - 1; i++) turned(c, i);
}

/** The ground its length lies on from its end to its cut end, drawn on past its end by as much as it is still bowed off the ground. */
function lying(c: Cord, ground: (x: number, z: number, y?: number) => number): number[] {
  const on = (x: number, z: number): number[] => [x, ground(x, z), z];
  const under = Array.from(c.thick, (_, i) => on(c.at[i * 3], c.at[i * 3 + 2])).reverse();
  const apart = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const bowed = c.far.reduce((sum, far) => sum + far, 0) - under.slice(1).reduce((sum, p, i) => sum + apart(p, under[i]), 0);
  const [end, cut] = [under[0], under[under.length - 1]];
  const out = Math.max(0, bowed) / Math.max(1e-6, apart(end, cut));
  return [on(end[0] + (end[0] - cut[0]) * out, end[2] + (end[2] - cut[2]) * out), ...under].flat();
}

/** Whether it is down, and so begins its way back; and whether it is home. */
function rest(c: Cord, floor: Float64Array, ground: (x: number, z: number, y?: number) => number): void {
  const n = c.thick.length;
  if (c.lay === Infinity) {
    let down = 0;
    for (let i = 0; i < n; i++) if (c.at[i * 3 + 1] < floor[i] + 0.06) down++;
    if (c.age < LIMP.lies[1] && (c.age < LIMP.lies[0] || down <= 0.8 * n)) return;
    c.lay = c.age;
    c.path = lying(c, ground);
  } else if (c.done === Infinity) {
    const end = Math.hypot(c.at[n * 3 - 3] - c.home.x, c.at[n * 3 - 1] - c.home.z);
    if (end < LIMP.wound || c.age > LIMP.most) c.done = c.age;
  }
}

/** Bone `i` turned from the way it pointed to the way it points now, by the shortest turn (so it never rolls of itself). */
function turned(c: Cord, i: number): void {
  const [ax, ay, az] = c.way.subarray(i * 3, i * 3 + 3);
  pointed(c, i);
  const [bx, by, bz] = c.way.subarray(i * 3, i * 3 + 3);
  let [x, y, z, w] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx, 1 + ax * bx + ay * by + az * bz];
  if (w < 1e-6) [x, y, z, w] = Math.abs(ax) < 0.9 ? [0, -az, ay, 0] : [-ay, ax, 0, 0]; // (straight back on itself in one picture: any way round)
  const [px, py, pz, pw] = c.turn.subarray(i * 4, i * 4 + 4);
  const q = [w * px + x * pw + y * pz - z * py, w * py - x * pz + y * pw + z * px, w * pz + x * py - y * px + z * pw, w * pw - x * px - y * py - z * pz];
  const long = Math.hypot(...q);
  c.turn.set(q.map((v) => v / long), i * 4);
}

/** How far it is gone, 0 to 1: not at all until it is home. */
export function cordGone(c: Cord): number {
  return Math.min(1, Math.max(0, (c.age - c.done) / LIMP.goes));
}

/** A row's bones (`rows` from `o`) as the cord has them, from the texels they had at the cut (`step` numbers a bone). */
export function layCord(c: Cord, texels: Float32Array, step: number, rows: Float32Array, o: number): void {
  c.of.forEach((i, b) => carryTexels(texels, b * step, step, rows, o + b * step, c.turn, c.from, c.at, i));
}
