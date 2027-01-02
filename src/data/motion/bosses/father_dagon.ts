/**
 * The hips go over the foot that carries him and the shoulders roll against them; the trunk twists into every blow and through it, and
 * the tail comes last. The sail on his back and the covers of his gills say what he feels before the rest of so vast a body does.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT, MAN_SOFT } from '../motionKinds';
import { COLLAR, HEAD, legs, man, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionAdd } from '../motionTypes';

const JAW = /^jaw$/;
const TAIL_ROOT = /^tail[12]$/;
const TAIL_END = /^tail[345]$/;

/** As he gets up off his hands his tail was thrown up behind him like a whip: it is as heavy as he is, and is let down from its root, so that it keeps its own curve. */
const letDown = (from: number, to: number, deg = 27): MotionAdd => ({
  from, to, does: [{ bones: TAIL_ROOT, turn: [-0.7 * deg, 0, 0], side: 'own', hold: 0.35 }, { bones: TAIL_END, turn: [-0.3 * deg, 0, 0], side: 'own', hold: 0.35 }],
});

export const MOTION: Motion = {
  ...GIANT,
  rig: { ...man(), hands: legs('hand*', 'arm*', 'hand*', 'fore*') }, // (he drops onto his hands to breach, to wade, and under the monolith)
  lies: /^tail\d/,
  bends: [{ bones: TAIL_END, most: 13 }], // (a tail as thick as a mast is bent all along itself, and cracks nowhere)
  skin: [{ of: /^tail/, not: /^thigh/ }, { of: /^(head|neck|spine|chest)$/, not: /^arm/ }], // (its maker hung a quarter of the tail on his thighs, to the very tip, and his head in part on his arms)
  gaze: { chest: 0.16, yaw: 46, up: 22, down: 25, hz: 1.5, keep: 0.8 }, // (bowed further his face is hidden under his own brow: so both eyes and the maw are on who stands at his feet)
  carriage: { hips: 9, chest: 9, list: 6, sway: 0.021, bob: 0.014, arms: 13, elbow: 10 },
  waves: [{ bones: TAIL_ROOT, deg: 3.2, every: 4.6, late: 0.2 }],
  soft: [...MAN_SOFT, { bones: TAIL_ROOT, hz: 1.7, damp: 0.5, share: 0.18, most: 8 }],
  adds: {
    dagon_monolith: [letDown(138, 206)],
    dagon_tide: [letDown(114, 173)],
    dagon_breach: [letDown(160, 236)],
    dagon_wade: [letDown(152, 232), { from: 92, to: 156, loose: true, does: [ // (as he comes on through it: his gills pump, his jaw works, and the tail drives him)
      { bones: JAW, turn: [8, 0, 0], beats: 3, hold: 0.7 }, shaped({ gills: 0.8 }, { from: 0.06, to: 0.34, hold: 0.25 }), shaped({ gills: 0.8 }, { from: 0.37, to: 0.65, hold: 0.25 }), shaped({ gills: 0.8 }, { from: 0.68, to: 0.96, hold: 0.25 }),
      { bones: /^tail[1-5]$/, turn: [0, 11, 0], side: 'own', beats: 2.5, late: 0.05, hold: 0.7 },
    ] }],
    dagon_wake: [letDown(108, 178)],
    dagon_arms: [letDown(142, 232)],
    dagon_bellow: [{ from: 2, to: 46, does: [ // all the air there is goes in first: he rears up with it, his arms drawn back and out...
      shaped({ swell: 0.9 }, { hold: 0.4 }), { bones: COLLAR, turn: [0, 0, 8], side: 'pair', hold: 0.4 }, { bones: TRUNK, turn: [-7, 0, 0], hold: 0.35 }, { bones: HEAD, turn: [-6, 0, 0], from: 0.05, hold: 0.35 },
      { bones: /^armL$/, turn: [18, 0, 26], side: 'own', hold: 0.35 }, { bones: /^armR$/, turn: [16, 0, -20], side: 'own', from: 0.06, hold: 0.32 },
    ] }, { from: 40, to: 106, loose: true, does: [ // ...and he bows over who stands there and gives it vent, sound by measured sound, out of his whole back
      { bones: TRUNK, turn: [7, 0, 0], hold: 0.45 }, { bones: TRUNK, turn: [3.4, 0, 0], beats: 3, late: 0.05, hold: 0.6 }, { bones: COLLAR, turn: [0, 0, 7], side: 'pair', beats: 3, from: 0.05, hold: 0.6 },
      { bones: /^armL$/, turn: [20, 0, 24], side: 'own', from: 0.02, hold: 0.45 }, { bones: /^armR$/, turn: [22, 0, -14], side: 'own', from: 0.05, hold: 0.42 }, { bones: /^tail[1-5]$/, turn: [0, 8, 0], side: 'own', beats: 1.5, late: 0.06, hold: 0.6 },
    ] }],
    speak: [{ from: 0, to: 72, round: true, does: [ // each of his measured sounds is heaved up out of him
      { bones: TRUNK, turn: [2.6, 0, 0], beats: 1, late: 0.08 }, { bones: HEAD, turn: [-5.5, 0, 3.2], beats: 1, late: 0.06 }, { bones: JAW, turn: [6, 0, 0], beats: 2 }, { bones: COLLAR, turn: [0, 0, 3.4], side: 'pair', beats: 1, from: 0.2, to: 1.2 },
      { bones: /^armL$/, turn: [-5, 0, 2], side: 'own', beats: 1, from: 0.25, to: 1.25 }, { bones: /^armR$/, turn: [-6, 0, -2], side: 'own', beats: 1, from: 0.4, to: 1.4 },
    ] }],
    arrive: [{ from: 8, to: 96, does: [ // crouched in the flood he is not still: his bulk works under the water, one shoulder and then the other, and the eyes come up out of it before he does
      { bones: TRUNK, turn: [0, 4.5, 4], side: 'own', beats: 1.5, late: 0.1 }, { bones: HEAD, turn: [-13, 0, 0], from: 0.3, hold: 0.35 }, { bones: HEAD, turn: [0, 7, 0], side: 'own', beats: 1, from: 0.25, late: 0.08 },
      { bones: /^clavL$/, turn: [0, 0, 11], side: 'own', from: 0.08, to: 0.6, hold: 0.25 }, { bones: /^clavR$/, turn: [0, 0, -11], side: 'own', from: 0.4, to: 0.95, hold: 0.25 }, { bones: JAW, turn: [16, 0, 0], from: 0.45, hold: 0.3 },
      shaped({ gills: 0.9 }, { from: 0.1, to: 0.5, hold: 0.2 }), shaped({ gills: 0.9 }, { from: 0.55, to: 0.95, hold: 0.2 }),
    ] }, letDown(92, 150), { from: 88, to: 150, does: [shaped({ risen: 0.9, furled: -0.9 }, { hold: 0.45 }), shaped({ swell: 0.8 }, { hold: 0.35 })] }],
    stagger: [{ from: 0, to: 34, does: [ // struck out of his balance he is thrown back over his hips with his mouth open, and his arms come after him one by one
      { bones: TRUNK, turn: [-6, 4, 0], side: 'own', to: 0.85, hold: 0.25 }, { bones: HEAD, turn: [-7, -6, 0], side: 'own', from: 0.06, to: 0.8, hold: 0.25 }, { bones: JAW, turn: [22, 0, 0], hold: 0.45 },
      { bones: /^armL$/, turn: [-9, 0, 7], side: 'own', from: 0.08, hold: 0.25 }, { bones: /^armR$/, turn: [-12, 0, -5], side: 'own', from: 0.18, hold: 0.2 }, shaped({ risen: 0.9, furled: -0.9, gills: 0.9 }, { hold: 0.5 }),
    ] }],
    death: [{ from: 58, to: 300, does: [ // his arms do not hold him: the near elbow gives, he goes over it onto his shoulder and his flank, his back comes out of its curl, and his jaw strikes the ground, open
      { bones: /^hips$/, turn: [0, 0, 78], move: [0, -0.125, 0], side: 'own', from: 0.02, hold: 0.76 }, { bones: TRUNK, turn: [-15, 0, 4], side: 'own', from: 0.03, hold: 0.8 }, { bones: HEAD, turn: [-17, 10, 0], side: 'own', from: 0.05, hold: 0.8 },
      { bones: JAW, turn: [20, 0, 0], from: 0.1, hold: 0.8 }, { bones: /^armR$/, turn: [-60, 0, 0], side: 'own', from: 0.03, hold: 0.8 }, { bones: /^foreR$/, turn: [-30, 0, 0], side: 'own', from: 0.03, hold: 0.8 },
      { bones: /^armL$/, turn: [0, 0, -55], side: 'own', from: 0.07, hold: 0.76 }, { bones: /^foreL$/, turn: [0, 0, -30], side: 'own', from: 0.085, hold: 0.76 }, { bones: /^handL$/, turn: [0, 0, -20], side: 'own', from: 0.1, hold: 0.76 }, // (the other arm drops over him)
    ] }, { from: 66, to: 260, does: [ // and what was carried so high all goes down: the sail, and the tail last of all
      { bones: TAIL_ROOT, turn: [-11, 0, 0], side: 'own', to: 0.96, hold: 0.8 }, { bones: TAIL_END, turn: [-16, 0, 0], side: 'own', to: 0.96, hold: 0.8 }, shaped({ risen: -1, furled: 1 }, { from: 0.03, hold: 0.8 }), shaped({ gills: 0.8 }, { to: 0.3, hold: 0.1 }),
    ] }],
  },
  aside: [ // he sinks into it with both arms drawn in, drives himself off, and only then does the arm he leaves behind him swing out after him; his tail is dragged round last
    { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.045, 0], from: 0.02, to: 0.62, hold: 0.2 }, { bones: TRUNK, turn: [5, 0, 0], from: 0.02, to: 0.55, hold: 0.25 },
    { bones: /^arm[LR]$/, turn: [-6, 0, 30], side: 'far', to: 0.5, hold: 0.3 }, { bones: /^fore[LR]$/, turn: [-28, 0, 0], side: 'far', to: 0.55, hold: 0.3 },
    { bones: JAW, turn: [18, 0, 0], from: 0.3, to: 0.95, hold: 0.3 }, { bones: TAIL_ROOT, turn: [0, 17, 0], from: 0.12, late: 0.08, hold: 0.2 },
  ],
  hurt: { // a man's blade is a thorn to him, and he will not have it: the spines of his back spring up, his gills stand open, and he looks a long way down to see what did that
    give: 1.3, looks: 0.7, dwells: 0.7, slow: 0.9, guard: 0.7, clip: 0.6,
    own: [
      { over: 1, does: [shaped({ risen: 0.9, furled: -0.9 }, { to: 0.9, hold: 0.55 })] },
      { not: /^tail$/, over: 0.9, does: [{ bones: TAIL_ROOT, turn: [0, 15, 0], beats: 1, late: 0.12 }] },
      { at: /^head$/, not: /^jaw$/, over: 0.95, does: [ // struck in the head he shakes it as a bull does, and the gills labour
        { bones: HEAD, turn: [0, 11, 5], beats: 2, from: 0.34, late: 0.04 }, { bones: JAW, turn: [20, 0, 0], to: 0.5, hold: 0.4 }, { bones: COLLAR, turn: [0, 0, 9], side: 'pair', to: 0.8, hold: 0.45 },
        shaped({ gills: 0.95 }, { to: 0.5, hold: 0.45 }), shaped({ gills: 0.6 }, { from: 0.5, hold: 0.2 }),
      ] },
      { at: /^jaw$/, over: 0.95, does: [ // struck in the mouth his head goes up and back, the jaw hangs, and is worked to and fro
        { bones: HEAD, turn: [-11, 0, 4], hold: 0.45 }, { bones: JAW, turn: [26, 9, 0], to: 0.6, hold: 0.5 }, { bones: JAW, turn: [11, 0, 0], beats: 2, from: 0.5 },
        { bones: TRUNK, turn: [-4, 0, 0], hold: 0.45 }, shaped({ gills: 0.9 }, { to: 0.6, hold: 0.45 }),
      ] },
      { at: /^chest$/, over: 1.05, does: [ // the breath is driven out by his gills; then he fills himself again, and rears over whoever did it
        { bones: TRUNK, turn: [5, 4, 0], to: 0.42, hold: 0.4 }, { bones: TRUNK, turn: [-7, 0, 0], from: 0.36, hold: 0.4 }, { bones: JAW, turn: [22, 0, 0], from: 0.05, to: 0.95, hold: 0.55 },
        { bones: /^arm[LR]$/, turn: [14, 0, 12], side: 'struck', from: 0.38, hold: 0.4 }, { bones: /^arm[LR]$/, turn: [10, 0, -15], side: 'far', from: 0.44, hold: 0.36 },
        shaped({ gills: 0.95 }, { to: 0.5, hold: 0.4 }), shaped({ swell: 0.9 }, { from: 0.36, hold: 0.4 }),
      ] },
      { at: /^hips$/, over: 0.95, does: [ // struck low he folds over it, and his bulk comes down into his knees
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.035, -0.014], hold: 0.5 }, { bones: TRUNK, turn: [6, 3, 0], hold: 0.5 }, { bones: HEAD, turn: [5, 0, 0], hold: 0.5 },
        { bones: /^arm[LR]$/, turn: [-10, 0, -4], from: 0.06, hold: 0.45 }, { bones: /^arm[LR]$/, turn: [16, 0, -14], side: 'far', from: 0.1, hold: 0.42 }, shaped({ gills: 0.8 }, { to: 0.6, hold: 0.4 }),
      ] },
      { at: /^arm[LR]$/, over: 0.95, does: [ // that shoulder goes back, and the other arm comes across with its claws open
        { bones: TRUNK, turn: [0, 6, 0], hold: 0.5 }, { bones: COLLAR, turn: [0, 12, 8], hold: 0.5 }, { bones: /^arm[LR]$/, turn: [18, 0, 8], from: 0.12, hold: 0.45 },
        { bones: /^arm[LR]$/, turn: [-24, 0, -8], side: 'far', from: 0.12, hold: 0.45 }, { bones: /^fore[LR]$/, turn: [-26, 0, 0], side: 'far', from: 0.18, hold: 0.4 },
      ] },
      { at: /^fore[LR]$/, over: 0.95, does: [ // the forearm is wrenched up out of reach
        { bones: /^arm[LR]$/, turn: [-14, 0, 16], from: 0.12, hold: 0.5 }, { bones: /^fore[LR]$/, turn: [-46, 0, 0], from: 0.14, hold: 0.45 }, { bones: TRUNK, turn: [-3, 0, 4], hold: 0.45 },
        { bones: HEAD, turn: [0, 9, 0], from: 0.1, hold: 0.5 },
      ] },
      { at: /^hand[LR]$/, over: 0.95, does: [ // the hand is snatched back behind him, and shaken
        { bones: /^arm[LR]$/, turn: [32, 0, 14], from: 0.06, hold: 0.5 }, { bones: /^fore[LR]$/, turn: [-24, 0, 0], from: 0.14, hold: 0.45 }, { bones: /^hand[LR]$/, turn: [0, 0, 22], beats: 2, from: 0.36, to: 0.95 },
        { bones: TRUNK, turn: [3, 5, 0], hold: 0.45 },
      ] },
      { at: /^thigh[LR]$/, over: 1, does: [ // that leg gives under all his weight, and the far arm goes out for his balance
        { bones: /^hips$/, turn: [0, 0, -4], move: [0.012, -0.05, 0], hold: 0.5 }, { bones: TRUNK, turn: [3, 0, -5], hold: 0.5 }, { bones: /^arm[LR]$/, turn: [-6, 0, -19], side: 'far', from: 0.05, hold: 0.45 },
        { bones: /^fore[LR]$/, turn: [-16, 0, 0], side: 'far', from: 0.12, hold: 0.4 },
      ] },
      { at: /^shin[LR]$/, over: 1, does: [ // the leg is drawn up, and he goes over onto the other one, both arms after his balance
        { bones: /^hips$/, turn: [0, 0, 0], move: [-0.032, -0.02, 0], hold: 0.5 }, { bones: TRUNK, turn: [5, 0, 7], hold: 0.5 }, { bones: /^arm[LR]$/, turn: [-8, 0, -3], from: 0.05, hold: 0.45 },
        { bones: /^fore[LR]$/, turn: [-14, 0, 0], from: 0.1, hold: 0.4 }, { bones: /^arm[LR]$/, turn: [14, 0, -10], side: 'far', from: 0.1, hold: 0.42 },
      ] },
      { at: /^foot[LR]$/, over: 1, does: [ // the foot is off the ground, and all of him comes down over the place to see it
        { bones: /^hips$/, turn: [0, 0, 0], move: [-0.018, -0.03, -0.03], hold: 0.5 }, { bones: TRUNK, turn: [10, 5, 0], hold: 0.5 }, { bones: JAW, turn: [18, 0, 0], from: 0.12, hold: 0.45 },
        { bones: /^arm[LR]$/, turn: [20, 0, -9], from: 0.04, hold: 0.45 }, { bones: /^arm[LR]$/, turn: [15, 0, -9], side: 'far', from: 0.1, hold: 0.42 }, { bones: /^fore[LR]$/, turn: [-22, 0, 0], side: 'pair', from: 0.12, hold: 0.4 },
      ] },
      { at: /^tail$/, not: /^tailEnd$/, over: 1, does: [ // he comes round after it over his shoulder, and it beats
        { bones: TRUNK, turn: [2, 10, 0], hold: 0.5 }, { bones: HEAD, turn: [0, 13, 4], from: 0.05, hold: 0.5 }, { bones: /^arm[LR]$/, turn: [20, 0, 14], from: 0.05, hold: 0.45 },
        { bones: /^arm[LR]$/, turn: [-20, 0, -6], side: 'far', from: 0.1, hold: 0.42 }, { bones: JAW, turn: [18, 0, 0], from: 0.15, hold: 0.45 },
      ] },
      { at: /^tail$/, over: 1.1, does: [{ bones: TAIL_ROOT, turn: [0, 20, 0], beats: 1.5, from: 0.14, late: 0.12, to: 0.88 }] },
      { at: /^tailEnd$/, over: 1, does: [ // but its end he snatches up off the ground and round to the other side of him, and bends down after it under his own arm to see who has hold of it
        { bones: TAIL_ROOT, turn: [9, 9, 0], hold: 0.5 }, { bones: TRUNK, turn: [8, -7, 5], hold: 0.5 }, { bones: HEAD, turn: [7, 10, -9], from: 0.06, hold: 0.5 },
        { bones: /^arm[LR]$/, turn: [-4, 0, 17], from: 0.05, hold: 0.45 }, { bones: /^fore[LR]$/, turn: [-34, 0, 0], from: 0.1, hold: 0.42 }, { bones: /^arm[LR]$/, turn: [22, 0, -12], side: 'far', from: 0.1, hold: 0.42 },
      ] },
    ],
  },
  habits: [ // The tail lashes, the neck and the shoulders are rolled as a wrestler's are, the jaw comes open on a breath; and the sail goes up with all its spines, and is let down.
    { every: [3, 6], over: 1.4, does: [{ bones: TAIL_ROOT, turn: [0, 22, 0], beats: 1.5, late: 0.1 }] },
    { every: [5, 10], over: 1.6, does: [{ bones: HEAD, turn: [4, 14, 9], beats: 1, late: 0.06 }, { bones: COLLAR, turn: [0, 8, 8], side: 'pair', beats: 1 }] },
    { every: [6, 11], over: 1.5, does: [{ bones: JAW, turn: [18, 0, 0], hold: 0.3 }, { bones: HEAD, turn: [-7, 0, 3], hold: 0.3 }, shaped({ gills: 0.8 }, { from: 0.3, hold: 0.3 })] },
    { every: [8, 15], over: 1.8, until: 1, does: [shaped({ risen: 0.8, furled: -0.8 }, { hold: 0.4 }), shaped({ swell: 0.7 }, { hold: 0.35 }), { bones: TRUNK, turn: [-3, 0, 0], late: 0.08, hold: 0.35 }] },
  ],
};
