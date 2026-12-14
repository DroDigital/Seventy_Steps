/**
 * What is built into single rooms of Tsath, the Stairs of Slumber, Ulthar to Kadath, risen R'lyeh, the Mi-Go cities and the Ultimate Void
 * (2026-12-12; render/roomOwn.ts runs them, by 'dungeon/room'): one file to a dungeon (deepTsath.ts, deepRlyeh.ts, …), the great images
 * they share in deepFigures.ts, what stands on and beyond an open room's walls in deepSkyline.ts. Render only.
 */

import type { RoomOwnFn } from '../roomOwn';
import { KADATH_ROOMS } from './deepKadath';
import { RLYEH_ROOMS } from './deepRlyeh';
import { SLUMBER_ROOMS } from './deepSlumber';
import { TSATH_ROOMS } from './deepTsath';
import { VOID_ROOMS } from './deepVoid';
import { YUGGOTH_ROOMS } from './deepYuggoth';

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = { ...TSATH_ROOMS, ...RLYEH_ROOMS, ...YUGGOTH_ROOMS, ...VOID_ROOMS, ...KADATH_ROOMS, ...SLUMBER_ROOMS };
