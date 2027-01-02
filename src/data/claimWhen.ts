/**
 * When the thing in the night sky comes, how one looks away from it, and what it leaves (docs/OUTSIDENESS.md 4.2, 4.3; systems/claim.ts): the numbers of all three. Data only.
 */

import { STOPS } from './claimSong';

export const CLAIM_WHEN = {
  /** Minutes of the journey: none before the first; from the second the saddle does not put it off any more; from the third it waits for nothing but the next rest or rising in the open. */
  first: 8,
  saddle: 18,
  sure: 25,
  deaths: 3, // ...or this many deaths, whichever comes sooner
  calm: 10, // seconds out of any fight, out of doors and with nobody talking, before it sets out...
  comes: 12, // ...and the seconds it takes to come, all of that still so: the crickets draw in about him, and the wind lets up (data/claimHush.ts `COMES`)
  risen: 6, // ...and after a rest or a rising, once it is sure: it has set out by then, and is this near
  looks: 30, // frames between two times it is asked whether all that is so...
  each: 3, // ...and between two looks for a place the lens can stand at, one of eight at a time
  waits: 14, // seconds more that the silence lasts for somebody who has walked in among houses while it fell, until he comes out from between them
  /**
   * It is seen once in a journey, and where the whole of the sky is over him it is twice the sight that it is between houses. So while there is time (up to the saddle's minute, and as long as it need
   * not come yet) it wants such a place, to set out and to be seen: for as many seconds as this it looks for one before the silence falls, and before it ends. Where there is none it goes by
   * unseen: the crickets go on, and he knows that they can stop. After so many seconds it sets out anew, and then it takes what there is.
   */
  seeks: 8,
  passes: 1,
  again: 60,
  hour: 0.72, // of the night: the point has come up, and the false dawn has not (systems/clock.ts)
  runs: 0.2, // the least share of a night that runs by in the silence: the stars are to be seen to go
  hush: [7.5, 12] as const, // seconds the silence lasts, for the least and for the whole of a night
  turns: 1.15, // radians a second he turns by to face it: his boots follow (render/playerFooting.ts)
} as const;

/** To look away from it. Seconds of the scene between which he can: once they have stopped, they have seen him. */
export const CLAIM_AWAY = {
  from: 14.5,
  until: STOPS,
  holds: 0.7, // seconds the key is held down for it...
  slips: 0.45, // ...and the seconds in which that is lost again, let go
  takes: 3.95, // and from there, until he is his own master again: he looks at the ground by his feet, and the lens comes up out of it
} as const;

export const CLAIM_LEAVES = {
  insight: 1, // for either answer
  mind: 20, // what it takes of the mind of whoever stayed to the end: a fifth of a whole one...
  floor: 42, // ...and never past this, which leaves the mind uneasy and no worse (SANITY.bands)
  hour: 0.955, // of the night: what is left of it for whoever stayed
} as const;
