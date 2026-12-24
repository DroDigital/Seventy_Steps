/**
 * The lore pass's own pieces gathered (2026-12-12): the set pieces built in code for the open places and the dungeons (`LORE_SHAPES`,
 * which render/setShapes.ts draws beside the older built pieces) and what is built into single rooms (`ROOM_OWN`, render/roomOwn.ts).
 * One file to a group of places, so each is its own.
 */

import type { RoomOwnFn } from '../roomOwn';
import { SHAPES as PLACESA } from './shapesPlacesA';
import { SHAPES as PLACESB } from './shapesPlacesB';
import { SHAPES as PLACESC } from './shapesPlacesC';
import { SHAPES as PLACESD } from './shapesPlacesD';
import { SHAPES as PLACESE } from './shapesPlacesE';
import { SHAPES as LAIRSA } from './shapesLairsA';
import { SHAPES as LAIRSB } from './shapesLairsB';
import { SHAPES as WAKINGA } from './shapesWakingA';
import { SHAPES as WAKINGB } from './shapesWakingB';
import { SHAPES as DEEP } from './shapesDeep';
import { ROOMS as R_LAIRSA } from './roomsLairsA';
import { ROOMS as R_LAIRSB } from './roomsLairsB';
import { ROOMS as R_WAKINGA } from './roomsWakingA';
import { ROOMS as R_WAKINGB } from './roomsWakingB';
import { ROOMS as R_DEEP } from './roomsDeep';
import type { ShapeFn } from './types';

export const LORE_SHAPES: Readonly<Record<string, ShapeFn>> = { ...PLACESA, ...PLACESB, ...PLACESC, ...PLACESD, ...PLACESE, ...LAIRSA, ...LAIRSB, ...WAKINGA, ...WAKINGB, ...DEEP };

export const ROOM_OWN: Readonly<Record<string, RoomOwnFn>> = { ...R_LAIRSA, ...R_LAIRSB, ...R_WAKINGA, ...R_WAKINGB, ...R_DEEP };
