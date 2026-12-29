/**
 * The words of the Tall Man's path in German, French and Spanish: a file a part of it (docs/OUTSIDENESS.md). A part whose name ends in `_far`
 * is of the lands the free demo has not, and is left out of it whole (tools/demo/rules/outside.ts).
 */

import type { ThreeTongues } from '../tongues';
import { DEEDS_LINES } from './deeds';
import { DEEDS_FAR_LINES } from './deedsFar';
import { TURNINGS_FAR_LINES } from './turningsFar';

export const OUTSIDE_LINES: Readonly<Record<string, ThreeTongues>> = {
  deeds: DEEDS_LINES,
  deeds_far: DEEDS_FAR_LINES,
  turnings_far: TURNINGS_FAR_LINES,
};
