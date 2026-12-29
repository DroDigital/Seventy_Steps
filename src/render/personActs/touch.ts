/**
 * What hands do beyond being put to a place (render/personActs/; limbs.ts `armTo`): a hand that is on its way from one thing to the next, how a thing lies that they are closed
 * on, how far the fingers are open, and a reach that never has to be quite straight. In the figure's own frame. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { armTo, clamp, inFigure, KNUCKLES, knucklesOf, PALM, THUMB, turnOf, V, type Side } from './limbs';

const DOWN = V(0, -1, 0);
const TURNS = 1.5; // radians a hand is ever turned on its forearm: an arm can do no more, and one who holds a thing holds it as the arm falls

/** A hand: where its knuckles are, the ways its fingers and its palm (or, about a rod, its thumb's side) look, and where its elbow stands. */
export interface Hand {
  at: THREE.Vector3;
  fingers: THREE.Vector3;
  palm?: THREE.Vector3;
  thumb?: THREE.Vector3;
  elbow: THREE.Vector3;
}

/** Brings `h` as far as `k` (0 to 1) toward `to`: what is not named there stays. */
export function goes(h: Hand, k: number, to: Partial<Hand>): void {
  if (k <= 0) return;
  for (const part of ['at', 'fingers', 'palm', 'thumb', 'elbow'] as const) {
    const goal = to[part];
    if (goal && h[part]) h[part].lerp(goal, k);
  }
}

/** A point, and a direction, of the chest's own frame. */
export const chestAt = (f: Figure, x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z));
export const chestWay = (f: Figure, x: number, y: number, z: number): THREE.Vector3 => inFigure(f, f.torso, V(x, y, z), true);

const armOf = (f: Figure, side: Side): readonly [THREE.Object3D, THREE.Object3D, THREE.Object3D] => (side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL]);

/**
 * A place for a hand that no arm has to be quite straight for: what is farther off than nine tenths of an arm is drawn in, the more the farther it is. (An arm that goes from
 * straight to bent does it in a moment, and the elbow is seen to snap.)
 */
export function withinReach(f: Figure, side: Side, at: THREE.Vector3): THREE.Vector3 {
  const [arm, elbow, wrist] = armOf(f, side);
  const shoulder = inFigure(f, f.torso, arm.position.clone());
  const long = 0.09 - elbow.position.y - wrist.position.y;
  const [free, rest] = [0.88 * long, 0.115 * long];
  const d = at.distanceTo(shoulder);
  if (d <= free) return at;
  return at.sub(shoulder).multiplyScalar((free + rest * (1 - Math.exp(-(d - free) / rest))) / d).add(shoulder);
}

/** How far `at` is beyond an easy reach of that arm, metres: the body goes after it. */
export function beyond(f: Figure, side: Side, at: THREE.Vector3, easy = 0.6): number {
  return Math.max(0, at.distanceTo(inFigure(f, f.torso, armOf(f, side)[0].position.clone())) - easy);
}

/** The way a hand would look, brought back to what its forearm can do. `h`'s own palm or thumb is changed. */
function within(f: Figure, side: Side, h: Hand): void {
  const looks = h.palm ?? h.thumb;
  if (!looks) return;
  const [arm, elbow, wrist] = armOf(f, side);
  const [upper, fore] = [-elbow.position.y, -wrist.position.y];
  const fingers = h.fingers.clone().normalize();
  const goal = h.at.clone().addScaledVector(fingers, -KNUCKLES).sub(inFigure(f, f.torso, arm.position.clone()));
  const long = clamp(goal.length(), 0.05, (upper + fore) * 0.998);
  const axis = goal.normalize();
  const aside = h.elbow.clone().addScaledVector(axis, -h.elbow.dot(axis)).normalize();
  const along = (upper * upper + long * long - fore * fore) / (2 * long);
  const toElbow = axis.clone().multiplyScalar(along).addScaledVector(aside, Math.sqrt(Math.max(0, upper * upper - along * along)));
  const foreWay = axis.clone().multiplyScalar(long).sub(toElbow).normalize();
  const up = toElbow.normalize().negate();
  const front = aside.negate().addScaledVector(up, aside.dot(up)).normalize();
  const held = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(up, front), up, front));
  held.multiply(new THREE.Quaternion().setFromUnitVectors(DOWN, foreWay.applyQuaternion(held.clone().invert())));
  const tip = new THREE.Quaternion().setFromUnitVectors(DOWN, fingers.clone().applyQuaternion(held.clone().invert()));
  const now = (h.palm ? PALM : THUMB)[side].clone().applyQuaternion(tip).applyQuaternion(held);
  const to = looks.clone();
  for (const t of [now, to]) t.addScaledVector(fingers, -t.dot(fingers));
  const turn = Math.atan2(V().crossVectors(now, to).dot(fingers), now.dot(to));
  const [size, free] = [Math.abs(turn), TURNS * 0.8];
  if (size <= free) return;
  const less = free + (TURNS - free) * (1 - Math.exp(-(size - free) / (TURNS - free)));
  looks.applyAxisAngle(fingers, Math.sign(turn) * (less - size));
}

/** Sets the arm, as far as an arm goes. No `dt` while two ways of holding it are played over each other: an arm has one memory of its pace (limbs.ts). */
export function reach(f: Figure, side: Side, h: Hand, dt?: number): void {
  withinReach(f, side, h.at);
  within(f, side, h);
  armTo(f, side, { ...h, soft: 0.04 }, dt);
}

/** How a hand lies now: its knuckles, and the ways its thumb, its palm and its fingers go. */
export function handOf(f: Figure, side: Side): { at: THREE.Vector3; thumb: THREE.Vector3; palm: THREE.Vector3; fingers: THREE.Vector3 } {
  const turn = turnOf(f, side === 'R' ? f.handR : f.handL);
  const x = side === 'R' ? -1 : 1;
  return { at: knucklesOf(f, side), thumb: V(0.64 * x, 0, 0.768).applyQuaternion(turn), palm: V(-0.768 * x, 0, 0.64).applyQuaternion(turn), fingers: V(0, -1, 0).applyQuaternion(turn) };
}

/** The turn that carries x to `x`, and y as near as can be to `y`. */
export function basis(x: THREE.Vector3, y: THREE.Vector3): THREE.Quaternion {
  const z = V().crossVectors(x, y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone().normalize(), V().crossVectors(z, x).normalize(), z));
}

/** How far a hand is open, on a body that has fingers: 0.3 a fist about a rod, -0.5 at rest, -1.2 about a thing as broad as a brick, -1.8 as open as these hands go. */
export function open(f: Figure, side: Side, curl: number): void {
  const hand = f.skin?.hands?.[side];
  if (hand) hand.curl = curl;
}
