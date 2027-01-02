/**
 * Six limbs, each of many joints, about a globe with a snout that smells its way to you.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionStroke } from '../motionTypes';

/** What it sucks up goes along its snout to the head, a lump at a time. */
const swallows = (beats: number): readonly MotionStroke[] =>
  [4, 3, 2, 1, 0].map((k, i) => ({ bones: new RegExp(`^prob${k}$`), turn: [0, 0, 0], size: [0.2, 0.2, 0], side: 'own', beats, from: 0.05 * i, to: 0.8 + 0.05 * i }));

/** The claw of the struck limb, on its fore (`f`), its middle (`m`) or its hind pair (`h`), opened and shut on nothing. */
const clacks = (of: string, beats: number): readonly MotionStroke[] => [
  { bones: new RegExp(`^jawA${of}[LR]$`), turn: [15, 0, 0], beats, from: 0.12 },
  { bones: new RegExp(`^jawB${of}[LR]$`), turn: [-15, 0, 0], beats, from: 0.12 },
];

export const MOTION: Motion = {
  ...BEAST,
  rig: { hips: 'root', trunk: ['breast'], head: 'head', legs: [...legs('clawf*', 'f*0', 'pawf*', 'f*2'), ...legs('clawh*', 'h*0', 'pawh*', 'h*2')], hands: legs('pawm*', 'm*0', 'pawm*', 'm*2'), limbs: /^(m[LR]\d|pawm[LR]|prob\d)$/ },
  belly: { of: /^(root|low|breast|fur[MB])$/, clear: 0.015 }, // the globe of it hangs low among its limbs, and sinks lower as it feeds
  steps: { turn: { hips: 0.25, chest: 0.05, feet: 0.45 }, stride: [0.72, 1.32] },
  carriage: { hips: 5, chest: 4, list: 4, sway: 0.016, bob: 0.014, arms: 0, elbow: 0 },
  breath: { every: 3.2, chest: 1.2, shoulders: 0, belly: 0.6, winded: 1.2 },
  gaze: { chest: 0.15, yaw: 44, up: 30, down: 34, hz: 1.2 },
  waves: [
    { bones: /^prob[0-4]$/, deg: 5, every: 2.8, late: 0.16, deeper: 1.12, still: 0.3 },
    { bones: /^lock\d[ab]$/, deg: 4, every: 3, late: 0.2 },
    { bones: /^m[LR][1-4]$/, deg: 2, every: 3.6, late: 0.18 },
  ],
  swells: [{ bones: /^(low|breast|fur[BHTM]|gill\d[LR])$/, much: 0.035, every: 3.2, late: 0.15 }],
  soft: [
    { bones: /^head$/, hz: 2, damp: 0.5, share: 0.22, most: 8 },
    { bones: /^prob[1-4]$/, hz: 2.4, damp: 0.32, share: 0.35, most: 14 },
  ],
  adds: {
    arrive: [{ from: 24, to: 196, does: [...swallows(6), { bones: /^gill\d[LR]$/, turn: [0, 12, 0], side: 'pair', beats: 7 }, { bones: /^head$/, turn: [5, 0, 3], beats: 6, side: 'own' }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.035, 0.035, 0.035], beats: 5 }] }], // (it is at its meal, and sees nobody yet)
    phase: [{ from: 34, to: 102, does: [{ bones: /^root$/, turn: [0, 0, 3], move: [0, -0.012, 0], beats: 3, side: 'own' }, { bones: /^head$/, turn: [6, 0, -6], beats: 3, from: 0.05, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 15, 0], side: 'pair', beats: 3 }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.05, 0.05, 0.05], beats: 3 }] }], // (it is wrung three times, and all of it wrings)
    rhan_hum: [ // (the breath for it is drawn through every gill, and when it is out it hangs there empty)
      { from: 2, to: 30, does: [{ bones: /^gill\d[LR]$/, turn: [0, 16, 0], side: 'pair', beats: 2 }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.08, 0.08, 0.08], hold: 0.3 }, { bones: /^head$/, turn: [6, 0, 7], beats: 1.5, side: 'own' }, { bones: /^prob[0-4]$/, turn: [8, 0, 0], hold: 0.3, late: 0.03, side: 'own' }] },
      { from: 52, to: 86, does: [{ bones: /^gill\d[LR]$/, turn: [0, 16, 0], side: 'pair', beats: 3 }, { bones: /^head$/, turn: [5, 10, 8], beats: 1.5, side: 'own' }, { bones: /^root$/, turn: [0, 0, 3], move: [0.008, -0.02, 0], beats: 1, side: 'own' }] },
    ],
    rhan_stomp: [ // (the two paws are not one: the left goes up first and the right follows, the globe rolling under them)
      { from: 6, to: 46, does: [{ bones: /^breast$/, turn: [0, 5, 7], beats: 1, side: 'own' }, { bones: /^head$/, turn: [0, -6, -9], beats: 1, from: 0.1, side: 'own' }, { bones: /^fL[0-2]$/, turn: [-6, 0, 5], to: 0.7, side: 'own' }, { bones: /^fR[0-2]$/, turn: [6, 0, 5], to: 0.55, side: 'own' }, { bones: /^fR[0-2]$/, turn: [-6, 0, -4], from: 0.45, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 14, 0], side: 'pair', beats: 2 }] },
      { from: 62, to: 98, does: [{ bones: /^root$/, turn: [2, 0, 4], move: [0.012, -0.016, 0], beats: 1, side: 'own' }, { bones: /^head$/, turn: [0, 8, 8], beats: 1.5, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 14, 0], side: 'pair', beats: 2.5 }] },
    ],
    rhan_throne: [ // (squatting there it is not a stone: it is hauled back on its six ropes, all of its coat up, before they let it go)
      { from: 18, to: 47, does: [{ bones: /^root$/, turn: [-9, 0, 4], move: [0.01, -0.07, -0.075], side: 'own', hold: 0.4 }, { bones: /^head$/, turn: [-24, 0, -6], from: 0.05, side: 'own', hold: 0.4 }, { bones: /^prob[0-4]$/, turn: [-15, 0, 0], from: 0.1, late: 0.03, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 17, 0], side: 'pair', beats: 2.5 }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.1, 0.1, 0.1] }] },
      { from: 103, to: 138, does: [{ bones: /^root$/, turn: [0, 0, 4], move: [0.012, -0.018, 0], beats: 1, side: 'own' }, { bones: /^head$/, turn: [4, 10, 8], beats: 2, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 15, 0], side: 'pair', beats: 2.5 }] },
    ],
    rhan_proboscis: [ // (the globe of it is hauled back on its ropes and up, the head thrown back and the snout on end over it, as an elephant's; and what it has had is swallowed, a lump at a time)
      { from: 3, to: 36, does: [{ bones: /^head$/, turn: [-24, 9, 12], hold: 0.45, side: 'own' }, { bones: /^prob[0-4]$/, turn: [-16, 0, 0], from: 0.06, hold: 0.42, late: 0.02, side: 'own' }, { bones: /^breast$/, turn: [-6, 0, 0], hold: 0.45, side: 'own' }, { bones: /^root$/, turn: [-9, 0, -5], move: [0, 0.035, -0.06], hold: 0.45, side: 'own' }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.07, 0.07, 0.07], hold: 0.45 }, { bones: /^gill\d[LR]$/, turn: [0, 24, 0], side: 'pair', hold: 0.45 }] },
      { from: 55, to: 90, does: [...swallows(3), { bones: /^head$/, turn: [-7, 0, 5], beats: 1.5, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 11, 0], side: 'pair', beats: 3 }] },
      { from: 26, to: 86, loose: true, does: [{ bones: /^hide\d$/, turn: [-34, 0, 0], side: 'own', hold: 0.6 }, { bones: /^m[LR][0-2]$/, turn: [-5, 0, 0], side: 'pair', hold: 0.6 }] }, // (and what it has in its middle claws is held up to it)
    ],
    rhan_suckers: [ // (what it has it holds against all its little mouths, and the globe of it is worked down and forward over that, this way and that way)
      { from: 50, to: 89, does: [{ bones: /^root$/, turn: [-4, 0, 0], move: [0, -0.04, 0.08], hold: 0.35, side: 'own' }, { bones: /^root$/, turn: [0, 7, 6], move: [0.02, 0, 0], beats: 1.5, from: 0.1, side: 'own' }, { bones: /^head$/, turn: [9, 0, -8], beats: 1.5, from: 0.15, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 15, 0], side: 'pair', beats: 3 }] },
      { from: 44, to: 90, loose: true, does: [{ bones: /^hide\d$/, turn: [-34, 0, 0], side: 'own', hold: 0.5 }] },
    ],
    rhan_feast_3: [
      { from: 3, to: 32, does: [{ bones: /^head$/, turn: [-24, -9, -12], hold: 0.45, side: 'own' }, { bones: /^prob[0-4]$/, turn: [-16, 0, 0], from: 0.06, hold: 0.42, late: 0.02, side: 'own' }, { bones: /^breast$/, turn: [-6, 0, 0], hold: 0.45, side: 'own' }, { bones: /^root$/, turn: [-9, 0, 5], move: [0, 0.035, -0.06], hold: 0.45, side: 'own' }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.07, 0.07, 0.07], hold: 0.45 }, { bones: /^gill\d[LR]$/, turn: [0, 24, 0], side: 'pair', hold: 0.45 }] },
      { from: 51, to: 90, does: [...swallows(3), { bones: /^head$/, turn: [-7, 0, -5], beats: 1.5, side: 'own' }, { bones: /^gill\d[LR]$/, turn: [0, 11, 0], side: 'pair', beats: 3 }] },
      { from: 24, to: 86, loose: true, does: [{ bones: /^hide\d$/, turn: [-34, 0, 0], side: 'own', hold: 0.6 }, { bones: /^m[LR][0-2]$/, turn: [-5, 0, 0], side: 'pair', hold: 0.6 }] }, // (and what it has in its middle claws is held up to it)
    ],
  },
  // A bag of water slung between ropes that stay where they stand: a blow sets it swinging between them, and it sinks and rises and is wrung,
  // but it does not go far, or a paw would have to go under it. A globe has no spine to bend: what is a flank's or a belly's answer in
  // others is in its head, its gills, its coat and the limbs that are free. It is greedy before all: it guards its meal.
  hurt: {
    guard: 0, give: 1.7, pain: 0.25, looks: 0.5, draws: 1.2, clip: 0.25, slow: 0.78,
    knock: { far: 0.012, hz: 1.4, damp: 0.4, tilt: 3 },
    dent: { bones: /^(low|breast|fur[BHTM])$/, push: 0.028, girth: 0.09, reach: 0.28, speed: 1.6, hz: 2.2, damp: 0.24, over: true },
    shy: [{ bones: /^prob\d$/, deg: 15, reach: 0.7 }, { bones: /^lock\d[ab]$/, deg: 10, reach: 0.3 }],
    shrinks: [{ bones: /^prob\d$/, by: 0.4 }],
    own: [
      { over: 1, does: [{ bones: /^gill0[LR]$/, turn: [0, 18, 0], side: 'pair', beats: 1.5 }, { bones: /^gill1\w*$/, turn: [0, 9, 0], side: 'pair', beats: 1.5 }, shaped({ gill: 0.38 }, { hold: 0.5 })] },
      // the globe: it sags on its ropes and is thrown up by them again, the coat of mouths on end, the snout tucked under
      { at: /^(body|fur)$/, over: 1.25, does: [{ bones: /^root$/, turn: [-9, 0, 0], move: [0, -0.095, -0.03], to: 0.6, hold: 0.3, along: true }, { bones: /^root$/, turn: [4, 0, 0], move: [0, 0.045, 0.015], from: 0.42, along: true }, { bones: /^fur[BHTM]$/, turn: [0, 0, 0], size: [0.07, 0.07, 0.07], hold: 0.5, to: 0.75 }, { bones: /^head$/, turn: [19, 0, 0], hold: 0.55, along: true }, { bones: /^prob[0-4]$/, turn: [12, 0, 0], from: 0.05, hold: 0.55, late: 0.03, along: true }, { bones: /^m[LR][0-2]$/, turn: [-9, 0, 0], side: 'pair', hold: 0.5, late: 0.03 }] },
      // the meal: what it has it holds: the middle claws hug it in, and all the head goes down over it
      { at: /^meal$/, over: 1.4, does: [{ bones: /^root$/, turn: [8, 0, 0], move: [0, -0.085, 0.01], hold: 0.6 }, { bones: /^m[LR][12]$/, turn: [-10, 0, 0], hold: 0.65, late: 0.03, side: 'pair' }, { bones: /^head$/, turn: [16, 0, 0], from: 0.08, hold: 0.62 }, { bones: /^prob[0-4]$/, turn: [9, 0, 0], from: 0.12, hold: 0.6, late: 0.03 }] },
      // the head: it is dragged down and aside with its three eyes shut, and shaken
      { at: /^head$/, not: /^locks$/, over: 1.2, does: [{ bones: /^head$/, turn: [15, -14, 15], hold: 0.5 }, { bones: /^head$/, turn: [0, 11, 0], from: 0.42, beats: 2.5 }, { bones: /^prob[0-2]$/, turn: [15, 0, 0], hold: 0.5, late: 0.04 }, { bones: /^root$/, turn: [2, 0, 2], move: [-0.008, -0.045, -0.006], hold: 0.55 }, shaped({ lid0: 0.95, lid1: 0.95, lid2: 0.95 }, { to: 0.65, hold: 0.65 })] },
      // the snout: that is snatched up out of the way, rolled in on itself, the head thrown back over it and the globe hauled up after it
      { at: /^proboscis$/, over: 1.3, does: [{ bones: /^head$/, turn: [-24, 0, 0], hold: 0.6 }, { bones: /^breast$/, turn: [-3, 0, 0], hold: 0.55, from: 0.04 }, { bones: /^root$/, turn: [-3, 0, 0], move: [0, 0.03, -0.008], hold: 0.6, from: 0.04 }, { bones: /^prob[0-4]$/, turn: [21, 0, 0], hold: 0.6, late: 0.025 }, { bones: /^head$/, turn: [0, 9, 9], from: 0.4, beats: 2 }, shaped({ lid1: 0.8, lid2: 0.8 }, { to: 0.5, hold: 0.62 })] },
      // its locks: they are snatched in, and the head only laid over after them
      { at: /^locks$/, over: 0.9, does: [{ bones: /^head$/, turn: [5, -9, 15], hold: 0.4, from: 0.1 }, { bones: /^head$/, turn: [0, 0, -9], beats: 2.5, from: 0.4 }, { bones: /^lock\d[abc]$/, turn: [-16, 0, 0], beats: 2, late: 0.05 }] },
      // a limb in front: that rope of the six gives, and the whole globe rolls over into the gap it leaves, the head rolled with it, and is hauled up again by the others
      { at: /^limb[LR]$/, over: 1.35, does: [{ bones: /^root$/, turn: [5, 0, -15], move: [0.045, -0.085, 0.02], to: 0.85, hold: 0.45 }, { bones: /^breast$/, turn: [3, 0, -6], to: 0.85, hold: 0.45 }, { bones: /^f[LR][1-3]$/, turn: [-9, 0, 15], hold: 0.45, to: 0.75, late: 0.03 }, { bones: /^head$/, turn: [-6, 9, -13], from: 0.04, hold: 0.5 }, { bones: /^prob[1-4]$/, turn: [0, 11, 0], from: 0.25, beats: 3, late: 0.03 }, ...clacks('f', 2.5)] },
      // its claw in front: it rears off that, the front of it hauled up and back and the snout thrown on end, and comes down with a grunt
      { at: /^fore(paw|claw)[LR]$/, over: 1.35, does: [{ bones: /^root$/, turn: [-15, 0, 4], move: [-0.02, 0.05, -0.065], to: 0.78, hold: 0.4 }, { bones: /^root$/, turn: [3, 0, 0], move: [0, -0.03, 0.01], from: 0.68 }, { bones: /^breast$/, turn: [-6, 0, 0], to: 0.78, hold: 0.4 }, { bones: /^f[LR][1-3]$/, turn: [-12, 0, 11], hold: 0.45, to: 0.75, late: 0.03 }, { bones: /^head$/, turn: [-19, 8, 7], from: 0.03, to: 0.8, hold: 0.45 }, { bones: /^prob[0-4]$/, turn: [-15, 0, 0], from: 0.05, to: 0.8, hold: 0.42, late: 0.02 }, ...clacks('f', 3.5)] },
      // one of the middle pair: it is hauled up to the flank, and all of it draws itself up off the ground and away over its other limbs, and looks under itself for who is there
      { at: /^(limb|claw)[LR]2$/, over: 1.2, does: [{ bones: /^root$/, turn: [3, 0, 12], move: [-0.05, 0.055, 0], hold: 0.55 }, { bones: /^m[LR][0-2]$/, turn: [-8, 0, 0], side: 'far', hold: 0.6, late: 0.03 }, { bones: /^head$/, turn: [19, 24, -10], from: 0.06, hold: 0.55 }, { bones: /^prob[1-4]$/, turn: [5, 10, 0], from: 0.1, hold: 0.5, late: 0.03 }, ...clacks('m', 3)] },
      // one behind: it sits down on that haunch, its front heaved up, and the head comes round over the shoulder
      { at: /^(limb|claw)[LR]3$/, over: 1.4, does: [{ bones: /^root$/, turn: [-13, 0, -7], move: [0.02, -0.075, -0.04], hold: 0.55 }, { bones: /^h[LR][13]$/, turn: [0, 0, 15], hold: 0.45, to: 0.75, late: 0.03 }, { bones: /^breast$/, turn: [-3, 3, 0], from: 0.08, hold: 0.6 }, { bones: /^head$/, turn: [-9, 30, 7], from: 0.1, hold: 0.62 }, { bones: /^prob[1-4]$/, turn: [-9, 0, 0], from: 0.15, hold: 0.55, late: 0.03 }, ...clacks('h', 2.5)] },
    ],
  },
  habits: [ // The snout goes out and smells you; the gills flare; the claws of a spare limb open and shut.
    { every: [2.5, 5.5], over: 1.9, does: [{ bones: /^prob[0-4]$/, turn: [-8, 0, 0], hold: 0.4, late: 0.04 }, { bones: /^prob[1-4]$/, turn: [0, 9, 0], beats: 2, from: 0.2 }] },
    { every: [3, 7], over: 1, does: [{ bones: /^gill\d[LR]$/, turn: [0, 21, 0], side: 'pair', beats: 1.5 }] },
    { every: [3, 6], over: 1.3, does: [{ bones: /^m[LR][0-2]$/, turn: [-7, 0, 6] }, { bones: /^jawAm[LR]$/, turn: [14, 0, 0], beats: 2 }, { bones: /^jawBm[LR]$/, turn: [-14, 0, 0], beats: 2 }] },
    { every: [5, 10], over: 2, does: [{ bones: /^head$/, turn: [0, 11, 11], beats: 1 }, { bones: /^breast$/, turn: [0, 0, 5], beats: 1 }] },
  ],
};
