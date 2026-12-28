/**
 * How the great adversaries that are built like nothing else carry themselves (docs/BOSS_MOTION.md): the masses, the things that hang in
 * the air, the robes with something in them, and those that never leave where they are. Data only, by the name of their model.
 */

import type { Motion } from './motionTypes';
import { HANGING, MASS } from './motionKinds';
import { arms, legs } from './motionRigs';

export const STRANGE_MOTION: Readonly<Record<string, Motion>> = {
  // A congeries of bubbles that rolls: the lip of it goes the way it goes, the skirts run back along it, and what it puts out comes after.
  shoggoth: {
    ...MASS,
    rig: { hips: 'core', trunk: ['crown'], limbs: /^pod[LR]\d_\d$/ },
    surges: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/,
    waves: [
      { bones: /^(core|crown)$/, deg: 1.8, every: 6, late: 0.24 },
      { bones: /^pod[LR]\d_\d$/, deg: 4.5, every: 4, late: 0.17, deeper: 1.12 },
    ],
    swells: [{ bones: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/, much: 0.055, every: 4, late: 0.2 }],
    soft: [
      { bones: /^crown$/, hz: 1.7, damp: 0.32, share: 0.35, most: 9 },
      { bones: /^flank[LR]$/, hz: 2, damp: 0.32, share: 0.3, most: 8 },
      { bones: /^pod[LR]\d_[1-4]$/, hz: 2.2, damp: 0.3, share: 0.35, most: 14 },
    ],
    hurt: { // nothing in it to break: the blade sinks in, the dent runs out round it in a ring, the pods beside it are pulled in, and the mouth comes open on what it was taught to say
      guard: 0, give: 1.2, draws: 1.25,
      dent: { bones: /^(core|belly|crown|flank[LR]|skirt[FBLR]|eye\d+)$/, push: 0.06, girth: 0.16, reach: 0.4, speed: 2.2, hz: 1.7, damp: 0.19 },
      shy: [{ bones: /^pod[LR]\d_\d$/, deg: 17, reach: 0.5 }],
      own: [{ at: /^limb$/, over: 1.1, does: [{ bones: /^core$/, turn: [-4, 0, 7], hold: 0.25 }, { bones: /^crown$/, turn: [-5, 0, 9], hold: 0.25 }] }, { over: 1, does: [{ bones: /^mawLipD$/, turn: [16, 0, 0], hold: 0.4 }, { bones: /^mawLipU$/, turn: [-12, 0, 0], hold: 0.4 }] }],
    },
  },
  shoggoth_boss: {
    ...MASS,
    rig: { hips: 'belly', trunk: ['core', 'chest'], head: 'crown', limbs: /^pod[LR]\d_\d$/ },
    surges: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/,
    waves: [
      { bones: /^(core|chest|crown)$/, deg: 1.7, every: 4.8, late: 0.2 },
      { bones: /^crest[LR]$/, deg: 2.6, every: 4.2, late: 0 },
      { bones: /^pod[LR]\d_\d$/, deg: 2.8, every: 3.4, late: 0.15, deeper: 1.08, still: 0.2 },
    ],
    swells: [{ bones: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/, much: 0.05, every: 3.8, late: 0.17 }],
    soft: [
      { bones: /^(chest|crown)$/, hz: 1.7, damp: 0.34, share: 0.25, most: 7 },
      { bones: /^crest[LR]$/, hz: 2.2, damp: 0.32, share: 0.35, most: 10 },
      { bones: /^pod[LR]\d_[1-5]$/, hz: 2.4, damp: 0.32, share: 0.28, most: 11 },
    ],
    hurt: { // the same, and the size of a house: the ring takes its time, and all the eyes on the way ride over it
      guard: 0, give: 1.4, draws: 1.25,
      dent: { bones: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR]|eye\d+)$/, push: 0.042, girth: 0.14, reach: 0.34, speed: 1.6, hz: 1.6, damp: 0.17 },
      shy: [{ bones: /^pod[LR]\d_\d$/, deg: 12, reach: 0.4 }],
      own: [{ at: /^limb$/, over: 1.2, does: [{ bones: /^(core|chest)$/, turn: [-3, 0, 5], hold: 0.25 }, { bones: /^crown$/, turn: [-3, 0, 6], hold: 0.25 }] }, { over: 1.1, does: [{ bones: /^mawLipD$/, turn: [15, 0, 0], hold: 0.4 }, { bones: /^mawLipU$/, turn: [-11, 0, 0], hold: 0.4 }] }],
    },
  },
  // Only partly material, and borne on a wind: it hangs, lies over into its way, and what trails from it trails late.
  flying_polyp: {
    ...HANGING,
    rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
    hover: { far: 0.016, up: 0.026, every: 5 },
    waves: [
      { bones: /^(base|core|mid|crown)$/, deg: 2.8, every: 5, late: 0.19 },
      { bones: /^pod[LR]\d_\d$/, deg: 6, every: 3.4, late: 0.18, deeper: 1.18, still: 0.2 },
      { bones: /^siphon$/, deg: 6, every: 3, late: 0 },
    ],
    swells: [{ bones: /^(base|core|mid|crown)$/, much: 0.06, every: 3.8, late: 0.2 }],
    soft: [
      { bones: /^(mid|crown|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 9 },
      { bones: /^pod[LR]\d_\d$/, hz: 2, damp: 0.28, share: 0.4, most: 18 },
    ],
    hurt: { // only partly matter, and borne on a wind: it is blown away on the blow, rolls over with it, and rights itself; what trails from it is drawn in
      guard: 0, pain: 0.6, give: 1.5, draws: 1.2, knock: { far: 0.095, hz: 0.75, damp: 0.5, tilt: 5, drop: 0.02, spin: 25 },
      dent: { bones: /^(base|core|mid|crown)$/, push: 0.055, girth: 0.17, reach: 0.35, speed: 2, hz: 1.5, damp: 0.18 },
      shy: [{ bones: /^pod[LR]\d_\d$/, deg: 19, reach: 0.5 }],
      own: [
        { over: 1, does: [{ bones: /^siphon$/, turn: [18, 0, 11], beats: 2 }] },
        { not: /^limb$/, over: 1.7, does: [{ bones: /^(core|mid|crown)$/, turn: [-6, 4, 6], beats: 1.5, late: 0.1, hold: 0.1 }] },
        { at: /^limb$/, over: 1.5, does: [{ bones: /^base$/, turn: [0, 9, -13], hold: 0.2 }, { bones: /^(core|mid|crown)$/, turn: [2, 3, -5], late: 0.08, hold: 0.2 }] }, // (it is pulled over on the side that was cut)
      ],
    },
  },
  flying_polyp_boss: {
    ...HANGING,
    rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
    hover: { far: 0.012, up: 0.02, every: 4.6 },
    waves: [
      { bones: /^(base|core|mid|crown)$/, deg: 2.4, every: 4.4, late: 0.18 },
      { bones: /^pod[LR]\d_\d$/, deg: 5, every: 3, late: 0.17, deeper: 1.15, still: 0.2 },
      { bones: /^curl\d+_\d$/, deg: 2.6, every: 2.8, late: 0.12, deeper: 1.05, still: 0.3 },
      { bones: /^siphon$/, deg: 5, every: 2.8, late: 0 },
    ],
    swells: [{ bones: /^(base|core|mid|crown)$/, much: 0.055, every: 3.4, late: 0.2 }],
    soft: [
      { bones: /^(mid|crown|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 8 },
      { bones: /^(pod[LR]\d|curl\d+)_\d$/, hz: 2.2, damp: 0.3, share: 0.32, most: 13 },
    ],
    hurt: {
      guard: 0, pain: 0.6, give: 1.6, draws: 1.2, knock: { far: 0.075, hz: 0.75, damp: 0.5, tilt: 4.5, drop: 0.015, spin: 22 },
      dent: { bones: /^(base|core|mid|crown)$/, push: 0.044, girth: 0.15, reach: 0.32, speed: 1.6, hz: 1.4, damp: 0.17 },
      shy: [{ bones: /^pod[LR]\d_\d$/, deg: 16, reach: 0.4 }, { bones: /^curl\d+_\d$/, deg: 8, reach: 0.3 }],
      own: [
        { over: 1.1, does: [{ bones: /^siphon$/, turn: [17, 0, 10], beats: 2 }] },
        { not: /^limb$/, over: 1.7, does: [{ bones: /^(core|mid|crown)$/, turn: [-5, 3, 5], beats: 1.5, late: 0.1, hold: 0.1 }] },
        { at: /^limb$/, over: 1.5, does: [{ bones: /^base$/, turn: [0, 8, -11], hold: 0.2 }, { bones: /^(core|mid|crown)$/, turn: [2, 3, -4], late: 0.08, hold: 0.2 }] },
      ],
    },
  },
  // Only by analogy a colour, and only by analogy a body: it leans into its way as a flame does, and the whole of it wavers.
  colour_out_of_space: {
    ...HANGING,
    rig: { hips: 'whorl', limbs: /^arm[LR][abc]$/ },
    lean: { start: 0.8, pace: 10, most: 17 },
    hover: { far: 0.014, up: 0.014, every: 4.4 },
    soft: [{ bones: /^(s[1-4]|lick\d[bc]|arm[LR][bc]|stream\d[bc])$/, hz: 2, damp: 0.3, share: 0.35, most: 16 }],
    hurt: { // there is nothing there for steel: it comes open about the blade, leans from it as a flame does from a hand, and is whole again
      guard: 0, pain: 0, give: 1.2, draws: 1.2, back: 0.7, knock: { far: 0.06, hz: 0.75, damp: 0.5, tilt: 5, spin: 18 },
      dent: { bones: /^(whorl|s\d|lick\d[abc]|arm[LR][abc])$/, push: 0.075, girth: 0.26, reach: 0.25, speed: 3, hz: 0.75, damp: 1, parts: true },
    },
  },
  // Something misshapen, thrown down a well and never fed: it cannot climb, it turns what face it has up to the light and works its limbs.
  curwen_pit_thing: {
    rig: { hips: 'hulk', trunk: [], head: 'crown', limbs: /^(long[A-E]|hand[ABC]|stump)$/ },
    steps: null,
    gaze: { chest: 0, yaw: 52, up: 46, down: 14, hz: 0.8 },
    drive: { back: 0.02, down: 0.05, pitch: 6, twist: 0 },
    waves: [
      { bones: /^hulk$/, deg: 1.7, every: 5, late: 0 },
      { bones: /^(long[ABC]|hand[ABC]|stump)$/, deg: 3.4, every: 3.8, late: 0.2 },
      { bones: /^maw$/, deg: 3, every: 3.2, late: 0 },
    ],
    swells: [{ bones: /^(pith|hulk|crown)$/, much: 0.045, every: 3.4, late: 0.16 }],
    soft: [
      { bones: /^crown$/, hz: 1.9, damp: 0.42, share: 0.3, most: 10 },
      { bones: /^(long[BC]|hand[ABC])$/, hz: 2.6, damp: 0.36, share: 0.4, most: 16 },
    ],
    hurt: { // never fed, and it knows nothing but to cringe: the limb is snatched in to it, all of it sinks down on itself, and what face it has goes up to you and opens
      guard: 0, give: 1.2, pain: 1.5, looks: 0.6, draws: 0.9, knock: { far: 0.014, hz: 1.6, damp: 0.7, drop: 0.04 },
      dent: { bones: /^(pith|hulk|crown)$/, push: 0.016, girth: 0.08, reach: 0.3, speed: 1.8, hz: 2, damp: 0.22, over: true },
      shy: [{ bones: /^(long[A-C]|hand[ABC]|stump)$/, deg: 12, reach: 0.6 }],
      own: [{ over: 1.2, does: [{ bones: /^crown$/, turn: [-13, 0, 0], from: 0.15 }, { bones: /^maw$/, turn: [11, 0, 0], beats: 1.5, from: 0.1 }] }],
    },
  },
  // Borne up on a black thing's wings, whose two sides do not beat to the frame together; the three-lobed eye stays on you.
  haunter_of_the_dark: {
    ...HANGING,
    rig: { hips: 'mass', trunk: [], head: 'hood' },
    lean: { start: 0.7, pace: 10, most: 16 },
    hover: { far: 0.016, up: 0.022, every: 4.6 },
    gaze: { chest: 0, yaw: 44, up: 20, down: 46, hz: 1.2 },
    waves: [
      { bones: /^wing[LR][3-6][ab]$/, deg: 4, every: 2.7, late: 0.2 },
      { bones: /^wing[LR][12]$/, deg: 2.4, every: 3.9, late: 0.15 },
      { bones: /^(fore|back|side[LR]|skirt)$/, deg: 2.6, every: 3.6, late: 0.2 },
    ],
    swells: [{ bones: /^(mass|hood|fore|back|side[LR]|skirt)$/, much: 0.055, every: 3.8, late: 0.16 }],
    soft: [
      { bones: /^hood$/, hz: 2, damp: 0.45, share: 0.3, most: 9 },
      { bones: /^wing[LR][3-6][ab]$/, hz: 2.4, damp: 0.34, share: 0.35, most: 14 },
      { bones: /^skirt$/, hz: 1.8, damp: 0.32, share: 0.4, most: 13 },
    ],
    hurt: { // its wings miss a beat and it drops out of the air, tipping over the way it was struck; then it beats itself up again
      guard: 0, pain: 0.9, give: 1.3, looks: 0.7, knock: { far: 0.07, hz: 0.8, damp: 0.5, tilt: 6, drop: 0.1, spin: 23 },
      dent: { bones: /^(mass|hood|fore|back|side[LR]|skirt)$/, push: 0.024, girth: 0.09, reach: 0.3, speed: 2, hz: 1.8, damp: 0.2, over: true },
      own: [{ over: 1.3, does: [{ bones: /^wing[LR][12]$/, turn: [0, 0, -13], side: 'pair', to: 0.45, hold: 0.1 }, { bones: /^wing[LR]1$/, turn: [0, 0, 21], side: 'pair', from: 0.35, beats: 2.5, hold: 0.2 }, { bones: /^wing[LR][3-6][ab]$/, turn: [0, 0, -7], side: 'pair', from: 0.35, beats: 2.5, late: 0.05 }] }],
    },
  },
  // It never leaves its chair, and nothing in it breathes: a mask and a pair of gloves, worked from elsewhere.
  whisperer: {
    rig: { hips: 'hips', trunk: ['belly', 'chest'], neck: ['neck'], head: 'head', arms: arms(null, 'upperArm*', 'foreArm*', 'hand*', [0, 0]) },
    steps: null,
    late: { head: 1.6, fore: 1.2, hand: 2.4, digits: 3.6 },
    soft: [
      { bones: /^head$/, hz: 2.6, damp: 0.4, share: 0.3, most: 8 },
      { bones: /^hand[LR]$/, hz: 3.4, damp: 0.42, share: 0.35, most: 12 },
    ],
    still: { share: 0, why: 'what sits in the chair is a mask and a pair of gloves: nothing in them breathes' },
    hurt: { // wax, and gloves, and a dressing gown: the chair rocks with it, the head lolls over, and nothing in it puts itself right but by its weight
      give: 1.1, back: 0.8, damp: 0.55, pain: 0, guard: 0, looks: 0, clip: 0.5, knock: { far: 0.004, hz: 1.2, damp: 0.4 },
      own: [
        { at: /^chair$/, over: 1.4, does: [{ bones: /^root$/, turn: [-3.6, 0, 3], beats: 2, hold: 0.05 }, { bones: /^table$/, turn: [3.2, 0, -2.6], beats: 2, hold: 0.05 }, { bones: /^head$/, turn: [7, 0, -5], beats: 1.5, from: 0.08 }] },
        { not: /^chair$/, over: 1.2, does: [{ bones: /^root$/, turn: [-1.6, 0, 1.4], beats: 1.5, hold: 0.1 }, { bones: /^table$/, turn: [1.4, 0, -1.2], beats: 1.5, hold: 0.1 }] },
        { not: /^chair$/, over: 1.8, does: [{ bones: /^(neck|head)$/, turn: [5, -6, 11], hold: 0.45 }] },
      ],
    },
  },
  // One of the Outer Ones, held up by its wings: the many-jointed legs hang under it and come after it.
  whisperer_eldritch: {
    ...HANGING,
    rig: { hips: 'thorax', trunk: [], head: 'head', limbs: /^(leg[ABC][LR]\d|nip[ABC][LR]|abd\d)$/ },
    hover: { far: 0.012, up: 0.02, every: 3.8 },
    gaze: { chest: 0, yaw: 48, up: 32, down: 40, hz: 2.2 },
    lean: { start: 0.55, pace: 9, most: 14 },
    waves: [
      { bones: /^abd[1-4]$/, deg: 3, every: 3.4, late: 0.17, deeper: 1.15 },
      { bones: /^leg[ABC][LR][1-3]$/, deg: 4.2, every: 3, late: 0.2, still: 0.1 },
    ],
    swells: [{ bones: /^abd[1-4]$/, much: 0.045, every: 1.5, late: 0.13, tall: 0.4 }],
    soft: [
      { bones: /^head$/, hz: 3, damp: 0.5, share: 0.25, most: 9 },
      { bones: /^abd[1-4]$/, hz: 2.6, damp: 0.34, share: 0.3, most: 11 },
      { bones: /^(leg[ABC][LR][23]|nip[ABC][LR])$/, hz: 3, damp: 0.32, share: 0.4, most: 17 },
    ],
    hurt: { // it drops as its wings miss, every jointed leg snatched in under it and its body curled over them, and it buzzes itself level again; struck in a wing it goes over on that side
      guard: 0, looks: 0.6, slow: 0.85, draws: 0.8, knock: { far: 0.05, hz: 1, damp: 0.5, tilt: 4, drop: 0.05, spin: 24 },
      shy: [{ bones: /^leg[ABC][LR][1-3]$/, deg: 12, reach: 1 }, { bones: /^feel[LMR]\d$/, deg: 16, reach: 0.6 }],
      own: [
        { not: /^wing$/, over: 1, does: [{ bones: /^wingArm[LR]$/, turn: [0, 0, 14], side: 'pair', beats: 5 }, { bones: /^abd[1-4]$/, turn: [-9, 0, 0], hold: 0.35, late: 0.04 }] },
        { at: /^wing$/, over: 1.3, does: [{ bones: /^thorax$/, turn: [0, 0, -17], hold: 0.25 }, { bones: /^wingArm[LR]$/, turn: [0, 38, -26], hold: 0.35 }, { bones: /^wingF\d[LR]$/, turn: [0, 24, 0], hold: 0.35, late: 0.03 }] }, // (that one is folded in, and the other beats for two)
        { at: /^wing$/, over: 1.3, does: [{ bones: /^wingArm[LR]$/, turn: [0, 0, 24], side: 'far', beats: 6, hold: 0.4 }, { bones: /^abd[1-4]$/, turn: [-4, 0, 9], hold: 0.25, late: 0.05 }] },
      ],
    },
  },
  // "A gelatin, a slime, yet it had shapes, a thousand shapes of horror": what comes up in it goes under again, and it is never of one form.
  the_unnamable: {
    ...MASS,
    rig: { hips: 'bulk', trunk: [], limbs: /^(horns|hoof|hand[LR])$/ },
    lean: { start: 0.55, pace: 5, most: 12 },
    surges: /^(bulk|base|fore[LR]|lip|back|side[LR]|top)$/,
    waves: [
      { bones: /^bulk$/, deg: 2.4, every: 4.4, late: 0 },
      { bones: /^(fore[LR]|back|side[LR]|top|lip)$/, deg: 4.2, every: 3.6, late: 0.1 },
      { bones: /^(horns|hoof|hand[LR])$/, deg: 5, every: 3.2, late: 0 },
    ],
    swells: [{ bones: /^(bulk|base|fore[LR]|back|side[LR]|top|lip)$/, much: 0.085, every: 3.4, late: 0.17, still: 0.3 }],
    soft: [{ bones: /^(fore[LR]|back|side[LR]|top|lip|horns|hoof|hand[LR])$/, hz: 2, damp: 0.3, share: 0.35, most: 12 }],
    hurt: { // "a gelatin, a slime, yet it had shapes": the blade goes into it as into a bog, and the horns, the hoof and the hands that stand out of it near there are drawn under
      guard: 0, give: 1.3, pain: 0.9,
      dent: { bones: /^(bulk|base|fore[LR]|lip|back|side[LR]|top|eye\d)$/, push: 0.07, girth: 0.22, reach: 0.4, speed: 2, hz: 1.5, damp: 0.18 },
      shy: [{ bones: /^(horns|hoof|hand[LR])$/, deg: 32, reach: 0.8 }],
      own: [{ at: /^limb$/, over: 1.2, does: [{ bones: /^bulk$/, turn: [-7, 0, 8], hold: 0.25 }, { bones: /^(horns|hoof|hand[LR])$/, turn: [-26, 0, 0], hold: 0.4 }, { bones: /^top$/, turn: [-9, 0, 6], hold: 0.25 }] }],
    },
  },
  // A vapour with half a face in it that leans out of the floor; its head tilts slowly, and mocks.
  shunned_house_entity: {
    rig: { hips: 'v1', trunk: ['v2', 'v3', 'v4'], head: 'head', limbs: /^grope[LR][abc]$/ },
    steps: null,
    gaze: { chest: 0.4, yaw: 48, up: 18, down: 44, hz: 0.55 },
    drive: { back: 0.03, down: 0.03, pitch: 6, twist: 0 },
    waves: [
      { bones: /^v[1-4]$/, deg: 2.8, every: 6, late: 0.17 },
      { bones: /^head$/, deg: 4.5, every: 9, late: 0, axes: [0.3, 1] },
      { bones: /^(reek|fume)\d[abc]?$/, deg: 5.5, every: 4.6, late: 0.17, deeper: 1.12 },
      { bones: /^grope[LR][abc]$/, deg: 4.5, every: 4, late: 0.18, still: 0.1 },
      { bones: /^creep\d[abc]$/, deg: 3, every: 5, late: 0.17, axes: [1, 0.2] },
    ],
    swells: [{ bones: /^(reek|v[1-4])$/, much: 0.06, every: 5, late: 0.18 }],
    soft: [
      { bones: /^(v4|head)$/, hz: 1.4, damp: 0.4, share: 0.3, most: 9 },
      { bones: /^grope[LR][bc]$/, hz: 2, damp: 0.34, share: 0.4, most: 15 },
    ],
    hurt: { // a vapour, with half a face: it comes apart round the blade and together again, the hands in it feel after the place, and the face tilts over the other way and mocks
      guard: 0, pain: 0.7, give: 1.3, back: 0.6, looks: 0.3, clip: 0.9,
      dent: { bones: /^(v[1-4]|reek\d?[abc]?|fume\d|lap)$/, push: 0.085, girth: 0.32, reach: 0.25, speed: 2, hz: 0.7, damp: 1, parts: true },
      shy: [{ bones: /^grope[LR][abc]$/, deg: 14, after: 'place', reach: 0.9 }],
      own: [
        { not: /^(elbow|head)$/, over: 2, does: [{ bones: /^v[34]$/, turn: [4, 3, 4], from: 0.08, hold: 0.4 }, { bones: /^head$/, turn: [-6, 10, 21], from: 0.12, hold: 0.45 }] },
        { at: /^head$/, over: 2.2, does: [{ bones: /^v[1-4]$/, turn: [-5, -2, 0], to: 0.5, hold: 0.2, late: 0.03 }, { bones: /^head$/, turn: [-16, -20, -14], hold: 0.45 }] }, // (struck in what face it has it is blown back like smoke, and leans in again the closer)
        { at: /^elbow$/, over: 1.4, does: [{ bones: /^elbow$/, turn: [-6, 0, -9], hold: 0.3, side: 'own' }, { bones: /^elbow[AK]$/, turn: [-9, 0, 0], hold: 0.3, side: 'own' }] },
      ],
    },
  },
  // The window, and what plays at it: the curtains breathe with what is outside; the player looks at nothing, and has not for a long time.
  zann_window_thing: {
    rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head' },
    steps: null,
    waves: [
      { bones: /^cur[LR][ab][1-7]$/, deg: 1.6, every: 4.4, late: 0.11, deeper: 1.08, still: 0.5 },
      { bones: /^fume\d\d$/, deg: 5, every: 4, late: 0.17 },
      { bones: /^case[LR]$/, deg: 1.2, every: 6, late: 0, axes: [0, 1] },
    ],
    soft: [
      { bones: /^head$/, hz: 2, damp: 0.34, share: 0.4, most: 13 },
      { bones: /^hand[LR]$/, hz: 3.2, damp: 0.4, share: 0.25, most: 9 },
    ],
    hurt: { // it is the window that takes it: whatever was struck of that bangs or streams, and the rest of it rattles; he starts in his chair, his head goes over, and he does not stop playing
      guard: 0, give: 0.8, pain: 0.4, looks: 0, knock: { far: 0.004, hz: 1.6, damp: 0.8 },
      own: [
        { at: /^frame$/, over: 1, does: [
          { bones: /^frame$/, turn: [-1.7, 0, 1.3], beats: 3, hold: 0, side: 'own' }, // (all of it shudders on its sill)
          { bones: /^case[LR]$/, turn: [0, 17, 0], side: 'pair', beats: 2.5, hold: 0.1 },
          { bones: /^shut$/, turn: [0, 13, 0], side: 'own', beats: 2.5, hold: 0.1 },
          { bones: /^cur[LR][ab][1-6]$/, turn: [-3, 0, 0], side: 'own', hold: 0.15, late: 0.03 },
        ] },
        { at: /^casement[LR]$/, over: 1.4, does: [{ bones: /^case[LR]$/, turn: [0, 38, 0], beats: 1.5, hold: 0.1 }, { bones: /^frame$/, turn: [-0.7, 0, 0.6], beats: 3, side: 'own', to: 0.6 }] },
        { at: /^shutter$/, over: 1.6, does: [{ bones: /^shut$/, turn: [0, 34, 0], beats: 1.5, side: 'own', hold: 0.1 }, { bones: /^frame$/, turn: [-0.7, 0, -0.6], beats: 3, side: 'own', to: 0.6 }] },
        { at: /^curtain[LR]$/, over: 1.6, does: [{ bones: /^cur[LR][ab][1-6]$/, turn: [-10, 0, 0], hold: 0.15, late: 0.04 }, { bones: /^cur[LR][ab][1-6]$/, turn: [-3, 0, 0], side: 'far', from: 0.15, hold: 0.15, late: 0.04 }] },
        { at: /^(coat|arm[LR])$/, over: 1.2, does: [{ bones: /^(spine|chest)$/, turn: [7, 9, 5], hold: 0.2 }, { bones: /^(neck|head)$/, turn: [-7, -6, 4], from: 0.1, hold: 0.25 }, { bones: /^armR$/, turn: [0, 0, -16], beats: 1.5, side: 'own' }] }, // (the bow skids)
        { at: /^head$/, over: 1.9, does: [{ bones: /^(neck|head)$/, turn: [-4, -13, 17], hold: 0.45 }, { bones: /^chest$/, turn: [-4, 0, 4], hold: 0.2 }] }, // (it goes over, and stays over)
        { at: /^(chair|legs|viol)$/, over: 1.2, does: [{ bones: /^seat$/, turn: [-3, 0, 3], beats: 2, hold: 0.05 }, { bones: /^viol$/, turn: [0, 0, 9], beats: 1.5 }, { bones: /^head$/, turn: [8, 0, 5], hold: 0.2 }] },
      ],
    },
  },
  // A lumpish thing under yellow silk that pads and never strides: it rocks from hip to hip, and is never still under there.
  high_priest: {
    rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', arms: arms(null, 'arm*', 'fore*', 'paw*', [0.4, 0.4]), legs: legs('foot*', 'pad*', 'pad*') },
    steps: { turn: { hips: 0.4, chest: 0.15, feet: 0.5 }, stride: [0.75, 1.25], lift: 0.05 },
    carriage: { hips: 6, chest: 4, list: 6, sway: 0.02, bob: 0.006, arms: 7, elbow: 5 },
    breath: { every: 4.8, chest: 1.6, shoulders: 0, belly: 1.2, winded: 0.8 },
    shift: { every: [3, 7], over: 1.8, far: 0.022, list: 3, turn: 1.8 },
    gaze: { chest: 0.24, yaw: 42, up: 18, down: 26, hz: 0.9 },
    lean: { start: 0.3, pace: 3, most: 8 },
    drive: { back: 0.025, down: 0.02, pitch: 5, twist: 6 },
    waves: [
      { bones: /^(spine|chest|neck)$/, deg: 1.8, every: 5.6, late: 0.22 },
      { bones: /^stir[123]$/, deg: 4, every: 2.6, late: 0 },
    ],
    swells: [{ bones: /^(hips|spine|chest)$/, much: 0.035, every: 4.8, late: 0.2 }],
    late: { head: 1.6, fore: 1.6, hand: 3, digits: 0 },
    soft: [
      { bones: /^head$/, hz: 1.9, damp: 0.42, share: 0.3, most: 9 },
      { bones: /^paw[LR]$/, hz: 2.8, damp: 0.38, share: 0.4, most: 15 },
    ],
    hurt: { // under the silk there is no saying what was hit: the robe goes in, the fall of it runs out to the hem, and something stirs behind the mask; the mask itself is knocked askew
      guard: 0, give: 1.2, pain: 1, looks: 0.35, slow: 1.15, clip: 0.8, knock: { far: 0.042, hz: 1.1, damp: 0.55, tilt: 4.5 },
      dent: { bones: /^(rob[eA-C]*\d+|sw[FLRB]|slv[LR]|cape([FSB][LR])?|hips|spine|chest)$/, push: 0.034, girth: 0.14, reach: 0.25, speed: 1.6, hz: 1.7, damp: 0.24, over: true },
      own: [
        { over: 1.3, does: [{ bones: /^stir[123]$/, turn: [8, 12, 0], beats: 3 }] },
        { at: /^head$/, over: 1.7, does: [{ bones: /^mask$/, turn: [3, -10, 10], hold: 0.45 }, { bones: /^(chest|neck)$/, turn: [-7, -6, 3], hold: 0.25 }] },
        { at: /^arm$/, over: 1.2, does: [{ bones: /^(spine|chest)$/, turn: [4, 6, 4], hold: 0.25 }] },
      ],
    },
  },
  // Tatters, and a pallid mask, and no one in them: it goes over the ground without touching it, and the hem comes after.
  hastur: {
    ...HANGING,
    rig: { hips: 'chest', trunk: [], head: 'hood', arms: arms(null, 'arm*', 'fore*', 'palm*', [0.4, 0.4]) },
    lean: { start: 0.5, pace: 6.5, most: 12 },
    hover: { far: 0.007, up: 0.011, every: 5 },
    gaze: { chest: 0, yaw: 44, up: 10, down: 15, hz: 0.95 }, // (bowed further, the cowl shuts over the dark that looks out of it)
    waves: [{ bones: /^s\d\d[1-7]$/, deg: 0.7, every: 3.6, late: 0.12, deeper: 1.12, still: 0.4 }],
    late: { head: 1.6, fore: 1.6, hand: 2.8, digits: 4 },
    soft: [
      { bones: /^hood$/, hz: 1.9, damp: 0.46, share: 0.28, most: 8 },
      { bones: /^palm[LR]$/, hz: 2.6, damp: 0.4, share: 0.36, most: 14 },
      { bones: /^f\d[ab][LR]$/, hz: 3.4, damp: 0.36, share: 0.4, most: 15 },
    ],
    hurt: { // there is no one in it. The mantle caves in where it was struck and billows out again, a wind goes down the tatters, and the cowl comes round to the place by itself
      guard: 0, pain: 0.3, give: 1.2, looks: 0.9, dwells: 0.8, slow: 1.2, clip: 1.15, back: 0.7, knock: { far: 0.055, hz: 0.7, damp: 0.55, tilt: 7 },
      dent: { bones: /^(c\d\d\d|t\d\d0|s\d\d0|chest)$/, push: 0.05, girth: 0.12, reach: 0.22, speed: 1.4, hz: 0.9, damp: 0.33 },
      own: [
        { at: /^head$/, over: 1.8, does: [{ bones: /^hood$/, turn: [-13, 14, 12], hold: 0.35 }] }, // (it is knocked round on nothing, and turns back)
        { at: /^arm$/, over: 1.5, does: [{ bones: /^arm[LR]$/, turn: [-14, 0, 34], hold: 0.2 }, { bones: /^fore[LR]$/, turn: [-22, 18, 0], hold: 0.2, late: 0.08 }] }, // (an empty sleeve goes up as one does on a line)
      ],
    },
  },
  // "Gargantuan, tentacled, proboscidian, octopus-eyed, semi-amorphous, plastic": it goes as a slug goes, and the end of its trunk feels the air.
  ghatanothoa: {
    ...MASS,
    rig: { hips: 'body', trunk: ['mass0', 'mass1', 'mass2'], limbs: /^(trunk_\d+|(root|skirt)[LR]\d_\d)$/ },
    surges: /^(body|mass\d|crown|swell[LR]\d|(root|skirt)[LR]\d_\d)$/,
    lean: { start: 0.24, pace: 2.6, most: 7 },
    waves: [
      { bones: /^(mass[0-2]|crown)$/, deg: 1.1, every: 3.2, late: 0.18 },
      { bones: /^trunk_\d+$/, deg: 1.5, every: 2.6, late: 0.07, deeper: 1.05, still: 0.3 },
      { bones: /^root[LR]\d_[1-7]$/, deg: 2.2, every: 2.8, late: 0.12, axes: [1, 0.2], still: 0.4 },
      { bones: /^skirt[LR]\d_[1-7]$/, deg: 1.8, every: 3, late: 0.12, axes: [1, 0.2], still: 0.4 },
    ],
    swells: [{ bones: /^(mass\d|crown|swell[LR]\d)$/, much: 0.045, every: 2.8, late: 0.16 }],
    soft: [
      { bones: /^(mass2|crown)$/, hz: 1.8, damp: 0.36, share: 0.22, most: 6 },
      { bones: /^trunk_([3-9]|1\d)$/, hz: 2.4, damp: 0.34, share: 0.2, most: 8 },
    ],
    hurt: { // too vast to be driven: the jelly of it shivers outward from the place, the roots beside that shrink, its three eyes screw shut, and the end of the trunk comes down to feel what did it
      guard: 0, pain: 0.8, give: 1.3, draws: 0.5,
      dent: { bones: /^(body|mass\d|crown|swell[LR]\d|face)$/, push: 0.015, girth: 0.055, reach: 0.26, speed: 0.8, hz: 1.5, damp: 0.15 },
      shy: [{ bones: /^(root|skirt)[LR]\d_[1-7]$/, deg: 6, reach: 0.16 }],
      own: [{ over: 1.5, does: [{ bones: /^trunk_\d+$/, turn: [2.6, 0, 0], hold: 0.3, late: 0.02 }] }],
    },
  },
  // The blind centre of everything, boiling: it does not go anywhere, it does not look at anything.
  azathoth: {
    rig: { limbs: /^rope\d+_\d$/ },
    steps: null,
    swells: [{ bones: /^(core|crown|lobe\d+|rim\d+)$/, much: 0.035, every: 2.4, late: 0.1, still: 0.5 }],
    soft: [{ bones: /^rope\d+_[2-7]$/, hz: 2.6, damp: 0.32, share: 0.25, most: 9 }],
    hurt: { // it has no front and no sense: the blow goes into the boiling, a ring of it goes out through the lobes, and the ropes near by lash
      guard: 0, pain: 0, give: 1.2,
      dent: { bones: /^(core|crown|lobe\d+|rim\d+|knob\d+|dome_\d)$/, push: 0.024, girth: 0.1, reach: 0.4, speed: 0.7, hz: 1.2, damp: 0.13 },
      shy: [{ bones: /^rope\d+_\d$/, deg: 8, reach: 0.4 }],
    },
  },
  // Two that share a heap and never breathe together; every note is a breath, so their arms and pipes are left to them.
  daemon_pipers: {
    ...MASS,
    rig: { hips: 'mass', trunk: ['heap1', 'heap2', 'heap3'], limbs: /^((neck|arm)_[ab]\d(_\d)?|(paw|flute)_[ab]\d?)$/ },
    surges: /^(mass|heap[123]|lobe\d+|fold\d)$/,
    waves: [{ bones: /^heap[12]$/, deg: 1.5, every: 5.4, late: 0.2 }],
    swells: [{ bones: /^(mass|heap[123]|lobe\d+|fold\d)$/, much: 0.05, every: 3.8, late: 0.16 }],
    soft: [{ bones: /^(heap3|lobe\d+|fold\d)$/, hz: 2, damp: 0.32, share: 0.26, most: 8 }],
    hurt: { // the one that was struck chokes on its note, its neck flung back and the pipe with it; the other plays on. A blow in the heap they share shakes them both
      guard: 0, give: 1.1, pain: 0.6, draws: 0.45,
      dent: { bones: /^(mass|heap[123]|lobe\d+|fold\d)$/, push: 0.035, girth: 0.12, reach: 0.35, speed: 1.8, hz: 1.8, damp: 0.19 },
      own: [
        { at: /^(neck|flute|paw)_a$/, over: 1.1, does: [{ bones: /^neck_a[1-4]$/, turn: [-9, 0, 0], side: 'own', late: 0.05 }] },
        { at: /^(neck|flute|paw)_b$/, over: 1.1, does: [{ bones: /^neck_b[1-4]$/, turn: [-9, 0, 0], side: 'own', late: 0.05 }] },
      ],
    },
  },
  // A congeries of iridescent globes, each on a round of its own.
  yog_sothoth: {
    steps: null,
    swells: [{ bones: /^(globe_\d|middle)$/, much: 0.022, every: 3, late: 0.1, tall: 1, still: 0.4 }],
    hurt: { // the globe that was struck is driven in among the rest, and they make way for it; then all of them are drawn together again, each in its own time
      guard: 0, pain: 0,
      dent: { bones: /^(globe_\d|middle|small_[ab]\d+)$/, push: 0.05, girth: 0.06, reach: 0.22, speed: 1, hz: 0.6, damp: 0.42 },
    },
  },
  // He goes as nothing with feet goes, with no step and no lean; and at the last he stops, his cloth as if it were carved.
  umr_at_tawil: {
    rig: { hips: 'sp0', trunk: ['sp1', 'sp2', 'sp3', 'sp4', 'sp5'], neck: ['sp6'], head: 'sp7' },
    steps: null,
    hover: { far: 0.004, up: 0.007, every: 6 },
    gaze: { chest: 0.3, yaw: 34, up: 6, down: 16, hz: 0.55 },
    waves: [
      { bones: /^sp[1-6]$/, deg: 0.8, every: 7, late: 0.1 },
      { bones: /^fold[LR][1-7]$/, deg: 1.2, every: 4.6, late: 0.11, still: 0.4 },
    ],
    soft: [{ bones: /^fold[LR][2-7]$/, hz: 2, damp: 0.36, share: 0.3, most: 9 }],
    hurt: { // whatever stands under the cloth is not struck, as far as anyone can tell: the folds run with it from the place to the floor, and he is as he was
      guard: 0, pain: 0, give: 1, back: 0.6, damp: 1.5, looks: 0.25, clip: 0.7, knock: { far: 0.01, hz: 1, damp: 1 },
      dent: { bones: /^(sp\d|sh\d|k\d\d\d|fold[LR]\d)$/, push: 0.034, girth: 0.09, reach: 0.34, speed: 1, hz: 0.9, damp: 0.3, over: true },
    },
    later: [{ from: 2, still: { share: 0, why: 'at the last he stops, and his cloth hangs as if it were carved' } }],
  },
  // Seated on their pedestals, nodding to a rhythm that is not of this world; in the second half it slows, and stops.
  ancient_ones: {
    rig: { hips: 'seat', trunk: ['spine1', 'spine2', 'spine3', 'spine4'], neck: ['spine5', 'spine6'], head: 'head' },
    steps: null,
    waves: [{ bones: /^spine[1-6]$/, deg: 0.55, every: 6.4, late: 0.1 }],
    soft: [
      { bones: /^head$/, hz: 1.5, damp: 0.42, share: 0.3, most: 7 },
      { bones: /^(cape[FLBR]|mitre[12])$/, hz: 2.6, damp: 0.4, share: 0.3, most: 6 },
    ],
    hurt: { // the cloth caves and stirs about something that does not. It nods, a little deeper than it has been nodding
      guard: 0, pain: 0, give: 0.7, back: 0.6, damp: 1.5, looks: 0, clip: 0.4, knock: { far: 0.001, hz: 1, damp: 1 },
      dent: { bones: /^(spine\d|cape[FLBR]|fold\d|knee[LR]|hem\d+[ab])$/, push: 0.066, girth: 0.14, reach: 0.3, speed: 1.1, hz: 1.1, damp: 0.3, over: true },
      own: [{ over: 2, does: [{ bones: /^spine[56]$/, turn: [6, 0, 0], from: 0.12, hold: 0.3 }, { bones: /^head$/, turn: [15, 0, 0], from: 0.12, hold: 0.3 }, { bones: /^mitre[12]$/, turn: [6, 0, 4], from: 0.2, late: 0.06 }] }],
    },
    later: [{ from: 1, still: { share: 0, why: 'the swaying slows and stops: they have gone further in' } }],
  },
};
