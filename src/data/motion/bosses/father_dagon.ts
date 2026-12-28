/**
 * The hips go over the foot that carries him and the shoulders roll against them; the trunk twists into every blow and through it, and
 * the tail comes last.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT, MAN_SOFT } from '../motionKinds';
import { COLLAR, HEAD, legs, man } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  rig: { ...man(), hands: legs('hand*', 'arm*', 'hand*', 'fore*') }, // (he drops onto his hands to breach, to wade, and under the monolith)
  lies: /^tail\d/,
  skin: [{ of: /^tail/, not: /^thigh/ }, { of: /^(head|neck|spine|chest)$/, not: /^arm/ }], // (its maker hung a quarter of the tail on his thighs, to the very tip, and his head in part on his arms)
  gaze: { chest: 0.16, yaw: 46, up: 22, down: 48, hz: 1.5, keep: 0.8 },
  carriage: { hips: 9, chest: 9, list: 6, sway: 0.021, bob: 0.014, arms: 18, elbow: 13 },
  waves: [{ bones: /^tail[12]$/, deg: 3.2, every: 4.6, late: 0.2 }],
  soft: [...MAN_SOFT, { bones: /^tail[12]$/, hz: 1.7, damp: 0.36, share: 0.32, most: 12 }],
  hurt: { // a man's blade is a thorn to him: the place twitches, a foot comes up off it, the tail lashes, and he looks a long way down to see what did that
    give: 1.3, looks: 0.7, dwells: 0.7, slow: 1.05,
    own: [
      { not: /^tail$/, over: 1, does: [{ bones: /^tail[12]$/, turn: [0, 15, 0], beats: 1, late: 0.12 }] },
      { at: /^(head|trunk)$/, over: 1.2, does: [shaped({ gills: 0.9 }, { to: 0.55, hold: 0.4 }), shaped({ gills: 0.55 }, { from: 0.5, hold: 0.1 })] }, // (the breath is driven out by his gills, and they labour after it)
      { at: /^(leg|tail)$/, over: 1.2, does: [{ bones: /^arm[LR]$/, turn: [-12, 0, 14], side: 'pair', hold: 0.2 }, { bones: /^fore[LR]$/, turn: [-18, 0, 0], side: 'pair', hold: 0.2 }] },
    ],
  },
  habits: [ // The tail lashes, the neck and the shoulders are rolled as a wrestler's are, the jaw comes open on a breath.
    { every: [3, 6], over: 1.2, does: [{ bones: /^tail[12]$/, turn: [0, 17, 0], beats: 1.5, late: 0.1 }] },
    { every: [5, 10], over: 1.6, does: [{ bones: HEAD, turn: [4, 9, 8], beats: 1, late: 0.06 }, { bones: COLLAR, turn: [0, 8, 8], side: 'pair', beats: 1 }] },
    { every: [6, 11], over: 1.5, does: [{ bones: /^jaw$/, turn: [18, 0, 0], hold: 0.3 }, { bones: HEAD, turn: [-7, 0, 3], hold: 0.3 }] },
  ],
};
