/**
 * What keeps anybody from standing like a post (2026-12-25, asked for: "the characters including the investigator should never look stiff"): a breath that lifts the ribs and the
 * collarbones, a head that is never held quite still and settles anew every few seconds, eyes that blink, fingers that stir. It is laid over a pose, before the hands take hold of
 * anything, and is the same at the same moment, so a film can be begun anywhere. Render only.
 */

import type { Actor } from './filmCast';
import { lids } from './filmPoses';
import { necks } from './necks';

/** A number of its own for each beat of a clock, 0 to 1. */
const chance = (beat: number, seed: number): number => {
  const x = Math.sin(beat * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** A slow wander, about -1 to 1, that rests a while at each place and then goes to another. */
export function wander(time: number, seed: number, every = 2.6): number {
  const at = time / every + seed * 3.7;
  const beat = Math.floor(at);
  const [from, to] = [chance(beat, seed), chance(beat + 1, seed)];
  const k = Math.min(1, Math.max(0, (at - beat - 0.62) / 0.38));
  return 2 * (from + (to - from) * k * k * (3 - 2 * k)) - 1;
}

/** How far shut the eyes are for a blink, 0 to 1: one every few seconds, now and then two together. */
function blink(time: number, seed: number): number {
  const every = 3.4;
  const at = time / every + seed * 1.9;
  const beat = Math.floor(at);
  const start = 0.2 + 0.6 * chance(beat, seed + 5);
  const one = (s: number): number => {
    const since = (at - beat - s) * every;
    return since < 0 || since > 0.2 ? 0 : since < 0.07 ? since / 0.07 : 1 - (since - 0.07) / 0.13;
  };
  return Math.max(one(start), chance(beat, seed + 9) > 0.75 ? one(start + 0.085) : 0);
}

export interface Life {
  breath?: number; // how deep, 1 at rest
  head?: number; // how much the head wanders
  hands?: number; // and the fingers
}

export function alive(a: Actor, time: number, seed: number, { breath = 1, head = 1, hands = 1 }: Life = {}): void {
  const { f } = a;
  const b = Math.sin(time * 1.55 + seed * 2.1);
  const in_ = (b + 0.35 * Math.sin(2 * (time * 1.55 + seed * 2.1) + 0.6)) * breath;
  f.torso.rotation.x += 0.006 * in_;
  if (f.chest) f.chest.rotation.x -= 0.014 * in_;
  if (f.clavR) f.clavR.rotation.z -= 0.022 * in_;
  if (f.clavL) f.clavL.rotation.z += 0.022 * in_;
  f.head.rotation.x += 0.007 * in_ + head * 0.03 * wander(time, seed + 2, 3.1);
  f.head.rotation.y += head * 0.055 * wander(time, seed);
  f.head.rotation.z += head * 0.025 * wander(time, seed + 1, 3.7);
  necks(a);
  if (a.shut < 0.5) lids(a, Math.max(a.shut, blink(time, seed)));
  for (const side of ['R', 'L'] as const) a.hands[side].stir(time, seed + (side === 'R' ? 0 : 1.3), hands);
}
