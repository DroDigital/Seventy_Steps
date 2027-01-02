/**
 * The hand held out, laid over the investigator's own pose (2026-12-29; docs/IN_YOUR_CARE.md 2.3; where it goes and when: careActs/hand.ts). Always the left: what he fights with stays in
 * the other, and the lantern hangs at his belt and swings with him. The whole of him goes with it: he looks at them, a boot goes forward and takes the weight, the hips after it, the
 * ribs turn that shoulder on and bow, the collarbone gives, and the arm is solved from all that to where the palm lies. To whoever sits or lies he goes down on his knee first
 * (his own rest at an Elder Sign, the brow not bowed: playerPose.ts `kneeling`). Works on a body in space (playerRig.ts), before the ground is put under it. Render only.
 */

import * as THREE from 'three';
import { PLAYER_FRAME, PLAYER_HOLD, type PlayerJoint } from '../data/player/playerIndex';
import type { HandOut } from './careActs/hand';
import { ARMS, copyBody, mixArms, newBody, type BodyPose } from './playerRig';

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const at = (j: PlayerJoint): THREE.Vector3 => new THREE.Vector3(...PLAYER_FRAME[j].at);
const [CHEST, HEAD, CLAV, ARM] = [at('chest'), at('head'), at('clavL'), at('armL')];
const [UPPER, FORE] = [-PLAYER_FRAME.elbowL.at[1], -PLAYER_FRAME.handL.at[1]];
const PALM = new THREE.Vector3(-PLAYER_HOLD.palm[0], PLAYER_HOLD.palm[1], 0); // the hollow of the left palm, from the wrist
const slot = (j: (typeof ARMS)[number]): number => ARMS.indexOf(j) * 4;
const [UP, DOWN, X] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)];
const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const Q = (): THREE.Quaternion => new THREE.Quaternion();
const turn = (axis: THREE.Vector3, a: number): THREE.Quaternion => Q().setFromAxisAngle(axis, a);

/** What a man's body gives to it at the most: metres his boot goes forward and his hips after it, radians the ribs turn and bow; and how far a wrist bends and a forearm turns the hand. */
const GIVES = { step: 0.3, hips: 0.13, sink: 0.035, turn: 0.42, bow: 0.3, wrist: 1.05, twist: 1.35, straight: 0.575, neck: 1.1 } as const;

/** Where a man's shoulders are over his hips now, in the figure's frame. */
const chestOf = (b: BodyPose): THREE.Vector3 => CHEST.clone().applyQuaternion(b.torso).add(b.hips);

const OVER = newBody();

/** `b` with his hand held out as `h` has it. */
export function handHeld(b: BodyPose, h: HandOut, weapon: string): void {
  const reach = h.to.clone();
  const flat = Math.hypot(reach.x, reach.z) || 1;
  const way = V(reach.x / flat, 0, reach.z / flat); // to them, over the ground
  reach.addScaledVector(way, -h.draw);
  const knelt = smoothstep(h.kneel, 0.25, 0.9);
  // How much of his body it takes: what the arm lacks, and never none.
  const shoulder = V(0.18, 0.565, 0).applyQuaternion(b.torso).add(b.hips);
  const lacks = clamp((reach.distanceTo(shoulder) - GIVES.straight + 0.12) / 0.42, 0, 1);
  const breath = Math.sin(h.time * 1.7);

  // the boot nearer to them, and his weight on it
  const go = h.step * (0.35 + 0.65 * lacks) * (1 - knelt);
  if (go > 0) {
    const leg = b.legs[1];
    const far = GIVES.step * go;
    const u = clamp(h.step, 0, 1);
    leg.ankle.addScaledVector(way, far * smoothstep(u, 0.02, 0.85)).y += 0.2 * u * (1 - u) * (1 - smoothstep(u, 0.86, 0.97));
    leg.foot.multiply(turn(X, 0.55 * Math.max(0, Math.sin(Math.PI * clamp(u / 0.6, 0, 1))) * (1 - u) - 0.16 * smoothstep(u, 0.45, 0.8) * (1 - smoothstep(u, 0.84, 0.97))));
    leg.knee.addScaledVector(way, 0.6 * go).normalize();
  }
  const on = h.trunk;
  b.hips.addScaledVector(way, GIVES.hips * on * (0.15 + 0.85 * lacks) * (1 - 0.45 * knelt));
  b.hips.y -= GIVES.sink * on * (0.4 + 0.6 * lacks) * (1 - knelt) + 0.002 * breath * on;

  // his ribs: that shoulder on, and bowed toward them; the pelvis a little of it
  const aside = Math.atan2(way.x, way.z); // how far round to his left they are
  const yaw = on * clamp(0.75 * aside - GIVES.turn * (0.35 + 0.65 * lacks), -0.95, 0.75);
  const low = clamp((1.3 - reach.y + (b.hips.y - 0.92)) / 0.6, 0, 1); // (farther down, farther over)
  const bow = on * (0.07 + (GIVES.bow - 0.07) * Math.max(lacks, 0.75 * low) + 0.008 * breath);
  const over = turn(V(way.z, 0, -way.x), bow);
  const round = turn(UP, yaw);
  b.body.premultiply(turn(UP, 0.35 * yaw)).premultiply(Q().slerp(over, 0.3));
  b.torso.premultiply(turn(UP, 0.7 * yaw)).premultiply(Q().slerp(over, 0.7));
  b.chest.premultiply(round).premultiply(over);

  // his head: on them, and not carried off by the ribs
  const neck = HEAD.clone().applyQuaternion(b.chest).add(chestOf(b));
  const see = h.eyes.clone().sub(neck.add(V(0, 0.1, 0.02)));
  const e = new THREE.Euler().setFromQuaternion(b.chest, 'YXZ');
  const [ey, ex] = [Math.atan2(see.x, see.z), -Math.atan2(see.y, Math.hypot(see.x, see.z))];
  const looks = Q().setFromEuler(new THREE.Euler(clamp(ex, e.x - 0.75, e.x + 0.7), e.y + clamp(wrap(ey - e.y), -GIVES.neck, GIVES.neck), 0.05 * Math.sin(h.time * 0.9) + 0.06 * on, 'YXZ'));
  b.head.slerp(looks, clamp(h.look, 0, 1));

  // knelt he has what he carries stood beside him, and not before his mouth: it is a man he is kneeling to, and no stone
  if (knelt > 0 && STOOD.has(weapon)) {
    const i = slot('armR');
    const beside = Q().fromArray(b.arms, i).premultiply(turn(Z, ASIDE.out * knelt)).premultiply(turn(X, ASIDE.on * knelt));
    beside.toArray(b.arms, i);
    Q().fromArray(b.arms, slot('elbowR')).premultiply(turn(X, ASIDE.down * knelt)).toArray(b.arms, slot('elbowR'));
  }

  if (knelt > 0) Q().fromArray(b.arms, slot('armL')).premultiply(turn(Z, 0.4 * knelt)).toArray(b.arms, slot('armL')); // (nor the other hand at his breast, where it comes from and goes back to)

  if (h.arm <= 0) return;
  copyBody(b, OVER);
  reachLeft(OVER, reach, h);
  mixArms(b, OVER, clamp(h.arm, 0, 1), 1);
  // It is led from one to the other, and where the shorter way between them changes it does not leap.
  const past = h.time - h.was.time;
  const most = PACE * past;
  LEFT.forEach((j, i) => {
    const now = Q().fromArray(b.arms, slot(j));
    const was = h.was.arm[i];
    if (was && past < 0.12) now.copy(was.clone().rotateTowards(now, most)).toArray(b.arms, slot(j));
    h.was.arm[i] = now;
  });
  h.was.time = h.time;
}

const LEFT = ['armL', 'elbowL', 'handL'] as const;
const PACE = 7.5; // radians a second a joint of it goes round at the most

/** What he stands on the ground before him when he kneels at a stone; the others he has at his side already. */
const STOOD: ReadonlySet<string> = new Set(['cane', ...(__DEMO__ ? [] : ['axe', 'cutlass'])]); // (the demo has neither of those)
/** Radians the right arm stands off from where the kneel before a stone has it: out from him, on, and its elbow opened. */
const ASIDE = { out: -0.9, on: 0, down: 0.5 } as const;
const Z = new THREE.Vector3(0, 0, 1);

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The left arm from his ribs as they are to where the palm lies (and for whoever else brings it somewhere: lookUp.ts). */
export function reachLeft(b: BodyPose, to: THREE.Vector3, h: Readonly<Pick<HandOut, 'palm' | 'fingers'>>): void {
  const root = CLAV.clone().applyQuaternion(b.chest).add(chestOf(b));
  const back = b.chest.clone().invert();
  // the collarbone goes with the arm: on and up, as far as it goes
  const aim = to.clone().sub(root).applyQuaternion(back);
  const far = smoothstep(aim.length(), 0.35, 0.75);
  const clav = Q().setFromEuler(new THREE.Euler(0, -0.3 * far, clamp(0.12 + 0.35 * (aim.y / Math.max(0.2, aim.length())), -0.08, 0.32) * far, 'YXZ'));
  clav.toArray(b.arms, slot('clavL'));
  const held = b.chest.clone().multiply(clav);
  const joint = ARM.clone().applyQuaternion(held).add(root);

  // the hand as it is to lie: fingers along -y, the palm toward -x
  const y = h.fingers.clone().negate();
  const x = h.palm.clone().negate();
  x.addScaledVector(y, -x.dot(y)).normalize();
  const z = V().crossVectors(x, y);
  const hand = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const wrist = V();
  const [toElbow, toWrist, pole] = [V(), V(), V()];
  const upper = Q();
  const elbow = Q();
  for (let pass = 0; pass < 2; pass++) { // (once more for what the wrist could not do)
    wrist.copy(to).sub(PALM.clone().applyQuaternion(hand));
    const axis = wrist.clone().sub(joint);
    const long = UPPER + FORE;
    let d = axis.length();
    if (d > long * 0.93) d = long * (0.93 + 0.062 * (1 - Math.exp(-(d / long - 0.93) / 0.062))); // (an arm is never quite straight, and never snaps so)
    axis.normalize();
    pole.set(0.62, -1, -0.12).applyQuaternion(b.chest);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const along = (UPPER * UPPER + d * d - FORE * FORE) / (2 * d);
    toElbow.copy(axis).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, UPPER * UPPER - along * along)));
    toWrist.copy(axis).multiplyScalar(d).sub(toElbow).normalize();
    const uy = toElbow.clone().normalize().negate();
    const uz = pole.clone().negate();
    uz.addScaledVector(uy, -uz.dot(uy)).normalize();
    upper.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(uy, uz), uy, uz));
    elbow.setFromUnitVectors(DOWN, toWrist.clone().applyQuaternion(upper.clone().invert()));
    const fore = upper.clone().multiply(elbow);
    // what the wrist and the forearm can do of it
    const own = fore.clone().invert().multiply(hand);
    const twist = clamp(wrap(2 * Math.atan2(own.y, own.w)), -GIVES.twist, GIVES.twist);
    const bend = turn(UP, -wrap(2 * Math.atan2(own.y, own.w))).multiply(own);
    const angle = 2 * Math.acos(clamp(Math.abs(bend.w), 0, 1));
    if (angle > GIVES.wrist) bend.copy(Q().slerp(bend.w < 0 ? new THREE.Quaternion(-bend.x, -bend.y, -bend.z, -bend.w) : bend, GIVES.wrist / angle));
    own.copy(turn(UP, twist)).multiply(bend);
    hand.copy(fore).multiply(own);
    own.toArray(b.arms, slot('handL'));
  }
  elbow.toArray(b.arms, slot('elbowL'));
  held.invert().multiply(upper).toArray(b.arms, slot('armL'));
}

/** How far each finger of that glove is from open (0) to a fist (1): the little one first as it closes. */
export const fingersOf = (h: HandOut, i: number): number => lerp(0.1 + 0.035 * i, 0.16 + 0.05 * i, h.offered) + clamp(h.grip, 0, 1) * (0.95 - 0.04 * i);
