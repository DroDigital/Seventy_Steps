/**
 * How what is called up comes to its place (docs/FX_FIDELITY.md, "The other moments"; drawn by render/servantRise.ts and render/callFx.ts):
 * most of them up out of the ground, which breaks in a line from the caller to where they rise; what flies, down out of the air; and people, who
 * were never under the ground, out of a darkness that stands up there and falls away from them.
 */

import type { Matter } from './matterKinds';

export type Way = 'ground' | 'above' | 'dark';

/** Those that do not come up out of the ground, and what theirs is made of where it is not the caller's. */
export const CALLED: Readonly<Record<string, { way: Way; of?: readonly Matter[] }>> = {
  mi_go: { way: 'above', of: ['ash'] }, // "great flapping shapes" that come down out of the hills
  night_gaunt: { way: 'above', of: ['shadow'] },
  moon_bog_wraith: { way: 'dark', of: ['ash'] }, // out of the bog's own mist
  cthulhu_cultist: { way: 'dark', of: ['shadow'] },
  man_of_leng: { way: 'dark', of: ['shadow'] },
  ancient_ones: { way: 'dark', of: ['star'] }, // on their pedestals beyond the Gate, "to whom nothing is near or far"
};

export const CALL = {
  runs: 0.22, // seconds from the call to where it comes up
  step: 0.55, // metres between two places the ground breaks at on the way
  comes: [0.4, 0.05, 0.95] as readonly [number, number, number], // seconds it takes to come up: at least, for each metre of its height, at most
  under: 1.04, // of its height it comes up from: all of it
  over: [1.6, 0.7] as readonly [number, number], // metres above its place that one out of the air comes from, and more to a metre of its height
  dark: { opens: 0.55, up: 1.2 }, // of its coming, when the darkness lets it be seen; how high that stands, of its height
  sheds: [2.2, 0.8] as readonly [number, number], // pieces of the ground that run off it as it comes, a picture: at a horror's call, at another's
} as const;
