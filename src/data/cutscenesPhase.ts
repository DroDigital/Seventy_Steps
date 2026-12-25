/**
 * The scene of each change of phase (2026-12-25, asked: "Each boss phase transition should feature a dedicated cutscene, which should be
 * unskippable during the initial encounter"): every horror that fights from a script has one for each phase after its first, no two the
 * same (tests/cinemaPhase.test.ts). render/cinemaDirector.ts plays them, and marks the ones not yet seen as not to be skipped. Data only.
 */

import type { Scene } from './cutscenes';
import { DEEP_CHANGES } from './cutscenesPhaseDeep';
import { EARTH_CHANGES } from './cutscenesPhaseEarth';

/** The scene in which `id` enters `phase` (1: its second), if it has one. */
export const phaseScene = (id: string, phase: number): Scene | undefined => (EARTH_CHANGES[id] ?? DEEP_CHANGES[id])?.[phase - 1];
