/**
 * Where the elbows of a film fall, found ahead of time (2026-12-27, asked for: "sometimes the movements are stuttering (like when armitage draws the sign)", "some of the characters' arm
 * movements are still unnatural"). Asked for one moment by itself (filmArm.ts), an elbow has often two places that are as good, and leaps from the one to the other as they change places. So
 * a scene is gone through once by tools/film_lay.mjs, what every place weighs is written down for all of it, and the elbow is given the one way through that is both good and quiet
 * (tools/film/arms/path.ts). What is kept is that way, as the turn of `elbowOf`: twenty knots a second of a curve whose speed never breaks. No Three.js.
 */

import type { Side } from './filmHands';

/** Seconds from one knot to the next. */
export const KNOT = 0.05;

/** The way of one elbow while a hand is held to something: the `nth` hold of that side in the frames of that time (filmReach.ts `hold`). */
export interface Falls {
  who: string; // as the scene's cast has them
  side: Side;
  nth: number;
  from: number; // seconds into the scene
  turns: readonly number[]; // thousandths of a radian, at each knot
}

const scenes = new Map<string, readonly Falls[]>();
export const giveFalls = (scene: string, falls: readonly Falls[]): void => void scenes.set(scene, falls);
export const fallsOf = (scene: string): readonly Falls[] => scenes.get(scene) ?? [];

/** Of whom, of which side, and the how manieth hold of it: the turn, or nothing if it was not found ahead. */
export type Falling = (who: string, side: Side, nth: number) => number | undefined;

export function fallsAt(scene: string, t: number): Falling {
  const now = fallsOf(scene).filter((f) => t > f.from - 1e-3 && t < f.from + f.turns.length * KNOT).sort((x, y) => y.from - x.from); // (of two the one that has begun last)
  return (who, side, nth) => {
    const f = now.find((f) => f.who === who && f.side === side && f.nth === nth);
    return f && at(f.turns, (t - f.from) / KNOT) / 1000;
  };
}

/** A curve that goes by its knots, and whose speed and change of speed never leap. */
function at(knots: readonly number[], u: number): number {
  const last = knots.length - 1;
  const x = Math.min(last, Math.max(0, u));
  const n = Math.min(Math.max(0, last - 1), Math.floor(x));
  const k = x - n;
  const by = [(1 - k) ** 3, 3 * k ** 3 - 6 * k * k + 4, -3 * k ** 3 + 3 * k * k + 3 * k + 1, k ** 3];
  return by.reduce((sum, b, i) => sum + (b / 6) * knots[Math.min(last, Math.max(0, n - 1 + i))], 0);
}
