/**
 * The words of those who are in the investigator's care (docs/IN_YOUR_CARE.md) in German, French and Spanish: a file each, by who it is. The demo's
 * build keeps those of its own lands (tools/demo/rules/outside.ts). Their quests, their deeds, and what others say of them stand where those do.
 */

import type { ThreeTongues } from '../tongues';
import { SURVEYOR_CARE_LINES } from './surveyor';
import { ZADOK_CARE_LINES } from './zadok';

export const CARE_LINES: Readonly<Record<string, ThreeTongues>> = {
  surveyor: SURVEYOR_CARE_LINES,
  zadok: ZADOK_CARE_LINES,
};
