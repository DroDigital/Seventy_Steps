/**
 * What a wound does after the blow (docs/IMPACT.md §3): it bleeds from where it is on the body, wherever the body goes. A deep one spurts by the
 * beat of the heart, for as long as there is one; all of them drip, less and less, so that a struck foe leaves a trail and a dying one its pool;
 * and the blood runs down the skin (the wound's own texels say how far: shaders/skin.ts). Render only.
 */

import { BLEED, isWet, type BloodKind } from '../../data/gore';
import type { Blood } from '../blood';
import { wayNow } from './modelParts';
import { pointOn } from './modelPose';

export interface Leak {
  wound: number; // its place among the body's wounds
  bone: number;
  at: [number, number, number]; // in the rest pose
  out: [number, number, number]; // the way out of the flesh there, in the rest pose
  bad: number; // 0..1
  born: number;
  next: number; // when its next drop falls
  jet: number; // when the next of its jet leaves, while the heart drives it out
}

/** A body's wounds that still bleed, and when its heart was stopped (Infinity: it beats). */
export interface Bleeding { leaks: Leak[]; stopped: number }
export const createBleeding = (): Bleeding => ({ leaks: [], stopped: Infinity });

const P = { x: 0, y: 0, z: 0 };
const D = { x: 0, y: 0, z: 0 };
const between = (a: number, b: number, k: number): number => a + (b - a) * Math.min(1, Math.max(0, k));

/** How far (0..0.45) the blood of a wound of `age` seconds has run: the fraction its code carries to the shader. */
export const ranAt = (age: number): number => 0.45 * (1 - Math.exp((-3 * age) / BLEED.runs));

/** Lets a body's wounds bleed at `time`: `mats` its bones as they are drawn, `wounds` its texels. */
export function bleed(b: Bleeding, blood: Blood | undefined, kind: BloodKind, mats: Float32Array, wounds: Float32Array, time: number): void {
  if (!isWet(kind)) return;
  for (let i = b.leaks.length - 1; i >= 0; i--) {
    const l = b.leaks[i];
    const age = time - l.born;
    const code = Math.floor(wounds[l.wound * 8 + 7]); // (NaN at a stump, which is no wound of the skin's)
    if (code <= 3) wounds[l.wound * 8 + 7] = code + ranAt(age);
    if (age > BLEED.drips) { // (it has run as far as it will)
      b.leaks.splice(i, 1);
      continue;
    }
    if (!blood) continue;
    const dead = time - b.stopped;
    const pumps = dead < 0 ? (l.bad > BLEED.deep ? 1 - age / BLEED.pumps : 0) : 1 - dead / BLEED.pumps;
    const stroke = ((age * BLEED.beat) % 1) / BLEED.pulse; // 0..1 through the part of a beat in which it is driven out: it rises, and falls away
    if (pumps > 0 && stroke < 1 && time >= l.jet) {
      l.jet = time + BLEED.jet;
      pointOn(mats, 0, l.bone, l.at, P);
      wayNow(mats, l.bone, l.out, D);
      const v = between(BLEED.spurt[0], BLEED.spurt[1], pumps) * (0.6 + 0.6 * l.bad) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, stroke + 0.2)));
      blood.drip(P, { x: D.x * v, y: Math.max(0.2, D.y) * v * 0.8, z: D.z * v }, kind, 1, time);
    }
    if (time < l.next) continue;
    l.next = time + between(BLEED.every[0], BLEED.every[1], age / BLEED.drips) * (1.4 - l.bad) * (0.7 + 0.6 * Math.random());
    pointOn(mats, 0, l.bone, l.at, P);
    blood.drip(P, { x: 0, y: -0.2, z: 0 }, kind, 1, time);
  }
}
