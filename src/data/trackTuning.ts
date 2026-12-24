/** What a mount's wheels and hooves leave on the ground and throw up from it (render/wheelTracks.ts, render/wheelDust.ts), by the ground they roll over. */
import type { GroundKind } from '../world/groundKind';

/** How a track is drawn (the shader's `look`, in this order). */
export const TRACK_LOOKS = ['snow', 'mud', 'sand', 'grass', 'earth', 'ooze', 'wet'] as const;
export type TrackLook = (typeof TRACK_LOOKS)[number];
export interface TrackGround { look: TrackLook; life: number; alpha: number }

export const TRACKS = {
  lengths: 1600, // pieces of track held, all wheels together, the oldest giving way
  piece: 0.55, // metres a piece is long, straight ahead...
  least: 0.16, // ...and at least, coming round
  bend: 0.05, // radians it may turn before the next is begun
  reach: 130, // metres of road behind a wheel its track is seen for at most...
  fadeOver: 45, // ...going over the last of them
  fadeOut: 0.4, // the share of its life it goes over
  lift: 0.045, // metres over the ground
  /** The grounds that keep a track: how long (seconds), and how plainly. Bare stone, boards and cobbles keep none. */
  on: {
    snow: { look: 'snow', life: 110, alpha: 0.95 }, mud: { look: 'mud', life: 80, alpha: 1 }, sand: { look: 'sand', life: 60, alpha: 0.85 },
    grass: { look: 'grass', life: 40, alpha: 0.72 }, leaves: { look: 'earth', life: 45, alpha: 0.72 }, dirt: { look: 'earth', life: 50, alpha: 0.68 },
    gravel: { look: 'earth', life: 30, alpha: 0.5 }, road: { look: 'earth', life: 32, alpha: 0.42 },
    flesh: { look: 'ooze', life: 34, alpha: 0.85 }, rot: { look: 'ooze', life: 30, alpha: 0.75 },
  } as Partial<Record<GroundKind, TrackGround>>,
  /** Rain makes earth into mud (from this wetness on), and lays a wet line over ground that keeps no track. */
  soaked: 0.45,
  /** Out of the shallows the wheels run wet, on any ground, for so long. */
  dripping: { seconds: 6, alpha: 0.8 },
} as const;

/** What the wheels raise: `cloud`, what hangs behind them; `bits`, what is flung; each by the metre rolled at a full pace. */
export interface Raised { cloud: number; bits: number; color: readonly [number, number, number]; bit: readonly [number, number, number]; shape: 'disc' | 'shard' }
export const DUST = { cloud: 2.1, bits: 1.8, alpha: 0.46, life: [1.1, 2.3] as [number, number], size: [0.28, 0.5] as [number, number] };
export const RAISED: Partial<Record<GroundKind, Raised>> = {
  snow: { cloud: 0.75, bits: 0.5, color: [0.88, 0.91, 0.96], bit: [0.95, 0.96, 1], shape: 'disc' },
  sand: { cloud: 0.8, bits: 0.35, color: [0.7, 0.63, 0.5], bit: [0.62, 0.55, 0.42], shape: 'disc' },
  dirt: { cloud: 0.7, bits: 0.3, color: [0.48, 0.42, 0.36], bit: [0.27, 0.21, 0.16], shape: 'disc' },
  road: { cloud: 0.55, bits: 0.12, color: [0.52, 0.47, 0.42], bit: [0.3, 0.26, 0.22], shape: 'disc' },
  gravel: { cloud: 0.35, bits: 0.45, color: [0.5, 0.48, 0.46], bit: [0.4, 0.38, 0.37], shape: 'shard' },
  leaves: { cloud: 0.12, bits: 0.9, color: [0.42, 0.35, 0.28], bit: [0.46, 0.33, 0.22], shape: 'shard' },
  grass: { cloud: 0.1, bits: 0.4, color: [0.4, 0.4, 0.34], bit: [0.31, 0.36, 0.23], shape: 'shard' },
  mud: { cloud: 0, bits: 1.0, color: [0.2, 0.16, 0.13], bit: [0.2, 0.16, 0.13], shape: 'disc' },
  flesh: { cloud: 0, bits: 0.6, color: [0.26, 0.15, 0.15], bit: [0.26, 0.15, 0.15], shape: 'disc' },
  rot: { cloud: 0, bits: 0.6, color: [0.24, 0.17, 0.16], bit: [0.24, 0.17, 0.16], shape: 'disc' },
  water: { cloud: 0.7, bits: 1.6, color: [0.72, 0.75, 0.77], bit: [0.8, 0.82, 0.83], shape: 'disc' },
};
/** What a soaked ground raises in place of dust: earth is mud, and a road, stone or cobbles throw a fine spray. */
export const RAISED_WET: Partial<Record<GroundKind, Raised>> = {
  dirt: RAISED.mud!, leaves: RAISED.leaves!, grass: RAISED.grass!,
  road: { cloud: 0.4, bits: 0.8, color: [0.5, 0.52, 0.55], bit: [0.5, 0.5, 0.52], shape: 'disc' },
  gravel: { cloud: 0.4, bits: 0.6, color: [0.5, 0.52, 0.55], bit: [0.5, 0.5, 0.52], shape: 'disc' },
  slab: { cloud: 0.5, bits: 0.7, color: [0.55, 0.58, 0.62], bit: [0.6, 0.62, 0.65], shape: 'disc' },
  stone: { cloud: 0.5, bits: 0.7, color: [0.55, 0.58, 0.62], bit: [0.6, 0.62, 0.65], shape: 'disc' },
  cobble: { cloud: 0.5, bits: 0.7, color: [0.55, 0.58, 0.62], bit: [0.6, 0.62, 0.65], shape: 'disc' },
};
