/**
 * The investigator's body as a blow goes through it (docs/IMPACT.md §4; numbers in data/struckTuning.ts). Laid over whatever he is doing, after his pose is made and eased and before what hangs
 * on him is swung. A blow throws the part it met at once and the rest of him after it, each a little later and on a spring of its own: his head goes round and his neck after it, his hips go
 * from under a blow at his belly while his ribs come down over it, an arm is flung, hangs, and is held to him, a leg gives. What he then does about it (a hand to the place, a fold held without
 * breath, a leg favoured) shifts where those springs come to rest, so nothing is put anywhere at once and a second blow is only more of the same.
 *
 * His boots stand where they stood: his hips are moved over them and his legs are solved again (playerRig.ts). It is only seen: his place, his frame and his controls are the simulation's, which
 * does not know of it. One `StruckBody` to a figure; at rest it is exactly at rest, and the figure is not touched.
 */

import * as THREE from 'three';
import { PLAYER_FRAME, type PlayerJoint } from '../data/player/playerIndex';
import { STRUCK as T, STRUCK_GIVES, STRUCK_PARTS, STRUCK_SPRING, type StruckPart } from '../data/struckTuning';
import { AIL_CARRY } from '../data/ailLook';
import type { Carriage } from './ails/carriage';
import { mixUpperArm, mixWrist } from './armMix';
import { reach, type Limb } from './armReach';
import type { Figure } from './figures';
import type { Ground } from './gait';
import type { Footing } from './playerFooting';
import { bodyNow, clearanceOf, copyBody, liftHeel, newBody, reachBoots, setBody, setUpper, type BodyPose } from './playerRig';
import type { Zone } from './struckHim';
import { endOf, layWeapon } from './weaponGround';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const N = STRUCK_PARTS.length;
const PART = Object.fromEntries(STRUCK_PARTS.map((p, i) => [p, i * 3])) as Readonly<Record<StruckPart, number>>;

/** A blow in his own frame (at his feet, +z ahead, his right −x). `jolt`: it is felt and no more, and no hand goes to it. */
export interface Taken {
  zone: Zone;
  at: THREE.Vector3;
  dir: THREE.Vector3;
  weight: number; // 0..1
  guarded: boolean;
  jolt?: boolean;
}

/** A thing he does about it: how far he is into it, when it begins, till when it is kept, and how much of it. */
interface Act {
  k: number;
  v: number;
  from: number;
  until: number;
  level: number;
}
const newAct = (): Act => ({ k: 0, v: 0, from: 0, until: -1, level: 0 });

interface Coming { part: number; at: number; x: number; y: number; z: number }

export type Doing = keyof typeof T.shares;

export interface StruckBody {
  awake: boolean;
  clock: number; // seconds since it was made: stands as he stands in a blow's stop
  x: Float64Array; // three numbers a part: how it is turned from where his pose has it, about the axes of his own frame (the hips: carried, metres)
  v: Float64Array;
  coming: Coming[]; // the blow on its way out through him
  owed: number; // of the speed a blow gives his hips downward, what they have yet to gain: he falls no faster than weight and a blow take him, or his knees would leap through his coat
  clutch: Act;
  spot: THREE.Vector3; // where on his belly, in his waist's frame
  spotOut: THREE.Vector3;
  fold: Act;
  wind: Act;
  droop: Act;
  breath: number; // when he gets his breath again (-1: he has it)
  hang: [Act, Act]; // right, left
  close: [Act, Act];
  buckle: [Act, Act];
  limp: [number, number];
  cycle: [number, number]; // where each boot was in its stride
  phase: number;
  going: number; // 0 standing, 1 on his way
  share: { up: number; low: number; arms: number; acts: number; ails: number };
  ails: Carriage | null; // how he carries himself under what ails him, while anything does (ails/carriage.ts)
}

export const newStruckBody = (): StruckBody => ({
  awake: false, clock: 0, x: new Float64Array(N * 3), v: new Float64Array(N * 3), coming: [], owed: 0,
  clutch: newAct(), spot: new THREE.Vector3(0, 0.16, 0.13), spotOut: new THREE.Vector3(0, 0, 1), fold: newAct(), wind: newAct(), droop: newAct(), breath: -1,
  hang: [newAct(), newAct()], close: [newAct(), newAct()], buckle: [newAct(), newAct()], limp: [0, 0], cycle: [0, 0], phase: 0, going: 0,
  share: { ...T.shares.carried }, ails: null,
});

const at = (j: PlayerJoint): THREE.Vector3 => new THREE.Vector3(...PLAYER_FRAME[j].at);
const [CHEST, HEAD] = [at('chest'), at('head')];
const [CLAV, ARM] = [[at('clavR'), at('clavL')], [at('armR'), at('armL')]];
const [UPPER, FORE] = [-PLAYER_FRAME.elbowR.at[1], -PLAYER_FRAME.handR.at[1]];
const OUT = [-1, 1] as const; // toward the outside of him: his right is −x

/** How hard a blow of this weight is: a light one is still a blow. */
export const forceOf = (weight: number): number => lerp(T.force[0], T.force[1], clamp(weight, 0, 1));
const between = (r: readonly [number, number] | readonly number[], k: number): number => lerp(r[0], r[1], k);

/** The speed that throws a spring to one radian at its furthest. */
const THROW = STRUCK_PARTS.map((p) => {
  const { hz, damping: d } = STRUCK_SPRING[p];
  const w = 2 * Math.PI * hz;
  const s = Math.sqrt(1 - d * d);
  return w / Math.exp((-d / s) * Math.atan2(s, d));
});

function send(s: StruckBody, part: StruckPart, after: number, x: number, y: number, z: number): void {
  if (x || y || z) s.coming.push({ part: PART[part], at: s.clock + after, x, y, z });
}

function begin(a: Act, now: number, after: number, hold: number, level: number): void {
  if (a.until < now) a.from = now + after;
  a.until = Math.max(a.until, now + after + hold);
  a.level = Math.max(a.level * (a.k > 0.02 ? 1 : 0), level);
}

const [arm, d2, p2, w2] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [qa, qb, qc, qd] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];

/** The way an arm he is struck on goes: along the blow, but not into his own ribs: it slides across before them. */
function flungWay(d: THREE.Vector3, side: 0 | 1, out: THREE.Vector3): THREE.Vector3 {
  out.copy(d);
  const inward = -OUT[side] * d.x;
  if (inward > 0) {
    out.x *= 1 - 0.85 * inward;
    out.z += T.arm.across * inward * (d.z < -0.35 ? -1 : 1);
  }
  return out.normalize();
}

/** How far up an arm's hand is, 0 (below his ribs) to 1 (at his shoulder): thrown inward from there, it and what it holds would go through his face. */
function raised(b: BodyPose, side: 0 | 1): number {
  const i = side ? 16 : 0;
  upperNow(b, side, qa);
  const y = off.set(0, -UPPER, 0).applyQuaternion(qa).y + off.set(0, -FORE, 0).applyQuaternion(qa.multiply(qb.fromArray(b.arms, i + 8))).y;
  return smoothstep(y, -0.32, -0.12);
}

/** He takes a blow. `f`: the figure as it is posed now. */
export function takeBlow(s: StruckBody, f: Figure, b: Taken): void {
  const { zone, at: p, dir: d } = b;
  if (![p.x, p.y, p.z, d.x, d.y, d.z, b.weight].every(Number.isFinite) || d.lengthSq() < 1e-6) return;
  const w = clamp(b.weight, 0, 1);
  const k = forceOf(w);
  const side: 0 | 1 = zone.endsWith('L') ? 1 : 0;
  const kind = b.guarded ? 'guard' : zone.startsWith('arm') ? 'arm' : zone.startsWith('leg') ? 'leg' : (zone as 'head' | 'chest' | 'belly' | 'back');
  s.awake = true;

  bodyNow(f, NOW, false);
  p2.copy(CHEST).applyQuaternion(NOW.torso).add(NOW.hips); // his spine, at his ribs' foot; for a blow on the head, at its middle
  if (kind === 'head') p2.add(w2.copy(HEAD).applyQuaternion(NOW.chest)).add(w2.set(0, 0.11, 0.01).applyQuaternion(NOW.head));
  const off = clamp(((p.z - p2.z) * d.x - (p.x - p2.x) * d.z) / (kind === 'head' ? 0.09 : 0.15), -1, 1); // how far off his axis it met him, and to which side it turns him
  const down = Math.max(0, -d.y);
  for (const g of STRUCK_GIVES[kind]) {
    const { part, at: after, lean = 0, twist = 0, bow = 0, push = 0, drop = 0 } = g;
    if (part === 'hips') send(s, part, after, push * d.x * k, -(drop + 0.05 * down) * k, push * d.z * k);
    else send(s, part, after, (lean * d.z + bow + (part === 'head' && kind === 'head' ? -0.55 * lean * d.y : 0.2 * down * Math.abs(lean))) * k, twist * off * k, -lean * d.x * k);
  }

  const spread = T.spread[kind];
  for (const i of [0, 1] as const) {
    const [clav, up, fore, hand] = i ? (['clavL', 'armL', 'foreL', 'handL'] as const) : (['clavR', 'armR', 'foreR', 'handR'] as const);
    const shoulders = (T.shoulders[kind] ?? 0) * k;
    if (shoulders) send(s, clav, 0.01 + 0.02 * i, 0, -OUT[i] * shoulders, 0);
    if (kind === 'guard') {
      arm.set(0, -1, 0).applyQuaternion(upperNow(NOW, i, qa)).cross(d).multiplyScalar(T.guard.arm * k);
      send(s, up, 0.012 * i, arm.x, arm.y, arm.z);
      send(s, fore, 0.02 + 0.015 * i, T.guard.bend * k, 0, 0);
      send(s, clav, 0.03, 0, OUT[i] * T.guard.clav * k, 0);
    } else if (kind === 'arm' && i === side) {
      const a = T.arm;
      const high = raised(NOW, i);
      flungWay(d, i, d2);
      if (high && -OUT[i] * d2.x > 0) d2.x *= 1 - high;
      arm.set(0, -1, 0).applyQuaternion(upperNow(NOW, i, qa)).cross(d2);
      if (arm.lengthSq() < 0.1) arm.set(-d2.z, 0, d2.x); // (struck along its own length)
      arm.multiplyScalar(a.fling * k * (1 - a.high * high));
      send(s, up, 0, arm.x, arm.y * 0.5, arm.z);
      send(s, clav, 0.02, 0, a.clav * k * (OUT[i] * -d2.z), a.clav * 0.5 * k * OUT[i]);
      send(s, fore, 0.05, (0.35 - d2.z) * a.bend * k, 0, 0);
      send(s, hand, 0.1, -0.6 * d2.z * k, 0, 0.5 * d2.x * k);
    } else if (spread) { // thrown out to steady him, the one on the far side of the blow a little sooner
      const late = 0.05 + 0.03 * i + (OUT[i] * d.x > 0.3 ? -0.03 : 0);
      send(s, up, late, spread.back * k, 0, OUT[i] * spread.out * k);
      send(s, fore, late + 0.05, 0.4 * Math.abs(spread.out) * k, 0, 0);
      send(s, hand, late + 0.1, 0.25 * k, 0, OUT[i] * 0.2 * k);
    } else if (kind === 'arm') {
      send(s, up, 0.09, 0, 0, OUT[i] * T.arm.out * k);
      send(s, fore, 0.13, 0.15 * k, 0, 0);
    }
  }
  if (b.jolt || b.guarded) return;

  if (kind === 'belly') {
    begin(s.fold, s.clock, 0.05, between(T.fold.hold, w), 0.45 + 0.55 * w);
    s.breath = Math.max(s.breath, s.clock + 0.05 + between(T.fold.hold, w));
    if (w >= T.clutch.from) {
      begin(s.clutch, s.clock, T.clutch.at, between(T.clutch.hold, w), 1);
      s.spot.copy(p).sub(NOW.hips).applyQuaternion(qa.copy(NOW.torso).invert());
      s.spotOut.set(s.spot.x, 0, Math.max(0.02, s.spot.z)).normalize();
    }
  } else if (kind === 'chest') {
    begin(s.wind, s.clock, 0.1, between(T.wind.hold, w), 0.4 + 0.6 * w);
    s.breath = Math.max(s.breath, s.clock + 0.1 + between(T.wind.hold, w));
  } else if (kind === 'head' && w > T.daze.from) begin(s.droop, s.clock, 0.22, T.daze.hold * w, (w - T.daze.from) / (1 - T.daze.from));
  else if (kind === 'arm' && w >= 0.06) {
    begin(s.hang[side], s.clock, 0.1, between(T.arm.hang, w), 0.4 + 0.6 * w);
    begin(s.close[side], s.clock, 0.1 + between(T.arm.hang, w), between(T.arm.hold, w), 0.5 + 0.5 * w);
  } else if (kind === 'leg') {
    begin(s.buckle[side], s.clock, 0, 0.09 + 0.16 * w, Math.min(1.25, k));
    if (w >= T.leg.limp.from) s.limp[side] = Math.min(1, s.limp[side] * 0.6 + lerp(T.leg.limp.light, 1, w));
  }
}

/** The upper arm turned from upright, of a body. */
function upperNow(b: BodyPose, side: 0 | 1, out: THREE.Quaternion): THREE.Quaternion {
  const i = side ? 16 : 0;
  return out.copy(b.chest).multiply(qd.fromArray(b.arms, i)).multiply(qd.fromArray(b.arms, i + 4));
}

/** One thing he does, on toward what it is now or out of it: it sets out quickly and is let go slowly. */
function act(a: Act, now: number, dt: number, allow: number, quick = 13, slow = 6): void {
  const to = now >= a.from && now < a.until ? a.level * allow : 0;
  const w = to > a.k ? quick : allow < 0.5 ? 1.8 * slow : slow;
  const push = (a.v + w * (a.k - to)) * dt; // (critically damped: it comes there and stays)
  const fade = Math.exp(-w * dt);
  a.k = to + (a.k - to + push) * fade;
  a.v = (a.v - w * push) * fade;
  if (to === 0 && a.k < 1e-3 && Math.abs(a.v) < 1e-2) [a.k, a.v, a.level] = [0, 0, a.until < now ? 0 : a.level];
}
const over = (a: Act, now: number): boolean => a.k === 0 && a.v === 0 && a.until < now;

const goal = new Float64Array(N * 3);
const stance = (cycle: number): number => (cycle < 0.5 ? Math.sin(2 * Math.PI * cycle) ** 2 : 0);

/** Where each part's spring would rest: by what he does about the blow, and by the part that carries it. */
function goals(s: StruckBody): void {
  goal.fill(0);
  const add = (part: StruckPart, x: number, y: number, z: number): void => {
    const i = PART[part];
    goal[i] += x;
    goal[i + 1] += y;
    goal[i + 2] += z;
  };
  const { clock: now } = s;
  if (s.fold.k) {
    add('waist', T.fold.waist * s.fold.k, 0, 0);
    add('ribs', T.fold.ribs * s.fold.k, 0, 0);
    add('head', (T.fold.head + 0.6 * T.fold.ribs) * s.fold.k, 0, 0); // (his eyes stay on the thing that did it)
    add('hips', 0, -T.fold.drop * s.fold.k, -T.fold.back * s.fold.k);
  }
  if (s.wind.k) {
    add('ribs', T.wind.ribs * s.wind.k, 0, 0);
    add('head', T.wind.head * s.wind.k, 0, 0);
    for (const i of [0, 1] as const) add(i ? 'clavL' : 'clavR', 0, -OUT[i] * T.wind.shoulders * s.wind.k, 0);
  }
  if (s.breath >= 0 && now > s.breath) {
    const u = (now - s.breath) / T.breath.seconds;
    if (u >= 1) s.breath = -1;
    else {
      const k = Math.sin(Math.PI * u ** 0.75) ** 2 * Math.min(1, s.share.acts);
      add('ribs', -T.breath.rise * k, 0, 0);
      add('head', -0.5 * T.breath.rise * k, 0, 0);
      for (const i of [0, 1] as const) add(i ? 'clavL' : 'clavR', 0, 0, OUT[i] * T.breath.shoulders * k);
    }
  }
  if (s.droop.k) {
    const t = 2 * Math.PI * T.daze.hz * (now - s.droop.from);
    const k = s.droop.k;
    add('head', T.daze.droop * k, 0.5 * T.daze.sway * Math.sin(t + 0.9) * k, 1.4 * T.daze.sway * Math.sin(t) * k);
    add('ribs', 0.25 * T.daze.droop * k, 0, T.daze.sway * Math.sin(t - 0.5) * k);
    add('hips', 0.5 * T.daze.sway * Math.sin(t - 0.9) * k, -0.012 * k, 0);
  }
  for (const i of [0, 1] as const) {
    const out = OUT[i];
    const b = s.buckle[i].k;
    if (b) {
      add('pelvis', 0, 0, -out * T.leg.tilt * b);
      add('waist', 0, 0, out * 0.4 * T.leg.tilt * b);
      add('hips', out * T.leg.onto * b, 0, 0);
    }
    const l = s.limp[i];
    if (!l) continue;
    const L = T.leg;
    const going = l * s.going * stance(s.cycle[i]) * Math.min(1, 2 * s.share.acts);
    const still = l * (1 - s.going) * Math.min(1, 2 * s.share.acts);
    // going: he comes down on it, dips, and is off it as soon as he can be, thrown toward the good one
    add('hips', -out * (L.going.off * going + L.standing.off * still), -L.going.dip * going, 0);
    add('pelvis', 0, 0, -out * (L.going.lean * 0.6 * going + L.standing.tilt * still));
    add('waist', L.going.bow * going, 0, 0);
    add('ribs', L.going.bow * going, 0, out * (L.going.lean * going + L.standing.lean * still));
    add('head', L.going.nod * going, 0, 0.3 * out * L.going.lean * going);
    add(i ? 'armR' : 'armL', 0, 0, -out * L.going.arm * going); // (the arm on the other side goes out)
  }
  // an arm goes after the shoulder that carries it, a little late
  const r = PART.ribs;
  for (const up of ['armR', 'armL'] as const) for (let c = 0; c < 3; c++) goal[PART[up] + c] += T.follow.arm * s.x[r + c];
}

/** What he is doing, `dt` seconds on. `phase`: his stride's (the right heel strikes at 0, the left half way round); `speed` m/s. */
export function stepStruck(s: StruckBody, dt: number, doing: Doing, speed: number, phase: number): void {
  if (!s.awake) return;
  if (!(dt > 0)) return;
  dt = Math.min(dt, 0.1);
  const want = T.shares[doing];
  const ease = 1 - Math.exp(-T.share * dt);
  for (const k of ['up', 'low', 'arms', 'acts', 'ails'] as const) s.share[k] += (want[k] - s.share[k]) * ease;
  s.going += ((speed > 0.4 ? 1 : 0) - s.going) * (1 - Math.exp(-7 * dt));
  for (const i of [0, 1] as const) {
    const was = s.cycle[i];
    const now = (((phase / (2 * Math.PI) - 0.5 * i) % 1) + 1) % 1;
    s.cycle[i] = now;
    if (!s.limp[i]) continue;
    if (speed > 0.4 && was < 0.5 && now >= 0.5) s.limp[i] *= T.leg.limp.steps;
    else if (speed <= 0.4) s.limp[i] *= Math.exp(-T.leg.limp.stand * dt);
    if (s.limp[i] < T.leg.limp.gone) s.limp[i] = Math.max(0, s.limp[i] - T.leg.limp.gone * T.leg.limp.fade * 2 * dt);
  }
  s.phase = phase;
  const n = Math.max(1, Math.ceil(dt / T.step));
  const h = dt / n;
  const allow = want.acts;
  for (let step = 0; step < n; step++) {
    s.clock += h;
    act(s.fold, s.clock, h, allow, 16, 5);
    act(s.wind, s.clock, h, allow, 14, 5);
    act(s.droop, s.clock, h, allow, 9, 2.6);
    act(s.clutch, s.clock, h, allow, 15, 5);
    for (const i of [0, 1] as const) {
      act(s.hang[i], s.clock, h, allow, 14, 7);
      act(s.close[i], s.clock, h, allow, 7, 3.6);
      act(s.buckle[i], s.clock, h, want.low, 22, 7);
    }
    for (let i = s.coming.length - 1; i >= 0; i--) {
      const c = s.coming[i];
      if (c.at > s.clock) continue;
      const to = THROW[c.part / 3];
      s.v[c.part] += c.x * to;
      if (c.part === PART.hips) s.owed += c.y * to;
      else s.v[c.part + 1] += c.y * to;
      s.v[c.part + 2] += c.z * to;
      s.coming.splice(i, 1);
    }
    const falls = clamp(s.owed, -T.falls * h, T.falls * h);
    s.owed -= falls;
    s.v[PART.hips + 1] += falls;
    goals(s);
    for (let part = 0; part < N; part++) {
      const { hz } = STRUCK_SPRING[STRUCK_PARTS[part]];
      const damping = STRUCK_SPRING[STRUCK_PARTS[part]].damping + (part < PART.clavR / 3 ? T.fold.stay * s.fold.k : 0); // (folded over a blow he does not spring up from it)
      const w = 2 * Math.PI * hz;
      for (let c = part * 3; c < part * 3 + 3; c++) {
        s.v[c] += (w * w * (goal[c] - s.x[c]) - 2 * damping * w * s.v[c]) * h;
        s.x[c] += s.v[c] * h;
      }
    }
  }
  const moving = !!s.ails || s.coming.length > 0 || Math.abs(s.owed) > 1e-6 || s.limp[0] > 0 || s.limp[1] > 0 || s.breath >= 0 || ![s.clutch, s.fold, s.wind, s.droop, ...s.hang, ...s.close, ...s.buckle].every((a) => over(a, s.clock));
  if (moving) return;
  for (let c = 0; c < N * 3; c++) if (Math.abs(s.x[c]) > T.still || Math.abs(s.v[c]) > 20 * T.still) return;
  calm(s);
}

/** All of him is at rest: nothing is laid on him at all. */
export function calm(s: StruckBody): void {
  s.x.fill(0);
  s.v.fill(0);
  s.coming.length = 0;
  s.owed = 0;
  s.limp = [0, 0];
  s.breath = -1;
  s.ails = null;
  for (const a of [s.clutch, s.fold, s.wind, s.droop, ...s.hang, ...s.close, ...s.buckle]) Object.assign(a, { k: 0, v: 0, from: 0, until: -1, level: 0 });
  Object.assign(s.share, T.shares.carried);
  s.awake = false;
}

const vec = (): THREE.Vector3 => new THREE.Vector3();
const [NOW, B] = [newBody(), newBody()];
const [hips, pelvis, waist, ribs, head] = [vec(), vec(), vec(), vec(), vec()];
const [off, axis, S, target, fingers, thumb, pole, nrm] = [vec(), vec(), vec(), vec(), vec(), vec(), vec(), vec()];

/** Where a part is thrown to, held softly under the most it may go. */
function thrown(s: StruckBody, part: StruckPart, k: number, out: THREE.Vector3): THREE.Vector3 {
  const { most } = STRUCK_SPRING[part];
  out.fromArray(s.x, PART[part]);
  const m = out.length();
  return m > 1e-9 ? out.multiplyScalar((k * most * Math.tanh(m / most)) / m) : out;
}

/** `a` no further from `b` than a joint goes. */
function within(a: THREE.Vector3, b: THREE.Vector3, most: number): void {
  off.copy(a).sub(b);
  const m = off.length();
  if (m > 1e-6) a.copy(b).addScaledVector(off, (most * Math.tanh(m / most)) / m);
}

function turnBy(v: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  const m = v.length();
  return m > 1e-9 ? out.setFromAxisAngle(axis.copy(v).divideScalar(m), m) : out.identity();
}

/** The free arm's own: a figure's arm that is reached with, and read back. */
const LIMB: Limb = { arm: new THREE.Object3D(), elbow: new THREE.Object3D(), hand: new THREE.Object3D(), upper: UPPER, fore: FORE };

/** An arm (0 right, 1 left) toward where its hand would be at `target`, its fingers along `fingers`, its thumb to `thumb` and its elbow to `pole` (his own frame), by `k`; `wrist` false: the hand is left as it is turned on the forearm. */
function handTo(b: BodyPose, side: 0 | 1, k: number, wrist: boolean): void {
  if (k <= 0) return;
  const i = side ? 16 : 0;
  qa.copy(b.chest).multiply(qb.fromArray(b.arms, i)); // the collarbone, from upright
  S.copy(CHEST).applyQuaternion(b.torso).add(b.hips).add(off.copy(CLAV[side]).applyQuaternion(b.chest));
  qb.copy(qa).invert();
  target.sub(S).applyQuaternion(qb);
  for (const w of [fingers, thumb, pole]) w.applyQuaternion(qb);
  LIMB.arm.position.copy(ARM[side]);
  reach(LIMB, target.toArray(), fingers.toArray(), pole.toArray(), thumb.toArray());
  mixUpperArm(qa.fromArray(b.arms, i + 4), qb.copy(LIMB.arm.quaternion), k).toArray(b.arms, i + 4);
  qa.fromArray(b.arms, i + 8).slerp(LIMB.elbow.quaternion, k).toArray(b.arms, i + 8);
  if (!wrist) return;
  const bend = 2 * Math.acos(clamp(Math.abs(LIMB.hand.quaternion.w), 0, 1));
  qb.identity().slerp(LIMB.hand.quaternion, Math.min(1, 1.25 / Math.max(bend, 1e-3))); // (no further than a wrist goes)
  mixWrist(qa.fromArray(b.arms, i + 12), qb, k).toArray(b.arms, i + 12);
}

/** His own frame's way of a direction turned with his waist. */
const withWaist = (b: BodyPose, v: THREE.Vector3): THREE.Vector3 => v.applyQuaternion(b.torso);

/** A hand on his belly where it was struck. */
function clutching(b: BodyPose, s: StruckBody, side: 0 | 1, k: number): void {
  const out = OUT[side];
  nrm.copy(s.spotOut);
  target.set(clamp(s.spot.x, -0.11, 0.11), clamp(s.spot.y, 0.08, 0.27), 0).addScaledVector(nrm, 0); // on his coat's front there, the palm's thickness off it
  const deep = 0.142;
  target.z = deep * Math.sqrt(Math.max(0.2, 1 - (target.x / 0.2) ** 2));
  fingers.set(-out, 0.22, 0).addScaledVector(nrm, out * nrm.x);
  fingers.normalize();
  thumb.set(0, 1, 0);
  target.addScaledVector(nrm, 0.03).addScaledVector(fingers, -0.085);
  pole.set(out * 0.75, -0.8, -0.45);
  withWaist(b, target).add(b.hips);
  for (const v of [fingers, thumb, pole]) withWaist(b, v);
  handTo(b, side, k, true);
}

/** A struck arm held in to him: across his belly, or, the hand full, its elbow in at his side and what it holds let down. */
function holding(b: BodyPose, side: 0 | 1, k: number, full: boolean): void {
  const out = OUT[side];
  if (full) target.set(out * 0.25, 0.08, 0.2);
  else target.set(out * 0.055, 0.17, 0.2);
  fingers.set(-out, 0.05, 0.1).normalize();
  thumb.set(0, 1, 0.15);
  pole.set(out * 0.3, -1, -0.5);
  withWaist(b, target).add(b.hips);
  for (const v of [fingers, thumb, pole]) withWaist(b, v);
  handTo(b, side, k, !full);
}

/** A struck arm that hangs: straight down of its own weight from wherever his shoulder is. */
function hanging(b: BodyPose, side: 0 | 1, k: number): void {
  if (k <= 0) return;
  const i = side ? 16 : 0;
  const out = OUT[side];
  const yaw = 2 * Math.atan2(b.chest.y * Math.sign(b.chest.w || 1), Math.abs(b.chest.w));
  qc.setFromAxisAngle(axis.set(0, 1, 0), yaw).multiply(qd.setFromAxisAngle(axis.set(0, 0, 1), out * 0.13)).multiply(qd.setFromAxisAngle(axis.set(1, 0, 0), -0.05));
  qb.copy(b.chest).multiply(qd.fromArray(b.arms, i)).invert().multiply(qc);
  mixUpperArm(qa.fromArray(b.arms, i + 4), qb, k).toArray(b.arms, i + 4);
  qa.fromArray(b.arms, i + 8).slerp(qb.setFromAxisAngle(axis.set(1, 0, 0), -0.24), k).toArray(b.arms, i + 8);
  mixWrist(qa.fromArray(b.arms, i + 12), qb.setFromAxisAngle(axis.set(1, 0, 0), -0.12), 0.8 * k).toArray(b.arms, i + 12);
}

/** What the overlay must know of him this frame. `hands`: how far each hand (right, left) has nothing to hold it: 1 quite free, 0 at work. `seated`: on a mount: his waist and up alone. */
export interface Manner {
  footing?: Footing;
  hands: readonly [number, number];
  full: readonly [boolean, boolean]; // something is in it
  weapon?: string;
  ground?: Ground;
  snow?: number;
  seated?: boolean;
}

const end = vec();

/** How far an elbow is bent, radians. */
function bendOf(b: BodyPose, side: 0 | 1): number {
  off.set(0, -1, 0).applyQuaternion(qa.fromArray(b.arms, (side ? 16 : 0) + 8));
  return Math.atan2(off.z, -off.y);
}

/** The elbow of `from`, bent to `to` in `out`: one way, no further than straight, and no further than a man's goes, or than his pose has it. */
function bendTo(from: BodyPose, out: BodyPose, side: 0 | 1, to: number): void {
  const now = bendOf(from, side);
  const own = bendOf(NOW, side);
  to = clamp(to, Math.min(own, 0.06), Math.max(own, T.joints.elbow));
  qa.fromArray(from.arms, (side ? 16 : 0) + 8);
  qa.premultiply(qb.setFromAxisAngle(axis.set(1, 0, 0), now - to)).toArray(out.arms, (side ? 16 : 0) + 8);
}

/** Lays it on the pose made. Nothing at all, when there is nothing to lay. */
export function layStruck(f: Figure, s: StruckBody, m: Manner): void {
  if (!s.awake || !f.chest || !f.clavR || !f.clavL) return;
  const { up, arms } = s.share;
  const low = m.seated ? 0 : s.share.low < 0.01 ? 0 : s.share.low;
  copyBody(bodyNow(f, NOW), B);
  thrown(s, 'hips', low, hips);
  thrown(s, 'pelvis', low, pelvis);
  thrown(s, 'waist', up, waist);
  thrown(s, 'ribs', up, ribs);
  thrown(s, 'head', up, head);
  const ails = s.ails;
  const ill = ails ? s.share.ails * AIL_CARRY.his : 0;
  if (ails) { // (no spring of his: a shiver is quicker than any of them)
    waist.addScaledVector(off.fromArray(ails.waist), ill);
    ribs.addScaledVector(off.fromArray(ails.waist).add(p2.fromArray(ails.ribs)), ill);
    head.addScaledVector(off.add(p2.fromArray(ails.head)), ill);
    if (low > 0) hips.addScaledVector(off.fromArray(ails.hips), ill);
  }
  within(waist, pelvis, T.joints.waist);
  within(ribs, waist, T.joints.ribs);
  within(head, ribs, T.joints.neck);
  B.hips.add(hips);
  B.body.premultiply(turnBy(pelvis, qa));
  B.torso.premultiply(turnBy(waist, qa));
  B.chest.premultiply(turnBy(ribs, qa));
  B.head.premultiply(turnBy(head, qa));

  for (const i of [0, 1] as const) {
    const [clav, upper, fore, hand] = i ? (['clavL', 'armL', 'foreL', 'handL'] as const) : (['clavR', 'armR', 'foreR', 'handR'] as const);
    const j = i ? 16 : 0;
    const k = up * arms;
    upperNow(NOW, i, qc);
    qa.fromArray(NOW.arms, j).premultiply(turnBy(thrown(s, clav, k, off), qb)).toArray(B.arms, j);
    // his arm from upright: gone as far as its own spring has it, or, as much as he is using it, with his ribs
    thrown(s, upper, 1, p2);
    if (ails) p2.addScaledVector(off.fromArray(ails.arms[i]), ill * (m.full[i] ? AIL_CARRY.armed : 1));
    off.copy(p2).sub(ribs).multiplyScalar(up > 0 ? k / Math.max(up, 1e-3) : 0).add(ribs);
    qb.copy(B.chest).multiply(qd.fromArray(B.arms, j)).invert();
    qb.multiply(turnBy(off, qa)).multiply(qc).normalize().toArray(B.arms, j + 4);
    bendTo(NOW, B, i, bendOf(NOW, i) + thrown(s, fore, k, off).x);
    thrown(s, hand, k, off);
    if (m.full[i]) off.multiplyScalar(0.45);
    qa.fromArray(NOW.arms, j + 12).premultiply(turnBy(off, qb)).toArray(B.arms, j + 12);
    const free = m.hands[i];
    hanging(B, i, s.hang[i].k * (m.full[i] ? T.arm.armed : 1) * (0.35 + 0.65 * free));
    holding(B, i, s.close[i].k * (1 - s.hang[i].k) * (m.full[i] ? 1.3 * T.arm.armed : 0.9) * free, m.full[i]);
  }
  const ache = ails && m.weapon !== 'axe' ? ails.clutch * s.share.ails : 0; // (his hand goes to where it hurts, and stays there)
  const left = Math.max(s.clutch.k, ache) * m.hands[1] * (1 - s.close[1].k) * (1 - s.hang[1].k);
  clutching(B, s, 1, left * (m.full[1] ? 0.8 : 1));

  if (m.seated || low === 0) {
    setUpper(f, B);
    return;
  }
  const laid = m.footing?.laid.on ? m.footing.laid : undefined;
  B.legs.forEach((l, i) => {
    l.aloft = laid ? laid.legs[i].aloft : clearanceOf(l) > 0.05;
    if (l.aloft) return;
    const heel = T.leg.heel * s.buckle[i].k + T.leg.standing.heel * s.limp[i] * (1 - s.going);
    if (clearanceOf(l) < 0.03) liftHeel(l, heel * low);
  });
  reachBoots(B, true, laid?.go ?? 0);
  if (m.weapon && !m.seated) { // what is in his right hand stands on the ground still if it stood there, and never goes under it
    const under = (y: THREE.Vector3): number => y.y - (m.ground ? m.ground(y.x, y.z) : 0);
    const stood = under(endOf(NOW, m.weapon, end));
    const goes = under(endOf(B, m.weapon, end));
    if (Number.isFinite(stood) && Number.isFinite(goes)) layWeapon(B, m.weapon, stood > 0.08 ? Math.max(goes, 0) : lerp(stood, Math.max(goes, stood), smoothstep(Math.abs(goes - stood), 0.02, 0.09)), m.ground, m.snow);
  }
  bendTo(B, B, 0, bendOf(B, 0)); // (what is in it was kept off the ground: not by folding him past what he can)
  setBody(f, B);
}
