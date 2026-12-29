/**
 * The six limbs that come out of the investigator's clothes on the Tall Man's way, each with a length, a thickness, a pace and a way of its
 * own (docs/OUTSIDENESS.md 7.1), in the order in which they come. "Few and long": the numbers here are what each is; when each is there is
 * render/growthPlace.ts's, where it leaves him render/playerGrowth.ts's, how it lives render/growthMotion.ts's. `cut` says which of Wilbur
 * Whateley's feelers it was taken from, for the tool that made the model (tools/creatures/outsideness.mjs): after a change of a cut the tool
 * is run again. Data only; metres, seconds, radians.
 */

import type { LimbCut } from './growthLimbs';
import type { LimbNature } from './growthMotion';

/** The model they are, in public/creatures/models. It has no creature, and lies apart from theirs: it is drawn on the investigator alone (docs/creature_models/outsideness.md). */
export const LIMBS_ASSET = 'worn/outsideness';

/** The openings of his clothes a limb may come out of. */
export type Opening = 'cuffL' | 'collarL' | 'hemL' | 'breast' | 'vent';

/** What of him a limb lies against. */
export type BodyName = 'thighR' | 'thighL' | 'shinR' | 'shinL' | 'back' | 'shoulders' | 'brim' | 'armL' | 'foreL' | 'handL' | 'lantern' | 'belly' | 'satchel' | 'head';

export interface GrownLimb {
  opening: Opening;
  /** Where in the opening, for one that hangs in the skirts: radians round him from behind toward his left, and of which skirt. */
  seat?: { angle: number; side: 'L' | 'R' };
  cut: LimbCut;
  nature: LimbNature;
  /** Its thickness inside the cloth and in the opening, of its own, and how many joints past it have swelled out again. */
  neck: readonly [inside: number, opening: number, past: number];
  against: readonly BodyName[];
}

export const SIX: readonly GrownLimb[] = [
  { // the first: out of the left sleeve, before the wrist. It feels about, and curls back when he has work for the hand
    opening: 'cuffL',
    cut: { chain: 2, from: 0.35, long: 1.08, girth: [1.75, 0.95] },
    nature: { hidden: 2, fall: 0.5, curl: 3.9, late: 2, sway: 0.5, wave: 0.42, pace: 0.23, wag: 0.4, firm: 120, phase: 0.13 },
    neck: [0.36, 0.6, 3], // (two joints in the sleeve and no more: the third lay in the crook of his elbow, and came through it when he bent his arm)
    against: ['thighL', 'shinL', 'handL', 'lantern'],
  },
  { // its companion, from behind the wrist: thinner, quicker, and curled the other way
    opening: 'cuffL',
    cut: { chain: 9, from: 0.4, long: 0.98, girth: [1.35, 0.8] },
    nature: { hidden: 2, fall: 0.38, curl: -4.6, late: 1.6, sway: -0.42, wave: 0.5, pace: 0.31, wag: 0.5, firm: 130, phase: 0.62 },
    neck: [0.36, 0.55, 3],
    against: ['thighL', 'shinL', 'handL', 'lantern'],
  },
  { // from under the scarf, over the shoulder and down behind his arm: slow, and heavy at its end
    opening: 'collarL',
    cut: { chain: 7, from: 0.25, long: 1.2, girth: [1.55, 0.75] },
    nature: { hidden: 2, fall: 0.25, curl: 3.7, late: 2.3, sway: 0.2, wave: 0.44, pace: 0.19, wag: 0.42, firm: 96, phase: 0.81 },
    neck: [0.4, 0.45, 4],
    against: ['back', 'shoulders', 'brim', 'armL', 'foreL', 'lantern'],
  },
  { // at the hem: the thickest, and the slowest. It trails, and feels along the ground
    opening: 'hemL',
    seat: { angle: 0.55, side: 'L' },
    cut: { chain: 5, from: 0.2, long: 1.24, girth: [1.65, 0.85] },
    nature: { hidden: 3, fall: 0.4, curl: 4, late: 1.5, sway: 0.35, wave: 0.36, pace: 0.15, wag: 0.42, firm: 84, phase: 0.57 },
    neck: [0.3, 0.8, 2],
    against: ['shinL', 'shinR'],
  },
  { // out of the open coat: the strong one, which has taken the lantern
    opening: 'breast',
    cut: { chain: 0, from: 0.22, long: 1.3, girth: [1.7, 0.7] },
    nature: { hidden: 2, fall: 0.55, curl: 3.4, late: 2.4, sway: 0.5, wave: 0.3, pace: 0.2, wag: 0.28, firm: 150, phase: 0.34 },
    neck: [0.5, 0.75, 3],
    against: ['belly', 'thighL', 'shoulders', 'foreL'],
  },
  { // and the last, on his right, out of the vent behind: long and lean, never quite at rest
    opening: 'vent',
    seat: { angle: -0.2, side: 'R' },
    cut: { chain: 6, from: 0.15, long: 1.45, girth: [1.35, 0.9] },
    nature: { hidden: 3, fall: 0.34, curl: 4.8, late: 2.6, sway: 0.62, wave: 0.46, pace: 0.21, wag: 0.55, firm: 92, phase: 0.27 },
    neck: [0.35, 0.8, 2],
    against: ['shinR', 'shinL', 'satchel'],
  },
];
