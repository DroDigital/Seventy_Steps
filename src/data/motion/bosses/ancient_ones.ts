/**
 * Seated on their pedestals, nodding to a rhythm that is not of this world; in the second half it slows, and stops.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'seat', trunk: ['spine1', 'spine2', 'spine3', 'spine4'], neck: ['spine5', 'spine6'], head: 'head' },
  steps: null,
  place: { // it turns upon its stone, and the stone does not turn: the cloth over it is dragged round after the Shape, and rides over its six corners
    lies: /^stone$/, lain: ['stone'],
    trails: { bones: /^hem\d+[ab]$/, over: 'stone', most: 13, after: 0.26, within: [0.3, 0.66], clear: 0.03 },
  },
  waves: [{ bones: /^spine[1-6]$/, deg: 0.55, every: 6.4, late: 0.1 }],
  soft: [
    { bones: /^head$/, hz: 1.5, damp: 0.42, share: 0.3, most: 7 },
    { bones: /^(cape[FLBR]|mitre[12])$/, hz: 2.6, damp: 0.4, share: 0.3, most: 6 },
  ],
  hurt: { // the cloth caves and stirs about something that does not. It nods, a little deeper than it has been nodding
    guard: 0, pain: 0, give: 0.7, back: 0.6, damp: 1.5, looks: 0, clip: 0.4, knock: { far: 0.001, hz: 1, damp: 1 },
    dent: { bones: /^(spine\d|cape[FLBR]|fold\d|knee[LR]|hem\d+[ab])$/, push: 0.066, girth: 0.14, reach: 0.3, speed: 1.1, hz: 1.1, damp: 0.3, over: true },
    own: [{ over: 2, does: [{ bones: /^spine[56]$/, turn: [6, 0, 0], from: 0.12, hold: 0.3 }, { bones: /^head$/, turn: [15, 0, 0], from: 0.12, hold: 0.3 }, { bones: /^mitre[12]$/, turn: [6, 0, 4], from: 0.2, late: 0.06 }] }],
  },
  later: [{ from: 1, still: { share: 0, why: 'the swaying slows and stops: they have gone further in' } }],
};
