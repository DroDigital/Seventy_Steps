/**
 * Its hands about a wound (docs/BOSS_MOTION.md): the nearest hand that is free goes to the place and lies on it, palm to the flesh, as
 * long as it hurts; an arm that was struck itself is drawn in to the body, and the other goes to hold it. An arm that carries something
 * does not let it go. The arm is brought there as a leg is to its foot (limb.ts), the hand turned no further than a wrist goes. Pure
 * numbers, no Three.js.
 */

import { ANSWER, HANDS } from '../../../data/motion/woundTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { hingesOf, reach, type Limb } from './limb';
import { underneath, type Rig } from './rig';
import { placeOn, product, turnedBy, turnOf, vectorOf, type Stand } from './stand';

const DEG = Math.PI / 180;
const [THUMB, DIGIT] = [/^(th|tb)/, /^(th|tb|f\d|ix|md|rg|pk|in|mi|ri|pi)/];

interface Palm {
  middle: readonly [number, number, number]; // of the palm, from the wrist, as it is at rest
  along: readonly [number, number, number]; // the way its fingers point
  out: readonly [number, number, number]; // and the way it faces
}

/** Where a palm is and which way it faces, by its thumb and its fingers at rest (null: it has none). */
function palmOf(model: CreatureModel, hand: number, side: 1 | -1): Palm | null {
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

interface Hand {
  limb: Limb;
  long: number; // the arm, shoulder to wrist
  free: boolean;
  palm: Palm | null;
  on: number; // how far it is there, 0 to 1...
  v: number; // ...and how fast that changes
  much: number;
  waits: number; // seconds until it goes, and until it lets go
  stays: number;
  slow: number;
  to: { bone: number; at: readonly [number, number, number]; out: readonly [number, number, number] } | null; // the place, as that bone has it at rest (null: drawn in to the body)
}

export interface Guard { hands: readonly Hand[]; hinges: readonly Float32Array[]; live: boolean }

export function createGuard(model: CreatureModel, rig: Rig, clips: readonly ModelClip[]): Guard | null {
  const hands = rig.arms.map((a): Hand => {
    const bones = [a.hand];
    while (bones[0] !== a.upper && bones[0] >= 0) bones.unshift(model.bones[bones[0]].parent);
    const span = (i: number): number => Math.hypot(...[0, 1, 2].map((c) => model.bones[bones[i]].at[c] - model.bones[bones[i - 1]].at[c]));
    return {
      limb: { bones, knee: Math.max(1, bones.indexOf(a.fore)), below: underneath(model, a.hand), point: { bone: a.hand, at: model.bones[a.hand].at } },
      long: bones.slice(1).reduce((sum, _, i) => sum + span(i + 1), 0), free: a.swing >= HANDS.free, palm: palmOf(model, a.hand, a.side), on: 0, v: 0, much: 0, waits: 0, stays: 0, slow: 1, to: null,
    };
  });
  if (!hands.some((h) => h.free && h.limb.bones[0] >= 0 && h.limb.bones.length >= 3)) return null;
  return { hands, hinges: hingesOf(model, hands.map((h) => h.limb), clips), live: false };
}

const P = new Float32Array(3);

/**
 * Sends what hands may go to the place `to`, of a body as it stands in `stand`. `struck`: which arm it is that was struck (-1: none), `both`: it takes
 * both hands; `behind`: it was struck there, where no hand comes; `slow`: the time it takes about it, against a man.
 */
export function sendHands(g: Guard, model: CreatureModel, stand: Stand, to: NonNullable<Hand['to']>, side: number, struck: number, both: boolean, behind: boolean, much: number, slow: number): void {
  const { waits, stays } = ANSWER.hands;
  placeOn(model, stand, to.bone, to.at, P, 0);
  const go = (h: Hand, where: Hand['to'], share: number): void => {
    Object.assign(h, { to: where, much: Math.max(share, h.stays > 0 ? h.much : 0), waits: h.on > 0.2 ? 0 : waits * slow, stays: (waits + stays) * slow, slow });
    g.live = true;
  };
  const cost = (h: Hand, k: number): number => {
    const s = h.limb.bones[0] * 3;
    const far = Math.hypot(P[0] - stand.p[s], P[1] - stand.p[s + 1], P[2] - stand.p[s + 2]) / h.long;
    if (!h.free || k === struck || far > HANDS.reach[1]) return Infinity;
    return Math.abs(far - 0.7) + (Math.sign(stand.p[s]) * side < 0 ? 0.12 : 0);
  };
  if (struck >= 0 && g.hands[struck].free) go(g.hands[struck], null, much);
  if (behind) return;
  const order = g.hands.map((h, k) => ({ h, c: cost(h, k) })).filter(({ c }) => c < Infinity).sort((a, b) => a.c - b.c);
  if (order.length) go(order[0].h, to, much);
  if (both && order.length > 1) go(order[1].h, to, much * 0.85);
}

const [Q, L, T, V] = [new Float32Array(4), new Float32Array(4), new Float32Array(4), new Float32Array(3)];
const [WAS, NOW, OUT, REST] = [new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(4)];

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

/** Every hand that is about a wound brought there, `amount` of it. `stand` has the whole body as it is posed now, and is left true. */
export function layGuard(g: Guard, model: CreatureModel, rig: Rig, pose: Pose, stand: Stand, dt: number, amount: number): void {
  if (!g.live) return;
  const { p, q } = stand;
  let any = false;
  // (the arm that was struck first: the other goes to it where it is drawn to)
  const order = g.hands.length === 2 && g.hands[1].to === null && (g.hands[1].stays > 0 || g.hands[1].on > 1e-3) ? [1, 0] : g.hands.map((_, k) => k);
  for (const k of order) {
    const h = g.hands[k];
    h.waits -= dt;
    h.stays -= dt;
    const want = h.waits <= 0 && h.stays > 0 ? h.much : 0;
    const w = 3 / ((want > h.on ? ANSWER.hands.comes : ANSWER.hands.goes) * h.slow);
    const e = Math.exp(-w * dt);
    const off = h.on - want;
    const step = (h.v + w * off) * dt;
    [h.on, h.v] = [want + (off + step) * e, (h.v - w * step) * e];
    if (h.stays > 0 || h.on > 1e-3) any = true;
    let on = Math.min(1, Math.max(0, h.on)) * amount;
    if (on < 1e-3) continue;
    const [s, a] = [h.limb.bones[0] * 3, h.limb.bones[h.limb.bones.length - 1]];
    const o = a * 3;
    WAS.set([p[o], p[o + 1], p[o + 2]]);
    REST.set(pose.rot.subarray(a * 4, a * 4 + 4));
    const hinge = g.hinges[k];
    if (!h.to) { // drawn in, before the breast or the belly
      const [inward, down, ahead] = HANDS.drawn;
      turnedBy(q, Math.max(0, rig.chest) * 4, [-rig.arms[k].side * inward * h.long, -down * h.long, ahead * h.long], V);
      const to = (c: number): number => WAS[c] + (p[s + c] + V[c] - WAS[c]) * on;
      reach(model, pose, stand, h.limb, hinge, to(0), to(1), to(2), follow(stand, h.limb), 0, HANDS.reach[0], 1 - on);
      continue;
    }
    placeOn(model, stand, h.to.bone, h.to.at, NOW, 0);
    turnedBy(q, h.to.bone * 4, h.to.out, OUT);
    const far = Math.hypot(NOW[0] - p[s], NOW[1] - p[s + 1], NOW[2] - p[s + 2]) / h.long;
    on *= Math.min(1, Math.max(0, (HANDS.reach[1] - far) / (HANDS.reach[1] - HANDS.reach[0])));
    if (on < 1e-3) continue;
    const lies = HANDS.off * model.height;
    const wide = 0.5 * h.long * on * (1 - on); // (it comes round to the place, not through the body)
    const bring = (fx: number, fy: number, fz: number, turn: ArrayLike<number>): void => {
      const to = (c: number, f: number): number => WAS[c] + (NOW[c] + OUT[c] * lies - f - WAS[c]) * on + OUT[c] * wide;
      reach(model, pose, stand, h.limb, hinge, to(0, fx), to(1, fy), to(2, fz), turn, 0, HANDS.reach[0], 1 - on);
    };
    bring(0, 0, 0, follow(stand, h.limb));
    if (!h.palm) continue;
    // the palm to the flesh, the fingers on from the forearm, as far as a wrist lets them
    const elbow = h.limb.bones[h.limb.knee] * 3;
    let [ax, ay, az] = [NOW[0] - p[elbow], NOW[1] - p[elbow + 1], NOW[2] - p[elbow + 2]];
    const into = ax * OUT[0] + ay * OUT[1] + az * OUT[2];
    [ax, ay, az] = [ax - OUT[0] * into, ay - OUT[1] * into, az - OUT[2] * into];
    const n = Math.hypot(ax, ay, az);
    if (n < 1e-4) continue;
    facing(h.palm, ax / n, ay / n, az / n, -OUT[0], -OUT[1], -OUT[2]);
    const own = follow(stand, h.limb);
    product(L, 0, Q[0], Q[1], Q[2], Q[3], -own[0], -own[1], -own[2], own[3]);
    vectorOf(L, 0, V, 0);
    const turned = Math.hypot(V[0], V[1], V[2]);
    const share = on * Math.min(1, (HANDS.turns * DEG) / Math.max(1e-4, turned));
    turnOf(L, 0, V[0] * share, V[1] * share, V[2] * share);
    product(T, 0, L[0], L[1], L[2], L[3], own[0], own[1], own[2], own[3]);
    turnedBy(T, 0, h.palm.middle, V);
    bring(V[0], V[1], V[2], T);
  }
  if (!any) g.live = false;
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
  for (const h of g.hands) Object.assign(h, { on: 0, v: 0, much: 0, waits: 0, stays: 0 });
  g.live = false;
}
