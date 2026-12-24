/**
 * What is built into single rooms of the University Library, the Witch House, Sentinel Hill, Y'ha-nthlei, Curwen's catacombs (2026-12-12; render/roomOwn.ts calls them, by 'dungeon/room'): what
 * hangs, floats, is carved on a wall or lies on a floor in that one room and no other, each from its tale. It has no collider: what a
 * body should bump into is a piece of the room's set (data/hallSets*.ts, data/roomSets.ts). Render only.
 */

import type { RoomOwnFn } from '../roomOwn';
import { CURWEN_ROOMS } from './wakingACurwen';
import { LIBRARY_ROOMS } from './wakingALibrary';
import { SENTINEL_ROOMS } from './wakingASentinel';
import { WITCH_ROOMS } from './wakingAWitch';
import { YHANTHLEI_ROOMS } from './wakingAYhanthlei';

// (the demo keeps the Library and the Witch House alone: the rest is left out of its bundle, docs/DEMO_BUILD.md)
export const ROOMS: Readonly<Record<string, RoomOwnFn>> = __DEMO__ ? { ...LIBRARY_ROOMS, ...WITCH_ROOMS } : { ...LIBRARY_ROOMS, ...WITCH_ROOMS, ...SENTINEL_ROOMS, ...YHANTHLEI_ROOMS, ...CURWEN_ROOMS };
