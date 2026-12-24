/**
 * What the investigator holds kept out of the ground (2026-12-22). His clips are made on a level floor: there a stick stands beside his boot, a point trails a hand's breadth over the
 * flags, a blow ends a little above them. On the land, and between two gaits or with his ribs bent over a flask, the same hand would put that point under the ground or leave a stick
 * hanging in the air. So the weapon's far end is found (`endOf`), and `layWeapon` puts it right: an end his clip has on the floor stands on the ground where it is, any other is only
 * kept from going under; by the whole arm where the thing hangs steeply, by the turn of his wrist where it lies along, or of the stick itself where it leans under his palm. Pure but for
 * the body it is given.
 */

import * as THREE from 'three';
import { PLAYER_FRAME, PLAYER_WEAPON_ENDS, type PlayerJoint } from '../data/player/playerIndex';
import type { Ground } from './gait';
import { ARMS, type BodyPose } from './playerRig';
import { alongOf, heldAt, palmShare, placeOf } from './weaponHold';

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const at = (j: PlayerJoint): THREE.Vector3 => new THREE.Vector3(...PLAYER_FRAME[j].at);
const [CHEST, CLAV, ARM, ELBOW, HAND] = [at('chest'), at('clavR'), at('armR'), at('elbowR'), at('handR')];
const [UPPER, FORE] = [ELBOW.length(), HAND.length()];

/** Metres: how near the ground an end is planted (and how far over it no more than passing), what is always kept under it, and the most the lie of the land may ask of his arm. */
export const WEAPON_GROUND = { planted: 0.02, passing: 0.08, least: 0.006, most: 0.3 } as const;

const ENDS = new Map(Object.entries(PLAYER_WEAPON_ENDS).map(([w, ps]) => [w, ps.map((p) => new THREE.Vector3(...p))] as const));
const HOLD = ARMS.indexOf('hold') * 4;

/** The right arm in the figure's frame: its shoulder, elbow and wrist, and how the collarbone, the upper arm, the forearm and the hand are turned; and the weapon as it is turned in the hand, and where in it it is. */
const [S, E, W] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [clav, arm, fore, hand, hold, q] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const place = new THREE.Vector3();
const [u, v, way, pole] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

function armOf(b: BodyPose): void {
  S.copy(b.hips).add(u.copy(CHEST).applyQuaternion(b.torso)).add(u.copy(CLAV).applyQuaternion(b.chest));
  clav.copy(b.chest).multiply(q.fromArray(b.arms, 0));
  S.add(u.copy(ARM).applyQuaternion(clav));
  arm.copy(clav).multiply(q.fromArray(b.arms, 4));
  E.copy(S).add(u.copy(ELBOW).applyQuaternion(arm));
  fore.copy(arm).multiply(q.fromArray(b.arms, 8));
  W.copy(E).add(u.copy(HAND).applyQuaternion(fore));
  hand.copy(fore).multiply(q.fromArray(b.arms, 12));
  hold.fromArray(b.arms, HOLD).normalize();
}

/** Where the far end of the weapon in his right hand is, in the figure's frame: of an axe's corners, the lowest. */
export function endOf(b: BodyPose, weapon: string, out: THREE.Vector3): THREE.Vector3 {
  armOf(b);
  return lowest(weapon, out);
}

/** The line of that weapon, from his hand to its far end, in the figure's frame. */
export function lineOf(b: BodyPose, weapon: string, hilt: THREE.Vector3, end: THREE.Vector3): void {
  endOf(b, weapon, end);
  hilt.copy(W);
}

function lowest(weapon: string, out: THREE.Vector3): THREE.Vector3 {
  out.set(0, Infinity, 0);
  placeOf(hold, weapon, place);
  for (const p of ENDS.get(weapon) ?? []) {
    v.copy(p).applyQuaternion(hold).add(place).applyQuaternion(hand).add(W);
    if (v.y < out.y) out.copy(v);
  }
  return out;
}

/** The wrist carried up by so many metres, the elbow bending the way it does, the hand turned as it was. */
function lift(by: number): void {
  way.copy(W).sub(S);
  way.y += by;
  const d = clamp(way.length(), Math.abs(UPPER - FORE) + 0.02, UPPER + FORE - 0.002);
  way.normalize();
  pole.copy(E).sub(S);
  pole.addScaledVector(way, -pole.dot(way));
  if (pole.lengthSq() < 1e-6) pole.set(-0.4, 0, -1).addScaledVector(way, 0.4 * way.x + way.z);
  pole.normalize();
  const cos = clamp((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d), -1, 1);
  u.copy(E).sub(S).normalize(); // the upper arm as it was, and as it comes
  v.copy(way).multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos));
  q.setFromUnitVectors(u, v);
  arm.premultiply(q);
  fore.premultiply(q);
  E.copy(S).addScaledVector(v, UPPER);
  u.copy(HAND).applyQuaternion(fore).normalize(); // the forearm likewise
  W.copy(S).addScaledVector(way, d);
  v.copy(W).sub(E).normalize();
  fore.premultiply(q.setFromUnitVectors(u, v));
}

/** The turn that brings the end at `p` up (or down) by `by` about the point `at`, into `q`. */
function tipped(p: THREE.Vector3, at: THREE.Vector3, by: number): THREE.Quaternion {
  u.copy(p).sub(at);
  const L = u.length();
  const flat = Math.hypot(u.x, u.z);
  if (flat < 1e-4) return q.identity();
  v.set(-u.z / flat, 0, u.x / flat); // level, across the way it points
  return q.setFromAxisAngle(v, Math.asin(clamp((u.y + by) / L, -1, 1)) - Math.asin(clamp(u.y / L, -1, 1)));
}

/** The end at `p` brought `by` higher (or lower): the hand turned at the wrist, or, as much as he has the knob under his palm, the stick turned under it. */
function tip(p: THREE.Vector3, by: number): void {
  const k = palmShare(alongOf(hold, way));
  if (k > 0) {
    heldAt(k, way).applyQuaternion(hand).add(W);
    tipped(p, way, by * k);
    hold.premultiply(q.premultiply(back.copy(hand).invert()).multiply(hand));
  }
  if (k < 1) hand.premultiply(tipped(p, W, by * (1 - k)));
}

const [end, to] = [new THREE.Vector3(), new THREE.Vector3()];
const back = new THREE.Quaternion();
const PASSES = 4; // an end brought down swings in under his hand as it goes, to where the ground is not as high as it was: it is looked for again there

/** The weapon's end put on the ground or kept out of it: `clear` is how high his clip has it over the floor it was made on (`endOf`, before the boots were laid). `snow`: metres of it over
 * the ground he stands on: a stick is planted down through it as his boots are, and what lies along it lies on its face. */
export function layWeapon(b: BodyPose, weapon: string, clear: number, ground?: Ground, snow = 0): void {
  endOf(b, weapon, end);
  if (!Number.isFinite(end.y)) return;
  const { most, least, planted, passing } = WEAPON_GROUND;
  const on = 1 - smoothstep(clear, planted, passing);
  let laid = false;
  for (let pass = 0; pass < PASSES; pass++) {
    const h = ground ? ground(end.x, end.z) : 0;
    const near = clamp(h, -most, most) * (1 - smoothstep(Math.abs(h), most, 2 * most)); // (a wall's top or a ledge's foot is neither)
    const steep = smoothstep((W.y - end.y) / W.distanceTo(end), 0.72, 0.92);
    const face = near + snow * (1 - steep);
    const by = lerp(Math.max(end.y, face + least), face + Math.max(clear, least), on) - end.y;
    if (Math.abs(by) < 1e-4) break;
    const up = by * steep;
    if (Math.abs(up) > 1e-4) lift(up);
    lowest(weapon, to);
    const left = end.y + by - to.y; // (what a straight arm could not give is the wrist's too)
    if (Math.abs(left) > 1e-4) tip(to, left);
    lowest(weapon, end);
    laid = true;
  }
  if (!laid) return;
  clav.invert();
  q.copy(clav).multiply(arm).toArray(b.arms, 4);
  q.copy(arm.invert()).multiply(fore).toArray(b.arms, 8);
  q.copy(fore.invert()).multiply(hand).toArray(b.arms, 12);
  hold.toArray(b.arms, HOLD);
}
