/**
 * "His figure, lean to the proportions of a skeleton, was strangely bent and almost lost within the voluminous folds of his peculiar
 * garment": six hundred years kept from death by what he carries in phials at his breast. So his hands go there first, whatever befalls
 * him; and there is hardly any weight in him, but a hatred that has not aged. He looks out from under his brow, his long claws are never
 * quite still, and he hurries bent double. Once the elixir fails him he is as dry as a stick, and shakes.
 * How he carries himself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN, MAN_SOFT } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionHurt, MotionStroke, MotionWince } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;

type When = Pick<MotionStroke, 'from' | 'to' | 'hold' | 'beats' | 'side'>;

/** His long fingers crook one after another, from the little one in. */
const claws = (much: number, { from = 0, to = 1, ...more }: When = {}): MotionStroke[] =>
  [/^pk[123][LR]$/, /^rg[123][LR]$/, /^md[123][LR]$/, /^ix[123][LR]$/].map((bones, k) => ({
    bones, turn: [much, 0, 0], late: 0.02, from: from + 0.045 * k, to: Math.min(1, to - 0.045 * (3 - k)), ...more,
  }));

/** What each part of him does about a wound, whichever of his two bodies has it. */
const OWN: readonly MotionWince[] = [
  { // both long hands are up before his face, the claws spread, and he glares out between them
    at: /^head$/, not: JAW, over: 1.35,
    does: [
      { bones: ARM, turn: [-24, 0, 0], side: 'pair', to: 0.9, hold: 0.45 },
      { bones: FORE, turn: [-68, -20, 0], side: 'pair', from: 0.04, to: 0.95, hold: 0.45 },
      ...claws(-16, { side: 'pair', from: 0.1, to: 0.95, hold: 0.4 }),
      { bones: TRUNK, turn: [5, -5, 5], from: 0.03, to: 0.85, hold: 0.4 },
      { bones: HEAD, turn: [-9, 9, -8], from: 0.42, to: 1, hold: 0.35 },
    ],
  },
  { // his teeth are knocked together: his head goes up, the beard flung after it, and he hisses it back at you
    at: JAW, over: 1.3,
    does: [
      { bones: HEAD, turn: [-14, -7, 9], to: 0.55, hold: 0.25 },
      { bones: TRUNK, turn: [-5, 0, 4], to: 0.55, hold: 0.25 },
      { bones: /^neck$/, turn: [15, 0, 0], from: 0.42, to: 1, hold: 0.35 },
      { bones: /^head$/, turn: [-12, 5, 0], from: 0.42, to: 1, hold: 0.35 },
      { bones: TRUNK, turn: [6, 0, 0], from: 0.42, to: 1, hold: 0.35 },
      { bones: JAW, turn: [17, 0, 0], from: 0.36, to: 0.98, hold: 0.5 },
    ],
  },
  { // caught by the beard he is pulled down by it, and jerks it free
    at: /^beard$/, over: 1.2,
    does: [
      { bones: HEAD, turn: [17, 8, 0], to: 0.5, hold: 0.3 },
      { bones: TRUNK, turn: [8, 5, 0], to: 0.55, hold: 0.3 },
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0.02], to: 0.6, hold: 0.3 },
      { bones: HEAD, turn: [-10, -14, 8], from: 0.42, to: 1, hold: 0.2 },
      { bones: TRUNK, turn: [-5, -7, 0], from: 0.42, to: 1, hold: 0.2 },
    ],
  },
  { // "he drew from his tunic a phial": they are there, and he shuts himself up round them, both arms over his breast, one shoulder to you
    at: /^chest$/, over: 1.5,
    does: [
      { bones: COLLAR, turn: [0, -13, 8], side: 'pair', hold: 0.45 },
      { bones: ARM, turn: [-8, 0, 18], side: 'far', hold: 0.45 },
      { bones: FORE, turn: [-58, 40, 0], side: 'far', from: 0.04, hold: 0.45 },
      { bones: TRUNK, turn: [11, 0, 0], along: true, from: 0.03, hold: 0.45 },
      { bones: TRUNK, turn: [0, -13, 0], from: 0.05, hold: 0.45 },
      { bones: HEAD, turn: [4, 0, 0], along: true, from: 0.06, hold: 0.45 },
      { bones: HEAD, turn: [-8, 11, -6], from: 0.08, hold: 0.45 },
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, -0.025], along: true, to: 0.9, hold: 0.4 },
    ],
  },
  { // there is nothing in him to stop it: he folds in the middle like a dry stalk
    at: /^(hips|tunic)$/, over: 1.4,
    does: [
      { bones: TRUNK, turn: [13, 0, 0], along: true, from: 0.03, to: 0.92, hold: 0.4 },
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.045, -0.05], along: true, to: 0.9, hold: 0.4 },
      { bones: HEAD, turn: [-10, 0, 0], from: 0.3, to: 1, hold: 0.35 },
      { bones: ARM, turn: [-9, 0, 12], side: 'far', from: 0.06, to: 0.92, hold: 0.35 },
    ],
  },
  { // the shoulder is wrung back out of the way, he shuts his arms over it, and hates you across them
    at: /^arm[LR]$/, over: 1.3,
    does: [
      { bones: TRUNK, turn: [3, 13, -5], to: 0.9, hold: 0.35 },
      { bones: COLLAR, turn: [0, 9, 9], to: 0.85, hold: 0.4 },
      { bones: HIPS, turn: [0, 6, 0], move: [-0.015, -0.015, -0.02], to: 0.9, hold: 0.35 },
      { bones: HEAD, turn: [-9, -9, 7], from: 0.25, to: 1, hold: 0.4 },
    ],
  },
  { // he puts it away into the other sleeve, bent over it
    at: /^(fore|sleeve)[LR]$/, over: 1.45,
    does: [
      { bones: FORE, turn: [-32, 24, 0], to: 0.9, hold: 0.5 },
      { bones: FORE, turn: [-32, 24, 0], side: 'far', from: 0.08, to: 0.95, hold: 0.45 },
      { bones: COLLAR, turn: [0, -7, 9], side: 'pair', to: 0.9, hold: 0.45 },
      { bones: TRUNK, turn: [10, 7, -4], from: 0.02, to: 0.92, hold: 0.45 },
      { bones: HEAD, turn: [8, 6, -7], from: 0.08, hold: 0.45 },
    ],
  },
  { // "long, claw-like, and gnarled": it is held up before his eyes, the fingers shaking, to see what is left of it
    at: /^hand[LR]$/, over: 1.6,
    does: [
      { bones: ARM, turn: [-46, 0, 5], from: 0.03, to: 0.92, hold: 0.45 },
      { bones: FORE, turn: [-38, -10, 0], from: 0.05, to: 0.94, hold: 0.5 },
      { bones: HAND, turn: [15, 0, 9], beats: 5, from: 0.16, to: 0.9 },
      ...claws(20, { from: 0.2, to: 0.96, hold: 0.4 }),
      { bones: TRUNK, turn: [-4, 6, 0], to: 0.9, hold: 0.4 },
      { bones: HEAD, turn: [5, 9, -9], from: 0.1, hold: 0.5 },
    ],
  },
  { // the leg goes from under what little there is of him, and he is down on that side in his own skirts, a claw out for the floor
    at: /^thigh[LR]$/, over: 1.5,
    does: [
      { bones: HIPS, turn: [0, 0, -5], move: [0.022, -0.085, -0.01], to: 0.92, hold: 0.35 },
      { bones: TRUNK, turn: [9, 0, -10], from: 0.03, to: 0.92, hold: 0.35 },
      { bones: ARM, turn: [-12, 0, 20], from: 0.05, to: 0.92, hold: 0.35 },
      { bones: ARM, turn: [4, 0, -26], side: 'far', from: 0.08, to: 0.92, hold: 0.3 },
      { bones: HEAD, turn: [-12, 0, 8], from: 0.14, hold: 0.35 },
    ],
  },
  { // he skips off it, back and aside, as lightly as an old goat
    at: /^shin[LR]$/, over: 1.1,
    does: [
      { bones: HIPS, turn: [0, 0, 5], move: [-0.045, 0.012, -0.03], to: 0.85, hold: 0.25 },
      { bones: TRUNK, turn: [7, -8, 9], to: 0.9, hold: 0.3 },
      { bones: ARM, turn: [-16, 0, 25], side: 'pair', from: 0.04, to: 0.85, hold: 0.25 },
      { bones: FORE, turn: [-24, 0, 0], side: 'pair', from: 0.08, to: 0.92, hold: 0.25 },
      { bones: HEAD, turn: [-6, 8, 0], from: 0.1, to: 0.95, hold: 0.3 },
    ],
  },
  { // it is snatched up under the tunic, and he gathers his skirts in after it and looks to it
    at: /^foot[LR]$/, over: 1.35,
    does: [
      { bones: HIPS, turn: [0, 0, 0], move: [-0.035, -0.02, 0], to: 0.9, hold: 0.4 },
      { bones: TRUNK, turn: [15, 4, 0], from: 0.02, to: 0.92, hold: 0.4 },
      { bones: ARM, turn: [-7, 0, -6], from: 0.04, to: 0.9, hold: 0.4 },
      { bones: ARM, turn: [10, 0, -24], side: 'far', from: 0.08, to: 0.92, hold: 0.35 },
      { bones: HEAD, turn: [9, 6, 0], from: 0.1, hold: 0.4 },
    ],
  },
];

const HURT: MotionHurt = { // there is little of him in all that cloth: he is driven far, and comes back slowly
  give: 1.2, back: 0.95, pain: 1.05, looks: 0.3, knock: { far: 0.042, hz: 1.7, damp: 0.85, tilt: 2 },
  own: [cries(12, 0.7), ...OWN],
};

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.5, 0.5]),
  skin: [{ of: /^(hips|spine|chest|tail)/, not: /^beard/ }], // (his maker hung the front of the tunic in part on the beard...
  bends: [{ bones: /^beard$/, most: 9 }, { bones: /^beard2$/, most: 11 }, { bones: /^beard3$/, most: 13 }], // ...and made the two as one: flung out level as he went back, it drew the cloth out before him like a tent)
  carriage: { hips: 6, chest: 6.5, list: 4, sway: 0.016, bob: 0.013, arms: 12, elbow: 10 },
  breath: { every: 3.7, chest: 3.2, shoulders: 4.4, winded: 1 },
  shift: { every: [3, 6.5], over: 1.4, far: 0.027, list: 3.6, turn: 5 },
  gaze: { chest: 0.16, yaw: 56, up: 38, down: 30, hz: 1.2 },
  soft: [...MAN_SOFT.filter(({ bones }) => !bones.test('ix1L')), { bones: /^(tb|ix|md|rg|pk)[123][LR]$/, hz: 4, damp: 0.36, share: 0.4, most: 14 }],
  casts: {
    much: 1.1,
    blows: { // he "pronounced in dull yet terrible accents the curse that ever afterward haunted the house": no cry, and nothing let go of. He draws himself up out of his stoop and comes slowly over you with it, once for each of its two lines
      charles_curse: [
        { at: 0.4, ahead: -0.012, up: 0.012, lean: -7, nod: -5, raise: 5 },
        { at: 1, ahead: 0.012, lean: 5, turn: 8, nod: 5, cock: 3, raise: 2 },
        { at: 1.4, ahead: 0.026, up: -0.012, lean: 11, turn: 12, nod: 7, cock: 6, shake: 0.4 },
        { at: 1.62, ahead: 0.016, up: 0, lean: 4, turn: 8, nod: 1, cock: 2, shake: 0.4 },
        { at: 2, ahead: 0.036, up: -0.016, lean: 14, turn: 14, nod: 8, cock: 8, shake: 0.7 },
        { at: 2.5, ahead: 0.012, up: -0.02, lean: 7, turn: 3, nod: 9, raise: -3 },
      ],
    },
  },
  adds: {
    charles_curse: [{ // the long finger is put out at the one it is for, and comes down on each line; the other claw closes at his breast
      from: 6, to: 96,
      does: [
        { bones: /^armR$/, turn: [-72, 0, 0], side: 'own', to: 0.92, hold: 0.5 },
        { bones: /^foreR$/, turn: [-6, 0, 0], side: 'own', to: 0.94, hold: 0.5 },
        { bones: /^foreR$/, turn: [13, 0, 0], side: 'own', beats: 2, from: 0.36, to: 0.72 },
        { bones: /^(md|rg|pk)[123]R$/, turn: [32, 0, 0], side: 'own', from: 0.08, to: 0.94, hold: 0.6 },
        { bones: /^ix[12]R$/, turn: [-26, 0, 0], side: 'own', from: 0.08, to: 0.94, hold: 0.6 },
        { bones: /^armL$/, turn: [-14, 0, 0], side: 'own', from: 0.14, to: 0.96, hold: 0.5 },
        { bones: /^foreL$/, turn: [-58, -26, 0], side: 'own', from: 0.16, hold: 0.5 },
        { bones: /^(ix|md|rg|pk)[123]L$/, turn: [20, 0, 0], side: 'own', from: 0.3, hold: 0.5 },
      ],
    }],
    charles_vial: [
      { // the other claw comes over to screen what he takes out
        from: 1, to: 34,
        does: [
          { bones: /^armL$/, turn: [-16, 0, 0], side: 'own', hold: 0.35 },
          { bones: /^foreL$/, turn: [-52, -26, 0], side: 'own', from: 0.05, hold: 0.35 },
          { bones: HEAD, turn: [2, -7, -6], side: 'own', to: 0.85, hold: 0.4 },
          { bones: TRUNK, turn: [4, -4, 0], side: 'own', to: 0.9, hold: 0.35 },
        ],
      },
      { // his eyes go up with it and down with it, and he bends to see it break
        from: 47, to: 91,
        does: [
          { bones: HEAD, turn: [-13, 0, 6], side: 'own', to: 0.45, hold: 0.25 },
          { bones: HEAD, turn: [2, 0, -10], side: 'own', from: 0.36, hold: 0.35 },
          { bones: TRUNK, turn: [8, -3, 0], side: 'own', from: 0.34, hold: 0.3 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.018, 0.022], side: 'own', from: 0.3, to: 0.95, hold: 0.3 },
          { bones: /^foreL$/, turn: [-30, 0, 0], side: 'own', from: 0.2, hold: 0.4 },
          ...claws(26, { side: 'own', beats: 1.5, from: 0.3 }),
        ],
      },
    ],
    charles_vials: [
      { // three take longer to find
        from: 1, to: 36,
        does: [
          { bones: TRUNK, turn: [6, 6, 0], side: 'own', to: 0.85, hold: 0.35 },
          { bones: HEAD, turn: [3, -10, -7], side: 'own', to: 0.8, hold: 0.45 },
          { bones: /^foreR$/, turn: [7, 9, 0], side: 'own', beats: 3, from: 0.2, to: 0.75 },
          { bones: COLLAR, turn: [0, 0, 8], side: 'pair', to: 0.9, hold: 0.4 },
          { bones: /^armL$/, turn: [-12, 0, 14], side: 'own', from: 0.1, hold: 0.35 },
          { bones: /^foreL$/, turn: [-30, 0, 0], side: 'own', from: 0.15, hold: 0.35 },
        ],
      },
      { // the skirts have hardly come round after him before he looks from the one to the other
        from: 58, to: 99,
        does: [
          { bones: HEAD, turn: [0, 15, 0], side: 'own', beats: 1, to: 0.9 },
          { bones: TRUNK, turn: [6, 0, 0], side: 'own', hold: 0.35 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0], side: 'own', to: 0.9, hold: 0.35 },
          { bones: /^foreL$/, turn: [-34, 0, 0], side: 'own', from: 0.1, hold: 0.4 },
        ],
      },
    ],
    charles_splash: [{ // "leapt backward into the black wood": come down like a spider, he stays down, and looks from side to side for what it did
      from: 48, to: 81,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.04, -0.01], side: 'own', to: 0.85, hold: 0.35 },
        { bones: TRUNK, turn: [7, 0, 0], side: 'own', to: 0.9, hold: 0.35 },
        { bones: TRUNK, turn: [0, 5, 5], side: 'own', beats: 1 },
        { bones: HEAD, turn: [-9, 0, 0], side: 'own', to: 0.95, hold: 0.4 },
        { bones: HEAD, turn: [0, 9, 9], side: 'own', beats: 1, from: 0.05 },
        { bones: ARM, turn: [-8, 0, 14], side: 'pair', to: 0.85, hold: 0.35 },
        ...claws(28, { side: 'own', to: 0.95, beats: 1.5 }),
      ],
    }],
    charles_poison: [
      { // both claws are opened wide before he has you in them
        from: 8, to: 30,
        does: [
          ...claws(-20, { side: 'own' }),
          { bones: HEAD, turn: [-5, 0, 9], side: 'own', hold: 0.35 },
          { bones: COLLAR, turn: [0, 0, 9], side: 'pair', hold: 0.35 },
        ],
      },
      { // "forced poison down his throat": it takes all the strength there is in him, thrust after thrust, his face close to yours
        from: 50, to: 86,
        does: [
          { bones: TRUNK, turn: [9, 0, 0], side: 'own', to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [4, 5, 0], side: 'own', beats: 3, to: 0.85 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0.02], side: 'own', beats: 3, to: 0.85 },
          { bones: HEAD, turn: [0, 5, 13], side: 'own', from: 0.05, to: 0.95, hold: 0.5 },
          { bones: JAW, turn: [12, 0, 0], from: 0.05, to: 0.85, hold: 0.6 },
        ],
      },
    ],
    speak: [{ // a voice of "dull hollowness and latent malevolence": one claw turns each word over before him, his head sinks to it, and his eyes stay on you
      from: 0, to: 60, round: true,
      does: [
        { bones: /^armL$/, turn: [-16, 0, 0], side: 'own' },
        { bones: /^foreL$/, turn: [-24, -6, 0], side: 'own' },
        { bones: /^armL$/, turn: [-7, 0, 5], side: 'own', beats: 1 },
        { bones: /^foreL$/, turn: [-15, -8, 0], side: 'own', beats: 1, from: 0.06 },
        { bones: /^handL$/, turn: [16, 0, -10], side: 'own', beats: 1, from: 0.14 },
        { bones: TRUNK, turn: [3, 0, 0], side: 'own' },
        { bones: TRUNK, turn: [2.5, 3, 0], side: 'own', beats: 1, from: 0.08 },
        { bones: HEAD, turn: [3, 0, 6], side: 'own', beats: 1, from: 0.16 },
      ],
    }],
    stagger: [{ // flung back in his own skirts, he claws at the air for a hold and all but sits down
      from: 0, to: 34,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0.015, -0.045, -0.04], side: 'own', from: 0.05, to: 0.95, hold: 0.3 },
        { bones: TRUNK, turn: [-4, 0, 7], side: 'own', beats: 1 },
        { bones: ARM, turn: [-16, 0, 16], side: 'struck', beats: 1.5 },
        { bones: ARM, turn: [16, 0, -16], side: 'far', beats: 1.5, from: 0.06 },
        ...claws(-22, { side: 'own', to: 0.8, hold: 0.4 }),
        { bones: JAW, turn: [14, 0, 0], to: 0.8, hold: 0.4 },
      ],
    }],
    phase: [
      { // it comes up in two heaves that shake all of him, his knees going under him
        from: 2, to: 34,
        does: [
          { bones: TRUNK, turn: [7, 0, 0], side: 'own', beats: 2.5 },
          { bones: HEAD, turn: [9, 0, 0], side: 'own', beats: 2.5, from: 0.04 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.03, -0.012], side: 'own', hold: 0.4 },
          { bones: COLLAR, turn: [0, -6, 10], side: 'pair', beats: 2.5 },
        ],
      },
      { // he looks from the one hand to the other: they are going as he looks
        from: 28, to: 64,
        does: [
          { bones: HEAD, turn: [5, 15, 5], side: 'own', beats: 1 },
          { bones: /^foreL$/, turn: [-15, 0, 0], side: 'own', to: 0.55, hold: 0.3 },
          { bones: /^foreR$/, turn: [-15, 0, 0], side: 'own', from: 0.45, to: 0.95, hold: 0.3 },
          { bones: HAND, turn: [9, 0, 0], side: 'own', beats: 6 },
          { bones: TRUNK, turn: [1.6, 0, 2.2], side: 'own', beats: 6 },
        ],
      },
      { // "a shocking sound like the hissing of a serpent": and as a serpent does he sways with it, drawn up and back
        from: 74, to: 118,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.022, 0, 0.01], side: 'own', beats: 1.5 },
          { bones: TRUNK, turn: [2, 4, 7], side: 'own', beats: 1.5, from: 0.04 },
          { bones: /^neck$/, turn: [15, 0, 0], side: 'own', from: 0.05, to: 0.85, hold: 0.45 },
          { bones: /^head$/, turn: [-11, 0, 0], side: 'own', from: 0.05, to: 0.85, hold: 0.45 },
          { bones: HEAD, turn: [0, 6, 7], side: 'own', beats: 1.5, from: 0.12 },
          { bones: /^armL$/, turn: [-14, 0, 10], side: 'own', from: 0.05, to: 0.9, hold: 0.4 },
          ...claws(24, { side: 'own', beats: 2, from: 0.1, to: 0.9 }),
        ],
      },
    ],
    arrive: [
      { // a long breath under all that cloth, before there is a face to it
        from: 6, to: 62,
        does: [
          { bones: TRUNK, turn: [5, 0, 0], side: 'own', beats: 1.5 },
          { bones: COLLAR, turn: [0, 0, 11], side: 'pair', beats: 1.5, from: 0.05 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.008, -0.012, 0], side: 'own', beats: 1 },
        ],
      },
      { // he sways to what he chants
        from: 66, to: 176,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.008, 0, 0], side: 'own', beats: 2 },
          { bones: TRUNK, turn: [2, 5, 6], side: 'own', beats: 2, from: 0.03 },
          { bones: HEAD, turn: [3, 0, 7], side: 'own', beats: 2, from: 0.07 },
          { bones: /^foreL$/, turn: [-22, 0, 0], side: 'own', from: 0.1, to: 0.9, hold: 0.5 },
        ],
      },
      { // "with the evident intent of ending my life": it is tilted, and looked through, and you are looked at round it, first on the one side and then on the other
        from: 236, to: 372,
        does: [
          { bones: TRUNK, turn: [7, 0, 0], side: 'own', from: 0.1, to: 0.95, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0.022], side: 'own', from: 0.08, to: 0.95, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.007, 0, 0], side: 'own', beats: 1.5 },
          { bones: HEAD, turn: [0, 7, 13], side: 'own', beats: 1.5, from: 0.05 },
          { bones: HEAD, turn: [-7, 0, 0], side: 'own', from: 0.1, to: 0.95, hold: 0.5 },
          { bones: /^armR$/, turn: [-14, 0, 0], side: 'own', from: 0.08, to: 0.95, hold: 0.55 }, // (it stays before his eyes as he bends to it)
          { bones: /^handR$/, turn: [0, 0, 26], side: 'own', beats: 2.5, from: 0.1, to: 0.9 },
          { bones: /^foreR$/, turn: [6, 6, 0], side: 'own', beats: 1.5, from: 0.05, to: 0.95 },
          { bones: /^armL$/, turn: [-20, 0, 6], side: 'own', from: 0.2, to: 0.9, hold: 0.5 },
          { bones: /^foreL$/, turn: [-48, -10, 0], side: 'own', from: 0.24, to: 0.94, hold: 0.5 },
          ...claws(28, { side: 'own', beats: 3, from: 0.28, to: 0.94 }),
        ],
      },
    ],
    death: [
      { // the fire has him: he writhes round it
        from: 6, to: 44,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.014, -0.008, 0], side: 'own', beats: 2 },
          { bones: TRUNK, turn: [4, 12, 10], side: 'own', beats: 2, from: 0.02 },
          { bones: HEAD, turn: [0, 13, 8], side: 'own', beats: 2.5, from: 0.05 },
          { bones: /^foreL$/, turn: [15, 0, 0], side: 'own', beats: 4, from: 0.05 },
        ],
      },
      { // shrieking, his empty claws beat at himself
        from: 40, to: 60,
        does: [
          { bones: FORE, turn: [-24, 0, 0], side: 'struck', beats: 2 },
          { bones: FORE, turn: [24, 0, 0], side: 'far', beats: 2 },
          { bones: TRUNK, turn: [-7, 0, 0], side: 'own', hold: 0.3 },
          { bones: HEAD, turn: [-10, 0, 0], side: 'own', hold: 0.35 },
        ],
      },
      { // and they are the last of him that moves
        from: 72, to: 150,
        does: claws(30, { side: 'own', beats: 1.5 }),
      },
    ],
  },
  hurt: HURT,
  later: [{ // the elixir has failed him
    from: 1,
    breath: { every: 2.6, chest: 3.8, shoulders: 6, belly: 1, winded: 0.9 },
    shift: { every: [1.8, 4], over: 1.1, far: 0.03, list: 4.5, turn: 5 },
    gaze: { chest: 0.2, yaw: 56, up: 38, down: 30, hz: 1.7 },
    hurt: { // nothing is left of him but skin and spite: a blow rattles him to the ends of his fingers
      ...HURT, give: 1.4, damp: 0.8, knock: { far: 0.052, hz: 1.6, damp: 0.75, tilt: 3 },
      own: [...HURT.own!, { over: 1.5, does: [{ bones: TRUNK, turn: [2, 0, 1.6], beats: 7, from: 0.25 }, { bones: HEAD, turn: [2, 3, 0], beats: 8, from: 0.28 }, { bones: FORE, turn: [5, 0, 0], side: 'pair', beats: 8, from: 0.25 }] }],
    },
  }],
  habits: [ // (two of these may come at once: so in each phase no two want the same arm, and he talks with the left, lightly)
    { every: [5, 9], over: 3.4, until: 1, does: [ // "his long hair and flowing beard ... of incredible profusion": the left claw takes hold of it under the chin and is drawn slowly down it
      { bones: /^armL$/, turn: [-14, 0, 0], side: 'own', to: 0.92, hold: 0.5 },
      { bones: /^foreL$/, turn: [-74, -52, 0], side: 'own', from: 0.02, to: 0.95, hold: 0.35 },
      { bones: /^foreL$/, turn: [-26, 0, 0], side: 'own', from: 0.05, to: 0.7, hold: 0.12 },
      { bones: /^handL$/, turn: [18, 0, 0], side: 'own', from: 0.14, to: 0.9, hold: 0.45 },
      { bones: HEAD, turn: [-9, 5, 8], side: 'own', from: 0.08, to: 0.95, hold: 0.45 },
      { bones: TRUNK, turn: [-2, 4, 0], side: 'own', to: 0.9, hold: 0.4 },
    ] },
    { every: [5, 9], over: 2.8, until: 1, does: [ // the right hand goes to his breast, to feel whether they are all there
      { bones: /^armR$/, turn: [30, 0, 4], side: 'own', to: 0.92, hold: 0.5 },
      { bones: /^foreR$/, turn: [-116, 28, 0], side: 'own', from: 0.03, to: 0.96, hold: 0.5 },
      { bones: /^foreR$/, turn: [7, 7, 0], side: 'own', beats: 2, from: 0.3, to: 0.72 },
      { bones: COLLAR, turn: [0, -7, 9], side: 'own', from: 0.05, to: 0.9, hold: 0.45 },
      { bones: TRUNK, turn: [5, 6, 0], side: 'own', to: 0.92, hold: 0.4 },
      { bones: HEAD, turn: [9, -13, -7], side: 'own', from: 0.12, to: 0.8, hold: 0.45 },
    ] },
    { every: [4.5, 9], over: 2.4, does: [ // his face is put out at you from between his shoulders, and laid aside
      { bones: /^neck$/, turn: [19, 0, 0], hold: 0.5 },
      { bones: /^head$/, turn: [-23, 7, 15], from: 0.06, hold: 0.5 },
      { bones: TRUNK, turn: [6, 0, 0], hold: 0.45 },
      { bones: COLLAR, turn: [0, 0, 11], side: 'pair', hold: 0.45 },
      { bones: HIPS, turn: [0, 0, 0], move: [0.012, -0.014, 0.014], hold: 0.4 },
    ] },
    { every: [5, 9], over: 3, from: 1, does: [ // there is no warmth left in them: his dry claws are laid together before him, and worked one over the other
      { bones: ARM, turn: [-10, 0, 0], side: 'pair', hold: 0.5 },
      { bones: FORE, turn: [-46, -36, 0], side: 'pair', from: 0.03, hold: 0.5 },
      { bones: FORE, turn: [8, 0, 0], side: 'struck', beats: 3, from: 0.2, to: 0.85 },
      { bones: FORE, turn: [-8, 0, 0], side: 'far', beats: 3, from: 0.2, to: 0.85 },
      ...claws(24, { side: 'pair', beats: 2, from: 0.14 }),
      { bones: HEAD, turn: [6, 0, 5], from: 0.08, to: 0.8, hold: 0.4 },
    ] },
    { every: [4.5, 8], over: 1.7, from: 1, does: [ // a shudder goes up through him and is held down
      { bones: TRUNK, turn: [8, 0, 0], hold: 0.4 },
      { bones: TRUNK, turn: [1.5, 0, 2.5], beats: 6 },
      { bones: COLLAR, turn: [0, -6, 10], side: 'pair', hold: 0.4 },
      { bones: ARM, turn: [0, 0, -5], side: 'pair', from: 0.05, hold: 0.4 },
      { bones: HEAD, turn: [3, 4, 0], beats: 7, from: 0.08 },
    ] },
  ],
};
