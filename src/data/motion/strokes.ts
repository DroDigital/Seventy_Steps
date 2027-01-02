/**
 * Strokes that are made of others (docs/BOSS_MOTION.md). One stroke goes out and comes back at nearly the same pace (life/gesture.ts): that
 * is a movement of the body's own. What a blow does is there at once, and it is the coming back that takes its time. Data only.
 */

import type { MotionStroke } from './motionTypes';

const RISE = 0.42; // of what a stroke does not hold, how much is its going out (life/gesture.ts)...
const SLOWER = (1 - RISE) / RISE; // ...so that it takes so much longer to come back

/**
 * `stroke`, but there within `rises` of the whole gesture's time; and it takes `goes` of it to come back at the end. It is a few strokes one
 * after another, each coming on as the one before it goes, and by as much, so that there is no seam between them.
 */
export function atOnce(stroke: MotionStroke, rises = 0.05, goes = 0.3): readonly MotionStroke[] {
  const [from, to] = [stroke.from ?? 0, stroke.to ?? 1];
  const made: MotionStroke[] = [];
  let [at, up] = [from, rises];
  while (up * SLOWER < goes && at + up * (1 + SLOWER * (1 + SLOWER)) < to) {
    made.push({ ...stroke, from: at, to: at + up * (1 + SLOWER), hold: 0 });
    at += up;
    up *= SLOWER;
  }
  return [...made, { ...stroke, from: at, to, hold: Math.max(0, 1 - (up * (1 + SLOWER)) / (to - at)) }];
}

/** All of `does` so, but what goes to and fro: that has its own beat. */
export const allAtOnce = (does: readonly MotionStroke[], rises = 0.05, goes = 0.3): readonly MotionStroke[] => does.flatMap((stroke) => (stroke.beats ? [stroke] : atOnce(stroke, rises, goes)));
