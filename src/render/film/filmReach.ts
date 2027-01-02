/**
 * Arms and legs put where they are wanted (2026-12-25, asked for: "make sure everything is held correctly in their hands"). A foot is planted where it stands, whatever the hips
 * do over it; a hand takes hold of a thing: the point its shape holds things by (filmHands.ts) comes to the thing, its palm faces the way that is asked, its fingers lie the way
 * that is asked as far as a wrist bends, and the elbow falls where an elbow would. What is carried is laid in the hand instead. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import type { Actor } from './filmCast';
import type { Grip, Side } from './filmHands';
import { elbowOf, poleAt, shoulderOf, turnOf } from './filmArm';
import { DOWN as DOWN_THE_ARM, girthOf, sleeveOf, type Girth } from './girth';
import { track } from './filmMotion';

export type { V3 };
const vec = (p: V3 | THREE.Vector3): THREE.Vector3 => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p));

interface Bent {
  upper: THREE.Quaternion;
  lower: THREE.Quaternion;
  /** The way the lower part lies, in the frame the limb hangs in. */
  along: THREE.Vector3;
}

const NEARLY = { arm: 0.965, leg: 0.985 }; // of a limb's length: from there on it straightens ever more slowly, and is never quite straight (or its middle joint would leap as it goes); a leg someone stands on is all but straight
/** How far a limb's end is put that is wanted `d` away, as a share of all it has. */
const reaches = (d: number, nearly: number): number => (d <= nearly ? d : nearly + (0.9985 - nearly) * (1 - Math.exp(-(d - nearly) / (0.9985 - nearly))));

/** The two turns that put a limb's end at `to`, in the frame it hangs in, its middle joint toward `pole`; `fold`: which way that joint bends about its x (an elbow -1, a knee 1). */
function solve(to: THREE.Vector3, upper: number, lower: number, pole: THREE.Vector3, fold: 1 | -1): Bent {
  const d = Math.max(Math.abs(upper - lower) + 0.01, reaches(to.length() / (upper + lower), fold < 0 ? NEARLY.arm : NEARLY.leg) * (upper + lower));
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
  /** Where the elbow is wanted, if not where it falls by itself (filmArm.ts), in the chest's frame, for a right arm (a left one's is its mirror); and how much that weighs (0.35, if it is not said). */
  elbow?: V3;
  firm?: number;
  /** How high what it is laid on lies, in the world: the lowest of its fingers or its palm comes down on that, and `at` says where over it. */
  on?: number;
  /** The most the wrist bends out of the forearm's line, to the palm or the back, radians; to a side it goes half as far. */
  wrist?: number;
  /** How much further up the shoulder is than the hand asks for, radians: a breath lifts it, whatever the arm does. */
  shrug?: number;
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
const NONE = new THREE.Quaternion();
/** The roll of an upper arm about its own length is given to the elbow, but for a third of it: a sleeve sewn to the shoulder would be wrung by it (the investigator's are swung, not rolled: playerHands.ts). */
function shared({ upper, lower, along }: Bent): Bent {
  const swing = new THREE.Quaternion().setFromUnitVectors(DOWN, DOWN.clone().applyQuaternion(upper));
  const twist = swing.clone().invert().multiply(upper);
  const third = new THREE.Quaternion().slerp(twist, 0.3);
  return { upper: swing.multiply(third), lower: third.clone().invert().multiply(twist).multiply(lower), along };
}

/** How far a hand is turned over on its forearm, radians, one way or the other; and a turn by so much. */
const over = ({ y, w }: THREE.Quaternion): number => 2 * Math.atan2(w < 0 ? -y : y, Math.abs(w));
const about = (angle: number): THREE.Quaternion => new THREE.Quaternion(0, Math.sin(angle / 2), 0, Math.cos(angle / 2));
/** A hand on its forearm, by `k` from one way of lying there to another: it is turned over as a forearm turns, and never round by the side on which none does (the shortest way through the air
 *  is now the one and now the other, and a hand that is asked halfway between them would flip). */
export function turnedOver(from: THREE.Quaternion, to: THREE.Quaternion, k: number): THREE.Quaternion {
  const [a, b] = [over(from), over(to)];
  return about(a + (b - a) * k).multiply(about(-a).multiply(from).slerp(about(-b).multiply(to), k));
}

/**
 * Brings a hand to a thing and closes the wrist on it, by `k` from where the pose has them: straight through the air, as hands go, with the elbow going over from the one place to the other (its joints
 * turned each by itself, an arm swung round in ways no arm goes: "robot-like"). Its fingers' shape must have been laid.
 */
export function hold(a: Actor, side: Side, h: Hold, k = 1): void {
  const nth = a.holds ? a.holds[side]++ : 0; // (counted whether it holds yet or not: its elbow's way goes by this number)
  if (k <= 0) return;
  if (a.hangs) a.hangs[side] = false;
  if (a.laps) a.laps[side] = undefined;
  const f = a.f;
  const [arm, elbow, hand] = side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL];
  const s = side === 'R' ? 1 : -1;
  const parent = arm.parent!;
  const chest = f.chest ?? f.torso;
  hand.updateWorldMatrix(true, false);
  const grip = a.hands[side].at(h.by ?? 'palm');
  const [elbowWas, gripWas, handWas] = [spot(elbow, 0, 0, 0), grip.clone().applyMatrix4(hand.matrixWorld), hand.getWorldQuaternion(new THREE.Quaternion())];
  shouldered(a, side, h, k);
  parent.updateWorldMatrix(true, false);
  const [at0, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  parent.matrixWorld.decompose(at0, turn, size);
  const home = turn.clone().invert();
  const into = (v: V3 | THREE.Vector3): THREE.Vector3 => vec(v).applyQuaternion(home).normalize();
  const girth = girthOf(a);
  const lies = (h.by ?? 'palm') === 'palm'; // (what is held by the fingers' ends stays where it is)
  const place = lies ? laidOn(girth, vec(h.at), vec(h.palm)) : vec(h.at);
  const at = parent.worldToLocal(place.clone()).sub(arm.position);
  const [palm, along] = [into(h.palm), h.along && into(h.along)];
  const [upper, fore] = [elbow.position.length(), hand.position.length()];
  const most = h.wrist ?? WRIST;
  const wanted = h.elbow && way(chest, h.elbow[0] * s, h.elbow[1], h.elbow[2]).applyQuaternion(home).normalize();
  const axes = { down: into([0, -1, 0]), back: way(chest, 0, 0, -1).applyQuaternion(home), out: way(chest, -s, 0, 0).applyQuaternion(home) };
  /** How deep a place of the arm would be in their own trunk. */
  const trunk = (p: THREE.Vector3): number => girth(parent.localToWorld(AT.copy(p).add(arm.position))) / a.place.scale.x;
  const sleeve = sleeveOf(a);
  const { table } = a;
  const thick = Math.max(SLEEVE, sleeve[0]);
  /** How deep a place of the arm would be in the table before them. */
  const inTable = table && ((p: THREE.Vector3): number => {
    const { x, y, z } = parent.localToWorld(p.add(arm.position));
    return Math.max(0, Math.min(table.top + thick - y, x - table.x[0], table.x[1] - x, z - table.z[0] + thick, table.z[1] - z));
  });
  const known = a.falls?.(side, nth);
  /** Where the elbow falls with the wrist there. */
  const falls = (to: THREE.Vector3): THREE.Vector3 => elbowOf({ to, upper, fore, palm, along, ...axes, trunk, sleeve, within: inTable }, wanted, h.firm, known, a.asked && ((all) => a.asked!(side, nth, k, to, all)));
  let pole = falls(at);
  let bent = solve(at, upper, fore, pole, -1);
  const wrist = new THREE.Quaternion();
  const all = a.hands[side].places();
  /** Brings the hand to where none of it is in what it lies on, nor in themselves. */
  const clears = (to: THREE.Vector3): void => {
    let [low, most, sum] = [1e9, 0, 0];
    AWAY.set(0, 0, 0);
    for (const [p, thick] of all) {
      const q = parent.localToWorld(AT.copy(p).applyQuaternion(wrist).add(to).add(arm.position));
      low = Math.min(low, q.y - thick);
      const deep = girth(q, OUT) + thick;
      most = Math.max(most, deep);
      const share = Math.exp(deep / EVENLY); // (the deepest of them says which way, and one that is all but as deep has its say in it: or the hand would leap as the one is passed by the other)
      sum += share;
      AWAY.addScaledVector(OUT, share);
    }
    if (most > 0) place.addScaledVector(AWAY, Math.min(0.06, most) / sum);
    if (h.on !== undefined) place.y += h.on - low;
    at.copy(parent.worldToLocal(AT.copy(place))).sub(arm.position);
  };
  for (let i = 0; i < 12; i++) { // (where the wrist is hangs on how the hand lies, and how it lies on where the wrist is)
    const lies = along ? within(bent.along, along, palm, most) : bent.along.clone();
    const y = lies.negate();
    const x = palm.clone().multiplyScalar(s).addScaledVector(y, -palm.dot(y) * s);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    wrist.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    const to = at.clone().sub(grip.clone().applyQuaternion(wrist));
    if (i === 1 || i === 4 || i === 7) pole = falls(to);
    bent = solve(to, upper, fore, pole, -1);
    if (lies && (i === 2 || i === 5 || i === 8)) clears(to);
  }
  const rolled = (b: Bent): Bent => (f.character === 'player' ? b : shared(b));
  bent = rolled(bent);
  let [lies0, lies1]: [THREE.Quaternion?, THREE.Quaternion?] = [];
  if (k < 1) { // on its way there
    const [from, turned] = [parent.worldToLocal(gripWas).sub(arm.position), home.clone().multiply(handWas)];
    const wristWas = from.clone().sub(grip.clone().applyQuaternion(turned));
    const was = turnOf(axes, wristWas, parent.worldToLocal(elbowWas).sub(arm.position));
    const set = rolled(solve(wristWas, upper, fore, poleAt(axes, wristWas, was), -1)); // (the pose may have the arm rolled in another way than this would have it: that goes out of it on the way)
    [lies0, lies1] = [set.upper.invert().multiply(arm.quaternion), elbow.quaternion.clone().multiply(set.lower.invert())];
    const goes = turnOf(axes, at.clone().sub(grip.clone().applyQuaternion(wrist)), pole);
    const own = turnedOver(hand.quaternion, bent.upper.clone().multiply(bent.lower).invert().multiply(wrist), k);
    from.lerp(at, k);
    wrist.copy(turned);
    for (let i = 0; i < 6; i++) { // (where the wrist is hangs on how the hand lies on the forearm, and how that lies on where the wrist is)
      const to = from.clone().sub(grip.clone().applyQuaternion(wrist));
      bent = solve(to, upper, fore, poleAt(axes, to, was + (goes - was) * k), -1); // (an elbow goes over by way of below, and never over the top)
      wrist.copy(bent.upper).multiply(bent.lower).multiply(own);
    }
    bent = rolled(bent);
  }
  arm.quaternion.copy(bent.upper);
  elbow.quaternion.copy(bent.lower);
  if (lies0 && lies1) {
    arm.quaternion.multiply(lies0.slerp(NONE, k));
    elbow.quaternion.premultiply(lies1.slerp(NONE, k));
  }
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(wrist);
  roll(a, side);
  if (import.meta.env.DEV && k > 0.98) told(a, side, { ...h, at: place });
}

const SLEEVE = 0.052; // metres: half of what an elbow in its sleeve is through
const [AT, OUT, AWAY] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const EVENLY = 0.005; // metres
const BACK = 0.03; // metres: from the middle of a palm through to the back of it

/** A hand goes to somebody's own trunk and not into it: the place comes out to where their clothes are, and by a hand's thickness where the back of it is to them. */
function laidOn(girth: Girth, at: THREE.Vector3, palm: THREE.Vector3): THREE.Vector3 {
  const deep = girth(at, OUT);
  const into = deep + 0.004 + BACK * Math.max(0, OUT.dot(palm) / (palm.length() || 1));
  return into > 0 ? at.addScaledVector(OUT, into) : at;
}

const [REACH, ROUND] = [new THREE.Vector3(), new THREE.Vector3()];
const GIVES = 0.006; // metres a sleeve gives, where it lies against the coat
const SOFT = 0.006; // metres: from how far off it begins to be kept away, so that a swinging arm is met by its coat, and not stopped by it
/** Swings an arm that hangs out from the shoulder until neither its elbow nor what is under it is in the trunk, nor in what is worn on it. */
export function standsOff(a: Actor, side: Side): void {
  const [arm, elbow, hand] = side === 'R' ? [a.f.armR, a.f.elbowR, a.f.handR] : [a.f.armL, a.f.elbowL, a.f.handL];
  const fore = hand.position.length();
  const girth = girthOf(a);
  const size = a.place.scale.x;
  const sleeve = sleeveOf(a);
  const places = [...DOWN_THE_ARM.map((k, n) => [elbow, k * fore, (sleeve[n] - GIVES) * size] as const), [hand, 0.09, 0.022 * size] as const];
  const from = spot(arm, 0, 0, 0);
  const home = arm.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
  for (let i = 0; i < 6; i++) {
    let all = 0;
    ROUND.set(0, 0, 0);
    for (const [joint, down, thick] of places) {
      const p = spot(joint, 0, -down, 0);
      const deep = SOFT * Math.log1p(Math.exp((girth(p, OUT) + thick) / SOFT));
      REACH.copy(p).sub(from);
      const by = deep / REACH.length();
      REACH.cross(OUT).normalize();
      ROUND.addScaledVector(REACH, by ** 4); // (the deepest of them says how far, the others a little)
      all += by ** 3;
    }
    const angle = all > 1e-12 ? ROUND.divideScalar(all).length() : 0;
    if (angle < 1e-5) return;
    arm.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ROUND.divideScalar(angle).applyQuaternion(home), Math.min(0.2, angle)));
  }
}

const COLLAR = { out: 0.035, before: 0.02, goes: 1.5 }; // metres from the spine and before it that a collar bone begins at, on those who have no joint there; and how much more than the investigator's it goes forward: their shoulders are broad

/** The shoulder goes with the hand, by `k`: about where the collar bone begins. */
function shouldered(a: Actor, side: Side, h: Hold, k: number): void {
  const [clav, arm, elbow, hand] = side === 'R' ? [a.f.clavR, a.f.armR, a.f.elbowR, a.f.handR] : [a.f.clavL, a.f.armL, a.f.elbowL, a.f.handL];
  const s = side === 'R' ? 1 : -1;
  const long = elbow.position.length() + hand.position.length();
  const { shrug = 0 } = h;
  const [chest, home] = [clav && arm.parent === clav ? clav.parent! : arm.parent!, a.shoulders?.[side]];
  chest.updateWorldMatrix(true, false);
  if (clav && arm.parent === clav) {
    const [up, forward] = shoulderOf(chest.worldToLocal(vec(h.at)).sub(clav.position).sub(arm.position), long);
    clav.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(clav.rotation.x, forward * s, -(up + shrug) * s)), k);
  } else if (home) {
    const [up, forward] = shoulderOf(chest.worldToLocal(vec(h.at)).sub(home), long);
    const root = new THREE.Vector3(-s * COLLAR.out, home.y, home.z + COLLAR.before);
    arm.position.lerp(home.clone().sub(root).applyEuler(new THREE.Euler(0, forward * COLLAR.goes * s, -(up + shrug) * s)).add(root), k);
  }
}

const EASY = 0.05; // radians: how softly a back begins to give, before it must
/**
 * Leans the back forward until each of these places in the world is within its arm's reach, as anyone does without a thought, by `most` at the most
 * (radians); before `hold`, and for what is not on them. It gives a little before it must and never all at once.
 */
export function leanTo(a: Actor, places: readonly (readonly [Side, V3 | THREE.Vector3])[], most = 0.45): void {
  if (most <= 0) return;
  const f = a.f;
  const from = f.torso.rotation.x;
  /** How much further than their arms the furthest of them is, the back leant so. */
  const short = (by: number): number => {
    f.torso.rotation.x = from + by;
    return Math.max(...places.map(([side, at]) => {
      const [arm, elbow, hand] = side === 'R' ? [f.armR, f.elbowR, f.handR] : [f.armL, f.elbowL, f.handL];
      const palm = a.hands[side].at('palm').length() * 0.75; // (the wrist stops short of a thing by the hand)
      return spot(arm.parent!, arm.position.x, arm.position.y, arm.position.z).distanceTo(vec(at)) - (elbow.position.length() + hand.position.length()) * 0.97 - palm;
    }));
  };
  let [low, high] = [-0.4, most];
  if (short(high) > 0) low = high;
  else if (short(low) < 0) high = low;
  for (let i = 0; i < 14 && high > low; i++) {
    const by = (low + high) / 2;
    if (short(by) > 0) low = by;
    else high = by;
  }
  const by = Math.min(most, EASY * Math.log1p(Math.exp(high / EASY)));
  f.torso.rotation.x = from + by;
  f.head.rotation.x -= by * 0.5;
}

/** Where a hand is at a moment of its way, which way its palm looks and its fingers lie. */
export type HandKey = readonly [at: number, place: V3, palm: V3, along: V3];
/** The way of a hand through such moments (filmMotion.ts): it goes first, and turns a little after. */
export function gesture(keys: readonly HandKey[], late = 0.05): (t: number) => { at: V3; palm: V3; along: V3 } {
  const go = track(keys.map(([t, place]) => [t, ...place]));
  const turn = track(keys.map(([t, , palm, along]) => [t, ...palm, ...along]));
  return (t) => {
    const [at, ways] = [go(t), turn(t - late)];
    return { at: at as unknown as V3, palm: ways.slice(0, 3) as unknown as V3, along: ways.slice(3) as unknown as V3 };
  };
}
/** How a hand lies whose fingers lie `along` and whose palm looks to `palm`. */
function lying(palm: V3 | THREE.Vector3, along: V3 | THREE.Vector3): THREE.Quaternion {
  const y = vec(along).normalize().negate();
  const x = vec(palm).addScaledVector(y, -vec(palm).dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
}
/** One hold on the way to another: the hand is turned over from the one to the other, the short way round. */
export function between(a: Hold, b: Hold, k: number): Hold {
  const mix = (p: V3 | THREE.Vector3, q: V3 | THREE.Vector3): THREE.Vector3 => vec(p).lerp(vec(q), k);
  const elbow = a.elbow && b.elbow ? (a.elbow.map((x, i) => x + (b.elbow![i] - x) * k) as unknown as V3) : a.elbow;
  if (!a.along || !b.along) return { ...a, at: mix(a.at, b.at), palm: mix(a.palm, b.palm), elbow };
  const [p, q] = [lying(a.palm, a.along), lying(b.palm, b.along)];
  const own = (of: V3 | THREE.Vector3, to: V3 | THREE.Vector3, turned: THREE.Quaternion): THREE.Vector3 => // (a palm that is not quite square to its fingers stays as much out of it)
    vec(of).applyQuaternion(p.clone().invert()).lerp(vec(to).applyQuaternion(q.clone().invert()), k).applyQuaternion(turned);
  const turned = p.clone().slerp(q, k);
  return { ...a, at: mix(a.at, b.at), palm: own(a.palm, b.palm, turned), along: own(a.along, b.along, turned), elbow };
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
  console.warn(`film: ${a.place.userData.actor.who} ${side} is ${mm(off)} mm from what it holds (that is ${mm(far)} from a shoulder with an arm of ${mm(elbow.position.length() + hand.position.length())})`);
}

const ALONG = new THREE.Vector3(0, 1, 0);
/** Half of a wrist's turn goes into the forearm (the investigator's own sleeves see to it themselves: playerHands.ts). A turn and its like the other way about are the same to a hand, and not by half
 *  (2027-01-02: where the one went over into the other a forearm sprang half round in its sleeve, and the sleeve was laid anew from there): the shorter way is taken. */
function roll(a: Actor, side: Side): void {
  const { skin } = a.f;
  if (!skin || a.f.character === 'player') return;
  const bone = skin.bones[skin.names.indexOf(`forearmRoll${side}`)];
  if (!bone) return;
  const { y, w } = (side === 'R' ? a.f.handR : a.f.handL).quaternion;
  bone.quaternion.setFromAxisAngle(ALONG, Math.atan2(w < 0 ? -y : y, Math.abs(w)));
}

/** How far over the ground an ankle is, the heel lifted by `heel`: with a joint at the toes the foot goes up from its ball, and without from the end of the shoe. */
export const ankleOver = (f: Actor['f'], heel: number): number =>
  f.ankle + (heel > 0 ? (f.toeR ? 0.105 : 0.205) * Math.sin(heel) - f.ankle * (1 - Math.cos(heel)) : 0.055 * Math.sin(-heel));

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
  const toe = side === 'R' ? f.toeR : f.toeL;
  const to = new THREE.Vector3(x, y + ankleOver(f, heel), z).applyMatrix4(back).sub(leg.position);
  const pole = new THREE.Vector3(knee[0] * s + s * Math.sin(out) * 0.8, knee[1], knee[2]).applyQuaternion(turned);
  const bent = solve(to, shin.position.length(), foot.position.length(), pole, 1);
  leg.quaternion.copy(bent.upper);
  shin.quaternion.copy(bent.lower);
  const flat = turned.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(heel, s * out, 0, 'YXZ')));
  foot.quaternion.copy(bent.upper.clone().multiply(bent.lower).invert().multiply(flat));
  toe?.rotation.set(-Math.max(0, heel), 0, 0);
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
