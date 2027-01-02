/**
 * The grabs that take hold of the investigator (2026-12-29, docs/AFFLICTIONS.md §5): for each blow that seizes, how he is held in it (data/holdStyles.ts), what of the grabber's
 * body has him, the stretch of its own clip in which it worries what it holds, and how it lets him go. Where the hands are in that stretch, frame by frame, is read off the
 * models by tools/grip_paths.mjs (data/gripPaths.ts). What a hold costs, how long it lasts and what breaks it: `HOLD`. Played by systems/grapple.ts. Data only.
 */

import type { HoldEnd, HoldPoint, HoldStyle } from './holdStyles';

export type GripRank = 'lesser' | 'greater' | 'horror';

export type GripLimb = readonly [from: number, to: number];

export interface Grip {
  style: HoldStyle;
  hands: readonly string[]; // the model's points that hold him: he is where the middle of them is
  worry: readonly [from: number, to: number]; // the frames of the blow it goes back and forth between while it has him
  end: HoldEnd; // how he leaves it who did not tear free
  height?: number; // metres up him that they hold, where it is not his style's (HOLD.at)
  off?: readonly [side: number, ahead: number]; // metres the middle of him is from the middle of the hands, to the grabber's left and away from it, where it is not his style's
  rise?: number; // metres it goes up with him (what flies with him)
  chained?: boolean; // the blow a chain runs on to while it has him (its hands are followed from its first frame)
  on?: readonly (HoldPoint | null)[]; // where on him each of the hands closes, where it is not its style's (GRIP_ON); none: what has him has no limb to close (a mouth, a mass)
  limb?: GripLimb | readonly GripLimb[]; // the bones that bend to bring a hand there, counted up from the hand's own (a hand on a forearm on an arm on a collar bone: [1, 4)); of each hand, where they are not alike
  arcs?: 1 | -1; // what has him is a strand and no arm: it goes to him in one even curve, hanging (1, a rope) or reared (-1, living hair), and has no elbow
  stoops?: readonly string[]; // the bones of its trunk, from the lowest, that bend over him where its arms alone fall short of him
  bows?: number; // radians he is dragged over toward it, where it is smaller than he is
  clings?: boolean; // it has no footing but its grip: its whole body goes where its hands have him
  beside?: number; // radians from behind him at which the lens stops coming round, where its wings would fill the picture at HOLD.view's
  unseen?: boolean; // its hands are hardly to be seen before they close: the air drawn in to them warns of it, for as long as what a caster gathers does (render/windup.ts)
}

/** Where a grabber's left and right hand close on him, by the hold: he faces it, so its left is on his right. */
export const GRIP_ON: Readonly<Record<HoldStyle, readonly [left: HoldPoint, right: HoldPoint] | null>> = {
  throat: ['neckR', 'neckL'],
  clasp: ['upperArmR', 'upperArmL'],
  borne: ['ribsR', 'ribsL'],
  wrapped: ['waistR', 'waistL'],
  engulfed: null,
  pinned: ['shoulderR', 'shoulderL'],
  clung: ['shoulderR', 'shoulderL'],
  shoulder: ['shoulderR', 'shoulderL'],
};
const LIMB: GripLimb = [1, 4];

/** The bones that bend to bring the `i`th hand of a grip to him. */
export function limbOfHand({ limb }: Grip, i: number): GripLimb {
  if (!limb) return LIMB;
  return typeof limb[0] === 'number' ? (limb as GripLimb) : (limb as readonly GripLimb[])[i];
}

/** Where the `i`th hand of a grip closes on him, or null where it has nothing to close. */
export function closesOn(grip: Grip, i: number): HoldPoint | null {
  if (grip.on) return grip.on[i] ?? null;
  const sides = GRIP_ON[grip.style];
  return sides && sides[grip.hands[i].includes('R') ? 1 : 0];
}

export const HOLD = {
  draw: 8, // frames over which he is drawn from where he stood to where it has him
  /** By the grabber's rank: the wrenches that break it, the shares of the blow's harm and the frame each comes on, and the frame it lets him go. */
  rank: { // (2027-01-02: a horror's was 13 wrenches and .5, .4, .35: it strikes nobody meanwhile, and who never dodged rested in its grip and won)
    lesser: { wrenches: 8, hurts: [[0, 0.55], [74, 0.35], [112, 0.35]], over: 130 },
    greater: { wrenches: 11, hurts: [[0, 0.5], [88, 0.4], [138, 0.35]], over: 156 },
    horror: { wrenches: 12, hurts: [[0, 0.62], [90, 0.5], [168, 0.3]], over: 182 },
  } satisfies Record<GripRank, { wrenches: number; hurts: readonly (readonly [frame: number, share: number])[]; over: number }>,
  apart: 4, // frames between two presses that both count
  kept: 14, // frames of the dodge button kept down that come to one wrench
  hitstop: 3, // frames both stand still at each of the later hurts
  spent: 45, // frames after he has torn free before the grabber may strike again
  watched: 0.85, // the share of how high he is lifted that the camera goes up with him
  view: { // the lens while he is held (2027-01-02): where it hung, his own back hid one of his height that had him by the throat, and one far taller was all about the lens
    beside: [0.85, 1.4], // radians to one side of the line from him to what has him, for one no taller than the first of `tall`: its hands are seen on him, and neither his back nor its wings hide them
    tall: [2.5, 6.5], // metres: over the first the lens comes round behind him again, where such a one is seen over him, and one as tall as the second or more has all of this:
    back: 2, // metres farther off: he is still to be seen in its hands (at 4.2 he was a speck in them)
    aside: 0.95, // radians to either side of the line from him to what has him: it swings in to there from behind that one and from beside it, and within it is the hand's to turn
    swings: 5, // 1/s
    eases: 4.5, // 1/s: how fast it draws back, and comes in again when he is out of its hands
  },
  waits: 26, // frames after somebody else has let go of him before another foe begins a blow
  /** How each hold lies on him: metres up him, and how far the middle of him is past the hands. */
  at: {
    throat: { height: 1.46, ahead: 0.05 },
    clasp: { height: 1.2, ahead: 0.02 },
    borne: { height: 1.3, ahead: 0.05 },
    wrapped: { height: 1.05, ahead: 0.05 },
    engulfed: { height: 0.95, ahead: -0.1 },
    pinned: { height: 0.25, ahead: 0 },
    clung: { height: 1.15, ahead: 0.16 },
    shoulder: { height: 1.42, ahead: 0.1 },
  } satisfies Record<HoldStyle, { height: number; ahead: number }>,
  keeps: 0.4, // the share of the way back to where its hands are that he goes on each frame once he is there...
  lifts: 0.3, // ...and up or down to their height
  rises: 26, // frames over which it goes up with him...
  sinks: 0.06, // ...and metres a frame it comes down again without him
  hangs: 0.06, // metres its hands are above where they would hold him standing before his boots leave the ground
  parts: 3, // metres he is suddenly farther from it than it had him, and it has him no more: something else has moved him
  ledge: 1.2, // metres of a drop or a step that he is never held out over
  ebbs: 0.07, // of a wrench, a frame
  lies: 28, // the frame of `flung` in which he lies on his back (tools/player/clips/held.py): from there he goes on who was pinned and is let go
  /** Frames a radian of its worrying takes, for a stretch of so many of the blow's frames: never quicker than the clip itself, nor quicker than a big thing shakes. */
  slow: (stretch: number): number => Math.max(7, stretch * 0.6),
  least: 0.42, // metres between the middle of him and the middle of a grabber his own size: nearer, one would stand in the other
  steady: 0.14, // metres he hangs off the ground at the least where he is borne
} as const;

/**
 * How seldom anyone reaches to take hold of him (2027-01-02, asked: "make sure the grabs don't happen frequently ... especially in larger groups when every enemy does their grab once after another";
 * systems/grabTurns.ts): seconds, drawn between the two, in which nobody does, after one that was tried and after one that held him, by an ordinary enemy or a horror.
 */
export const GRASP = {
  tried: { foe: [24, 38], horror: [18, 28] },
  held: { foe: [50, 75], horror: [34, 50] },
  crowd: { each: 0.35, most: 2.2 }, // longer by this share for each one more that is at him, up to so many times as long
} as const;

const PALMS = ['palmL', 'palmR'] as const;
const CLAWS = ['clawL', 'clawR'] as const;

export const GRIPS: Readonly<Record<string, Grip>> = {
  // the lesser
  corpse_seize: { style: 'clasp', hands: PALMS, worry: [48, 66], end: 'dropped' },
  trog_drag: { style: 'pinned', hands: ['knuckL', 'knuckR'], worry: [55, 72], end: 'dropped', limb: [2, 5], off: [0, 0], height: 0.1 },
  deep_drag: { style: 'clasp', hands: PALMS, worry: [53, 66], end: 'dropped' },
  hybrid_seize: { style: 'throat', hands: ['knuckleL', 'knuckleR'], worry: [49, 61], end: 'dropped' },
  wraith_drown: { style: 'clasp', hands: PALMS, worry: [50, 68], end: 'dropped', limb: [1, 3], off: [0, -0.1], height: 1.1 },
  mummy_grab: { style: 'clasp', hands: ['handL', 'handR'], worry: [40, 53], end: 'dropped' },
  bhi_take: { style: 'shoulder', hands: ['palmR'], worry: [41, 46], end: 'dropped' },
  bhi_take_2: { chained: true, style: 'shoulder', hands: ['palmL'], worry: [32, 43], end: 'dropped' },
  cave_pin: { style: 'clasp', hands: ['palmL', 'palmR'], worry: [48, 66], end: 'dropped', height: 1.1, on: ['back', 'ribsL'] }, // (the crook of its left arm goes round him and has him against its chest)
  gaunt_clutch: { style: 'borne', hands: PALMS, worry: [38, 47], end: 'dropped', rise: 0.5, off: [0, 0.05], height: 1.1 },
  gaunt_knead: { chained: true, style: 'borne', hands: PALMS, worry: [34, 60], end: 'dropped', rise: 0.5, off: [0, 0.05], height: 1.1 },
  // the greater
  being_devour: { style: 'engulfed', hands: ['maw'], worry: [44, 62], end: 'dropped', off: [0, -0.3], on: [] },
  migo_seize: { style: 'borne', hands: ['nipperL', 'nipperR'], worry: [43, 53], end: 'dropped', rise: 0.35, limb: [1, 3] },
  shog_engulf: { style: 'wrapped', hands: ['gullet'], worry: [39, 56], end: 'flung', off: [0, 0.35], on: [] },
  spawn_seize: { style: 'wrapped', hands: ['armR_tip', 'armL_far'], worry: [52, 63], end: 'flung', on: ['waistL', 'thighR'], limb: [1, 8] },
  yith_clamp: { style: 'borne', hands: CLAWS, worry: [43, 55], end: 'dropped', limb: [1, 6] },
  polyp_snare: { unseen: true, style: 'wrapped', hands: ['tipR0', 'tipL0', 'tipR1', 'tipL1', 'tipR2', 'tipL2'], worry: [44, 57], end: 'flung', on: ['shoulderL', 'shoulderR', 'ribsL', 'ribsR', null, null], limb: [0, 4] },
  nkai_fold: { style: 'engulfed', hands: ['curlL'], worry: [46, 57], end: 'flung', on: [] },
  gug_seize: { style: 'borne', hands: ['palmRA', 'palmRB'], worry: [44, 53], end: 'flung', on: ['back', 'breastR'], off: [0, 0.15], limb: [[1, 4], [1, 2]] },
  gug_jaws: { chained: true, style: 'borne', hands: ['palmRA', 'palmRB'], worry: [47, 58], end: 'flung', on: ['back', 'ribsL'], off: [0, 0.15], limb: [[1, 4], [1, 2]] },
  yekub_clasp: { style: 'clasp', hands: CLAWS, worry: [48, 62], end: 'dropped', on: ['ribsR', 'ribsL'], limb: [2, 4] },
  // the horrors
  munoz_clasp: { style: 'shoulder', hands: ['palmL'], worry: [45, 62], end: 'dropped' },
  charles_poison: { style: 'throat', hands: PALMS, worry: [45, 66], end: 'dropped' },
  outsider_clutch: { style: 'clasp', hands: CLAWS, worry: [45, 60], end: 'dropped', limb: [2, 5] },
  jenkin_hands: { style: 'clung', clings: true, hands: ['handL', 'handR'], worry: [35, 46], end: 'dropped', on: ['breastR', 'breastL'], off: [0.06, 0], height: 1.25 },
  ephraim_hold: { style: 'shoulder', hands: ['palmR'], worry: [44, 62], end: 'dropped', stoops: ['spine', 'chest'], off: [0, 0] },
  keziah_throttle: { style: 'throat', hands: PALMS, worry: [45, 66], end: 'dropped', stoops: ['spine', 'chest'], off: [0, -0.1], bows: 0.2 },
  keziah_yank: { style: 'shoulder', hands: ['palmL'], worry: [42, 56], end: 'flung', stoops: ['spine', 'chest'], bows: 0.26 },
  unnamable_engulf: { style: 'engulfed', hands: ['mawL', 'mawR'], worry: [46, 62], end: 'flung', on: [] },
  blackman_choke: { style: 'throat', hands: PALMS, worry: [46, 66], end: 'dropped', off: [0, -0.16] },
  blackman_seize: { style: 'throat', hands: PALMS, worry: [46, 66], end: 'dropped', off: [0, -0.16] },
  haunter_talon: { style: 'clasp', hands: ['fore', 'mouth'], worry: [46, 58], beside: 0.95, end: 'flung', on: [] },
  gorgon_coil: { style: 'wrapped', hands: ['knotL', 'knotR'], worry: [47, 61], end: 'dropped', on: ['ribsR', 'ribsL'], limb: [0, 8], arcs: -1 },
  lilith_embrace: { style: 'clasp', hands: CLAWS, worry: [45, 64], end: 'dropped', on: ['ribsR', 'ribsL'], limb: [2, 5] },
  shunned_elbow: { style: 'engulfed', hands: ['lapMid', 'knee'], worry: [50, 61], end: 'flung', on: [] },
  pit_reach: { style: 'wrapped', hands: ['tipLong'], worry: [42, 49], end: 'flung', on: ['waistL'], limb: [0, 5], off: [0, -0.19] },
  wilbur_hands: { style: 'borne', hands: CLAWS, worry: [49, 61], end: 'flung', limb: [2, 5] },
  dunwich_suck: { style: 'wrapped', hands: ['mawL0', 'mawR0'], worry: [50, 56], end: 'flung', limb: [1, 6] },
  whisperer_seize: { style: 'borne', hands: CLAWS, worry: [49, 63], end: 'dropped', limb: [1, 3] },
  martin_rope: { style: 'wrapped', hands: ['rope_end'], worry: [42, 50], end: 'flung', on: ['waistL'], limb: [0, 6], off: [0, -0.13], height: 1.25, arcs: 1 },
  hydra_clasp: { style: 'borne', hands: CLAWS, worry: [114, 148], end: 'flung', limb: [1, 5] },
  colossus_grasp: { style: 'pinned', hands: ['palmL'], worry: [88, 112], end: 'dropped', on: [] },
  shoggoth_engulf: { style: 'wrapped', hands: ['front', 'gullet'], worry: [48, 64], end: 'flung', on: [] },
  polyp_grip: { unseen: true, style: 'wrapped', hands: ['tipR0', 'tipL0', 'tipR1', 'tipL1', 'tipR2', 'tipL2'], worry: [48, 60], end: 'flung', on: ['shoulderL', 'shoulderR', 'ribsL', 'ribsR', null, null], limb: [0, 4], off: [0, -0.2] },
  rhan_suckers: { style: 'clasp', hands: ['clawfL', 'clawfR'], worry: [54, 65], end: 'dropped', limb: [1, 6] },
  cthulhu_seize: { style: 'borne', hands: ['claw1R', 'claw2R', 'claw3R', 'claw1L', 'claw2L', 'claw3L'], worry: [163, 183], end: 'flung', on: ['shoulderL', 'ribsL', 'thighL', 'shoulderR', 'ribsR', 'thighR'], limb: [0, 2] },
  nyar_grip: { style: 'borne', hands: ['palm0', 'palm1', 'palm2', 'tip0', 'tip1'], worry: [48, 64], end: 'flung', on: ['ribsR', 'ribsL', 'shoulderR', null, null], limb: [1, 3], off: [-0.1, -0.35] },
};
