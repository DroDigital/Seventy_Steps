/**
 * In the costume he walks as something told how men walk; the wax face looks where he looked a moment ago.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.5, 0.3]),
  sets: { bone: 'clock', door: [-0.1, 0.45], far: 0.15, leaf: { bone: 'door', back: 85 } }, // the coffin-shaped clock: he comes round after who he fights as he comes out at its door
  carriage: { hips: 5, chest: 4, list: 5, sway: 0.016, bob: 0.012, arms: 11, elbow: 4 },
  breath: { every: 3.1, chest: 1.7, shoulders: 2.8, winded: 0.8 },
  gaze: { chest: 0.05, yaw: 52, up: 30, down: 30, hz: 0.5, keep: 0.5 },
  hurt: { // the wax face is knocked askew and a mitten puts it straight; and what wears the coat starts inside it, a moment after the coat was struck
    give: 1.25, pain: 0.85, looks: 0.2, clip: 0.75,
    own: [
      { at: /^head$/, over: 1.6, does: [{ bones: /^mask$/, turn: [0, -14, 9], hold: 0.5 }, { bones: /^hat$/, turn: [-5, 0, 13], hold: 0.5 }] },
      { not: /^head$/, over: 1.1, does: [{ bones: /^(spine|chest)$/, turn: [0, 5, 3], beats: 2, from: 0.3 }, { bones: /^rib[LR]$/, turn: [0, 0, 7], beats: 2.5, from: 0.25, side: 'pair' }, { bones: /^hat$/, turn: [-6, 0, 4], hold: 0.2 }] },
      { at: /^arm$/, over: 0.8, does: [{ bones: /^wrist[LR]$/, turn: [-24, 0, 0], beats: 1.5 }] },
    ],
  },
  habits: [ // What wears the coat shifts in it; the wax face slips and is jerked straight; a mitten turns further round than a hand does.
    { every: [3, 6.5], over: 1.3, does: [{ bones: TRUNK, turn: [0, 7, 5], beats: 1.5, late: 0.1 }, { bones: /^rib[LR]$/, turn: [0, 0, 9], side: 'pair', beats: 2.5 }, { bones: /^hat$/, turn: [-4, 0, 6], from: 0.2 }] },
    { every: [6, 12], over: 2.4, does: [{ bones: /^mask$/, turn: [3, -10, 12], hold: 0.65 }, { bones: HEAD, turn: [0, 8, -8], from: 0.72, hold: 0.05 }] },
    { every: [5, 10], over: 1.4, does: [{ bones: HAND, turn: [0, 65, 0], hold: 0.5 }] },
  ],
};
