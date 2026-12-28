/**
 * The body behind a blow that strikes at nothing (docs/BOSS_MOTION.md): a thing thrown or loosed, a ray swept round, something called up,
 * a cry, a stare, a drawing in. Most clips of these move an arm, or no more than a jaw, and the rest of the body stands by like a post.
 * What kind of a one it is and when it goes off the simulation says (data/motion/casts.ts); how a body goes with it is a few poses of
 * its trunk in the blow's own time (castPoses.ts), gone through without a stop: the hips first, the trunk after them, the head and the
 * idle arm last. From moment to moment a clip is lent only what it is not doing of that itself; and a foot steps out into a throw, back
 * to haul, or down in a stamp, where the clip leaves it standing. Pure numbers, no Three.js.
 */

import { CAST_POSES } from '../../../data/motion/castPoses';
import type { Cast } from '../../../data/motion/casts';
import { CASTS } from '../../../data/motion/motionTuning';
import type { MotionCasts, MotionPose } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';
import { drift, smooth } from './drift';
import type { Feet } from './feet';
import type { Footwork } from './footwork';
import { add, type Posture } from './posture';
import type { Rig } from './rig';
import { createStand, product, solveStand, vectorOf } from './stand';

const DEG = Math.PI / 180;
const EVERY = 2; // frames: how close together a clip's own body is measured
const ABOUT = 4; // how many of those before and after a moment say how much of itself a clip does there...
const EVENS = 3; // ...and over how many more that is evened out

/** What a clip's own trunk and head may have of a pose already. */
const OWN = ['ahead', 'up', 'aside', 'lean', 'turn', 'tilt', 'nod', 'cock'] as const;
type Own = (typeof OWN)[number];
const CHANNELS = [...OWN, 'raise', 'off', 'reach', 'swell', 'shake'] as const;
type Channel = (typeof CHANNELS)[number];

/** One channel's keys, in the clip's frames, and how fast it goes at each. */
interface Track { at: readonly number[]; is: readonly number[]; goes: readonly number[] }

/** How a clip's own body goes in it: off its first frame, every other one, shares of the height and degrees about the body's own axes. */
interface Body {
  own: Readonly<Record<Own, Float32Array>>;
  busy: Readonly<Record<Own, Float32Array>>; // and how far it is off that at its furthest about each moment
  side: 1 | -1 | 0; // the arm that casts: 1 its left, -1 its right, 0 both or neither
  arms: readonly number[]; // how far each hand goes, off the chest: shares of the height
}

/** The poses of a cast in the frames of its clip, and how much of each is lent. */
interface Course {
  cast: Cast;
  poses: readonly MotionPose[];
  much: number;
  to: number;
  tracks: Readonly<Partial<Record<Channel, Track>>>;
  side: 1 | -1 | 0; // which way the trunk goes with it: the clip's own way, where it has one
}

/** The casting under way: which, how far, and whether its step is taken. */
export interface Casting {
  clip: ModelClip | null;
  frame: number;
  times: number;
  stepped: boolean;
}
export const createCasting = (): Casting => ({ clip: null, frame: 0, times: 0, stepped: false });

const bodies = new WeakMap<ModelClip, Body>();
const courses = new WeakMap<ModelClip, Course>();

/** Which way each channel is said for a cast of the left, about the body's axes. */
const WAY: Readonly<Record<Own, 1 | -1 | 0>> = { ahead: 0, up: 0, aside: 1, lean: 0, turn: -1, tilt: -1, nod: 0, cock: -1 };

function bodyOf(model: CreatureModel, rig: Rig, clip: ModelClip, from: number): Body {
  let body = bodies.get(clip);
  if (body) return body;
  const n = model.bones.length;
  const [pose, stand, first] = [createPose(n), createStand(n), createStand(n)];
  const [q, v] = [new Float32Array(4), new Float32Array(3)];
  const count = Math.floor(clip.frames / EVERY) + 1;
  const own = Object.fromEntries(OWN.map((k) => [k, new Float32Array(count)])) as Record<Own, Float32Array>;
  /** How bone `b` is turned from how it was at first, degrees about the body's axes. */
  const turned = (b: number): Float32Array => {
    const [now, was, o] = [stand.q, first.q, b * 4];
    product(q, 0, now[o], now[o + 1], now[o + 2], now[o + 3], -was[o], -was[o + 1], -was[o + 2], was[o + 3]);
    vectorOf(q, 0, v, 0);
    return v;
  };
  const hands = rig.arms.map(() => ({ x: 0, y: 0, z: 0, fast: 0, far: 0, first: [0, 0, 0] }));
  for (let i = 0; i < count; i++) {
    const f = i * EVERY;
    sampleClip(clip, f, pose);
    solveStand(model, pose, stand);
    if (!f) {
      first.q.set(stand.q);
      first.p.set(stand.p);
    }
    if (rig.hips >= 0) {
      const o = rig.hips * 3;
      [own.aside[i], own.up[i], own.ahead[i]] = [0, 1, 2].map((c) => (stand.p[o + c] - first.p[o + c]) / model.height);
    }
    if (rig.chest >= 0) [own.lean[i], own.turn[i], own.tilt[i]] = Array.from(turned(rig.chest), (a) => a / DEG);
    if (rig.head >= 0) [own.nod[i], , own.cock[i]] = Array.from(turned(rig.head), (a) => a / DEG);
    rig.arms.forEach((arm, k) => {
      const [h, o, c] = [hands[k], arm.hand * 3, Math.max(0, rig.chest) * 3];
      const [x, y, z] = [stand.p[o] - stand.p[c], stand.p[o + 1] - stand.p[c + 1], stand.p[o + 2] - stand.p[c + 2]];
      if (!f) h.first = [x, y, z];
      else if (Math.abs(f - from) < 14) h.fast = Math.max(h.fast, Math.hypot(x - h.x, y - h.y, z - h.z));
      h.far = Math.max(h.far, Math.hypot(x - h.first[0], y - h.first[1], z - h.first[2]) / model.height);
      [h.x, h.y, h.z] = [x, y, z];
    });
  }
  const quick = [1, -1].map((side) => Math.max(0, ...hands.filter((_, k) => rig.arms[k].side === side).map((h) => h.fast)));
  const most = Math.max(...quick);
  const side = most < 0.002 * model.height || Math.min(...quick) > 0.68 * most ? 0 : quick[0] > quick[1] ? 1 : -1;
  const busy = Object.fromEntries(OWN.map((k) => [k, busyOf(own[k])])) as Record<Own, Float32Array>;
  body = { own, busy, side, arms: hands.map((h) => h.far) };
  bodies.set(clip, body);
  return body;
}

/** How far `own` is off nought at its furthest about each moment, evened out: a body that swings through where it began, or spins, is not still as it does, and what it is lent does not leap where its clip does. */
function busyOf(own: Float32Array): Float32Array {
  const at = (v: ArrayLike<number>, i: number): number => v[Math.min(v.length - 1, Math.max(0, i))];
  const most = own.map((_, i) => {
    let far = 0;
    for (let d = -ABOUT; d <= ABOUT; d++) far = Math.max(far, Math.abs(at(own, i + d)));
    return far;
  });
  return most.map((_, i) => {
    let [sum, all] = [0, 0];
    for (let d = -EVENS; d <= EVENS; d++) {
      const share = EVENS + 1 - Math.abs(d);
      sum += share * at(most, i + d);
      all += share;
    }
    return sum / all;
  });
}

/** A track through `keys`: smooth, and never past any of them. */
function trackOf(keys: readonly (readonly [at: number, is: number])[]): Track {
  const at = keys.map((k) => k[0]);
  const is = keys.map((k) => k[1]);
  const slope = at.slice(1).map((t, i) => (is[i + 1] - is[i]) / Math.max(1e-3, t - at[i]));
  const goes = at.map((_, i) => {
    if (!i || i === at.length - 1 || slope[i - 1] * slope[i] <= 0) return 0;
    const [a, b] = [at[i] - at[i - 1], at[i + 1] - at[i]];
    return (3 * (a + b)) / ((2 * b + a) / slope[i - 1] + (b + 2 * a) / slope[i]);
  });
  return { at, is, goes };
}

/** Where a track is at frame `f`. */
function valueOf({ at, is, goes }: Track, f: number): number {
  if (f <= at[0] || f >= at[at.length - 1]) return 0;
  let i = 1;
  while (at[i] < f) i++;
  const over = at[i] - at[i - 1];
  const u = (f - at[i - 1]) / over;
  const [a, b] = [u * u * (3 - 2 * u), u * (1 - u)];
  return is[i - 1] * (1 - a) + is[i] * a + over * b * (goes[i - 1] * (1 - u) - goes[i] * u);
}

/** What a clip has of itself at frame `f`. */
function ownAt(own: Float32Array, f: number): number {
  const u = Math.min(own.length - 1, Math.max(0, f / EVERY));
  const i = Math.min(own.length - 2, Math.floor(u));
  return i < 0 ? own[0] : own[i] + (own[i + 1] - own[i]) * (u - i);
}

/** How far a clip's own `has` goes the way of a track (1) or against it (-1), and how much it goes at all beside it. */
function alike(has: Float32Array, track: Track, much: number): [way: number, share: number] {
  let [both, a, b] = [0, 0, 0];
  has.forEach((own, i) => {
    const pose = valueOf(track, i * EVERY) * much;
    [both, a, b] = [both + own * pose, a + own * own, b + pose * pose];
  });
  return [both / Math.max(1e-9, Math.sqrt(a * b)), Math.sqrt(a / Math.max(1e-9, b))];
}

/** The poses of a cast, in the frames of its clip, and what of them the clip is to be lent. */
function courseOf(clip: ModelClip, cast: Cast, poses: readonly MotionPose[], body: Body, much: number, root: number): Course {
  const known = courses.get(clip);
  if (known && known.cast.from === cast.from && known.poses === poses && known.much === much) return known;
  const { from } = cast;
  const left = clip.frames - from;
  const least = Math.min((CASTS.lasts[cast.kind] ?? 0) * root, 0.4 * left);
  const to = Math.max(from + 1, Math.min(clip.frames - Math.min(CASTS.settles * root, 0.35 * left), Math.max(cast.to, from + least)));
  const beat = CASTS.beats[cast.kind];
  const rounds = beat ? Math.max(1, Math.round((to - from) / (beat * root))) : 1;
  const timed: [at: number, pose: MotionPose, about: 1 | -1][] = []; // when each is, and whether the other way about: every other heave goes over the other shoulder
  for (const pose of poses) if (pose.at <= 1) timed.push([pose.at * from, pose, 1]);
  for (let r = 0; r < rounds; r++) for (const pose of poses) if (pose.at > 1 && pose.at < 2) timed.push([from + ((r + pose.at - 1) * (to - from)) / rounds, pose, r % 2 ? -1 : 1]);
  for (const pose of poses) if (pose.at >= 2) timed.push([to + (pose.at - 2) * (clip.frames - to), pose, rounds % 2 ? 1 : -1]);
  const tracks: Partial<Record<Channel, Track>> = {};
  for (const channel of CHANNELS) {
    const keys: [number, number][] = [[0, 0]];
    for (const [at, pose, about] of timed) {
      const is = pose[channel];
      if (is !== undefined && at > keys[keys.length - 1][0] + 0.5) keys.push([at, channel in WAY && WAY[channel as Own] ? is * about : is]);
    }
    if (keys.length > 1) tracks[channel] = trackOf([...keys, [Math.max(clip.frames, keys[keys.length - 1][0] + 1), 0]]);
  }
  let side: Course['side'] = cast.way || body.side;
  if (tracks.turn && !cast.way) {
    const [way, share] = alike(body.own.turn, tracks.turn, much);
    if (share > CASTS.minds && Math.abs(way) > 0.15) side = way * WAY.turn > 0 ? 1 : -1; // (its trunk goes about in it of itself: that way, then, whatever its arm says)
  }
  const course: Course = { cast, poses, much, to, tracks, side };
  courses.set(clip, course);
  return course;
}

/** What a body is lent to be at `pose`, where its clip has it `busy` far off how it stood: all of it where the clip does nothing, none where it goes as far of itself, the one way or the other, and no jolt between. */
const lent = (pose: number, busy: number): number => (busy >= Math.abs(pose) ? 0 : pose * (1 - smooth(Math.abs(busy / pose))));

/** Which foot steps: across from the arm that casts; of a cast with no arm to it, the one that stands further ahead or behind, as the step goes. */
function footOf(rig: Rig, feet: Feet, side: number, ahead: number): number {
  if (rig.legs.length < 2 || rig.legs.length > 3) return -1; // (a man's two, or two and a cane)
  if (side) return rig.legs.findIndex((l) => l.side === -side);
  const [a, b] = [rig.legs.findIndex((l) => l.side === 1), rig.legs.findIndex((l) => l.side === -1)];
  return feet.at[a * 3 + 2] > feet.at[b * 3 + 2] === ahead > 0 ? a : b;
}

/** Whether its clip leaves foot `i` of `n` standing all the way through. */
function stands(work: Footwork, n: number, i: number, length: number): boolean {
  for (let k = 0; k * n < work.lands.length; k++) {
    if (work.lands[k * n + i] < Infinity || Math.hypot(work.goes[(k * n + i) * 2], work.goes[(k * n + i) * 2 + 1]) > CASTS.shuffles * length) return false;
  }
  return true;
}

/** What a cast is about, and what it may use. */
export interface CastAt {
  cast: Cast; // in the frames of its clip
  clip: ModelClip;
  frame: number;
  time: number; // its own clock, seconds
  seed: number;
  root: number; // the time its size takes, against a man's
  feet: Feet | null;
  work: Footwork | null; // what the clip has its feet do
}

/** Lays the body of a cast on the posture, `amount` of it, and says how far its flesh is swollen by it. */
export function layCast(p: Posture, model: CreatureModel, rig: Rig, spec: MotionCasts, casting: Casting, on: CastAt, amount: number): number {
  const { cast, clip, frame, root } = on;
  if (casting.clip !== clip || frame < casting.frame - 1) [casting.clip, casting.stepped, casting.times] = [clip, false, casting.times + 1];
  casting.frame = frame;
  const its = spec.blows?.[clip.name];
  const kinds = spec.poses?.[cast.kind];
  const poses = its !== undefined ? its : kinds !== undefined ? kinds : CAST_POSES[cast.kind];
  if (!poses || amount <= 0) return 0;
  const body = bodyOf(model, rig, clip, cast.from);
  const course = courseOf(clip, cast, poses, body, spec.much * Math.min(1, CASTS.hurried + ((1 - CASTS.hurried) * cast.from) / (CASTS.full * root)), root);
  const { tracks, to, much: goes } = course;
  const said = casting.times * 3.7 + on.seed * 40;
  const side = course.side || (drift(said, 2) >= 0 ? 1 : -1);
  const much = amount * (0.95 + 0.1 * drift(said, 5)); // (never twice the same)
  const plain = (channel: Channel): number => {
    const track = tracks[channel];
    return track ? valueOf(track, frame - CASTS.behind[channel] * root) * goes * much : 0;
  };
  /** What it is lent of a channel, about the body's own axes. */
  const lends = (channel: Own): number => {
    const track = tracks[channel];
    if (!track) return 0;
    const pose = valueOf(track, frame - CASTS.behind[channel] * root) * goes * (WAY[channel] ? WAY[channel] * side : 1);
    return lent(pose, ownAt(body.busy[channel], frame)) * much;
  };
  const h = model.height;
  p.move[0] += lends('aside') * h;
  p.move[1] += lends('up') * h;
  p.move[2] += lends('ahead') * h;
  const [lean, turn, tilt] = [lends('lean') * DEG, lends('turn') * DEG, lends('tilt') * DEG];
  const low = rig.trunk.length ? CASTS.hips : 1; // (one of a single mass goes over whole)
  add(p.hips, low * lean, low * turn, low * tilt);
  add(p.chest, lean, turn, tilt);
  add(p.head, lends('nod') * DEG, CASTS.head * turn, lends('cock') * DEG);
  const [raise, off, reach, hard] = [plain('raise') * DEG, plain('off') * DEG, plain('reach') * DEG, plain('shake') * DEG];
  const t = (2 * Math.PI * CASTS.shakes * on.time) / Math.sqrt(root);
  if (hard) { // it trembles with it, and heaves: a strain is never held still
    const s = (2 * Math.PI * CASTS.heaves * on.time) / Math.sqrt(root);
    const heave = Math.sin(s) + 0.4 * Math.sin(1.63 * s + 1.7);
    add(p.chest, hard * (0.5 * Math.sin(t) + 1.1 * heave), 0.3 * hard * Math.sin(1.31 * t + 1), hard * (0.4 * Math.sin(0.87 * t + 2) + 0.7 * Math.sin(0.71 * s + 2)));
    add(p.head, hard * (0.6 * Math.sin(1.13 * t + 0.5) - 0.5 * heave), 0, 0.5 * hard * Math.sin(0.93 * t + 4));
    p.move[1] += CASTS.sinks * hard * heave * h;
  }
  rig.arms.forEach((arm, k) => {
    if (rig.legs.some((l) => l.bones.includes(arm.upper))) return; // (it leans on a cane with that one)
    add(p.shoulder, 0, 0, arm.side * raise, k);
    add(p.upper, 0, 0, -0.75 * arm.side * raise, k);
    if (arm.side !== body.side) { // (the one that has no part in it goes out from the body and swings against the other, and its elbow gives)
      const free = Math.max(0, 1 - body.arms[k] / CASTS.arm);
      add(p.upper, -reach * free, 0, arm.side * off * free, k);
      add(p.fore, -(0.5 * Math.abs(off) + 0.7 * Math.max(0, reach)) * free, 0, 0, k);
    }
    if (hard) {
      const s = (2 * Math.PI * CASTS.heaves * on.time) / Math.sqrt(root) - 0.9 - 0.5 * k; // (after the trunk, and never the two at once)
      add(p.upper, 0.8 * hard * Math.sin(1.07 * t + 2 * k), 0, 1.3 * hard * arm.side * Math.sin(s), k);
      add(p.fore, hard * (1.4 * Math.sin(1.21 * t + 3 * k + 1) - 1.6 * Math.sin(s - 0.6)), 0, 0.8 * hard * Math.sin(1.03 * t + 3 * k), k);
    }
  });

  // its step
  const steps = CASTS.steps[cast.kind];
  if (steps && on.feet && on.work && !casting.stepped && (spec.step ?? 1) > 0) {
    const over = CASTS.over * (steps.slow ?? 1) * root;
    const begins = steps.at < 1 ? steps.at * cast.from : cast.from - over * 60;
    if (frame >= begins && frame < to) {
      casting.stepped = true;
      const i = footOf(rig, on.feet, body.side, steps.ahead);
      if (i >= 0 && stands(on.work, rig.legs.length, i, rig.legs[i].length)) {
        const high = steps.high * rig.legs[i].length;
        const until = to + (steps.until - 2) * (clip.frames - to);
        if (steps.ahead) on.feet.puts(i, 0, steps.ahead * (spec.step ?? 1) * spec.much * h, over, high, (until - frame) / 60);
        else on.feet.snatch(i, over, high * (spec.step ?? 1));
      }
    }
  }
  return plain('swell');
}
