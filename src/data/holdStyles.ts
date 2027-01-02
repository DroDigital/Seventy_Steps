/**
 * The ways the investigator is held by what has caught him (2026-12-29, docs/AFFLICTIONS.md §5), one for each kind of grip: which of his clips plays (`held.<style>`,
 * tools/player/clips/held.py), where on his body the grabber's hands, nippers or coils lie, and how he comes out of it. Which blow holds him how: data/grips.ts.
 */

export const HOLD_STYLES = ['throat', 'clasp', 'borne', 'wrapped', 'engulfed', 'pinned', 'clung', 'shoulder'] as const;
export type HoldStyle = (typeof HOLD_STYLES)[number];

/** The places on his body a grip lies on (render/playerHeld.ts says where each is as he is posed); L is his own left, which is on the right of what faces him. */
export type HoldPoint = 'neckL' | 'neckR' | 'shoulderL' | 'shoulderR' | 'upperArmL' | 'upperArmR' | 'ribsL' | 'ribsR' | 'breastL' | 'breastR' | 'back' | 'waistL' | 'waistR' | 'thighL' | 'thighR';

/** How thick he is there, coat and all: metres from the middle to the outside, by which what has him closes. */
export const HOLD_GIRTH: Readonly<Record<HoldPoint, number>> = {
  neckL: 0.065, neckR: 0.065,
  shoulderL: 0.09, shoulderR: 0.09,
  upperArmL: 0.06, upperArmR: 0.06,
  ribsL: 0.17, ribsR: 0.17, breastL: 0.2, breastR: 0.2, back: 0.22,
  waistL: 0.17, waistR: 0.17,
  thighL: 0.085, thighR: 0.085,
};

/** How a hold ends when it is not broken: thrown clear, or let fall where he was. */
export type HoldEnd = 'flung' | 'dropped';

/** What the picture is told of a hold (systems/grapple.ts writes it, render/playerPose.ts plays it). */
export interface HeldPose {
  style: HoldStyle;
  t: number; // frames since he was caught
  wrench: number; // 0 to 1: how hard he is fighting the grip at this moment
  hurt: number; // frames since it last hurt him
  lift: number; // metres his whole body is off the ground
  bow?: number; // radians he is dragged over toward what has him
}
