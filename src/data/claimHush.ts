/**
 * The silence about the thing in the night sky (docs/OUTSIDENESS.md 4.3): what of a night's own sounds is still there before it, second by second, and how they come back when it is over.
 * It is heard to come, by whoever listens: the wind lets up, nothing calls any more, and the crickets, which are far off on every other night and hardly to be heard, draw in about him until
 * there is nothing else. Then they stop, all at once, as they do for somebody who comes near. Then the last of the wind dies, in the ear and in the grass alike, and with it whatever else can
 * be heard far off; and the hiss of his own lamp goes last. None of it is faded as a sound is faded: each part has its own way of ending. What is silent while it is seen is the world.
 * Afterwards there is one cricket, and another that answers it (data/claimSound.ts `cricket`), and then there are all of them, close by still, and the wind, and only long after that the music.
 *
 * In the nights after (4.6) a song begins with the same sign, and with no more than that: the crickets draw in, and stop, and one looks up. The wind and his lamp are only less, for it is not for the whole
 * of him this time. When it has been sung it comes back as it did then; but where somebody has made a noise against it (8.5) the night is there again as when a window is thrown open.
 * At the Court nothing has to stop for the last couplet: everything there has stopped. What there is of wind lets up a little, and it is a good while before there is any music again (`pipes`, `piped`).
 * Pure data and arithmetic; render/claimQuiet.ts has it heard and seen.
 */

import { CLAIM, course, type Key } from './claimScene';
import { CLAIM_AWAY } from './claimWhen';

/** How much there is of each part of a night's sound: 1 as in any night, 0 nothing. */
export interface Quiet {
  insects: number; // crickets and frogs, as far off as in any night...
  near: number; // ...and the crickets close about him, of which any other night has none: 0
  calls: number; // owls, dogs, what cries out once
  wind: number; // in the ear, and in the grass and the leaves
  far: number; // whatever else a place sounds of: water, the hum of a town
  lamp: number; // the hiss of his lantern
  score: number; // the music and the dark's own hum
}

/** As on any other night. */
export const ANY_NIGHT: Quiet = { insects: 1, near: 0, calls: 1, wind: 1, far: 1, lamp: 1, score: 1 };

type Parts = Readonly<Record<keyof Quiet, readonly Key[]>>;

/** As it comes, by the seconds since it set out for him (systems/claim.ts `claimNears`, claimSung.ts `songNears`: twelve of them, eight for a song, six when it is late). */
const COMES: Parts = {
  near: [[0, 0], [2, 0.3], [5, 0.85], [9, 1]],
  calls: [[0, 1], [0.05, 0]],
  score: [[0, 1], [4, 0]],
  wind: [[0.5, 1], [5.5, 0.5]],
  far: [[0.5, 1], [5.5, 0.6]],
  insects: [[0, 1]],
  lamp: [[0, 1]],
};

/** As it goes back, if it does: a fight, a door, a talk. */
const LETS: Parts = {
  near: [[0, 0]],
  calls: [[0, 1]],
  score: [[0, 0], [1.2, 1]],
  wind: [[0, 0.5], [3, 1]],
  far: [[0, 0.6], [3, 1]],
  insects: [[0, 1]],
  lamp: [[0, 1]],
};

/** As it falls, by its own seconds (data/claimWhen.ts: it lasts seven and a half at the least). */
const FALLS: Parts = {
  insects: [[0.4, 1], [0.48, 0]],
  near: [[0.4, 1], [0.48, 0]],
  calls: [[0, 1], [0.05, 0]],
  score: [[0, 1], [3.2, 0]],
  wind: [[1.4, 1], [3, 0.4], [5.2, 0]],
  far: [[2, 1], [5.6, 0]],
  lamp: [[5, 1], [7, 0]],
};

/** As it ends, by the seconds of the scene, which go on after it. */
const ENDS: Parts = {
  insects: [[CLAIM.seconds + 1, 0], [CLAIM.seconds + 9, 1]], // (the one that begins is 2.8 before the end: render/claimScene.ts)
  near: [[CLAIM.seconds + 0.5, 0], [CLAIM.seconds + 4.5, 0.8], [CLAIM.seconds + 17, 0.65], [CLAIM.seconds + 38, 0]],
  lamp: [[CLAIM.seconds - 3.4, 0], [CLAIM.seconds - 2.4, 1]],
  wind: [[CLAIM.seconds - 1.5, 0], [CLAIM.seconds + 6, 1]],
  far: [[CLAIM.seconds - 1, 0], [CLAIM.seconds + 7, 1]],
  score: [[CLAIM.seconds + 5, 0], [CLAIM.seconds + 21, 1]],
  calls: [[CLAIM.seconds + 15, 0], [CLAIM.seconds + 15.1, 1]],
};

/** As it falls for a song, by the song's own seconds (systems/claimSung.ts). */
const SINGS: Parts = {
  insects: [[0, 1], [0.08, 0]],
  near: [[0, 1], [0.08, 0]],
  calls: [[0, 1], [0.05, 0]],
  score: [[0, 1], [1.8, 0]],
  wind: [[0.5, 1], [2.3, 0.3]],
  far: [[0.5, 1], [2.3, 0.35]],
  lamp: [[0.3, 1], [2, 0.55]],
};

/** As it ends when one has been sung through, by the seconds since... */
const SUNG: Parts = {
  insects: [[3, 0], [10, 1]], // (the one that begins: 0.9, render/claimSongs.ts)
  near: [[3, 0], [7, 0.75], [15, 0.55], [28, 0]],
  lamp: [[0, 0.55], [2, 1]],
  wind: [[0, 0.3], [6, 1]],
  far: [[0, 0.35], [6, 1]],
  score: [[7, 0], [20, 1]],
  calls: [[12, 0], [12.1, 1]],
};

/** ...and when it was cut: by somebody's noise, or by whatever has him now. */
const CUT: Parts = {
  insects: [[0.7, 0], [1.5, 1]],
  near: [[0.7, 0], [1.6, 0.9], [7, 0.55], [18, 0]],
  lamp: [[0, 0.55], [0.8, 1]],
  wind: [[0, 0.3], [2, 1]],
  far: [[0, 0.35], [2, 1]],
  score: [[2, 0], [9, 1]],
  calls: [[2, 0], [2.1, 1]],
};

/** As it is at the Court while the one flute has the last couplet, by its own seconds... */
const PIPES: Parts = {
  insects: [[0, 1]],
  near: [[0, 0]],
  calls: [[0, 1], [0.05, 0]],
  score: [[0, 1], [0.5, 0]],
  wind: [[0.3, 1], [2.5, 0.35]],
  far: [[0.3, 1], [2.5, 0.35]],
  lamp: [[0.3, 1], [2, 0.6]],
};

/** ...and after it. */
const PIPED: Parts = {
  insects: [[0, 1]],
  near: [[0, 0]],
  calls: [[6, 0], [6.1, 1]],
  wind: [[0, 0.35], [8, 1]],
  far: [[0, 0.35], [8, 1]],
  lamp: [[0, 0.6], [2, 1]],
  score: [[12, 0], [26, 1]],
};

const COURSES = { comes: COMES, lets: LETS, hush: FALLS, scene: ENDS, song: SINGS, sung: SUNG, cut: CUT, pipes: PIPES, piped: PIPED } as const;
export type Hushed = keyof typeof COURSES;

/** The ways in which it comes back, and the second of each at which all of it is as it was: of the scene's own seconds, or since a song was over, or since it went back. */
export const QUIET_OVER = { scene: CLAIM.seconds + 38, sung: 28, cut: 18, lets: 3, piped: 26 } as const;
/** Seconds in which the crickets that had drawn in are as far off as ever, when it goes back. */
export const NEAR_LETS = 1.5;
/** Broken off, it ends as it does when it has been seen: from this second on. */
export const QUIET_BREAKS = CLAIM.seconds - 3.4;

export const QUIET_PARTS: readonly (keyof Quiet)[] = ['insects', 'near', 'calls', 'wind', 'far', 'lamp', 'score'];

/** What there is to be heard: `stage` its coming, the silence, what is seen after it, a song, or what comes after any of these; and its seconds. */
export function quietAt(stage: Hushed, t: number, into: Quiet = { ...ANY_NIGHT }): Quiet {
  for (const k of QUIET_PARTS) into[k] = course(COURSES[stage][k], t);
  return into;
}

/** The seconds of the scene as they are seen and heard: whoever looks away goes on from near its end. */
export const secondsOf = (t: number, away: number): number => (away < 0 ? t : CLAIM.seconds - CLAIM_AWAY.takes + (t - away));
