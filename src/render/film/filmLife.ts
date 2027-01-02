/**
 * What keeps anybody from standing like a post (2026-12-25, asked for: "the characters including the investigator should never look stiff"; 2026-12-26: "avoid stiffness in
 * characters"): the small movement of a back, a neck and two arms as it was recorded from people who wait, sit and listen (moves.ts), a breath that comes in quicker than it goes and
 * is never twice the same, eyes that blink, most of all as the head turns, fingers that stir. It is laid over a pose, before the hands take hold of anything, and is the same at the
 * same moment, so a film can be begun anywhere. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import type { Actor } from './filmCast';
import { lids, onThigh } from './filmPoses';
import { standsOff } from './filmReach';
import { moving, SHARE, type MoveName } from './moves';
import { necks } from './necks';

/** A number of its own for each beat of a clock, 0 to 1. */
const chance = (beat: number, seed: number): number => {
  const x = Math.sin(beat * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const soft = (k: number): number => k * k * k * (k * (6 * k - 15) + 10);

/** How full somebody's chest is, 0 to about 1: in over two fifths of a breath, out over half of it, and a rest (`still`: how much of it, and more for who sleeps); each as deep as it happens to be. */
export function breath(time: number, seed: number, every = 4.3, still = 0.1): number {
  const at = time / every + 0.09 * Math.sin(time * 0.37 + seed * 5.1) + seed * 0.618;
  const beat = Math.floor(at);
  const x = (at - beat) * (0.9 / (1 - still));
  const deep = 0.72 + 0.5 * chance(beat, seed + 3);
  return deep * (x < 0.4 ? soft(x / 0.4) : x < 0.9 ? 1 - soft((x - 0.4) / 0.5) : 0);
}

/** How far shut the eyes are for a blink, 0 to 1: one every few seconds, now and then two together. */
function blink(time: number, seed: number): number {
  const every = 3.4;
  const at = time / every + seed * 1.9;
  const beat = Math.floor(at);
  const start = 0.2 + 0.6 * chance(beat, seed + 5);
  const one = (s: number): number => {
    const since = (at - beat - s) * every;
    return since < 0 || since > 0.24 ? 0 : since < 0.08 ? soft(since / 0.08) : 1 - soft((since - 0.08) / 0.16);
  };
  return Math.max(one(start), chance(beat, seed + 9) > 0.75 ? one(start + 0.1) : 0);
}

const [Q, AXIS] = [new THREE.Quaternion(), new THREE.Vector3()];
/** Turns a joint further about its parent's own axes, by a turn's axis times its angle. */
export function lay(j: THREE.Object3D, turns: readonly V3[], k: number): void {
  AXIS.set(0, 0, 0);
  for (const [x, y, z] of turns) AXIS.set(AXIS.x + x * k, AXIS.y + y * k, AXIS.z + z * k);
  const angle = AXIS.length();
  if (angle > 1e-6) j.quaternion.premultiply(Q.setFromAxisAngle(AXIS.divideScalar(angle), angle));
}

export interface Life {
  breath?: number; // how deep, 1 at rest
  head?: number; // how much the head moves of itself
  back?: number; // and the back
  hands?: number; // and the fingers
  /** Whose movement it is: somebody's who sits, if they do, or who stands about. */
  as?: MoveName;
}

export function alive(a: Actor, time: number, seed: number, { breath: deep = 1, head = 1, back = 1, hands = 1, as }: Life = {}): void {
  const { f } = a;
  const [slides, turns] = [{ R: 0, L: 0 }, { R: 0, L: 0 }];
  if (a.bed === undefined) {
    const name = as ?? (a.seat === undefined ? 'idles' : 'sits');
    const [m, share] = [moving(name, time, seed), SHARE[name]];
    if (f.chest) {
      lay(f.torso, [m.of('torso')], share.back * back);
      lay(f.chest, [m.of('chest')], share.back * back);
    } else lay(f.torso, [m.of('torso'), m.of('chest')], share.back * back);
    lay(f.head, [m.of('head')], share.head * head);
    lay(f.armR, [m.of('armR')], share.arms * back);
    lay(f.armL, [m.of('armL')], share.arms * back);
    for (const [i, side] of (['R', 'L'] as const).entries()) { // (a hand on a thigh goes along it, as its arm would swing, and is never quite at rest)
      const slow = time * 0.83 + seed * 2.1 + i * 1.9 + 0.5 * Math.sin(time * 0.31 + seed);
      slides[side] = back * (0.012 * Math.sin(slow) - 1.2 * share.arms * m.of(`arm${side}`)[0]);
      turns[side] = back * 0.03 * Math.cos(slow);
    }
  }
  const full = (breath(time, seed) - 0.35) * deep;
  f.torso.rotation.x += 0.012 * full;
  if (f.chest) f.chest.rotation.x -= 0.034 * full;
  else f.torso.rotation.x -= 0.02 * full;
  if (f.clavR) f.clavR.rotation.z -= 0.05 * full;
  if (f.clavL) f.clavL.rotation.z += 0.05 * full;
  f.head.rotation.x += 0.016 * full;
  for (const side of ['R', 'L'] as const) { // (what hangs keeps clear of the body it hangs by, and what lies on a knee stays on it)
    const lap = a.laps?.[side];
    if (a.hangs?.[side]) standsOff(a, side);
    if (lap) onThigh(a, side, lap[0] + slides[side], 1, lap[1], turns[side]);
  }
  necks(a);
  if (a.shut < 0.5) lids(a, Math.max(a.shut, blink(time, seed)));
  for (const side of ['R', 'L'] as const) a.hands[side].stir(time, seed + (side === 'R' ? 0 : 1.3), hands);
}
