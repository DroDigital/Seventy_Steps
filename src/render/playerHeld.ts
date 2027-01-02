/**
 * The investigator in something's grip (2026-12-29, docs/AFFLICTIONS.md §5, docs/PLAYER.md "Held"). While he is held he plays `held.<style>` (tools/player/clips/held.py), the loop of his
 * fight for his life: it goes quicker and larger as he wrenches at the grip, each hurt goes through him from the ribs out, and he is lifted off the ground by as much as the grabber has
 * him up, his legs hanging; let go from there, he comes down over the first frames of the way out. Which grip, how hard and how high the simulation says (`HeldPose`).
 *
 * For the grabber's side there are also the places a grip lies on him (`holdPoints`) and a way to bring his free hand to what has him (`reachFor`): both of the figure as it is posed.
 */

import * as THREE from 'three';
import type { HeldPose, HoldPoint, HoldStyle } from '../data/holdStyles';
import { HELD } from '../data/holdTuning';
import { SIM } from '../data/tuning';
import { mixUpperArm, mixWrist } from './armMix';
import type { Figure } from './figures';
import { reachTo } from './limbReach';
import { clipOf, newPose, playerClip, sampleClip, type Clip } from './playerClips';
import { BALL, bodyOf, HEEL, clearanceOf, copyBody, mixBody, mixLeg, newBody, type BodyPose, type LegPose } from './playerRig';

const { clamp, smoothstep } = THREE.MathUtils;

/** The moves by which a hold ends. */
const OUT: ReadonlySet<string> = new Set(['tear', 'kickoff', 'flung', 'dropped']);

/** Whether he is held, or on his way out of it. */
export const inHold = (move: string | null): boolean => move === 'held' || (!!move && OUT.has(move));

// ---- the struggle -------------------------------------------------------------------------------------------------------------------------------------

/** How far a figure is into its struggle: kept from one drawing to the next, since a wrench quickens it. */
interface Struggle {
  style: HoldStyle;
  before: { style: HoldStyle; phase: number; at: number } | null; // the grip it had been, and the frame it changed on
  t: number;
  phase: number; // frames into the loop
  wrench: number; // as it is played: it comes on and goes off over some frames
  lift: number; // how high he hangs, and was hanging when he was let go
  time: number; // when it was last drawn, seconds
  out: string | null; // the move it ended in
  frame: number; // ...and how far he is into it
}

const struggles = new WeakMap<Figure, Struggle>();

/** The figure's struggle brought on to `h`: begun again where this is another hold. */
function brought(f: Figure, h: HeldPose, time: number): Struggle {
  let s = struggles.get(f);
  if (!s || h.t < s.t - 2) { // (by a part of a frame it may go back: a blow's stop holds the frame it is on)
    s = { style: h.style, before: null, t: h.t, phase: h.t, wrench: 0, lift: h.lift, time, out: null, frame: 0 };
    struggles.set(f, s);
  }
  const dt = Math.max(0, h.t - s.t);
  s.wrench += (clamp(h.wrench, 0, 1) - s.wrench) * (1 - Math.exp(-HELD.wrench.rate * dt));
  if (h.style !== s.style) Object.assign(s, { before: { style: s.style, phase: s.phase, at: h.t }, style: h.style });
  const on = dt * (1 + HELD.wrench.quicker * s.wrench);
  s.phase += on;
  if (s.before) s.before.phase += on;
  [s.t, s.lift, s.time] = [Math.max(s.t, h.t), Math.max(0, h.lift), time];
  return s;
}

const pose = newPose();
const [WAS, HANG, CALM, LAIN] = [newBody(), newBody(), newBody(), newBody()];
const HANGS: ReadonlySet<HoldStyle> = new Set(['borne']); // held up off the ground whatever the grabber's height
const LIES: ReadonlySet<HoldStyle> = new Set(['pinned']);
const PARTS = ['body', 'torso', 'chest', 'head'] as const;
const [q, turn, axis, v] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
const [X, Z, NONE] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Quaternion()];

/** Each part of his trunk as it is turned on the one below it, and back again. */
function parted(b: BodyPose): void {
  for (let i = PARTS.length - 1; i > 0; i--) b[PARTS[i]].premultiply(q.copy(b[PARTS[i - 1]]).invert());
}
function joined(b: BodyPose): void {
  for (let i = 1; i < PARTS.length; i++) b[PARTS[i]].premultiply(b[PARTS[i - 1]]);
}

/** The middle of a loop, what he strains about: his hips, and each part of his trunk on the one below it. */
const means = new Map<string, BodyPose>();
function meanOf(c: Clip): BodyPose {
  const known = means.get(c.id);
  if (known) return known;
  const m = newBody();
  const at = newBody();
  const sum = Object.fromEntries(PARTS.map((k) => [k, new THREE.Vector4()]));
  m.hips.set(0, 0, 0);
  const n = Math.ceil(c.frames / 2);
  for (let i = 0; i < n; i++) {
    bodyOf(sampleClip(c, i * 2, pose), at, false);
    parted(at);
    m.hips.addScaledVector(at.hips, 1 / n);
    for (const k of PARTS) {
      four.set(at[k].x, at[k].y, at[k].z, at[k].w);
      sum[k].addScaledVector(four, sum[k].dot(four) < 0 ? -1 : 1);
    }
  }
  for (const k of PARTS) m[k].set(sum[k].x, sum[k].y, sum[k].z, sum[k].w).normalize();
  means.set(c.id, m);
  return m;
}
const four = new THREE.Vector4();

/** `a` taken further from `mean` than it is, by the share `more` of how far: the less, the further it is already. */
function further(a: THREE.Quaternion, mean: THREE.Quaternion, more: number): void {
  q.copy(a).multiply(turn.copy(mean).invert());
  if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
  const sin = Math.hypot(q.x, q.y, q.z);
  if (sin < 1e-6) return;
  axis.set(q.x / sin, q.y / sin, q.z / sin);
  const angle = 2 * Math.atan2(sin, q.w);
  a.premultiply(q.setFromAxisAngle(axis, (angle * more) / (1 + (angle / HELD.wrench.most) ** 2)));
}

/** The loop at a phase, as large as he fights. */
function loop(style: HoldStyle, phase: number, wrench: number, out: BodyPose): boolean {
  const c = playerClip(`held.${style}`);
  if (!c) return false;
  bodyOf(sampleClip(c, phase, pose), out);
  if (wrench > 0) {
    const m = meanOf(c);
    if (HANGS.has(style)) copyBody(out, CALM);
    parted(out);
    for (const k of PARTS) further(out[k], m[k], HELD.wrench.larger[k] * wrench);
    joined(out);
    out.hips.addScaledVector(v.subVectors(out.hips, m.hips), HELD.wrench.hips * wrench);
    if (HANGS.has(style)) out.legs.forEach((l, i) => hangs(out, CALM, i as 0 | 1, l)); // (legs that bear nothing go where his hips do)
  }
  return true;
}

/** A blow's course through a part of him, `x` frames after it reaches that part: up at once, and back past the middle. 1 at its height. */
function through(x: number): number {
  if (x <= 0 || x >= HELD.hurt.frames) return 0;
  const u = x / HELD.hurt.frames;
  return Math.sin(Math.PI * 1.5 * u ** 0.6) * (1 - u) ** 1.5 * 1.95;
}

/** The part `k` of him leant `ahead` and to his right `right`, radians, in the way he faces. */
function leant(b: BodyPose, k: (typeof PARTS)[number], ahead: number, right: number): void {
  b[k].multiply(q.setFromAxisAngle(X, ahead)).multiply(q.setFromAxisAngle(Z, right));
}

/** Dragged over by what is smaller than he is: at the hips for the most part, his back giving after them, and his head kept up against it. */
function bowed(b: BodyPose, by: number): void {
  leant(b, 'torso', 0.7 * by, 0);
  leant(b, 'chest', 0.3 * by, 0);
  leant(b, 'head', -0.6 * by, 0);
}

/** What it does to him where it has him: his ribs jump, his head is snapped after them, his arms and his legs come last. */
function jolt(b: BodyPose, since: number, hanging: number): void {
  const H = HELD.hurt;
  if (!(since >= 0) || since > H.frames + H.late.limbs) return;
  const [ribs, head, limbs] = [through(since), through(since - H.late.head), through(since - H.late.limbs)];
  leant(b, 'body', 0.35 * H.ribs * ribs, 0);
  leant(b, 'torso', -0.4 * H.ribs * ribs, 0.3 * H.aside * ribs);
  leant(b, 'chest', -H.ribs * ribs, H.aside * ribs);
  leant(b, 'head', -H.ribs * ribs + H.head * head, -H.aside * head);
  b.hips.y -= H.sink * limbs * (1 - hanging);
  for (const [i, side] of [[1, 1], [5, -1]] as const) { // (the upper arms, thrown out from him)
    q.fromArray(b.arms, i * 4);
    q.premultiply(turn.setFromAxisAngle(Z, -side * H.arms * limbs)).toArray(b.arms, i * 4);
  }
  if (hanging > 0) for (const l of b.legs) l.ankle.y += H.knees * limbs * hanging;
}

/** A leg that hangs from him as another pose has it hang, on the hips he has. */
function hangs(b: BodyPose, from: BodyPose, s: 0 | 1, out: LegPose): LegPose {
  const l = from.legs[s];
  q.copy(b.body).multiply(turn.copy(from.body).invert());
  out.ankle.copy(l.ankle).sub(from.hips).applyQuaternion(q).add(b.hips);
  out.foot.copy(l.foot).premultiply(q);
  out.knee.copy(l.knee).applyQuaternion(q);
  out.toe = l.toe;
  return out;
}

/** The whole of him so many metres up. */
function raise(b: BodyPose, by: number): void {
  b.hips.y += by;
  for (const l of b.legs) l.ankle.y += by;
}

/** Off the ground: up by `lift`, his legs kicking under him where the hold itself has him stand, and no boot near enough the ground to stand on it. */
function hung(b: BodyPose, style: HoldStyle, phase: number, lift: number): number {
  const up = HANGS.has(style) ? 1 : smoothstep(lift, ...HELD.lift.legs);
  if (up > 0 && !HANGS.has(style) && !LIES.has(style) && loop('borne', phase, 0, HANG)) b.legs.forEach((l, i) => mixLeg(l, hangs(b, HANG, i as 0 | 1, HANG.legs[i]), up));
  raise(b, lift);
  if (up <= 0) return 0;
  for (const l of b.legs) l.ankle.y += Math.max(0, Math.min(HELD.lift.clear, lift) * up - clearanceOf(l));
  return up;
}

/** Thrown on his back by what holds him there: from how he stood to where he lies, slowly at first and then all at once, his boots leaving the ground as he goes over them, and what the ground does to him. `stood` is
 * how he stands. */
function felled(b: BodyPose, stood: BodyPose, t: number): void {
  const { frames, back, late } = HELD.felled;
  if (t >= frames) {
    jolt(b, (t - frames) * late, 0);
    return;
  }
  const k = clamp(t / frames, 0, 1);
  copyBody(b, LAIN);
  mixBody(b, stood, 1 - smoothstep(k, 0, 1), 1 - k ** 1.7);
  b.hips.z -= back * 4 * k * (1 - k); // (he goes over backward off his heels)
  b.legs.forEach((l, i) => { // (each leg as it is on his hips, not as it is in the world: it is his hips that go over)
    hangs(b, stood, i as 0 | 1, l);
    mixLeg(l, hangs(b, LAIN, i as 0 | 1, LAIN.legs[i]), smoothstep(k, 0.1, 1));
    l.ankle.y += Math.max(0, -clearanceOf(l));
  });
}

/**
 * The struggle at this moment of the hold, written into `out`. `stood` is how he stands without it (he is thrown down from there to be pinned). Returns how far his boots are free of
 * the ground, 0 (they stand where they are) to 1 (also while he is still being brought into it), or nothing where there is no clip of that hold.
 */
export function struggle(f: Figure, h: HeldPose, time: number, stood: (out: BodyPose) => void, out: BodyPose): number | undefined {
  const s = brought(f, h, time);
  if (!loop(s.style, s.phase, s.wrench, out)) return undefined;
  if (s.before) {
    const k = smoothstep(s.t - s.before.at, 0, HELD.change);
    if (k < 1 && loop(s.before.style, s.before.phase, s.wrench, WAS)) mixBody(out, WAS, 1 - k);
    if (k >= 1) s.before = null;
  }
  const free = hung(out, s.style, s.phase, s.lift);
  if (h.bow) bowed(out, h.bow * smoothstep(s.t, 0, HELD.bows));
  jolt(out, h.hurt, free);
  if (s.style === 'pinned' && s.t < HELD.felled.frames + HELD.hurt.frames) {
    stood(WAS);
    felled(out, WAS, s.t);
    if (s.t < HELD.felled.frames + HELD.caught) return 1;
  }
  return h.t < HELD.caught ? 1 : free;
}

// ---- let go -------------------------------------------------------------------------------------------------------------------------------------------

/** What he was in when it let him go, for as long as the one move that follows goes on; nothing if he was in no grip. (A picture that stood still for a while in the midst of it changes nothing: he does not get up from where he lies dead.) */
function letGo(f: Figure, move: string, t: number, time: number): Struggle | undefined {
  const s = struggles.get(f);
  if (!s) return undefined;
  const follows = s.out === null ? (OUT.has(move) || move === 'death') && time >= s.time && time - s.time <= HELD.stale : s.out === move && t >= s.frame - 2;
  if (!follows) {
    struggles.delete(f);
    return undefined;
  }
  Object.assign(s, { out: move, frame: t });
  return s;
}

/** How many frames he falls who is let go so high. */
const falling = (lift: number): number => Math.sqrt((2 * lift) / HELD.fall.gravity) * SIM.hz;
/** The share of that height he has still under him at frame `t` of a way down that takes `over` frames: his weight does what it can in the time, and what is more than that he was thrown down with. */
function left(lift: number, t: number, over: number): number {
  if (t >= over) return 0;
  const own = Math.min(1, (over / falling(lift)) ** 2);
  const u = t / over;
  return 1 - (1 - own) * u - own * u * u;
}
const LANDS = HELD.fall.lands;

/** The frame of the clip of a way out at the move's frame `t` of `frames`: let fall from higher or lower than the clip has it, he is as much longer or shorter in the air, and up again by the end all the same. */
export function outAt(f: Figure, move: string | null, t: number, frames: number): number {
  const s = move === 'dropped' ? struggles.get(f) : undefined;
  if (!s || s.lift <= 0) return t;
  const air = clamp(falling(s.lift), ...HELD.fall.frames);
  return t < air ? (t * LANDS) / air : LANDS + ((t - air) * (frames - LANDS)) / (frames - air);
}

/**
 * What the grip leaves in a move that ends it: he comes down from as high as he hung. Let fall (`dropped`), he drops as a man drops; thrown or torn free he is down as the clip has him land. And he may die there
 * (`death`): held up, he falls so too, his boots strike, and he goes down from there with no more standing about; on his back under it, he dies as he lies (`<weapon>.slain`). `t` is the frame of the move, `out` his
 * pose by its clip, written over. Returns whether he came out of a grip.
 */
export function letDown(f: Figure, weapon: string, move: string, t: number, time: number, out: BodyPose): boolean {
  const s = letGo(f, move, t, time);
  if (!s) return false;
  if (move === 'death') dies(s, weapon, t, out);
  else {
    const { frames, thrown, down } = HELD.fall;
    raise(out, s.lift * left(s.lift, t, move === 'dropped' ? clamp(falling(s.lift), ...frames) : move === 'flung' ? thrown : down));
  }
  return true;
}

/** His death in a grip. */
function dies(s: Struggle, weapon: string, t: number, out: BodyPose): void {
  const D = HELD.dies;
  if (LIES.has(s.style)) {
    const clip = playerClip(`${weapon}.slain`);
    if (!clip) return;
    bodyOf(sampleClip(clip, Math.min(t, clip.frames), pose), out);
    if (t < D.limp && loop(s.style, s.phase + t * (1 - t / (2 * D.limp)), 0, WAS)) mixBody(out, WAS, 1 - smoothstep(t, 0, D.limp)); // (his struggle runs down)
    return;
  }
  if (s.lift < D.least) {
    raise(out, s.lift * left(s.lift, t, HELD.fall.down));
    return;
  }
  const [clip, fall] = [clipOf(weapon, 'death'), clipOf(weapon, 'dropped')];
  if (!clip || !fall) return;
  const air = falling(s.lift);
  const since = t - air;
  const k = smoothstep(since, 0, D.crumples);
  bodyOf(sampleClip(clip, Math.min(clip.frames, D.from + Math.max(0, since)), pose), out);
  if (k < 1) {
    bodyOf(sampleClip(fall, since < 0 ? (t * LANDS) / air : LANDS + since, pose), WAS);
    mixBody(out, WAS, 1 - k);
  }
  raise(out, s.lift * Math.max(0, 1 - (t / air) ** 2));
}

/** After his pose is eased from the last one (poseBlend.ts): legs of two poses turned toward each other may go through the ground on the way. He is up by as much as they would. */
export function offFloor(f: Figure): void {
  f.root.updateWorldMatrix(true, false);
  f.body.updateWorldMatrix(false, true);
  let low = 0;
  for (const boot of [f.footR, f.footL]) for (const p of [BALL, HEEL]) low = Math.min(low, f.root.worldToLocal(boot.localToWorld(v.copy(p))).y);
  f.body.position.y -= low;
}

/** How his free hand is closed in a hold, for one finger of it (0 the first, 4 the thumb): open 1, a fist -1. It works at what it has hold of. */
export function clutch(h: HeldPose, finger: number): number {
  const { hand } = HELD;
  const at = hand.closed[h.style];
  const works = hand.works * (1 + clamp(h.wrench, 0, 1)) * Math.sin(h.t * hand.rate - 0.5 * finger);
  const start = smoothstep(h.t - 0.4 * finger, 0, 8);
  return clamp((at + (at < 0 ? works : 0.5 * works)) * start + (h.hurt >= 0 ? hand.sprung * through(h.hurt - HELD.hurt.late.limbs) : 0), -1, 1);
}

// ---- where a grip lies on him -------------------------------------------------------------------------------------------------------------------------

type Triple = readonly [number, number, number];
/** Each place in the frame of the joint it goes with, metres, on the outside of his coat (+x is his left), and the way out of him there. */
const POINTS: Readonly<Record<HoldPoint, readonly [on: (f: Figure) => THREE.Object3D, at: Triple, out: Triple]>> = {
  neckL: [(f) => f.chest ?? f.torso, [0.062, 0.325, 0.012], [1, 0, 0.1]],
  neckR: [(f) => f.chest ?? f.torso, [-0.062, 0.325, 0.012], [-1, 0, 0.1]],
  shoulderL: [(f) => f.clavL ?? f.torso, [0.158, 0.095, -0.015], [0.3, 0.95, 0]],
  shoulderR: [(f) => f.clavR ?? f.torso, [-0.158, 0.095, -0.015], [-0.3, 0.95, 0]],
  upperArmL: [(f) => f.armL, [0.058, -0.16, 0], [1, 0, 0]],
  upperArmR: [(f) => f.armR, [-0.058, -0.16, 0], [-1, 0, 0]],
  ribsL: [(f) => f.chest ?? f.torso, [0.158, 0.06, 0.02], [1, 0, 0.1]],
  ribsR: [(f) => f.chest ?? f.torso, [-0.158, 0.06, 0.02], [-1, 0, 0.1]],
  breastL: [(f) => f.chest ?? f.torso, [0.075, 0.17, 0.115], [0.2, 0.05, 1]],
  breastR: [(f) => f.chest ?? f.torso, [-0.075, 0.17, 0.115], [-0.2, 0.05, 1]],
  back: [(f) => f.chest ?? f.torso, [0, 0.16, -0.135], [0, 0, -1]],
  waistL: [(f) => f.torso, [0.155, 0.12, 0.01], [1, 0, 0]],
  waistR: [(f) => f.torso, [-0.155, 0.12, 0.01], [-1, 0, 0]],
  thighL: [(f) => f.legL, [0.085, -0.2, 0.015], [1, 0, 0.1]],
  thighR: [(f) => f.legR, [-0.085, -0.2, 0.015], [-1, 0, 0.1]],
};
export const HOLD_POINTS = Object.keys(POINTS) as readonly HoldPoint[];

export type HoldPlaces = Record<HoldPoint, THREE.Vector3>;

/**
 * Where a grip lies on his body, in the world, as he is posed now: the sides of his neck, his shoulders from above, the outsides of his upper arms, his ribs, the two sides of his breast, his back between the shoulder
 * blades, his waist and the outsides of his thighs. L is his own left. Called after he is posed (actorViews.ts draws him before the creatures are asked), it is where he is on this frame; `out`
 * is written over where it is given.
 */
export function holdPoints(f: Figure, out = Object.fromEntries(HOLD_POINTS.map((k) => [k, new THREE.Vector3()])) as HoldPlaces): HoldPlaces {
  f.root.updateWorldMatrix(true, true);
  for (const k of HOLD_POINTS) {
    const [on, at] = POINTS[k];
    out[k].set(...at).applyMatrix4(on(f).matrixWorld);
  }
  return out;
}

/** The way out of his body at each of those places, in the world: what lies on him there faces against it. Called after `holdPoints`, which has his joints up to date. */
export function holdWays(f: Figure, out = Object.fromEntries(HOLD_POINTS.map((k) => [k, new THREE.Vector3()])) as HoldPlaces): HoldPlaces {
  for (const k of HOLD_POINTS) {
    const [on, , way] = POINTS[k];
    out[k].set(...way).transformDirection(on(f).matrixWorld);
  }
  return out;
}

// ---- his hand on what has him -------------------------------------------------------------------------------------------------------------------------

/** What his left arm was brought by, kept so that it is let go as gently as it is brought. */
interface Reach {
  k: number;
  at: THREE.Vector3; // in the figure's own frame, so that it goes with him when there is nothing to reach for any more
  palm: THREE.Vector3;
  was?: THREE.Quaternion[]; // his upper arm, forearm and hand, each on what bears it, as they were brought there the last frame
}
const reaches = new WeakMap<Figure, Reach>();
const [had, came] = [[new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]];
const [from, to, wrist, fingers, side, pole, facing] = Array.from({ length: 7 }, () => new THREE.Vector3());
const [basis, world, aimed, hand] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];

/** The left hand brought within what a wrist does (tools/player/motion/wrist.py): its bend toward the palm and toward the little finger together, and the forearm's turn, each held to its most. */
function eased(hand: THREE.Quaternion): void {
  const { flex, lean, twist } = HELD.reach;
  if (hand.w < 0) hand.set(-hand.x, -hand.y, -hand.z, -hand.w);
  const about = 2 * Math.atan2(hand.y, hand.w);
  const kept = clamp(about, ...twist);
  turn.setFromAxisAngle(UP, about).invert().multiply(hand);
  if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
  const sin = Math.hypot(turn.x, turn.z);
  const angle = 2 * Math.atan2(sin, turn.w);
  if (sin > 1e-6) {
    const [x, z] = [(angle * turn.x) / sin, (angle * turn.z) / sin];
    const share = Math.hypot(x / (x < 0 ? lean[0] : lean[1]), z / (z < 0 ? flex[0] : flex[1]));
    if (share > 1) turn.slerp(NONE, 1 - 1 / share);
  }
  hand.setFromAxisAngle(UP, kept).multiply(turn);
}
const UP = new THREE.Vector3(0, 1, 0);

/**
 * His free, left hand laid on a place in the world: the grabber's wrist, say, or the coil about him. The palm is brought there, facing `palm` where that is said (a way in the
 * world), or else with the hand on the forearm as the clip has it; the elbow is kept where the clip has it, or out before him where he reaches across himself, and the hand within what a wrist does. Laid over the pose, so call it after he is posed and once on each frame drawn, with nothing (`null`)
 * where there is nothing to hold: whatever weight is asked (0 to 1), it comes and goes over some frames, so that he never lets go between two of them. `dt` is in seconds. A place he cannot reach he
 * reaches toward. Returns how far, in metres, his palm is from it.
 */
export function reachFor(f: Figure, at: THREE.Vector3 | null, weight: number, dt: number, palm?: THREE.Vector3): number {
  let r = reaches.get(f);
  const asked = at ? clamp(weight, 0, 1) : 0;
  if (!r) {
    if (!asked) return Infinity;
    r = { k: 0, at: new THREE.Vector3(), palm: new THREE.Vector3() };
    reaches.set(f, r);
  }
  const most = dt / HELD.reach.seconds;
  r.k += clamp(asked - r.k, -most, most);
  f.root.updateWorldMatrix(true, true);
  if (at) {
    f.root.worldToLocal(r.at.copy(at));
    if (palm) r.palm.copy(palm).normalize().applyQuaternion(f.root.getWorldQuaternion(world).invert());
    else r.palm.set(0, 0, 0);
  }
  if (r.k <= 0) {
    reaches.delete(f);
    return Infinity;
  }
  const arm = [f.armL, f.elbowL, f.handL] as const;
  const ribs = f.chest ?? f.torso;
  arm.forEach((j, i) => had[i].copy(j.quaternion));
  f.armL.getWorldPosition(from);
  f.root.localToWorld(to.copy(r.at));
  // the elbow is where the clip has it, and the farther across him the place is, the farther out before him it goes
  f.elbowL.getWorldPosition(pole).sub(v.copy(from).add(f.handL.getWorldPosition(wrist)).multiplyScalar(0.5)).normalize();
  const across = smoothstep(-ribs.worldToLocal(v.copy(to)).x, ...HELD.reach.across);
  pole.addScaledVector(v.set(HELD.reach.elbow[0], HELD.reach.elbow[1], HELD.reach.elbow[2]).transformDirection(ribs.matrixWorld), across * 1.6);
  if (pole.lengthSq() < 1e-4) pole.set(0, -1, 0);
  const [out, deep] = HELD.reach.palm;
  if (r.palm.lengthSq() > 0) {
    facing.copy(r.palm).applyQuaternion(f.root.getWorldQuaternion(world));
    fingers.copy(to).sub(from).normalize(); // the fingers go the way the arm does and round the thing, the palm to it
    facing.addScaledVector(fingers, -facing.dot(fingers)).normalize();
    if (facing.lengthSq() < 0.5) facing.set(0, -1, 0).addScaledVector(fingers, fingers.y).normalize();
    side.copy(facing).negate(); // (his left palm looks along the hand's -x, his fingers along its -y)
    v.copy(fingers).negate();
    basis.makeBasis(side, v, wrist.crossVectors(side, v));
    aimed.setFromRotationMatrix(basis);
  }
  f.handL.getWorldQuaternion(hand);
  const { was } = r;
  for (let i = 0; i < 4; i++) { // (the wrist is bent no further than it goes, and where the palm comes to then is what is brought to the place)
    wrist.copy(to).sub(v.set(-out, -deep, 0).applyQuaternion(hand));
    const short = HELD.reach.near - v.subVectors(wrist, from).length();
    if (short > 0) wrist.copy(from).addScaledVector(v.addScaledVector(side.set(0, 0, 1).transformDirection(ribs.matrixWorld), 2 * short).normalize(), HELD.reach.near); // (an arm folds only so far: before him, then)
    reachTo(f.armL, f.elbowL, f.handL, wrist, pole);
    f.elbowL.updateWorldMatrix(true, false);
    f.elbowL.getWorldQuaternion(q);
    f.handL.quaternion.copy(had[2]);
    if (r.palm.lengthSq() > 0) eased(f.handL.quaternion.copy(q).invert().multiply(aimed));
    if (was) f.handL.quaternion.copy(q.copy(was[2]).rotateTowards(f.handL.quaternion, HELD.reach.turn * dt)); // (and it is turned no quicker than a hand turns, whichever way round the place would have it from one frame to the next)
    f.elbowL.getWorldQuaternion(q);
    hand.copy(q).multiply(f.handL.quaternion);
  }
  arm.forEach((j, i) => {
    if (was && i < 2) came[i].copy(was[i]).rotateTowards(j.quaternion, HELD.reach.swing * dt); // (nor does his elbow go over from the one side to the other between two frames)
    else came[i].copy(j.quaternion);
  });
  r.was = came.map((c, i) => (was?.[i] ?? new THREE.Quaternion()).copy(c));
  const k = smoothstep(r.k, 0, 1);
  mixUpperArm(f.armL.quaternion.copy(had[0]), came[0], k);
  f.elbowL.quaternion.copy(had[1]).slerp(came[1], k);
  mixWrist(f.handL.quaternion.copy(had[2]), came[2], k);
  f.armL.updateWorldMatrix(false, true);
  return wrist.set(-out, -deep, 0).applyMatrix4(f.handL.matrixWorld).distanceTo(to);
}
