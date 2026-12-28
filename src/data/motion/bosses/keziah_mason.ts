/**
 * Bent double, a shallow old breath, claws that never rest; short quick steps under a trunk that rocks over them. She looks up at you from
 * under her brows. Little and old, and stronger than any man: what she does she does with her whole crooked back, and she is amused by it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */
import { cries, MAN } from '../motionKinds';
import { COLLAR, FORE, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

const JAW = /^jaw$/;
const [BOWL, KNIFE] = [/^armL$/, /^armR$/]; // the arm that has the bowl, and the one that has the knife...
const [BOWL_FORE, KNIFE_FORE] = [/^foreL$/, /^foreR$/];
const KNIFE_HAND = /^handR$/; // ...and the claw it is in

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.3, 0.2]),
  steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.6, 0.94], lift: 0.05, quick: 0.8 }, // she scurries: many short steps
  carriage: { hips: 6, chest: 6, list: 6.5, sway: 0.022, bob: 0.011, arms: 10, elbow: 6 },
  breath: { every: 3.2, chest: 2.6, shoulders: 4, winded: 1 },
  shift: { every: [2.6, 5.5], over: 1.1, far: 0.027, list: 4, turn: 3.6 },
  gaze: { chest: 0.14, yaw: 56, up: 44, down: 18, hz: 1.7 },
  casts: {
    much: 1,
    poses: {
      // She draws back her head, puts it out at you from between her shoulders, and lays it from the one side to the other.
      stare: [
        { at: 0.35, ahead: -0.018, up: 0.008, lean: -6, nod: -7, cock: -5, raise: 3 },
        { at: 0.85, ahead: 0.036, up: -0.034, lean: 13, turn: 9, nod: -3, cock: 12, raise: 11 },
        { at: 1, ahead: 0.05, up: -0.042, lean: 16, turn: 12, nod: -5, cock: 17, raise: 13 },
        { at: 2, ahead: 0.062, up: -0.055, lean: 19, turn: -10, nod: -5, cock: -15, raise: 14, shake: 0.5 },
        { at: 2.35, ahead: 0.012, up: -0.018, lean: 3, turn: -4, nod: -9, cock: -5, raise: 6, shake: 1.4 },
      ],
      // Her arms crossed, she hauls you in with all of her crooked back: down and back, and over again.
      draw: [
        { at: 0.6, ahead: 0.016, up: 0.006, lean: 7, turn: -9, raise: 5 },
        { at: 1, ahead: 0.036, up: -0.012, lean: 13, turn: -15, tilt: -5, nod: -6, raise: 8 },
        { at: 1.5, ahead: -0.045, up: -0.078, lean: -12, turn: 15, tilt: 7, nod: 5, raise: 2, shake: 1.5 },
        { at: 1.9, ahead: 0.022, up: -0.022, lean: 9, turn: -8, tilt: -3, nod: -5, raise: 7, shake: 0.4 },
        { at: 2, ahead: 0.004, up: -0.03, lean: 2, turn: 0, nod: 0 },
        { at: 2.5, ahead: 0.006, up: -0.01, lean: 4 },
      ],
    },
    blows: {
      // She does nothing to call them: she lays her head on one side, listening for them at their holes, and shakes with mirth as they come.
      summon: [
        { at: 0.4, up: -0.022, lean: 5, turn: 7, nod: 3, cock: 9, raise: 6 },
        { at: 0.85, ahead: -0.012, up: -0.036, lean: 8, turn: 19, tilt: 5, nod: -2, cock: 19, raise: 12 },
        { at: 1, ahead: -0.012, up: -0.036, lean: 8, turn: 20, tilt: 6, nod: -3, cock: 20, raise: 13, shake: 1 },
        { at: 2, ahead: -0.008, up: -0.026, lean: 3, turn: 16, tilt: 4, nod: -10, cock: 13, raise: 11, shake: 1.6 },
        { at: 2.45, up: -0.012, lean: 6, turn: 3, nod: 4, cock: 2, raise: 3, shake: 0.6 },
      ],
    },
  },
  adds: {
    // Her elbows drawn in and her claws up before her breast, hugging herself, she titters.
    summon: [{ from: 12, to: 78, does: [
      { bones: BOWL_FORE, turn: [-26, -16, 0], side: 'own', hold: 0.45 },
      { bones: KNIFE_FORE, turn: [-32, 18, 0], side: 'own', hold: 0.4, from: 0.06 },
      { bones: COLLAR, turn: [0, 0, 5], side: 'pair', beats: 6, from: 0.38 },
      { bones: JAW, turn: [13, 0, 0], hold: 0.5, from: 0.36 },
      { bones: JAW, turn: [6, 0, 0], beats: 6, from: 0.38 },
    ] }],
    // The knife comes up beside her face and points at you; the bowl is drawn in under it.
    keziah_eye: [{ from: 8, to: 80, does: [
      { bones: KNIFE, turn: [-24, 0, 0], side: 'own', hold: 0.4 },
      { bones: KNIFE_FORE, turn: [-46, 0, 0], side: 'own', hold: 0.4, from: 0.05 },
      { bones: KNIFE_HAND, turn: [0, 0, 16], side: 'own', beats: 2, from: 0.28, to: 0.86 },
      { bones: BOWL_FORE, turn: [-14, -18, 0], side: 'own', hold: 0.4, from: 0.08 },
      { bones: JAW, turn: [9, 0, 0], hold: 0.3, from: 0.42 },
      { bones: JAW, turn: [5, 0, 0], beats: 4, from: 0.55 },
    ] }],
    // The bowl is held up beside her face, not before it; she rocks to the croaking and beats its time with the knife.
    keziah_croak: [
      { from: 12, to: 104, does: [{ bones: BOWL, turn: [0, 26, 0], side: 'own', hold: 0.66 }] },
      { from: 34, to: 98, does: [
        { bones: TRUNK, turn: [2, 0, 4.5], beats: 2.5 },
        { bones: HEAD, turn: [-5, 0, -4], beats: 2.5, from: 0.04 },
        { bones: KNIFE, turn: [-18, 0, 0], side: 'own', hold: 0.5 },
        { bones: KNIFE_FORE, turn: [-26, 0, 0], side: 'own', hold: 0.5 },
        { bones: KNIFE_FORE, turn: [16, 0, 0], side: 'own', beats: 3.5, from: 0.08 },
        { bones: JAW, turn: [12, 0, 0], hold: 0.6 },
        { bones: JAW, turn: [8, 0, 0], beats: 5 },
      ] },
    ],
    // Her claws are about a throat: she shakes it.
    keziah_throttle: [{ from: 46, to: 74, does: [
      { bones: FORE, turn: [9, 0, 0], side: 'pair', beats: 3 },
      { bones: TRUNK, turn: [3, 3, 0], beats: 3, from: 0.04 },
      { bones: HEAD, turn: [0, -4, 6], beats: 1.5, from: 0.06 },
      { bones: JAW, turn: [11, 0, 0], hold: 0.5 },
    ] }],
    // The knife is up: she stretches after it, mumbling, and it trembles there.
    keziah_rite: [{ from: 16, to: 46, does: [
      { bones: TRUNK, turn: [-4, 3, 0], hold: 0.4 },
      { bones: HEAD, turn: [-7, 0, 9], hold: 0.35, from: 0.05 },
      { bones: KNIFE_FORE, turn: [4, 0, 5], side: 'own', beats: 3 },
      { bones: BOWL_FORE, turn: [-15, -10, 0], side: 'own', hold: 0.4 },
      { bones: JAW, turn: [7, 0, 0], beats: 3, to: 0.95 },
    ] }],
    // She wags the knife at you as she talks, and her head goes with it.
    speak: [{ from: 0, to: 60, does: [
      { bones: HEAD, turn: [5, 0, 5], beats: 1 },
      { bones: TRUNK, turn: [2.4, 2.4, 0], beats: 1, late: 0.04 },
      { bones: COLLAR, turn: [0, 0, 4], side: 'pair', beats: 2, from: 0.1 },
      { bones: KNIFE_FORE, turn: [-20, 0, 0], side: 'own', hold: 0.3, from: 0.06, to: 0.94 },
      { bones: KNIFE_FORE, turn: [9, 0, 0], side: 'own', beats: 2, from: 0.12 },
      { bones: KNIFE_HAND, turn: [0, 0, 12], side: 'own', beats: 1, from: 0.2 },
    ] }],
    // Out of the air edgewise, she turns there a little, as on a thread. On her feet she cranes at you; tries the blade; and holds the bowl out to have it filled.
    arrive: [
      { from: 6, to: 84, does: [{ bones: /^hips$/, turn: [0, 7, 3], beats: 1 }, { bones: HEAD, turn: [4, 0, 6], beats: 1, from: 0.1 }] },
      { from: 170, to: 236, does: [
        { bones: TRUNK, turn: [5, -3, 0], hold: 0.45 },
        { bones: HEAD, turn: [-6, 0, 13], hold: 0.4, from: 0.08, to: 0.6 },
        { bones: HEAD, turn: [-4, 0, -9], hold: 0.35, from: 0.5 },
        { bones: COLLAR, turn: [0, 0, 7], side: 'pair', hold: 0.5 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.02, 0.012], hold: 0.45 },
      ] },
      { from: 232, to: 300, does: [
        { bones: KNIFE_HAND, turn: [0, 0, 20], side: 'own', beats: 2 },
        { bones: KNIFE_FORE, turn: [-9, 7, 0], side: 'own', beats: 1, from: 0.05 },
        { bones: TRUNK, turn: [3, 5, 0], hold: 0.5 },
        { bones: HEAD, turn: [3, -4, 12], hold: 0.45, from: 0.08 },
        { bones: JAW, turn: [9, 0, 0], hold: 0.4, from: 0.35 },
      ] },
      { from: 322, to: 400, does: [
        { bones: BOWL, turn: [-13, 0, 0], side: 'own', hold: 0.4 },
        { bones: BOWL_FORE, turn: [8, 0, 0], side: 'own', beats: 2, from: 0.2, to: 0.9 },
        { bones: TRUNK, turn: [6, 0, 0], hold: 0.45 },
        { bones: HEAD, turn: [-6, 0, -11], hold: 0.4, from: 0.1 },
        { bones: COLLAR, turn: [0, 0, 5], side: 'pair', beats: 4, from: 0.45 },
        { bones: JAW, turn: [6, 0, 0], beats: 4, from: 0.4 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.018, 0.02], hold: 0.45 },
      ] },
    ],
    // The bowl and the knife lifted to what comes: she goes down under it, and up with it, croaking, and shakes with it to her hem.
    phase: [
      { from: 4, to: 34, does: [{ bones: TRUNK, turn: [7, 0, 0] }, { bones: HEAD, turn: [9, 0, 0], from: 0.06 }, { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.04, 0] }] },
      { from: 24, to: 86, does: [
        { bones: TRUNK, turn: [-7, 0, 0], hold: 0.5 },
        { bones: HEAD, turn: [-13, 0, 0], hold: 0.45, from: 0.05 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, 0.012, 0.01], hold: 0.5 },
        { bones: BOWL, turn: [-14, 0, 0], side: 'own', hold: 0.4, from: 0.04 },
        { bones: KNIFE, turn: [-18, 0, 0], side: 'own', hold: 0.4, from: 0.1 },
        { bones: FORE, turn: [5, 0, 0], side: 'pair', beats: 6 },
        { bones: TRUNK, turn: [0, 2.6, 2.6], beats: 3 },
        { bones: JAW, turn: [15, 0, 0], hold: 0.6 },
        { bones: JAW, turn: [6, 0, 0], beats: 5 },
      ] },
    ],
  },
  hurt: { // old and light: a blow goes far with her. She screeches, and wards with both arms: what she carries she never lets go of
    give: 1.15, back: 1.1, looks: 0.5, knock: { far: 0.045, hz: 2, damp: 0.9 },
    own: [
      cries(17, 0.8),
      { at: /^(head|jaw)$/, over: 1.1, does: [ // the bowl clapped up over her face, and she goes down behind it
        { bones: BOWL, turn: [-58, -10, 0], side: 'own', hold: 0.38 },
        { bones: BOWL_FORE, turn: [-46, -10, 0], side: 'own', hold: 0.38, from: 0.03 },
        { bones: KNIFE, turn: [-20, 0, -16], side: 'own', from: 0.05 },
        { bones: KNIFE_FORE, turn: [-34, 0, 0], side: 'own', from: 0.08 },
        { bones: TRUNK, turn: [5, 0, 0] },
      ] },
      { at: /^chest$/, over: 1, does: [ // the bowl hugged to her breast, the knife put out between you and her
        { bones: BOWL, turn: [-10, -14, -6], side: 'own' },
        { bones: BOWL_FORE, turn: [-42, -30, 0], side: 'own', from: 0.03 },
        { bones: KNIFE, turn: [-34, 0, 0], side: 'own', from: 0.06 },
        { bones: KNIFE_FORE, turn: [-24, 0, 0], side: 'own', from: 0.1 },
      ] },
      { at: /^(hips|robe.*)$/, over: 1.1, does: [ // doubled up, her arms wrapped over her belly; and up again out of it, spitting
        { bones: BOWL, turn: [6, -14, -4], side: 'own' },
        { bones: BOWL_FORE, turn: [-22, -42, 0], side: 'own', from: 0.03 },
        { bones: KNIFE, turn: [6, 14, 4], side: 'own', from: 0.02 },
        { bones: KNIFE_FORE, turn: [-22, 42, 0], side: 'own', from: 0.05 },
        { bones: HEAD, turn: [9, 0, 0], to: 0.6 },
        { bones: HEAD, turn: [-9, 0, 8], from: 0.5 },
      ] },
      { at: /^((arm|fore|hand)L|bowl)$/, over: 1, does: [ // the arm snatched in to her side, the knife brought over before it
        { bones: BOWL, turn: [20, -4, -6], side: 'own', hold: 0.35 },
        { bones: BOWL_FORE, turn: [-36, -26, 0], side: 'own', from: 0.03, hold: 0.35 },
        { bones: KNIFE, turn: [-20, 22, 0], side: 'own', from: 0.08 },
        { bones: KNIFE_FORE, turn: [-26, 26, 0], side: 'own', from: 0.12 },
      ] },
      { at: /^((arm|fore|hand)R|knife)$/, over: 1, does: [
        { bones: KNIFE, turn: [20, 4, 6], side: 'own', hold: 0.35 },
        { bones: KNIFE_FORE, turn: [-36, 26, 0], side: 'own', from: 0.03, hold: 0.35 },
        { bones: BOWL, turn: [-24, -22, 0], side: 'own', from: 0.08 },
        { bones: BOWL_FORE, turn: [-24, -26, 0], side: 'own', from: 0.12 },
      ] },
      { at: /^leg$/, over: 0.95, does: [ // she lurches over it, her arms flung out to keep her feet
        { bones: /^arm[LR]$/, turn: [-14, 0, 30], from: 0.04 },
        { bones: /^arm[LR]$/, turn: [-30, 0, 8], side: 'far', from: 0.08 },
        { bones: FORE, turn: [-20, 0, 0], side: 'pair', from: 0.1 },
      ] },
    ],
  },
  habits: [ // She cackles; she turns the knife about in her claw; she peers at you with her head on one side.
    { every: [4, 8], over: 1.6, does: [{ bones: JAW, turn: [12, 0, 0], hold: 0.55 }, { bones: JAW, turn: [6, 0, 0], beats: 5 }, { bones: TRUNK, turn: [2.6, 0, 0], beats: 5 }, { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 5 }, { bones: HEAD, turn: [-6, 3, 8], hold: 0.5 }] },
    { every: [5, 10], over: 1.5, does: [{ bones: KNIFE_FORE, turn: [-22, 0, 0], side: 'own', hold: 0.5 }, { bones: KNIFE_HAND, turn: [0, 0, 28], side: 'own', beats: 1.5, from: 0.15, to: 0.95 }] },
    { every: [7, 13], over: 2.2, does: [{ bones: HEAD, turn: [0, 5, 13], hold: 0.55, late: 0.04 }, { bones: TRUNK, turn: [4, 0, 3], hold: 0.5 }] },
  ],
};
