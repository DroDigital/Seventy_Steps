/**
 * "Gargantuan, tentacled, proboscidian, octopus-eyed, semi-amorphous, plastic": it goes as a slug goes, and the end of its trunk feels
 * the air.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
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
  habits: [ // The end of the trunk is raised and feels the air; the jelly of it is heaved over.
    { every: [3, 6], over: 2.2, does: [{ bones: /^trunk_\d+$/, turn: [-2.4, 0, 0], late: 0.02 }, { bones: /^trunk_(9|1\d)$/, turn: [0, 5, 0], beats: 1.5, late: 0.03 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: /^(mass[12]|crown)$/, turn: [0, 2.5, 3], beats: 1, late: 0.12 }] },
  ],
};
