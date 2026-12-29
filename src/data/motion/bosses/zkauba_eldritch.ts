/**
 * Out of it, an insect: low and quick, the body level, the feet picked up high and set down on their points; he stops dead between steps,
 * all but the snout.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { arms, HEAD, legs } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: {
    hips: 'hips', trunk: ['spine', 'waist', 'chest'], neck: ['neck'], head: 'head',
    arms: [...arms('clav*', 'arm*', 'fore*', 'hand*', [0.3, 0.2]), ...arms('clavL*', 'armL*', 'foreL*', 'handL*', [0, 0])], legs: legs('foot*', 'thigh*', 'foot*'),
  },
  steps: { turn: { hips: 0.5, chest: 0.12, feet: 0.55 }, stride: [0.7, 1.3], lift: 0.12, quick: 0.65 },
  sets: { bone: 'clock', door: [-0.1, 0.45], far: 0.15, leaf: { bone: 'door', back: 85 } }, // the coffin-shaped clock, as in the costume
  carriage: { hips: 5, chest: 4, list: 2.5, sway: 0.008, bob: 0.004, arms: 8, elbow: 4 },
  breath: { every: 1.7, chest: 0.9, shoulders: 0.8, belly: 0.8, winded: 1 },
  shift: null,
  gaze: { chest: 0.05, yaw: 66, up: 42, down: 42, hz: 3.4 },
  lean: { start: 0.22, pace: 3, most: 7 },
  waves: [{ bones: /^snout[0-2]$/, deg: 5, every: 1.9, late: 0.2, still: 0.3 }],
  soft: [
    { bones: /^head$/, hz: 4, damp: 0.6, share: 0.16, most: 6 },
    { bones: /^hand(L|R|LL|LR)$/, hz: 4.6, damp: 0.45, share: 0.35, most: 14 },
    { bones: /^(th|f1|f2)(L|R|LL|LR)2?$/, hz: 6, damp: 0.4, share: 0.4, most: 16 },
  ],
  still: { share: 0.5, why: 'he stops dead between his steps, as insects do' },
  hurt: { // an insect's answer: four claws snatched in to it and the snout curled under; and then for a moment nothing of it moves at all
    give: 1.25, back: 1.4, damp: 1.2, pain: 1.25, guard: 0, looks: 0.8, slow: 0.7, knock: { far: 0.06, hz: 2.4, damp: 1 },
    shy: [{ bones: /^snout\d$/, deg: 11, reach: 0.6 }],
    own: [
      { over: 1.3, does: [{ bones: /^arm(L|R|LL|LR)$/, turn: [15, 0, 0], side: 'own', hold: 0.5 }, { bones: /^fore(L|R|LL|LR)$/, turn: [-34, 0, 0], side: 'own', hold: 0.5 }] },
      { at: /^head$/, over: 1.3, does: [{ bones: /^(neck|head)$/, turn: [15, -8, 0], hold: 0.45 }, { bones: /^snout[12]$/, turn: [22, 0, 0], hold: 0.45, late: 0.03 }] },
      { at: /^arm$/, over: 1.1, does: [{ bones: /^(spine|chest)$/, turn: [0, 9, -6], hold: 0.3 }] },
    ],
  },
  habits: [ // The snout casts about; the head is cocked, all at once, and stays so; the lower claws work.
    { every: [2, 4.5], over: 1.6, does: [{ bones: /^snout[0-3]$/, turn: [-4, 10, 0], beats: 1.5, late: 0.05 }] },
    { every: [2.5, 5.5], over: 1.3, does: [{ bones: HEAD, turn: [0, 8, 18], hold: 0.72 }] },
    { every: [3, 7], over: 1, does: [{ bones: /^fore(LL|LR)$/, turn: [-22, 0, 0], side: 'pair', beats: 3 }, { bones: /^hand(LL|LR)$/, turn: [16, 0, 0], side: 'pair', beats: 3, from: 0.06 }] },
  ],
};
