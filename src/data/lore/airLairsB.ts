/**
 * What hangs in the air of the rooms of Red Hook's vaults, the old captain's house, the Whateley farmhouse, the Waite house, the sculptor's tower, the Rue d'Auseil (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 */

import type { RoomAir } from '../roomAir';

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = {};
