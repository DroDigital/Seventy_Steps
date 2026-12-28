/**
 * The blind centre of everything, boiling: it does not go anywhere, it does not look at anything.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { limbs: /^rope\d+_\d$/, rides: /^(dome|mouth)_\d$/, rigid: /^dome_\d$/ }, // (a dome is a blister of the hide it is grown in: pressed in, it does not turn there)
  steps: null,
  sole: { of: /^(root|core|crown|lobe\d+|rim\d+)$/, lobes: 10, high: 0.2, flat: 0.03 },
  swells: [{ bones: /^(core|crown|lobe\d+|rim\d+)$/, much: 0.035, every: 2.4, late: 0.1, still: 0.5 }],
  soft: [{ bones: /^rope\d+_[2-7]$/, hz: 2.6, damp: 0.32, share: 0.25, most: 9 }],
  hurt: { // it has no front and no sense: the blow goes into the boiling, a ring of it goes out through the lobes, and the ropes near by lash
    guard: 0, pain: 0, give: 1.2,
    dent: { bones: /^(core|crown|lobe\d+|rim\d+|knob\d+|dome_\d)$/, push: 0.04, girth: 0.12, ball: 0.5, reach: 0.26, speed: 5, hz: 2.8, damp: 0.12 },
    shy: [{ bones: /^rope\d+_\d$/, deg: 8, reach: 0.4 }],
  },
};
