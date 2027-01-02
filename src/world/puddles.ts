/**
 * Where water stands on the ground, as the picture draws it (2026-12-31; docs/RAIN.md): `puddleLevel` of render/shaders/puddle.ts, with the same noise and the
 * same numbers, for what is not drawn by a shader: a boot's splash and its sound, a drop's landing, the grass that goes under. Pure.
 */

import { PUDDLE } from '../data/rainTuning';
import { MATERIAL } from '../data/fxTuning';
import { SURFACE_RELIEF } from '../data/surfaceRelief';
import type { Game } from '../systems/components';
import { groundAt, type GroundKind } from './groundKind';
import { cellNoise } from './shaderNoise';
import { realmAt } from './worldMap';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The texture a ground is drawn with, where it is not its own name's. */
const DRAWN: Partial<Record<GroundKind, keyof typeof SURFACE_RELIEF.kinds>> = { road: 'cobble', boards: 'wood' };

/** How much standing water a ground holds, 0..1 (data/surfaceRelief.ts `pool`). */
export const holdOf = (kind: GroundKind): number => SURFACE_RELIEF.kinds[(DRAWN[kind] ?? kind) as keyof typeof SURFACE_RELIEF.kinds]?.pool ?? 0;

/** The height of the land's basins at (x, z): water stands where it is highest. */
export const basinAt = (x: number, z: number): number => PUDDLE.noise.reduce((sum, [w, scale, shift]) => sum + w * cellNoise(x * scale + shift, z * scale + shift), 0);

/**
 * The level of the rain's water at (x, z), a share of the ground's form: 0 or less, none; from about 0.5, one sheet. `wet` how soaked the land is, `hold` how
 * much the ground holds, `up` the upright share of its normal.
 */
export function puddleLevel(x: number, z: number, wet: number, hold: number, up = 1): number {
  if (hold < 0.01 || up < PUDDLE.steep[0] || wet <= 0.01) return -1;
  const steep = 1 - smooth(PUDDLE.steep[0], PUDDLE.steep[1], up);
  const from = PUDDLE.from - PUDDLE.wet * wet + PUDDLE.drinks * (1 - hold) + PUDDLE.tilt * steep;
  const level = ((basinAt(x, z) - from) * PUDDLE.full) / PUDDLE.rim - (1 - smooth(0, PUDDLE.dry, wet)) * PUDDLE.full;
  return Math.min(PUDDLE.full, Math.max(-1, level));
}

/** The upright share of the normal of a land of height `ground` at (x, z), by its rise over a pace each way. */
export function uprightAt(ground: (x: number, z: number) => number, x: number, z: number): number {
  const STEP = 0.5;
  const [a, b] = [ground(x + STEP, z) - ground(x - STEP, z), ground(x, z + STEP) - ground(x, z - STEP)];
  return 1 / Math.sqrt(1 + a * a + b * b); // (over two steps of half a metre: a rise per metre)
}

/** How deep a foot at (x, y, z) stands in a puddle: 0 beside one, 1 where it is one sheet. `wet` how soaked the ground is there. */
export function puddleUnder(g: Game, x: number, y: number, z: number, wet: number): number {
  const kind = groundAt(g, x, y, z);
  if (kind === 'water') return 0; // (the sea's shallows and a pool are waters of their own)
  const soaked = Math.max(wet, MATERIAL.soak[realmAt(x, z)?.id ?? ''] ?? 0);
  return smooth(PUDDLE.open[0], PUDDLE.open[1], puddleLevel(x, z, soaked, holdOf(kind), uprightAt((a, b) => g.world.ground(a, b), x, z)));
}
