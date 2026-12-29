/**
 * The hand the investigator holds out to somebody (2026-12-29; docs/IN_YOUR_CARE.md 2.3): where it goes, and how far each part of him is into it. It is laid on the shoulder of whoever
 * stands or sits within his reach, taken about the arm above the elbow where he has them come along (`arm`), and held out open before whoever is farther off than that. He goes down
 * on his knee to whoever sits, kneels or lies. The head is there first, then the ribs and the foot that takes the weight, then the arm, the fingers last; and drawing it back the arm goes
 * first. All of it goes on from where it is when it is broken off. What is laid on his body: render/careHand.ts. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import type { Figure } from '../figures';
import { clamp, Follower, inFigure, V, type Side } from '../personActs/limbs';

/** What is laid over the investigator's pose, in his own frame: how far each part of him is in it, 0 to 1. */
export interface HandOut {
  look: number;
  trunk: number;
  step: number;
  kneel: number;
  arm: number;
  grip: number; // the fingers: 0 open, 1 closed on it
  offered: number; // 0: the hand lies on them; 1: it is held out open before him, its palm up
  draw: number; // metres he draws it to him: they are to come
  to: THREE.Vector3; // where the palm goes...
  palm: THREE.Vector3; // ...and the ways it and the fingers look
  fingers: THREE.Vector3;
  eyes: THREE.Vector3; // whom he looks at
  time: number;
  was: { arm: THREE.Quaternion[]; time: number }; // that arm as it was last set: no joint of it goes round faster than an arm can (careHand.ts)
}

interface Part {
  of: Follower;
  late: number; // seconds after the hand is asked for that it begins
}

export interface HandLife {
  to?: Entity; // whose shoulder it is
  readonly palm: THREE.Vector3; // where the palm is wanted, in the world
  side: Side | null; // which of their arms: chosen as it begins, and kept
  low: boolean;
  offers: number;
  age: number; // seconds since it was held out, and since it was let go
  gone: number;
  clock: number; // his own: it neither stops nor begins anew
  kind: 'hand' | 'arm';
  readonly parts: Record<'look' | 'trunk' | 'step' | 'arm' | 'grip', Part>;
  kneel: number;
  round: number; // which way round their arm his fingers go: chosen as it begins, and kept
  readonly draw: Follower;
  readonly spot: { at: THREE.Vector3; face: THREE.Vector3; palm: THREE.Vector3; fingers: THREE.Vector3 }; // in the world, eased: they breathe, and may stir under it
  known: boolean;
  readonly was: HandOut['was'];
}

export const HAND = {
  kneel: { below: 1.02, down: 0.78, up: 0.62 }, // metres their shoulder is under which he kneels, and seconds he takes over it
  reach: 1.18, // metres from his shoulder to theirs that the lean and the step still bring together
  shoulder: 0.062, // metres from the joint of a shoulder to the cloth on top of it
} as const;

export const newHandLife = (): HandLife => ({
  palm: new THREE.Vector3(), side: null, low: false, offers: 0, age: 0, gone: 0, clock: 0, kind: 'hand',
  parts: { look: { of: new Follower(2.1, 0.95), late: 0 }, trunk: { of: new Follower(1.25, 0.92), late: 0.05 }, step: { of: new Follower(1.7, 1), late: 0.02 }, arm: { of: new Follower(1.25, 0.9), late: 0.13 }, grip: { of: new Follower(1.7, 1), late: 0.42 } },
  kneel: 0, round: 0, draw: new Follower(0.95, 0.9), spot: { at: V(), face: V(), palm: V(0, -1, 0), fingers: V(0, 0, 1) }, known: false, was: { arm: [], time: 0 },
});

export interface HandAsk {
  kind?: 'hand' | 'arm'; // none: it is let go
  since: number;
  to?: Entity;
  other?: Figure; // whoever it is held out to, as they were last drawn...
  stands: V3 | null; // ...or where they are, if nobody has drawn them yet
  time: number;
  dt: number;
  own(p: THREE.Vector3): THREE.Vector3; // a point of the world in his own frame
}

const REST = ['look', 'trunk', 'step', 'arm', 'grip'] as const;

/** One picture on: what is laid over him, or nothing once all of it is back. */
export function heldOut(life: HandLife, f: Figure, o: HandAsk): HandOut | undefined {
  const { dt } = o;
  const on = o.kind !== undefined;
  life.clock += dt;
  if (on && life.gone > 0) [life.age, life.gone] = [0, 0];
  if (on) {
    life.kind = o.kind!;
    if (life.to !== o.to) [life.to, life.side, life.known, life.round] = [o.to, null, false, 0];
    life.age += dt;
    aim(life, f, o);
  } else life.gone += dt;
  for (const name of REST) {
    const p = life.parts[name];
    const late = on ? life.age > p.late : name === 'look' ? life.gone > 0.3 : name === 'arm' || name === 'grip' ? true : life.gone > 0.1; // (his eyes leave them last)
    p.of.step(on && late ? 1 : on || !late ? Math.max(0, p.of.at || 0) : 0, Number.isNaN(p.of.at) ? ((p.of.at = 0), dt) : dt);
  }
  const down = on && life.low && life.age > 0.06;
  life.kneel = clamp(life.kneel + (down ? dt / HAND.kneel.down : on && life.low ? 0 : life.gone > 0.12 || (on && !life.low) ? -dt / HAND.kneel.up : 0));
  const at = (name: (typeof REST)[number]): number => clamp(life.parts[name].of.at, 0, 1.06);
  const pull = on && life.kind === 'arm' && life.age > 0.5 ? 1 : 0;
  if (Number.isNaN(life.draw.at)) life.draw.at = 0;
  life.draw.step(pull, dt);
  if (!on && life.kneel <= 0 && REST.every((n) => at(n) < 0.004)) return undefined;
  const { spot } = life;
  life.palm.copy(spot.at);
  const way = (v: THREE.Vector3): THREE.Vector3 => o.own(v.clone().add(f.root.position)).multiply(f.root.scale).normalize();
  return {
    look: at('look'), trunk: at('trunk'), step: at('step') * (1 - clamp(life.kneel * 3)), kneel: life.kneel, arm: at('arm'),
    grip: at('grip') * (life.kind === 'arm' ? 0.62 : 0.2 + 0.1 * Math.sin(life.age * 2.1) ** 2) * (1 - 0.6 * life.offers), offered: life.offers, draw: 0.09 * Math.max(0, life.draw.at),
    to: o.own(spot.at.clone()), palm: way(spot.palm), fingers: way(spot.fingers), eyes: o.own(spot.face.clone()), time: life.clock, was: life.was,
  };
}

const up = V(0, 1, 0);

/** Where the palm goes now: on whichever shoulder of theirs is nearer to his left hand. */
function aim(life: HandLife, f: Figure, o: HandAsk): void {
  const other = o.other;
  const mine = f.root.localToWorld(V(0.16, 1.35, 0));
  const { spot } = life;
  if (!other) {
    if (o.stands) [spot.face, spot.at].forEach((p, i) => p.set(o.stands!.x, o.stands!.y + (i ? 1.3 : 1.55), o.stands!.z));
    life.offers = 1;
  }
  const world = (joint: THREE.Object3D, p = V()): THREE.Vector3 => other!.root.localToWorld(inFigure(other!, joint, p));
  const away = (other ? world(other.torso, V(0, 0.45, 0)) : spot.at.clone()).sub(f.root.position).setY(0).normalize(); // from him to them
  let [at, palm, fingers] = [V(), V(), V()];
  const face = other ? world(other.head, V(0, 0.12, 0.05)) : spot.face.clone();
  if (other) {
    const joint = (s: Side): THREE.Vector3 => world(s === 'R' ? other.armR : other.armL);
    life.side ??= joint('R').distanceTo(mine) <= joint('L').distanceTo(mine) + 0.04 ? 'R' : 'L';
    const shoulder = joint(life.side);
    if (life.age < 0.1) life.round = 0;
    if (life.age < 0.1) life.low = shoulder.y - f.root.position.y < HAND.kneel.below;
    const arm = life.side === 'R' ? other.armR : other.armL;
    const bone = world(arm, V(0, -1, 0)).sub(shoulder).normalize(); // down the upper arm
    const side = world(other.torso, V(life.side === 'R' ? -1 : 1, 0, 0)).sub(world(other.torso)).normalize(); // out of the shoulder
    if (life.kind === 'arm') { // round the arm above the elbow, from without and before, the thumb inward
      const outward = side.clone().addScaledVector(away, -0.9).addScaledVector(bone, 0).normalize();
      outward.addScaledVector(bone, -outward.dot(bone)).normalize();
      at = shoulder.clone().addScaledVector(bone, 0.2).addScaledVector(outward, 0.05);
      palm = outward.clone().negate();
      fingers = V().crossVectors(bone, palm);
      life.round ||= fingers.dot(away) < 0 ? -1 : 1;
      fingers.multiplyScalar(life.round);
      fingers.addScaledVector(up, 0.25).normalize();
    } else { // on the round of the shoulder: over its top and a little before it, the fingers on behind
      const top = up.clone().addScaledVector(away, -0.55).addScaledVector(side, 0.4).normalize();
      at = shoulder.clone().addScaledVector(top, HAND.shoulder).addScaledVector(side, 0.03);
      palm = top.clone().negate();
      fingers = away.clone().addScaledVector(side, 0.25);
      fingers.addScaledVector(palm, -fingers.dot(palm)).normalize();
    }
    const far = at.distanceTo(f.root.localToWorld(V(0.16, life.low ? 1.0 : 1.38, 0)));
    const offers = far > HAND.reach ? 1 : 0;
    if (life.age < 0.1) life.offers = offers;
    else if (offers !== life.offers) life.offers += Math.sign(offers - life.offers) * Math.min(Math.abs(offers - life.offers), o.dt * 2.5);
  }
  if (life.offers > 0) { // held out before him, open, to be taken
    const down = life.low ? 0.72 : 1.08;
    const out = mine.clone().setY(f.root.position.y + down).addScaledVector(away, 0.62);
    at = other ? at.lerp(out, life.offers) : out;
    palm.lerp(up.clone().addScaledVector(away, 0.12), life.offers).normalize();
    fingers.lerp(away, life.offers).normalize();
  }
  const k = life.known ? 1 - Math.exp(-o.dt * 9) : 1; // (a hand goes with what it lies on, a moment behind)
  spot.at.lerp(at, life.known ? Math.max(k, 1 - Math.exp(-o.dt * 25)) : 1);
  spot.palm.lerp(palm, k).normalize();
  spot.fingers.lerp(fingers, k).normalize();
  spot.face.lerp(face, k);
  life.known = true;
}
