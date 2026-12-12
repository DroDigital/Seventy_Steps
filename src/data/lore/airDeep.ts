/**
 * What hangs in the air of the rooms of Tsath, the Stairs of Slumber, Ulthar to Kadath, risen R'lyeh, the Mi-Go cities, the Ultimate Void (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = {};
