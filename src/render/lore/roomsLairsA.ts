/**
 * What is built into single rooms of Munoz's rooms, the castle's cellars, the Outsider's crypt, the old churchyard, the deserted house, the tomb in the swamp, the Shunned House (2026-12-12; render/roomOwn.ts calls them, by 'dungeon/room'): what
 * hangs, floats, is carved on a wall or lies on a floor in that one room and no other, each from its tale. It has no collider: what a
 * body should bump into is a piece of the room's set (data/hallSets*.ts, data/roomSets.ts). Render only.
 */

import type { RoomOwnFn } from '../roomOwn';
import { ROOMS as ALCHEMIST } from './lairsAAlchemist';
import { ROOMS as HOUND } from './lairsAHound';
import { ROOMS as MUNOZ } from './lairsAMunoz';
import { ROOMS as OUTSIDER } from './lairsAOutsider';
import { ROOMS as SHUNNED } from './lairsAShunned';
import { ROOMS as SWAMP } from './lairsASwamp';
import { ROOMS as UNNAMABLE } from './lairsAUnnamable';

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = { ...MUNOZ, ...ALCHEMIST, ...OUTSIDER, ...HOUND, ...UNNAMABLE, ...SWAMP, ...SHUNNED };
