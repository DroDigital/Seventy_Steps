/**
 * Something misshapen, thrown down a well and never fed: it cannot climb, it turns what face it has up to the light and works its limbs.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'hulk', trunk: [], head: 'crown', limbs: /^(long[A-E]|hand[ABC]|stump)$/ },
  steps: null,
  gaze: { chest: 0, yaw: 52, up: 46, down: 14, hz: 0.8 },
  drive: { back: 0.02, down: 0.05, pitch: 6, twist: 0 },
  waves: [
    { bones: /^hulk$/, deg: 1.7, every: 5, late: 0 },
    { bones: /^(long[ABC]|hand[ABC]|stump)$/, deg: 3.4, every: 3.8, late: 0.2 },
    { bones: /^maw$/, deg: 3, every: 3.2, late: 0 },
  ],
  swells: [{ bones: /^(pith|hulk|crown)$/, much: 0.045, every: 3.4, late: 0.16 }],
  soft: [
    { bones: /^crown$/, hz: 1.9, damp: 0.42, share: 0.3, most: 10 },
    { bones: /^(long[BC]|hand[ABC])$/, hz: 2.6, damp: 0.36, share: 0.4, most: 16 },
  ],
  hurt: { // never fed, and it knows nothing but to cringe: the limb is snatched in to it, all of it sinks down on itself, and what face it has goes up to you and opens
    guard: 0, give: 1.2, pain: 1.5, looks: 0.6, draws: 0.9, knock: { far: 0.014, hz: 1.6, damp: 0.7, drop: 0.04 },
    dent: { bones: /^(pith|hulk|crown)$/, push: 0.016, girth: 0.08, reach: 0.3, speed: 1.8, hz: 2, damp: 0.22, over: true },
    shy: [{ bones: /^(long[A-C]|hand[ABC]|stump)$/, deg: 12, reach: 0.6 }],
    own: [{ over: 1.2, does: [{ bones: /^crown$/, turn: [-13, 0, 0], from: 0.15 }, { bones: /^maw$/, turn: [11, 0, 0], beats: 1.5, from: 0.1 }] }],
  },
  habits: [ // It turns its mouth up to the light and claws at the wall; it shudders; it drags itself round where it lies.
    { every: [2.5, 5.5], over: 1.8, does: [{ bones: /^crown$/, turn: [-13, 0, 0], hold: 0.4 }, { bones: /^maw$/, turn: [14, 0, 0], beats: 1.5 }, { bones: /^long[AB]$/, turn: [-13, 0, 0], side: 'own', beats: 1, late: 0.08 }, { bones: /^hand[AB]$/, turn: [-17, 0, 0], side: 'own', beats: 1.5, late: 0.08 }] },
    { every: [4, 8], over: 0.9, does: [{ bones: /^(hulk|crown)$/, turn: [0, 3, 4], beats: 5 }] },
    { every: [6, 11], over: 2.4, does: [{ bones: /^hulk$/, turn: [3, 10, 6], beats: 1 }, { bones: /^stump$/, turn: [-14, 0, 0], beats: 2 }] },
  ],
};
