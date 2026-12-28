/**
 * What can be asked of people and what they say to it, and all the words of those who wait at the places (data/asks/, data/placePeople/), in
 * German, French and Spanish: a file a person, by their id. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.)
 */

import type { ThreeTongues } from '../tongues';
import { CLAPHAM_LEE_TALK } from './clapham_lee';
import { ALICE_TALK } from './alice';
import { ED_TALK } from './ed';
import { IWANICKI_TALK } from './iwanicki';

export const TALKS: Readonly<Record<string, ThreeTongues>> = {
  clapham_lee: CLAPHAM_LEE_TALK,
  alice: ALICE_TALK,
  ed: ED_TALK,
  iwanicki: IWANICKI_TALK,
};
