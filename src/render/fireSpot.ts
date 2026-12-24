/**
 * Where a built fire's light stands (round 87): a fire, torch or lamp is the pixel flame's picture alone (flames.ts, drawn at every light spot of
 * those kinds), with no cone of embers built beneath it, so a piece that holds one is a light and nothing else, set so that the flame's foot
 * rests where the piece says: the flame stands `LIGHTS.flames[kind].base` under its light, as tall as its kind and `size` times that.
 */

import { LIGHTS, type LightKind } from '../data/tuning';
import type { Burns } from './fireSeat';

type V3 = readonly [number, number, number];
/** Where a small flame stands, and (its fourth number) how tall it is beside its fellows: 1 where it does not say. */
export type Wick = readonly [number, number, number, number?];

/**
 * The light of a fire whose flame stands on `foot` (in the piece's frame), for a piece with no geometry of its own. The light stands its kind's
 * `base` over the foot unless a height of its own is given (`light`: where the cone's light stood, so what the eye can see of it, lightSight.ts,
 * is as it was); the flame's foot is then seated by `seat`, its distance under the light.
 */
export function fireSpot(kind: LightKind, foot: readonly [number, number, number], size = 1, light?: number): { light: LightKind; at: [number, number, number]; flame: number; seat?: number } {
  const base = LIGHTS.flames[kind]?.base ?? 0;
  if (light === undefined) return { light: kind, at: [foot[0], foot[1] - base * size, foot[2]], flame: size };
  return { light: kind, at: [foot[0], light, foot[2]], flame: size, seat: foot[1] - light };
}

/** What a fire that is more than its kind's own flame says of itself (fireSeat.ts). */
export interface Fire { light: LightKind; at: [number, number, number]; flame: number; seat?: number; burns: Burns; bed?: number; wicks?: Wick[]; halo?: number; haloGain?: number }

/**
 * A fire that fills its bowl (2026-12-22): coals `reach` metres about `foot`, level with the rim that holds them, and a hearth's flames as large as such a bed bears, whatever
 * kind of light it is lit as (a court's braziers are lit as torches where a fire would light too far). `size`: a fire lower than its bowl would bear, a pit's or a grate's.
 */
export function bowlFire(kind: LightKind, foot: V3, reach: number, size = reach / LIGHTS.flames.fire.bed, light = foot[1] + 0.3 * Math.max(1, size)): Fire {
  return { ...fireSpot(kind, foot, size, light), burns: 'hearth', bed: reach / (LIGHTS.flames.fire.bed * size) };
}

/** What such a fire says of itself where its light is placed by hand (a room's `light`). */
export const fireLight = ({ flame, seat, burns, bed }: Fire): Pick<Fire, 'flame' | 'seat' | 'burns' | 'bed'> => ({ flame, seat, burns, bed });

/** Candles alight (2026-12-22): a small flame on the top of each of `wicks`, `size` times a lamp's, and one light a hand over the middle of them, as `kind` (a dungeon's dressing is lit by fires and torches alone). */
export function candleFire(kind: LightKind, wicks: readonly V3[], size = 0.6, glow: { halo?: number; haloGain?: number } = { halo: 0.45 + 0.1 * Math.min(5, wicks.length), haloGain: 0.4 }): Fire {
  const mean = (k: 0 | 1 | 2): number => wicks.reduce((sum, w) => sum + w[k], 0) / wicks.length;
  return { light: kind, at: [mean(0), mean(1) + 0.1, mean(2)], flame: size, burns: 'wick', wicks: wicks.map((w) => [...w] as const), ...glow };
}

/** Flames licking out of a stack of timber or a rift (2026-12-22): a tongue of a torch's form from each of `feet`, `size` times a torch's, and one light among them. */
export function tongues(kind: LightKind, feet: readonly Wick[], size: number, light: V3): Fire {
  return { light: kind, at: [...light], flame: size, burns: 'torch', wicks: [...feet] };
}

/** A set's `flame` (the width of the cone this replaced, metres; 0.3 by default) as the pixel flame's size, as a multiple of its kind's: between half and twice. */
export const flameSize = (flame = 0.3): number => Math.min(2, Math.max(0.5, flame / 0.3));
