/**
 * Bent and heavy, a slow deep breath heaving in his chest; he rolls over each foot with the shoulders after it. The book is in his left
 * hand, and then under that arm.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, HEAD, man, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  lies: /^feeler/,
  trails: { bones: /^$/ }, // (but none of them is held by it: they hang, and come down to it only as he flings them)
  rig: { ...man([0.2, 0.75]), limbs: /^(feeler|lesser|trunk)\d/ },
  carriage: { hips: 7, chest: 8.5, list: 6, sway: 0.021, bob: 0.014, arms: 15, elbow: 10 },
  breath: { every: 4, chest: 4.2, shoulders: 4.2, belly: 1.4, winded: 1.1 },
  shift: { every: [3, 6], over: 1.5, far: 0.03, list: 4.6, turn: 3.8 },
  gaze: { chest: 0.2, yaw: 50, up: 26, down: 42, hz: 1.3 },
  lean: { start: 0.4, pace: 4.5, most: 10 },
  trembles: /^(feeler|lesser)/, // (the score of long tentacles that "protruded limply" from him writhe slowly: they do not shiver)
  hurt: { // heavy of bone, he gives little and slowly; he bellows, shakes his head as a bull does, and the book comes down over his belly, where what hangs there shrinks
    give: 0.95, pain: 1.2, slow: 1.2, looks: 0.6, draws: 0.8,
    shy: [{ bones: /^(feeler|lesser|trunk)\d/, deg: 9, reach: 0.22 }],
    own: [
      cries(16, 0.9),
      { at: /^head$/, over: 1.1, does: [{ bones: /^(neck|head)$/, turn: [0, 13, 5], beats: 1.5, from: 0.2, late: 0.06 }] },
      { at: /^(hips|feelers|trunk)$/, not: /^chest$/, over: 1, does: [{ bones: /^foreL$/, turn: [-16, -14, 0], side: 'own' }, shaped({ eyes: 0.95 }, { to: 0.7, hold: 0.5 })] }, // (and the eyes in his hips are screwed up)
    ],
  },
  holds: [{ thing: 'book', by: ['handL'] }], // (later under his arm: there it goes with his breast)
  habits: [ // He snuffs the air as his grandfather's cattle did, rolls his great shoulders, and hitches the book up.
    { every: [4, 8], over: 2, does: [{ bones: HEAD, turn: [-9, 0, 0], hold: 0.45 }, { bones: /^head$/, turn: [-4, 0, 0], beats: 4, from: 0.15, to: 0.9 }, { bones: COLLAR, turn: [0, 0, 7], side: 'pair', hold: 0.4 }, { bones: TRUNK, turn: [-3, 0, 0], hold: 0.4 }] },
    { every: [5, 10], over: 1.9, does: [{ bones: /^chest$/, turn: [0, 6, 6], beats: 1 }, { bones: COLLAR, turn: [0, 9, 7], side: 'pair', beats: 1 }, { bones: HEAD, turn: [3, -7, -7], beats: 1, late: 0.06 }] },
    { every: [9, 16], over: 1.3, does: [{ bones: /^clavL$/, turn: [0, 0, 9], side: 'own', hold: 0.2 }, { bones: /^armL$/, turn: [-9, 0, 7], side: 'own' }, { bones: /^foreL$/, turn: [-19, -6, 0], side: 'own', from: 0.05 }] },
  ],
};
