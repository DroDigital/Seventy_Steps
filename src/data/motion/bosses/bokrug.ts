/**
 * The water lizard: on its belly at first, then high on its forelegs, the weight going from side to side and the long tail after it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, HEAD_SOFT } from '../motionKinds';
import { legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionStroke } from '../motionTypes';

const NONE = [0, 0, 0] as const;
const HEAD = /^(neck|nape|head)$/;
const TAIL = /^tail[1-5]$/;
const FIN = /^fin\d+$/;
const JAW = /^jaw$/;

/** Its throat works, as a newt's does that breathes through it. */
const GULPS: readonly MotionStroke[] = [
  shaped({ pouch: 0.5 }, { beats: 4 }),
  { bones: JAW, turn: [2.5, 0, 0], beats: 4 },
];

/** It swallows: its eyes are drawn down into its head to push it down, and its chin goes down with it. */
const SWALLOWS: readonly MotionStroke[] = [
  shaped({ eyes: 0.9 }, { hold: 0.35, to: 0.7 }),
  shaped({ pouch: 0.7 }, { hold: 0.15, from: 0.25 }),
  { bones: HEAD, turn: [3.5, 0, 0], hold: 0.25, late: 0.05 },
];

/** The breath goes into the flanks of it, and the whole back rises with that. */
const HEAVES: readonly MotionStroke[] = [
  shaped({ breath: 0.8 }, { beats: 1 }),
  { bones: /^chest$/, turn: [-2.5, 0, 0], beats: 1 },
  { bones: /^spine$/, turn: [1.5, 0, 0], beats: 1, from: 0.03 },
  { bones: FIN, turn: [3, 0, 0], beats: 1, from: 0.06 },
];

/** Its head flung up and back with the jaws at the sky, against the look that would hold it on you. */
const BAYS = (deg: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HEAD, turn: [-deg, 0, 0], hold: 0.45, ...more });

/** How it takes a wound: its jaws part at once, its spine bends like a bow about the place, and the tail comes round after whatever did it. `rise`: how far it heaves its trunk up over a wound there (a share of the height). */
const struck = (rise: number): NonNullable<Motion['hurt']> => ({
  guard: 0, draws: 0.6, looks: 0.55, slow: 0.72, clip: 0.4, give: 1.15,
  own: [
    { at: /^head$/, not: /^jaws$/, over: 1.15, does: [ // struck in the head it draws in its eyes as a frog does, throws up its muzzle and blows out its throat
      shaped({ eyes: 1 }, { to: 0.6, hold: 0.55 }),
      { bones: HEAD, turn: [-9, 0, 0], hold: 0.4 },
      { bones: HEAD, turn: [0, 6, 6], beats: 2, from: 0.3 },
      { bones: JAW, turn: [22, 0, 0], from: 0.12, hold: 0.4 },
      shaped({ pouch: 0.8 }, { from: 0.1, hold: 0.4 }),
    ] },
    { at: /^jaws$/, over: 1.1, does: [ // struck in the jaws it claps them, and worries at the air with them
      { bones: JAW, turn: [26, 0, 0], to: 0.34, hold: 0.15 },
      { bones: JAW, turn: [22, 0, 0], from: 0.36, to: 0.62, hold: 0.1 },
      { bones: JAW, turn: [15, 0, 0], from: 0.62, to: 0.86, hold: 0.1 },
      { bones: HEAD, turn: [4, 0, 0], hold: 0.5 },
      { bones: HEAD, turn: [0, 14, 8], beats: 2.5, from: 0.08, late: 0.02 },
      { bones: /^(spine|chest)$/, turn: [0, -5, 0], beats: 2.5, from: 0.12 },
    ] },
    { at: /^belly$/, over: 1.2, does: [ // struck in the trunk it heaves that up off the ground and stands as high as it can over the place, hissing, the sail up
      { bones: /^hips$/, turn: [-4, 0, 0], move: [0, rise, -0.02], hold: 0.45 },
      { bones: /^tail1$/, turn: [4.5, 0, 0], hold: 0.45 }, // (the tail stays where it lies)
      { bones: /^chest$/, turn: [-200 * rise, 0, 0], hold: 0.45, from: 0.03 },
      { bones: /^(spine|chest)$/, turn: [0, 5, 2], hold: 0.45, from: 0.03 },
      { bones: HEAD, turn: [5, 0, 0], hold: 0.45, from: 0.06 },
      { bones: JAW, turn: [19, 0, 0], hold: 0.4, from: 0.14 },
      { bones: FIN, turn: [22, 0, 0], hold: 0.45, from: 0.05 },
      shaped({ breath: 1 }, { hold: 0.4 }),
    ] },
    { at: /^foreleg[LR]$/, over: 1.1, does: [ // that shoulder goes down under it, its chin with it
      { bones: /^hips$/, turn: [3, 0, -3], move: [0.045, -0.025, 0.02], hold: 0.45 },
      { bones: /^chest$/, turn: [3, 0, -16], hold: 0.45 },
      { bones: HEAD, turn: [0, -6, -5], hold: 0.45, from: 0.06 }, // (and turned away from it)
      { bones: JAW, turn: [9, 0, 0], hold: 0.3, from: 0.12 },
      shaped({ eyes: 0.8 }, { to: 0.7, hold: 0.5 }),
    ] },
    { at: /^forefoot[LR]$/, over: 1, does: [ // it starts back off that foot, its head up and away
      { bones: /^hips$/, turn: [-6, 0, 3], move: [-0.03, 0, -0.07], hold: 0.35 },
      { bones: /^tail1$/, turn: [7, 0, 0], hold: 0.35 },
      { bones: /^chest$/, turn: [-10, -5, 8], hold: 0.35, from: 0.02 },
      { bones: HEAD, turn: [-7, -4, 0], hold: 0.35, from: 0.05 },
      { bones: JAW, turn: [16, 0, 0], hold: 0.35, from: 0.12 },
    ] },
    { at: /^hind[LR]$/, over: 1.2, does: [ // the haunch goes down, and its head comes right round over that shoulder with the jaws wide
      { bones: /^hips$/, turn: [-9, 0, -12], move: [-0.03, -0.06, 0], hold: 0.45 },
      { bones: /^tail1$/, turn: [9, 0, 0], hold: 0.45 },
      { bones: /^(spine|chest)$/, turn: [-5, 10, 0], hold: 0.45, from: 0.05 },
      { bones: HEAD, turn: [-4, 8.5, 0], hold: 0.4, from: 0.1 },
      { bones: JAW, turn: [24, 0, 0], hold: 0.35, from: 0.2 },
    ] },
    { at: /^tail$/, over: 1.2, does: [ // it is off its haunches and forward, and looks back along itself
      { bones: /^hips$/, turn: [3, 0, 0], move: [0, 0.03, 0.08], hold: 0.35 },
      { bones: /^tail[1-3]$/, turn: [-4, 0, 0], hold: 0.35, from: 0.04 }, // (drawn in low behind it, not thrown up over its back)
      { bones: /^(spine|chest)$/, turn: [0, 8, 0], hold: 0.4, from: 0.06 },
      { bones: HEAD, turn: [-3, 8, 5], hold: 0.35, from: 0.1 },
      { bones: JAW, turn: [16, 0, 0], hold: 0.3, from: 0.22 },
    ] },
    { at: /^fin$/, over: 1.15, does: [ // its back goes flat from under the blade, its chin to the ground and its eyes in; the sail claps down along it and shivers
      { bones: /^hips$/, turn: [3, 0, 0], move: [0, -0.05, 0], hold: 0.45 },
      { bones: /^chest$/, turn: [-3, 0, 0], hold: 0.45 },
      { bones: HEAD, turn: [3.5, 0, 0], hold: 0.45, from: 0.03 },
      { bones: FIN, turn: [-24, 0, 0], to: 0.8, hold: 0.45 },
      { bones: FIN, turn: [0, 0, 9], beats: 5, from: 0.12 },
      shaped({ eyes: 1 }, { hold: 0.45 }),
    ] },
    { not: /^(tail|fin)$/, over: 1.2, does: [{ bones: TAIL, turn: [0, -11, 0], hold: 0.1, late: 0.07 }] },
    { not: /^(fin|belly)$/, over: 0.9, does: [{ bones: FIN, turn: [20, 0, 0], beats: 3 }] },
    { not: /^(fin|tail)$/, over: 0.4, does: [{ bones: /^(spine|chest)$/, turn: [-3, 7, 3], along: true, hold: 0 }] }, // (it starts, before it knows what it is)
  ],
});

export const MOTION: Motion = {
  ...BEAST,
  lies: /^tail\d/,
  belly: { of: /^(hips|spine|chest)$/, clear: 0.02 }, // he waits on it, and heaves it off the ground to go, as a crocodile does
  bends: [{ bones: /^tail[6-8]$/, most: 20 }], // (it is as thick as a man to its very end, and no whip)
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck', 'nape'], head: 'head', legs: [...legs('hand*', 'arm*', 'paw*'), ...legs('foot*', 'thigh*', 'foot*')] },
  carriage: { hips: 8, chest: 6, list: 4, sway: 0.018, bob: 0.012, arms: 0, elbow: 0, arch: 6 },
  breath: { every: 3.4, chest: 2.6, shoulders: 0, belly: 2.2, winded: 1.2 },
  shift: { every: [2.5, 6], over: 1.6, far: 0.03, list: 3.2, turn: 2.6 },
  gaze: { chest: 0.1, yaw: 60, up: 34, down: 34, hz: 1.3, throws: 1 },
  waves: [
    { bones: TAIL, deg: 4.6, every: 4, late: 0.13, deeper: 1.12, axes: [1, 0.1] },
    { bones: FIN, deg: 2.4, every: 3, late: 0.07 },
  ],
  swells: [{ bones: /^(spine|chest|neck)$/, much: 0.045, every: 3.4, late: 0.18 }],
  soft: [HEAD_SOFT, { bones: /^tail\d$/, hz: 1.7, damp: 0.56, share: 0.25, most: 10 }], // (a tail of that weight comes late, and swings past but once)
  adds: {
    idle: [{ from: 0, to: 300, round: true, does: HEAVES }],
    'idle@1': [{ from: 0, to: 260, round: true, does: HEAVES }],
    'bokrug_jaws@1': [{ from: 6, to: 54, does: [BAYS(8), { bones: JAW, turn: [9, 0, 0], hold: 0.5, from: 0.15 }] }], // drawn back over its shoulder with the jaws wide
    bokrug_flood: [{ from: 28, to: 88, does: [BAYS(8), shaped({ pouch: 0.5 }, { beats: 3, from: 0.2 }), { bones: JAW, turn: [5, 0, 0], beats: 3, from: 0.2 }] }], // reared up, its throat fills to the sky
    'bokrug_flood@1': [{ from: 42, to: 90, does: [BAYS(8), shaped({ pouch: 0.5 }, { beats: 3, from: 0.2 }), { bones: JAW, turn: [5, 0, 0], beats: 3, from: 0.2 }] }],
    bokrug_lunge: [{ from: 14, to: 82, does: [ // laid flat, its rump works from side to side as a cat's does, and the tail end with it
      { bones: /^hips$/, turn: [0, 5, 4], move: [0.025, 0, 0], beats: 3 },
      { bones: /^(spine|chest)$/, turn: [0, -3.5, -2], beats: 3 },
      { bones: TAIL, turn: [0, 6, 0], beats: 3, late: 0.04, to: 0.8 },
    ] }, { from: 46, to: 85, does: [ // then all of the fore part is drawn back into the shoulders, and held
      { bones: /^hips$/, turn: [-3, 0, 0], move: [0, -0.01, -0.13], hold: 0.5 }, { bones: /^chest$/, turn: [-8, 0, 0], hold: 0.5 }, { bones: /^(neck|nape)$/, turn: [-11, 0, 0], hold: 0.5 }, { bones: /^head$/, turn: [17, 0, 0], hold: 0.5 },
      { bones: FIN, turn: [-14, 0, 0], hold: 0.5 },
    ] }, { from: 82, to: 142, loose: true, does: [ // and let go from behind, the neck at its full length and the jaws wide
      { bones: /^hips$/, turn: [3, 0, 0], move: [0, 0.01, 0.09], hold: 0.4 }, { bones: /^(neck|nape)$/, turn: [5, 0, 0], hold: 0.35 }, { bones: /^head$/, turn: [-15, 0, 0], hold: 0.35 }, { bones: JAW, turn: [21, 0, 0], to: 0.7, hold: 0.4 }, { bones: FIN, turn: [16, 0, 0], hold: 0.3 },
    ] }],
    bokrug_mire: [
      { from: 0, to: 44, does: [{ bones: /^hips$/, turn: [-7, 0, 0], move: [0, 0.01, -0.06], hold: 0.4 }, { bones: /^tail1$/, turn: [7, 0, 0], hold: 0.4 }, { bones: /^chest$/, turn: [-9, 0, 0], hold: 0.4 }, { bones: HEAD, turn: [-5, 0, 0], from: 0.1, hold: 0.35 }] }, // reared back off its forefeet...
      { from: 42, to: 82, loose: true, does: [ // ...and its chin and its whole breast driven into the mud, and worked about there
        { bones: /^hips$/, turn: [4, 0, 0], move: [0, -0.045, 0.05], hold: 0.35 }, { bones: /^chest$/, turn: [7, 0, 0], hold: 0.35 },
        { bones: HEAD, turn: [5, 0, 0], hold: 0.35 }, { bones: HEAD, turn: [0, 6, 5], beats: 2.5, from: 0.15 }, { bones: FIN, turn: [13, 0, 0], beats: 2, late: 0.03 },
      ] },
    ],
    bokrug_doom: [{ from: 28, to: 91, loose: true, does: [ // as long as it draws it is pressed down and down, its throat going and the sail of it shaken like a leaf
      { bones: /^hips$/, turn: NONE, move: [0, -0.07, 0], hold: 0.3, to: 1 }, { bones: /^chest$/, turn: [5, 0, 0], hold: 0.3 },
      { bones: HEAD, turn: [-3.5, 0, 0], hold: 0.4 }, { bones: HEAD, turn: [0, 5, 3], beats: 2 }, { bones: JAW, turn: [10, 0, 0], beats: 4, hold: 0.7 },
      shaped({ pouch: 0.9 }, { beats: 4, hold: 0.7 }), { bones: FIN, turn: [0, 0, 11], beats: 9, late: 0.015, hold: 0.7 },
    ] }],
    stagger: [{ from: 3, to: 34, does: [ // it reels on its short legs, and the head swings after
      { bones: /^hips$/, turn: [0, 4, 7], move: [0.03, -0.02, -0.02], hold: 0.2 },
      { bones: /^(spine|chest)$/, turn: [0, 5, -4], beats: 1 },
      { bones: HEAD, turn: [3, 7, 7], beats: 1.5, late: 0.04, to: 0.9 },
      shaped({ eyes: 1 }, { hold: 0.4 }),
    ] }],
    phase: [
      { from: 0, to: 62, does: [ // its back goes up like a cat's, the head is drawn down between the forelegs, and the sail starts and starts again
        { bones: /^hips$/, turn: [7, 0, 0], move: [0, 0.07, 0.03], hold: 0.45 }, { bones: /^chest$/, turn: [9, 0, 0], hold: 0.45 }, { bones: HEAD, turn: [7, 0, 0], from: 0.08, hold: 0.45 },
        { bones: /^tail[1-5]$/, turn: [-3.5, 0, 0], hold: 0.45 }, { bones: FIN, turn: [17, 0, 0], beats: 4, late: 0.02 }, shaped({ eyes: 1 }, { from: 0.1, hold: 0.45 }),
      ] },
      { from: 14, to: 66, does: [ // it strains in the stone of it, harder and harder, and nothing gives yet
        shaped({ breath: 1 }, { beats: 3 }),
        { bones: /^hips$/, turn: [0, 0, 2], move: [0, 0.012, 0], beats: 3 },
        { bones: /^(spine|chest)$/, turn: [-2.5, 2, 0], beats: 3, from: 0.04 },
        { bones: HEAD, turn: [2.5, 0, 0], beats: 3, from: 0.08 },
        { bones: FIN, turn: [0, 0, 4], beats: 9, from: 0.2 },
      ] },
      { from: 62, to: 124, does: [BAYS(6), { bones: HEAD, turn: [0, 4, 5], beats: 2, from: 0.2, late: 0.03 }] }, // the call, at the sky
    ],
    arrive: [
      { from: 12, to: 186, does: [ // an image that lies on its chin in the mud, and not one thing of it stirs yet but the sail, towards the end
        { bones: HEAD, turn: [5.5, 0, 0], hold: 0.62 }, { bones: /^hips$/, turn: [2, 0, 0], move: [0, -0.02, 0], hold: 0.62 },
        { bones: /^tail[1-8]$/, turn: [-2.6, 0, 0], hold: 0.62 },
        { bones: FIN, turn: [9, 0, 0], beats: 3, from: 0.62, late: 0.02 },
      ] },
      { from: 196, to: 304, does: [BAYS(5.5, { late: 0.03 }), { bones: HEAD, turn: [0, 4, 0], beats: 1, from: 0.2 }] },
    ],
    death: [ // the head goes over, the jaw falls open and the eyes go in; what breath there was goes out of the flanks
      { from: 40, to: 330, does: [ // (the one foreleg goes from under it, then the other, and it is down on its breast and over on that side, flat to the tip of the tail; the sail lies down last)
        { bones: /^hips$/, turn: [-3, 0, 15], move: [0.02, -0.085, 0], hold: 0.86 },
        { bones: /^chest$/, turn: [3, 0, 7], hold: 0.86 }, { bones: HEAD, turn: [2, 0, 0], hold: 0.86, from: 0.02 },
        { bones: /^armL$/, turn: [-16, 0, 27], side: 'own', hold: 0.88 }, { bones: /^armR$/, turn: [-16, 0, -27], side: 'own', hold: 0.88, from: 0.035 },
        { bones: /^tail[1-8]$/, turn: [-4.5, 0, 0], hold: 0.86, from: 0.03 }, { bones: FIN, turn: [-20, 0, 7], hold: 0.8, from: 0.07 },
      ] },
      { from: 46, to: 330, does: [
        { bones: HEAD, turn: [-1, 4, 8], hold: 0.86 },
        { bones: /^chest$/, turn: [1, 0, 4], hold: 0.86 },
        { bones: JAW, turn: [9, 0, 0], hold: 0.86, from: 0.03 },
        shaped({ eyes: 1 }, { hold: 0.86, from: 0.05 }),
        shaped({ breath: -1 }, { hold: 0.86 }),
        { bones: FIN, turn: [-6, 0, 0], hold: 0.86, from: 0.02 },
      ] },
    ],
  },
  hurt: struck(0.036),
  later: [{ from: 1, hurt: struck(0.01) }], // (woken, it stands as high as its legs go already)
  habits: [ // Its throat works; it swallows; it gapes as a crocodile does; the sail goes up; the tail is drawn round; the head is cast from side to side.
    { every: [1, 2.5], over: 1.3, does: GULPS },
    { every: [6, 11], over: 0.9, does: SWALLOWS },
    { every: [5, 9], over: 1.8, does: [{ bones: JAW, turn: [21, 0, 0], hold: 0.45 }, { bones: HEAD, turn: [-5, 0, 0], hold: 0.4 }, { bones: FIN, turn: [14, 0, 0], hold: 0.4, from: 0.1 }] },
    { every: [3, 7], over: 1.8, does: [{ bones: TAIL, turn: [0, 9, 0], beats: 1, late: 0.08 }] },
    { every: [5, 10], over: 2, does: [{ bones: HEAD, turn: [2, 8, 0], beats: 1.5, late: 0.06 }] },
  ],
};
