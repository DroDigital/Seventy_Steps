/**
 * What the investigator's own afflictions do to his picture (2027-01-02, asked: "dramatically improve the overall look of the status effects in every and any way"; docs/AFFLICTION_LOOKS.md §4). What
 * moves the picture is a failing sight's, in UV units at the whole of it, and keeps to the cap of Settings › Accessibility (render/fx.ts, shaders/post.ts). What lies on the lens is matter: ice, blood, bile,
 * smoke (render/ailLens.ts). The middle of the picture is clear of all of it. No colour here reads as an anomaly's (tests/ailPicture.test.ts), and blood is the only red. Render only. Data only.
 */

import type { AfflictionId } from './afflictions';

/** How near an anomaly the picture has the investigator while delirium holds them (`FxState.anomalyProximity`): as in the thick of a bank of dream. */
export const AIL_ANOMALY = 0.8;

/** The moment one of them takes hold: seconds to its height, and in all (under a second, asked). */
export const AIL_TAKES = { rise: 0.07, lasts: 0.85 } as const;

/** What a dose clears, it clears from the middle outward in one wash of so many seconds; and how quickly the lens is cleared for a menu, a map or a scene. */
export const AIL_CLEARS = { wash: 0.95, lift: 0.22, least: 0.03 } as const;

/** His heart by the wound: beats a second with no blood lost to see, and with the wound at its worst; how quickly a beat dies away. Near death it is the one that is heard (render/feel.ts). */
export const AIL_HEART = { slow: 1, fast: 2.2, dies: 5 } as const;

/** What of it moves the picture. */
export const AIL_MOVES = {
  burn: { shimmer: 0.0042, takes: 0.9 }, // hot air, from below
  poison: { swim: 0.0125, takes: 1.1, blur: 1.1, sick: 0.46 }, // the edges swim and lose their focus by turns; the lights go sallow
  frost: { stills: 0.6, cold: 0.3 }, // what else sways in the picture sways by so much less; and its colour goes
  bleed: { throb: 0.0075, pale: 0.62 }, // the picture is pressed on each beat; and pales as the health goes
  delirium: { lean: 0.046, chroma: 0.0042, second: 1, takes: 1.3 }, // the uprights lean, the colours stand apart, and a second exposure lies over it (render/secondSight.ts)
} as const satisfies Record<AfflictionId, object>;

/** The second exposure of one out of his mind: the place as it was so many seconds ago, so far aside (UV, as it closes and as it parts), parting and closing so often a second. */
export const SECOND_SIGHT = {
  ago: 0.34,
  every: 0.085, // seconds between two of the pictures kept
  aside: [0.015, 0.04],
  hz: 0.115,
  flies: 0.05, // how much farther apart as it takes hold
  leans: 0.05, // and it leans the other way
  light: 0.64, // how much of its light is laid on
  dims: 0.5, // how much of the first is lost under it: a plate has only so much silver (and what is dark in both stays dark: by more light than it took the whole picture went grey)
  floor: 0.035, // light under this leaves nothing on it
  grey: 0.1, // how much of its colour it has lost
} as const;

type Shade = readonly [r: number, g: number, b: number];

/** What lies on the lens. Distances are in picture heights. */
export const AIL_LENS = {
  clear: [0.24, 0.33], // within the first of these from the middle there is never anything, past the second all there is
  light: { least: 0.4, gain: 1.5, ease: 4 }, // matter is lit by what is behind it: so much in the dark, so much more by the light there, which it follows so quickly
  rime: {
    shades: [[0.36, 0.43, 0.53], [0.66, 0.74, 0.84], [0.95, 0.98, 1]] as readonly Shade[],
    hoar: 0.46, // how much of what is behind it the grey between the ferns hides
    breath: { every: 4.6, lasts: 2.6, covers: 0.42 }, // his breath on the glass: seconds from one to the next
  },
  blood: {
    shades: [[0.17, 0.026, 0.014], [0.38, 0.056, 0.024], [0.6, 0.125, 0.055]] as readonly Shade[], // where it is thick, where it is not, and where the light comes through
    beat: 0.13, // how much farther in it comes on a beat
    runs: 0.5, // drops down a run, a second
  },
  bile: {
    shades: [[0.25, 0.23, 0.07], [0.52, 0.49, 0.19], [0.82, 0.78, 0.46]] as readonly Shade[], // its rim, its film, and what has dried
    reach: 0.15,
    covers: 0.4, // how much of what is behind it the film hides
    creeps: 0.05, // how quickly its edge crawls
  },
  ember: {
    shades: [[0.36, 0.12, 0.04], [0.86, 0.4, 0.12], [1, 0.8, 0.45]] as readonly Shade[], // the light from below, and the sparks
    smoke: [0.12, 0.105, 0.095] as Shade,
    glow: 0.3, // how high its light stands
    rises: 0.15, // how quickly the smoke goes up
    covers: 0.74, // how much of what is behind it the smoke hides
  },
} as const;
