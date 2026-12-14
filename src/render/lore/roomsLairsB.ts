/**
 * What is built into single rooms of Red Hook's vaults, the old captain's house, the Whateley farmhouse, the Waite house, the sculptor's tower, the Rue d'Auseil (2026-12-12; render/roomOwn.ts calls them, by 'dungeon/room'): what
 * hangs, floats, is carved on a wall or lies on a floor in that one room and no other, each from its tale (one file to a dungeon). It has no collider: what a
 * body should bump into is a piece of the room's set (data/hallSets*.ts, data/roomSets.ts). Render only.
 */

import type { RoomOwnFn } from '../roomOwn';
import { HYPNOS } from './roomsHypnos';
import { OLD_MAN } from './roomsOldMan';
import { RED_HOOK } from './roomsRedHook';
import { WAITE } from './roomsWaite';
import { WHATELEY } from './roomsWhateley';
import { ZANN } from './roomsZann';

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = { ...RED_HOOK, ...OLD_MAN, ...WHATELEY, ...WAITE, ...HYPNOS, ...ZANN };
