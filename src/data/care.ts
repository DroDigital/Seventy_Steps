/** The numbers of the quests in which somebody is in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 2): the same for all seven, whoever they are (careFolk/). Data only. */

import type { CareId } from './careFolk/types';

export const CARE = {
  minute: 60, // seconds in which a hand still suffices, the first time on a stretch
  minuteAgain: 45, // the second time
  minuteLeast: 30, // and every later one. A halt makes it a whole minute again
  pressed: 0.5, // its pace while something is attacking the investigator: a fight is never the reason
  hand: 2, // seconds the hand is held out. A blow breaks it off, and what was done of it is kept
  handReach: 2.2, // metres
  calls: 25, // metres at which they call one back
  sleeps: 40, // ...and at which all of it goes to sleep until one comes back and speaks to them or gives them a hand
  ahead: 60, // metres one may be before whoever leads (Nathaniel Peaslee), on his way
  shows: 1.2, // seconds at the least between the first move of what wants them and its blow
  drawnOff: 6, // seconds for which any blow turns it to whoever struck it
  noNearer: 14, // metres within which nothing appears
  heard: 12, // metres within which somebody asleep hears a loud thing
} as const;

/** Who can still be found when they are lost: Nathaniel Peaslee's body sits where it sat, and is very polite. Of the six others there is nobody any more. */
export const STAYS: readonly CareId[] = __DEMO__ ? [] : ['nathaniel'];
