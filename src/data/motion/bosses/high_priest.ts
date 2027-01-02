/**
 * "A lumpish figure robed in yellow silk figured with red and having a yellow silken mask over its face": it sits in its silk like a heap, and the
 * heap is still. What is under it is not. It pads and never strides, and its mask never lifts from what it hides.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { arms, HEAD, legs } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

type More = Partial<MotionStroke>;

const HEAP = /^(spine|chest)$/;
const CHEST = /^chest$/;
const FALL = /^maskF[1-3]$/; // the fall of the mask, from the brow down
const STIRS = /^stir[123]$/;

/** What is under the silk thrusts at it from within: before (`F`), behind (`B`), on its left and on its right. */
const thrust = (where: RegExp, much: number, more: More = {}): MotionStroke => ({ bones: where, turn: [0, 0, 0], size: [much, much, much], side: 'own', hold: 0.3, ...more });

/** It goes round under the robe, from behind by its left and its breast to its right, and the silk over it goes up and down again after it. */
const goesRound = (much: number, more: More = {}): readonly MotionStroke[] => {
  const { from = 0, to = 1 } = more;
  const at = (a: number, b: number): More => ({ from: from + a * (to - from), to: from + b * (to - from) });
  return [
    thrust(/^swB$/, much, at(0, 0.34)),
    thrust(/^swL$/, much, at(0.14, 0.54)),
    { bones: /^cape[SF]L$/, turn: [0, 0, 9], side: 'own', hold: 0.2, ...at(0.2, 0.56) },
    thrust(/^swF$/, much, at(0.36, 0.76)),
    { bones: /^maskF[23]$/, turn: [-7, 0, 0], side: 'own', hold: 0.3, ...at(0.4, 0.8) },
    thrust(/^swR$/, much, at(0.6, 1)),
    { bones: /^cape[SF]R$/, turn: [0, 0, -9], side: 'own', hold: 0.2, ...at(0.62, 0.98) },
  ];
};

/** A breath goes out of it, into the mask, which is blown out and drawn in again. */
const breathes = (deg: number, more: More = {}): MotionStroke => ({ bones: FALL, turn: [-deg, 0, 0], side: 'own', hold: 0.25, late: 0.05, ...more });

/** And what is behind it goes about there. */
const stirs = (beats: number, more: More = {}): MotionStroke => ({ bones: STIRS, turn: [8, 12, 0], size: [2, 2, 2], side: 'own', beats, ...more });

/** Both its arms together, and the flute that is in both paws with them: neither is ever taken from it alone. */
const bothArms = (arm: number, fore: number, more: More = {}): readonly MotionStroke[] => [
  { bones: /^arm[LR]$/, turn: [arm, 0, 0], side: 'own', ...more },
  { bones: /^fore[LR]$/, turn: [fore, 0, 0], side: 'own', ...more },
];

/** The heap of it inclined: ahead, round, aside. (Not far, nor the head on it: bowed deeper the mask is drawn up off its shoulders like a shell.) */
const inclined = (turn: MotionStroke['turn'], more: More = {}): MotionStroke => ({ bones: HEAP, turn, side: 'own', late: 0.05, ...more });

/** The hem goes out from it all round, as air leaves a heap of cloth that is let fall. */
const puffs = (deg: number, more: More = {}): readonly MotionStroke[] =>
  Array.from({ length: 12 }, (_, k): MotionStroke => {
    const a = (k * Math.PI) / 6;
    return { bones: new RegExp(`^hemA${String(k).padStart(2, '0')}$`), turn: [-deg * Math.cos(a), 0, deg * Math.sin(a)], side: 'own', ...more };
  });

export const MOTION: Motion = {
  rig: { // (its silk hangs from the ground it stands on, and not from what wears it: driven by its hips, the heap of it went and left the robe standing there)
    hips: 'root', trunk: ['hips', 'spine', 'chest'], neck: ['neck'], head: 'head', beside: /^robe[ABC]\d\d$/,
    arms: arms(null, 'arm*', 'fore*', 'paw*', [0.4, 0.4]), legs: legs('foot*', 'pad*', 'pad*'),
  },
  steps: { turn: { hips: 0.4, chest: 0.15, feet: 0.5 }, stride: [0.75, 1.25], lift: 0.05 },
  carriage: { hips: 5, chest: 4, list: 4, sway: 0.016, bob: 0.004, arms: 5, elbow: 4 },
  breath: { every: 5.6, chest: 1.6, shoulders: 0, belly: 1, winded: 0.8 },
  shift: { every: [7, 13], over: 3, far: 0.008, list: 1.6, turn: 1.4 },
  gaze: { chest: 0.2, yaw: 42, up: 18, down: 3, hz: 0.7 }, // (there are no eyes to be levelled at one, and where the head is bowed to look, the silk behind it stands off its neck)
  lean: { start: 0.3, pace: 2.5, most: 5 },
  slips: 0.5, // (it is simply somewhere else: thrown further into it, his hem goes under the floor)
  drive: { back: 0.012, down: 0.004, pitch: 4, twist: 6 },
  late: { head: 1.6, fore: 1.6, hand: 3, digits: 0 },
  soft: [
    { bones: /^head$/, hz: 1.6, damp: 0.5, share: 0.3, most: 7 },
    { bones: /^paw[LR]$/, hz: 2.8, damp: 0.38, share: 0.3, most: 9 },
  ],
  bends: [ // (a mask is there to hide what is under it: as light as it was it blew up over his crown at every step, every note and every wound, and there was a hole where his face is)
    { bones: /^maskF1$/, most: 7, falls: 2.6 },
    { bones: /^maskF[2-4]$/, most: 9, falls: 2.6 },
    { bones: /^maskB[1-3]$/, most: 4 },
    { bones: /^capeB[12]$/, most: 9 },
  ],
  casts: {
    much: 0.5, step: 0,
    poses: { stare: null }, // (the piping stops, and nothing of him moves but what is under the mask)
  },
  adds: {
    // He fills himself for the note, and it goes out of him into the mask as well.
    priest_flute: [
      { from: 6, to: 38, does: [thrust(/^sw[LR]$/, 1.6, { hold: 0.45 }), breathes(-5, { hold: 0.45 })] },
      { from: 38, to: 53, does: [breathes(13), thrust(/^swB$/, 1.5)] },
    ],
    // Two more, and the heap goes on across after them, and has to be brought back.
    priest_flute_2: [{ from: 24, to: 64, does: [
      inclined([0, -6, 3], { to: 0.8, hold: 0.35 }),
      { bones: HEAD, turn: [0, -4, 2.5], side: 'own', from: 0.1, hold: 0.35, late: 0.05 },
      ...goesRound(1.5, { from: 0.2, to: 1 }),
    ] }],
    // All of him goes round with the paw that gives the sign, and bows after it; and what is under the robe is glad of it.
    summon: [
      { from: 6, to: 38, does: [inclined([-4, 8, -3], { hold: 0.35 }), { bones: HEAD, turn: [-4, -9, 3], side: 'own', from: 0.1, hold: 0.35 }] },
      { from: 38, to: 80, does: [
        inclined([3.5, -6, 3], { hold: 0.35 }),
        { bones: HEAD, turn: [0.5, 4, 2], side: 'own', from: 0.08, hold: 0.35 },
        ...goesRound(1.8),
      ] },
    ],
    // It comes up inside him, from behind and by the breast, into the mask. After it has looked it is drawn in, and goes down again.
    priest_mask: [
      { from: 12, to: 66, does: [{ bones: HEAD, turn: [-9, 0, 0], side: 'own', hold: 0.6 }] }, // (the face lifted to you, and the silk behind it lying on his neck)
      { from: 0, to: 32, does: [
        thrust(/^swB$/, 2, { to: 0.5 }),
        thrust(/^sw[LR]$/, 1.6, { from: 0.2, to: 0.75 }),
        thrust(/^swF$/, 1.7, { from: 0.4, to: 1 }),
        stirs(3, { from: 0.3 }),
      ] },
      { from: 54, to: 93, does: [
        breathes(-7, { to: 0.5 }),
        thrust(/^swF$/, 1.7, { from: 0.1, to: 0.6 }),
        thrust(/^swB$/, 2, { from: 0.4, to: 0.95 }),
        { bones: HEAD, turn: [-2, 3, 5], side: 'own', from: 0.2, hold: 0.4, late: 0.05 },
      ] },
    ],
    // The note is held, and the silk shakes with it all down him to the hem.
    priest_monastery: [
      { from: 48, to: 86, does: [
        { bones: /^sw[LF]$/, turn: [0, 0, 0], size: [0.9, 0.9, 0.9], side: 'own', beats: 5 },
        { bones: /^sw[RB]$/, turn: [0, 0, 0], size: [0.9, 0.9, 0.9], side: 'own', beats: 5, from: 0.08 },
        ...puffs(6, { beats: 5 }),
        { bones: HEAD, turn: [-8, 0, 0], side: 'own', to: 0.9, hold: 0.7 }, // (laid back to it, or the mask goes down behind the flute)
        inclined([0, 0, 2.5], { beats: 2, from: 0.06 }),
        ...bothArms(2, 2, { beats: 2 }),
      ] },
      { from: 76, to: 104, does: [inclined([5, 0, 0], { hold: 0.35 }), breathes(10, { from: 0.1 })] },
    ],
    // He is wrung as he goes down.
    priest_veil: [{ from: 0, to: 26, does: [inclined([0, 9, 4]), ...puffs(12, { from: 0.35 })] }],
    // The silk goes on round after him, and comes back.
    priest_silk: [{ from: 40, to: 78, does: [
      inclined([-2, 7, -3], { to: 0.75, hold: 0.25 }),
      { bones: HEAD, turn: [-5, 4, -3], side: 'own', from: 0.1, hold: 0.3, late: 0.05 },
      ...goesRound(1.6, { from: 0.25, to: 1 }),
    ] }],
    // "Raising a disgustingly carven flute of ivory in silk-covered paws": he rocks to it, and something in the robe dances. Then the mask is bent to the paw that is shown.
    arrive: [
      { from: 50, to: 196, does: [
        inclined([0, 3, 5], { beats: 2 }),
        { bones: HEAD, turn: [0, 3, 6], side: 'own', beats: 2, from: 0.05 },
        ...goesRound(2.2, { from: 0, to: 0.48 }),
        ...goesRound(2.2, { from: 0.5, to: 0.98 }),
      ] },
      { from: 196, to: 272, does: [
        { bones: HEAD, turn: [3, 7, 3], side: 'own', hold: 0.5, late: 0.05 },
        inclined([2, 5, 2], { from: 0.05, hold: 0.5 }),
      ] },
      { from: 268, to: 329, does: [breathes(10, { from: 0.1, to: 0.6 }), thrust(/^sw[LR]$/, 1.6, { to: 0.7 }), ...puffs(9, { from: 0.1, to: 0.8 })] },
    ],
    // What is coming out tries the silk on every side. (All is where the second body has it from 78 on: nothing of this may last till then.)
    phase: [{ from: 2, to: 68, does: [
      thrust(/^swL$/, 3, { to: 0.34 }),
      thrust(/^swR$/, 3, { from: 0.26, to: 0.62 }),
      thrust(/^sw[FB]$/, 3, { from: 0.54, to: 0.94 }),
      inclined([0, -5, -6], { to: 0.36 }),
      inclined([0, 5, 6], { from: 0.28, to: 0.64 }),
      inclined([-5, 0, 0], { from: 0.56, to: 0.95 }),
      ...puffs(12, { beats: 3, to: 0.95 }),
    ] }],
    stagger: [{ from: 0, to: 34, does: [
      { bones: HEAD, turn: [-4, 6, 4], side: 'own', from: 0.1, hold: 0.3, late: 0.05 },
      inclined([0, 6, 4], { from: 0.05, hold: 0.3 }),
      ...puffs(4, { from: 0.1, to: 0.6 }), // (any more, and the whole hem of it is off the ground)
      thrust(/^sw[LRB]$/, 2, { from: 0.35 }),
    ] }],
    // It makes for the one side and the other of the robe, and is gone out of it; and the air goes after it from under the hem.
    death: [
      { from: 0, to: 30, does: [thrust(/^swL$/, 3, { to: 0.6 }), thrust(/^swR$/, 3, { from: 0.35 }), inclined([0, 5, 6], { beats: 1 })] },
      { from: 24, to: 66, does: [...puffs(18, { to: 0.8, hold: 0.2 }), breathes(9, { to: 0.7 })] },
    ],
  },
  hurt: { // there is no saying what was hit: the silk goes in over the place, and what was there has gone somewhere else in it, and shows there
    guard: 0, give: 1.1, pain: 0.6, looks: 0.25, slow: 1.1, clip: 0.25, knock: { far: 0.03, hz: 0.9, damp: 0.6, tilt: 3.5 },
    dent: { bones: /^(rob[eA-C]*\d+|hem[AB]\d+|sw[FLRB]|slv[LR]|cape([FSB][LR])?)$/, push: 0.04, girth: 0.14, reach: 0.25, speed: 1.6, hz: 1.5, damp: 0.26, over: true },
    own: [
      { at: /^robe$/, over: 1.25, does: [ // the heap of it sinks in over the blow, and the thing starts out on the far side of it
        { bones: HEAP, turn: [-4, 0, 0], along: true, to: 0.26, hold: 0.2 },
        { bones: HEAP, turn: [6, 0, 0], along: true, from: 0.14, to: 1, hold: 0.5, late: 0.03 },
        { bones: /^sw[LR]$/, turn: [0, 0, 0], size: [3.2, 3.2, 3.2], side: 'far', from: 0.08, to: 0.75, hold: 0.45 },
        thrust(/^swB$/, 2.4, { from: 0.14, to: 0.8, hold: 0.4 }),
        { bones: /^cape[FS][LR]$/, turn: [0, 0, -20], side: 'far', from: 0.08, to: 0.75, hold: 0.4 },
        { bones: /^hemA\d\d$/, turn: [0, 0, -26], side: 'far', from: 0.12, to: 0.8, hold: 0.35 },
        breathes(9, { from: 0.02, to: 0.4 }),
      ] },
      { at: /^cape$/, over: 1.1, does: [ // it draws in its neck like a tortoise, that shoulder goes down, and the cape stands up round it
        { bones: /^cape[FS][LR]$/, turn: [0, 0, 30], side: 'pair', to: 0.8, hold: 0.45 },
        { bones: /^capeB[LR12]$/, turn: [-7, 0, 0], side: 'own', from: 0.03, to: 0.85, hold: 0.4 },
        { bones: CHEST, turn: [4, 0, -10], to: 0.95, hold: 0.5 },
        { bones: /^slv[LR]$/, turn: [0, 0, 24], from: 0.02, to: 0.85, hold: 0.45 },
        { bones: /^neck$/, turn: [16, 0, 0], from: 0.03, to: 0.95, hold: 0.5 },
        { bones: /^head$/, turn: [-14, 0, 10], from: 0.05, to: 1, hold: 0.5 },
      ] },
      { at: /^sleeve[LR]$|^bare$/, over: 1.15, does: [ // that side of it is wrenched round behind it, flute and all, and the sleeve drawn in under the cape: what is in there is not to be seen
        { bones: /^(hips|spine|chest)$/, turn: [-1, 8, 2], from: 0.02, to: 0.95, hold: 0.5, late: 0.03 },
        { bones: HEAD, turn: [0, -7, 5], from: 0.08, to: 1, hold: 0.45, late: 0.04 },
        { bones: /^cape[FS][LR]$/, turn: [0, 0, -14], from: 0.05, to: 0.9, hold: 0.45 },
        ...bothArms(12, -17, { from: 0.06, to: 0.92, hold: 0.5 }),
      ] },
      { at: /^mask$/, over: 1.4, does: [ // that must stay where it is: it goes down and away from you with it, and holds the silk to its breast with both sleeves
        { bones: HEAD, turn: [-8, 0, 0], along: true, to: 0.24, hold: 0.2 },
        { bones: HEAD, turn: [3, -4, -5], from: 0.12, to: 1, hold: 0.55, late: 0.03 },
        { bones: HEAP, turn: [5, -4, 0], from: 0.08, to: 0.97, hold: 0.55, late: 0.03 },
        ...bothArms(-10, -22, { from: 0.1, to: 0.92, hold: 0.5 }),
        stirs(4, { from: 0.05, to: 0.8 }),
      ] },
      { at: /^flute$/, over: 1.3, does: [ // that is hugged to it, and all the heap sits down over it; the mask looks out at you over it
        ...bothArms(18, -32, { from: 0.03, to: 0.92, hold: 0.55 }),
        { bones: /^(hips|spine|chest)$/, turn: [7, 0, 0], from: 0.04, to: 0.96, hold: 0.55, late: 0.03 },
        { bones: HEAD, turn: [-6, 0, 0], from: 0.08, to: 1, hold: 0.5, late: 0.04 },
      ] },
    ],
  },
  holds: [{ thing: 'flute', by: ['pawL', 'pawR'] }, { thing: 'bare', by: ['pawL'] }], // (`bare`: the paw that shows out of its sleeve as he comes)
  habits: [
    // The thing goes round under the robe, and he takes no notice of it.
    { every: [3, 6], over: 2.8, does: goesRound(1.7) },
    // The mask is inclined to you, and stays so, longer than one likes; and is set upright again.
    { every: [5, 10], over: 4.2, does: [
      { bones: HEAD, turn: [0, 4, 6.5], hold: 0.6, late: 0.05 },
      { bones: HEAP, turn: [1.5, 2, 2], from: 0.05, to: 0.95, hold: 0.55, late: 0.04 },
    ] },
    // It is breathed into from beneath; and there is more there than a breath.
    { every: [4, 8], over: 2, does: [breathes(11, { to: 0.6 }), breathes(-4, { from: 0.55, to: 1 }), stirs(3, { from: 0.1, to: 0.9 })] },
    // The paws feel for the holes of the flute, through the silk.
    { every: [5, 9], over: 1.8, does: [
      { bones: /^tipL$/, turn: [-26, 0, 0], side: 'own', beats: 2, to: 0.8 },
      { bones: /^tipR$/, turn: [-26, 0, 0], side: 'own', beats: 2, from: 0.2 },
      { bones: /^hang[AB][LR]$/, turn: [5, 0, 0], side: 'own', beats: 2, late: 0.06, to: 0.9 },
    ] },
  ],
};
