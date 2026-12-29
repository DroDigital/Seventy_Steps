/** Those who can be in the investigator's care (types.ts says what is in one), in the order of the lands. Data only. */

import type { Care } from './types';
import { SURVEYOR_CARE } from './surveyor';
import { ZADOK_CARE } from './zadok';

export type { Care, CareHalt, CareId, CareSpot, CareTrouble, CareWave, LostHow } from './types';

/** All of them, by the lands' order. (The demo's build keeps those of its two lands: tools/demo/rules/outside.ts.) */
export const CARES: readonly Care[] = [SURVEYOR_CARE, ...(__DEMO__ ? [] : [ZADOK_CARE])];

/** One of them by their id. */
export const careOf = (id: string): Care | undefined => CARES.find((c) => c.id === id);
