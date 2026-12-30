/**
 * How somebody in the investigator's care holds the whole of their body (2026-12-29; docs/IN_YOUR_CARE.md 4.6), for what no standing act does: lying down on bare planks, being
 * woken, dragged by the heels, hanging on to a bollard. Four things:
 *  - `Posture`: hips, waist, ribs, head, two hands and two feet, in the figure's own frame (as personActs/limbs.ts: from between the feet, x to the left, y up, z ahead);
 *    read from the figure as it stands and written into it again.
 *  - `Score`: a move told pose to pose, every part with keys of its own, so that the head may go before the shoulders and a hand come last. A hand is kept in the ribs' frame,
 *    or on the ground (or a thing) where it does not stir while the body moves over it.
 *  - `Mover`: whatever is asked next is begun from where the body is and as fast as it is going, each part in its own time; also when the body was set down
 *    elsewhere in between, or stood as everybody stands. So no act has to be told what came before it, and none can jump.
 *  - what of a body is never still: breath, and the small shifting of one who lies or sits.
 * Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import type { Figure } from '../figures';
import { armTo, clamp, ease, inFigure, turnOf, V, type Side } from '../personActs/limbs';
import { Track, type Keys } from '../personActs/keys';
import { handOf, open } from '../personActs/touch';

export const SIDES = ['R', 'L'] as const;
type Three = readonly [number, number, number];

export interface HandPose {
  at: THREE.Vector3; // the knuckles
  fingers: THREE.Vector3; // the ways the fingers, the palm and the elbow look
  palm: THREE.Vector3;
  elbow: THREE.Vector3;
  curl: number; // personActs/touch.ts `open`
}
export interface FootPose {
  ankle: THREE.Vector3;
  knee: THREE.Vector3; // the way the knee stands off the line from the hip to the ankle
  turn: THREE.Quaternion; // the foot, from flat on the ground with its toes ahead
}
export interface Posture {
  hips: THREE.Vector3;
  body: THREE.Quaternion; // the pelvis from upright; the ribs on it; the head on them
  torso: THREE.Quaternion;
  head: THREE.Quaternion;
  hand: Record<Side, HandPose>;
  foot: Record<Side, FootPose>;
}

const newHand = (): HandPose => ({ at: V(), fingers: V(0, -1, 0), palm: V(1, 0, 0), elbow: V(0, 0, -1), curl: -0.5 });
const newFoot = (): FootPose => ({ ankle: V(), knee: V(0, 0, 1), turn: new THREE.Quaternion() });
export const newPosture = (): Posture => ({
  hips: V(), body: new THREE.Quaternion(), torso: new THREE.Quaternion(), head: new THREE.Quaternion(),
  hand: { R: newHand(), L: newHand() }, foot: { R: newFoot(), L: newFoot() },
});

export function copyPosture(from: Posture, to: Posture): Posture {
  to.hips.copy(from.hips);
  for (const k of ['body', 'torso', 'head'] as const) to[k].copy(from[k]);
  for (const s of SIDES) {
    for (const k of ['at', 'fingers', 'palm', 'elbow'] as const) to.hand[s][k].copy(from.hand[s][k]);
    to.hand[s].curl = from.hand[s].curl;
    to.foot[s].ankle.copy(from.foot[s].ankle);
    to.foot[s].knee.copy(from.foot[s].knee);
    to.foot[s].turn.copy(from.foot[s].turn);
  }
  return to;
}

const legOf = (f: Figure, s: Side): readonly [THREE.Object3D, THREE.Object3D, THREE.Object3D] => (s === 'R' ? [f.legR, f.kneeR, f.footR] : [f.legL, f.kneeL, f.footL]);
const armOf = (f: Figure, s: Side): THREE.Object3D => (s === 'R' ? f.armR : f.armL);

/** Which way the elbow stands off the line from the shoulder to the hand; of an arm that is all but straight, its back. */
function poleOf(f: Figure, s: Side, hand: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const arm = armOf(f, s);
  const shoulder = inFigure(f, arm, V());
  const line = hand.clone().sub(shoulder).normalize();
  inFigure(f, arm, out.set(0, -0.3, 0)).sub(shoulder);
  out.addScaledVector(line, -out.dot(line));
  const back = V(0, 0, -1).applyQuaternion(turnOf(f, arm));
  return out.multiplyScalar(12).add(back).normalize(); // (the straighter it is, the more its back tells)
}

/** The figure as it is posed now. */
export function readPosture(f: Figure, out: Posture): Posture {
  out.hips.copy(f.body.position);
  out.body.copy(f.body.quaternion);
  out.torso.copy(f.torso.quaternion);
  out.head.copy(f.head.quaternion);
  for (const s of SIDES) {
    const h = handOf(f, s);
    out.hand[s].at.copy(h.at);
    out.hand[s].fingers.copy(h.fingers);
    out.hand[s].palm.copy(h.palm);
    poleOf(f, s, h.at, out.hand[s].elbow);
    out.hand[s].curl = f.skin?.hands?.[s].curl ?? -0.5;
    const [leg, , foot] = legOf(f, s);
    inFigure(f, foot, out.foot[s].ankle.set(0, 0, 0));
    out.foot[s].knee.set(0, 0, 1).applyQuaternion(turnOf(f, leg));
    out.foot[s].turn.copy(turnOf(f, foot));
  }
  return out;
}

const DOWN = V(0, -1, 0);
const [m4, bx, by, bz] = [new THREE.Matrix4(), V(), V(), V()];

/** The turn that carries (y down, z) to (`down`, as near as can be to `ahead`). */
function facing(down: THREE.Vector3, ahead: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  by.copy(down).normalize().negate();
  bz.copy(ahead).addScaledVector(by, -ahead.dot(by));
  if (bz.lengthSq() < 1e-8) bz.set(0, 1, 0).addScaledVector(by, -by.y);
  bz.normalize();
  bx.crossVectors(by, bz);
  return out.setFromRotationMatrix(m4.makeBasis(bx, by, bz));
}

const [axis, pole, thighWay, shinWay, q] = [V(), V(), V(), V(), new THREE.Quaternion()];

const knees = new WeakMap<THREE.Object3D, THREE.Vector3>(); // by a leg: which way its knee stood when it was last set, in the pelvis' own frame
const KNEE = 10; // radians a second a knee goes round the line from the hip to the ankle at the most (as one turns over with his legs out straight it would be on the other side at once)

/** One leg, from the hip as the pelvis has it to where its ankle is to be; what it cannot reach it reaches toward. */
function writeLeg(f: Figure, s: Side, p: FootPose, dt?: number): void {
  const [leg, knee, foot] = legOf(f, s);
  const [upper, shank] = [f.thigh, f.shin - f.ankle];
  const pelvis = q.copy(f.body.quaternion).invert().clone();
  axis.copy(p.ankle).sub(f.body.position).applyQuaternion(pelvis).sub(leg.position);
  const d = clamp(axis.length(), Math.abs(upper - shank) + 0.05, upper + shank - 0.002);
  axis.normalize();
  pole.copy(p.knee).applyQuaternion(pelvis);
  pole.addScaledVector(axis, -pole.dot(axis));
  if (pole.lengthSq() < 1e-6) pole.set(0, 0, 1).addScaledVector(axis, -axis.z);
  const sure = Math.min(1, 2.2 * (pole.length() / Math.max(1e-6, p.knee.length()))); // (where the knee is wanted along the leg itself it says little)
  pole.normalize();
  const had = knees.get(leg);
  if (had && dt !== undefined) {
    bx.copy(had).addScaledVector(axis, -had.dot(axis));
    if (bx.lengthSq() > 1e-4) {
      bx.normalize();
      const round = Math.atan2(by.crossVectors(bx, pole).dot(axis), bx.dot(pole));
      if (Math.abs(round) > KNEE * sure * dt) pole.copy(bx).applyAxisAngle(axis, Math.sign(round) * KNEE * sure * dt);
    }
  }
  knees.set(leg, (had ?? new THREE.Vector3()).copy(pole));
  const along = (upper * upper + d * d - shank * shank) / (2 * d);
  thighWay.copy(axis).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
  shinWay.copy(axis).multiplyScalar(d).sub(thighWay).normalize();
  facing(thighWay, pole, leg.quaternion);
  knee.quaternion.setFromUnitVectors(DOWN, shinWay.applyQuaternion(q.copy(leg.quaternion).invert()));
  foot.quaternion.copy(q.copy(f.body.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert()).multiply(p.turn);
}

/** One who stands stands on his feet: where a leg would be too short the hips come down (and with them all that is not laid on the ground). */
export function footed(f: Figure, p: Posture): void {
  const most = f.thigh + f.shin - f.ankle - 0.004;
  let down = 0;
  for (const s of SIDES) {
    const hip = axis.copy(legOf(f, s)[0].position).applyQuaternion(p.body).add(p.hips);
    const over = hip.sub(p.foot[s].ankle);
    const flat = over.x * over.x + over.z * over.z;
    down = Math.max(down, over.y - Math.sqrt(Math.max(0, most * most - flat)));
  }
  if (down <= 0) return;
  p.hips.y -= down;
  for (const s of SIDES) p.hand[s].at.y -= down;
}

const swivels = new WeakMap<THREE.Object3D, number>(); // by a hand: radians its elbow stands off where it was wanted
const TWIST = { easy: 1.2, most: 1.45, gain: 22, far: 1.1 } as const; // radians a forearm turns a hand without a thought, and at the most; past that the elbow goes out or in, at that rate, and so far
const [reach, ownTwist] = [V(), (o: THREE.Quaternion): number => 2 * Math.atan2(o.w < 0 ? -o.y : o.y, Math.abs(o.w))];

/** A hand that would have to be turned farther than a forearm turns it: the elbow swings about the line from the shoulder to it, as anybody's does, and gives it the rest. */
function swung(f: Figure, s: Side, h: HandPose): THREE.Vector3 {
  const a = swivels.get(s === 'R' ? f.handR : f.handL) ?? 0;
  if (Math.abs(a) < 1e-3) return h.elbow;
  const [arm] = s === 'R' ? [f.armR] : [f.armL];
  reach.copy(h.at).sub(inFigure(f, arm, V())).normalize();
  return h.elbow.clone().applyAxisAngle(reach, a);
}
function swing(f: Figure, s: Side, dt: number): void {
  const [elbow, hand] = s === 'R' ? [f.elbowR, f.handR] : [f.elbowL, f.handL];
  const turn = ownTwist(elbow.quaternion) + ownTwist(hand.quaternion);
  const past = turn - clamp(turn, -TWIST.most, TWIST.most);
  const had = swivels.get(hand) ?? 0;
  const next = past !== 0 ? clamp(had - past * TWIST.gain * dt, -TWIST.far, TWIST.far) : Math.abs(turn) < TWIST.easy ? had * Math.exp(-dt * 1.6) : had;
  swivels.set(hand, next);
}

/** The figure set as `p` has it. `dt`: seconds since it was last set, so that no arm goes round faster than an arm can. `legs` false: they are left as the walk has them. */
export function writePosture(f: Figure, p: Posture, dt?: number, legs = true): void {
  f.torso.quaternion.copy(p.torso);
  f.head.quaternion.copy(p.head);
  if (legs) {
    f.body.position.copy(p.hips);
    f.body.quaternion.copy(p.body);
    for (const s of SIDES) writeLeg(f, s, p.foot[s], dt);
  } else for (const s of SIDES) knees.delete(legOf(f, s)[0]);
  for (const s of SIDES) {
    const h = p.hand[s];
    armTo(f, s, { at: h.at, fingers: h.fingers, palm: h.palm, elbow: dt === undefined ? h.elbow : swung(f, s, h), soft: 0.02 }, dt);
    if (dt !== undefined) swing(f, s, dt);
    open(f, s, h.curl);
  }
}

/* A move, pose to pose. */

export interface HandKey {
  at: Three; // in the ribs' own frame (from the waist: x to the left, y up, z ahead), or with `on: 'ground'` in the figure's
  fingers: Three;
  palm: Three;
  elbow?: Three;
  curl?: number;
  on?: 'ground';
}
export interface FootKey {
  at: Three; // the ankle, in the figure's frame
  knee?: Three;
  turn?: Three; // degrees: toes down, toes to their left, rolled over to their right
}
/** One moment of a move. What is not named has no key here: it goes on from its last to its next. Turns are in degrees: bowed forward, to their left, over to their right. */
export interface Key {
  t: number;
  hips?: Three;
  body?: Three | readonly [number, number, number, number]; // (the last: round their own length, onto their left side)
  torso?: Three;
  head?: Three;
  R?: HandKey;
  L?: HandKey;
  footR?: FootKey;
  footL?: FootKey;
}

const RAD = Math.PI / 180;
const e = new THREE.Euler();
const [UP, spun] = [V(0, 1, 0), new THREE.Quaternion()];
const turned = (v: readonly number[], out: THREE.Quaternion): THREE.Quaternion => (out.setFromEuler(e.set(v[0] * RAD, v[1] * RAD, v[2] * RAD, 'YXZ')), v[3] ? out.multiply(spun.setFromAxisAngle(UP, v[3] * RAD)) : out);
export const turnFrom = (pitch: number, yaw: number, roll: number): THREE.Quaternion => turned([pitch, yaw, roll], new THREE.Quaternion());

interface HandTracks {
  chest: Track | null;
  ground: Track | null;
  on: Track; // 0 the ribs' frame, 1 the ground's
  curl: Track;
}

const ELBOW = { R: [-0.5, -1, -0.45], L: [0.5, -1, -0.45] } as const;
const [a3, b3] = [newHand(), newHand()];

export class Score {
  readonly long: number;
  private readonly parts: Record<'hips' | 'body' | 'torso' | 'head', Track>;
  private readonly hands: Record<Side, HandTracks>;
  private readonly feet: Record<Side, Track>;

  /** `keys`: the first names every part. */
  constructor(told: readonly Key[]) {
    const keys = [...told].sort((a, b) => a.t - b.t);
    this.long = keys[keys.length - 1].t;
    const part = (name: 'hips' | 'body' | 'torso' | 'head'): Track => new Track(keys.filter((k) => k[name]).map((k) => [k.t, ...k[name]!]));
    this.parts = { hips: part('hips'), body: new Track(keys.filter((k) => k.body).map((k) => [k.t, ...k.body!, ...(k.body!.length < 4 ? [0] : [])])), torso: part('torso'), head: part('head') };
    const hand = (s: Side): HandTracks => {
      const late = (t: number): number => (s === 'L' && t > 0 && t < this.long ? t + 0.09 : t); // (never both hands on one moment)
      const all = keys.filter((k) => k[s]).map((k) => ({ t: late(k.t), h: k[s]! }));
      const rows = (on: boolean): Keys => all.filter(({ h }) => (h.on === 'ground') === on).map(({ t, h }) => [t, ...h.at, ...h.fingers, ...h.palm, ...(h.elbow ?? ELBOW[s])]);
      const [chest, ground] = [rows(false), rows(true)];
      return { chest: chest.length ? new Track(chest) : null, ground: ground.length ? new Track(ground) : null, on: new Track(all.map(({ t, h }) => [t, h.on === 'ground' ? 1 : 0])), curl: new Track(all.map(({ t, h }) => [t, h.curl ?? -0.5])) };
    };
    this.hands = { R: hand('R'), L: hand('L') };
    const foot = (s: 'footR' | 'footL'): Track => new Track(keys.filter((k) => k[s]).map((k) => [k.t, ...k[s]!.at, ...(k[s]!.knee ?? [0, 0.15, 1]), ...(k[s]!.turn ?? [0, 0, 0])]));
    this.feet = { R: foot('footR'), L: foot('footL') };
  }

  /** The move `t` seconds in. */
  at(t: number, out: Posture): Posture {
    out.hips.fromArray(this.parts.hips.at(t));
    turned(this.parts.body.at(t), out.body);
    turned(this.parts.torso.at(t), out.torso);
    turned(this.parts.head.at(t), out.head);
    const ribs = q.copy(out.body).multiply(out.torso).clone();
    const fill = (row: readonly number[], h: HandPose, own: boolean): void => {
      h.at.fromArray(row, 0);
      h.fingers.fromArray(row, 3).normalize();
      h.palm.fromArray(row, 6).normalize();
      h.elbow.fromArray(row, 9).normalize();
      if (!own) return;
      h.at.applyQuaternion(ribs).add(out.hips); // (the ribs hang at the hips' own joint, on everybody)
      for (const v of [h.fingers, h.palm, h.elbow]) v.applyQuaternion(ribs);
    };
    for (const s of SIDES) {
      const [h, tracks] = [out.hand[s], this.hands[s]];
      const on = tracks.on.at(t)[0];
      if (tracks.chest) fill(tracks.chest.at(t), a3, true);
      if (tracks.ground) fill(tracks.ground.at(t), b3, false);
      const [from, to] = [tracks.chest ? a3 : b3, tracks.ground ? b3 : a3];
      for (const k of ['at', 'fingers', 'palm', 'elbow'] as const) h[k].copy(from[k]).lerp(to[k], on);
      for (const k of ['fingers', 'palm', 'elbow'] as const) h[k].normalize();
      h.curl = tracks.curl.at(t)[0];
      const row = this.feet[s].at(t);
      out.foot[s].ankle.fromArray(row, 0);
      out.foot[s].knee.fromArray(row, 3).normalize();
      turned(row.slice(6, 9), out.foot[s].turn);
    }
    return out;
  }
}

/* From one thing to the next. */

/** Seconds each part takes over it, for each second the whole is given: the head first, the hips and the ribs with the weight, the hands after them and never both at once. */
const SHARE = { head: 0.7, torso: 0.86, body: 1, hips: 1, R: 1.05, L: 1.22, footR: 0.78, footL: 1.04 } as const;
const LATE = { R: 0.05, L: 0.14, footR: 0, footL: 0.26, head: 0, torso: 0.04, body: 0.07, hips: 0.07 } as const; // ...and how much later than the first it begins

/** What is left of an offset, and of the pace it had, `u` of the way through: no jolt at either end. */
const left = (u: number): number => 1 - u * u * u * (u * (u * 6 - 15) + 10);
const pace = (u: number): number => u - u * u * u * (6 - 8 * u + 3 * u * u);

type VKey = `${'R' | 'L'}.${'at' | 'fingers' | 'palm' | 'elbow'}` | `foot${Side}.${'ankle' | 'knee'}` | 'hips';
type QKey = 'body' | 'torso' | 'head' | `foot${Side}`;
const V_KEYS: readonly VKey[] = ['hips', ...SIDES.flatMap((s) => [...(['at', 'fingers', 'palm', 'elbow'] as const).map((k): VKey => `${s}.${k}`), ...(['ankle', 'knee'] as const).map((k): VKey => `foot${s}.${k}`)])];
const Q_KEYS: readonly QKey[] = ['body', 'torso', 'head', 'footR', 'footL'];
const partOf = (k: string): keyof typeof SHARE => k.split('.')[0] as keyof typeof SHARE;
function vec(p: Posture, k: VKey): THREE.Vector3 {
  if (k === 'hips') return p.hips;
  const [part, what] = k.split('.') as [string, string];
  return part.startsWith('foot') ? p.foot[part.slice(4) as Side][what as 'ankle' | 'knee'] : p.hand[part as Side][what as 'at'];
}
const quat = (p: Posture, k: QKey): THREE.Quaternion => (k === 'footR' ? p.foot.R.turn : k === 'footL' ? p.foot.L.turn : p[k]);

/** A turn as an arrow along its axis, as long as it is, the short way round. */
function arrow(of: THREE.Quaternion, out: THREE.Vector3): THREE.Vector3 {
  const s = Math.sign(of.w || 1);
  const sin = Math.hypot(of.x, of.y, of.z);
  if (sin < 1e-7) return out.set(0, 0, 0);
  return out.set(of.x, of.y, of.z).multiplyScalar((s * 2 * Math.atan2(sin, Math.abs(of.w))) / sin);
}
function fromArrow(v: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  const a = v.length();
  return a < 1e-7 ? out.identity() : out.setFromAxisAngle(axis.copy(v).divideScalar(a), a);
}

const LEAPS = { metres: 0.3, turn: 0.5 } as const; // more than this between two pictures is no walk: they were set down there

/** A hand on its way from one place to another goes round the ribs and not through them; `k`: how far it is under way. */
const GIRTH = { x: 0.31, z: 0.22, low: -0.3, high: 0.58 } as const; // metres: where the middle of a hand is clear of a coat
function roundTheBody(p: Posture, s: Side, k: number): void {
  const h = p.hand[s];
  const ribs = p.body.clone().multiply(p.torso);
  const at = h.at.clone().addScaledVector(h.fingers, 0.04).sub(p.hips).applyQuaternion(ribs.clone().invert());
  if (at.y < GIRTH.low || at.y > GIRTH.high) return;
  const deep = 1 - Math.hypot(at.x / GIRTH.x, at.z / GIRTH.z);
  if (deep <= 0) return;
  const edge = clamp(Math.min(at.y - GIRTH.low, GIRTH.high - at.y) / 0.1);
  const out = V(at.x / GIRTH.x ** 2 + (s === 'R' ? -1 : 1) * 0.6, 0, at.z / GIRTH.z ** 2).normalize();
  h.at.add(out.multiplyScalar(deep * GIRTH.z * edge * clamp(k * 1.6)).applyQuaternion(ribs));
}

export class Mover {
  private readonly now = newPosture(); // as it was last drawn, and the time before
  private readonly before = newPosture();
  private since = 0; // seconds between the two
  private known = 0;
  private age = Infinity; // of the change under way, and how long it is given
  private seconds = 0;
  private readonly off = new Map<string, { x: THREE.Vector3; v: THREE.Vector3 }>();
  private fresh = 0; // a change was asked for, of so many seconds: it is measured against the next pose
  private root: { x: number; z: number; yaw: number } | null = null;

  /** Something else is asked of them from now on: they are brought to it in about so many seconds. */
  change(seconds: number): void {
    this.fresh = Math.max(1e-3, seconds);
  }
  /** Nothing is remembered: the next pose is had at once. */
  forget(): void {
    this.known = 0;
    this.age = Infinity;
    this.fresh = 0;
  }
  /** How much of a change is still to do, 1 to 0. */
  get rest(): number {
    if (this.fresh) return 1;
    const all = this.seconds * (SHARE.L + LATE.L); // (until the last of its parts is there)
    return this.age >= all ? 0 : left(this.age / all);
  }

  /** Where they were set down in between, they are still as they were, and come to it from there. */
  private carried(root: THREE.Object3D): void {
    const [x, z, yaw] = [root.position.x, root.position.z, root.rotation.y];
    const was = this.root;
    this.root = { x, z, yaw };
    if (!was || !this.known) return;
    const [dx, dz, turn] = [was.x - x, was.z - z, wrapAngle(was.yaw - yaw)];
    if (Math.hypot(dx, dz) < LEAPS.metres && Math.abs(turn) < LEAPS.turn) return;
    if (Math.hypot(dx, dz) > 2.5) return this.forget();
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const by = V((dx * c - dz * s) / root.scale.x, 0, (dx * s + dz * c) / root.scale.z);
    const t = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn);
    for (const p of [this.now, this.before]) {
      for (const at of [p.hips, p.hand.R.at, p.hand.L.at, p.foot.R.ankle, p.foot.L.ankle]) at.applyQuaternion(t).add(by);
      for (const s2 of SIDES) for (const way of [p.hand[s2].fingers, p.hand[s2].palm, p.hand[s2].elbow, p.foot[s2].knee]) way.applyQuaternion(t);
      for (const turnedBy of [p.body, p.foot.R.turn, p.foot.L.turn]) turnedBy.premultiply(t);
    }
    if (!this.fresh) this.fresh = 0.7;
  }

  /** `to` as far as they have come toward it, `dt` seconds on: changed in place. */
  step(to: Posture, dt: number, root: THREE.Object3D): Posture {
    this.carried(root);
    if (this.fresh && this.known) {
      const past = this.known > 1 && this.since > 1e-4;
      this.off.clear();
      for (const k of V_KEYS) {
        const x = vec(this.now, k).clone().sub(vec(to, k));
        const v = past ? vec(this.now, k).clone().sub(vec(this.before, k)).divideScalar(this.since) : V();
        this.off.set(k, { x, v: v.clampLength(0, 2.5) });
      }
      for (const k of Q_KEYS) {
        const x = arrow(quat(this.now, k).clone().multiply(quat(to, k).clone().invert()), V());
        const v = past ? arrow(quat(this.now, k).clone().multiply(quat(this.before, k).clone().invert()), V()).divideScalar(this.since) : V();
        this.off.set(`q${k}`, { x, v: v.clampLength(0, 5) });
      }
      for (const s of SIDES) this.off.set(`curl${s}`, { x: V(this.now.hand[s].curl - to.hand[s].curl), v: V() });
      [this.age, this.seconds] = [0, this.fresh];
    }
    this.fresh = 0;
    this.age += dt;
    if (this.age < this.seconds * 1.5) {
      const u = (part: keyof typeof SHARE): number => clamp((this.age / this.seconds - LATE[part]) / SHARE[part]);
      const what = V();
      const rest = (k: string, part: keyof typeof SHARE): THREE.Vector3 => {
        const { x, v } = this.off.get(k)!;
        const w = u(part);
        const early = LATE[part] * this.seconds; // (what waits goes on at first as it was going, and slows)
        const drift = Math.min(this.age, early);
        return what.copy(x).addScaledVector(v, early > 0 ? drift - (drift * drift) / (2 * early) : 0).multiplyScalar(left(w)).addScaledVector(v, early > 0 ? 0 : this.seconds * SHARE[part] * pace(w));
      };
      for (const k of V_KEYS) {
        const part = partOf(k);
        const o = rest(k, part);
        if (k.endsWith('ankle')) { // a foot that has to go elsewhere is picked up, and set down there
          const far = this.off.get(k)!.x;
          const w = u(part);
          vec(to, k).y += 4 * w * (1 - w) * 0.075 * clamp(Math.hypot(far.x, far.z) / 0.1);
          const goes = 1 - ease(clamp((w - 0.14) / 0.72)); // (up before it goes, and over its place before it comes down)
          [o.x, o.z] = [far.x * goes, far.z * goes];
        }
        vec(to, k).add(o);
      }
      for (const k of Q_KEYS) quat(to, k).premultiply(fromArrow(rest(`q${k}`, partOf(k)), q));
      for (const s of SIDES) {
        to.hand[s].curl += rest(`curl${s}`, s).x;
        for (const k of ['fingers', 'palm', 'elbow'] as const) to.hand[s][k].normalize();
        to.foot[s].knee.normalize();
        roundTheBody(to, s, 4 * u(s) * (1 - u(s)));
      }
    }
    copyPosture(this.now, this.before);
    copyPosture(to, this.now);
    this.since = dt;
    this.known = Math.min(2, this.known + 1);
    return to;
  }
}
