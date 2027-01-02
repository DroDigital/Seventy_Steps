/**
 * Its hands about a wound (docs/BOSS_MOTION.md): the nearest hand that is free goes to the place and lies on it, palm to the flesh, as
 * long as it hurts; an arm that was struck itself is drawn in to the body, and the other goes to hold it. An arm that carries something
 * does not let it go. The arm is brought there as a leg is to its foot (limb.ts), the hand turned no further than a wrist goes. Pure
 * numbers, no Three.js.
 */

import { ANSWER, HANDS } from '../../../data/motion/woundTuning';
import type { CreatureModel, ModelClip, ModelPart } from '../modelFormat';
import type { Pose } from '../modelPose';
import { chase, smooth } from './drift';
import { bulkOf, elbowTo } from './elbow';
import { holdAt, type Hold } from './hold';
import { hingesOf, reach, twist, type Limb } from './limb';
import { underneath, type Rig } from './rig';
import { product, solveBone, turnedBy, turnOf, vectorOf, writeLocal, type Stand } from './stand';

const DEG = Math.PI / 180;
const [THUMB, DIGIT] = [/^(th|tb|dig0)/, /^(th|tb|f\d|ix|md|rg|pk|in|mi|ri|pi|dig\d)/];

interface Palm {
  middle: readonly [number, number, number]; // of the palm, from the wrist, as it is at rest
  along: readonly [number, number, number]; // the way its fingers point
  out: readonly [number, number, number]; // and the way it faces
}

/** Where a palm is and which way it faces, by its thumb and its fingers at rest (null: it has none). */
export function palmOf(model: CreatureModel, hand: number, side: 1 | -1): Palm | null {
  const at = model.bones[hand].at;
  const off = (b: number): [number, number, number] => [0, 1, 2].map((c) => model.bones[b].at[c] - at[c]) as [number, number, number];
  const digits = model.bones.flatMap((b, i) => (b.parent === hand && DIGIT.test(b.name) ? [i] : []));
  const thumb = digits.find((b) => THUMB.test(model.bones[b].name));
  const fingers = digits.filter((b) => b !== thumb);
  if (thumb === undefined || !fingers.length) return null;
  const sum = fingers.map(off).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  const middle = sum.map((v) => v / fingers.length) as [number, number, number];
  const long = Math.hypot(...middle);
  const along = middle.map((v) => v / (long || 1)) as [number, number, number];
  const t = off(thumb);
  const n = [along[1] * t[2] - along[2] * t[1], along[2] * t[0] - along[0] * t[2], along[0] * t[1] - along[1] * t[0]].map((v) => v * side);
  const wide = Math.hypot(n[0], n[1], n[2]);
  if (long < 1e-5 || wide < 1e-6) return null;
  return { middle: middle.map((v) => v * 0.62) as [number, number, number], along, out: [n[0] / wide, n[1] / wide, n[2] / wide] };
}

interface Knuckle { bone: number; from: number; long: number } // a joint of a finger: how far from the middle of the palm the last one is, and how long it is to the next, metres

interface Hand {
  limb: Limb;
  knuckles: readonly Knuckle[];
  long: number; // the arm, shoulder to wrist
  all: number; // and to the middle of its palm
  free: boolean;
  girdle: readonly number[]; // its shoulder (the collar bone and the blade), and all that this carries
  palm: Palm | null;
  on: number; // how far it is there, 0 to 1...
  v: number; // ...and how fast that changes
  much: number;
  waits: number; // seconds until it goes, and until it lets go
  stays: number;
  slow: number;
  elbow: [number, number]; // how far its elbow is swung round for it to hang, radians, and how fast that changes
  hinge: Float32Array; // and the way that was from the line between its shoulder and its wrist before it was swung, as the chest has it (nought: not known)
  roll: [number, number]; // how far its forearm is rolled for the palm to come to the place, radians, and how fast that changes
  turn: Float32Array; // and how its wrist is bent for it, a rotation vector, and how fast that changes
  to: Hold | null; // what it holds (null: it is drawn in to the body)
  round: number; // how far round the chest that faces
  beside: boolean; // the other hand lies on the very spot
  along: Float32Array; // the way its fingers lie on the flesh
  is: Float32Array; // where its wrist is, off the chest and as that is turned, and how fast it goes there
  from: Float32Array; // where it was, and how fast it went, when it was sent somewhere else from where it lay
  over: number; // how far it has gone over from there, 0 to 1 (1: it came from no other place)
}

/** The joints of the fingers of `hand`, the thumb's left out, each after the one that bears it. */
function knucklesOf(model: CreatureModel, hand: number, palm: Palm | null): Knuckle[] {
  if (!palm) return [];
  const span = (a: number, b: number): number => Math.hypot(...[0, 1, 2].map((c) => model.bones[a].at[c] - model.bones[b].at[c]));
  const all: Knuckle[] = [];
  for (const b of underneath(model, hand)) {
    const { name, parent } = model.bones[b];
    const on = all.find((k) => k.bone === parent);
    if (!on && (parent !== hand || !DIGIT.test(name) || THUMB.test(name))) continue;
    const next = model.bones.findIndex((n) => n.parent === b);
    const from = on ? on.long : 0.6 * span(b, hand); // (the palm's middle is that much short of the knuckle)
    all.push({ bone: b, from, long: next >= 0 ? span(next, b) : on ? on.long : 0.5 * span(b, hand) });
  }
  return all;
}

export interface Guard { hands: readonly Hand[]; hinges: readonly Float32Array[]; bulk: readonly ModelPart['capsules'][number][]; live: boolean; bears: Float32Array } // (`bears`: how far each lies on the ground with the body's weight on it, 0 to 1: that one is not free, hands.ts)

export function createGuard(model: CreatureModel, rig: Rig, clips: readonly ModelClip[]): Guard | null {
  const hands = rig.arms.map((a): Hand => {
    const palm = palmOf(model, a.hand, a.side);
    const bones = [a.hand];
    while (bones[0] !== a.upper && bones[0] >= 0) bones.unshift(model.bones[bones[0]].parent);
    const span = (i: number): number => Math.hypot(...[0, 1, 2].map((c) => model.bones[bones[i]].at[c] - model.bones[bones[i - 1]].at[c]));
    const long = bones.slice(1).reduce((sum, _, i) => sum + span(i + 1), 0);
    return {
      limb: { bones, knee: Math.max(1, bones.indexOf(a.fore)), below: underneath(model, a.hand), point: { bone: a.hand, at: model.bones[a.hand].at } },
      knuckles: knucklesOf(model, a.hand, palm),
      long, all: long + (palm ? Math.hypot(...palm.middle) : 0), free: a.swing >= HANDS.free, girdle: a.shoulder >= 0 ? [a.shoulder, ...underneath(model, a.shoulder)] : [], palm, on: 0, v: 0, much: 0, waits: 0, stays: 0, slow: 1, elbow: [0, 0], hinge: new Float32Array(3), roll: [0, 0], turn: new Float32Array(6), to: null, round: NaN, beside: false, along: new Float32Array(3), is: new Float32Array(6), from: new Float32Array(6), over: 1,
    };
  });
  if (!hands.some((h) => h.free && h.limb.bones[0] >= 0 && h.limb.bones.length >= 3)) return null;
  return { hands, hinges: hingesOf(model, hands.map((h) => h.limb), clips), bulk: bulkOf(model, rig), live: false, bears: new Float32Array(hands.length) };
}

const P = new Float32Array(3);

/**
 * Sends what hands may go to hold `to`, of a body as it stands in `stand`, struck on `side`. `struck`: which arm it is that was struck (-1: none),
 * `both`: it takes both hands; `behind`: it was struck there, where no hand comes; `slow`: the time it takes about it, against a man.
 */
export function sendHands(g: Guard, model: CreatureModel, rig: Rig, stand: Stand, to: Hold, side: number, struck: number, both: boolean, behind: boolean, much: number, slow: number): void {
  const { waits, stays } = ANSWER.hands;
  const go = (h: Hand, where: Hold | null, beside = false): void => {
    const about = h.on > 0.02; // (it is at another place already, and goes over from that to this one)
    if (about) h.from.set(h.is);
    Object.assign(h, { to: where, round: NaN, beside, much: Math.max(much, h.stays > 0 ? h.much : 0), waits: h.on > 0.2 ? 0 : (waits + (beside ? HANDS.later : 0)) * slow, stays: (waits + stays) * slow, slow, over: about ? 0 : 1 });
    g.live = true;
  };
  const cost = (h: Hand, k: number): number => {
    const s = h.limb.bones[0] * 3;
    holdAt(to, rig.arms[k].side, model, rig, stand, NaN, false, P, V);
    const far = Math.hypot(P[0] - stand.p[s], P[1] - stand.p[s + 1], P[2] - stand.p[s + 2]) / h.all;
    if (!h.free || k === struck || far > HANDS.reach[1] || g.bears[k] > 0.5) return Infinity;
    return Math.abs(far - 0.7) + (Math.sign(stand.p[s]) * side < 0 ? HANDS.across[to.region.of === 'head' ? 1 : 0] : 0);
  };
  if (struck >= 0 && g.hands[struck].free && g.bears[struck] <= 0.5) go(g.hands[struck], null);
  if (behind) return;
  const order = g.hands.map((h, k) => ({ h, c: cost(h, k) })).filter(({ c }) => c < Infinity).sort((a, b) => a.c - b.c);
  if (order.length) go(order[0].h, to);
  if (both && order.length > 1) go(order[1].h, to, true);
}

const [Q, L, T, V] = [new Float32Array(4), new Float32Array(4), new Float32Array(4), new Float32Array(3)];
const C: [number, number] = [0, 0];
const [WAS, NOW, OUT, GOES, LAY, FACE, REST] = [new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(4)];

/**
 * `to` set `on` of the way there from `from`, as a hand goes: round the shoulder (at `s` of `p`), nearer to it or further from it by and
 * by, never past it, and by the side `out` lies to (before the breast): the more so the further round it is.
 */
function swung(from: Float32Array, to: Float32Array, out: Float32Array, p: Float32Array, s: number, on: number): void {
  let [la, lb, dot] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const [a, b] = [from[c] - p[s + c], to[c] - p[s + c]];
    [la, lb, dot] = [la + a * a, lb + b * b, dot + a * b];
  }
  [la, lb] = [Math.sqrt(la) || 1, Math.sqrt(lb) || 1];
  const by = 2 * on * (1 - on) * (1 - dot / (la * lb)); // (nought where the two ways are one, the most where they are opposite)
  let n = 0;
  for (let c = 0; c < 3; c++) {
    to[c] = ((from[c] - p[s + c]) / la) * (1 - on) + ((to[c] - p[s + c]) / lb) * on + out[c] * by;
    n += to[c] * to[c];
  }
  const long = (la + (lb - la) * (1 - (1 - on) * (1 - on))) / (Math.sqrt(n) || 1); // (an elbow bends before the arm is swung)
  for (let c = 0; c < 3; c++) to[c] = p[s + c] + to[c] * long;
}

/** The turn that brings a palm's own two directions onto `along` and `out`, into `Q`. */
function facing(p: Palm, ax: number, ay: number, az: number, ox: number, oy: number, oz: number): void {
  const a = p.along;
  const dot = a[0] * p.out[0] + a[1] * p.out[1] + a[2] * p.out[2];
  let o = [p.out[0] - a[0] * dot, p.out[1] - a[1] * dot, p.out[2] - a[2] * dot];
  const n = Math.hypot(o[0], o[1], o[2]) || 1;
  o = o.map((v) => v / n);
  const third = (x: readonly number[], y: readonly number[]): number[] => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const [from, to] = [[a, o, third(a, o)], [[ax, ay, az], [ox, oy, oz], third([ax, ay, az], [ox, oy, oz])]];
  const m = (r: number, c: number): number => to[0][r] * from[0][c] + to[1][r] * from[1][c] + to[2][r] * from[2][c];
  const w = 1 + m(0, 0) + m(1, 1) + m(2, 2);
  if (w > 1e-3) Q.set([m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1), w]);
  else if (m(0, 0) >= m(1, 1) && m(0, 0) >= m(2, 2)) Q.set([1 + m(0, 0) - m(1, 1) - m(2, 2), m(0, 1) + m(1, 0), m(0, 2) + m(2, 0), m(2, 1) - m(1, 2)]);
  else if (m(1, 1) >= m(2, 2)) Q.set([m(0, 1) + m(1, 0), 1 - m(0, 0) + m(1, 1) - m(2, 2), m(1, 2) + m(2, 1), m(0, 2) - m(2, 0)]);
  else Q.set([m(0, 2) + m(2, 0), m(1, 2) + m(2, 1), 1 - m(0, 0) - m(1, 1) + m(2, 2), m(1, 0) - m(0, 1)]);
  const l = 1 / (Math.hypot(Q[0], Q[1], Q[2], Q[3]) || 1);
  for (let c = 0; c < 4; c++) Q[c] *= l;
}

/** Where hand `k` is on its way to where it is bound, `on` of it, its wrist off the place by `f`, into `GOES`. */
function wayOf(g: Guard, k: number, rig: Rig, stand: Stand, height: number, on: number, f: ArrayLike<number>): void {
  const h = g.hands[k];
  const s = h.limb.bones[0] * 3;
  const chest = Math.max(0, rig.chest);
  turnedBy(stand.q, chest * 4, [0, 0, 1], FACE);
  if (h.to) {
    const lies = HANDS.off * height;
    const wide = 0.3 * h.long * on * (1 - on); // (it comes to the place from without, not through the body)
    for (let c = 0; c < 3; c++) GOES[c] = NOW[c] + OUT[c] * lies - f[c];
    swung(WAS, GOES, FACE, stand.p, s, on);
    for (let c = 0; c < 3; c++) GOES[c] += OUT[c] * wide;
  } else for (let c = 0; c < 3; c++) GOES[c] = WAS[c] + (NOW[c] - WAS[c]) * on;
  if (h.over >= 1) return;
  // from where it lay before, round before the breast
  const u = smooth(h.over);
  const ran = HANDS.runs * (1 - Math.exp(-(h.over * HANDS.over) / HANDS.runs)) * h.slow; // (what way it had on it, it does not lose at once)
  const o = chest * 3;
  turnedBy(stand.q, chest * 4, [h.from[0] + h.from[3] * ran, h.from[1] + h.from[4] * ran, h.from[2] + h.from[5] * ran], LAY);
  for (let c = 0; c < 3; c++) LAY[c] += stand.p[o + c];
  const far = Math.hypot(GOES[0] - LAY[0], GOES[1] - LAY[1], GOES[2] - LAY[2]);
  swung(LAY, GOES, FACE, stand.p, s, u);
  for (let c = 0; c < 3; c++) GOES[c] += FACE[c] * Math.min(0.5 * h.long, far) * u * (1 - u);
}

/** The shoulder comes along with a hand that is `on` the way to its place: forward and in for one that goes across, up for one that goes to the head. */
function comesAlong(model: CreatureModel, pose: Pose, stand: Stand, { girdle, limb, long }: Hand, on: number): void {
  if (!girdle.length) return;
  const { p, q } = stand;
  const [c, s] = [girdle[0], limb.bones[0] * 3];
  const [ax, ay, az] = [p[s] - p[c * 3], p[s + 1] - p[c * 3 + 1], p[s + 2] - p[c * 3 + 2]];
  const span = Math.hypot(ax, ay, az);
  const far = Math.hypot(NOW[0] - p[s], NOW[1] - p[s + 1], NOW[2] - p[s + 2]) || 1;
  if (span < 1e-4) return;
  const k = (HANDS.girdle * long * on) / (far * span * span); // (square to the collar bone, as far as it goes)
  const [dx, dy, dz] = [(NOW[0] - p[s]) * k, (NOW[1] - p[s + 1]) * k, (NOW[2] - p[s + 2]) * k];
  turnOf(L, 0, ay * dz - az * dy, az * dx - ax * dz, ax * dy - ay * dx);
  product(q, c * 4, L[0], L[1], L[2], L[3], q[c * 4], q[c * 4 + 1], q[c * 4 + 2], q[c * 4 + 3]);
  writeLocal(model, pose, stand, c);
  for (let i = 1; i < girdle.length; i++) solveBone(model, pose, stand, girdle[i]);
}

const NONE = [0, 0, 0] as const;

/** Every hand that is about a wound brought there, `amount` of it. `stand` has the whole body as it is posed now, and is left true. */
export function layGuard(g: Guard, model: CreatureModel, rig: Rig, pose: Pose, stand: Stand, dt: number, amount: number): void {
  if (!g.live) return;
  const { p, q } = stand;
  const chest = Math.max(0, rig.chest);
  let any = false;
  // (the arm that was struck first: the other goes to it where it is drawn to)
  const order = g.hands.length === 2 && g.hands[1].to === null && (g.hands[1].stays > 0 || g.hands[1].on > 1e-3) ? [1, 0] : g.hands.map((_, k) => k);
  for (const k of order) {
    const h = g.hands[k];
    h.waits -= dt;
    h.stays -= dt;
    const sets = Math.min(1, -h.waits / (HANDS.sets * h.slow));
    const want = h.waits <= 0 && h.stays > 0 ? Math.max(Math.min(h.on, h.much), h.much * sets) : 0;
    const w = 3 / ((want > h.on ? ANSWER.hands.comes : ANSWER.hands.goes) * h.slow);
    const e = Math.exp(-w * dt);
    const off = h.on - want;
    const step = (h.v + w * off) * dt;
    [h.on, h.v] = [want + (off + step) * e, (h.v - w * step) * e];
    if (h.stays > 0 || h.on > 1e-3) any = true;
    let on = Math.min(1, Math.max(0, h.on));
    if (on < 1e-3 || amount < 1e-3) {
      for (const list of [h.elbow, h.hinge, h.roll, h.turn, h.along, h.is]) list.fill(0);
      h.over = 1;
      continue;
    }
    h.over = Math.min(1, h.over + dt / (HANDS.over * h.slow));
    const [s, a] = [h.limb.bones[0] * 3, h.limb.bones[h.limb.bones.length - 1]];
    const o = a * 3;
    WAS.set([p[o], p[o + 1], p[o + 2]]);
    REST.set(pose.rot.subarray(a * 4, a * 4 + 4));
    const hinge = g.hinges[k];
    if (h.to) {
      h.round = holdAt(h.to, rig.arms[k].side, model, rig, stand, h.round, h.beside, NOW, OUT);
      comesAlong(model, pose, stand, h, on * amount);
      const far = Math.hypot(NOW[0] - p[s], NOW[1] - p[s + 1], NOW[2] - p[s + 2]) / h.all;
      on *= Math.min(1, Math.max(0, (HANDS.reach[1] - far) / (HANDS.reach[1] - HANDS.reach[0])));
    } else { // drawn in, before the breast or the belly
      const [inward, down, ahead] = HANDS.drawn;
      turnedBy(q, chest * 4, [-rig.arms[k].side * inward * h.long, -down * h.long, ahead * h.long], NOW);
      for (let c = 0; c < 3; c++) NOW[c] += p[s + c];
    }
    const away = Math.max(on, 1 - smooth(h.over)) * amount;
    const bring = (f: ArrayLike<number>, turn: ArrayLike<number>): void => {
      wayOf(g, k, rig, stand, model.height, on, f);
      if (amount < 1) for (let c = 0; c < 3; c++) GOES[c] = WAS[c] + (GOES[c] - WAS[c]) * amount;
      reach(model, pose, stand, h.limb, hinge, GOES[0], GOES[1], GOES[2], turn, 0, HANDS.reach[0], 1 - away);
    };
    bring(NONE, follow(stand, h.limb));
    const quick = (HANDS.gathers * DEG) / h.slow;
    h.elbow[0] -= tipsOver(h, stand, chest);
    chase(h.elbow, h.elbow[0], h.elbow[1], elbowTo(model, g.bulk, stand, chest, h.limb, rig.arms[k].side, h.long, h.to ? OUT : null, h.elbow[0]) * away, quick, dt);
    twist(model, pose, stand, h.limb, h.elbow[0], Float32Array.from(follow(stand, h.limb)), 0);
    // the palm to the flesh, the fingers on from the forearm: the forearm rolls for it, and the wrist bends as far as a wrist does
    if (h.palm) {
      const own = follow(stand, h.limb);
      const [roll, bends] = h.to ? palmed(h, h.palm, stand, own) : [0, 0];
      chase(h.roll, h.roll[0], h.roll[1], roll * on * amount, quick, dt);
      for (let c = 0; c < 3; c++) {
        chase(C, h.turn[c], h.turn[c + 3], V[c] * bends * on * amount, quick, dt);
        [h.turn[c], h.turn[c + 3]] = C;
      }
      turnOf(L, 0, h.turn[0], h.turn[1], h.turn[2]);
      rolled(stand, h.limb, h.roll[0]);
      product(T, 0, Q[0], Q[1], Q[2], Q[3], own[0], own[1], own[2], own[3]);
      product(T, 0, L[0], L[1], L[2], L[3], T[0], T[1], T[2], T[3]);
      if (h.to) turnedBy(T, 0, h.palm.middle, V);
      if (h.to?.region.of === 'arm') for (let c = 0; c < 3; c++) V[c] *= HANDS.grips;
      bring(h.to ? V : NONE, T);
      // (half the roll is the forearm's own, from the elbow on)
      const f = h.limb.bones[h.limb.bones.length - 2];
      rolled(stand, h.limb, h.roll[0] * HANDS.half);
      product(q, f * 4, Q[0], Q[1], Q[2], Q[3], q[f * 4], q[f * 4 + 1], q[f * 4 + 2], q[f * 4 + 3]);
      writeLocal(model, pose, stand, f);
      writeLocal(model, pose, stand, a);
      if (h.to?.region.of === 'arm') closes(model, pose, stand, h, h.palm, h.to.round, smooth((on - HANDS.closes) / (1 - HANDS.closes)) * amount);
    }
    // where it is now, off the chest
    turnedBy([-q[chest * 4], -q[chest * 4 + 1], -q[chest * 4 + 2], q[chest * 4 + 3]], 0, [p[o] - p[chest * 3], p[o + 1] - p[chest * 3 + 1], p[o + 2] - p[chest * 3 + 2]], V);
    const went = h.along[0] || h.along[1] || h.along[2] || h.is[0] || h.is[1] || h.is[2] ? 1 / Math.max(1e-4, dt) : 0;
    for (let c = 0; c < 3; c++) [h.is[c], h.is[c + 3]] = [V[c], (V[c] - h.is[c]) * went];
  }
  if (!any) g.live = false;
}

/** The fingers of `h` closed round an arm `round` metres thick, `much` of it: laid flat across one they stood out past it, and the hand held nothing. */
function closes(model: CreatureModel, pose: Pose, stand: Stand, h: Hand, { along, out }: Palm, round: number, much: number): void {
  if (much < 1e-3) return;
  const [x, y, z] = [along[1] * out[2] - along[2] * out[1], along[2] * out[0] - along[0] * out[2], along[0] * out[1] - along[1] * out[0]];
  const n = 1 / (Math.hypot(x, y, z) || 1);
  for (const { bone, from, long } of h.knuckles) {
    const bends = Math.min(HANDS.shuts * DEG, (from + long) / (2 * round)) * n; // (a finger laid round a thing turns at each joint by what of the round of it lies between the middles of the two links)
    turnOf(L, 0, x * bends, y * bends, z * bends);
    const r = bone * 4;
    const same = L[0] * pose.rot[r] + L[1] * pose.rot[r + 1] + L[2] * pose.rot[r + 2] + L[3] * pose.rot[r + 3] < 0 ? -1 : 1;
    let long2 = 0;
    for (let c = 0; c < 4; c++) {
      pose.rot[r + c] += (L[c] * same - pose.rot[r + c]) * much;
      long2 += pose.rot[r + c] ** 2;
    }
    const by = 1 / Math.sqrt(long2);
    for (let c = 0; c < 4; c++) pose.rot[r + c] *= by;
  }
  for (const b of h.limb.below) solveBone(model, pose, stand, b);
}

/**
 * How far round (radians) the elbow of `h` was put over by the bare reach of its arm since the picture before, where that is more than an arm
 * turns in one: as the hand goes home by way of its own shoulder the other side of the arm is the nearer one from one picture to the next,
 * and the elbow is to come round to that (till 2027-01-02 Medusa's was before her breast at once that had hung behind her).
 */
function tipsOver(h: Hand, { p, q }: Stand, chest: number): number {
  const { bones, knee } = h.limb;
  const [s, e, w] = [bones[0] * 3, bones[knee] * 3, bones[bones.length - 1] * 3];
  const line = [p[w] - p[s], p[w + 1] - p[s + 1], p[w + 2] - p[s + 2]];
  const n = Math.hypot(line[0], line[1], line[2]) || 1;
  const [lx, ly, lz] = line.map((v) => v / n);
  const off = [p[e] - p[s], p[e + 1] - p[s + 1], p[e + 2] - p[s + 2]];
  const along = off[0] * lx + off[1] * ly + off[2] * lz;
  const [ux, uy, uz] = [off[0] - lx * along, off[1] - ly * along, off[2] - lz * along];
  const o = chest * 4;
  turnedBy(q, o, [h.hinge[0], h.hinge[1], h.hinge[2]], V);
  const known = h.hinge[0] || h.hinge[1] || h.hinge[2];
  const round = known ? Math.atan2(lx * (V[1] * uz - V[2] * uy) + ly * (V[2] * ux - V[0] * uz) + lz * (V[0] * uy - V[1] * ux), V[0] * ux + V[1] * uy + V[2] * uz) : 0;
  turnedBy([-q[o], -q[o + 1], -q[o + 2], q[o + 3]], 0, [ux, uy, uz], h.hinge);
  return Math.abs(round) > HANDS.tips * DEG ? round : 0;
}

/** The turn of `angle` about the line of its forearm, from the elbow to the wrist, into `Q`. */
function rolled({ p }: Stand, { bones }: Limb, angle: number): void {
  const [e, w] = [bones[bones.length - 2] * 3, bones[bones.length - 1] * 3];
  const [x, y, z] = [p[w] - p[e], p[w + 1] - p[e + 1], p[w + 2] - p[e + 2]];
  const k = angle / (Math.hypot(x, y, z) || 1);
  turnOf(Q, 0, x * k, y * k, z * k);
}

/**
 * What lays the palm of `h` to the flesh, from the way its arm has the hand (`own`): how far the forearm is rolled (radians), and then the
 * turn of the wrist, into `V`, with how much of it a wrist can do.
 */
function palmed(h: Hand, palm: Palm, stand: Stand, own: Float32Array): [number, number] {
  const { p } = stand;
  const { bones } = h.limb;
  const [elbow, wrist] = [bones[bones.length - 2] * 3, bones[bones.length - 1] * 3];
  let [ax, ay, az] = [NOW[0] - p[elbow], NOW[1] - p[elbow + 1], NOW[2] - p[elbow + 2]];
  const fore = Math.hypot(ax, ay, az) || 1;
  // (an arm that points straight at the flesh says nothing of which way its fingers lie: as they did)
  [ax, ay, az] = [ax / fore + h.along[0] * HANDS.keeps, ay / fore + h.along[1] * HANDS.keeps, az / fore + h.along[2] * HANDS.keeps];
  const into = ax * OUT[0] + ay * OUT[1] + az * OUT[2];
  [ax, ay, az] = [ax - OUT[0] * into, ay - OUT[1] * into, az - OUT[2] * into];
  const n = Math.hypot(ax, ay, az);
  if (n < 1e-4) return [h.roll[0], 0];
  h.along.set([ax / n, ay / n, az / n]);
  facing(palm, ax / n, ay / n, az / n, -OUT[0], -OUT[1], -OUT[2]);
  product(L, 0, Q[0], Q[1], Q[2], Q[3], -own[0], -own[1], -own[2], own[3]);
  // the part of it about the forearm's own line, the way round that is nearer to how it is rolled already...
  const [lx, ly, lz] = [p[wrist] - p[elbow], p[wrist + 1] - p[elbow + 1], p[wrist + 2] - p[elbow + 2]];
  const long = Math.hypot(lx, ly, lz) || 1;
  let roll = 2 * Math.atan2((L[0] * lx + L[1] * ly + L[2] * lz) / long, L[3]);
  roll -= 2 * Math.PI * Math.round((roll - h.roll[0]) / (2 * Math.PI));
  const most = HANDS.rolls * DEG;
  if (Math.abs(roll) > Math.PI + 0.35) roll -= Math.sign(roll) * 2 * Math.PI; // (it does not wind itself up)
  roll = Math.min(most, Math.max(-most, roll));
  // ...and what is left of it
  rolled(stand, h.limb, -roll);
  product(L, 0, L[0], L[1], L[2], L[3], Q[0], Q[1], Q[2], Q[3]);
  vectorOf(L, 0, V, 0);
  // (a hand on flesh that its forearm points straight at is bent back as far as it goes, and lies on it with its fingers' ends)
  const bent = Math.acos(Math.min(1, Math.max(-1, (h.along[0] * lx + h.along[1] * ly + h.along[2] * lz) / long))) / DEG;
  const turned = Math.hypot(V[0], V[1], V[2]) / DEG;
  return [roll, Math.min(1, HANDS.turns / Math.max(1e-3, turned), HANDS.bends / Math.max(1e-3, bent))];
}

const F = new Float32Array(4);
/** How a hand is turned that goes on from its forearm as its clip has it. */
function follow(stand: Stand, limb: Limb): Float32Array {
  const { q } = stand;
  const fore = limb.bones[limb.bones.length - 2] * 4;
  product(F, 0, q[fore], q[fore + 1], q[fore + 2], q[fore + 3], REST[0], REST[1], REST[2], REST[3]);
  return F;
}

/** Every hand is let go of at once. */
export function dropHands(g: Guard): void {
  for (const h of g.hands) Object.assign(h, { on: 0, v: 0, much: 0, waits: 0, stays: 0, over: 1 });
  g.live = false;
}
