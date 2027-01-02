/**
 * The silence about the thing in the night sky (docs/OUTSIDENESS.md 4.3): what of a night's own sounds is still there before it, second by second, and how they come back when it is over.
 * The insects stop all at once, as they do for somebody who comes near. Then the wind dies, in the ear and in the grass alike, and with it whatever else can be heard far off; and the
 * hiss of his own lamp goes last. None of it is faded as a sound is faded: each part has its own way of ending. What is silent while it is seen is the world. Afterwards there is one
 * cricket, and then there are all of them, and the wind, and only long after that the music. Pure data and arithmetic; render/claimQuiet.ts has it heard and seen.
 */

import { CLAIM, course, type Key } from './claimScene';
import { CLAIM_AWAY } from './claimWhen';

/** How much there is of each part of a night's sound: 1 as in any night, 0 nothing. */
export interface Quiet {
  insects: number; // crickets and frogs
  calls: number; // owls, dogs, what cries out once
  wind: number; // in the ear, and in the grass and the leaves
  far: number; // whatever else a place sounds of: water, the hum of a town
  lamp: number; // the hiss of his lantern
  score: number; // the music and the dark's own hum
}

type Parts = Readonly<Record<keyof Quiet, readonly Key[]>>;

/** As it falls, by its own seconds (data/claimWhen.ts: it lasts seven and a half at the least). */
const FALLS: Parts = {
  insects: [[0.4, 1], [0.48, 0]],
  calls: [[0, 1], [0.05, 0]],
  score: [[0, 1], [3.2, 0]],
  wind: [[1.4, 1], [3, 0.4], [5.2, 0]],
  far: [[2, 1], [5.6, 0]],
  lamp: [[5, 1], [7, 0]],
};

/** As it ends, by the seconds of the scene, which go on after it. */
const ENDS: Parts = {
  insects: [[CLAIM.seconds - 2.8, 0], [CLAIM.seconds - 2.4, 0.16], [CLAIM.seconds - 0.5, 0.24], [CLAIM.seconds + 5.5, 1]],
  lamp: [[CLAIM.seconds - 3.4, 0], [CLAIM.seconds - 2.4, 1]],
  wind: [[CLAIM.seconds - 1.5, 0], [CLAIM.seconds + 6, 1]],
  far: [[CLAIM.seconds - 1, 0], [CLAIM.seconds + 7, 1]],
  score: [[CLAIM.seconds + 5, 0], [CLAIM.seconds + 21, 1]],
  calls: [[CLAIM.seconds + 15, 0], [CLAIM.seconds + 15.1, 1]],
};

/** The second of the scene at which all of it is as it was. */
export const QUIET_OVER = CLAIM.seconds + 21;
/** Broken off, it ends as it does when it has been seen: from this second on. */
export const QUIET_BREAKS = CLAIM.seconds - 3.4;

const ALL: readonly (keyof Quiet)[] = ['insects', 'calls', 'wind', 'far', 'lamp', 'score'];

/** What there is to be heard: `stage` the silence or what is seen after it, and its seconds. */
export function quietAt(stage: 'hush' | 'scene', t: number, into: Quiet = { insects: 1, calls: 1, wind: 1, far: 1, lamp: 1, score: 1 }): Quiet {
  const parts = stage === 'hush' ? FALLS : ENDS;
  for (const k of ALL) into[k] = course(parts[k], t);
  return into;
}

/** The seconds of the scene as they are seen and heard: whoever looks away goes on from near its end. */
export const secondsOf = (t: number, away: number): number => (away < 0 ? t : CLAIM.seconds - CLAIM_AWAY.takes + (t - away));
