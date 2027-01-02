/**
 * Bent double, a shallow old breath, claws that never rest; short quick steps under a trunk that rocks over them. She looks up at you from
 * under her brows. Little and old, and stronger than any man: what she does she does with her whole crooked back, and she is amused by it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */
import { cries, FINGERS, MAN } from '../motionKinds';
import { COLLAR, FORE, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;
const [BOWL, KNIFE] = [/^armL$/, /^armR$/]; // the arm that has the bowl, and the one that has the knife...
const [BOWL_FORE, KNIFE_FORE] = [/^foreL$/, /^foreR$/];
const KNIFE_HAND = /^handR$/; // ...and the claw it is in

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.3, 0.2]),
  steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.6, 0.94], lift: 0.05, quick: 0.8 }, // she scurries: many short steps
  carriage: { hips: 6, chest: 7, list: 11, sway: 0.046, bob: 0.011, arms: 10, elbow: 6 },
  breath: { every: 3.2, chest: 2.6, shoulders: 4, winded: 1 },
  shift: { every: [2.6, 5.5], over: 1.1, far: 0.027, list: 4, turn: 3.6 },
  slips: 0.5, // (an old woman in a gown to her ankles: she is out of its way with her feet under her)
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
      // "Intoning some croaking ritual": a breath of it is drawn, and she is rocked by it from the one foot to the other, slowly, the bowl kept where it is.
      keziah_croak: [
        { at: 0.55, ahead: -0.012, up: 0.004, lean: -5, nod: -8, raise: 8 },
        { at: 0.95, ahead: -0.018, up: 0.005, lean: -8, nod: -11, raise: 11 },
        { at: 1.25, ahead: 0.024, up: -0.045, aside: 0.036, lean: 13, turn: 11, tilt: 14, nod: -4, cock: 12, raise: 3, shake: 0.8 },
        { at: 1.55, ahead: 0.01, up: -0.016, aside: 0, lean: 5, turn: 0, tilt: 0, nod: -9, cock: 0, raise: 6, shake: 0.5 },
        { at: 1.85, ahead: 0.024, up: -0.045, aside: -0.036, lean: 13, turn: -11, tilt: -15, nod: -4, cock: -13, raise: 3, shake: 0.8 },
        { at: 2.3, ahead: 0.012, up: -0.026, aside: 0.02, lean: 8, turn: 6, tilt: 8, nod: 3, cock: 7, raise: 1 },
        { at: 2.65, up: -0.008, aside: 0, lean: 3, turn: 0, tilt: 0, nod: 3, cock: 0, raise: 3 },
      ],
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
    // Down on her hams with her head laid over, she listens for them at their holes, and beckons them out with the point of the knife; and as they come she hugs herself, and titters.
    summon: [
      { from: 2, to: 52, does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.095, 0.01], hold: 0.45 },
        { bones: KNIFE, turn: [-66, 0, -6], side: 'own', hold: 0.5 },
        { bones: KNIFE_FORE, turn: [-10, 0, 0], side: 'own', hold: 0.5 },
        { bones: KNIFE_FORE, turn: [17, 0, 0], side: 'own', beats: 3, from: 0.12 },
        { bones: KNIFE_HAND, turn: [24, 0, 0], side: 'own', beats: 3, from: 0.16 },
        { bones: TRUNK, turn: [4, 0, 4], hold: 0.45 },
      ] },
      { from: 34, to: 84, does: [
        { bones: BOWL_FORE, turn: [-30, -18, 0], side: 'own', hold: 0.45 },
        { bones: KNIFE_FORE, turn: [-38, 20, 0], side: 'own', hold: 0.4, from: 0.06 },
        { bones: TRUNK, turn: [3.2, 0, 0], beats: 5, from: 0.1 },
        { bones: COLLAR, turn: [0, 0, 8], side: 'pair', beats: 5, from: 0.12 },
        { bones: HEAD, turn: [-6, 0, 4], hold: 0.4, from: 0.05 },
        { bones: JAW, turn: [13, 0, 0], hold: 0.5 },
        { bones: JAW, turn: [6, 0, 0], beats: 5, from: 0.05 },
      ] },
    ],
    // The knife comes up beside her face and points at you; the bowl is drawn in under it.
    keziah_eye: [{ from: 8, to: 80, does: [
      { bones: KNIFE, turn: [-44, 0, 8], side: 'own', hold: 0.4 },
      { bones: KNIFE_FORE, turn: [-74, 0, 0], side: 'own', hold: 0.4, from: 0.05 },
      { bones: KNIFE_HAND, turn: [0, 0, 16], side: 'own', beats: 2, from: 0.28, to: 0.86 },
      { bones: BOWL_FORE, turn: [-14, -18, 0], side: 'own', hold: 0.4, from: 0.08 },
      { bones: JAW, turn: [9, 0, 0], hold: 0.3, from: 0.42 },
      { bones: JAW, turn: [5, 0, 0], beats: 4, from: 0.55 },
    ] }],
    // The bowl is held up beside her face, not before it, and the knife beats the time of the croaking.
    keziah_croak: [
      { from: 12, to: 104, does: [
        { bones: BOWL, turn: [0, 26, 0], side: 'own', hold: 0.66 },
        { bones: BOWL, turn: [15, 0, 0], side: 'own', beats: 3.5, from: 0.16, to: 0.94 }, // (it is rocked there as one rocks a child)
        { bones: BOWL_FORE, turn: [10, 0, 12], side: 'own', beats: 3.5, from: 0.22, to: 0.98 },
      ] },
      { from: 34, to: 98, does: [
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
    ] }, { from: 58, to: 100, does: [ // and the bowl is brought in under the point of it, to have what drips from it
      { bones: BOWL, turn: [-20, 6, 0], side: 'own', hold: 0.4 },
      { bones: BOWL_FORE, turn: [-26, -34, 0], side: 'own', hold: 0.4, from: 0.04 },
      { bones: KNIFE_HAND, turn: [16, 0, 0], side: 'own', beats: 2, from: 0.2 },
      { bones: HEAD, turn: [6, 0, 9], hold: 0.4, from: 0.06 },
      { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 4, from: 0.3 },
    ] }],
    // She looks after what she has flung there, and is amused.
    keziah_yank: [{ from: 46, to: 88, does: [
      { bones: HEAD, turn: [-5, 0, 12], hold: 0.4 },
      { bones: TRUNK, turn: [3, 0, 0], beats: 4, from: 0.1 },
      { bones: COLLAR, turn: [0, 0, 8], side: 'pair', beats: 4, from: 0.1 },
      { bones: JAW, turn: [13, 0, 0], hold: 0.5 },
    ] }],
    // The blade is held up after the cut, and looked along.
    keziah_knife: [{ from: 48, to: 82, does: [
      { bones: KNIFE, turn: [-16, 0, 0], side: 'own', hold: 0.35 },
      { bones: KNIFE_FORE, turn: [-32, 0, 0], side: 'own', hold: 0.4, from: 0.04 },
      { bones: KNIFE_HAND, turn: [0, 0, 20], side: 'own', beats: 1, from: 0.2 },
      { bones: HEAD, turn: [4, -8, 10], side: 'own', hold: 0.35, from: 0.06 },
    ] }],
    // "A croaking voice that persuaded and threatened": she nods it at you, her head laid now on this side and now on that, and wags the knife to it.
    speak: [{ from: 0, to: 60, round: true, does: [
      { bones: TRUNK, turn: [4, 0, 0], side: 'own' },
      { bones: TRUNK, turn: [3.4, 4, 0], side: 'own', beats: 1, from: 0.05 },
      { bones: HEAD, turn: [-3, 0, 0], side: 'own' },
      { bones: HEAD, turn: [6, 0, 9], side: 'own', beats: 1 },
      { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 1, from: 0.2 },
      { bones: KNIFE, turn: [-15, 0, 0], side: 'own' },
      { bones: KNIFE_FORE, turn: [-25, 0, 0], side: 'own' },
      { bones: KNIFE_FORE, turn: [13, 0, 0], side: 'own', beats: 1, from: 0.1 },
      { bones: KNIFE_HAND, turn: [8, 0, 14], side: 'own', beats: 1, from: 0.2 },
      { bones: BOWL_FORE, turn: [-14, -8, 0], side: 'own' },
      { bones: BOWL_FORE, turn: [5, 0, 0], side: 'own', beats: 1, from: 0.4 },
    ] }],
    // Thrown back on her heels she flails to keep her feet, and drops forward again on her bent knees.
    stagger: [{ from: 0, to: 34, does: [
      { bones: TRUNK, turn: [-7, 0, 5], side: 'own', to: 0.62, hold: 0.25 },
      { bones: HEAD, turn: [-9, 8, 0], side: 'own', from: 0.04, to: 0.7, hold: 0.25 },
      { bones: BOWL, turn: [-16, 0, 26], side: 'own', from: 0.02, to: 0.7, hold: 0.2 },
      { bones: KNIFE, turn: [-34, 0, -18], side: 'own', from: 0.1, to: 0.8, hold: 0.2 },
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, 0], side: 'own', from: 0.4, to: 1, hold: 0.2 },
      { bones: TRUNK, turn: [6, 0, -3], side: 'own', from: 0.5, to: 1, hold: 0.2 },
      { bones: JAW, turn: [16, 0, 0], to: 0.9, hold: 0.5 },
    ] }],
    // The chain is about her throat: she wrenches from it to the one side and to the other, her head dragged back, her knees going under her.
    death: [{ from: 6, to: 50, does: [
      { bones: TRUNK, turn: [0, 5, 7], side: 'own', beats: 2 },
      { bones: TRUNK, turn: [-6, 0, 0], side: 'own', to: 0.85, hold: 0.45 },
      { bones: HEAD, turn: [0, 8, -8], side: 'own', beats: 2.5, from: 0.05 },
      { bones: HEAD, turn: [-9, 0, 0], side: 'own', to: 0.85, hold: 0.5 },
      { bones: HIPS, turn: [0, 0, 0], move: [0.03, 0, 0], side: 'own', beats: 1.5 },
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.035, 0], side: 'own', from: 0.3, to: 0.92, hold: 0.3 },
      { bones: KNIFE, turn: [-15, 0, 0], side: 'own', beats: 1.5, from: 0.1 },
      { bones: KNIFE_HAND, turn: [18, 0, 0], side: 'own', beats: 3, from: 0.1 },
      { bones: JAW, turn: [17, 0, 0], hold: 0.6 },
    ] }, { from: 54, to: 170, does: [ // and what is left of her does not kneel there: the hips go over to the side they were failing on, and the gown comes down after them
      { bones: HIPS, turn: [-17, 0, 20], move: [0.03, -0.1, 0], side: 'own', hold: 0.7 },
      { bones: TRUNK, turn: [0, 0, -5], side: 'own', from: 0.03, hold: 0.7 },
    ] }],
    // Out of the air edgewise, she turns there a little, as on a thread. On her feet she cranes at you; tries the blade; and holds the bowl out to have it filled.
    arrive: [
      { from: 6, to: 84, does: [{ bones: HIPS, turn: [0, 7, 3], beats: 1 }, { bones: HEAD, turn: [4, 0, 6], beats: 1, from: 0.1 }] },
      { from: 170, to: 236, does: [
        { bones: TRUNK, turn: [5, -3, 0], hold: 0.45 },
        { bones: HEAD, turn: [-6, 0, 13], hold: 0.4, from: 0.08, to: 0.6 },
        { bones: HEAD, turn: [-4, 0, -9], hold: 0.35, from: 0.5 },
        { bones: COLLAR, turn: [0, 0, 7], side: 'pair', hold: 0.5 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0.012], hold: 0.45 },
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
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.018, 0.02], hold: 0.45 },
      ] },
    ],
    // The bowl and the knife lifted to what comes: she goes down under it, and up with it, croaking, and shakes with it to her hem.
    phase: [
      { from: 4, to: 34, does: [{ bones: TRUNK, turn: [7, 0, 0] }, { bones: HEAD, turn: [9, 0, 0], from: 0.06 }, { bones: HIPS, turn: [0, 0, 0], move: [0, -0.04, 0] }] },
      { from: 24, to: 86, does: [
        { bones: TRUNK, turn: [-7, 0, 0], hold: 0.5 },
        { bones: HEAD, turn: [-13, 0, 0], hold: 0.45, from: 0.05 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, 0.012, 0.01], hold: 0.5 },
        { bones: BOWL, turn: [-14, 0, 0], side: 'own', hold: 0.4, from: 0.04 },
        { bones: KNIFE, turn: [-18, 0, 0], side: 'own', hold: 0.4, from: 0.1 },
        { bones: FORE, turn: [5, 0, 0], side: 'pair', beats: 6 },
        { bones: TRUNK, turn: [0, 2.6, 2.6], beats: 3 },
        { bones: JAW, turn: [15, 0, 0], hold: 0.6 },
        { bones: JAW, turn: [6, 0, 0], beats: 5 },
      ] },
    ],
  },
  wields: /^(knife|bowl)$/, // (neither goes through the floor, however low she is bowed over it)
  hurt: { // old and light: a blow goes far with her. She screeches, and wards with both arms: what she carries she never lets go of
    give: 1.15, back: 1.1, looks: 0.5, knock: { far: 0.045, hz: 2, damp: 0.9 },
    own: [
      cries(17, 0.8),
      { at: /^head$/, over: 1.15, does: [ // the bowl clapped up over her face and the other claw over that, and she goes down behind the two of them
        { bones: BOWL, turn: [-62, -16, 0], side: 'own', hold: 0.45 },
        { bones: BOWL_FORE, turn: [-62, -34, 0], side: 'own', hold: 0.45, from: 0.03 },
        { bones: KNIFE, turn: [-40, 26, 10], side: 'own', from: 0.05, hold: 0.4 },
        { bones: KNIFE_FORE, turn: [-62, 36, 0], side: 'own', from: 0.08, hold: 0.4 },
        { bones: TRUNK, turn: [8, 0, 0], hold: 0.35 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.035, -0.015], hold: 0.35 },
      ] },
      { at: JAW, over: 1.2, does: [ // that shrivelled chin is knocked askew: she champs it back into its place, and juts it at you
        { bones: JAW, turn: [10, 13, 0], to: 0.5, hold: 0.4 },
        { bones: JAW, turn: [13, 0, 0], beats: 3, from: 0.42 },
        { bones: HEAD, turn: [0, -12, 7], to: 0.55, hold: 0.35 },
        { bones: HEAD, turn: [-11, 5, 0], from: 0.46, hold: 0.35 },
        { bones: HEAD, turn: [0, 10, 5], beats: 2.5, from: 0.38, to: 0.92 },
        { bones: TRUNK, turn: [6, 0, 0], from: 0.46, hold: 0.35 },
        { bones: BOWL, turn: [24, 0, 0], side: 'own', to: 0.66, hold: 0.5 }, // (she has no hand to spare for it)
        { bones: BOWL_FORE, turn: [34, 0, 0], side: 'own', to: 0.66, hold: 0.5 },
        { bones: KNIFE, turn: [46, 0, -6], side: 'own', to: 0.6, hold: 0.4 },
      ] },
      { at: /^chest$/, over: 1.15, does: [ // caved in about it with the bowl hugged there; and then she has her face out at you, grinning over the knife
        { bones: BOWL, turn: [-20, 0, 0], along: true, side: 'own', to: 0.9 }, // (from behind it flies out)
        { bones: BOWL_FORE, turn: [-60, 0, 0], along: true, side: 'own', from: 0.03, to: 0.92 },
        { bones: BOWL, turn: [0, -16, -6], along: true, side: 'own', to: 0.54 }, // (and is out from before her again before it comes down past her skirts)
        { bones: BOWL_FORE, turn: [0, -34, 0], along: true, side: 'own', from: 0.03, to: 0.56 },
        { bones: BOWL, turn: [-10, 0, 16], side: 'own', from: 0.45, to: 0.97, hold: 0.25 },
        { bones: COLLAR, turn: [0, 0, 12], side: 'pair', to: 0.7, hold: 0.4 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.03, -0.02], along: true, to: 0.62 },
        { bones: TRUNK, turn: [5, 0, 0], along: true, to: 0.6 },
        { bones: KNIFE, turn: [-34, 0, 0], side: 'own', from: 0.2 },
        { bones: KNIFE_FORE, turn: [-24, 0, 0], side: 'own', from: 0.24 },
        { bones: TRUNK, turn: [7, 0, 0], from: 0.5, hold: 0.35 },
        { bones: HEAD, turn: [-13, 0, 10], from: 0.52, hold: 0.35 },
        { bones: JAW, turn: [11, 0, 0], from: 0.55, hold: 0.4 },
      ] },
      { at: /^(hips|robe.*)$/, over: 1.25, does: [ // it doubles her up: down on her hams with her arms wrapped over her belly and her forehead to her knees; and up again out of it, spitting
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.085, -0.03], along: true, to: 0.8, hold: 0.4 },
        { bones: TRUNK, turn: [9, 0, 0], along: true, to: 0.72, hold: 0.4 },
        { bones: HEAD, turn: [9, 0, 0], along: true, from: 0.04, to: 0.68, hold: 0.4 },
        { bones: BOWL, turn: [6, -14, -4], along: true, side: 'own', to: 0.85, hold: 0.4 }, // (from behind they are thrown out and back instead)
        { bones: BOWL_FORE, turn: [-22, -42, 0], along: true, side: 'own', from: 0.03, to: 0.85, hold: 0.4 },
        { bones: KNIFE, turn: [-12, 8, -4], along: true, side: 'own', from: 0.02, to: 0.85, hold: 0.4 },
        { bones: KNIFE_FORE, turn: [-44, 26, 0], along: true, side: 'own', from: 0.05, to: 0.88, hold: 0.4 },
        { bones: HEAD, turn: [-10, 0, 9], from: 0.68 },
      ] },
      { at: /^arm[LR]$/, over: 1.1, does: [ // that shoulder goes up to her ear, and she turns it from you behind the other, a hump with a stare over it
        { bones: COLLAR, turn: [0, 14, 20], hold: 0.4 },
        { bones: TRUNK, turn: [3, 15, -6], hold: 0.4 },
        { bones: HEAD, turn: [0, -19, 9], from: 0.06, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [22, 0, 4], hold: 0.4 },
        { bones: FORE, turn: [-26, 0, 0], from: 0.04, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [-26, 0, 0], side: 'far', from: 0.1, hold: 0.35 },
        { bones: FORE, turn: [-30, 0, 0], side: 'far', from: 0.14, hold: 0.3 },
      ] },
      { at: /^fore[LR]$/, over: 1.05, does: [ // it is snatched in to her belly, and she curls up over it like a spider over a fly
        { bones: HIPS, turn: [0, 0, 0], move: [-0.012, -0.045, -0.01], hold: 0.35 },
        { bones: TRUNK, turn: [10, 0, -4], hold: 0.35 },
        { bones: HEAD, turn: [7, 8, 0], from: 0.05, hold: 0.35 },
        { bones: /^arm[LR]$/, turn: [14, -4, -6], hold: 0.35 },
        { bones: FORE, turn: [-40, -30, 0], from: 0.03, hold: 0.35 },
        { bones: /^arm[LR]$/, turn: [-16, 18, 0], side: 'far', from: 0.08, hold: 0.3 },
        { bones: FORE, turn: [-26, 24, 0], side: 'far', from: 0.12, hold: 0.3 },
      ] },
      { at: /^(hand[LR]|knife|bowl)$/, over: 1.15, does: [ // all but struck out of her claw: she flings that hand up out of your reach, wrings it there, and hisses at it
        { bones: /^arm[LR]$/, turn: [-50, 0, 34], hold: 0.45 },
        { bones: FORE, turn: [-46, 0, 0], from: 0.04, hold: 0.45 },
        { bones: KNIFE_HAND, turn: [0, 50, 0], hold: 0.45 }, // (the point of it is kept from her own face)
        { bones: /^hand[LR]$/, turn: [18, 0, 0], beats: 3.5, from: 0.1, to: 0.9 },
        { bones: TRUNK, turn: [-6, -8, -9], hold: 0.4 },
        { bones: HEAD, turn: [-7, 13, 9], from: 0.06, hold: 0.4 },
      ] },
      { at: /^thigh[LR]$/, over: 1.2, does: [ // that hip goes from under her and the gown is down about it on the floor; she has her claw on the place, and hauls herself up again by that
        { bones: HIPS, turn: [0, 0, 15], move: [0.035, -0.095, 0], hold: 0.4 },
        { bones: TRUNK, turn: [6, -6, -6], from: 0.02, hold: 0.4 },
        { bones: HEAD, turn: [-8, 12, 8], from: 0.08, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [14, 0, -4], from: 0.04, hold: 0.45 },
        { bones: FORE, turn: [-8, -16, 0], from: 0.06, hold: 0.45 },
        { bones: /^arm[LR]$/, turn: [-10, 0, -16], side: 'far', from: 0.08, hold: 0.3 },
      ] },
      { at: /^shin[LR]$/, over: 1.1, does: [ // she claws after it with both hands, bent to the floor
        { bones: HIPS, turn: [0, 0, 0], move: [-0.03, -0.035, -0.045], hold: 0.4 },
        { bones: TRUNK, turn: [12, 6, -3], hold: 0.4 },
        { bones: HEAD, turn: [5, 6, 0], from: 0.06, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [-34, 0, -20], from: 0.03, hold: 0.4 },
        { bones: FORE, turn: [22, 0, 0], from: 0.06, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [-16, 14, 14], side: 'far', from: 0.1, hold: 0.35 },
      ] },
      { at: /^foot[LR]$/, over: 1.1, does: [ // she hops from it like a crow, all of her up on the other leg, her skirts snatched up out of the way in both fists
        { bones: HIPS, turn: [0, 0, -9], move: [-0.055, 0, 0.01], hold: 0.4 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, 0.03, 0], beats: 2.5, to: 0.85 },
        { bones: TRUNK, turn: [5, 0, -12], hold: 0.4 },
        { bones: HEAD, turn: [-6, 9, 12], from: 0.05, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [8, 0, 10], side: 'pair', hold: 0.45 },
        { bones: FORE, turn: [-36, -26, 0], side: 'pair', from: 0.04, hold: 0.45 },
      ] },
    ],
  },
  // Of one that is never quite quiet: she cackles; turns the knife about in her claw; peers at you with her head on one side; looks round of a sudden
  // at a corner of the room, "where the downward slant met the inward slant", and back; and rocks from foot to foot, mumbling into the bowl.
  habits: [
    { every: [4.5, 8], over: 1.6, does: [
      { bones: JAW, turn: [12, 0, 0], hold: 0.55 },
      { bones: JAW, turn: [6, 0, 0], beats: 5 },
      { bones: TRUNK, turn: [3, 0, 0], beats: 5 },
      { bones: COLLAR, turn: [0, 0, 8], side: 'pair', beats: 5 },
      { bones: HEAD, turn: [-7, 3, 9], hold: 0.5 },
    ] },
    { every: [4.5, 9], over: 1.9, does: [
      { bones: KNIFE, turn: [-22, 0, 0], side: 'own', hold: 0.45 },
      { bones: KNIFE_FORE, turn: [-30, 0, 0], side: 'own', hold: 0.5, from: 0.03 },
      { bones: KNIFE_HAND, turn: [0, 0, 28], side: 'own', beats: 1.5, from: 0.15, to: 0.95 },
      { bones: HEAD, turn: [5, -9, 0], side: 'own', hold: 0.45, from: 0.08 },
    ] },
    { every: [6, 11], over: 2.2, does: [{ bones: HEAD, turn: [0, 5, 15], hold: 0.55, late: 0.04 }, { bones: TRUNK, turn: [5, 0, 4], hold: 0.5 }] },
    { every: [6, 12], over: 1.5, does: [
      { bones: HEAD, turn: [-7, 24, 0], hold: 0.55, late: 0.03 },
      { bones: TRUNK, turn: [-2, 7, 0], hold: 0.5, from: 0.05 },
      { bones: COLLAR, turn: [0, 0, 8], side: 'pair', hold: 0.5, from: 0.03 },
    ] },
    { every: [5, 9], over: 2.8, does: [
      { bones: HIPS, turn: [0, 0, 0], move: [0.022, 0, 0], beats: 2 },
      { bones: TRUNK, turn: [0, 0, 4], beats: 2, from: 0.03 },
      { bones: HEAD, turn: [0, 0, -5], beats: 2, from: 0.07 },
      { bones: HEAD, turn: [7, 0, 0], hold: 0.5 },
      { bones: BOWL, turn: [-14, 0, 0], side: 'own', hold: 0.5 },
      { bones: BOWL_FORE, turn: [-34, -12, 0], side: 'own', hold: 0.5, from: 0.03 },
      { bones: JAW, turn: [6, 0, 0], beats: 6 },
    ] },
  ],
  waves: [{ bones: FINGERS, deg: 5, every: 1.9, late: 0.3 }], // "the crone's withered claws" are never at rest
};
