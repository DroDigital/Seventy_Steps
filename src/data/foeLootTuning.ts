/**
 * How what a foe leaves flies, falls and lies (2026-12-28; docs/LOOT.md): each thing by what it is made of, the light it wears, and the times
 * of its picture. `flight` is the simulation's too (systems/foeLoot.ts: it can be taken only once it has landed); the rest is the picture's.
 */
import type { LootId } from './foeLoot';

type Rgb = readonly [number, number, number];

/** What a thing is, to the ear and in the air. */
export type LootMatter = 'glass' | 'brass' | 'crystals' | 'gold' | 'gem' | 'leaf' | 'stone' | 'shard';

export interface Toss {
  flight: number; // frames from the body to the first touch of the ground
  rise: number; // metres the arc stands over the straight line between them
  hops: readonly (readonly [seconds: number, metres: number])[]; // what it does after: each hop's time and height
  slide: number; // the share of the way still to go when it first lands
  turns: number; // whole turns about its length in the air
}

export const MATTER_OF: Readonly<Record<LootId, LootMatter>> = {
  reagent: 'glass', laudanum: 'glass', oil: 'glass', rounds: 'brass', copper: 'crystals', verdigris: 'crystals', potash: 'crystals',
  leech: 'glass', aconite: 'glass', phosphorus: 'glass', rime: 'glass', moontree: 'glass',
  gold: 'gold', ruby: 'gem', leaf: 'leaf', star_stone: 'stone', shard: 'shard',
};

export const TOSS: Readonly<Record<LootMatter, Toss>> = {
  glass: { flight: 32, rise: 0.62, hops: [[0.24, 0.1], [0.15, 0.035]], slide: 0.16, turns: 1 },
  brass: { flight: 30, rise: 0.7, hops: [[0.27, 0.15], [0.18, 0.06], [0.11, 0.02]], slide: 0.24, turns: 1.5 },
  crystals: { flight: 34, rise: 0.5, hops: [[0.13, 0.025]], slide: 0.05, turns: 0.5 }, // a folded paper of them: it drops flat, and hardly stirs
  gold: { flight: 31, rise: 0.72, hops: [[0.26, 0.14], [0.17, 0.055], [0.1, 0.018]], slide: 0.22, turns: 1.5 },
  gem: { flight: 33, rise: 0.75, hops: [[0.3, 0.18], [0.21, 0.08], [0.13, 0.025]], slide: 0.26, turns: 2 },
  leaf: { flight: 84, rise: 0.7, hops: [], slide: 0, turns: 0 }, // it comes down swaying, as a leaf does
  stone: { flight: 33, rise: 0.6, hops: [[0.14, 0.03]], slide: 0.06, turns: 1 },
  shard: { flight: 46, rise: 0.95, hops: [], slide: 0, turns: 1 }, // it does not fall as other things do: it is let down, and never lies
};

/** The frames from a thing's leaving the body to its first touch of the ground. */
export const flightOf = (id: LootId): number => TOSS[MATTER_OF[id]].flight;

/** The light a thing wears on the ground and gives as it is taken. The salts burn in their own crystals' colours (data/salts.ts). */
export const LOOT_HUES: Readonly<Record<LootId, Rgb>> = {
  reagent: [0.42, 1, 0.55],
  laudanum: [0.95, 0.42, 0.24],
  oil: [1, 0.68, 0.26],
  rounds: [1, 0.82, 0.46],
  copper: [0.2, 0.56, 1],
  verdigris: [0.34, 0.9, 0.62],
  potash: [0.76, 0.38, 1],
  leech: [0.92, 0.2, 0.17], // the weapon oils: each its affliction's colour (data/afflictions.ts)
  aconite: [0.66, 0.9, 0.2],
  phosphorus: [1, 0.56, 0.2],
  rime: [0.58, 0.86, 1],
  moontree: [0.7, 0.48, 0.96],
  gold: [1, 0.8, 0.34],
  ruby: [1, 0.2, 0.26],
  leaf: [0.9, 0.86, 0.7],
  star_stone: [0.5, 1, 0.86],
  shard: [1, 0.24, 0.5],
};

/** The HUD's list of what was picked up (ui/lootFeed.ts): how long a line stands and fades, milliseconds, how many lines there may be, and how far over the screen's foot the list stands: over the counts, and in local co-op over the companion's vitals (ui/coopHud.ts). */
export const LOOT_FEED = { hold: 3800, fade: 600, most: 5, bottom: { alone: 76, companion: 160 } } as const;

export const LOOT_GLINT = {
  reach: 40, // metres from the eye it is still lit at
  pool: { radius: 0.6, lift: 0.05, breath: [0.26, 0.16] as const }, // the light on the ground about a thing: how bright, and how much more as it breathes
  core: { radius: 0.19, lift: 0.1, breath: [0.26, 0.26] as const }, // the point of light on it, by which it is found
  twinkle: 1.1, // the brighter glint, now and then
  near: { from: 3, to: 9, share: 0.42 }, // metres from the eye between which its light eases to this share: from close by the thing itself is seen, not its glow
  motes: { every: 26, life: 1.5, reach: 26 }, // the sparks that climb out of it: frames between them, seconds each lives, metres from the eye
  column: { height: 3.6, each: 18, radius: 0.32, gain: 0.52, full: 12 }, // the tall light over a star-stone or a shard: so many soft discs up it (`full`: metres from the eye past which it grows, to be seen from afar)
};
