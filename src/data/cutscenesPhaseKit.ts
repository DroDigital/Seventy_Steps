/**
 * What the scenes of a change of phase are made with (2026-12-25; data/cutscenesPhaseEarth.ts, data/cutscenesPhaseDeep.ts). The world
 * runs at its own pace under them (`slow: 1`), unlike an arrival (held still) or a fall (slowed): what is seen is the fight's own change, its
 * model's `phase` clip or the opening move of its new body, its summons and what becomes of its arena, so a scene is cut to that clip's
 * frames (`at`, 60 a second) and lasts at least as long. It cuts in and out of the fight quickly. The change comes in the middle of a melee,
 * so a lens before the horror stands well off the line between the two, where the investigator would hide it (tests/cinemaPhase.test.ts).
 */

import { shot, type Beat, type Scene, type Shot } from './cutscenes';

type Pair = readonly [number, number];

/** Seconds into the scene that frame `f` of the horror's change is drawn. */
export const at = (f: number): number => Math.round((f / 60) * 100) / 100;

/** The scene of the `k`th change of phase of `id` (1: into its second phase). */
export const change = (id: string, k: number, shots: readonly Shot[], beats: readonly Beat[]): Scene => ({ id: `phase:${id}:${k}`, sim: 'slow', slow: 1, blend: [0.3, 0.5], shots, beats });

/** About the horror, in multiples of its height. */
export const about = (dur: number, yaw: Pair, dist: Pair, up: Pair, look: Pair, fov: Pair, extra: Partial<Shot> = {}): Shot =>
  shot({ dur, yaw, dist, up, look, fov, body: true, sway: 0.25, ...extra });

/** From beyond the horror at the investigator before it: how it sees them. */
export const beyond = (dur: number, yaw: Pair, dist: Pair, up: Pair, look: Pair, fov: Pair, extra: Partial<Shot> = {}): Shot =>
  about(dur, yaw, dist, up, look, fov, { aim: 'other', ...extra });
