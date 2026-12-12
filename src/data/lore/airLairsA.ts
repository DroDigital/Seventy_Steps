/**
 * What hangs in the air of the rooms of Munoz's rooms, the castle's cellars, the Outsider's crypt, the old churchyard, the deserted house, the tomb in the swamp, the Shunned House (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = {};
