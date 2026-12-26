/**
 * Arms and legs put where they are wanted (2026-12-25, asked for: "make sure everything is held correctly in their hands"). A foot is planted where it stands, whatever the hips
 * do over it; a hand takes hold of a thing: the point its shape holds things by (filmHands.ts) comes to the thing, its palm faces the way that is asked, its fingers lie the way
 * that is asked as far as a wrist bends, and the elbow falls where an elbow would. What is carried is laid in the hand instead. Render only.
 */

import * as THREE from 'three';
import type { Actor } from './filmCast';
import type { Grip, Side } from './filmHands';

export type V3 = readonly [number, number, number];
const vec = (p: V3 | THREE.Vector3): THREE.Vector3 => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p));

interface Bent {
  upper: THREE.Quaternion;
  lower: THREE.Quaternion;
  /** The way the lower part lies, in the frame the limb hangs in. */
  along: THREE.Vector3;
}

/** The two turns that put a limb's end at `to`, in the frame it hangs in, its middle joint toward `pole`; `fold`: which way that joint bends about its x (an elbow -1, a knee 1). */
function solve(to: THREE.Vector3, upper: number, lower: number, pole: THREE.Vector3, fold: 1 | -1): Bent {
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(upper - lower) + 0.01, (upper + lower) * 0.9985);
  const way = to.clone().normalize();
  const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  const c = (upper * upper + d * d - lower * lower) / (2 * upper * d);
  const thigh = way.clone().multiplyScalar(c).addScaledVector(side, Math.sqrt(Math.max(0, 1 - c * c)));
  const shin = way.clone().multiplyScalar(d).addScaledVector(thigh, -upper).normalize();
  const y = thigh.clone().negate();
  const z = side.multiplyScalar(-1).addScaledVector(y, -side.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1);
  z.normalize().multiplyScalar(-fold); // (an elbow carries the forearm toward its +z, a knee the shin toward its -z)
  const bent = Math.acos(THREE.MathUtils.clamp(shin.dot(thigh), -1, 1));
  return {
    upper: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)),
    lower: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), fold * bent),
    along: shin,
  };
}

/** A point of a joint's own frame, and a way there, in the world. */
export function spot(joint: THREE.Object3D, x: number, y: number, z: number): THREE.Vector3 {
  joint.updateWorldMatrix(true, false);
  return joint.localToWorld(new THREE.Vector3(x, y, z));
}
export function way(joint: THREE.Object3D, x: number, y: number, z: number): THREE.Vector3 {
  joint.updateWorldMatrix(true, false);
  return new THREE.Vector3(x, y, z).transformDirection(joint.matrixWorld);
}

export interface Hold {
  /** Where the thing is, in the world, and by what of the hand it is held (filmHands.ts `at`). */
  at: V3 | THREE.Vector3;
  by?: Grip;
  /** The way the palm looks, and the way the fingers lie (as the forearm does, if it is not said), in the world. */
  palm: V3 | THREE.Vector3;
  along?: V3 | THREE.Vector3;
  /** Where the elbow falls, in the chest's frame, for a right arm (a left one's is its mirror). */
  elbow?: V3;
  /** The most the wrist bends out of the forearm's line, to the palm or the back, radians; to a side it goes half as far. */
  wrist?: number;
}

const WRIST = 0.72; // what a wrist bends without anyone noticing it
const WRISTS = { nod: 1.15, lean: 0.62, turn: 2.4 }; // radians: what one has in it at all: toward the palm or the back, toward the thumb or the little finger, and round (the half turn of the forearm, and what the elbow has here of the upper arm's roll)

/** How far a hand is bent on its forearm, as shares of all that a wrist has: over 1, no wrist does it. */
export function wristStrain(hand: THREE.Object3D): { bend: number; turn: number } {
  const q = hand.quaternion;
  const fore = new THREE.Vector3(0, -1, 0).applyQuaternion(q.clone().invert());
  const [nod, lean] = [Math.atan2(fore.x, -fore.y), Math.asin(THREE.MathUtils.clamp(fore.z, -1, 1))];
  const turn = 2 * Math.atan2(q.y * Math.sign(q.w || 1), Math.abs(q.w));
  return { bend: Math.hypot(nod / WRISTS.nod, lean / WRISTS.lean), turn: Math.abs(turn) / WRISTS.turn };
}

/** The way a hand lies that would lie `along`, on a forearm that goes `fore` and with its palm to `palm`: as near to that as its wrist lets it. */
function within(fore: THREE.Vector3, along: THREE.Vector3, palm: THREE.Vector3, most: number): THREE.Vector3 {
  const face = palm.clone().addScaledVector(fore, -palm.dot(fore));
  if (face.lengthSq() < 1e-4) face.copy(palm).addScaledVector(along, -palm.dot(along));
  const side = face.normalize().clone().cross(fore).normalize();
  const nods = Math.atan2(along.dot(face), along.dot(fore));
  const leans = Math.asin(THREE.MathUtils.clamp(along.dot(side), -1, 1));
  const k = 1 / Math.max(1, Math.hypot(nods / most, leans / (most / 2)));
  const [n, l] = [nods * k, leans * k];
  return fore.clone().multiplyScalar(Math.cos(l) * Math.cos(n)).addScaledVector(face, Math.cos(l) * Math.sin(n)).addScaledVector(side, Math.sin(l)).normalize();
}

const DOWN = new THREE.Vector3(0, -1, 0);
const ELBOW: V3 = [-0.5, -0.8, -0.35];

/** Brings a hand to a thing and closes the wrist on it, by `k` from where the pose has them. Its fingers' shape must have been laid. */
export function hold(a: Actor, side: Side, h: Hold, k = 1): void {
  if (k <= 0) return;
  const f = a.f;
  const [arm, elbow, hand] = side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL];
  const s = side === 'R' ? 1 : -1;
  const parent = arm.parent!;
  parent.updateWorldMatrix(true, false);
  const [at0, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  parent.matrixWorld.decompose(at0, turn, size);
  const home = turn.clone().invert();
  const into = (v: V3 | THREE.Vector3): THREE.Vector3 => vec(v).applyQuaternion(home).normalize();
  const at = parent.worldToLocal(vec(h.at)).sub(arm.position);
  const [palm, along] = [into(h.palm), h.along && into(h.along)];
  const grip = a.hands[side].at(h.by ?? 'palm');
  const [upper, fore] = [elbow.position.length(), hand.position.length()];
  const pole = new THREE.Vector3(...(h.elbow ?? ELBOW));
  pole.x *= s;
  const most = h.wrist ?? WRIST;
  let bent = solve(at, upper, fore, pole, -1);
  const wrist = new THREE.Quaternion();
  for (let i = 0; i < 10; i++) { // (where the wrist is hangs on how the hand lies, and how it lies on where the wrist is)
    const lies = along ? within(bent.along, along, palm, most) : bent.along.clone();
    const y = lies.negate();
    const x = palm.clone().multiplyScalar(s).addScaledVector(y, -palm.dot(y) * s);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    wrist.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    bent = solve(at.clone().sub(grip.clone().applyQuaternion(wrist)), upper, fore, pole, -1);
  }
  const local = bent.upper.clone().multiply(bent.lower).invert().multiply(wrist);
  if (f.character !== 'player') { // the roll of an upper arm about its own length is given to the elbow, but for a third of it: a sleeve sewn to the shoulder would be wrung by it (his are swung, not rolled: playerHands.ts)
    const swing = new THREE.Quaternion().setFromUnitVectors(DOWN, DOWN.clone().applyQuaternion(bent.upper));
    const twist = swing.clone().invert().multiply(bent.upper);
    const third = new THREE.Quaternion().slerp(twist, 0.3);
    bent.upper = swing.multiply(third);
    bent.lower = third.invert().multiply(twist).multiply(bent.lower);
  }
  arm.quaternion.slerp(bent.upper, k);
  elbow.quaternion.slerp(bent.lower, k);
  hand.quaternion.slerp(local, k);
  roll(a, side);
  if (import.meta.env.DEV && k > 0.98) told(a, side, h);
}

/**
 * Leans the back forward until each of these places in the world is within its arm's reach, as anyone does without a thought, by `most` at the most
 * (radians); before `hold`, and for what is not on them.
 */
export function leanTo(a: Actor, places: readonly (readonly [Side, V3 | THREE.Vector3])[], most = 0.45): void {
  const f = a.f;
  let left = most;
  for (let i = 0; i < 8 && left > 0; i++) {
    const short = Math.max(...places.map(([side, at]) => {
      const [arm, elbow, hand] = side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL];
      const palm = a.hands[side].at('palm').length() * 0.75; // (the wrist stops short of a thing by the hand)
      return spot(arm.parent!, arm.position.x, arm.position.y, arm.position.z).distanceTo(vec(at)) - (elbow.position.length() + hand.position.length()) * 0.985 - palm;
    }));
    if (short <= 0) return;
    const by = Math.min(left, short * 1.6);
    f.torso.rotation.x += by;
    f.head.rotation.x -= by * 0.5;
    left -= by;
  }
}

/** Says, while the films are being made, whose hand does not get to its thing: from most sides it looks as if it did (tools/film_reach.mjs). */
function told(a: Actor, side: Side, h: Hold): void {
  const { wrist } = a.hands[side];
  wrist.updateWorldMatrix(true, false);
  const off = a.hands[side].at(h.by ?? 'palm').applyMatrix4(wrist.matrixWorld).distanceTo(vec(h.at));
  if (off < 0.01) return;
  const [arm, elbow, hand] = side === 'R' ? [a.f.armR, a.f.elbowR, a.f.handR] : [a.f.armL, a.f.elbowL, a.f.handL];
  const mm = (m: number): number => Math.round(m * 1000);
  const far = arm.getWorldPosition(new THREE.Vector3()).distanceTo(vec(h.at));
  console.warn(`film: ${a.f.character} ${side} is ${mm(off)} mm from what it holds (that is ${mm(far)} from a shoulder with an arm of ${mm(elbow.position.length() + hand.position.length())})`);
}

/** Half of a wrist's turn goes into the forearm (the investigator's own sleeves see to it themselves: playerHands.ts). */
function roll(a: Actor, side: Side): void {
  const { skin } = a.f;
  if (!skin || a.f.character === 'player') return;
  const bone = skin.bones[skin.names.indexOf(`forearmRoll${side}`)];
  if (!bone) return;
  const { y, w } = (side === 'R' ? a.f.handR : a.f.handL).quaternion;
  bone.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(y, w));
}

/** Plants a foot: its ankle over a point of the figure's own ground, its toes turned out by `out`, the heel lifted by `heel`; `knee`: where the knee looks, in the figure's own frame. */
export function plant(a: Actor, side: Side, x: number, y: number, z: number, out = 0.12, heel = 0, knee: V3 = [0, 0.15, 1]): void {
  const f = a.f;
  const [leg, shin, foot] = side === 'R' ? [f.legR, f.kneeR, f.footR] : [f.legL, f.kneeL, f.footL];
  const s = side === 'R' ? -1 : 1;
  f.root.updateMatrix();
  f.body.updateMatrix();
  const chain = new THREE.Matrix4();
  const parents: THREE.Object3D[] = [];
  for (let o = leg.parent; o && o !== f.root; o = o.parent) parents.unshift(o);
  for (const o of parents) {
    o.updateMatrix();
    chain.multiply(o.matrix);
  }
  const back = chain.clone().invert();
  const turned = new THREE.Quaternion().setFromRotationMatrix(back);
  const to = new THREE.Vector3(x, y + f.ankle + 0.1 * Math.sin(heel), z).applyMatrix4(back).sub(leg.position);
  const pole = new THREE.Vector3(knee[0] * s + s * Math.sin(out) * 0.8, knee[1], knee[2]).applyQuaternion(turned);
  const bent = solve(to, shin.position.length(), foot.position.length(), pole, 1);
  leg.quaternion.copy(bent.upper);
  shin.quaternion.copy(bent.lower);
  const flat = turned.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(heel, s * out, 0, 'YXZ')));
  foot.quaternion.copy(bent.upper.clone().multiply(bent.lower).invert().multiply(flat));
}

const [P, Q, S] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
/** Lays a thing in a hand: its own origin at the point the hand's shape holds, turned by `turn` from the hand's own frame (a hand's fingers lie along -y, its palm looks along x). */
export function carry(a: Actor, side: Side, thing: THREE.Object3D, by: Grip, turn: THREE.Euler | THREE.Quaternion, off: V3 = [0, 0, 0]): void {
  const { wrist } = a.hands[side];
  wrist.updateWorldMatrix(true, false);
  wrist.matrixWorld.decompose(P, Q, S);
  const at = a.hands[side].at(by).add(new THREE.Vector3(...off)).applyMatrix4(wrist.matrixWorld);
  Q.multiply(turn instanceof THREE.Quaternion ? turn : new THREE.Quaternion().setFromEuler(turn));
  if (thing.parent) {
    thing.parent.updateWorldMatrix(true, false);
    thing.parent.worldToLocal(at);
    Q.premultiply(thing.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  }
  thing.position.copy(at);
  thing.quaternion.copy(Q);
}
