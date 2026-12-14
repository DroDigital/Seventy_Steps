/**
 * The lore pass's own data gathered (2026-12-12): the sizes of the set pieces built in code (`LORE_KITS`, joined to data/setKits.ts'
 * `SET_KITS`) and the air of the dungeons' rooms (`ROOM_AIR`, data/roomAir.ts). One file to a group of places.
 */

import type { RoomAir } from '../roomAir';
import type { SetKit } from '../setKits';
import { KITS as PLACESA } from './kitsPlacesA';
import { KITS as PLACESB } from './kitsPlacesB';
import { KITS as PLACESC } from './kitsPlacesC';
import { KITS as PLACESD } from './kitsPlacesD';
import { KITS as PLACESE } from './kitsPlacesE';
import { KITS as LAIRSA } from './kitsLairsA';
import { KITS as LAIRSB } from './kitsLairsB';
import { KITS as WAKINGA } from './kitsWakingA';
import { KITS as WAKINGB } from './kitsWakingB';
import { KITS as DEEP } from './kitsDeep';
import { AIR as A_LAIRSA } from './airLairsA';
import { AIR as A_LAIRSB } from './airLairsB';
import { AIR as A_WAKINGA } from './airWakingA';
import { AIR as A_WAKINGB } from './airWakingB';
import { AIR as A_DEEP } from './airDeep';

export const LORE_KITS: Readonly<Record<string, SetKit>> = { ...PLACESA, ...PLACESB, ...PLACESC, ...PLACESD, ...PLACESE, ...LAIRSA, ...LAIRSB, ...WAKINGA, ...WAKINGB, ...DEEP };

export const ROOM_AIR: Readonly<Record<string, readonly RoomAir[]>> = { ...A_LAIRSA, ...A_LAIRSB, ...A_WAKINGA, ...A_WAKINGB, ...A_DEEP };
