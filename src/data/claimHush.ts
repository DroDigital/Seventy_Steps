/**
 * The silence about the thing in the night sky (docs/OUTSIDENESS.md 4.3): what of a night's own sounds is still there before it, second by second, and how they come back when it is over.
 * The insects stop all at once, as they do for somebody who comes near. Then the wind dies, in the ear and in the grass alike, and with it whatever else can be heard far off; and the
 * hiss of his own lamp goes last. None of it is faded as a sound is faded: each part has its own way of ending. What is silent while it is seen is the world. Afterwards there is one
 * cricket, and then there are all of them, and the wind, and only long after that the music.
 *
 * In the nights after (4.6) a song begins with the same sign, and with no more than that: the crickets stop, and one looks up. The wind and his lamp are only less, for it is not for the whole
 * of him this time. When it has been sung it comes back as it did then; but where somebody has made a noise against it (8.5) the night is there again as when a window is thrown open.
 * Pure data and arithmetic; render/claimQuiet.ts has it heard and seen.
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

/** As it falls for a song, by the song's own seconds (systems/claimSung.ts). */
const SINGS: Parts = {
  insects: [[0, 1], [0.08, 0]],
  calls: [[0, 1], [0.05, 0]],
  score: [[0, 1], [1.8, 0]],
  wind: [[0.5, 1], [2.3, 0.3]],
  far: [[0.5, 1], [2.3, 0.35]],
  lamp: [[0.3, 1], [2, 0.55]],
};

/** As it ends when one has been sung through, by the seconds since... */
const SUNG: Parts = {
  insects: [[0.9, 0], [1.3, 0.16], [3.2, 0.24], [9, 1]],
  lamp: [[0, 0.55], [2, 1]],
  wind: [[0, 0.3], [6, 1]],
  far: [[0, 0.35], [6, 1]],
  score: [[7, 0], [20, 1]],
  calls: [[12, 0], [12.1, 1]],
};

/** ...and when it was cut: by somebody's noise, or by whatever has him now. */
const CUT: Parts = {
  insects: [[0.7, 0], [1.5, 1]],
  lamp: [[0, 0.55], [0.8, 1]],
  wind: [[0, 0.3], [2, 1]],
  far: [[0, 0.35], [2, 1]],
  score: [[2, 0], [9, 1]],
  calls: [[2, 0], [2.1, 1]],
};

const COURSES = { hush: FALLS, scene: ENDS, song: SINGS, sung: SUNG, cut: CUT } as const;
export type Hushed = keyof typeof COURSES;

/** The ways in which it comes back, and the second of each at which all of it is as it was: of the scene's own seconds, or since a song was over. */
export const QUIET_OVER = { scene: CLAIM.seconds + 21, sung: 20, cut: 9 } as const;
/** Broken off, it ends as it does when it has been seen: from this second on. */
export const QUIET_BREAKS = CLAIM.seconds - 3.4;

export const QUIET_PARTS: readonly (keyof Quiet)[] = ['insects', 'calls', 'wind', 'far', 'lamp', 'score'];

/** What there is to be heard: `stage` the silence, what is seen after it, a song, or what comes after one; and its seconds. */
export function quietAt(stage: Hushed, t: number, into: Quiet = { insects: 1, calls: 1, wind: 1, far: 1, lamp: 1, score: 1 }): Quiet {
  for (const k of QUIET_PARTS) into[k] = course(COURSES[stage][k], t);
  return into;
}

/** The seconds of the scene as they are seen and heard: whoever looks away goes on from near its end. */
export const secondsOf = (t: number, away: number): number => (away < 0 ? t : CLAIM.seconds - CLAIM_AWAY.takes + (t - away));
