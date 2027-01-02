/**
 * The words of the Tall Man's path in German, French and Spanish: a file a part of it (docs/OUTSIDENESS.md). A part whose name ends in `_far`
 * is of the lands the free demo has not, and is left out of it whole (tools/demo/rules/outside.ts).
 */

import type { ThreeTongues } from '../tongues';
import { CLAIMED_LINES } from './claimed';
import { DEEDS_LINES } from './deeds';
import { DEEDS_FAR_LINES } from './deedsFar';
import { HIS_ECHOES_LINES } from './hisEchoes';
import { HIS_ERRANDS_LINES } from './hisErrands';
import { HIS_WORDS_LINES } from './hisWords';
import { STOOD_LINES } from './stood';
import { STOOD_FAR_LINES } from './stoodFar';
import { STONES_FAR_LINES } from './stonesFar';
import { SUNG_LINES } from './sung';
import { TURNINGS_FAR_LINES } from './turningsFar';
import { VOICE_LINES } from './voice';
import { WRONGS_LINES } from './wrongs';

export const OUTSIDE_LINES: Readonly<Record<string, ThreeTongues>> = {
  claimed: CLAIMED_LINES,
  deeds: DEEDS_LINES,
  deeds_far: DEEDS_FAR_LINES,
  turnings_far: TURNINGS_FAR_LINES,
  his_words: HIS_WORDS_LINES,
  his_errands: HIS_ERRANDS_LINES,
  his_echoes: HIS_ECHOES_LINES,
  stones_far: STONES_FAR_LINES,
  stood: STOOD_LINES,
  stood_far: STOOD_FAR_LINES,
  sung: SUNG_LINES,
  voice: VOICE_LINES,
  wrongs: WRONGS_LINES,
};
