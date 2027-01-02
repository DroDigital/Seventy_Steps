/**
 * How a creature's arm gives so that its palm can lie flat on whoever it holds (2027-01-02, docs/AFFLICTIONS.md §5; the author's rule of 2026-12-20, that the hands face what they do). Its
 * clip knows nothing of where on him the hand comes to lie, and a wrist bends only so far: where the two do not go together the hand is turned in its place, its fingers round to where its
 * forearm points, and the elbow is swung about the line from the shoulder to the hand, each as little as will do. Once it has hold it stays as it lies, whatever its clip does with it, and
 * is shifted only where the wrist is at its end. Each picture goes on from the last, so that nothing jumps. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { back, round, times, type Quat } from './boneTurn';
import { HAND, palmTo, type Palm } from './gripHand';

const EASE = {
  bends: 0.75, // the share of what a wrist bends that it bends gladly...
  turns: 0.75, // ...and of what it turns
  about: 0.03, // what a radian of the hand turned in its place costs as it takes hold, beside one the wrist is past that...
  elbow: 0.05, // ...and one of the elbow swung
  most: [1.7, 1.1], // radians of either
  first: 0.28, // the steps in which all of it is gone through when the hand comes on
  steps: [0.04, 0.015, 0.005], // and those it goes by after, every sixtieth of a second: no quicker than a hand is shifted on what it holds
} as const;

/** How one hand lies on him, and how far its elbow is swung (radians). */
export interface Eased {
  lies: Quat;
  elbow: number;
}

/** What it costs the wrist to have the hand as `lies`, turned by `about` in its place, on a forearm that stands as `fore`, swung by `elbow`. */
function strain(palm: Palm, fore: Quat, lies: Quat, out: V3, axis: V3, about: number, elbow: number): number {
  const q = times(back(times(round(axis, elbow), 0, fore, 0), 0), 0, times(round(out, about), 0, lies, 0), 0);
  const d = q[0] * palm.arm[0] + q[1] * palm.arm[1] + q[2] * palm.arm[2];
  let spin = Math.abs(2 * Math.atan2(d, q[3]));
  if (spin > Math.PI) spin = 2 * Math.PI - spin;
  const swing = 2 * Math.acos(Math.min(1, Math.hypot(q[3], d)));
  return Math.max(0, swing - HAND.bends * EASE.bends) ** 2 + Math.max(0, spin - HAND.turns * EASE.turns) ** 2 + EASE.about * about * about + EASE.elbow * elbow * elbow;
}

/**
 * How the hand lies and its elbow is swung, from how they were in the last picture (`last`; null as the hand comes on, when it takes hold as near as it can to how its clip has it, `was`):
 * what it lies on looks `out`, its forearm stands as `fore`, and the elbow swings about `axis`, where `swings`.
 */
export function easeWrist(last: Eased | null, palm: Palm, fore: Quat, was: Quat, out: V3, axis: V3, swings: boolean, dt: number): Eased {
  const [far, wide] = EASE.most;
  const lies = palmTo(palm, last?.lies ?? was, out);
  const at = { about: 0, elbow: last?.elbow ?? 0 };
  let least = strain(palm, fore, lies, out, axis, 0, at.elbow);
  const to = (about: number, elbow: number): boolean => {
    if (Math.abs(elbow) > (swings ? wide : 0)) return false;
    const c = strain(palm, fore, lies, out, axis, about, elbow);
    if (c >= least) return false;
    [least, at.about, at.elbow] = [c, about, elbow];
    return true;
  };
  if (!last) for (let a = -far; a <= far; a += EASE.first) for (let e = -wide; e <= wide; e += EASE.first) to(a, e);
  const pace = Math.min(3, Math.max(0.5, dt * 60));
  for (const step of EASE.steps) {
    const d = step * pace;
    if (!to(at.about + d, at.elbow)) to(at.about - d, at.elbow);
    if (!to(at.about, at.elbow + d)) to(at.about, at.elbow - d);
  }
  return { lies: times(round(out, at.about), 0, lies, 0), elbow: at.elbow };
}
