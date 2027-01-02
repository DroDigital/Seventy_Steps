/**
 * No bigger than a good-sized rat, and never at rest; the bearded face is carried up and looks where it goes. He is a rat in all he does,
 * until he sits up: then he is a little man, and titters.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, cries, EAR_SOFT, HEAD_SOFT, TAIL_SOFT } from '../motionKinds';
import type { Motion, MotionStroke } from '../motionTypes';

/** Before he springs his face goes down to the floor and never leaves you, his rump goes up and treads, as a cat's does, and his tail lashes; then he sinks on his haunches. */
const GATHERS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [6, 0, 0], move: [0, 0.045, -0.06], hold: 0.4, to: 0.86 },
  { bones: /^hips$/, turn: [0, -5, 6], move: [0.06, 0, 0], beats: 2.5, to: 0.86 },
  { bones: /^spine$/, turn: [0, 11, -6], beats: 2.5, to: 0.86 },
  { bones: /^hips$/, turn: [-6, 0, 0], move: [0, -0.07, -0.1], hold: 0.1, from: 0.6 },
  { bones: /^(neck|head)$/, turn: [-7, 0, 0], hold: 0.55 },
  { bones: /^tail[1-4]$/, turn: [0, 17, 0], beats: 2.5, late: 0.05 },
];

/** He comes down into all four hands, the fore ones first, and his tail comes down after him. */
const LANDS: readonly MotionStroke[] = [
  { bones: /^chest$/, turn: [9, 0, 0], hold: 0.1, to: 0.7 },
  { bones: /^hips$/, turn: [-4, 0, 0], move: [0, -0.12, 0.05], hold: 0.1, from: 0.12 },
  { bones: /^(neck|head)$/, turn: [8, 0, 0], beats: 1, from: 0.08 },
  { bones: /^tail[1-3]$/, turn: [-14, 0, 0], beats: 1, late: 0.08 },
];

/** He lets go and drops off, twisting, and snatches at the air with his small hands. */
const DROPS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [0, 0, 30], beats: 1 },
  { bones: /^spine$/, turn: [0, 20, -12], beats: 1, from: 0.06 },
  { bones: /^chest$/, turn: [0, 14, -14], beats: 1, from: 0.1 },
  { bones: /^(arm|fore)L$/, turn: [32, 0, 0], side: 'own', beats: 2, late: 0.05 },
  { bones: /^(arm|fore)R$/, turn: [-32, 0, 0], side: 'own', beats: 2, late: 0.05 },
  { bones: /^(thigh|shin)L$/, turn: [-16, 0, 0], side: 'own', beats: 2, late: 0.05 },
  { bones: /^(thigh|shin)R$/, turn: [16, 0, 0], side: 'own', beats: 2, late: 0.05 },
];

/** He sits back on his haunches like a little man and titters: his jaw goes and all of him bobs with it, his bearded face laid to one side, his small hands hanging before him. */
const TITTERS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-23, 0, 0], move: [0, -0.02, -0.1], hold: 0.55 },
  { bones: /^hips$/, turn: [-6, 0, 0], move: [0, 0.03, 0], beats: 4 },
  { bones: /^spine$/, turn: [-9, 0, 0], hold: 0.55, from: 0.03 },
  { bones: /^(spine|chest)$/, turn: [0, 0, 7], beats: 2 },
  { bones: /^(neck|head)$/, turn: [5, 0, 13], hold: 0.55, from: 0.06 },
  { bones: /^head$/, turn: [7, 0, 0], beats: 4, from: 0.04 },
  { bones: /^jaw$/, turn: [14, 0, 0], hold: 0.6 },
  { bones: /^jaw$/, turn: [9, 0, 0], beats: 4 },
  { bones: /^tail1$/, turn: [22, 0, 0], hold: 0.55 },
  { bones: /^tail[1-4]$/, turn: [0, 15, 0], beats: 1.5, late: 0.07 },
];

/** He sits back with what he has bitten out of you, chews at it with his face bowed over his hands, and throws up his head to get it down. */
const CHEWS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-20, 0, 0], move: [0, -0.02, -0.1], hold: 0.55 },
  { bones: /^spine$/, turn: [-8, 0, 0], hold: 0.55, from: 0.03 },
  { bones: /^(neck|head)$/, turn: [24, 0, 0], hold: 0.4, to: 0.72 },
  { bones: /^(neck|head)$/, turn: [5, 0, 5], beats: 4, from: 0.08, to: 0.72 },
  { bones: /^jaw$/, turn: [13, 0, 0], beats: 5, to: 0.76 },
  { bones: /^(neck|head)$/, turn: [-17, 0, 0], hold: 0.2, from: 0.66 },
  { bones: /^jaw$/, turn: [18, 0, 0], hold: 0.1, from: 0.7, to: 0.94 },
  { bones: /^tail1$/, turn: [22, 0, 0], hold: 0.55 },
  { bones: /^tail[1-4]$/, turn: [0, 12, 0], beats: 1, late: 0.07 },
];

/** He dances from side to side before you, his face where it was and his rump going out past it, and laughs. */
const DANCES: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-5, -9, 9], move: [0.17, 0, -0.05], beats: 1.5 },
  { bones: /^hips$/, turn: [-6, 0, 0], move: [0, 0.03, 0], beats: 3 },
  { bones: /^spine$/, turn: [0, 13, -9], beats: 1.5, from: 0.04 },
  { bones: /^(neck|head)$/, turn: [-6, 0, 9], beats: 1.5, from: 0.08 },
  { bones: /^jaw$/, turn: [16, 0, 0], hold: 0.6 },
  { bones: /^tail[1-4]$/, turn: [0, -15, 0], beats: 1.5, late: 0.06 },
];

/** He has hold of it with his teeth, sets his small hands to the floor and wrenches at it, backward and from side to side; the next time he braces lower and worries it as a terrier does. */
const TUGS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-6, 0, 0], move: [0, -0.06, -0.24], hold: 0.3 },
  { bones: /^(chest|neck|head)$/, turn: [0, 17, 12], beats: 1, late: 0.03 },
  { bones: /^hips$/, turn: [0, -8, 0], move: [0.13, 0, 0], beats: 1 },
  { bones: /^tail[1-4]$/, turn: [0, 18, 0], beats: 1.5, late: 0.06 },
];
const WORRIES: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [9, 0, 0], move: [0, 0.06, -0.2], hold: 0.35 },
  { bones: /^(chest|neck|head)$/, turn: [0, -13, -15], beats: 2.5, late: 0.03 },
  { bones: /^hips$/, turn: [0, 0, 9], beats: 2.5, late: 0.06 },
  { bones: /^tail[1-4]$/, turn: [0, 20, 0], beats: 2.5, late: 0.06 },
];

/** He whisks round as he pulls up, his rump swinging out past him. */
const SKIDS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-6, -13, 8], move: [0.12, -0.06, 0.05], hold: 0.15 },
  { bones: /^spine$/, turn: [0, 18, -8], hold: 0.15, from: 0.05 },
  { bones: /^(neck|head)$/, turn: [-6, 8, 0], hold: 0.2, from: 0.05 },
  { bones: /^tail[1-4]$/, turn: [0, -20, 0], late: 0.08 },
];

/** He sits up like a little man, rubs his hands together and titters at you, his face laid first to one side and then to the other. */
const GLOATS: readonly MotionStroke[] = [
  { bones: /^chest$/, turn: [5, 0, 4], beats: 7 },
  { bones: /^hips$/, turn: [-4, 0, 0], move: [0, 0.035, 0], beats: 7 },
  { bones: /^(spine|chest)$/, turn: [0, 0, 8], beats: 1.5 },
  { bones: /^(neck|head)$/, turn: [0, 0, 15], beats: 1.5, from: 0.05 },
  { bones: /^jaw$/, turn: [10, 0, 0], beats: 7 },
  { bones: /^(fore|paw)L$/, turn: [18, 0, 0], side: 'own', beats: 5 },
  { bones: /^(fore|paw)R$/, turn: [-18, 0, 0], side: 'own', beats: 5 },
  { bones: /^tail[1-4]$/, turn: [0, 18, 0], beats: 2, late: 0.06 },
];

/** Flat on his belly, his hands slipping from under him as he scrabbles to have them there again; then he shakes his head clear. */
const SPRAWLS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [0, 10, 16], move: [0.2, -0.02, 0], beats: 1.5 },
  { bones: /^(spine|chest)$/, turn: [0, -14, -8], beats: 1.5, late: 0.06 },
  { bones: /^(neck|head)$/, turn: [-9, 0, 14], beats: 3.5, from: 0.3 },
  { bones: /^tail[1-4]$/, turn: [0, 20, 0], beats: 2, late: 0.06 },
];

/** On his back his small hands and feet go, quick at first and by turns, then slower, and a last time after they had seemed done. */
const KICKS: readonly MotionStroke[] = [
  ...(['L', 'R'] as const).flatMap((side, k): MotionStroke[] => [
    { bones: new RegExp(`^(arm|fore)${side}$`), turn: [k ? -28 : 28, 0, 0], side: 'own', beats: 4, late: 0.02, to: 0.56 },
    { bones: new RegExp(`^(thigh|shin)${side}$`), turn: [k ? 22 : -22, 0, 0], side: 'own', beats: 3.5, late: 0.02, from: 0.03, to: 0.62 },
    { bones: new RegExp(`^(arm|fore|shin)${side}$`), turn: [k ? -20 : 20, 0, 0], side: 'own', beats: 2, late: 0.03, from: 0.54, to: 0.8 },
  ]),
  { bones: /^hips$/, turn: [0, 0, 15], beats: 2, to: 0.62 },
  { bones: /^(spine|chest)$/, turn: [0, 11, 0], beats: 3, late: 0.03, to: 0.6 },
  { bones: /^(neck|head)$/, turn: [-8, 0, 14], beats: 3, to: 0.6 },
  { bones: /^jaw$/, turn: [18, 0, 0], beats: 3.5, to: 0.6 },
  { bones: /^(thigh|shin|arm)[LR]$/, turn: [17, 0, 0], late: 0.03, from: 0.83, hold: 0.1 },
  { bones: /^tail[1-4]$/, turn: [0, 20, 0], beats: 2, late: 0.05, to: 0.85 },
];

/** A snicker as he goes about, no more than his jaw and a shake of him. */
const SNICKERS: readonly MotionStroke[] = [
  { bones: /^jaw$/, turn: [14, 0, 0], hold: 0.6 },
  { bones: /^jaw$/, turn: [9, 0, 0], beats: 5 },
  { bones: /^chest$/, turn: [4, 0, 5], beats: 5 },
  { bones: /^(neck|head)$/, turn: [-6, 0, 11], hold: 0.6 },
  { bones: /^tail[1-4]$/, turn: [0, 15, 0], beats: 1.5, late: 0.07 },
];

/** A rat is never at rest: his face darts to one side, to the other and to the floor, stopping dead at each, his nose going all the while, and his weight goes from hand to hand under it. */
const DARTS: readonly MotionStroke[] = [
  { bones: /^(neck|head)$/, turn: [5, 17, 0], to: 0.32, hold: 0.45 },
  { bones: /^(neck|head)$/, turn: [-5, -16, 7], from: 0.3, to: 0.64, hold: 0.45 },
  { bones: /^(neck|head)$/, turn: [14, 5, -6], from: 0.62, hold: 0.35 },
  { bones: /^head$/, turn: [5, 0, 0], beats: 7 },
  { bones: /^(spine|chest)$/, turn: [0, 8, 0], beats: 1.5 },
  { bones: /^hips$/, turn: [0, 0, 4], move: [0.05, -0.02, 0], beats: 1.5, from: 0.06 },
];

export const MOTION: Motion = {
  ...BEAST,
  lies: /^tail\d/,
  skin: [{ of: /^(hips|spine)$/, not: /^thigh/, folds: 6 }], // (his belly hung half on his thighs: as both went back together it was drawn after them to the floor like an apron)
  steps: { turn: { hips: 0.85, chest: 0.85, feet: 0.85 }, stride: [0.7, 1.35], most: 76, about: 0.5, bounds: { past: 2.3, long: 0.92, at: 5.5, rise: 0.12, pitch: 10, arch: 17 } }, // (he runs the way he goes, his face to you; and at the pace he is carried he leaps along as a rat does)
  bends: [{ bones: /^tail[2-5]$/, most: 24 }],
  carriage: { hips: 8, chest: 6, list: 4, sway: 0.02, bob: 0.02, arms: 0, elbow: 0, arch: 12 },
  breath: { every: 2, chest: 3, shoulders: 1, belly: 2.4, winded: 1.2 },
  gaze: { chest: 0.12, yaw: 66, up: 50, down: 20, hz: 2.2 },
  waves: [{ bones: /^tail[1-4]$/, deg: 6, every: 2.4, late: 0.16, deeper: 1.15, still: 0.4 }],
  soft: [HEAD_SOFT, TAIL_SOFT, EAR_SOFT],
  adds: {
    jenkin_nip: [{ from: 7, to: 32, does: GATHERS }, { from: 40, to: 54, does: LANDS }, { from: 47, to: 82, does: TITTERS }],
    jenkin_hands: [{ from: 6, to: 24, does: GATHERS }, { from: 43, to: 66, does: DROPS }, { from: 61, to: 77, does: LANDS }, { from: 66, to: 90, does: DANCES }],
    jenkin_heart: [{ from: 2, to: 20, does: GATHERS }, { from: 35, to: 54, does: DROPS }, { from: 50, to: 63, does: LANDS }, { from: 54, to: 82, does: CHEWS }],
    jenkin_scurry: [{ from: 8, to: 36, does: GATHERS }, { from: 73, to: 92, does: SKIDS }, { from: 84, to: 120, does: TITTERS }],
    jenkin_gnaw: [{ from: 7, to: 30, does: GATHERS }],
    jenkin_gnaw_2: [{ from: 0, to: 17, does: TUGS }],
    jenkin_gnaw_3: [{ from: 0, to: 17, does: WORRIES }],
    phase: [{ from: 10, to: 60, does: GLOATS }],
    stagger: [{ from: 3, to: 26, does: SPRAWLS }, { from: 2, to: 24, does: [{ bones: /^hips$/, turn: [0, 0, 0], move: [0, 0.075, 0], hold: 0.4 }, { bones: /^(neck|head)$/, turn: [-17, 0, 0], hold: 0.55 }] }], // (down on his chin, and neither that nor his elbows through the floor)
    death: [{ from: 14, to: 78, does: KICKS }],
  },
  hurt: { // no blow takes a part of him: it takes him. He is thrown his own length, over on his side with his legs going, and is on them again squealing; and where he was struck shows in how he comes up
    guard: 0, looks: 0, slow: 2, back: 2, knock: { far: 1.15, hz: 0.72, damp: 0.9, tilt: 58, drop: -0.7 },
    own: [
      cries(26, 0.65),
      { over: 0.58, does: [ // (he writhes in the air to have the ground under him again, his hands snatching at nothing)
        { bones: /^(spine|chest|neck)$/, turn: [0, 19, 0], beats: 2, late: 0.05 },
        { bones: /^(arm|fore)L$/, turn: [30, 0, 0], side: 'own', beats: 3, late: 0.05 },
        { bones: /^(arm|fore)R$/, turn: [-30, 0, 0], side: 'own', beats: 3, late: 0.05 },
        { bones: /^tail[1-4]$/, turn: [0, 22, 12], beats: 2, late: 0.07 },
      ] },
      { not: /^(head|jaw|fore|hind)/, over: 1.3, does: [ // struck in the body he scrabbles for his feet, and crouches over it shivering with his nose to the place
        { bones: /^hips$/, turn: [0, -13, 9], move: [-0.08, -0.05, -0.06], hold: 0.4, from: 0.26 },
        { bones: /^(spine|chest)$/, turn: [4, 14, 0], hold: 0.4, from: 0.28 },
        { bones: /^(neck|head)$/, turn: [13, 20, 0], hold: 0.35, from: 0.32 },
        { bones: /^hips$/, turn: [0, 14, -8], move: [0.1, 0.03, 0], beats: 2, from: 0.24, to: 0.62 },
        { bones: /^(hips|chest)$/, turn: [2, 0, 5], beats: 7, from: 0.4, to: 0.95 },
      ] },
      { at: /^(head|jaw)$/, over: 1.3, does: [ // in the head: it goes over with him, backward from a blow in the face, and he comes up low, shaking it, his ears flat
        { bones: /^hips$/, turn: [-26, -24, 0], along: true, to: 0.34, hold: 0.15 },
        { bones: /^hips$/, turn: [5, 0, 0], along: true, move: [0, 0, -0.12], hold: 0.4, from: 0.26 },
        { bones: /^(neck|head)$/, turn: [15, 0, 0], hold: 0.45, from: 0.28 },
        { bones: /^(neck|head)$/, turn: [0, 9, 17], beats: 4, from: 0.3, to: 0.95 },
        { bones: /^ear/, turn: [-35, 0, 0], hold: 0.7 },
      ] },
      { at: /^fore/, over: 1.3, does: [ // in a hand: he is spun by it, comes down on that shoulder with his rump in the air, and limps on the other three with his face over it
        { bones: /^hips$/, turn: [0, 34, 0], to: 0.34, hold: 0.15 },
        { bones: /^hips$/, turn: [2, 0, -6], move: [-0.05, 0.09, 0.02], hold: 0.4, from: 0.26 },
        { bones: /^hips$/, turn: [5, 0, -6], move: [0, 0.03, 0], beats: 3, from: 0.36 },
        { bones: /^chest$/, turn: [0, 0, -9], hold: 0.4, from: 0.26 },
        { bones: /^(neck|head)$/, turn: [6, 15, 0], hold: 0.4, from: 0.3 },
        { bones: /^(neck|head)$/, turn: [5, 0, 5], beats: 5, from: 0.38, to: 0.95 },
        { bones: /^tail[1-2]$/, turn: [16, 0, 0], hold: 0.4, from: 0.26 },
      ] },
      { at: /^hind/, over: 1.3, does: [ // in a foot: his rump is swept from under him, and he sits down on that side, his hands set before him, and drags it, looking round at it
        { bones: /^hips$/, turn: [0, -34, 0], to: 0.34, hold: 0.15 },
        { bones: /^hips$/, turn: [-13, -12, -10], move: [0.07, -0.04, -0.05], hold: 0.4, from: 0.26 },
        { bones: /^hips$/, turn: [-6, 5, -7], move: [0, 0.03, 0.03], beats: 3, from: 0.38 },
        { bones: /^(spine|chest)$/, turn: [-3, 15, 0], hold: 0.4, from: 0.3 },
        { bones: /^(neck|head)$/, turn: [5, 22, 0], hold: 0.35, from: 0.33 },
        { bones: /^tail1$/, turn: [20, 0, 0], hold: 0.4, from: 0.26 },
      ] },
    ],
  },
  habits: [ // His face darts about after your scent. The tail whisks. He titters, with his bearded face on one side. He snuffs at you.
    { every: [0.6, 2.4], over: 3, does: DARTS },
    { every: [2, 4.5], over: 1.9, does: [{ bones: /^tail[1-4]$/, turn: [0, 24, 0], beats: 2, late: 0.06 }] },
    { every: [4, 8], over: 2.3, does: SNICKERS },
    { every: [4, 9], over: 1.6, does: [{ bones: /^(neck|head)$/, turn: [-9, 0, 0], hold: 0.55 }, { bones: /^head$/, turn: [6, 0, 0], beats: 4, from: 0.12 }, { bones: /^ear/, turn: [0, 0, 20], side: 'pair', beats: 2 }] },
  ],
};
