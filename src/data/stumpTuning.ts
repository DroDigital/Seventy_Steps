/**
 * What a blade lays open (docs/IMPACT.md §7; render/models/stumpCap.ts builds the face, render/models/fleshPage.ts paints it): how each
 * matter lies under its skin, and how its blood comes up in the wound. The picture alone; colours are display sRGB. Pure.
 */

import type { Matter, WeaponPush } from './impact';

type Rgb = readonly [number, number, number];

/** One matter cut through, for a limb as thick as a man's forearm (its lengths grow with the limb). */
export interface Cutaway {
  back: number; // metres its skin draws back from the cut
  rind: number; // the share of its radius that is skin and fat (a hide, a shell), more here and less there
  bulge: number; // metres the fat swells out past the cut
  lumps: number; // metres its bundles of muscle stand unevenly
  dome: number; // the share of its radius by which all of it swells out
  bone: boolean;
  proud: number; // metres its bone stands out of it
  strings: number; // sinews, or threads of pulp, drawn out over it, and flaps of its skin
  skin: Rgb; // the edge of the skin itself
  fat: Rgb;
  seam: Rgb; // what lies between the bundles
  meat: Rgb;
  pale: Rgb; // the lighter grain in it
  hard: Rgb; // its bone, or its gristle
  marrow: Rgb;
  gloss: readonly [strength: number, tightness: number, own: number]; // how wet it looks (shaders/material.ts)
}

export const CUTAWAY: Readonly<Record<Matter, Cutaway>> = {
  flesh: { back: 0.006, rind: 0.11, bulge: 0.003, lumps: 0.009, dome: 0.09, bone: true, proud: 0.012, strings: 3, skin: [0.48, 0.32, 0.27], fat: [0.66, 0.5, 0.38], seam: [0.46, 0.25, 0.21], meat: [0.27, 0.05, 0.04], pale: [0.41, 0.12, 0.09], hard: [0.76, 0.66, 0.5], marrow: [0.3, 0.09, 0.06], gloss: [0.42, 34, 0.1] },
  hide: { back: 0.004, rind: 0.17, bulge: 0.003, lumps: 0.01, dome: 0.07, bone: true, proud: 0.013, strings: 3, skin: [0.33, 0.25, 0.2], fat: [0.56, 0.47, 0.36], seam: [0.4, 0.24, 0.2], meat: [0.23, 0.045, 0.04], pale: [0.34, 0.1, 0.08], hard: [0.74, 0.66, 0.51], marrow: [0.27, 0.09, 0.06], gloss: [0.36, 30, 0.1] },
  wet: { back: 0.005, rind: 0.13, bulge: 0.004, lumps: 0.007, dome: 0.12, bone: true, proud: 0.009, strings: 2, skin: [0.36, 0.41, 0.35], fat: [0.44, 0.48, 0.39], seam: [0.42, 0.45, 0.38], meat: [0.27, 0.27, 0.22], pale: [0.38, 0.38, 0.32], hard: [0.6, 0.63, 0.53], marrow: [0.25, 0.27, 0.22], gloss: [0.5, 40, 0.05] },
  bone: { back: 0.002, rind: 0.09, bulge: 0, lumps: 0.006, dome: 0, bone: true, proud: 0.016, strings: 2, skin: [0.4, 0.34, 0.27], fat: [0.42, 0.34, 0.24], seam: [0.34, 0.24, 0.19], meat: [0.22, 0.075, 0.058], pale: [0.32, 0.15, 0.11], hard: [0.78, 0.7, 0.55], marrow: [0.18, 0.09, 0.06], gloss: [0.18, 24, 0.2] },
  chitin: { back: 0, rind: 0.16, bulge: -0.001, lumps: 0.007, dome: 0.05, bone: false, proud: 0, strings: 5, skin: [0.42, 0.3, 0.25], fat: [0.5, 0.4, 0.33], seam: [0.48, 0.44, 0.36], meat: [0.4, 0.34, 0.27], pale: [0.52, 0.47, 0.39], hard: [0.6, 0.53, 0.42], marrow: [0.34, 0.29, 0.22], gloss: [0.42, 36, 0.1] },
  dry: { back: 0.001, rind: 0.1, bulge: 0, lumps: 0.007, dome: -0.03, bone: true, proud: 0.01, strings: 4, skin: [0.4, 0.31, 0.21], fat: [0.42, 0.33, 0.22], seam: [0.42, 0.33, 0.23], meat: [0.24, 0.15, 0.1], pale: [0.33, 0.23, 0.155], hard: [0.7, 0.62, 0.47], marrow: [0.19, 0.12, 0.08], gloss: [0, 0, 0] },
  slime: { back: 0, rind: 0.1, bulge: 0.002, lumps: 0.004, dome: 0.22, bone: false, proud: 0, strings: 4, skin: [0.13, 0.13, 0.13], fat: [0.17, 0.16, 0.16], seam: [0.22, 0.2, 0.19], meat: [0.1, 0.095, 0.095], pale: [0.2, 0.18, 0.17], hard: [0.2, 0.18, 0.17], marrow: [0.07, 0.065, 0.06], gloss: [0.7, 46, 0] },
};

/** How clean each weapon leaves the edge: 0 a razor's, 1 torn and splintered; and over 1 what was never cut at all, but pulled apart. */
export const RAGGED: Readonly<Record<WeaponPush, number>> = { razor: 0.1, rapier: 0.25, cane: 0.3, cutlass: 0.35, axe: 1, revolver: 1, limb: 1.7 };

export const STUMP = {
  span: 0.045, // metres: the half-breadth of the limb those lengths are told for...
  grows: 0.75, // ...and how they grow with it (a limb twice as thick: 2 to this)
  tongues: { size: 0.03, most: 2.6 }, // metres from one tongue of the drawn-back skin to the next, and how much further back it lies at the most than on the whole
  spokes: [14, 26] as const, // of the built face
  soaks: 2.3, // so many times the limb's half-breadth from the cut its skin is soaked
  runs: 0.06, // metres across: a limb so thick or thicker spurts from its stump for as long as the heart beats; a thinner one, the less
  floods: 0.1, // metres across: what bursts from a stump is told for a limb so thick
  vessel: 0.36, // the share of its half-breadth off its middle at which its great vessel lies: there it spurts
  brim: 0.86, // and at which, the lowest way down, it drips
  fresh: [0, 0.14, 0.32, 0.6, 1.0, 1.7, 7, 24] as const, // seconds after the cut at which the blood in it stands as in each of the page's eight stages: smeared by the blade, beading, welling, flooded, clotted
  blood: [0.12, 0.26, 0.42, 0.58, 0.72, 0.84, 0.9, 0.92] as const, // and how far it has come up in each (0..1)
} as const;
