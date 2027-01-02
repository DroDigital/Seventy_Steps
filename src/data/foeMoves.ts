/**
 * The standard enemies' own blows (2026-12-02; docs/CREATURE_MODELS.md §10: "each fights as itself, near and far"). The rank and file drew
 * 110 attacks from 19 shared blows of the library, 104 of them struck identically by another creature. Each creature written here strikes
 * blows of its own instead, made with the horrors' kit (data/bossMoveKit.ts): a library blow it is built on, with this body's own timing,
 * reach and path, the part that performs it (`by`), where what it looses leaves the body (`from`), and a line on how it is met. A creature
 * here has a quick blow, a heavy one and a chain at close quarters, and two blows from afar that take their turn in a pack
 * (systems/foeChoice.ts), unless its tale forbids it (a swarm, and those that work on the mind alone: their reasons are in
 * tests/foeMovesets.test.ts); none winds up quicker than data/foePace.ts allows, and none weighs more than the blow it is built on, so the
 * set shares the budget the shared blows had. By roster id, kept tier by tier (2026-12-02, Phase 3: data/foeMovesLesser.ts, data/foeMovesGreater.ts), gathered here.
 * Pure data: no Three.js.
 */

import type { OwnTable } from './bossMoveKit';
import { GREATER_FOE_MOVES } from './foeMovesGreater.ts';
import { LESSER_FOE_MOVES } from './foeMovesLesser.ts';

export const FOE_MOVES = { ...LESSER_FOE_MOVES, ...GREATER_FOE_MOVES } as const satisfies OwnTable;
