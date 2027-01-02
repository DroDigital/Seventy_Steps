/**
 * What a man could break, and what it takes (docs/IMPACT.md §5; asked: "integrate destructible environmental props governed by a physical
 * realism simulation, with a 50% probability of containing loot"). FORM_OF says which of the world's pieces come apart and as what;
 * BREAK_FORMS what each form is made of, how many light blows it takes and what may be in it; the rest what a blow, a shot, a fire and a
 * great body do to it. Which stands where is world/breakables.ts's, the rules systems/breakables.ts's, how each comes apart in the picture
 * render/breaks/'s. Pure.
 */

import type { LootId } from './foeLoot';
import type { WeaponPush } from './impact';

/** What a thing that can be broken is made of (systems/gameEvents.ts `BreakMatter`). */
export type BreakStuff = 'wood' | 'pottery' | 'glass';

/** How a thing is put together, and so how it comes apart. */
export type BreakForm = 'cask' | 'crate' | 'trunk' | 'jar' | 'bottle' | 'table' | 'shelf' | 'bench' | 'washstand' | 'coffin' | 'lid' | 'cross' | 'fence';

/** The common things of the foes' purses (data/foeLoot.ts): a star-stone or a shard is never one of them. */
export type BreakLoot = Exclude<LootId, 'star_stone' | 'shard'>;

export interface BreakDef {
  stuff: BreakStuff;
  takes: number; // light blows of a cane until it is in pieces
  kg: number; // what the largest of its kind weighs: the models are thicker in the wood than any carpenter's
  light?: boolean; // a rolling man goes through it
  leaves?: number; // the share of its height that is not of it and stays, as solid as it was: a cross's mound of stones
  purse: Readonly<Partial<Record<BreakLoot, number>>>; // the weights of what is in it, when there is anything
  gold: readonly [least: number, most: number]; // the Echoes of what gold or ruby lay in it
}

/** A packing-case's, a cellar's: what is sent by carrier and laid down in 1928. */
const STORES = { rounds: 28, oil: 24, laudanum: 14, reagent: 10, gold: 10, potash: 6, copper: 4, verdigris: 4 } as const;
/** What is put away in a jar. */
const HOARD = { gold: 40, laudanum: 12, reagent: 10, potash: 10, copper: 10, verdigris: 10, leaf: 5, oil: 3 } as const;
/** A chemist's glass. */
const GLASS = { reagent: 28, laudanum: 24, copper: 16, verdigris: 16, potash: 16 } as const;
/** What is left in a drawer, on a shelf, under a seat. */
const DRAWER = { rounds: 24, laudanum: 20, oil: 18, gold: 18, reagent: 9, leaf: 5, potash: 2, copper: 2, verdigris: 2 } as const;
/** What was buried with them. */
const GRAVE = { gold: 46, laudanum: 14, reagent: 16, rounds: 8, leaf: 4, potash: 4, copper: 4, verdigris: 4 } as const;
/** What somebody dropped in the grass at the foot of a fence, or hung on a cross: little. */
const DROPPED = { gold: 52, rounds: 30, oil: 6, copper: 4, verdigris: 4, potash: 4 } as const;

export const BREAK_FORMS: Readonly<Record<BreakForm, BreakDef>> = {
  cask: { stuff: 'wood', takes: 3, kg: 48, purse: STORES, gold: [30, 80] },
  crate: { stuff: 'wood', takes: 3, kg: 46, purse: STORES, gold: [30, 80] },
  trunk: { stuff: 'wood', takes: 3, kg: 28, purse: DRAWER, gold: [40, 110] },
  jar: { stuff: 'pottery', takes: 1, kg: 30, light: true, purse: HOARD, gold: [30, 90] },
  bottle: { stuff: 'glass', takes: 1, kg: 1.5, light: true, purse: GLASS, gold: [20, 40] },
  table: { stuff: 'wood', takes: 2, kg: 34, purse: DRAWER, gold: [30, 80] },
  shelf: { stuff: 'wood', takes: 3, kg: 52, purse: DRAWER, gold: [30, 80] },
  bench: { stuff: 'wood', takes: 3, kg: 38, purse: DROPPED, gold: [20, 50] },
  washstand: { stuff: 'wood', takes: 2, kg: 26, purse: DRAWER, gold: [30, 80] },
  coffin: { stuff: 'wood', takes: 3, kg: 72, purse: GRAVE, gold: [60, 160] },
  lid: { stuff: 'wood', takes: 2, kg: 18, purse: GRAVE, gold: [30, 80] },
  cross: { stuff: 'wood', takes: 2, kg: 32, leaves: 0.4, purse: DROPPED, gold: [10, 40] },
  fence: { stuff: 'wood', takes: 2, kg: 44, purse: DROPPED, gold: [10, 40] },
};

/** The baked models (data/models) that come apart, and as what. What is not here stays whole: stone, iron, what a tale is about. */
export const FORM_OF: Readonly<Record<string, BreakForm>> = {
  barrel: 'cask', rn_barrel: 'cask', kf_barrels: 'cask',
  crate: 'crate', fh_crate: 'crate', fh_trunk: 'trunk',
  urn: 'jar', tp_vase_1: 'jar', tp_vase_2: 'jar', tp_vase_3: 'jar',
  ph_bottle: 'bottle', lb_retort: 'bottle', lb_reagent: 'bottle', lb_round: 'bottle', lb_florence: 'bottle',
  fh_table: 'table', fh_shelf: 'shelf', bench: 'bench', lb_washstand: 'washstand',
  coffin: 'coffin', wk_coffin: 'coffin', gy_coffin: 'coffin', gy_coffin_lid: 'lid', cross_wood: 'cross',
};

/** What is stored in a cask, by the dice of where it stands: wine in some of a cellar's. */
export const CASK_WINE = 0.45;

export const BREAKS = {
  /** The share of all that breaks that holds something. */
  loot: 0.5,
  /** Light blows' worth of harm from a blow of his: a light one, a heavy one. */
  hurt: { cane: [1, 3], axe: [1.5, 4], razor: [1, 3], cutlass: [1.2, 3], rapier: [1, 3], revolver: [1, 1] } satisfies Record<WeaponPush, readonly [number, number]>,
  foe: 3, // ...from a foe's heavy blow: its light ones pass it by
  heavy: { poise: 30, lesser: 42, hitstop: 4 }, // (`lesser`: of the rank and file, whose every blow weighs more since their harm went up, 2026-12-29): a foe's blow is a heavy one from either: the weight from which the picture and the ear take it for one, or its own set's heaviest, however weak its owner (data/attacks.ts: a power of 1.4 and more)
  tall: 0.9, // metres a foe stands at the least to have the weight for it: Brown Jenkin and the cats of Ulthar strike hard and break nothing
  bolt: 1, // ...from a bolt that strikes it (a dart, a thrown stone)
  blast: 3, // ...from what falls from the sky or bursts out of the ground at its foot
  fire: 0.25, // ...from each tick of burning oil it stands in: it is through in some four seconds
  charge: 5, // m/s from which a body in a blow of its own goes through what stands in its way...
  broad: 0.55, // ...and the metres of its radius from which it does so: a man's charge ends at a crate
  roll: 0.12, // metres about a rolling man in which light things go over
  rounds: [1, 2] as const, // cartridges found loose
  spare: 0.5, // of its worth is the gold that comes because the pockets were full
  most: 60, // newton-seconds of the hardest push the picture and the sound are told of (`force` 1): an axe's heavy blow and a little over
  toss: 10, // frames from the break until what was in it is thrown clear
} as const;

/** The realms whose hoards are rubies: the black galleys pay in them, and gold is of the waking world (data/foeLoot.ts TRINKET). */
export const RUBY_REALMS: ReadonlySet<string> = new Set(__DEMO__ ? [] : ['dreamlands', 'slumber_stairs']);
