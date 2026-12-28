/**
 * A step aside from a blow, of one that has no legs to take it with and hangs in the air (docs/BOSS_MOTION.md; 2026-12-28). It was drawn as a
 * rat's spring is (slip.ts `laySpring`): it reared up the wrong way first, as if it had haunches to gather. What is borne on a wind has
 * nothing to push off from: it lies over into its way at once, its top before its foot, and is gone; it hangs back against its own speed as
 * it is stopped, and rights itself. Pure numbers, no Three.js.
 */

import { DART } from '../../../data/motion/airTuning';
import { SLIP } from '../../../data/motion/motionTuning';
import { near, smooth } from './drift';
import type { Went } from './pace';
import { add, type Posture } from './posture';

const DEG = Math.PI / 180;

export interface Dart {
  way: [left: number, ahead: number]; // a unit vector, as it faces
  leans: number; // how far it lies over that way, 0 to 1
  v: number; // and how fast that changes, a second
  lifts: number;
}
export const createDart = (): Dart => ({ way: [0, -1], leans: 0, v: 0, lifts: 0 });

/** A line through its keys, level at each. */
function along(f: number): number {
  const keys = DART.leans;
  let i = 1;
  while (i < keys.length - 1 && f > keys[i][0]) i++;
  const [[a, x], [b, y]] = [keys[i - 1], keys[i]];
  return x + (y - x) * smooth((f - a) / (b - a));
}

/** `frame`: how far into it the simulation has it (null: it is about none). */
export function stepDart(d: Dart, frame: number | null, went: Went, dt: number, root: number): void {
  if (dt <= 0) return;
  const far = Math.hypot(went.left, went.ahead);
  if (frame !== null && frame < SLIP.carried && far > 1e-4) {
    const by = frame < 2 ? 1 : near(0.03, dt);
    d.way[0] += (went.left / far - d.way[0]) * by;
    d.way[1] += (went.ahead / far - d.way[1]) * by;
  }
  const to = frame === null ? 0 : along(frame);
  const w = DART.springs / Math.sqrt(root);
  const e = Math.exp(-w * dt);
  const off = d.leans - to;
  const k = (d.v + w * off) * dt;
  [d.leans, d.v] = [to + (off + k) * e, (d.v - w * k) * e];
  const up = frame !== null && frame < SLIP.carried ? Math.sin((Math.PI * frame) / SLIP.carried) : 0;
  d.lifts += (up - d.lifts) * near(0.05, dt);
}

export function layDart(p: Posture, d: Dart, amount: number, height: number): void {
  if (Math.abs(d.leans) < 1e-4 && d.lifts < 1e-4) return;
  const much = d.leans * DART.deg * DEG * amount;
  const [ahead, aside] = [d.way[1] * much, -d.way[0] * much];
  add(p.hips, ahead * DART.hips, 0, aside * DART.hips);
  add(p.chest, ahead, 0, aside);
  add(p.head, ahead * DART.head, 0, aside * DART.head);
  p.move[1] += d.lifts * DART.lifts * height * amount;
}
