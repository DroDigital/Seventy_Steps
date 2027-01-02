/**
 * What each realm's ground is to a foot where the photographed grounds lie (2027-01-02; docs/GROUNDS.md): the land's own, and the two that lie over it in patches, the second on its slopes too. It is named as
 * the steps and the prints know it (world/groundKind.ts). What a realm wears is render/groundFaces.ts's to say, and tests/groundKind.test.ts holds the two together: until now ash was heard as rot, and the
 * bare rock of a slope as turf. Also where the patches lie, for the shader that draws them (render/shaders/patches.ts) and for the foot, and how much of the rain stands on each. Data only.
 */

import type { GroundTexture } from './regions';

/** A realm whose ground is no more than its biome says (data/regions.ts) is not here. */
export const UNDERFOOT: Readonly<Record<string, readonly [land: GroundTexture, first: GroundTexture, second: GroundTexture]>> = {
  hub: ['grass', 'leaves', 'dirt'],
  arkham: ['grass', 'dirt', 'dirt'], // ash, and what was burnt
  dunwich: ['grass', 'gravel', 'stone'],
  innsmouth: ['mud', 'gravel', 'sand'],
  providence: ['grass', 'leaves', 'grass'],
  vermont: ['leaves', 'grass', 'stone'], // the mould of the woods, moss, and the tors
  pnakotus: ['sand', 'sand', 'gravel'],
  kn_yan: ['slab', 'grass', 'gravel'],
  dreamlands: ['grass', 'leaves', 'dirt'], // (petals)
  rlyeh: ['stone', 'rot', 'stone'],
  yuggoth: ['flesh', 'rot', 'stone'],
  d_edge: ['grass', 'leaves', 'dirt'],
  p_edge: ['grass', 'leaves', 'dirt'],
  v_edge: ['grass', 'leaves', 'dirt'],
};

/** The grounds a realm's land is drawn with: its own, those that lie over it in patches, its roads', its beach's. */
export interface Holds { readonly land: number; readonly first?: number; readonly second?: number; readonly road?: number; readonly strand: number }

/**
 * How much standing water each of them holds, 0..1, as the shader that draws the puddles reads it of the ground that lies there (data/groundScans.ts, the last of its `relief`; data/surfaceRelief.ts `pool`):
 * by this a puddle is splashed in, heard and rained on where it is seen (2027-01-02; world/puddles.ts `holdAt`). It was asked of the name a foot has for the ground, and that is not what is drawn: cobbles
 * held as much as the old paving, so a boot splashed on dry setts, and Innsmouth's ridges of shell as little as sand, so that none was heard in the pools between them. What is not here (a road laid as all are)
 * goes by its name. tests/puddles.test.ts holds it to the grounds' own numbers.
 */
export const HOLDS: Readonly<Record<string, Holds>> = {
  hub: { land: 0.35, first: 0.3, second: 0.6, road: 0.7, strand: 0.5 },
  arkham: { land: 0.2, first: 0.15, second: 0.4, road: 0.7, strand: 1 },
  dunwich: { land: 0.35, first: 0.4, second: 0.5, road: 1, strand: 0.5 },
  innsmouth: { land: 1, first: 0.8, second: 0.8, road: 0.7, strand: 0.8 },
  providence: { land: 0.3, first: 0.35, second: 0.25, road: 0.7, strand: 0.5 },
  vermont: { land: 0.35, first: 0.25, second: 0.4, road: 1, strand: 0.5 },
  mountains: { land: 0, strand: 0.5 },
  pnakotus: { land: 0.1, first: 0.4, second: 0.1, road: 0.6, strand: 0.5 },
  kn_yan: { land: 0.5, first: 0.3, second: 0.3, road: 0.6, strand: 0.5 },
  dreamlands: { land: 0.3, first: 0.3, second: 0.4, road: 0.7, strand: 0.5 },
  rlyeh: { land: 0.9, first: 1, second: 0.7, road: 0.6, strand: 1 },
  yuggoth: { land: 0.3, first: 0.2, second: 0.5, road: 0.6, strand: 0.5 },
  beyond: { land: 0.8, first: 0.7, strand: 0.8 },
  cloud_summit: { land: 0, strand: 0 },
  black_wood: { land: 0.3, first: 1, road: 1, strand: 1 },
  pale_lattice: { land: 0.3, road: 0.3, strand: 0.3 },
  piping_dark: { land: 0.2, first: 0.6, strand: 0.2 },
  spheres: { land: 0.7, first: 0.8, strand: 0.7 },
  court_centre: { land: 0.2, strand: 0.2 },
  slumber_stairs: { land: 1, strand: 1 },
  d_edge: { land: 0.35, first: 0.3, second: 0.6, road: 0.7, strand: 0.5 },
  i_edge: { land: 1, first: 0.5, road: 0.7, strand: 1 },
  p_edge: { land: 0.35, first: 0.3, second: 0.6, road: 0.7, strand: 0.5 },
  v_edge: { land: 0.35, first: 0.3, second: 0.6, road: 0.7, strand: 0.5 },
  full_game: { land: 0.15, strand: 1 },
};
/** And what every realm's cliffs hold, where a ledge of one is level. */
export const CLIFF_HOLDS = 0.2;

/** Of the land's slow noise (shaders/patches.ts `patchShare`): from where the one patch lies and how soft its edge is; and with two, the first's the same, below what the second lies, and how much of that a slope adds. */
export const PATCHES = { one: [0.54, 0.08], two: [0.54, 0.1, 0.42, 0.7] } as const;
