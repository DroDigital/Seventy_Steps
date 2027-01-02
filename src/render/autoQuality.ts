/**
 * The picture's quality set for the computer it runs on (round 46). The first time the game is played, with no settings kept
 * yet, the frames of its first seconds are measured; if they are slow, the picture steps down a rung of this ladder (its size, and
 * with it the creatures' models and the lamps' shadows) and is measured again, until it holds a smooth rate or the
 * ladder is spent. What was chosen is in Settings › Display, to change; a player who has settings is never touched. Pure.
 */

import type { FrameSummary } from '../core/frameStats';
import { LAMP_SHADOWS } from '../data/fxTuning';

export interface Rung {
  resolution: number;
}

/** From the default picture to the lowest resolution; fog and shadows stay enabled, and sharper resolutions remain a player's choice. */
export const LADDER: readonly Rung[] = [
  { resolution: 1.6 },
  { resolution: 1.2 },
  { resolution: 0.8 },
];

/**
 * What each rung asks of the creatures' models (docs/CREATURE_MODELS.md §7, "Load"): how far each level of detail reaches (x the
 * distances of render/models/modelViews.ts MODEL_LOD: lower, and the lighter meshes take over nearer), and whether a model is drawn
 * again into the moon's, the lantern's and the lamps' shadow maps.
 */
export const MODEL_RUNGS: readonly { detail: number; shadows: boolean }[] = [
  { detail: 1, shadows: true },
  { detail: 0.7, shadows: true },
  { detail: 0.45, shadows: false },
];

/** How the creatures' models are drawn at a picture of this resolution. */
export const modelQuality = (resolution: number): { detail: number; shadows: boolean } => MODEL_RUNGS[rungOf({ resolution })];

/**
 * What each rung asks of the lamps' shadows (render/lampShadows.ts): how many lamps throw any, and how many faces of their maps are drawn
 * afresh in a frame. A face is all that stands on that side of a lamp drawn once more, whatever the picture's size (2026-12-28).
 */
export const LAMP_RUNGS: readonly { most: number; budget: number }[] = [
  { most: LAMP_SHADOWS.count, budget: LAMP_SHADOWS.budget },
  { most: 6, budget: 6 },
  { most: 4, budget: 4 },
];

/**
 * What each rung asks of the growth of the planted realms (render/planting/field.ts; 2027-01-02): how far its two nearer drawings reach (x PLANTED.near and mid, where most of its points are: the
 * farthest gives up half as much), and whether the moon throws its shadow. It stands as thick at every rung; what is farther off is drawn in fewer faces sooner.
 */
export const PLANT_RUNGS: readonly { reach: number; shadows: boolean }[] = [
  { reach: 1, shadows: true },
  { reach: 0.75, shadows: true },
  { reach: 0.55, shadows: false },
];

/** How the growth is drawn at a picture of this resolution. */
export const plantQuality = (resolution: number): { reach: number; shadows: boolean } => PLANT_RUNGS[rungOf({ resolution })];

/** How many lamps throw shadows at a picture of this resolution. */
export const lampQuality = (resolution: number): { most: number; budget: number } => LAMP_RUNGS[rungOf({ resolution })];

export const QUALITY = {
  warm: 4, // seconds after the first frame before measuring (the world is still being made, shaders compiled)
  measure: 5, // seconds measured at each rung
  smooth: 55, // frames a second below which a rung is too much (docs/PERFORMANCE.md: smooth at 55)
  low: 40, // and the slowest hundredth of the frames below which it stutters too much to call smooth (2026-12-08: the average alone hid it)
  poor: 28, // and below which two rungs are taken at once
};

/** The rung the settings stand on now: the highest whose numbers the settings do not exceed. */
export function rungOf(s: Rung): number {
  const i = LADDER.findIndex((r) => r.resolution <= s.resolution);
  return i < 0 ? LADDER.length - 1 : i;
}

/** The rung to try next after measuring `at`: the same when it was smooth, or the last when there is no lower. */
export function nextRung(at: number, got: FrameSummary): number {
  // too few frames to judge (a machine under about half a frame a second has every frame left out as a pause): not smooth, so it steps down
  if (got.frames >= 3 && got.fps >= QUALITY.smooth && got.low >= QUALITY.low) return at;
  return Math.min(LADDER.length - 1, at + (got.frames < 3 || got.fps < QUALITY.poor ? 2 : 1));
}
