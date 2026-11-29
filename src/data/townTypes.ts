/**
 * How a town is written down (2026-11-28: "ensure that the villages and locations encountered throughout the game reflect the detailed
 * lore of H. P. Lovecraft's work as closely as possible, even if this necessitates a complete remodeling of specific world segments"):
 * its streets by name, as lines in metres from its centre (+x east, +z north), and its named buildings and places, each of a kind the
 * world knows how to build (world/civics.ts). A town with no plan keeps round 12's streets, radiating at random. Data only.
 */

import type { At } from './sites';

export type HouseStyle = 'clapboard' | 'brick' | 'hovel' | 'stone';

/** What a named place of a town is built as. */
export type CivicKind =
  | 'church' // a nave with a steeple at its gable and graves beside it
  | 'hall' // a great house fronted by a portico of columns
  | 'inn' // a tall house under a cupola
  | 'mill' // a long brick shed with its stack, and a yard
  | 'manse' // a great house in its fenced garden, a widow's walk on its ridge
  | 'green' // a railed common with a monument, lamps and trees
  | 'tower' // a tower alone: a broken steeple, a round tower of ivied stone
  | 'wharf' // the piles and planks of a landing
  | 'cots'; // a huddle of small houses about a yard

export interface CivicDef {
  id: string;
  name: string;
  kind: CivicKind;
  at: At; // metres from the town's centre
  face?: number; // degrees its front looks toward, 0 north, 90 east; else toward the nearest street
  style?: HouseStyle; // how it is built, where it is not the town's own
  steeple?: 'spire' | 'broken' | 'holed' | 'round'; // a church's or a tower's
  story: string; // the tale it is from
}

export interface Street {
  name: string;
  pts: readonly At[];
}

export interface TownPlan {
  name: string;
  streets: readonly Street[];
  civics: readonly CivicDef[];
  lamps?: readonly At[]; // street lamps that stand where the plan says, whatever the streets do (the Quad's two, which two of the college's people keep to: data/npcActs.ts)
  open?: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[]; // ground kept clear of houses and of the land's fill (the quadrangle's walk from the sign to the library)
  lot?: number; // metres between house lots along a street (11)
  yards?: number; // 0..1: the share of houses with a tree, a bush or a shed behind them (0.5)
}

export const street = (name: string, ...pts: At[]): Street => ({ name, pts });
export const civic = (id: string, name: string, kind: CivicKind, x: number, z: number, story: string, extra: Partial<CivicDef> = {}): CivicDef => ({ id, name, kind, at: [x, z], story, ...extra });
