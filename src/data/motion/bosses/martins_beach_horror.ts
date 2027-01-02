/**
 * Reared on its forelegs, a slow breath drawn through the gills; it does not walk, it heaves itself up the sand. The infant of a thing
 * fifty feet long and out of its water: all of it is weight, and it does with its mouth, its gills and the bend of its back what others
 * do with their hands. It has the rope in its teeth.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { legs } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HEAD = /^head$/;
const JAW = /^jaw$/;
const GILLS = /^gill[LR]$/;
const FORE = /^spine1$/;
const REAR = /^spine[2-6]$/;
const ALL = /^root$/;

/** Its head turned, and the rope that hangs from between its teeth left to hang: a stroke for each. */
const bowed = (turn: MotionStroke['turn'], more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  { bones: HEAD, turn, ...more },
  { bones: /^rope1$/, turn: [-0.85 * turn[0], 0, -0.85 * turn[2]], ...more },
];

/** The hawser hangs from its mouth to the sand and goes on over that, not under it. */
const LAID: readonly MotionStroke[] = [
  { bones: /^rope2$/, turn: [-22, 0, 0], hold: 1 },
  { bones: /^rope3$/, turn: [-14, 0, 0], hold: 1 },
  { bones: /^rope4$/, turn: [10, 0, 0], hold: 1 },
  { bones: /^rope5$/, turn: [10, 0, 0], hold: 1 },
  { bones: /^rope6$/, turn: [8, 0, 0], hold: 1 },
];

export const MOTION: Motion = {
  ...BEAST,
  skin: [{ of: /^foot/, not: /^spine/ }],
  rig: { hips: 'root', trunk: ['spine1'], head: 'head', legs: legs('foot*', 'foreleg*', 'foot*'), rides: /^rope1$/, sits: [{ bones: /^rope1$/, by: [0, -0.05, -0.1] }] },
  lies: /^rope[3-6]$/, // (the hawser hangs from between its teeth to the sand, and goes on over that)
  limp: { of: /^rope[2-6]$/, but: /^martin_(rope|sweep|spray)/ }, // (and it is six metres of wet rope: but where it is thrown, it stands up off the sand nowhere)
  plunges: REAR, // (it stands on its forelegs and on the length of it, that goes down into the sand behind)
  steps: { turn: { hips: 0.3, chest: 0.1, feet: 0.45 }, stride: [0.75, 1.25], lift: 0.06 },
  carriage: { hips: 3, chest: 5, list: 5, sway: 0.022, bob: 0.016, arms: 0, elbow: 0 },
  breath: { every: 3.4, chest: 2.8, shoulders: 0, belly: 0.8, winded: 1 },
  shift: { every: [2.4, 5], over: 1.6, far: 0.03, list: 4.5, turn: 2.6 },
  gaze: { chest: 0.12, yaw: 48, up: 22, down: 42, hz: 1, plumb: /^rope/ },
  waves: [
    { bones: REAR, deg: 2.6, every: 4.2, late: 0.15, deeper: 1.1, axes: [1, 0.15] },
    { bones: /^rope[1-3]$/, deg: 2, every: 3, late: 0.15 },
  ],
  swells: [
    { bones: GILLS, much: 0.2, every: 3.4, late: 0 },
    { bones: /^(spine[1-3]|root)$/, much: 0.035, every: 3.4, late: 0.12, tall: 0.4 },
  ],
  soft: [
    { bones: HEAD, hz: 1.8, damp: 0.48, share: 0.25, most: 8 },
    { bones: JAW, hz: 2.6, damp: 0.42, share: 0.3, most: 7 },
    { bones: /^spine[3-6]$/, hz: 1.5, damp: 0.36, share: 0.25, most: 9 },
    { bones: /^rope[2-4]$/, hz: 2.2, damp: 0.42, share: 0.25, most: 12 },
  ],
  hurt: {
    guard: 0, looks: 0.35, slow: 0.72, clip: 0.2, give: 1.5,
    knock: { far: 0.025, hz: 1.7, damp: 0.75, tilt: 1.7 },
    own: [
      // The jaw is beaten wide open, and it shakes its head to have it back.
      { at: JAW, over: 1.7, does: [
        { bones: JAW, turn: [24, 0, 0], to: 0.42, hold: 0.4 },
        { bones: JAW, turn: [-20, 0, 0], from: 0.42, to: 0.7, hold: 0.2 },
        ...bowed([-15, 0, 0], { along: true, to: 0.42, hold: 0.35 }),
        ...bowed([0, 17, 10], { beats: 2, from: 0.34, to: 1 }),
        { bones: FORE, turn: [0, 5, 0], beats: 2, from: 0.31, to: 0.97 },
        { bones: FORE, turn: [-7, 0, 0], along: true, to: 0.5, hold: 0.35 },
        { bones: ALL, turn: [0, 0, 0], move: [0, 0.012, -0.05], along: true, to: 0.55, hold: 0.35 },
      ] },
      // The skull: it has the one eye. Its mouth claps to, the brow goes down and away between its shoulders, and stays there.
      { at: HEAD, not: /^(jaw|rope|gill)/, over: 1.7, does: [
        ...bowed([-16, 0, 0], { along: true, to: 0.22, hold: 0.2 }),
        { bones: JAW, turn: [-22, 0, 0], to: 0.76, hold: 0.6 },
        ...bowed([15, -12, 20], { from: 0.1, to: 0.95, hold: 0.45 }),
        { bones: FORE, turn: [-6, 0, 0], along: true, to: 0.8, hold: 0.45 },
        { bones: ALL, turn: [0, 0, 0], move: [0, -0.014, -0.05], along: true, to: 0.85, hold: 0.45 },
      ] },
      // The breast: it goes up off it with a bellow, both gills standing out, and comes down on its forelegs again.
      { at: /^fore$/, over: 1.8, does: [
        { bones: ALL, turn: [-5, 0, 0], move: [0, 0.034, 0], to: 0.6, hold: 0.35 },
        { bones: ALL, turn: [3, 0, 0], move: [0, -0.03, 0], from: 0.5, to: 1, hold: 0.2 },
        { bones: FORE, turn: [-9, 0, 0], to: 0.6, hold: 0.4 },
        ...bowed([-19, 0, 0], { from: 0.04, to: 0.62, hold: 0.45 }),
        ...bowed([10, 0, 0], { from: 0.56, to: 1, hold: 0.2 }),
        { bones: JAW, turn: [16, 0, 0], from: 0.04, to: 0.6, hold: 0.5 },
        { bones: /^rope[3-5]$/, turn: [16, 0, 0], from: 0.04, to: 0.8, hold: 0.5 },
        { bones: GILLS, turn: [0, 24, 0], side: 'pair', to: 0.85, hold: 0.5 },
      ] },
      // The length of it: a fish on a deck. It is bent away from the place like a bow, and then it lashes, and the head comes round to see.
      { at: /^trunk$/, not: /^(fore|gill[LR])$/, over: 1.8, does: [
        { bones: FORE, turn: [0, 9, 0], to: 0.62, hold: 0.45 },
        ...bowed([0, 14, -8], { from: 0.06, to: 0.78, hold: 0.5 }),
        { bones: REAR, turn: [0, -9, 0], to: 0.42, hold: 0.3, late: 0.03 },
        { bones: REAR, turn: [0, 10, 0], beats: 1.5, from: 0.3, to: 0.84, late: 0.04 },
        { bones: ALL, turn: [0, 0, 6], move: [-0.03, -0.012, 0], to: 0.75, hold: 0.45 },
      ] },
      // A gill, and it cannot breathe: that side of its neck is shut down over the slit, and the slit flutters.
      { at: /^gill[LR]$/, over: 1.8, does: [
        { bones: GILLS, turn: [0, -16, 0], to: 0.5, hold: 0.55 },
        { bones: GILLS, turn: [0, 26, 0], beats: 5, from: 0.3, to: 1 },
        ...bowed([3, 6, -20], { from: 0.03, to: 0.85, hold: 0.5 }),
        { bones: FORE, turn: [0, 5, -7], to: 0.8, hold: 0.5 },
        { bones: ALL, turn: [0, 0, 3], move: [-0.02, -0.02, 0], to: 0.8, hold: 0.45 },
        { bones: JAW, turn: [13, 0, 0], beats: 3, from: 0.3, to: 0.95 },
      ] },
      // A foreleg gives under all that weight: it goes down on that shoulder, its head flung up for its balance, and heaves itself off it.
      { at: /^foreleg[LR]$/, over: 1.8, does: [
        { bones: ALL, turn: [3, 5, -9], move: [0.03, -0.075, 0.01], to: 0.8, hold: 0.45 },
        ...bowed([-14, -6, 14], { from: 0.04, to: 0.7, hold: 0.4 }),
        { bones: JAW, turn: [12, 0, 0], from: 0.05, to: 0.55, hold: 0.4 },
        { bones: REAR, turn: [0, 6, 0], beats: 1, from: 0.2, to: 0.9, late: 0.04 },
      ] },
      // A foot: snatched from under it, the weight thrown over to the other, and the eye goes down to it.
      { at: /^foot[LR]$/, over: 1.7, does: [
        { bones: ALL, turn: [0, -4, 8], move: [-0.055, 0.03, -0.02], to: 0.8, hold: 0.5 },
        ...bowed([5, 22, -9], { from: 0.1, to: 0.9, hold: 0.5 }),
        { bones: JAW, turn: [-16, 0, 0], to: 0.7, hold: 0.5 },
      ] },
      // The rope: it has that in its teeth. Its head is hauled down by it; it bites, and hauls back.
      { at: /^rope$/, over: 1.5, does: [
        { bones: JAW, turn: [-24, 0, 0], to: 0.85, hold: 0.7 },
        ...bowed([9, 0, 0], { to: 0.4, hold: 0.25 }),
        { bones: ALL, turn: [2, 0, 0], move: [0, 0, 0.05], to: 0.42, hold: 0.25 },
        ...bowed([-17, 0, 0], { from: 0.34, to: 0.95, hold: 0.35 }),
        ...bowed([0, 11, 5], { beats: 1.5, from: 0.42, to: 1 }),
        { bones: ALL, turn: [-2, 0, 0], move: [0, 0.01, -0.04], from: 0.36, to: 0.95, hold: 0.35 },
      ] },
    ],
  },
  habits: [
    // It heaves itself up off the sand for a breath, the gills standing out, and the weight of it comes down again.
    { every: [2, 4.5], over: 2.4, does: [
      { bones: ALL, turn: [-3, 0, 0], move: [0, 0.035, -0.01], to: 0.56, hold: 0.3 },
      { bones: ALL, turn: [2, 0, 0], move: [0, -0.024, 0.008], from: 0.5, to: 1, hold: 0.25 },
      { bones: FORE, turn: [-4, 0, 0], from: 0.03, to: 0.6, hold: 0.35 },
      { bones: GILLS, turn: [0, 24, 0], side: 'pair', from: 0.1, to: 0.62, hold: 0.45 },
      { bones: JAW, turn: [11, 0, 0], from: 0.12, to: 0.66, hold: 0.35 },
      ...bowed([8, 0, 0], { from: 0.55, to: 1, hold: 0.3 }),
    ] },
    // It hangs over on the one foreleg and lays its head to the side: the one eye has to be turned to a thing to see it.
    { every: [3, 6], over: 2.8, does: [
      { bones: ALL, turn: [0, 0, -4], move: [0.035, -0.01, 0], hold: 0.45 },
      ...bowed([4, 7, 15], { from: 0.08, to: 0.96, hold: 0.5 }),
    ] },
    // It works its jaws on the rope.
    { every: [5, 10], over: 1.9, does: [
      { bones: JAW, turn: [-15, 0, 0], beats: 3 },
      ...bowed([7, 0, 0], { hold: 0.4 }),
      ...bowed([0, 7, 6], { beats: 1.5, from: 0.05 }),
    ] },
    // A bend runs away down the length of it.
    { every: [3, 7], over: 2.2, does: [{ bones: REAR, turn: [0, 7, 0], beats: 1, late: 0.09 }] },
  ],
  adds: {
    idle: [{ from: 0, to: 480, round: true, does: LAID }],
    walk: [{ from: 0, to: 60, round: true, does: LAID }],
    run: [{ from: 0, to: 60, round: true, does: LAID }],
    turn: [{ from: 0, to: 60, round: true, does: LAID }],
    // The eye: the mouth shuts by and by, the gills stop, and there is nothing of it left but that.
    martin_eye: [{ from: 6, to: 111, does: [
      { bones: JAW, turn: [-22, 0, 0], to: 0.86, hold: 0.55 },
      { bones: ALL, turn: [-2, 0, 0], move: [0, 0.03, 0.02], from: 0.02, to: 0.9, hold: 0.5 },
      ...bowed([0, 0, 13], { from: 0.15, to: 0.92, hold: 0.4 }),
      { bones: GILLS, turn: [0, 24, 0], side: 'pair', from: 0.66, to: 1, beats: 2 },
    ] }],
    // It hauls the rope up, looses it, and worries it like a dog.
    martin_rope: [
      { from: 2, to: 34, does: [...bowed([-9, 0, 0], { hold: 0.3 }), { bones: ALL, turn: [-2, 0, 0], move: [0, 0.015, -0.035], hold: 0.3 }] },
      { from: 48, to: 88, does: [...bowed([4, 13, 7], { beats: 2 }), { bones: FORE, turn: [0, 4, 0], beats: 2 }, { bones: JAW, turn: [-16, 0, 0], hold: 0.5 }] },
    ],
    // Gone under but for its back: that rolls and heaves in the flood.
    martin_undertow: [{ from: 40, to: 94, does: [
      { bones: ALL, turn: [2, 0, 7], beats: 1.5 },
      { bones: ALL, turn: [0, 0, 0], move: [0, 0.03, 0], from: 0.1, beats: 2 },
      { bones: REAR, turn: [0, 6, 0], beats: 2, late: 0.05, to: 0.75 },
    ] }],
    // As high as it can rear; and it lies on what it struck, and has to get itself up off that again.
    martin_breaker: [
      { from: 4, to: 58, does: [
        ...bowed([-15, 0, 0], { hold: 0.35 }),
        { bones: FORE, turn: [-6, 0, 0], hold: 0.35 },
        { bones: ALL, turn: [-3, 0, 0], move: [0, 0.03, -0.02], hold: 0.35 },
        { bones: GILLS, turn: [0, 26, 0], side: 'pair', hold: 0.6 },
      ] },
      { from: 74, to: 118, does: [
        ...bowed([0, 9, 8], { beats: 1.5 }),
        { bones: ALL, turn: [0, 0, 2.5], move: [0.01, 0, 0], beats: 1.5, to: 0.85 },
        { bones: GILLS, turn: [0, 22, 0], side: 'pair', beats: 2 },
      ] },
    ],
    // What it has swung goes on past, and is hauled back; the mouth claps to on nothing.
    martin_sweep: [{ from: 73, to: 112, does: [
      ...bowed([0, 13, -7], { hold: 0.25 }),
      { bones: FORE, turn: [0, 6, 0], hold: 0.2 },
      { bones: ALL, turn: [0, 0, 3], move: [0.022, -0.012, 0], hold: 0.3 },
      { bones: JAW, turn: [-24, 0, 0], from: 0.1, to: 0.7, hold: 0.4 },
    ] }],
    martin_spray: [{ from: 64, to: 101, does: [
      ...bowed([5, 10, -6], { hold: 0.25 }),
      { bones: FORE, turn: [3, 5, 0], hold: 0.2 },
      { bones: ALL, turn: [0, 0, 3], move: [0.02, -0.014, 0], hold: 0.3 },
      { bones: GILLS, turn: [0, 26, 0], side: 'pair', beats: 2 },
    ] }],
    // Up out of the flood it shakes the water off.
    martin_undertow_burst: [{ from: 50, to: 94, does: [
      ...bowed([0, 12, 8], { beats: 2.5 }),
      { bones: FORE, turn: [0, 5, 0], beats: 2.5, from: 0.04 },
      { bones: GILLS, turn: [0, 26, 0], side: 'pair', beats: 3 },
    ] }],
    stagger: [{ from: 0, to: 34, does: [
      ...bowed([-16, 5, 8], { hold: 0.3 }),
      { bones: FORE, turn: [-6, 0, 0], hold: 0.35 },
      { bones: ALL, turn: [0, 0, 4], move: [0.02, -0.01, -0.03], hold: 0.35 },
    ] }],
    phase: [{ from: 6, to: 116, does: [
      ...bowed([-13, 0, 0], { to: 0.85, hold: 0.55 }),
      { bones: ALL, turn: [-3, 0, 0], move: [0, 0.035, -0.015], to: 0.85, hold: 0.55 },
      ...bowed([0, 12, 6], { beats: 2, from: 0.14, to: 0.84 }),
      { bones: FORE, turn: [0, 5, 0], beats: 2, from: 0.1, to: 0.8 },
      { bones: GILLS, turn: [0, 26, 0], side: 'pair', beats: 4, from: 0.12, to: 0.95 },
    ] }],
    // It throws its head from side to side as it goes under, and gapes.
    death: [{ from: 2, to: 80, does: [
      ...bowed([0, 14, 9], { beats: 1.5 }),
      { bones: GILLS, turn: [0, 26, 0], side: 'pair', beats: 4 },
    ] }],
    // Low in the water it lies and looks; then it has cried out, and draws breath.
    arrive: [
      { from: 8, to: 74, does: [
        { bones: ALL, turn: [0, 0, 3], move: [0, 0.018, 0], beats: 1.5 },
        ...bowed([0, 13, 0], { beats: 1, from: 0.05 }),
      ] },
      { from: 94, to: 150, does: [
        ...bowed([-8, 0, 0], { to: 0.7, hold: 0.4 }),
        ...bowed([0, 10, 5], { beats: 2, to: 0.85 }),
        { bones: GILLS, turn: [0, 24, 0], side: 'pair', beats: 3 },
      ] },
    ],
    speak: [{ from: 0, to: 72, round: true, does: [
      ...bowed([0, 9, 6], { beats: 1 }),
      { bones: ALL, turn: [0, 0, 2.5], move: [0.015, 0, 0], beats: 1, from: 0.12, to: 1.12 },
      { bones: GILLS, turn: [0, 12, 0], side: 'pair', beats: 2 },
    ] }],
  },
  // Once the moon is gone and it is hurt, it labours: out of its water it has not breath enough.
  later: [{ from: 1, breath: { every: 2.5, chest: 3.6, shoulders: 0, belly: 1, winded: 1 }, swells: [
    { bones: GILLS, much: 0.28, every: 2.5, late: 0 },
    { bones: /^(spine[1-3]|root)$/, much: 0.045, every: 2.5, late: 0.12, tall: 0.4 },
  ] }],
};
