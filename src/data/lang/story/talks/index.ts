/**
 * What can be asked of people and what they say to it, and all the words of those who wait at the places (data/asks/, data/placePeople/), in
 * German, French and Spanish: a file a person, by their id. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.)
 */

import type { ThreeTongues } from '../tongues';
import { CLAPHAM_LEE_TALK } from './clapham_lee';
import { ALICE_TALK } from './alice';
import { ED_TALK } from './ed';
import { IWANICKI_TALK } from './iwanicki';
import { WARD_TALK } from './ward';
import { ELIZA_TALK } from './eliza';
import { BARNABAS_TALK } from './barnabas';
import { PTH_THYA_TALK } from './pth_thya';
import { LAVINIA_TALK } from './lavinia';
import { OLD_WHATELEY_TALK } from './old_whateley';
import { NOYES_TALK } from './noyes';
import { JAN_MARTENSE_TALK } from './jan_martense';

export const TALKS: Readonly<Record<string, ThreeTongues>> = {
  clapham_lee: CLAPHAM_LEE_TALK,
  alice: ALICE_TALK,
  ed: ED_TALK,
  iwanicki: IWANICKI_TALK,
  ward: WARD_TALK,
  eliza: ELIZA_TALK,
  barnabas: BARNABAS_TALK,
  pth_thya: PTH_THYA_TALK,
  lavinia: LAVINIA_TALK,
  old_whateley: OLD_WHATELEY_TALK,
  noyes: NOYES_TALK,
  jan_martense: JAN_MARTENSE_TALK,
};
