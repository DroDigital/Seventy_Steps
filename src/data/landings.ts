/**
 * What a great body's weight does as it comes down (2026-12-24, the weight pass; docs/BOSS_WEIGHT.md "a landing"). A model's clips mark each
 * place their mass is stopped at the ground, and how hard, in tenths of the speed a body of that size falls at (`land<k>_<bone>`:
 * tools/creatures/foley.py finds them, render/models/modelMarks.ts hands them on). From that and the body's height: how the ground shakes and
 * how far that is felt, what is thrown up of the ground it is (`THROWN`), and the thump, a few deep notes below hearing's floor, deeper the
 * heavier (render/landings.ts, render/audio/creatureFoley.ts). What the body itself sounds like as it comes down is its own (`LAND_VOICE`).
 * Data and small maths only.
 */

import type { GroundKind } from '../world/groundKind';
import type { SampleSetId } from './samples';

type Rgb = readonly [number, number, number];

export const LANDING = {
  man: 1.8, // metres: a body no greater than this has no landing to speak of
  shake: 0.2, // metres of jolt in the camera, for a body of `size` metres coming down as fast as it can fall, at its foot...
  size: 6,
  grows: 0.6, // ...as this power of its height over that
  most: 1.7, // ...and no more than so many times it
  reach: [12, 2.4] as readonly [number, number], // metres it is felt within, and how many more for each of the body's own
  ring: [12, 28] as readonly [number, number], // puffs in the ring it throws up, softest and hardest (for a body of `size`)
  clods: [6, 20] as readonly [number, number], // and what flies out of it
  wave: 0.09, // the front it sends over the grass and the mist (render/blastWaves.ts), for each of its metres' worth of strength
  thump: { gain: [0.3, 1.15] as readonly [number, number], pitch: [0.62, 1.12] as readonly [number, number], at: 5, by: 0.28, reach: [26, 3] as readonly [number, number] }, // the sub-bass under it: how loud, softest and hardest; its rate for a body of `at` metres, 1, and lower by this power of the size over that; metres it carries, and more by the body's
  voice: { least: 0.2, gain: [0.35, 0.95] as readonly [number, number] }, // the body's own sound over the thump, from this hard on
} as const;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const mix = (r: readonly [number, number], k: number): number => r[0] + (r[1] - r[0]) * clamp(k, 0, 1);

/** How much a body of `height` metres counts for against one of `LANDING.size`. */
export const bulkOf = (height: number): number => (height <= LANDING.man ? 0 : Math.min(LANDING.most, (height / LANDING.size) ** LANDING.grows));

/** The camera's jolt (metres, at its foot) from a body of `height` metres that comes down at `hard` (0..1) of its fall's speed, and how far it is felt. */
export const shakeOf = (height: number, hard: number): { strength: number; reach: number } => ({ strength: LANDING.shake * bulkOf(height) * hard, reach: LANDING.reach[0] + LANDING.reach[1] * height });

/** The thump under it: how loud, at what rate, how far it carries. */
export function thumpOf(height: number, hard: number): { gain: number; pitch: number; range: number } {
  const t = LANDING.thump;
  return { gain: mix(t.gain, hard) * Math.min(1.1, 0.55 + 0.45 * bulkOf(height)), pitch: clamp((t.at / Math.max(height, 0.5)) ** t.by, t.pitch[0], t.pitch[1]), range: t.reach[0] + t.reach[1] * height };
}

/** The body's own sound as it comes down (0: too soft to tell from its step). */
export const voiceGain = (hard: number): number => (hard < LANDING.voice.least ? 0 : mix(LANDING.voice.gain, hard));

/** How many puffs and clods it throws up, for someone `near` (0..1) it. */
export const thrownBy = (height: number, hard: number, near: number): { ring: number; clods: number } => {
  const k = bulkOf(height) * clamp(near, 0, 1);
  return { ring: Math.round(mix(LANDING.ring, hard) * k), clods: Math.round(mix(LANDING.clods, hard) * k) };
};

/** What the ground gives where a mass comes down on it: the cloud's colour and thickness, the colour of what flies, and whether it is water. */
export interface Thrown { dust: Rgb; alpha: number; clod: Rgb; share: number } // (`share`: of the clods, against loose earth's)

const EARTH: Thrown = { dust: [0.44, 0.4, 0.34], alpha: 0.55, clod: [0.2, 0.17, 0.13], share: 1 };
const ROCK: Thrown = { dust: [0.48, 0.47, 0.44], alpha: 0.5, clod: [0.34, 0.33, 0.31], share: 0.6 };
export const THROWN: Readonly<Record<Exclude<GroundKind, 'water'>, Thrown>> = {
  grass: { ...EARTH, alpha: 0.42, share: 1.2 },
  leaves: { dust: [0.4, 0.36, 0.29], alpha: 0.4, clod: [0.27, 0.19, 0.11], share: 1.4 },
  dirt: EARTH,
  road: { ...EARTH, alpha: 0.58, share: 0.7 },
  gravel: { ...ROCK, share: 1.2 },
  sand: { dust: [0.52, 0.46, 0.35], alpha: 0.65, clod: [0.46, 0.4, 0.3], share: 0.8 },
  snow: { dust: [0.74, 0.77, 0.8], alpha: 0.65, clod: [0.72, 0.75, 0.79], share: 1 },
  mud: { dust: [0.26, 0.23, 0.18], alpha: 0.24, clod: [0.15, 0.12, 0.09], share: 1.7 },
  rot: { dust: [0.25, 0.23, 0.18], alpha: 0.24, clod: [0.14, 0.12, 0.09], share: 1.6 },
  flesh: { dust: [0.3, 0.2, 0.19], alpha: 0.18, clod: [0.26, 0.11, 0.1], share: 1.2 },
  stone: ROCK,
  slab: ROCK,
  cobble: ROCK,
  boards: { dust: [0.4, 0.36, 0.31], alpha: 0.5, clod: [0.27, 0.21, 0.15], share: 0.5 },
};
export const SPRAY = { drop: [0.78, 0.87, 0.9] as Rgb, foam: [0.84, 0.9, 0.9] as Rgb } as const; // (the splash's: render/splashFx.ts)
export const WET = 0.35; // how soaked the ground is when it gives no dust, and more clods

/** What a body is heard as when it comes down, over the thump: flesh on the ground, but for those whose tale says otherwise; none for those whose clips mark their own (data/creatureFoley.ts). */
export const LAND_VOICE: Readonly<Record<string, { set: SampleSetId; gain: number } | null>> = {
  father_dagon: { set: 'seaHands', gain: 1 },
  mother_hydra: { set: 'seaHands', gain: 1 },
  star_spawn: { set: 'seaHands', gain: 0.8 },
  martins_beach_horror: { set: 'seaHands', gain: 0.9 },
  colossus_pyramids: { set: 'sandPaw', gain: 1 },
  tsathoggua: { set: 'toadPaw', gain: 1 },
  shoggoth: { set: 'slime', gain: 0.9 },
  rhan_tegoth: null,
  cthulhu: null,
  ghatanothoa: null,
  other_gods: null,
  shub_niggurath: null,
};
export const LAND_FLESH = { set: 'bodyfall' as SampleSetId, gain: 0.8 };
