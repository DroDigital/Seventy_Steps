/**
 * The dungeons drawn as chambers (2026-12-31, docs/CHAMBERS.md), one file each by the dungeon's id. A plan named here takes the place of the dungeon of rooms with its id
 * (data/dungeons.ts). The proving ground (proving.ts) is not among them: it stands nowhere in the world, and tests and tools ask for it by name.
 */

import type { DungeonPlan } from '../chamberRooms';

export const PLANS: readonly DungeonPlan[] = [];
