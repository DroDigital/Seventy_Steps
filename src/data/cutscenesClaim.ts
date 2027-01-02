/**
 * The scene of the thing in the night sky (docs/OUTSIDENESS.md 4.3): how long it lasts, and the little that is said in it. What is to be seen in it is the sky's own course (claimCourse.ts),
 * what is to be heard the song's (claimSound.ts), and its lens is planned by claimLens.ts; here are its words, which are what he hears, set down as he would in his notebook, and the
 * dark between the last star and the first cricket. There are no bars, no name, and no key that skips it: one can only look away. Data only; render/claimScene.ts plays it.
 */

import { CLAIM_BLEND, CLAIM_GRASS } from './claimLens';
import { CLAIM } from './claimScene';
import { shot, type Scene } from './cutscenes';

export const CLAIM_SCENE: Scene = {
  id: 'claim',
  sim: 'slow',
  slow: 1,
  firm: true,
  bare: true,
  pauses: true,
  blend: [0, CLAIM_BLEND[1]], // (it leans in by itself)
  shots: [shot({ dur: CLAIM.seconds })],
  beats: [
    { at: 8.5, caption: 'There is somebody singing. It is a long way off.', hold: 4 },
    { at: 14.6, caption: 'A single note, very low.', hold: 3 },
    { at: 22, caption: 'Something is being sung to sleep.', hold: 5 },
    { at: 42.8, caption: 'A second note. It does not belong.', hold: 3 },
    { at: 48.6, caption: 'Something has turned over.', hold: 3.5 },
    { at: 55.6, caption: 'They have stopped.', hold: 2.6 },
    { at: 60.6, caption: 'Somebody is being hushed. There is nobody else here.', hold: 4.2 },
    { at: CLAIM_GRASS.at - 0.5, fade: 'black', over: 0.46 },
    { at: CLAIM_GRASS.at + 0.04, fade: 'clear', over: CLAIM_GRASS.dark },
    { at: 72.2, caption: 'The crickets.', hold: 2.2 },
  ],
};

/** What is read at the foot of the screen before it, as they stop; and after it, by whoever looked away. */
export const CRICKETS_STOP = 'The crickets have stopped.';
/** Where it has gone by without being seen (systems/claim.ts `goesBy`): one begins again, and he tells himself so; and the next time they stop. */
export const CRICKETS_GO_ON = 'One of them has begun again. It was nothing.';
export const CRICKETS_AGAIN = 'They have stopped again.';
export const WENT_ON = 'I looked away. It went on without me, and I can hear how.';
/** At the Court, where there was never a cricket: they had all stopped (data/claimNights.ts `court`). */
export const FLUTE_AGAIN = 'One of the flutes has begun again.';

/** What he hears in a later night at each of the first four steps of the Tall Man's path: the same line, by fewer of them every time, and from nearer by (docs/OUTSIDENESS.md 4.6). */
export const SUNG_NEARER: readonly string[] = [
  'They are singing. It is the same as that night.',
  'There are fewer of them, and they are nearer.',
  'Three of them. I could say where each one is standing.',
  'One. It is close by me, and it has my voice.',
];
