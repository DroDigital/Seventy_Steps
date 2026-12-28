/**
 * It stands and goes on four tentacles, the pod slung among them: what is over them rides, sways and comes after.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { legs } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  lies: /^lash/,
  rig: { hips: 'pod', trunk: ['core'], head: 'crown', legs: [...legs('fore*', 'supF*0', 'supF*6', 'supF*3'), ...legs('foot*', 'supB*0', 'supB*6', 'supB*3')], limbs: /^(lash[LR]\d|trunk\d|whip\d\d)$/ },
  steps: { turn: { hips: 0.2, chest: 0.05, feet: 0.4 }, stride: [0.75, 1.3] },
  carriage: { hips: 4, chest: 4, list: 4, sway: 0.02, bob: 0.014, arms: 0, elbow: 0 },
  breath: null,
  shift: { every: [3, 6], over: 1.6, far: 0.022, list: 2.6, turn: 2 },
  gaze: null,
  waves: [
    { bones: /^(core|crown)$/, deg: 2.2, every: 4.4, late: 0.2 },
    { bones: /^lash[LR]\d$/, deg: 4, every: 3, late: 0.13, deeper: 1.1 },
    { bones: /^(trunk[01]|whip\d0)$/, deg: 4, every: 3.4, late: 0.18 },
    { bones: /^(crest|crestTip|plate|hook)[LR]$/, deg: 2.4, every: 3.8, late: 0.2 },
  ],
  swells: [{ bones: /^(pod|core|crown|cleft|bulb)$/, much: 0.045, every: 3.8, late: 0.17 }],
  soft: [
    { bones: /^(core|crown)$/, hz: 1.6, damp: 0.34, share: 0.25, most: 8 },
    { bones: /^lash[LR]\d$/, hz: 2, damp: 0.3, share: 0.3, most: 12 },
    { bones: /^(crest|crestTip|plate|hook)[LR]$/, hz: 2.8, damp: 0.34, share: 0.35, most: 12 },
  ],
  hurt: { // a pod, and it shuts: the plates come together over the core and the lashes roll in, and it sinks among its four tentacles until it dares to open
    guard: 0, give: 1.1, knock: { far: 0.035, hz: 1.3, damp: 0.7, drop: 0.012 },
    dent: { bones: /^(pod|core|crown|cleft|bulb)$/, push: 0.018, girth: 0.07, reach: 0.25, speed: 1.6, hz: 1.9, damp: 0.24, over: true },
    shy: [{ bones: /^lash[LR]\d$/, deg: 12, reach: 0.6 }, { bones: /^(trunk\d|whip\d\d)$/, deg: 12, reach: 0.5 }],
    own: [{ over: 1.2, does: [{ bones: /^(plate|hook)[LR]$/, turn: [0, -11, -7], side: 'pair', hold: 0.4 }, { bones: /^crest(Tip)?[LR]$/, turn: [0, 0, 13], side: 'pair', hold: 0.4 }] }],
  },
  habits: [ // The plates come open on what is in the pod, and shut; a lash is unrolled; the crown of it goes slowly round.
    { every: [3, 6], over: 1.5, does: [{ bones: /^(plate|hook)[LR]$/, turn: [0, 13, 10], side: 'pair', hold: 0.35 }, { bones: /^crest(Tip)?[LR]$/, turn: [0, 0, -10], side: 'pair', hold: 0.35 }] },
    { every: [3, 7], over: 1.8, does: [{ bones: /^lash[LR]\d$/, turn: [-7, 0, 6], late: 0.04 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: /^(core|crown)$/, turn: [5, 0, 8], beats: 1, late: 0.12 }] },
  ],
};
