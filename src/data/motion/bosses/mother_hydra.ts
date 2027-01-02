/**
 * A woman's shape over eight tentacles for legs: they plant where they are set, and what they carry sways over them.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, GIANT } from '../motionKinds';
import { ARM, arms, COLLAR, HEAD, many, odd, run, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', arms: arms('clav*', 'arm*', 'fore*', 'hand*'), legs: many('plant#', 'st#_1', 'tl#_1', run(8), odd, 'st#_3'), limbs: /^mw\d_\d$/ },
  steps: { turn: { hips: 0.4, chest: 0.12, feet: 0.45 }, stride: [0.75, 1.3] },
  carriage: { hips: 7, chest: 7, list: 4.5, sway: 0.018, bob: 0.012, arms: 14, elbow: 12 },
  breath: { every: 4, chest: 2.1, shoulders: 2, belly: 0.9, winded: 1 },
  shift: { every: [3, 6], over: 1.8, far: 0.022, list: 3, turn: 2.6 },
  waves: [{ bones: /^tl\d_[2-4]$/, deg: 4, every: 2.8, late: 0.18 }],
  swells: [{ bones: /^under$/, much: 0.05, every: 4, late: 0 }],
  lies: /^mw\d_\d$/, // (when she falls)
  gaze: { chest: 0.16, yaw: 46, up: 22, down: 48, hz: 1.5, throws: 1 }, // (what she calls up she calls with her head back)
  bends: [{ bones: /^flap\d$/, most: 14 }, { bones: /^mw\d_\d$/, most: 6 }, { bones: /^crest$/, most: 7 }], // (her fins are stiff with their spines: they lift as she drops, and are never blown up over her breast like a parasol; and the necks go where they mean to, or they whip about over her as if in a gale)
  soft: [
    { bones: /^head$/, hz: 2.2, damp: 0.52, share: 0.24, most: 8 },
    { bones: /^hand[LR]$/, hz: 3, damp: 0.42, share: 0.38, most: 15 },
    { bones: /^([fc][123]|th)[LR]$/, hz: 3.8, damp: 0.36, share: 0.42, most: 16 },
  ],
  adds: {
    speak: [{ from: 0, to: 48, round: true, does: [ // she speaks as a priestess does, from the waist: every word goes up through her, and out along her arms (as loud as it is said: nothing here is held, or it would twitch from word to word)
      { bones: TRUNK, turn: [-2.2, 0, 1.2], beats: 1, late: 0.08 }, { bones: HEAD, turn: [2.6, 0, 1.8], beats: 1, late: 0.08 }, { bones: /^crest$/, turn: [5, 0, 0], beats: 1 }, { bones: /^gill[LR]$/, turn: [0, 9, 0], side: 'pair', beats: 1 },
      { bones: /^armL$/, turn: [-5, 0, 6], side: 'own', beats: 1, from: 0.12, to: 1.12 }, { bones: /^armR$/, turn: [-6, 0, -6], side: 'own', beats: 1, from: 0.27, to: 1.27 },
      { bones: /^foreL$/, turn: [-7, 0, 0], beats: 1, from: 0.24, to: 1.24 }, { bones: /^foreR$/, turn: [-9, 0, 0], beats: 1, from: 0.39, to: 1.39 },
    ] }],
    stagger: [{ from: 0, to: 53, does: [ // struck out of her balance she goes back like a reed, from the hips up, her arms thrown wide after her
      { bones: TRUNK, turn: [-9, 5, 0], side: 'own', late: 0.06, hold: 0.25 }, { bones: HEAD, turn: [-9, -8, 5], side: 'own', from: 0.1, hold: 0.2 }, { bones: /^jaw$/, turn: [20, 0, 0], hold: 0.45 },
      { bones: /^armL$/, turn: [-14, 0, 26], side: 'own', from: 0.06, hold: 0.25 }, { bones: /^armR$/, turn: [-24, 0, -20], side: 'own', from: 0.14, hold: 0.22 }, { bones: /^crest$/, turn: [9, 0, 0], hold: 0.4 },
    ] }],
    death: [{ from: 58, to: 330, does: [ // and the necks at her back go down with her, one after another
      { bones: /^mw0_[1-4]$/, turn: [0, 0, -7], side: 'own', to: 0.95, hold: 0.72 }, { bones: /^mw1_[1-4]$/, turn: [0, 0, 7], side: 'own', from: 0.03, to: 0.95, hold: 0.7 },
      { bones: /^mw2_[1-4]$/, turn: [0, 0, -5], side: 'own', from: 0.05, to: 0.95, hold: 0.7 }, { bones: /^mw3_[1-4]$/, turn: [0, 0, 6], side: 'own', from: 0.02, to: 0.95, hold: 0.72 },
    ] }],
  },
  hurt: { // she stands on eight tendrils as a reed on its roots: whatever is cut, all that is above it bends, and it runs up her to the crest. The mouths at her back turn on you
    looks: 0.7, dwells: 0.6, slow: 0.68, give: 2.6, pain: 1.8, guard: 0.3, clip: 0.7, draws: 2.8,
    shy: [{ bones: /^tl\d_[234]$/, deg: 46, reach: 0.15 }, { bones: /^flap\d$/, deg: 22, reach: 0.3 }, { bones: /^mw\d_[1-8]$/, deg: 9, after: 'foe', reach: 1.1 }],
    own: [
      cries(18, 1),
      { not: /^crest$/, over: 1.2, does: [{ bones: /^crest$/, turn: [9, 0, 0], hold: 0.4 }, { bones: /^gill[LR]$/, turn: [0, 20, 0], side: 'pair', beats: 2 }] },
      { at: /^head$/, not: /^(jaw|crest)$/, over: 1.05, does: [ // struck in the face she is thrown back from it, that hand comes up with its claws before her, and the other arm is flung out
        { bones: TRUNK, turn: [-10, 0, 0], late: 0.08, hold: 0.4 }, { bones: HEAD, turn: [-7, 14, 7], beats: 1.5, from: 0.3, late: 0.05 }, { bones: /^arm[LR]$/, turn: [-8, 0, 8], from: 0.08, hold: 0.4 },
        { bones: /^fore[LR]$/, turn: [-6, 0, 0], from: 0.13, hold: 0.36 }, { bones: /^arm[LR]$/, turn: [14, 0, -26], side: 'far', from: 0.12, hold: 0.42 },
      ] },
      { at: /^jaw$/, over: 1.2, does: [ // struck in the mouth her head is wrenched aside; then she bends over with her claws at her breast and retches
        { bones: HEAD, turn: [-9, 22, 14], to: 0.5, hold: 0.45 }, { bones: /^jaw$/, turn: [30, 0, 0], hold: 0.6 }, { bones: TRUNK, turn: [-5, 5, 0], to: 0.4, hold: 0.35 }, { bones: TRUNK, turn: [18, 0, 0], from: 0.3, late: 0.05, hold: 0.38 },
        { bones: HEAD, turn: [13, 0, 0], beats: 2.5, from: 0.45 }, { bones: ARM, turn: [6, 0, 14], side: 'pair', from: 0.26, hold: 0.45 }, { bones: /^fore[LR]$/, turn: [-26, 0, 0], side: 'pair', from: 0.3, hold: 0.42 },
      ] },
      { at: /^crest$/, over: 1.15, does: [ // it is laid flat, and her head is wrung over on that shoulder with her teeth bare, and shaken there: you have her whole snout in profile, and both hands are up with their claws at the roots of it
        { bones: /^crest$/, turn: [-36, 0, 0], hold: 0.6 },
        { bones: HEAD, turn: [0, 22, 7], to: 0.9, hold: 0.4 },
        { bones: HEAD, turn: [0, 8, 0], beats: 3, from: 0.2, to: 0.85 },
        { bones: /^jaw$/, turn: [24, 0, 0], hold: 0.5 },
        { bones: TRUNK, turn: [-3, 0, 13], late: 0.05, hold: 0.35 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [-0.02, -0.03, 0], hold: 0.4 },
        { bones: COLLAR, turn: [0, 0, 13], side: 'pair', hold: 0.5 },
        { bones: ARM, turn: [-10, 0, 14], side: 'pair', from: 0.06, hold: 0.4 },
        { bones: /^fore[LR]$/, turn: [-30, 0, 0], side: 'pair', from: 0.1, hold: 0.38 },
      ] },
      { at: /^chest$/, over: 1.15, does: [ // it closes over the place, and then she draws herself up over you with her arms wide
        { bones: TRUNK, turn: [10, 5, 0], to: 0.44, hold: 0.45 }, { bones: COLLAR, turn: [0, 14, 0], side: 'pair', to: 0.46, hold: 0.4 }, { bones: TRUNK, turn: [-9, 0, 0], from: 0.38, late: 0.08, hold: 0.4 },
        { bones: ARM, turn: [16, 0, 24], side: 'pair', from: 0.4, hold: 0.36 }, { bones: /^fore[LR]$/, turn: [8, 0, 0], side: 'pair', from: 0.44, hold: 0.34 },
      ] },
      { at: /^(hips|skirt)$/, over: 1, does: [ // she folds at the waist over that side, and sinks among her tendrils
        { bones: /^hips$/, turn: [0, 0, 0], move: [-0.018, -0.04, 0], hold: 0.5 }, { bones: TRUNK, turn: [9, 5, 9], hold: 0.5, late: 0.05 }, { bones: /^arm[LR]$/, turn: [8, 0, 10], hold: 0.45, from: 0.06 },
        { bones: /^arm[LR]$/, turn: [-12, 0, -30], side: 'far', from: 0.1, hold: 0.42 },
      ] },
      { at: /^arm[LR]$/, over: 1, does: [ // that shoulder is whipped round behind her, and the other hand comes over with its claws
        { bones: TRUNK, turn: [0, 9, 4], hold: 0.45, late: 0.05 }, { bones: COLLAR, turn: [0, 14, 10], hold: 0.45 }, { bones: /^arm[LR]$/, turn: [24, 0, 12], from: 0.08, hold: 0.42 },
        { bones: /^arm[LR]$/, turn: [-34, 0, -6], side: 'far', from: 0.14, hold: 0.42 }, { bones: /^fore[LR]$/, turn: [-30, 0, 0], side: 'far', from: 0.2, hold: 0.36 },
      ] },
      { at: /^fore[LR]$/, over: 1, does: [ // the forearm is snatched up high beside her head
        { bones: /^arm[LR]$/, turn: [-20, 0, 34], from: 0.06, hold: 0.45 }, { bones: /^fore[LR]$/, turn: [-52, 0, 0], from: 0.1, hold: 0.42 }, { bones: TRUNK, turn: [-3, 0, -9], hold: 0.45, late: 0.05 },
        { bones: HEAD, turn: [0, 10, 0], from: 0.1, hold: 0.45 },
      ] },
      { at: /^hand[LR]$/, over: 1, does: [ // the hand is drawn back behind her and shaken, the claws loose
        { bones: /^arm[LR]$/, turn: [34, 0, 16], from: 0.06, hold: 0.45 }, { bones: /^fore[LR]$/, turn: [-22, 0, 0], from: 0.1, hold: 0.42 }, { bones: /^hand[LR]$/, turn: [0, 0, 24], beats: 2.5, from: 0.3, to: 0.95 },
        { bones: TRUNK, turn: [5, 7, 3], hold: 0.45 },
      ] },
      { at: /^maw\d$/, over: 1.25, does: [ // she is jerked over after it by its weight, and hangs from it swaying, and looks round over that shoulder; and the three others rear up off her back
        { bones: TRUNK, turn: [4, 14, -16], to: 0.72, hold: 0.15, late: 0.05 },
        { bones: TRUNK, turn: [0, 4, 6], beats: 2, from: 0.3, late: 0.06 },
        { bones: HEAD, turn: [0, 20, 7], from: 0.06, to: 0.85, hold: 0.3 },
        { bones: COLLAR, turn: [0, 6, 14], to: 0.8, hold: 0.3 },
        { bones: /^arm[LR]$/, turn: [-10, 0, 26], from: 0.08, to: 0.85, hold: 0.2 },
        { bones: /^mw\d_[1-5]$/, turn: [-7, 0, 0], side: 'own', from: 0.08, late: 0.03, hold: 0.25 },
        { bones: /^mw\d_[3-8]$/, turn: [0, 7, 0], side: 'own', beats: 2, from: 0.2, late: 0.03 },
      ] },
      { at: /^maw[23]$/, over: 1, does: [ // (the two that grow low: it drags at her loins, and not at her neck)
        { bones: /^hips$/, turn: [0, 7, 0], move: [0.03, -0.035, -0.02], hold: 0.3 },
        { bones: TRUNK, turn: [11, 0, 0], from: 0.04, to: 0.85, hold: 0.25 },
        { bones: /^arm[LR]$/, turn: [16, 0, -20], side: 'far', from: 0.08, hold: 0.3 },
      ] },
      { at: /^stalks$/, over: 1.15, does: [ // she bows over the tendril that was cut, whichever that is, with her claws going down to it, and the far arm flung out
        { bones: TRUNK, turn: [12, 0, 0], toward: true, hold: 0.45, late: 0.06 }, { bones: /^hips$/, turn: [0, 0, 0], move: [-0.014, -0.026, 0], hold: 0.5 }, { bones: /^arm[LR]$/, turn: [-20, 0, -26], from: 0.08, hold: 0.42 },
        { bones: /^arm[LR]$/, turn: [6, 0, -16], side: 'far', from: 0.1, hold: 0.42 }, { bones: /^fore[LR]$/, turn: [-20, 0, 0], side: 'far', from: 0.16, hold: 0.38 },
      ] },
      { at: /^roots$/, over: 1.1, does: [ // struck where it grows out of her it gives: she drops on that side like a tent whose pole is gone, flung over the other way above it, and both her arms go up to keep her there
        { bones: /^hips$/, turn: [0, 0, 11], move: [0.03, -0.075, 0], hold: 0.45 },
        { bones: TRUNK, turn: [-7, 0, -15], hold: 0.35, late: 0.06 },
        { bones: HEAD, turn: [8, 10, 8], from: 0.12, hold: 0.35 },
        { bones: ARM, turn: [-14, 0, 30], side: 'pair', from: 0.05, hold: 0.35 },
        { bones: /^fore[LR]$/, turn: [-20, 0, 0], side: 'pair', from: 0.12, hold: 0.3 },
      ] },
      { at: /^tails$/, over: 1, does: [ // only its end: she turns on it, hissing, with that hand down after it, and draws all of them in
        { bones: TRUNK, turn: [9, 16, 5], hold: 0.4, late: 0.06 },
        { bones: HEAD, turn: [9, 12, 0], from: 0.05, hold: 0.45 },
        { bones: /^jaw$/, turn: [20, 0, 0], beats: 2, from: 0.15 },
        { bones: /^arm[LR]$/, turn: [-26, 0, 2], from: 0.06, hold: 0.4 },
        { bones: /^fore[LR]$/, turn: [26, 0, 0], from: 0.1, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [24, 0, -8], side: 'far', from: 0.1, hold: 0.42 },
        { bones: /^tl\d_[234]$/, turn: [0, 15, 0], side: 'pair', beats: 1, late: 0.06 },
      ] },
    ],
  },
  habits: [ // Her crest goes up and her gills flare; the mouths at her back turn about; her arms come out from her sides and sink again; and she sways on her tendrils as weed does in the sea.
    { every: [3, 6], over: 1.4, does: [{ bones: /^crest$/, turn: [8, 0, 0], hold: 0.35 }, { bones: /^gill[LR]$/, turn: [0, 17, 0], side: 'pair', beats: 2 }, { bones: HEAD, turn: [-6, 0, 0], hold: 0.35 }, { bones: /^jaw$/, turn: [13, 0, 0], from: 0.15, hold: 0.3 }] },
    { every: [4, 8], over: 2, does: [{ bones: /^mw\d_[1-8]$/, turn: [0, 4, 0], side: 'own', beats: 1.5, late: 0.03 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: TRUNK, turn: [0, 5, 4], beats: 1, late: 0.1 }, { bones: ARM, turn: [0, 0, 10], side: 'pair', hold: 0.3 }, { bones: HEAD, turn: [0, 5, 7], beats: 1, from: 0.12 }] },
    { every: [6, 11], over: 3, does: [{ bones: TRUNK, turn: [2, 0, 5], beats: 1, late: 0.14 }, { bones: HEAD, turn: [0, 0, -8], beats: 1, from: 0.16 }, { bones: /^fore[LR]$/, turn: [-20, 0, 0], late: 0.1, hold: 0.3 }] },
  ],
};
