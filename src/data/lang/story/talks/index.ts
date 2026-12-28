/**
 * What can be asked of people and what they say to it, and all the words of those who wait at the places (data/asks/, data/placePeople/), in
 * German, French and Spanish: a file a person, by their id. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.)
 */

import type { ThreeTongues } from '../tongues';
import { ED_TALK } from './ed';

export const TALKS: Readonly<Record<string, ThreeTongues>> = {
  ed: ED_TALK,
};
