/**
 * A creature's body as the parts it falls in (docs/IMPACT.md §1): which of its bones are bodies of their own (those with a capsule
 * of some weight; the rest ride on what they grow from), what each weighs, how they hang together, and how far each joint goes, which is learned from the
 * creature itself: every clip it has is read, and a joint's own axes and range are what it was ever seen to do, and a little
 * over. Made once a model. Pure: no Three.js, no physics.
 */

import { DOLL } from '../../data/dollTuning';
import type { CreatureModel } from '../models/modelFormat';
import { createPose, sampleClip } from '../models/modelPose';
import { conj, fromAxes, log, mul, norm, principal, quatAt, rotate, type Q, type V } from './turns';

export interface DollCapsule { a: V; b: V; r: number } // in the rest pose, metres
export interface DollBone {
  bone: number;
  parent: number; // the body it hangs from, by its place; -1 for the root
  mass: number; // kg, at the model's own size
  capsules: DollCapsule[];
  mean: Q; // the middle of its joint's range: its turn against its parent's
  axes: Q; // its joint's own axes, the widest first, in the frame of that middle
  low: V; // radians about each
  high: V;
  leg: boolean; // it is of a limb the body stands on
}
export interface DollPlan {
  bodies: DollBone[];
  ride: Int16Array; // by bone: the body it goes with
  trunk: number; // the one in the middle of all the rest (`middleOf`)
  spine: number[]; // the trunk, what it hangs from, its head and what bears that: as long as any of these stands, it is not down
  mass: number;
  height: number; // the model's
  passes: ReadonlySet<number>; // pairs (i * 64 + j, i < j) that may pass through one another: neighbours, and what lies in itself at rest
}

/**
 * What each bone's flesh weighs: the space all the capsules fill together, each point of it given to the one it lies deepest in (they lie
 * far into one another, and by their own volumes a ghoul would weigh what ten do).
 */
function* weigh(of: ReadonlyMap<number, DollCapsule[]>): Generator<void, Map<number, number>> {
  const all = [...of].flatMap(([bone, list]) => list.map((c) => ({ bone, c })));
  const [lo, hi]: [V, V] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (const { c } of all) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], c.a[k] - c.r, c.b[k] - c.r);
    hi[k] = Math.max(hi[k], c.a[k] + c.r, c.b[k] + c.r);
  }
  const cell = Math.cbrt(((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2])) / CELLS);
  const mass = new Map([...of.keys()].map((b) => [b, 0]));
  /** The bone whose flesh the point (x, y, z) is, or -1. */
  const at = (x: number, y: number, z: number): number => {
    let [deep, owner] = [0, -1];
    for (const { bone, c } of all) {
      const [dx, dy, dz] = [c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]];
      const span = dx * dx + dy * dy + dz * dz;
      const t = span > 1e-9 ? Math.min(1, Math.max(0, ((x - c.a[0]) * dx + (y - c.a[1]) * dy + (z - c.a[2]) * dz) / span)) : 0;
      const [ex, ey, ez] = [x - c.a[0] - dx * t, y - c.a[1] - dy * t, z - c.a[2] - dz * t];
      const into = 1 - (ex * ex + ey * ey + ez * ez) / (c.r * c.r);
      if (into > deep) [deep, owner] = [into, bone];
    }
    return owner;
  };
  for (let x = lo[0] + cell / 2; x < hi[0]; x += cell) for (let y = lo[1] + cell / 2; y < hi[1]; y += cell) {
    for (let z = lo[2] + cell / 2; z < hi[2]; z += cell) {
      const owner = at(x, y, z);
      if (owner >= 0) mass.set(owner, mass.get(owner)! + DOLL.density * cell ** 3);
    }
    yield;
  }
  return mass;
}
const CELLS = 5000; // points a body is weighed by

/** How near two segments come (a rough walk along both: these are short). */
function between(p: DollCapsule, q: DollCapsule): number {
  let best = Infinity;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
    const at = (c: DollCapsule, k: number, t: number): number => c.a[k] + (c.b[k] - c.a[k]) * t;
    best = Math.min(best, Math.hypot(at(p, 0, i / 6) - at(q, 0, j / 6), at(p, 1, i / 6) - at(q, 1, j / 6), at(p, 2, i / 6) - at(q, 2, j / 6)));
  }
  return best;
}

const plans = new WeakMap<CreatureModel, DollPlan | null>();
const making = new Map<CreatureModel, Generator<void, DollPlan | null>>();
/** The plan of `model`, or null for one that has no body to fall (fewer than two parts of any weight). */
export function dollPlan(model: CreatureModel): DollPlan | null {
  let p = plans.get(model);
  while (p === undefined) {
    planAhead(model);
    further(model);
    p = plans.get(model);
  }
  return p;
}

/** Has the plan of `model` made a little at a time (`planOn`): some 50 to 100 ms of work, which would be felt if it were all done at the blow that first kills one. */
export function planAhead(model: CreatureModel): void {
  if (!plans.has(model) && !making.has(model)) making.set(model, make(model));
}
/** The plan of `model` if it is made. */
export const planned = (model: CreatureModel): DollPlan | null | undefined => plans.get(model);
/** Works at the plans asked for, for `ms` milliseconds. */
export function planOn(ms: number): void {
  const until = performance.now() + ms;
  for (const model of making.keys()) while (making.has(model)) {
    further(model);
    if (performance.now() > until) return;
  }
}
function further(model: CreatureModel): void {
  const step = making.get(model)!.next();
  if (!step.done) return;
  making.delete(model);
  plans.set(model, step.value);
}

function* make(model: CreatureModel): Generator<void, DollPlan | null> {
  const n = model.bones.length;
  const of = new Map<number, DollCapsule[]>();
  const cloth = new Set(model.drapes.flatMap((d) => d.columns.flat()));
  for (const part of model.parts) if (part.name !== 'rags') for (const c of part.capsules) {
    if (cloth.has(c[0])) continue; // (a robe hangs on what is in it: modelDrape.ts)
    const list = of.get(c[0]) ?? [];
    list.push({ a: [c[1], c[2], c[3]], b: [c[4], c[5], c[6]], r: c[7] });
    of.set(c[0], list);
  }
  if (of.size < 2) return null;
  const mass = yield* weigh(of);
  // (the capsules are what takes a blow and stand off the flesh by as much as each creature's maker thought fair: what they weigh is brought most of the way to what a body so tall weighs)
  const sum = [...mass.values()].reduce((s, m) => s + m, 0);
  for (const [b, m] of mass) mass.set(b, m * ((DOLL.tall * model.height ** 3) / sum) ** 0.75);
  const all = [...mass.values()].reduce((s, m) => s + m, 0);
  const heavy = [...mass].filter(([, m]) => m >= DOLL.least * all).sort((a, b) => b[1] - a[1]).slice(0, DOLL.most).map(([b]) => b).sort((a, b) => a - b);
  if (heavy.length < 2) return null;
  const place = new Int16Array(n).fill(-1);
  heavy.forEach((b, i) => (place[b] = i));
  const up = (bone: number): number => { // the body a bone hangs from
    for (let b = model.bones[bone].parent; b >= 0; b = model.bones[b].parent) if (place[b] >= 0) return place[b];
    return -1;
  };
  const roots = heavy.filter((b) => up(b) < 0);
  const root = place[roots.reduce((a, b) => (mass.get(b)! > mass.get(a)! ? b : a))];
  const ride = new Int16Array(n);
  for (let b = 0; b < n; b++) ride[b] = place[b] >= 0 ? place[b] : up(b) >= 0 ? up(b) : root;
  const bodies = heavy.map((bone, i): DollBone => ({
    bone, parent: i === root ? -1 : up(bone) >= 0 ? up(bone) : root, mass: mass.get(bone)!, capsules: of.get(bone)!,
    mean: [0, 0, 0, 1], axes: [0, 0, 0, 1], low: [0, 0, 0], high: [0, 0, 0], leg: false,
  }));
  for (const [bone, m] of mass) if (place[bone] < 0) bodies[ride[bone]].mass += m; // (what rides on it weighs on it)
  // From the tips inward each part is given weight enough to bear what hangs from it, then outward enough to be borne; all of it weighs what it did.
  const order = [...bodies.keys()].sort((a, b) => depth(bodies, a) - depth(bodies, b));
  const weighed = bodies.reduce((s, b) => s + b.mass, 0);
  for (const i of [...order].reverse()) bodies[i].mass = Math.max(bodies[i].mass, DOLL.bears * bodies.reduce((s, b) => s + (b.parent === i ? b.mass : 0), 0));
  for (const i of order) if (bodies[i].parent >= 0) bodies[i].mass = Math.max(bodies[i].mass, bodies[bodies[i].parent].mass / DOLL.ratio);
  const now = bodies.reduce((s, b) => s + b.mass, 0);
  for (const b of bodies) b.mass *= weighed / now;
  // the limbs it stands on: from what touches the ground at rest up to the trunk's own child
  const trunk = middleOf(bodies);
  const line = new Set<number>();
  for (let i = trunk; i >= 0; i = bodies[i].parent) line.add(i);
  const low = (b: DollBone): number => Math.min(...b.capsules.map((c) => Math.min(c.a[1], c.b[1]) - c.r));
  const floor = Math.min(...bodies.map(low));
  bodies.forEach((b, i) => {
    if (low(b) > floor + 0.1 * model.height) return;
    for (let k = i; k >= 0 && !line.has(k); k = bodies[k].parent) bodies[k].leg = true;
  });
  const spine = new Set(line);
  const head = HEADS.map((name) => model.anchors.find((a) => a.name === name)).find((a) => a !== undefined);
  for (let i = head ? ride[head.bone] : -1; i >= 0; i = bodies[i].parent) spine.add(i);
  yield* learn(model, bodies);
  const passes = new Set<number>();
  for (let i = 0; i < bodies.length; i++) {
    yield;
    for (let j = i + 1; j < bodies.length; j++) {
      const [p, q] = [bodies[i], bodies[j]];
      const kin = p.parent === j || q.parent === i || (p.parent === q.parent && p.parent >= 0);
      if (kin || p.capsules.some((a) => q.capsules.some((b) => between(a, b) < (a.r + b.r) * 1.05))) passes.add(i * 64 + j);
    }
  }
  return { bodies, ride, trunk, spine: [...spine], height: model.height, mass: bodies.reduce((s, b) => s + b.mass, 0), passes };
}

/**
 * The body the rest hangs about: the heaviest of those without which what is left falls into pieces none of which is most of it. (The
 * heaviest part of all is some creatures' head, a wing's sail, a corpse's thigh.)
 */
function middleOf(bodies: readonly DollBone[]): number {
  const all = bodies.reduce((s, b) => s + b.mass, 0);
  const below = bodies.map((b) => b.mass); // it and all that hangs from it
  for (const i of [...bodies.keys()].sort((a, b) => depth(bodies, b) - depth(bodies, a))) if (bodies[i].parent >= 0) below[bodies[i].parent] += below[i];
  const left = bodies.map((_, i) => Math.max(all - below[i], ...bodies.map((b, k) => (b.parent === i ? below[k] : 0))) / all);
  const most = Math.max(MOST, Math.min(...left));
  return [...bodies.keys()].filter((i) => left[i] <= most).reduce((a, b) => (bodies[b].mass > bodies[a].mass ? b : a));
}
const MOST = 0.6; // of a body's weight, in one piece, that is most of it
const HEADS = ['crown', 'crownTop', 'brow', 'eyeL', 'eye', 'eyes', 'face', 'breathe', 'mouth']; // the anchors its maker sets on a creature's head

const depth = (bodies: readonly DollBone[], i: number): number => (bodies[i].parent < 0 ? 0 : 1 + depth(bodies, bodies[i].parent));

/** Reads every clip and lays down each joint's middle, axes and range. */
function* learn(model: CreatureModel, bodies: DollBone[]): Generator<void, void> {
  const clips = [...model.clips.values()];
  const frames = clips.reduce((s, c) => s + c.frames + 1, 0);
  const step = Math.max(1, frames / DOLL.joint.samples);
  const pose = createPose(model.bones.length);
  const seen: Q[][] = bodies.map(() => []);
  const wq: Q[] = model.bones.map(() => [0, 0, 0, 1]);
  for (const clip of clips) for (let f = 0; f <= clip.frames; f += step) {
    yield;
    sampleClip(clip, f, pose);
    model.bones.forEach((b, i) => (wq[i] = b.parent < 0 ? quatAt(pose.rot, i * 4) : mul(wq[b.parent], quatAt(pose.rot, i * 4))));
    bodies.forEach((b, i) => { if (b.parent >= 0) seen[i].push(norm(mul(conj(wq[bodies[b.parent].bone]), wq[b.bone]))); });
  }
  bodies.forEach((b, i) => {
    const all = seen[i];
    if (!all.length) return;
    const sum: Q = [0, 0, 0, 0];
    for (const q of all) {
      const s = q[0] * all[0][0] + q[1] * all[0][1] + q[2] * all[0][2] + q[3] * all[0][3] < 0 ? -1 : 1;
      for (let k = 0; k < 4; k++) sum[k] += q[k] * s;
    }
    b.mean = norm(sum);
    const turns = all.map((q) => log(mul(conj(b.mean), q)));
    const m: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    for (const [x, y, z] of turns) { m[0] += x * x; m[1] += x * y; m[2] += x * z; m[3] += y * y; m[4] += y * z; m[5] += z * z; }
    b.axes = m[0] + m[3] + m[5] < 1e-9 ? [0, 0, 0, 1] : fromAxes(...principal(m));
    const back = conj(b.axes);
    const own = turns.map((t) => rotate(back, t));
    const seenTo = [0, 1, 2].map((k): [number, number] => { // (the outermost hundredth is a clip's flourish, not a joint's range)
      const along = own.map((t) => t[k]).sort((x, y) => x - y);
      return [along[Math.round(0.01 * (along.length - 1))], along[Math.round(0.99 * (along.length - 1))]];
    });
    const { spill, least, widest, turn } = DOLL.joint;
    const knee = b.leg && bodies[b.parent].leg;
    const ball = !knee && turn.swings.every((s, k) => seenTo[k][1] - seenTo[k][0] > s);
    seenTo.forEach(([lo, hi], k) => {
      const past = k === 2 && ball ? turn.spill : spill;
      b.low[k] = Math.max(-widest, Math.min(lo - past, -least));
      b.high[k] = Math.min(widest, Math.max(hi + past, least));
    });
  });
}

/** The body a cut takes that takes the bones `below`: the topmost of those among them; undefined if none of them is a body of its own. */
export function cutAt(plan: DollPlan, below: ReadonlySet<number>): DollBone | undefined {
  return plan.bodies.find((b) => below.has(b.bone) && (b.parent < 0 || !below.has(plan.bodies[b.parent].bone)));
}
/** What share of the whole body's weight hangs from there. */
export const shareOf = (plan: DollPlan, below: ReadonlySet<number>): number => plan.bodies.reduce((s, b) => s + (below.has(b.bone) ? b.mass : 0), 0) / plan.mass;
