/**
 * The sculpted things that stand among a land's plants (2027-01-01; docs/FLORA.md, "What was sculpted"; tools/wonders/bake.py STANDS): which there are, how high each is as it was sculpted, what of it is
 * solid, and how it takes the wind and the weather. A planting names one as it names any form of its own (data/plantings.ts): what yields stands by threes and fives among the drifts; what is solid is laid
 * by the land's plan, among its trees and stones, as a prop with that form. Render/planting/stands.ts draws them. Data only.
 */

import type { PropKind } from './regions';

export interface StandDef {
  /** The realm it was made for (and so what of them the demo knows: tools/demo/rules). */
  readonly realm: string;
  /** Metres from its foot to its top, as it lies in its file. */
  readonly high: number;
  /** As what the world holds it (its tread, its sound, what a blow strikes) and how much room it fills, in shares of its height: half its breadth, half its depth (none: it is round), how high. None: it yields. */
  readonly solid?: { readonly kind: PropKind; readonly w: number; readonly d?: number; readonly h: number };
  /** Metres of it that are under the ground, as it lies in its file. */
  readonly sunk?: number;
  /** And how many more it is set down: what the Studio put under it to stand on is no part of it, and is not to be seen. */
  readonly deep?: number;
  /** Metres its top leans in a gust, for each metre it stands. */
  readonly sway?: number;
  /** How much of the realm's coat lies on it (data/coats.ts): what was sculpted with its own snow, weed or barnacles on it takes none (Innsmouth's and R'lyeh's coat has the salt of a tide line in it, nearly white). */
  readonly coat?: number;
  /**
   * Its picture's red, green and blue, each so many times: the parts of one land matched in colour (2027-01-02, asked: "make sure all new generated assets integrate very well and never look out of place").
   * The Studio paints whatever it is asked for in the same warm brown, and beside R'lyeh's black-green weed that was gold. Its own lights, darks and highlights stay as they are.
   */
  readonly tone?: readonly [number, number, number];
  /**
   * What the light makes of its face, by what in the world is like it (data/fxTuning.ts `MATERIAL.gloss`); unsaid: bark. (2027-01-02: all of them had the glint of iron, for a picture of its own goes by way of the
   * plain cloth, and the engine takes plain cloth for metal: a cedar hung with black weed stood white in the lantern.)
   */
  readonly sheen?: 'bark' | 'hide' | 'fungus' | 'bone' | 'rock' | 'onyx';
  /** Metres a metre of it is drawn from: a grove as high as a house is seen from far. */
  readonly reach?: number;
}

export const STANDS = {
  /** Arkham: the skunk-cabbages by the Gardner place, of a size and a colour that had no right to be. */
  skunk_cabbage: { realm: 'arkham', high: 1.1, sway: 0.02, tone: [0.62, 0.66, 0.8] },
  /** Vermont: a great trunk long down, its heart red rot, its back a garden. */
  nurse_log: { realm: 'vermont', high: 1.25, tone: [0.62, 0.68, 0.72], solid: { kind: 'log', w: 0.95, d: 0.3, h: 0.8 }, coat: 0.5 },
  /** R'lyeh: what grew on its stones in the deep, and dries on them now. */
  abyss_garden: { realm: 'rlyeh', high: 1.5, coat: 0, sheen: 'fungus', deep: 0.1, tone: [0.3, 0.42, 0.44], solid: { kind: 'rock', w: 0.4, h: 0.42 } },
  /** Pnakotus: the stumps of its cycads, turned to stone. */
  cycad_stump: { realm: 'pnakotus', high: 1.5, coat: 0.15, tone: [0.82, 0.86, 1], sheen: 'rock', solid: { kind: 'stump', w: 0.26, h: 0.98 } },
  /** Pnakotus: a calamite's trunk, ribbed and ringed. */
  calamite: { realm: 'pnakotus', high: 4.6, coat: 0.1, tone: [0.5, 0.5, 0.56], sheen: 'rock', solid: { kind: 'tree', w: 0.055, h: 1 }, reach: 60 },
  /** K'n-yan: the pale tree-fungi of its caverns. */
  cave_grove: { realm: 'kn_yan', high: 9, sheen: 'fungus', solid: { kind: 'pillar', w: 0.13, h: 1 }, reach: 46 },
  /** Yuggoth: what stands in its gardens beside the great fungi. */
  fungus_rods: { realm: 'yuggoth', high: 1.7, sheen: 'fungus', sway: 0.008, deep: 0.2, tone: [0.8, 0.72, 0.9] },
  /** The Dreamlands: ferns that have not unrolled since the world was young. */
  croziers: { realm: 'dreamlands', high: 2.1, sway: 0.035, tone: [0.56, 0.68, 0.84] },
  /** Innsmouth: a drowned cedar, hung with wrack, barnacled to where the tide comes. */
  wrack_cedar: { realm: 'innsmouth', high: 2.4, coat: 0, tone: [0.5, 0.56, 0.58], solid: { kind: 'stump', w: 0.2, h: 0.95 } },
  /** R'lyeh: sea-lilies that stand in the air as they stood in the water. */
  sea_lilies: { realm: 'rlyeh', high: 2, coat: 0, sheen: 'bone', sway: 0.03, deep: 0.06, tone: [0.66, 0.76, 0.76] },
  /** The Mountains of Madness: a crag with the wind's own ice on it, a hundred years of it. */
  rime_crag: { realm: 'mountains', high: 2.9, sheen: 'onyx', solid: { kind: 'rock', w: 0.28, h: 0.96 }, coat: 0, reach: 60 },
  /** The Black Wood: a root that has stood up out of the ground on its own. */
  black_roots: { realm: 'black_wood', high: 1.5, tone: [0.9, 0.76, 0.76], solid: { kind: 'log', w: 0.7, d: 0.3, h: 0.9 } },
  /** The Beyond: a leaf that stands as a hooded man stands ("'Carters' of forms both human and non-human... animal and vegetable"). It turns after one, and there is nobody in it. */
  leaf_cowl: { realm: 'beyond', high: 1.85, sway: 0.02, coat: 0 },
  /** The Beyond: "a vegetable brain of the future on a dark radio-active comet of inconceivable orbit". */
  vegetable_brain: { realm: 'beyond', high: 1.25, tone: [0.8, 0.82, 0.98], sheen: 'fungus', solid: { kind: 'rock', w: 0.36, h: 0.96 }, coat: 0 },
  /** The Cloud Summit: what falls as Barzai fell, "into the sky". */
  sky_lobelia: { realm: 'cloud_summit', high: 2.7, sway: 0.012, solid: { kind: 'stump', w: 0.1, h: 0.95 }, coat: 0, reach: 60 },
  /** The Pale Lattice: a foot of cork grown in six-sided plates, a flower of it in all its hours at once. */
  prism_foot: { realm: 'pale_lattice', high: 1.1, tone: [0.84, 0.9, 1.12], sheen: 'onyx', sunk: 0.14, solid: { kind: 'rock', w: 0.44, h: 0.66 }, coat: 0 },
  /** The Piping Dark: reeds that grew into flutes of themselves. */
  pipe_reeds: { realm: 'piping_dark', high: 2.1, sheen: 'bone', solid: { kind: 'stump', w: 0.22, h: 0.94 }, coat: 0, reach: 60 },
  /** The Court at the Centre: "shapeless bat-things flopped and fluttered in idiot vortices that ray-streams fanned". */
  bat_flower: { realm: 'court_centre', high: 1.45, sway: 0.03, coat: 0 },
  /** The Court at the Centre: "the muffled, maddening beating of vile drums", which nobody made. */
  drum_growth: { realm: 'court_centre', high: 1.05, tone: [0.66, 0.5, 0.6], sheen: 'hide', solid: { kind: 'stump', w: 0.42, h: 0.85 }, coat: 0 },
} as const satisfies Record<string, StandDef>;

export type StandId = keyof typeof STANDS;
export const STAND_IDS = Object.keys(STANDS) as StandId[];
export const isStand = (form: string | undefined): form is StandId => form !== undefined && Object.hasOwn(STANDS, form);
export const standDef = (id: StandId): StandDef => STANDS[id];

/** How a stand's detail falls with the distance, in its own heights: to here the nearest drawing, to there the middle one; and how far it is seen at all, in its heights (`reach`), between these metres. */
export const STANDING = { near: 7, mid: 19, hold: 0.12, reach: 75, least: 45, most: 420, fade: 0.9 } as const;
