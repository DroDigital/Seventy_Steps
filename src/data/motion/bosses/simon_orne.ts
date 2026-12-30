/**
 * Upright and spare, a fencer: his smallsword low in his right hand, which he does not swing. He gives little away.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^shinL/, not: /^(shin|thigh)R/ }, { of: /^shinR/, not: /^(shin|thigh)L/ }], // (its maker hung each shin in part on the other)
  rig: man([0.8, 0.15]),
  steps: { turn: { hips: 0.6, chest: 0.2, feet: 0.62 }, stride: [0.72, 1.32], quick: 0.85 },
  breath: { every: 4.4, chest: 2.5, shoulders: 2.8, belly: 0.4, winded: 1 },
  shift: { every: [3, 7], over: 1.1, far: 0.027, list: 3.4, turn: 4 },
  gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 2.2 },
  hurt: { // a fencer hit: he gives ground, and that is all he gives. The sword stays between you; beaten aside, it comes back to its line
    give: 0.9, back: 1.25, pain: 0.85, looks: 0.35, slow: 0.85, knock: { far: 0.045, hz: 1.7, damp: 1 },
    own: [
      cries(8, 0.5),
      { not: /^(armR|foreR|handR|sword)$/, over: 0.85, does: [{ bones: /^armR$/, turn: [-13, 0, 0], side: 'own' }, { bones: /^foreR$/, turn: [-9, 0, 0], side: 'own' }] },
      { at: /^(armR|foreR|handR|sword)$/, over: 0.75, does: [{ bones: /^armR$/, turn: [4, -12, -18], side: 'own', hold: 0.1 }, { bones: /^foreR$/, turn: [0, -16, 0], side: 'own', hold: 0.1 }] },
    ],
  },
  habits: [ // A swordsman: he feels the weight of the blade, eases the shoulder that carries it, and looks you over.
    { every: [4, 8], over: 1.4, does: [{ bones: /^armR$/, turn: [-6, 0, 0], side: 'own' }, { bones: /^foreR$/, turn: [-15, 0, 0], side: 'own' }, { bones: /^handR$/, turn: [9, 0, 0], side: 'own', beats: 2, from: 0.2 }] },
    { every: [6, 12], over: 1.3, does: [{ bones: /^clavR$/, turn: [0, -12, -12], side: 'own', beats: 1 }, { bones: HEAD, turn: [0, -3, 8], side: 'own', hold: 0.3, late: 0.06 }] },
    { every: [7, 13], over: 2, does: [{ bones: HEAD, turn: [4, 7, 7], hold: 0.45, late: 0.06 }, { bones: TRUNK, turn: [0, 4, 0], hold: 0.4 }] },
  ],
};
