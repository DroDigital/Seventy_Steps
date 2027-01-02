/**
 * A toad the size of a room, wet, furred and more than half asleep: a breath fills it slowly, and the look comes round slower.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { beast } from '../motionRigs';
import type { Motion, MotionAdd, MotionStroke, SkinStray } from '../motionTypes';

const LIDS = /^lid[LR]$/;
const EARS = /^ear[LR]$/;
const SCAP = /^scap[LR]$/;
const BELLY = /^belly$/;
const CHEEKS = /^cheek[LR]$/;
const THROAT = /^throat$/;
const NONE = [0, 0, 0] as const;

/** Flesh that is blown up, or falls in, by so much of its size. */
const puffed = (bones: RegExp, by: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones, turn: NONE, size: [by, by, by], side: 'own', ...more });

/** The heavy lids come down, the right one after the left. (The eye is the lid's own skin: turned alone it crumples, so it is flattened with it.) */
const shut = (deg: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => {
  const lid: Pick<MotionStroke, 'turn' | 'size' | 'side'> = { turn: [0.3 * deg, 0, 0], size: [0, -0.015 * deg, 0], side: 'own' };
  const from = more.from ?? 0;
  return [
    { hold: 0.5, ...more, bones: /^lidL$/, ...lid, from },
    { hold: 0.5, ...more, bones: /^lidR$/, ...lid, from: from + 0.05 },
  ];
};

/** He swallows as toads do: the eyes are shut hard and pressed down into the head to push it down, and the throat goes out after it. */
const swallows = (from: number, to: number): readonly MotionStroke[] => [
  ...shut(24, { from, to, hold: 0.45 }),
  { bones: /^head$/, turn: [7, 0, 0], from, to, hold: 0.35 },
  puffed(THROAT, 0.3, { from: from + 0.35 * (to - from), to: to + 0.12 * (to - from), hold: 0.2 }),
];

/** What is slack of him goes on quivering after he has come down. */
const quakes = (by: number, beats: number, from: number, to: number): readonly MotionStroke[] => [
  { bones: BELLY, turn: [0, 0, 5], size: [by, -by, by], beats, from, to, side: 'own' },
  { bones: CHEEKS, turn: NONE, size: [by, by, by], beats, from: from + 0.05, to, side: 'own' },
  { bones: THROAT, turn: NONE, size: [by, by, by], beats, from: from + 0.09, to, side: 'own' },
];

/** He takes his hands off the ground, or that one of them which does not bear him: the arm is swung up before him and out, and the long forearm after it. */
const lifts = (up: number, out: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  { side: 'pair', hold: 0.4, ...more, bones: /^arm[LR]$/, turn: [-up, 0, out] },
  { side: 'pair', hold: 0.35, ...more, bones: /^fore[LR]$/, turn: [-0.7 * up, 0, 0.3 * out], from: (more.from ?? 0) + 0.06 },
];

/** As he drags himself along the belly swings after each step, the shoulders roll over the hand he leans on, and the head comes along behind them. */
const lugs = (much: number, frames: number): readonly MotionAdd[] => [{ from: 0, to: frames, round: true, does: [
  { bones: /^chest$/, turn: [0, 3 * much, 4 * much], beats: 1, side: 'own' },
  { bones: /^head$/, turn: [0, -4 * much, -6 * much], beats: 1, from: 0.12, to: 1.12, side: 'own' },
  { bones: /^head$/, turn: [3 * much, 0, 0], beats: 2, from: 0.1, to: 1.1, side: 'own' },
  { bones: BELLY, turn: [0, 0, 9 * much], size: [0.05 * much, -0.05 * much, 0.05 * much], beats: 1, from: 0.2, to: 1.2, side: 'own' },
  { bones: CHEEKS, turn: NONE, size: [0.1 * much, 0.1 * much, 0.1 * much], beats: 2, from: 0.25, to: 1.25, side: 'own' },
] }];

/** A stiff lock of his fur stands out from his right elbow, and hung on his rump: as the arm went, it stayed behind in the air. Row by row out to its tip it is the arm's. */
const TUFT: readonly SkinStray[] = Array.from({ length: 6 }, () => ({ of: /^(arm|fore)R$/, not: /^(hips|spine|chest)$/, lone: true }));

export const MOTION: Motion = {
  ...BEAST,
  skin: [
    { of: /^(arm|ear)/, not: /^(spine|hips)$/ },
    { of: /^(hand|foot)/, not: /^(hips|spine|chest|belly)$/, claims: true }, // (some of his claws hung on his rump, and were drawn out like thorns at every step)
    ...TUFT, // (before the folds: they hang a little of his arm on the ham beside it)
    // (he was modelled in one piece, his arms resting against his haunches: planks of hide went from the one to the other as he set a hand down)
    { of: /^(fore|hand)[LR]$/, not: /^foot[LR]$/, apart: true },
    { of: /^(arm|fore|hand)[LR]$/, not: /^(hips|spine|belly|(thigh|shin)[LR])$/, folds: 3 },
    { of: /^(thigh|shin)[LR]$/, not: /^belly$/, folds: 2 }, // (and as he rose on his hams, sheets of the belly hung down to his feet)
  ],
  rig: { ...beast('hand*'), neck: [] },
  sole: { of: /^(hips|spine|belly)$/, lobes: 4, begins: 45, high: 0.24, rim: 0.06, far: 1.5, pulled: { by: /^foot[LR]$/, round: true } },
  steps: { turn: { hips: 0.25, chest: 0.1, feet: 0.45 }, stride: [0.75, 1.25], lift: 0.2, quick: 1.2 },
  carriage: { hips: 4, chest: 4, list: 3.5, sway: 0.016, bob: 0.01, arms: 0, elbow: 0 },
  breath: { every: 5, chest: 3.2, shoulders: 0, belly: 0, winded: 0.8 },
  shift: { every: [5, 10], over: 2.2, far: 0.02, list: 2.4, turn: 1.6 },
  gaze: { chest: 0.2, yaw: 40, up: 24, down: 22, hz: 0.6 },
  lean: { start: 0.24, pace: 2, most: 6 },
  drive: { back: 0.05, down: 0.03, pitch: 5, twist: 0 },
  waves: [{ bones: EARS, deg: 4, every: 3.4, late: 0 }],
  swells: [ // a breath goes down into the belly of him, and that comes out between his knees and goes in again
    { bones: BELLY, much: 0.2, every: 5, late: 0, tall: 0.5 },
    { bones: /^(spine|chest)$/, much: 0.04, every: 5, late: 0.12, tall: 0.5 },
    { bones: /^(throat|cheek[LR])$/, much: 0.13, every: 5, late: 0.2, tall: 0.6 },
  ],
  soft: [
    { bones: /^head$/, hz: 1.7, damp: 0.5, share: 0.25, most: 8 },
    { bones: /^(belly|throat|cheek[LR])$/, hz: 2.4, damp: 0.28, share: 0.3, most: 8 },
    { bones: EARS, hz: 3.2, damp: 0.3, share: 0.5, most: 20 },
  ],
  casts: {
    much: 1, step: 0, coils: true,
    poses: {
      // A gob of slime: he sits back on it and fills with it, and the whole head of him is thrown after it.
      throw: [
        { at: 0.6, ahead: -0.04, up: -0.012, lean: -10, turn: -17, tilt: -6, nod: -9, swell: 0.12 },
        { at: 0.85, ahead: -0.03, up: -0.016, lean: -8, turn: -13, nod: -11, swell: 0.16 },
        { at: 1, ahead: 0.024, up: -0.012, lean: 8, turn: 5, tilt: 1, nod: 0, swell: 0.03 },
        { at: 2, ahead: 0.05, up: -0.045, lean: 17, turn: 15, tilt: 5, nod: 9, swell: -0.07 },
        { at: 2.45, ahead: 0.012, up: -0.012, lean: 4, turn: 2, nod: 2, swell: 0.02 },
      ],
      // He draws the room in at his mouth, gulp by gulp, and grows by it.
      draw: [
        { at: 0.6, ahead: 0.02, up: -0.02, lean: 10, nod: 6, swell: -0.09 },
        { at: 1, ahead: 0.034, up: -0.026, lean: 12, nod: 3, swell: -0.04 },
        { at: 1.55, ahead: -0.02, up: -0.004, lean: -8, tilt: 6, nod: -10, swell: 0.2, shake: 0.7 },
        { at: 1.9, ahead: 0.012, up: -0.018, lean: 5, tilt: 0, nod: 2, swell: 0.13, shake: 0.3 },
        { at: 2, ahead: -0.022, up: 0.004, lean: -10, nod: -11, swell: 0.32, shake: 0.6 },
      ],
    },
  },
  adds: {
    walk: lugs(1, 80),
    run: lugs(1.3, 44),
    // Asleep, he snores; as the lids go up, the one and then the other, he heaves his fat about him and draws breath for the groan.
    arrive: [
      { from: 0, to: 66, does: [
        puffed(BELLY, 0.16, { hold: 0.2 }),
        { bones: /^chest$/, turn: [-6, 0, 0], hold: 0.2, to: 0.9 },
        { bones: /^head$/, turn: [6, 0, 5], hold: 0.4 },
        puffed(CHEEKS, 0.4, { from: 0.45, to: 0.95, hold: 0.25 }),
        { bones: /^jaw$/, turn: [6, 0, 0], from: 0.5, to: 1, hold: 0.2 },
      ] },
      { from: 58, to: 138, does: [
        { bones: /^hips$/, turn: [0, 0, 4], move: [0.014, 0.004, 0], hold: 0.4 },
        { bones: /^(spine|chest)$/, turn: [0, 5, -5], hold: 0.4, from: 0.08, late: 0.08 },
        { bones: /^head$/, turn: [-4, 10, 7], hold: 0.45, from: 0.15 },
        { bones: BELLY, turn: [0, 0, 8], size: [0.07, -0.05, 0.07], beats: 2, from: 0.2 },
        { bones: EARS, turn: [0, 0, 22], beats: 1.5, from: 0.1, to: 0.32 },
      ] },
      { from: 128, to: 196, does: [
        puffed(BELLY, 0.22, { to: 0.95, hold: 0.25 }),
        { bones: /^chest$/, turn: [-11, 0, 0], to: 0.95, hold: 0.3 },
        { bones: /^head$/, turn: [2, -5, 0], hold: 0.35, from: 0.12 },
        { bones: /^hips$/, turn: NONE, move: [0, 0.022, -0.012], to: 0.95, hold: 0.3 },
      ] },
      { from: 192, to: 220, does: [ // the groan goes out of him, and he is lower for it
        { bones: /^chest$/, turn: [9, 0, 0], hold: 0.3 },
        { bones: /^head$/, turn: [-9, 0, 0], hold: 0.3 },
        { bones: /^jaw$/, turn: [12, 0, 0], hold: 0.35, to: 0.8 },
        ...quakes(0.1, 3, 0.1, 1),
      ] },
    ],
    // He talks out of the belly of him: at each of the three words it goes in, and the head wags heavily on it.
    speak: [{ from: 0, to: 72, round: true, does: [
      { bones: BELLY, turn: NONE, size: [-0.07, -0.02, -0.07], beats: 3, side: 'own' },
      { bones: /^chest$/, turn: [2.5, 0, 0], beats: 3, side: 'own' },
      { bones: /^chest$/, turn: [0, 0, 3], beats: 1, side: 'own' },
      { bones: /^head$/, turn: [0, 7, 5], beats: 1, side: 'own' },
      { bones: /^head$/, turn: [-3, 0, 0], beats: 3, side: 'own' },
      { bones: THROAT, turn: NONE, size: [0.15, 0.15, 0.15], beats: 3, side: 'own' },
    ] }],
    stagger: [{ from: 4, to: 34, does: [...quakes(0.16, 3, 0, 0.9), { bones: /^head$/, turn: [0, 6, 9], beats: 1.5, from: 0.1, to: 0.9 }, { bones: EARS, turn: [0, 0, 20], beats: 1.5, from: 0.25, to: 0.75 }] }],
    phase: [{ from: 50, to: 100, does: [ // (he looks about him under his brows at what is coming up out of the dark)
      ...quakes(0.12, 4, 0, 0.9),
      { bones: /^chest$/, turn: [5, 0, 0], hold: 0.3 },
      { bones: /^head$/, turn: [0, 13, 4], beats: 1, from: 0.15, hold: 0.4 },
    ] }],
    'phase@2': [
      { from: 22, to: 108, does: [ // (he roars it at the roof, and not at who is standing there)
        { bones: /^head$/, turn: [-27, 0, 0], hold: 0.55 },
        { bones: /^(spine|chest)$/, turn: [-5, 0, 0], hold: 0.5 },
        { bones: /^jaw$/, turn: [13, 0, 0], from: 0.1, hold: 0.55 },
        { bones: /^jaw$/, turn: [5, 0, 0], beats: 5, from: 0.25, to: 0.85, hold: 0.5 },
        ...lifts(24, 20, { from: 0.1, hold: 0.45 }),
      ] },
      { from: 50, to: 100, does: [ // he can hardly hold himself up
        { bones: /^(spine|chest)$/, turn: [2.5, 0, 2.5], beats: 4, hold: 0.6, late: 0.05 },
        { bones: BELLY, turn: NONE, size: [0.08, -0.03, 0.08], beats: 4, side: 'own', hold: 0.6 },
        { bones: /^head$/, turn: [-9, 0, 0], hold: 0.5 },
        puffed(THROAT, 0.3, { beats: 3, hold: 0.6 }),
      ] },
      { from: 102, to: 120, does: quakes(0.13, 1.5, 0, 0.95) },
    ],
    // The last of his breath: it is drawn in slowly, and what there is of him sinks about it when it has gone.
    death: [
      { from: 14, to: 58, does: [puffed(BELLY, 0.17, { hold: 0.3 }), { bones: /^chest$/, turn: [-7, 0, 0], hold: 0.3 }, { bones: /^head$/, turn: [0, 0, 8], hold: 0.4, from: 0.1 }, puffed(THROAT, 0.35, { beats: 2, from: 0.2 })] },
      { from: 50, to: 150, does: [ // (the last frame of it is held: so he lies)
        { bones: BELLY, turn: NONE, size: [0.1, -0.05, 0.08], side: 'own', hold: 0.5 },
        { bones: /^chest$/, turn: [7, 0, 5], hold: 0.5 },
        { bones: /^head$/, turn: [12, 0, 13], hold: 0.52, from: 0.03 },
        { bones: EARS, turn: [0, 0, -22], side: 'pair', hold: 0.5, from: 0.05 },
        { bones: SCAP, turn: [0, 0, -9], side: 'pair', hold: 0.5 },
      ] },
    ],
    tsath_slime: [
      { from: 0, to: 33, does: [ // he sits back from it on his rump, his hands dug in, his chin up over what is rising in him...
        { bones: /^hips$/, turn: [-9, 0, -5], move: [0.02, 0.01, -0.05], hold: 0.45 },
        { bones: /^head$/, turn: [-15, 0, -8], from: 0.1, hold: 0.4 },
        puffed(THROAT, 0.5, { from: 0.3, hold: 0.3 }), puffed(CHEEKS, 0.5, { from: 0.4, hold: 0.3 }),
      ] },
      { from: 30, to: 70, loose: true, does: [ // ...and all the front of him is thrown after it
        { bones: /^(spine|chest)$/, turn: [7, 0, 6], hold: 0.3, late: 0.05 },
        { bones: /^head$/, turn: [7, 0, 0], to: 0.7, hold: 0.3 },
        ...quakes(0.15, 3, 0.2, 1),
      ] },
    ],
    tsath_gulp: [
      { from: 0, to: 28, does: [{ bones: /^(spine|chest)$/, turn: [8, 0, 0], hold: 0.3 }, { bones: /^hips$/, turn: NONE, move: [0, -0.03, 0.02], hold: 0.3 }, puffed(BELLY, -0.22, { hold: 0.35 })] }, // emptied first
      { from: 22, to: 81, loose: true, does: [ // then up on stiff arms, and the room goes in at him
        { bones: /^hips$/, turn: [-8, 0, 0], move: [0, 0.05, -0.03], hold: 0.55 },
        { bones: /^head$/, turn: [-13, 0, 0], hold: 0.55 },
        { bones: /^jaw$/, turn: [9, 0, 0], beats: 3, hold: 0.6 },
        puffed(BELLY, 0.25, { from: 0.25, hold: 0.5 }),
      ] },
    ],
    tsath_miasma: [
      { from: 0, to: 45, does: [ // it is a long time coming up: he swells, rears his head back and holds it in with his lids shut
        puffed(BELLY, 0.32, { hold: 0.45 }), puffed(CHEEKS, 0.75, { from: 0.35, hold: 0.35 }), puffed(THROAT, 0.7, { from: 0.25, hold: 0.35 }),
        { bones: /^hips$/, turn: [-6, 0, 0], move: [0, 0.055, -0.02], hold: 0.45 },
        { bones: /^chest$/, turn: [-9, 0, 0], hold: 0.45 }, { bones: /^head$/, turn: [-20, 0, 0], from: 0.1, hold: 0.4 },
        { bones: SCAP, turn: [0, 0, 14], side: 'pair', from: 0.15, hold: 0.4 }, ...shut(26, { from: 0.45 }),
      ] },
      { from: 42, to: 94, loose: true, does: [ // and lets it go over the floor, flat on his belly, his head swung from one side to the other
        { bones: /^hips$/, turn: [5, 0, 0], move: [0, -0.075, 0.02], hold: 0.45 },
        { bones: /^(spine|chest)$/, turn: [7, 0, 0], hold: 0.45 },
        { bones: /^head$/, turn: [0, 22, 0], beats: 1, hold: 0.5 },
        puffed(BELLY, -0.22, { hold: 0.4 }), { bones: /^jaw$/, turn: [11, 0, 0], to: 0.75, hold: 0.5 },
      ] },
    ],
    tsath_tongue: [{ from: 47, to: 76, does: swallows(0, 0.88) }], // (whatever it was that stuck to it)
    tsath_belly: [{ from: 54, to: 89, does: quakes(0.12, 3, 0, 0.85) }],
    tsath_slumber: [{ from: 85, to: 128, does: [ // he has gone to sleep there, and snores once
      puffed(BELLY, 0.14, { to: 0.6, hold: 0.2 }),
      puffed(CHEEKS, 0.3, { from: 0.15, to: 0.7, hold: 0.2 }),
      { bones: /^chest$/, turn: [-5, 0, 0], to: 0.6, hold: 0.2 },
      { bones: /^head$/, turn: [4, 0, 5], to: 0.7, hold: 0.4 },
    ] }],
    tsath_wave: [{ from: 46, to: 82, does: quakes(0.11, 3.5, 0, 0.85) }],
    tsath_gulp_burst: [{ from: 0, to: 15, does: [{ bones: /^hips$/, turn: [-8, 0, 0], move: [0, 0.03, -0.045], hold: 0.4 }] }, { from: 24, to: 70, does: [ // it goes down him: he heaves his chin up for it, the bag of the throat goes out, then the belly
      { bones: /^head$/, turn: [-25, 0, 8], to: 0.62, hold: 0.45 },
      { bones: /^(spine|chest)$/, turn: [-6, 0, 0], to: 0.62, hold: 0.45 },
      { bones: /^hips$/, turn: NONE, move: [0, -0.05, 0], from: 0.5, hold: 0.2 }, // (he sits down on it)
      puffed(THROAT, 0.6, { from: 0.05, to: 0.6, beats: 2, hold: 0.4 }),
      ...shut(24, { from: 0.05, to: 0.6 }),
      ...quakes(0.15, 2.5, 0.42, 1),
      { bones: /^(chest|head)$/, turn: [6, 0, 0], from: 0.55, to: 1, hold: 0.25 },
    ] }],
    tsath_ooze: [{ from: 0, to: 35, does: [ // he gets his hams under him and heaves the whole paunch off the ground, for it to come down
      { bones: /^hips$/, turn: [6, 0, 0], move: [0, 0.1, 0.01], hold: 0.45 },
      { bones: /^(spine|chest)$/, turn: [4, 0, 0], hold: 0.45 }, { bones: BELLY, turn: [0, 0, 9], beats: 2, from: 0.2, side: 'own' },
      { bones: /^head$/, turn: [7, 0, 0], from: 0.1, hold: 0.4 },
    ] }, { from: 45, to: 75, does: [ // he works it out from under him, from side to side
      { bones: /^hips$/, turn: [0, 0, 7], move: [0.03, 0, 0], beats: 2 },
      { bones: /^(spine|chest)$/, turn: [2, 0, 7], beats: 2, late: 0.08 },
      { bones: /^head$/, turn: [0, 5, -9], beats: 2, from: 0.12 },
      { bones: BELLY, turn: [0, 0, 8], size: [0.09, -0.06, 0.09], beats: 2, from: 0.1, side: 'own' },
    ] }],
  },
  hurt: { // more than half asleep: the fat of him shakes, an ear flicks as at a fly, and only some while after that does the head come round to see
    guard: 0, give: 1.4, pain: 0.55, looks: 0.85, dwells: 0.9, slow: 1.1, clip: 0.3, knock: { far: 0.026, hz: 1.3, damp: 0.6, tilt: 2 },
    dent: { bones: /^(hips|spine|chest|belly|throat|cheek[LR])$/, push: 0.034, girth: 0.13, reach: 0.28, speed: 1.2, hz: 2.1, damp: 0.15, over: true },
    own: [
      { not: /^head$/, over: 0.55, does: [{ bones: EARS, turn: [0, 0, 24], beats: 2.5 }, ...quakes(0.17, 3, 0, 1)] }, // (the fat of him knows it before he does)
      { at: /^belly$/, over: 1, does: [ // the wind is knocked out of him: the belly falls in, the mouth falls open, and he folds over the place
        puffed(BELLY, -0.3, { to: 0.8, hold: 0.45 }),
        puffed(CHEEKS, 0.55, { from: 0.03, to: 0.6, hold: 0.35 }),
        { bones: /^chest$/, turn: [15, 0, 0], hold: 0.55, from: 0.02 },
        { bones: /^hips$/, turn: NONE, move: [0, -0.012, -0.03], hold: 0.5 },
        { bones: /^head$/, turn: [-7, 0, 0], hold: 0.5, from: 0.05 },
        { bones: /^jaw$/, turn: [22, 0, 0], hold: 0.45, from: 0.03, to: 0.75 },
        puffed(BELLY, 0.2, { from: 0.75, to: 1.25, hold: 0.2 }),
      ] },
      { at: /^chest$/, over: 1, does: [ // he is rocked back on his haunches, and his shoulders come up about his ears
        { bones: /^hips$/, turn: [-3, 0, 0], move: [0, 0, -0.018], hold: 0.5 },
        { bones: /^chest$/, turn: [-7, 0, 0], hold: 0.5, along: true },
        { bones: SCAP, turn: [0, 0, 7], side: 'pair', hold: 0.5, from: 0.03 },
        { bones: /^head$/, turn: [9, 0, 0], hold: 0.45, from: 0.06 },
      ] },
      { at: /^mass$/, over: 1.1, does: [ // so much of him is there that it only rolls: over from the place, and back
        { bones: /^hips$/, turn: [-7, 0, 0], hold: 0.3, to: 0.75, along: true }, { bones: /^hips$/, turn: [6, 0, 0], from: 0.55, hold: 0.1, along: true },
        { bones: /^(spine|chest)$/, turn: [-9, 0, 0], hold: 0.3, to: 0.8, along: true },
        { bones: /^head$/, turn: [0, 11, -8], hold: 0.45, from: 0.25, to: 1.15 },
        puffed(BELLY, 0.26, { beats: 2, from: 0.03 }),
      ] },
      { at: /^throat$/, over: 1.1, does: [ // he gags on it: the chin goes up, the bag of the throat blows out and in, and the mouth gapes and shuts at each
        { bones: /^head$/, turn: [-15, 0, 0], hold: 0.6 },
        { bones: /^chest$/, turn: [-5, 0, 0], hold: 0.5 },
        { bones: /^jaw$/, turn: [17, 0, 0], beats: 2.5, from: 0.05, to: 0.9, hold: 0.5 },
        puffed(THROAT, 0.6, { beats: 2.5, from: 0.1, to: 0.95, hold: 0.5 }),
        ...shut(36, { from: 0.05, to: 0.8 }),
      ] },
      { at: /^head$/, over: 1, does: [ // he has no neck: he draws the head down between his shoulders with the eyes screwed shut and the ears laid flat
        ...shut(38, { to: 0.75, hold: 0.65 }),
        { bones: EARS, turn: [-52, 0, 0], side: 'pair', hold: 0.6 },
        { bones: /^hips$/, turn: NONE, move: [0, -0.045, -0.025], hold: 0.5 },
        { bones: SCAP, turn: [0, 0, 12], side: 'pair', hold: 0.5 },
        { bones: /^head$/, turn: [11, -9, 7], hold: 0.45, from: 0.06 },
      ] },
      { at: /^jaw$/, over: 0.95, does: [ // the slack mouth is knocked open and aside, and shut again with a clap
        { bones: /^jaw$/, turn: [32, 0, 0], hold: 0.45, to: 0.55 },
        { bones: /^head$/, turn: [-9, -13, 11], hold: 0.45 },
        { bones: /^jaw$/, turn: [9, 0, 0], from: 0.6, to: 0.85, hold: 0.1 },
        puffed(CHEEKS, 0.3, { beats: 2, from: 0.05 }),
      ] },
      { at: /^tongue$/, over: 0.95, does: [ // that wakes him: it is snatched in, the eyes come wide open, and he sits back from it and shakes his head
        { bones: /^hips$/, turn: [-15, 0, 0], move: [0, 0.03, -0.05], hold: 0.55 },
        { bones: /^head$/, turn: [-17, 0, 0], hold: 0.55 },
        ...lifts(30, -32, { from: 0.08, to: 0.9, hold: 0.45 }), // (the hand he is not leaning on comes up before him, like a toad's that has taken a wasp)
        { bones: /^head$/, turn: [0, 14, 5], beats: 2.5, from: 0.15, hold: 0.5 },
        { bones: LIDS, turn: [-26, 0, 0], side: 'own', hold: 0.6 },
        { bones: EARS, turn: [26, 0, 0], side: 'pair', hold: 0.5 },
        puffed(CHEEKS, 0.45, { from: 0.03, hold: 0.45 }),
      ] },
      { at: /^forefoot[LR]$/, over: 1, does: [ // that arm gives, and all the front of him sags down over it
        { bones: /^hips$/, turn: [3, 0, -5], move: [0.028, -0.02, 0.02], hold: 0.5 },
        { bones: /^chest$/, turn: [7, 0, -13], hold: 0.5 },
        { bones: /^head$/, turn: [0, 6, -7], hold: 0.45, from: 0.1 },
      ] },
      { at: /^haunch[LR]$/, over: 1.05, does: [ // he heaves himself off that ham and onto the other, and looks round at it
        { bones: /^hips$/, turn: [0, 0, 15], move: [-0.06, 0.035, 0], hold: 0.55 },
        { bones: /^(spine|chest)$/, turn: [0, 9, 2], hold: 0.5, from: 0.04 },
        { bones: BELLY, turn: [0, 0, -11], beats: 1.5, from: 0.08 },
        { bones: /^head$/, turn: [5, 20, -9], hold: 0.45, from: 0.2 },
      ] },
    ],
  },
  habits: [ // An ear flicks; he yawns; he swallows; he sighs, and is lower for it; he nods off, and an ear or a lid brings him back; and now and then all the bulk of him is settled the other way.
    { every: [2, 5], over: 0.5, does: [{ bones: EARS, turn: [0, 0, 27], beats: 2.5 }] },
    { every: [9, 16], over: 3, does: [{ bones: /^jaw$/, turn: [19, 0, 0], hold: 0.4 }, { bones: /^head$/, turn: [-10, 0, 5], hold: 0.4 }, ...shut(22, { to: 0.9, hold: 0.55 }), { bones: EARS, turn: [0, 0, -15], side: 'pair', hold: 0.4 }, { bones: /^chest$/, turn: [-6, 0, 0], hold: 0.35 }] },
    { every: [5, 10], over: 1.1, does: swallows(0, 0.85) },
    { every: [6, 11], over: 2.6, does: [ // the sigh
      puffed(BELLY, 0.13, { to: 0.6, hold: 0.25 }),
      { bones: /^chest$/, turn: [-7, 0, 0], to: 0.55, hold: 0.25 },
      { bones: SCAP, turn: [0, 0, 11], side: 'pair', to: 0.6, hold: 0.25, from: 0.04 },
      { bones: /^hips$/, turn: NONE, move: [0, 0.018, 0], to: 0.55, hold: 0.2 },
      { bones: /^hips$/, turn: NONE, move: [0, -0.02, 0], from: 0.5, hold: 0.3 },
      { bones: /^head$/, turn: [8, 0, 0], from: 0.5, hold: 0.3 },
      puffed(CHEEKS, 0.35, { from: 0.45, to: 0.85, hold: 0.2 }),
    ] },
    { every: [8, 14], over: 3.6, does: [ // he nods off
      ...shut(28, { to: 0.72, hold: 0.45 }),
      { bones: /^head$/, turn: [15, 0, 7], to: 0.8, hold: 0.4, from: 0.06 },
      { bones: /^chest$/, turn: [6, 0, 3], to: 0.85, hold: 0.4, from: 0.1 },
      { bones: EARS, turn: [0, 0, -24], side: 'pair', to: 0.7, hold: 0.5 },
      { bones: EARS, turn: [0, 0, 22], beats: 2, from: 0.72, to: 0.86 },
    ] },
    { every: [5, 10], over: 2, does: [{ bones: /^(spine|chest)$/, turn: [0, 4, 6], beats: 1, late: 0.1 }, { bones: BELLY, turn: [0, 0, 9], beats: 1.5, from: 0.15 }, { bones: /^head$/, turn: [0, 0, -9], beats: 1, from: 0.08 }] },
  ],
};
