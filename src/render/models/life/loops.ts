/**
 * What is laid over the loops a body plays (docs/BOSS_MOTION.md; 2026-12-28): standing, hanging on its wings, going, coming round. A stroke
 * over a move is laid from its frames (gesture.ts), but a body plays several loops at once, each as loud as it is going that way, and none
 * of them begins or ends anywhere: so the player says which of them play, where in each it is and how loud, and what each is given comes on
 * and goes off as that does, running on in its own time as it fades. It comes on from rest: where an act of the whole body ends its loop is
 * loud at once, and what is laid over that began at its quickest, a start through the whole of it (the Black Man, till 2027-01-01). A Mi-Go
 * is hauled up by each stroke of its wings with it. Pure numbers, no Three.js.
 */

import { LOOPS } from '../../../data/motion/airTuning';
import type { ModelClip } from '../modelFormat';
import { layAdds, type Adds } from './gesture';
import type { Lay } from './stand';

/** One loop as it plays: where in it the body is, frames, and how much of what is drawn is its, 0 to 1. */
export interface Looping {
  clip: ModelClip | null;
  frame: number;
  loud: number;
}

const FASTEST = 240; // frames a second: what goes round quicker than this was put somewhere else in it

/** Those that can play at once. */
export const LOOPS_MOST = 4;
export const createLoops = (): Looping[] => Array.from({ length: LOOPS_MOST }, () => ({ clip: null, frame: 0, loud: 0 }));

/** Puts what plays into the `i`th of `loops`. */
export function sayLoop(loops: Looping[], i: number, clip: ModelClip | null | undefined, frame: number, loud: number): void {
  const l = loops[i];
  l.clip = clip ?? null;
  l.frame = frame;
  l.loud = clip ? loud : 0;
}

/** A loop as what is laid over it follows it. */
interface Following extends Looping { rate: number; swells: number } // (`swells`: how fast it grows louder, a second)

export interface Rounds { is: readonly Following[]; live: boolean }
export const createRounds = (): Rounds => ({ is: Array.from({ length: LOOPS_MOST }, () => ({ clip: null, frame: 0, loud: 0, rate: 0, swells: 0 })), live: false });

/** Lays what `adds` gives each of `loops`, `amount` of it. */
export function layLoops(s: Rounds, adds: Adds, loops: readonly Looping[], dt: number, amount: number, lay: Lay, move: Float32Array, root: number): void {
  const w = 2 / (LOOPS.over * root);
  const e = Math.exp(-w * dt);
  s.is.forEach((own, i) => {
    const { clip, frame, loud } = loops[i];
    if (clip && loud > 0) {
      const long = clip.frames;
      const at = ((frame % long) + long) % long;
      const gone = own.clip === clip && dt > 0 ? at - own.frame - long * Math.round((at - own.frame) / long) : Infinity;
      if (Math.abs(gone) < FASTEST * dt) own.rate = gone / dt;
      else own.rate = 0;
      if (own.clip !== clip) own.loud = own.swells = 0;
      [own.clip, own.frame] = [clip, at];
    } else if (own.clip) own.frame = (own.frame + own.rate * dt + own.clip.frames) % own.clip.frames;
    if (s.live) {
      const off = own.loud - loud;
      const by = (own.swells + w * off) * dt;
      [own.loud, own.swells] = [loud + (off + by) * e, (own.swells - w * by) * e];
    } else [own.loud, own.swells] = [loud, 0];
    if (own.clip && own.loud > 0.002) layAdds(adds, own.clip, own.frame, own.loud * amount, lay, move);
    else if (!loud) own.clip = null;
  });
  s.live = true;
}
