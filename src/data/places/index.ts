/** Every dungeon's zones, by its id, and every horror's hall and open arena, by the horror's (docs/PLACE_SOUND.md). Data only. */

import type { PlaceZone, StageSound } from '../placeSound';
import { ARENAS } from './arenas';
import { DEEP, DEEP_HALLS } from './deep';
import { LAIR_HALLS, LAIRS } from './lairs';
import { WAKING, WAKING_HALLS } from './waking';

export const DUNGEON_SOUND: Readonly<Record<string, readonly PlaceZone[]>> = { ...LAIRS, ...WAKING, ...DEEP };
export const STAGE_SOUND: Readonly<Record<string, StageSound>> = { ...LAIR_HALLS, ...WAKING_HALLS, ...DEEP_HALLS, ...ARENAS };
