/**
 * What is built into single rooms of the Starry Wisdom church, Akeley's farmhouse, the Elder Things' city, the Great Race's archives (2026-12-12; render/roomOwn.ts calls them, by 'dungeon/room'): what
 * hangs, floats, is carved on a wall or lies on a floor in that one room and no other, each from its tale. It has no collider: what a
 * body should bump into is a piece of the room's set (data/hallSets*.ts, data/roomSets.ts). Render only.
 */

import type { RoomOwnFn } from '../roomOwn';

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {};
