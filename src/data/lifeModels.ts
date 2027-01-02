/**
 * The small lives' own bodies (2026-12-31, asked for: "Utilize Tripo to replace all other fauna"; docs/FAUNA_MODELS.md): which models a critter has
 * (`public/creatures/life/<asset>.s7m`, baked by tools/fauna/bake.py), how large it is drawn, the coats its kind go in, and how it carries itself.
 * A critter with none, or whose model was not read, is drawn as its sprite was. Data only.
 */

import type { CritterId } from './fauna';

/** A coat: the sculpt's own fur turned to another colour, every hair of its texture kept (render/models/lifeCoats.ts). */
export interface Coat {
  colour: readonly [number, number, number]; // of its fur, on the whole
  contrast: number; // how much of its markings show: 1 as on the sculpt, less for a cat of one colour
}

/** The light an eye gives back in the dark (render/models/lifeShine.ts; data/eyeLights.ts has the creatures'). */
export interface EyeShine {
  rgb: readonly [number, number, number]; // display sRGB
  size: number; // metres, the lit eye's radius
  power: number; // how bright it is against a creature's that shines
  own: number; // the share of its light it has by the night alone, with no lantern on it
  aside: number; // radians off straight ahead each eye looks: a cat's are at the front of its head, a bird's at its sides
}

/** The share of a room's own light that one asleep up under its vault takes: it is seen by the lamps and the lantern, and else is a shape in the dark. */
export const VAULT_SHADE = 0.3;

export interface LifeModel {
  /** Its body at rest and on its feet, and its body on the wing: a bird has both, and goes from the one to the other as it leaves its perch. */
  still?: string;
  wing?: string;
  /** Its body asleep under a roof (a room's own bats: render/roomLives.ts). */
  hung?: string;
  /** Times the model's own size it is drawn... */
  scale: number;
  /** ...and how much smaller and larger than that they go. */
  spread: number;
  /** The coats its kind go in, by name; `own` is the sculpt's. */
  coats?: Readonly<Record<string, Coat | 'own'>>;
  /** The coats its body was painted in, each a page of its own (tools/fauna/coded.py), and how many of its kind in every so many wear each (`base`: the first). */
  plumages?: Readonly<Record<string, number>>;
  /** The share of its realm's colour it takes, of a creature's (data/creatureFx.ts MODEL_TONE_SHARE). More for a great warm-coloured beast in a cold land, which by the common share stood before it and not in it (2027-01-02: the buopoths, brown in a violet wood). */
  tone: number;
  /** Seconds it beats its wings for, and then rides on them, by turns (a body with no `glide` of its own never does). */
  beats?: readonly [least: number, most: number];
  rides?: readonly [least: number, most: number];
  /** Metres the investigator is within when it turns its head after them (0: it minds its own business). */
  watches: number;
  /** How far it leans into a turn on the wing: 1 as far as the turn asks. */
  lean?: number;
  /** What its eyes give back in the dark; none: they stay dark. */
  shine?: EyeShine;
  /** How far before its middle and behind it, and to its sides, it lies on the ground: a long body goes by the whole of that, and not by what is under its middle (none: it stands on its feet). */
  lies?: readonly [along: number, across: number];
  /** How many times over it takes the night's sky and its moon: a body in the dark, where no lantern reaches (render/nightRead.ts). */
  night?: readonly [sky: number, moon: number];
}

/** Times a small life's own colour may be raised at the most, as its realm tones it: a crow is all but grey, and the lift a dull creature is given (render/spriteTone.ts) turned the brown at the edges of its feathers yellow. */
export const LIFE_VIVID = 1.15;

/** "Cats large and small, black, grey, striped, yellow, and white" ("The Cats of Ulthar"): the striped is the sculpt's own. */
export const CAT_COATS = {
  striped: 'own',
  black: { colour: [0.105, 0.098, 0.105], contrast: 0.55 },
  grey: { colour: [0.36, 0.37, 0.4], contrast: 0.72 },
  yellow: { colour: [0.57, 0.395, 0.23], contrast: 0.85 },
  white: { colour: [0.74, 0.7, 0.63], contrast: 0.4 },
} as const satisfies Readonly<Record<string, Coat | 'own'>>;
export type CatCoat = keyof typeof CAT_COATS;

export const LIFE_MODELS: Readonly<Partial<Record<CritterId, LifeModel>>> = {
  crow: { still: 'crow_perch', wing: 'crow_fly', scale: 1, spread: 0.08, tone: 0.2, beats: [2.2, 5], rides: [0.7, 1.8], watches: 14, lean: 1 },
  gull: { still: 'gull_perch', wing: 'gull_fly', scale: 1, spread: 0.08, tone: 0.2, beats: [1.4, 3], rides: [2, 5], watches: 12, lean: 1 },
  whippoorwill: { still: 'whippoorwill_perch', wing: 'whippoorwill_fly', scale: 1, spread: 0.1, tone: 0.2, beats: [1.2, 2.6], rides: [0.6, 1.5], watches: 16, lean: 1.2, shine: { rgb: [1, 0.52, 0.24], size: 0.007, power: 1, own: 0.6, aside: 0.85 } },
  bat: { wing: 'bat', hung: 'bat_hang', scale: 1, spread: 0.14, tone: 0.2, watches: 0, lean: 1.1 },
  rat: { still: 'rat', scale: 1, spread: 0.14, tone: 0.2, watches: 0, shine: { rgb: [0.95, 0.5, 0.3], size: 0.006, power: 0.8, own: 0, aside: 0.9 } },
  moth: { wing: 'moth', scale: 1, spread: 0.2, tone: 0.1, watches: 0, lean: 0.6 },
  cat: { still: 'cat', scale: 1.08, spread: 0.12, coats: CAT_COATS, tone: 0.2, watches: 7, shine: { rgb: [0.72, 0.88, 0.42], size: 0.011, power: 1, own: 0.3, aside: 0.25 } },
  rabbit: { still: 'rabbit', scale: 1, spread: 0.12, tone: 0.2, watches: 15, night: [1.55, 1.45] },
  rabbit_far: { still: 'rabbit_far', scale: 1.05, spread: 0.16, tone: 0.2, watches: 18, night: [1.5, 1.4] },
  fox: { still: 'fox', scale: 1.14, spread: 0.06, tone: 0.2, watches: 24, night: [2.5, 2.2], shine: { rgb: [0.92, 0.82, 0.48], size: 0.0085, power: 0.6, own: 0, aside: 0.35 } },
  heron: { still: 'heron_perch', wing: 'heron_fly', scale: 1, spread: 0.07, tone: 0.2, beats: [5, 9], rides: [0.8, 1.8], watches: 19, lean: 0.9, night: [2.3, 1.9] },
  bullfrog: { still: 'bullfrog', scale: 1, spread: 0.16, tone: 0.2, watches: 0, night: [3.1, 2.8], shine: { rgb: [0.62, 0.86, 0.5], size: 0.0085, power: 0.85, own: 0, aside: 0.95 } },
  crab: { still: 'crab', scale: 1, spread: 0.24, tone: 0.2, watches: 0, night: [2.3, 2.1] },
  fish: { still: 'fish', scale: 1, spread: 0.2, tone: 0.12, watches: 0, night: [3.9, 3.5] },
  seal: { still: 'seal', scale: 1.05, spread: 0.13, tone: 0.2, watches: 17, lies: [0.8, 0.3], night: [2.3, 2.2], shine: { rgb: [0.72, 0.84, 0.8], size: 0.0125, power: 0.6, own: 0, aside: 0.55 } },
  grazer: { still: 'grazer', scale: 1, spread: 0.16, tone: 0.2, watches: 0, lies: [0.18, 0.1], night: [2.9, 2.5] },
  lizard: { still: 'lizard', scale: 1, spread: 0.2, tone: 0.55, watches: 0, night: [1.3, 1.25] },
  crab_pale: { still: 'crab_pale', scale: 1.04, spread: 0.26, tone: 0.12, watches: 0, night: [3, 2.6] },
  pigeon: { still: 'pigeon_perch', wing: 'pigeon_fly', scale: 1.22, spread: 0.07, plumages: { base: 9, chequered: 7, dusky: 3, pale: 1 }, tone: 0.2, beats: [2.4, 5], rides: [0.5, 1.3], watches: 9, lean: 1, night: [1.8, 1.6] },
  magah: { still: 'magah_perch', wing: 'magah_fly', scale: 1.55, spread: 0.06, tone: 0.12, beats: [0.6, 1.2], rides: [0.4, 0.8], watches: 9, lean: 1, night: [2.5, 2.1] },
  penguin: { still: 'penguin', scale: 1, spread: 0.07, plumages: { base: 9, young: 3, soiled: 3 }, tone: 0.3, watches: 15, night: [2.1, 1.8] },
  deer: { still: 'deer', scale: 1.02, spread: 0.05, tone: 0.36, watches: 44, night: [2.6, 2.3], shine: { rgb: [0.8, 0.86, 0.74], size: 0.0145, power: 0.75, own: 0, aside: 0.8 } },
  deer_buck: { still: 'deer_buck', scale: 1.13, spread: 0.04, tone: 0.36, watches: 44, night: [2.6, 2.3], shine: { rgb: [0.8, 0.86, 0.74], size: 0.0145, power: 0.75, own: 0, aside: 0.8 } },
  deer_young: { still: 'deer_young', scale: 0.8, spread: 0.05, tone: 0.36, watches: 44, night: [2.6, 2.3], shine: { rgb: [0.8, 0.86, 0.74], size: 0.0145, power: 0.75, own: 0, aside: 0.8 } },
  kangaroo: { still: 'kangaroo', scale: 1.06, spread: 0.12, tone: 0.38, watches: 80, night: [1.5, 1.4], shine: { rgb: [0.95, 0.74, 0.5], size: 0.0115, power: 0.6, own: 0, aside: 0.8 } },
  buopoth: { still: 'buopoth', scale: 1.06, spread: 0.03, tone: 0.62, watches: 52, night: [3, 1.3], shine: { rgb: [0.72, 0.8, 0.86], size: 0.019, power: 0.6, own: 0, aside: 0.8 } },
  buopoth_young: { still: 'buopoth_young', scale: 0.52, spread: 0.04, tone: 0.62, watches: 52, night: [3, 1.3], shine: { rgb: [0.72, 0.8, 0.86], size: 0.0125, power: 0.6, own: 0, aside: 0.8 } },
};
