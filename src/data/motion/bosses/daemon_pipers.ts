/**
 * Two that share a heap and never breathe together; every note is a breath, so their arms and pipes are left to them.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'mass', trunk: ['heap1', 'heap2', 'heap3'], limbs: /^((neck|arm)_[ab]\d(_\d)?|(paw|flute)_[ab]\d?)$/ },
  surges: /^(mass|heap[123]|lobe\d+|fold\d)$/,
  sole: { of: /^(root|mass|heap[123]|lobe\d+|fold\d)$/, lobes: 10, high: 0.2 },
  waves: [{ bones: /^heap[12]$/, deg: 1.5, every: 5.4, late: 0.2 }],
  swells: [{ bones: /^(mass|heap[123]|lobe\d+|fold\d)$/, much: 0.05, every: 3.8, late: 0.16 }],
  soft: [{ bones: /^(heap3|lobe\d+|fold\d)$/, hz: 2, damp: 0.32, share: 0.26, most: 8 }],
  hurt: { // the one that was struck chokes on its note, its neck flung back and the pipe with it; the other plays on. A blow in the heap they share shakes them both
    guard: 0, give: 1.1, pain: 0.6, draws: 0.45,
    dent: { bones: /^(mass|heap[123]|lobe\d+|fold\d)$/, push: 0.035, girth: 0.12, reach: 0.35, speed: 1.8, hz: 1.8, damp: 0.19 },
    own: [
      { at: /^(neck|flute|paw)_a$/, over: 1.1, does: [{ bones: /^neck_a[1-4]$/, turn: [-9, 0, 0], side: 'own', late: 0.05 }] },
      { at: /^(neck|flute|paw)_b$/, over: 1.1, does: [{ bones: /^neck_b[1-4]$/, turn: [-9, 0, 0], side: 'own', late: 0.05 }] },
    ],
  },
};
