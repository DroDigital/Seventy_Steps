/**
 * A vapour with half a face in it that leans out of the floor; its head tilts slowly, and mocks.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'v1', trunk: ['v2', 'v3', 'v4'], head: 'head', limbs: /^grope[LR][abc]$/ },
  steps: null,
  gaze: { chest: 0.4, yaw: 48, up: 18, down: 44, hz: 0.55 },
  drive: { back: 0.03, down: 0.03, pitch: 6, twist: 0 },
  waves: [
    { bones: /^v[1-4]$/, deg: 2.8, every: 6, late: 0.17 },
    { bones: /^head$/, deg: 4.5, every: 9, late: 0, axes: [0.3, 1] },
    { bones: /^(reek|fume)\d[abc]?$/, deg: 5.5, every: 4.6, late: 0.17, deeper: 1.12 },
    { bones: /^grope[LR][abc]$/, deg: 4.5, every: 4, late: 0.18, still: 0.1 },
    { bones: /^creep\d[abc]$/, deg: 3, every: 5, late: 0.17, axes: [1, 0.2] },
  ],
  swells: [{ bones: /^(reek|v[1-4])$/, much: 0.06, every: 5, late: 0.18 }],
  soft: [
    { bones: /^(v4|head)$/, hz: 1.4, damp: 0.4, share: 0.3, most: 9 },
    { bones: /^grope[LR][bc]$/, hz: 2, damp: 0.34, share: 0.4, most: 15 },
  ],
  hurt: { // a vapour, with half a face: it comes apart round the blade and together again, the hands in it feel after the place, and the face tilts over the other way and mocks
    guard: 0, pain: 0.7, give: 1.3, back: 0.6, looks: 0.3, clip: 0.9,
    dent: { bones: /^(v[1-4]|reek\d?[abc]?|fume\d|lap)$/, push: 0.42, girth: 0.45, reach: 0.42, speed: 3, hz: 0.6, damp: 1, parts: true, out: 0.35 },
    shy: [{ bones: /^grope[LR][abc]$/, deg: 14, after: 'place', reach: 0.9 }],
    own: [
      { not: /^(elbow|head)$/, over: 2, does: [{ bones: /^v[34]$/, turn: [4, 3, 4], from: 0.08, hold: 0.4 }, { bones: /^head$/, turn: [-6, 10, 21], from: 0.12, hold: 0.45 }] },
      { at: /^head$/, over: 2.2, does: [{ bones: /^v[1-4]$/, turn: [-5, -2, 0], to: 0.5, hold: 0.2, late: 0.03 }, { bones: /^head$/, turn: [-16, -20, -14], hold: 0.45 }] }, // (struck in what face it has it is blown back like smoke, and leans in again the closer)
      { at: /^elbow$/, over: 1.4, does: [{ bones: /^elbow$/, turn: [-6, 0, -9], hold: 0.3, side: 'own' }, { bones: /^elbow[AK]$/, turn: [-9, 0, 0], hold: 0.3, side: 'own' }] },
    ],
  },
  habits: [ // Half a face is tilted at you, and mocks; its hands feel along the floor; it laughs, and nothing is heard.
    { every: [3, 6.5], over: 2.8, does: [{ bones: /^head$/, turn: [0, 8, 20], hold: 0.5 }, { bones: /^v[34]$/, turn: [3, 0, 5], hold: 0.45 }] },
    { every: [2.5, 5.5], over: 2, does: [{ bones: /^grope[LR][abc]$/, turn: [-14, 0, 7], hold: 0.35, late: 0.06 }] },
    { every: [6, 12], over: 1.3, does: [{ bones: /^(v4|head)$/, turn: [-6, 0, 0], hold: 0.4 }, { bones: /^(v3|v4|head)$/, turn: [4, 0, 0], beats: 4 }] },
  ],
};
