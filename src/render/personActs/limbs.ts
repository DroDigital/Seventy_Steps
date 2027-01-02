/**
 * What an act made for one person alone (render/personActs/) builds its poses from: a hand put to a place with the fingers and the palm turned
 * as they belong, a foot set flat on the ground, a joint that follows another a moment late. All of it in the figure's own frame: from between
 * its feet, x to its left, y up, z ahead, before the figure's own scale. Only joints are turned. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import type { Figure } from '../figures';

export type Side = 'R' | 'L';
export const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** 0 to 1 with no start and no stop to be seen. */
export const ease = (x: number): number => {
  const c = clamp(x);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
/** 0 until `from`, 1 from `to` on, eased between. */
export const ramp = (t: number, from: number, to: number): number => ease((t - from) / Math.max(1e-4, to - from));
/** 0, then 1 while between `from` and `to`, taking `rise` seconds to come and `fall` to go. */
export const hold = (t: number, from: number, to: number, rise: number, fall = rise): number => ramp(t, from, from + rise) * (1 - ramp(t, to - fall, to));

const DOWN = V(0, -1, 0);

/** A point or (with `turnOnly`) a direction of `joint`'s own frame, in the figure's. */
export function inFigure(f: Figure, joint: THREE.Object3D, p: THREE.Vector3, turnOnly = false): THREE.Vector3 {
  for (let o: THREE.Object3D | null = joint; o && o !== f.root; o = o.parent) {
    p.applyQuaternion(o.quaternion);
    if (!turnOnly) p.add(o.position);
  }
  return p;
}

/** How `joint` is turned in the figure's frame. */
export function turnOf(f: Figure, joint: THREE.Object3D): THREE.Quaternion {
  const q = joint.quaternion.clone();
  for (let o = joint.parent; o && o !== f.root; o = o.parent) q.premultiply(o.quaternion);
  return q;
}

/** A point of the figure's frame in that of `joint`'s children. */
function into(f: Figure, joint: THREE.Object3D, p: THREE.Vector3): THREE.Vector3 {
  const line: THREE.Object3D[] = [];
  for (let o: THREE.Object3D | null = joint; o && o !== f.root; o = o.parent) line.push(o);
  for (const o of line.reverse()) p.sub(o.position).applyQuaternion(o.quaternion.clone().invert());
  return p;
}

/** The way that carries (y down, z) to (`down`, as near as can be to `ahead`). */
function facing(down: THREE.Vector3, ahead: THREE.Vector3): THREE.Quaternion {
  const y = down.clone().normalize().negate();
  const z = ahead.clone().addScaledVector(y, -ahead.dot(y));
  if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize();
  const x = V().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

/** Where the thumb's side of a hand is, and where its palm looks, in the hand's own frame: a hanging hand has the thumb ahead and a little out, the palm to the thigh and a little ahead (as npcContacts.ts has it). */
export const THUMB = { R: V(-0.64, 0, 0.768), L: V(0.64, 0, 0.768) } as const;
export const PALM = { R: V(0.768, 0, 0.64), L: V(-0.768, 0, 0.64) } as const;
/** ...on the investigator's frame (the tall man's): the thumb straight ahead, the palm to the thigh. */
const [SQUARE_THUMB, SQUARE_PALM] = [{ R: V(0, 0, 1), L: V(0, 0, 1) }, { R: V(1, 0, 0), L: V(-1, 0, 0) }];
const square = new WeakSet<Figure>();
export const squareHands = (f: Figure): void => void square.add(f);
export const palmOf = (f: Figure, side: Side): THREE.Vector3 => (square.has(f) ? SQUARE_PALM : PALM)[side];
export const thumbOf = (f: Figure, side: Side): THREE.Vector3 => (square.has(f) ? SQUARE_THUMB : THUMB)[side];
/** From the wrist to the knuckles, and the most a wrist is bent. */
export const KNUCKLES = 0.09;
const WRIST = 1.15;

export interface HandAt {
  /** Where the knuckles are to be, or a thing they are closed on. */
  at: THREE.Vector3;
  /** The way the fingers go on from the wrist; else on along the forearm. */
  fingers?: THREE.Vector3;
  /** The way the palm looks... */
  palm?: THREE.Vector3;
  /** How much the fingers are where they are wanted, 0 to 1 (else wholly): the rest of the way they lie as the forearm does, so that a hand closes and opens in its time. */
  much?: number;
  /** ...or the thumb's side of the hand: along a rod that is held, toward the end that comes out by the thumb. */
  thumb?: THREE.Vector3;
  /** Where the elbow goes: else down, a little out and back. */
  elbow?: THREE.Vector3;
  /** Metres short of its full stretch from which the arm gives way softly: what is wanted beyond its reach does not have it snap straight, nor snap out of it again. */
  soft?: number;
}

/** What an arm was at when it was last set, in the chest's frame: which way its hand lay from the shoulder, where its elbow stood, how the fingers pointed, and how far the hand was turned on its forearm (radians). */
interface Kept {
  axis: THREE.Vector3;
  aside: THREE.Vector3;
  fingers: THREE.Vector3;
  turn: number;
}
const arms = new WeakMap<THREE.Object3D, Kept>();
/**
 * How far each of them goes in a second at the most, radians, and the most a hand is turned at all. A hand that passes close by its own shoulder, an
 * elbow whose way out swings to the other side, fingers that are to point the other way, a palm wanted behind the hand: each would be somewhere else
 * from one picture to the next, and goes there as an arm does. All that is slower than this is where it is wanted, to the point. (The hand's own way
 * is as free as it is far from the shoulder: `axis` at a quarter of a metre, four times that at half a metre. A blow is not held back.)
 */
const PACE = { axis: 10, aside: 6, fingers: 9, turn: 9, most: 2.3 } as const;
const FOLDED = 2.55; // radians: the most an elbow is bent

/** `to`, or as far toward it from `from` as `most` radians go: unit vectors. */
function toward(from: THREE.Vector3, to: THREE.Vector3, most: number): THREE.Vector3 {
  const angle = from.angleTo(to);
  if (angle <= most) return to.clone();
  const about = V().crossVectors(from, to);
  if (about.lengthSq() < 1e-8) about.crossVectors(from, Math.abs(from.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)); // right behind: round one side, and always the same
  return from.clone().applyAxisAngle(about.normalize(), most).normalize();
}

/** Which way the elbow of an arm along `axis` stands off it, where it is to go toward `pole`. Where the arm goes that very way itself the elbow goes back and out, or it would swing from one side to the other. */
function elbowOff(axis: THREE.Vector3, pole: THREE.Vector3, out: number): THREE.Vector3 {
  const aside = pole.clone().normalize();
  aside.addScaledVector(axis, -aside.dot(axis));
  const back = V(out * 0.4, 0, -1).addScaledVector(axis, axis.z - out * 0.4 * axis.x);
  return aside.addScaledVector(back, clamp(1 - aside.length() / 0.6)).normalize();
}

/** An arm of two bones, its hand `d` metres from the shoulder along `axis`, its elbow off to `aside`: the way to the elbow, and the forearm's from there. */
function bones(axis: THREE.Vector3, aside: THREE.Vector3, d: number, upper: number, reach: number): [THREE.Vector3, THREE.Vector3] {
  const far = clamp(d, Math.sqrt(upper * upper + reach * reach + 2 * upper * reach * Math.cos(FOLDED)), upper + reach - 0.004);
  const along = (upper * upper + far * far - reach * reach) / (2 * far);
  const toElbow = axis.clone().multiplyScalar(along).addScaledVector(aside, Math.sqrt(Math.max(0, upper * upper - along * along)));
  return [toElbow, axis.clone().multiplyScalar(far).sub(toElbow).normalize()];
}

/** Puts a hand where it is wanted: shoulder and elbow bend to it, the forearm takes half the turn of the hand on it, as an arm's two bones do, and the wrist no more than a wrist can. What is out of reach is reached for. `dt`: seconds since it was last set, so that all of it comes round in its time (else at once). */
export function armTo(f: Figure, side: Side, h: HandAt, dt?: number): void {
  const [arm, elbow, wrist] = side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL];
  const [upper, fore] = [-elbow.position.y, -wrist.position.y];
  const out = side === 'R' ? -1 : 1;
  const bears = arm.parent ?? f.torso; // what the arm hangs on: everybody's trunk, or the collarbone of whoever has one (the tall man)
  const chest = turnOf(f, bears);
  const toChest = chest.clone().invert();
  const goal = into(f, bears, h.at.clone()).sub(arm.position); // from the shoulder
  const pole = (h.elbow ?? V(out * 0.5, -1, -0.45)).clone().applyQuaternion(toChest);
  const last = dt === undefined ? undefined : arms.get(wrist);
  const step = (pace: number): number => pace * dt!; // radians, since it was last set
  // The fingers first, for the wrist is behind them; where nothing asks for them they go on along the forearm.
  const straight = goal.clone().normalize();
  const along = bones(straight, elbowOff(straight, pole, out), goal.length(), upper, fore + KNUCKLES)[1];
  const much = h.fingers ? (h.much ?? 1) : 0;
  let fingers = much > 0 ? along.clone().lerp(h.fingers!.clone().normalize().applyQuaternion(toChest), much).normalize() : along;
  if (last) fingers = toward(last.fingers, fingers, step(PACE.fingers));
  goal.addScaledVector(fingers, -KNUCKLES);
  if (h.soft) {
    const from = upper + fore - 0.004 - h.soft;
    const d = goal.length();
    if (d > from) goal.setLength(from + h.soft * (1 - Math.exp(-(d - from) / h.soft)));
  }
  let axis = goal.clone().normalize();
  if (last) axis = toward(last.axis, axis, step(PACE.axis * (goal.length() / 0.25) ** 2));
  let aside = elbowOff(axis, pole, out);
  if (last) {
    const was = last.aside.clone().addScaledVector(axis, -last.aside.dot(axis));
    if (was.lengthSq() > 1e-4) aside = toward(was.normalize(), aside, step(PACE.aside));
    aside.addScaledVector(axis, -aside.dot(axis)).normalize();
  }
  const [toElbow, toWrist] = bones(axis, aside, goal.length(), upper, fore);
  const upperWay = toElbow.normalize();
  // The elbow is a hinge: its forearm bends toward where the upper arm's front looks, away from where the elbow stands.
  arm.quaternion.copy(facing(upperWay, aside.clone().negate()));
  const foreHeld = arm.quaternion.clone().invert();
  const foreWay = toWrist.clone().applyQuaternion(foreHeld);
  elbow.quaternion.setFromUnitVectors(DOWN, foreWay.normalize());
  // The hand: its fingers' way, then its turn on it, half of that in the forearm.
  const held = arm.quaternion.clone().multiply(elbow.quaternion);
  const toArm = held.clone().invert();
  const way = fingers.clone().applyQuaternion(toArm).normalize();
  const angle = Math.acos(clamp(way.dot(DOWN), -1, 1));
  if (angle > WRIST) way.copy(toward(DOWN, way, WRIST));
  const tip = new THREE.Quaternion().setFromUnitVectors(DOWN, way);
  const now = (h.palm ? palmOf : thumbOf)(f, side).clone().applyQuaternion(tip);
  const to = (h.palm ?? h.thumb ?? V(0, 1, 0)).clone().applyQuaternion(toChest).applyQuaternion(toArm);
  for (const t of [now, to]) t.addScaledVector(way, -t.dot(way));
  let turn = to.lengthSq() < 1e-5 ? (last?.turn ?? 0) : Math.atan2(V().crossVectors(now, to).dot(way), now.dot(to));
  turn = clamp(turn, -PACE.most, PACE.most);
  if (last) turn = last.turn + clamp(turn - last.turn, -step(PACE.turn), step(PACE.turn));
  arms.set(wrist, { axis, aside, fingers, turn });
  const twist = new THREE.Quaternion().setFromAxisAngle(DOWN, turn * 0.5);
  elbow.quaternion.multiply(twist);
  wrist.quaternion.copy(twist.clone().invert()).multiply(new THREE.Quaternion().setFromAxisAngle(way, turn)).multiply(tip);
}

/** The arms have been set by something else than `armTo`: the next time they go where they are wanted, and not as fast as they can from where they were. */
export function armsForget(f: Figure): void {
  arms.delete(f.handR);
  arms.delete(f.handL);
}

/** Where the knuckles of a hand are now. */
export const knucklesOf = (f: Figure, side: Side): THREE.Vector3 => inFigure(f, side === 'R' ? f.handR : f.handL, V(0, -KNUCKLES, 0));

/** Sets a foot flat with its ankle over `at` (its sole's height is `at.y`), turned by `yaw`: hip and knee bend to it, the knee ahead over the toes. */
export function legTo(f: Figure, side: Side, at: THREE.Vector3, yaw: number, toe = 0): void {
  const [leg, knee, foot] = side === 'R' ? [f.legR, f.kneeR, f.footR] : [f.legL, f.kneeL, f.footL];
  const [upper, shank] = [f.thigh, f.shin - f.ankle];
  const pelvis = f.body.quaternion.clone().invert();
  const goal = at.clone().setY(at.y + f.ankle).sub(f.body.position).applyQuaternion(pelvis).sub(leg.position);
  const pole = V(Math.sin(yaw), 0.15, Math.cos(yaw)).applyQuaternion(pelvis);
  const d = clamp(goal.length(), Math.abs(upper - shank) + 0.03, upper + shank - 0.002);
  const axis = goal.normalize();
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const along = (upper * upper + d * d - shank * shank) / (2 * d);
  const thighWay = axis.clone().multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
  const shinWay = axis.clone().multiplyScalar(d).sub(thighWay).normalize();
  thighWay.normalize();
  leg.quaternion.copy(facing(thighWay, pole));
  knee.quaternion.setFromUnitVectors(DOWN, shinWay.applyQuaternion(leg.quaternion.clone().invert()));
  const world = f.body.quaternion.clone().multiply(leg.quaternion).multiply(knee.quaternion);
  foot.quaternion.copy(world.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(toe, yaw, 0, 'YXZ')));
}

/** Something that follows a moment late, and goes on a little past: cloth after a body, a hat after a head. */
export class Follower {
  at = NaN;
  private speed = 0;
  /** `hz`: how quickly it follows; `damping` 1: it does not go past. `round`: it is an angle, and takes the short way. */
  constructor(private readonly hz: number, private readonly damping = 1, private readonly round = false) {}
  step(to: number, dt: number): number {
    if (Number.isNaN(this.at)) this.at = to;
    const w = this.hz * Math.PI * 2;
    const n = Math.max(1, Math.ceil(dt * 90)); // (short steps, or a slow frame throws it)
    for (let i = 0; i < n; i++) {
      const off = this.round ? wrapAngle(to - this.at) : to - this.at;
      this.speed += (w * w * off - 2 * this.damping * w * this.speed) * (dt / n);
      this.at += this.speed * (dt / n);
    }
    return this.at;
  }
}

/** Never still, and never the same again: a slow wander of about -1 to 1. */
export const wander = (t: number, seed: number): number => (Math.sin(t * 1.07 + seed) + 0.62 * Math.sin(t * 2.33 + seed * 2.7) + 0.34 * Math.sin(t * 4.71 + seed * 5.1)) / 1.6;

interface Foot {
  x: number; // where it stands in the world
  z: number;
  yaw: number;
  from: { x: number; z: number; yaw: number };
  to: { x: number; z: number; yaw: number };
  t: number; // 0 to 1 through its step; 1: it stands
}

/**
 * Feet that stay where they stand until the body has left them, and then step after it, one at a time. `stance`: where each belongs, in the
 * figure's frame, and how far its toes are turned out (+ to its left).
 */
export class Feet {
  private feet: Record<Side, Foot> | null = null;
  constructor(private readonly stance: Readonly<Record<Side, readonly [x: number, z: number, yaw: number]>>, private readonly seconds = 0.36, private readonly lift = 0.045) {}

  /** Where the feet are, in the world, turned: what a body above them turns after. */
  way(root: THREE.Object3D): number {
    if (!this.feet) return root.rotation.y;
    const [r, l] = [wrapAngle(this.feet.R.yaw - this.stance.R[2]), wrapAngle(this.feet.L.yaw - this.stance.L[2])];
    return r + wrapAngle(l - r) / 2;
  }

  /** Whether one is off the ground, and which. */
  get stepping(): Side | null {
    return !this.feet ? null : this.feet.R.t < 1 ? 'R' : this.feet.L.t < 1 ? 'L' : null;
  }

  /** How far a step is under way: 0 with both feet down, and at its height 1 with the right one up, -1 with the left. */
  get swing(): number {
    const up = (foot: Foot | undefined): number => (foot && foot.t < 1 ? Math.sin(Math.PI * foot.t) ** 2 : 0);
    return up(this.feet?.R) - up(this.feet?.L);
  }

  /** Sets both legs. `spread`: how much wider than they stand (a stoop). */
  stand(f: Figure, dt: number, ground: ((x: number, z: number) => number) | undefined, spread = 1): void {
    const root = f.root;
    const [s, c] = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)];
    const home = (side: Side): { x: number; z: number; yaw: number } => {
      const [x, z, yaw] = this.stance[side];
      const [px, pz] = [x * spread * root.scale.x, z * root.scale.z];
      return { x: root.position.x + px * c + pz * s, z: root.position.z - px * s + pz * c, yaw: root.rotation.y + yaw };
    };
    if (!this.feet) this.feet = { R: { ...home('R'), from: home('R'), to: home('R'), t: 1 }, L: { ...home('L'), from: home('L'), to: home('L'), t: 1 } };
    const feet = this.feet;
    const off = (side: Side): number => {
      const h = home(side);
      return Math.hypot(h.x - feet[side].x, h.z - feet[side].z) / 0.1 + Math.abs(wrapAngle(h.yaw - feet[side].yaw)) / 0.42;
    };
    if (feet.R.t >= 1 && feet.L.t >= 1) {
      const next: Side = off('R') > off('L') ? 'R' : 'L';
      if (off(next) > 1) Object.assign(feet[next], { from: { x: feet[next].x, z: feet[next].z, yaw: feet[next].yaw }, t: 0 });
    }
    for (const side of ['R', 'L'] as const) {
      const foot = feet[side];
      let [up, toe] = [0, 0];
      if (foot.t < 1) {
        foot.t = Math.min(1, foot.t + dt / this.seconds);
        const to = home(side); // (it goes where it will belong as it comes down)
        const k = ease(foot.t);
        foot.x = mix(foot.from.x, to.x, k);
        foot.z = mix(foot.from.z, to.z, k);
        foot.yaw = foot.from.yaw + wrapAngle(to.yaw - foot.from.yaw) * k;
        up = this.lift * Math.sin(Math.PI * Math.min(1, foot.t * 1.12));
        toe = 0.35 * Math.sin(Math.PI * foot.t) * (1 - foot.t);
      }
      const [dx, dz] = [foot.x - root.position.x, foot.z - root.position.z];
      const at = V((dx * c - dz * s) / root.scale.x, 0, (dx * s + dz * c) / root.scale.z);
      at.y = (ground?.(at.x * root.scale.x, at.z * root.scale.z) ?? 0) / root.scale.y + up;
      legTo(f, side, at, wrapAngle(foot.yaw - root.rotation.y), toe);
    }
  }
}
