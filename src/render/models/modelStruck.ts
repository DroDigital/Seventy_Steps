/**
 * A living foe struck (docs/IMPACT.md §2): the blow is laid through the skeleton over whatever clip plays. At the part it met, and at each
 * joint inward from there as far as the hips, it turns what hangs on the joint by as much as its leverage about that joint gives
 * against the weight of what hangs there, each joint a little later than the last, each on its own spring. What stands over a wound in the
 * trunk closes toward it: the body doubles up about a blow to the belly. What hangs from the trunk (arms, wings, a tail, a jaw) stays
 * where it was a moment and swings after. The whole body is carried off its line as well, and the legs are bent again so that the feet
 * stay where the clip has them: struck in a leg, it drops on that leg. No joint goes past what that creature's joint can do.
 * What each part weighs, how it hangs and how far it goes is the plan of its fall (render/physics/dollPlan.ts). Pure: no Three.js.
 */

import { JOLT } from '../../data/joltTuning';
import type { DollBone, DollPlan } from '../physics/dollPlan';
import { conj, log, mul, norm, quatAt, rotate, type Q, type V } from '../physics/turns';
import type { CreatureModel } from './modelFormat';
import { copyPose, createPose, type Pose } from './modelPose';

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const times = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const size = (a: V): number => Math.hypot(a[0], a[1], a[2]);
/** `w`, never quite as long as `most`: a blow twice as hard is always more, and never without end. */
const soft = (w: V, most: number): V => times(w, most / (most + size(w)));
const turnBy = (v: V): Q => {
  const a = size(v);
  const s = a > 1e-6 ? Math.sin(a / 2) / a : 0.5;
  return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)];
};
/** The least turn from direction `a` to direction `b`. */
const onto = (a: V, b: V): Q => {
  const [la, lb] = [size(a) || 1, size(b) || 1];
  const c = cross(a, b);
  return norm([c[0] / (la * lb), c[1] / (la * lb), c[2] / (la * lb), 1 + dot(a, b) / (la * lb)]);
};

/** One of a limb's joints: what it hangs from, and the bone at the far end of what it carries. */
interface Hung { bone: number; from: number; tip: number }
/** What a model's body is to a blow. */
export interface Frame_ {
  plan: DollPlan;
  legs: number[][]; // each from hip to foot
  inward: Map<number, number[]>; // by bone: the joints a blow runs through on its way in, the struck one's first
  column: number[]; // the trunk's joints from the hips up to the head's
  foot: number; // the body all of them stand on
  limbs: Hung[][]; // what hangs from the trunk and does not bear it, each from its root outward
  joints: Map<number, DollBone & { from: number }>; // how far each goes, against the bone it hangs from
  weight: (bone: number) => { mass: number; bones: number[] };
  stiff: ReadonlySet<number>; // what carries a leg that does not bend: turned, it would drag that foot along
}

/**
 * The legs as each stands by itself. Two that leave one bone (both forelegs the breastbone, a fish's two flukes its tail) would each turn it for its own foot and pull the other's from under it: so each begins where it is alone, and a
 * shared line long enough to bend is a leg of its own, by which what hangs from its end stays. And one the doll has no foot for (too light to be a body) goes on to the foot the skeleton has.
 */
function ownLegs(model: CreatureModel, legs: readonly number[][], known: ReadonlySet<number>): number[][] {
  const made: number[][] = [];
  const many = (b: number): number => legs.reduce((n, l) => n + (l.includes(b) ? 1 : 0), 0);
  const stems = new Set<number>();
  const y = (b: number): number => model.bones[b].at[1];
  for (const leg of legs) {
    const shared = leg.filter((b) => many(b) > 1);
    if (shared.length > 2) {
      const end = shared[shared.length - 1];
      if (!stems.has(end)) made.push(shared);
      stems.add(end);
      continue;
    }
    const line = leg.slice(shared.length);
    while (line.length) {
      const last = line[line.length - 1];
      const below = model.bones.flatMap((b, i) => (b.parent === last ? [i] : [])).sort((p, q) => y(p) - y(q))[0];
      if (below === undefined || y(last) < STANDS * y(line[0]) || y(below) > 0.7 * y(last)) break;
      line.push(below);
    }
    for (let up = line.length ? model.bones[line[0]].parent : -1; up >= 0 && !known.has(up); up = model.bones[up].parent) { // (a thigh the doll has no body for)
      if (many(up) || Math.hypot(...model.bones[up].at.map((x, k) => x - model.bones[line[0]].at[k])) < 0.05 * y(up)) continue;
      line.unshift(up);
    }
    if (line.length === 2) line.splice(1, 0, ...kneeOf(model, line[0], line[1]));
    if (line.length >= 2) made.push(line);
  }
  return made;
}
/** The joint the skeleton has between two of a leg's and the doll has not (one rod cannot bend): the one farthest from both, or none. */
function kneeOf(model: CreatureModel, hip: number, foot: number): number[] {
  const gap = (a: number, b: number): number => Math.hypot(...model.bones[a].at.map((x, k) => x - model.bones[b].at[k]));
  const far = (b: number): number => Math.min(gap(b, hip), gap(b, foot));
  const between: number[] = [];
  for (let b = model.bones[foot].parent; b >= 0 && b !== hip; b = model.bones[b].parent) between.push(b);
  const knee = between.sort((a, b) => far(b) - far(a))[0];
  return knee !== undefined && far(knee) > 0.15 * gap(hip, foot) ? [knee] : [];
}
/** A leg's joint stands on the ground below this share of its hip's height. */
const STANDS = 0.3;

/** How many bodies stand between one and the root. */
const depth = (bodies: DollPlan['bodies'], i: number): number => (bodies[i].parent < 0 ? 0 : 1 + depth(bodies, bodies[i].parent));

const frames = new WeakMap<CreatureModel, Frame_>();
export function frameOf(model: CreatureModel, plan: DollPlan): Frame_ {
  const known = frames.get(model);
  if (known) return known;
  const { bodies, ride } = plan;
  const legs: number[][] = [];
  const carries = new Set<number>(); // the bodies the legs hang from, up to the root: turned, they would take the feet with them
  bodies.forEach((b, i) => {
    if (!b.leg || bodies.some((c) => c.parent === i && c.leg)) return;
    const line: number[] = [];
    let k = i;
    for (; k >= 0 && bodies[k].leg; k = bodies[k].parent) line.unshift(bodies[k].bone);
    if (line.length >= 2) legs.push(line);
    for (; k >= 0; k = bodies[k].parent) carries.add(k);
  });
  const own = ownLegs(model, legs, new Set(bodies.map((b) => b.bone)));
  const inward = new Map<number, number[]>();
  bodies.forEach((b, i) => {
    const line: number[] = [];
    for (let k = i; k >= 0 && !carries.has(k) && !bodies[k].leg; k = bodies[k].parent) line.push(bodies[k].bone);
    inward.set(b.bone, line);
  });
  const head = plan.spine.filter((i) => !bodies.some((b, k) => b.parent === i && plan.spine.includes(k))).sort((x, y) => depth(bodies, y) - depth(bodies, x))[0] ?? plan.trunk;
  const column: number[] = [];
  let foot = head;
  for (let k = head; k >= 0; k = bodies[k].parent) {
    foot = k;
    if (carries.has(k)) break;
    column.unshift(k);
  }
  const limbs = bodies.flatMap((b, i) => (b.leg || carries.has(i) || column.includes(i) || (!column.includes(b.parent) && !carries.has(b.parent)) ? [] : [limbOf(model, plan, i)]));
  const weights = new Map<number, { mass: number; bones: number[] }>();
  const weight = (bone: number): { mass: number; bones: number[] } => {
    let w = weights.get(bone);
    if (!w) {
      const hangs = bodies.filter((_, i) => { for (let k = i; k >= 0; k = bodies[k].parent) if (bodies[k].bone === bone) return true; return false; });
      weights.set(bone, (w = { mass: hangs.reduce((s, b) => s + b.mass, 0), bones: hangs.map((b) => b.bone) }));
    }
    return w;
  };
  const made: Frame_ = {
    plan, legs: own, stiff: new Set(own.filter((l) => l.length < 3).flatMap((l) => above(l[0]))), inward, column: column.map((k) => bodies[k].bone), foot: bodies[foot].bone, limbs, weight,
    joints: new Map(bodies.filter((b) => b.parent >= 0 && hangs(b.bone, bodies[b.parent].bone)).map((b) => [b.bone, { ...b, from: bodies[b.parent].bone }])),
  };
  frames.set(model, made);
  return made;

  /** Whether the skeleton carries bone `b` by bone `top`: the doll's bodies of Yig hang from his coil, and his hips, whose the coil is, have no joint of it to go by. */
  function hangs(b: number, top: number): boolean {
    return above(b).includes(top);
  }
  function above(b: number): number[] {
    const line: number[] = [];
    for (let k = model.bones[b].parent; k >= 0; k = model.bones[k].parent) line.push(k);
    return line;
  }

  /** The limb whose root is body `i`, its joints from there outward. */
  function limbOf(of: CreatureModel, { bodies: all }: DollPlan, i: number): Hung[] {
    const line = [i];
    for (let k = 0; k < line.length; k++) all.forEach((b, c) => { if (b.parent === line[k]) line.push(c); });
    return line.map((k) => {
      const at = of.bones[all[k].bone].at;
      const gap = (b: number): number => Math.hypot(of.bones[b].at[0] - at[0], of.bones[b].at[1] - at[1], of.bones[b].at[2] - at[2]);
      const ends = of.bones.map((_, b) => b).filter((b) => ride[b] === k || all.some((c) => c.bone === b && c.parent === k)); // (what rides on it, and the next joints)
      return { bone: all[k].bone, from: all[all[k].parent].bone, tip: ends.reduce((a, b) => (gap(b) > gap(a) ? b : a), all[k].bone) };
    });
  }
}

/** What a creature's own clip of being struck (`hurt_*`) still says beside a blow laid through it: `share` of it in the trunk and the legs, all of it in the bones that are `whole`. */
export interface Beside { share: number; whole: Uint8Array }
export function besideClip(f: Frame_, model: CreatureModel, scale: number): Beside {
  const whole = new Uint8Array(model.bones.length).fill(1);
  const bent = (from: number): void => { for (let b = from; b >= 0; b = model.bones[b].parent) whole[b] = 0; };
  bent(f.column[f.column.length - 1] ?? f.foot);
  for (const leg of f.legs) bent(leg[leg.length - 1]);
  const felt = Math.min(1, Math.sqrt(JOLT.clipWhole / (f.plan.mass * scale ** 3)));
  return { share: 1 - (1 - JOLT.clip) * felt, whole };
}

type Gives = 'part' | 'trunk' | 'loose';
interface Spring { x: V; v: V; gives: Gives; due: { in: number; add: V }[] }
const SPRINGS: Readonly<Record<Gives, { stiff: number; damp: number }>> = { part: JOLT.spring, trunk: JOLT.trunkSpring, loose: JOLT.loose.spring };

/** How a body is moving under the blows that have landed on it. All of it in the body's own frame, at the model's size. */
export interface Struck { joints: Map<number, Spring>; rock: { x: V; v: V }; live: boolean }
export const createStruck = (): Struck => ({ joints: new Map(), rock: { x: [0, 0, 0], v: [0, 0, 0] }, live: false });

/** A blow as a body has it, in its own frame and at the model's size: at `at`, along `dir`, from the side `from` (level), `push` newton-seconds of it. */
export interface Jolt { bone: number; at: V; dir: V; from: V; push: number }

/**
 * Lays a blow on it. `wp`: the places of the joints in its frame, three numbers a bone. `scale`: how large it stands. `aloft`: it hangs in the air, and nothing holds it.
 */
export function jolt(s: Struck, f: Frame_, blow: Jolt, wp: Float32Array, scale: number, aloft = false): void {
  const place = (b: number): V => [wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]];
  const { at, dir, from } = blow;
  const its = f.plan.bodies[f.plan.ride[blow.bone]];
  const line = f.inward.get(its.bone) ?? [];
  const mass = f.plan.mass * scale ** 3;
  const tall = f.plan.height / 1.8;
  const felt = (blow.push + JOLT.wince * Math.min(1, mass / JOLT.man)) * (mass / JOLT.man) ** JOLT.heft;
  const speed = felt / mass; // m/s it gives the whole of the body
  const [low, neck] = [place(f.foot), place(f.column[f.column.length - 1] ?? f.foot)];
  const long = size(sub(neck, low));
  const up: V = long > 1e-3 ? times(sub(neck, low), 1 / long) : [0, 1, 0];
  const trunk = new Map<number, V>(); // what each joint of the trunk is thrown at, in all
  const turn = (b: number, w: V, later: number, gives: Gives): void => {
    let j = s.joints.get(b);
    if (!j) s.joints.set(b, (j = { x: [0, 0, 0], v: [0, 0, 0], gives, due: [] }));
    j.due.push({ in: later, add: w });
    if (f.column.includes(b)) trunk.set(b, add(trunk.get(b) ?? [0, 0, 0], w));
  };

  // the blow's own leverage, from the part it met inward
  line.forEach((b, k) => {
    const joint = place(b);
    const ofTrunk = f.column.includes(b);
    const { bones, mass: hangs } = f.weight(b);
    let inertia = hangs * (0.06 * f.plan.height) ** 2;
    for (const o of bones) inertia += (hangs / bones.length) * size(sub(place(o), joint)) ** 2;
    const share = line.length > 1 ? k / (line.length - 1) : ofTrunk ? 1 : 0;
    const gain = JOLT.gain.tip + (JOLT.gain.trunk - JOLT.gain.tip) * share;
    let w = times(cross(sub(at, joint), dir), (felt * gain) / (inertia * scale ** 4)); // (weight goes by the cube of its size, a length by its size, and an inertia so by the fifth; the lever by one)
    if (ofTrunk) w = add(w, up, dot(w, up) * (JOLT.twist - 1));
    turn(b, soft(w, JOLT.most.tip + (JOLT.most.trunk - JOLT.most.tip) * share), k * JOLT.later, k > 0 ? 'trunk' : 'part');
  });

  // struck in the trunk (or in the hips, which no joint of this turns), it closes about the place
  if ((f.column.includes(its.bone) || (!line.length && !its.leg)) && long > 1e-3) {
    const along = (p: V): number => dot(sub(p, low), up) / long;
    const wound = along(at);
    const lean = Math.hypot(up[0], up[2]);
    const about = add(cross(up, from), lean > 0.05 ? [up[2] / lean, 0, -up[0] / lean] : [0, 0, 0], dot(up, from)); // (across the trunk it closes toward the blow; along it, on one that stoops or goes on all fours, its head goes down before a blow and up from one behind)
    const w = soft(times(about, (speed * JOLT.fold.gain) / (tall * scale * Math.max(1, size(about)))), JOLT.fold.most);
    let first = -1;
    f.column.forEach((b, k) => {
      const over = Math.min(1, Math.max(0, (along(place(b)) - wound) / JOLT.fold.over + 0.5));
      if (over <= 0) return;
      if (first < 0) first = k;
      turn(b, times(w, over * (k === f.column.length - 1 && k > 0 ? JOLT.fold.head : 1)), (k - first) * JOLT.later, 'trunk');
    });
  }

  // the whole of it is carried off its line, or drops on the leg that is struck
  const rock = times(soft([dir[0], Math.min(0, dir[1]), dir[2]].map((x) => x * speed * JOLT.rock.gain * (aloft ? JOLT.rock.aloft : 1)) as V, JOLT.rock.most * Math.min(1.4, tall)), 1 / scale);
  if (its.leg && !aloft) rock[1] -= (JOLT.buckle * Math.min(1.4, tall) * Math.tanh((blow.push * 80) / (45 * mass))) / scale;
  s.rock.v = add(s.rock.v, rock);

  // and what hangs from it stays where it was, and comes after
  for (const limb of f.limbs) if (!limb.some((h) => h.bone === its.bone)) trail(limb, rock);
  s.live = true;

  /** Each joint of a limb as a rod's end that is pulled away: the far end lags. */
  function trail(limb: readonly Hung[], carried: V): void {
    const root = place(limb[0].bone);
    let [spin, go]: [V, V] = [[0, 0, 0], carried];
    const under = f.column.indexOf(limb[0].from);
    for (let k = 0; k <= under; k++) {
      const w = trunk.get(f.column[k]);
      if (!w) continue;
      spin = add(spin, w);
      go = add(go, cross(w, sub(root, place(f.column[k]))));
    }
    if (size(spin) + size(go) < 0.02) return;
    const moves = new Map<number, { spin: V; at: V; go: V }>();
    limb.forEach((h, k) => {
      const above = moves.get(h.from) ?? { spin, at: root, go };
      const joint = place(h.bone);
      const pulled = add(above.go, cross(above.spin, sub(joint, above.at)));
      const rod = sub(place(h.tip), joint);
      const free = size(rod) > 0.03 * f.plan.height ? times(cross(rod, pulled), -1.5 / dot(rod, rod)) : above.spin; // (how a rod swings whose end is jerked away)
      const w = soft(times(sub(free, above.spin), JOLT.loose.share), JOLT.loose.most);
      turn(h.bone, w, k * JOLT.loose.later, 'loose');
      moves.set(h.bone, { spin: add(above.spin, w), at: joint, go: pulled });
    });
  }
}

/** Steps it by `dt` seconds. */
export function stepStruck(s: Struck, dt: number): void {
  if (!s.live) return;
  let moves = 0;
  for (let left = Math.min(dt, 0.25); left > 1e-6; left -= 1 / 120) {
    const h = Math.min(left, 1 / 120);
    for (const j of s.joints.values()) {
      for (let i = j.due.length - 1; i >= 0; i--) if ((j.due[i].in -= h) <= 0) j.v = add(j.v, j.due.splice(i, 1)[0].add);
      const { stiff, damp } = SPRINGS[j.gives];
      for (let k = 0; k < 3; k++) {
        j.v[k] += (-stiff * j.x[k] - damp * j.v[k]) * h;
        j.x[k] += j.v[k] * h;
      }
    }
    for (let k = 0; k < 3; k++) {
      s.rock.v[k] += (-JOLT.rock.stiff * s.rock.x[k] - JOLT.rock.damp * s.rock.v[k]) * h;
      s.rock.x[k] += s.rock.v[k] * h;
    }
  }
  for (const [b, j] of s.joints) {
    const now = size(j.x) + 0.05 * size(j.v) + j.due.length;
    if (now < 1e-3) s.joints.delete(b);
    moves += now;
  }
  moves += size(s.rock.x) + 0.05 * size(s.rock.v);
  if (moves < 1e-3) Object.assign(s, createStruck());
}

const laid = new Map<CreatureModel, { pose: Pose; wq: Q[]; wp: V[]; nq: Q[]; np: V[] }>();

/** The pose with the blows laid over it. `stands`: it is on its feet, which stay where the pose has them. */
export function layStruck(s: Struck, f: Frame_, model: CreatureModel, pose: Pose, stands: boolean): Pose {
  if (!s.live) return pose;
  const n = model.bones.length;
  let w = laid.get(model);
  if (!w) laid.set(model, (w = { pose: createPose(n), wq: Array(n), wp: Array(n), nq: Array(n), np: Array(n) }));
  const { pose: out, wq, wp, nq, np } = w;
  copyPose(pose, out);
  const from = (i: number): V => {
    const [b, p] = [model.bones[i], model.bones[i].parent];
    const a = p < 0 ? [0, 0, 0] : model.bones[p].at;
    return [b.at[0] - a[0] + pose.pos[i * 3], b.at[1] - a[1] + pose.pos[i * 3 + 1], b.at[2] - a[2] + pose.pos[i * 3 + 2]];
  };
  for (let i = 0; i < n; i++) { // as the pose has it, and as the blow leaves it
    const p = model.bones[i].parent;
    const own = quatAt(pose.rot, i * 4);
    wq[i] = p < 0 ? own : mul(wq[p], own);
    wp[i] = p < 0 ? from(i) : add(wp[p], rotate(wq[p], from(i)));
    const j = s.joints.get(i);
    const kept = p < 0 ? own : mul(nq[p], own);
    nq[i] = j ? within(f, i, norm(mul(turnBy(j.x), kept)), wq, nq) : kept;
    np[i] = p < 0 ? add(from(i), s.rock.x) : add(np[p], rotate(nq[p], from(i)));
    if (j) out.rot.set(norm(p < 0 ? nq[i] : mul(conj(nq[p]), nq[i])), i * 4);
  }
  const gone = stands ? borne(s.rock.x, f.legs, wp, np) : 1; // (every root of it is carried alike)
  if (gone < 1) for (let i = 0; i < n; i++) np[i] = add(np[i], s.rock.x, gone - 1);
  for (let i = 0; i < n; i++) if (model.bones[i].parent < 0) for (let k = 0; k < 3; k++) out.pos[i * 3 + k] += s.rock.x[k] * gone;
  if (stands) for (const leg of f.legs) stand(leg, model, wq, wp, nq, np, out);
  return out;
}

/** How far a leg goes, whose joints stand at `wp`: a little less than straight, or as far as the pose itself has it. */
function reachOf(leg: readonly number[], wp: readonly V[]): number {
  let long = 0;
  for (let i = 1; i < leg.length; i++) long += size(sub(wp[leg[i]], wp[leg[i - 1]]));
  return Math.max(long * JOLT.tight, size(sub(wp[leg[leg.length - 1]], wp[leg[0]])));
}

/** How much of `rock` (0..1) the legs let the body go, with every foot where it stands: what a foot would be drawn along for, the body does not do. */
function borne(rock: V, legs: readonly number[][], wp: readonly V[], np: readonly V[]): number {
  let most = 1;
  const r = dot(rock, rock);
  if (r < 1e-12) return most;
  for (const leg of legs) {
    if (leg.length < 3) return 0; // (a peg: it does not bend)
    const from = sub(sub(np[leg[0]], rock), wp[leg[leg.length - 1]]); // from the foot to where the hip is without it
    const reach = reachOf(leg, wp);
    const along = dot(from, rock);
    const over = dot(from, from) - reach * reach;
    // |from + k rock| = reach, its farther crossing; a hip that is out of reach already is brought no further off
    const root = along * along - r * over;
    const k = over > 0 ? (along < 0 ? 1 : 0) : (-along + Math.sqrt(Math.max(0, root))) / r;
    most = Math.min(most, Math.max(0, k));
  }
  return most;
}

/** The turn `q` of bone `b`, no further than its joint goes (or than the pose itself has it). */
function within(f: Frame_, b: number, q: Q, wq: readonly Q[], nq: readonly Q[]): Q {
  const j = f.joints.get(b);
  if (!j) return q;
  const [back, mid] = [conj(j.axes), conj(j.mean)];
  const about = (up: Q, own: Q): V => rotate(back, log(mul(mid, mul(conj(up), own))));
  const [now, had] = [about(nq[j.from], q), about(wq[j.from], wq[b])];
  const kept = now.map((x, k) => Math.min(Math.max(j.high[k] - JOLT.past, 0, had[k]), Math.max(Math.min(j.low[k] + JOLT.past, 0, had[k]), x))) as V;
  return size(sub(kept, now)) < 1e-4 ? q : norm(mul(nq[j.from], mul(j.mean, turnBy(rotate(j.axes, kept)))));
}

/** Bends a leg again so that its foot is where it was. */
function stand(leg: readonly number[], model: CreatureModel, wq: readonly Q[], wp: readonly V[], nq: Q[], np: V[], out: Pose): void {
  const last = leg.length - 1;
  const spans = leg.slice(1).map((b, i) => size(sub(wp[b], wp[leg[i]])));
  const reach = reachOf(leg, wp);
  const at = leg.map((b) => np[b]);
  const [hip, foot] = [at[0], wp[leg[last]]];
  const far = size(sub(foot, hip));
  const goal = far > reach ? add(hip, sub(foot, hip), reach / far) : foot; // (further than the leg is long: it is drawn after it a little)
  for (let pass = 0; pass < JOLT.solve && (pass < 3 || size(sub(at[last], goal)) > 1e-3 * far); pass++) {
    at[last] = goal;
    for (let i = last - 1; i >= 0; i--) at[i] = add(at[i + 1], sub(at[i], at[i + 1]), spans[i] / (size(sub(at[i], at[i + 1])) || 1));
    at[0] = hip;
    for (let i = 1; i <= last; i++) at[i] = add(at[i - 1], sub(at[i], at[i - 1]), spans[i - 1] / (size(sub(at[i], at[i - 1])) || 1));
  }
  leg.forEach((b, i) => {
    const turned = i === last ? wq[b] : norm(mul(onto(sub(wp[leg[i + 1]], wp[b]), sub(at[i + 1], at[i])), wq[b])); // (the foot keeps its sole to the ground)
    // the bones between this one and the leg's next (a twist, a guard) go stiffly with it: only its own turn is told
    const p = model.bones[b].parent;
    const up = i > 0 && p !== leg[i - 1] ? upTurn(model, p, leg[i - 1], nq[leg[i - 1]], out) : p < 0 ? ([0, 0, 0, 1] as Q) : nq[p];
    nq[b] = turned;
    out.rot.set(norm(mul(conj(up), turned)), b * 4);
  });
}

/** The world turn of bone `b`, which hangs from `top` (turned `q`), as the pose has what lies between. */
function upTurn(model: CreatureModel, b: number, top: number, q: Q, pose: Pose): Q {
  return b === top ? q : mul(upTurn(model, model.bones[b].parent, top, q, pose), quatAt(pose.rot, b * 4));
}
