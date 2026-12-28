/**
 * A congeries of iridescent globes, each on a round of its own.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  steps: null,
  swells: [{ bones: /^(globe_\d|middle)$/, much: 0.022, every: 3, late: 0.1, tall: 1, still: 0.4 }],
  hurt: { // the globe that was struck is pressed flat as a bubble is, and driven in among the rest; they make way for it one after another, and all of them are drawn together again, trembling
    guard: 0, pain: 0, knock: { far: 0.03, hz: 0.7, damp: 0.4 },
    dent: { bones: /^(globe_\d|middle|small_[ab]\d+)$/, push: 0.1, girth: 0, reach: 0.22, speed: 2, hz: 1.5, damp: 0.22, size: 0.16, out: 0.5, ball: 0.4 },
  },
};
