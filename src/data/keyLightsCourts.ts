/** The great lights of the open horrors' courts (data/keyLights.ts says what they are): the moon does the rest. Data only. */

import type { StageLight } from './keyLights';

export const COURT_KEYS: Readonly<Record<string, StageLight>> = {
  // The well's own glow is the Colour's, and madness's; about it, the farmhouse's last lamp and a cold moon.
  colour_out_of_space: {
    keys: [
      { at: [0, 2, 15], tone: '#dce4f4', power: 1.7, reach: 46, casts: true },
      { at: [-20, 22, 4], tone: '#ffc070', power: 2.4, reach: 32, waver: 0.05 },
      { at: [22, 14, 4], tone: '#c8c4a0', power: 1.4, reach: 28 },
    ],
  },
  // The coven's fires on the island.
  black_man: {
    keys: [
      { at: [0, 21, 4], tone: '#ff943c', power: 3, reach: 40, casts: true, waver: 0.2 },
      { at: [4, -4, 17], tone: '#c4dcff', power: 1.7, reach: 48 },
      { at: [-23, 2, 4], tone: '#ffa850', power: 1.8, reach: 28, waver: 0.2 },
      { at: [23, 2, 4], tone: '#6ca0d8', power: 1.6, reach: 30 },
    ],
  },
  // What is left burning of the house, behind her.
  medusa_gorgon: {
    keys: [
      { at: [0, 26, 10], tone: '#ff7c34', power: 3.4, reach: 50, casts: true, waver: 0.18 },
      { at: [-4, -2, 17], tone: '#dce4f8', power: 3.2, reach: 52 },
      { at: [22, 6, 3.4], tone: '#ff9444', power: 1.7, reach: 28, waver: 0.2 },
      { at: [-23, 4, 5], tone: '#88acc4', power: 1.5, reach: 30 },
    ],
  },
  // The hotel's veranda lamps, and the search-light of the revenue cutter gone out over the water.
  martins_beach_horror: {
    keys: [
      { at: [-21, -4, 5], tone: '#ffbe64', power: 2.6, reach: 36, waver: 0.04 },
      { at: [6, 24, 12], tone: '#c4e8f8', power: 2.6, reach: 48, casts: true },
      { at: [22, -8, 4], tone: '#ffb458', power: 1.8, reach: 28, waver: 0.06 },
    ],
    shafts: [{ from: [26, 40, 20], to: [2, 6, 0], wide: 1.6, ends: 8, tone: '#c0e4f4', gain: 0.13 }],
  },
  // The sexton's lanterns, and a light down in the open vault.
  simon_orne: {
    keys: [
      { at: [0, 23, 4], tone: '#ffb860', power: 2.8, reach: 38, casts: true, waver: 0.07 },
      { at: [6, 0, 17], tone: '#dce8f0', power: 1.8, reach: 48 },
      { at: [-23, 0, 3], tone: '#ffb050', power: 1.7, reach: 26, waver: 0.1 },
      { at: [23, 4, 3], tone: '#a4c4b4', power: 1.5, reach: 28 },
    ],
  },
  // The chapel's panes and the lightning's own blue over the keep.
  edward_hutchinson: {
    keys: [
      { at: [0, 26, 12], tone: '#ff8c50', power: 3.6, reach: 50, casts: true, waver: 0.04 },
      { at: [-8, 0, 18], tone: '#bcd4ff', power: 3, reach: 52 },
      { at: [22, 4, 4], tone: '#ffac58', power: 1.8, reach: 28, waver: 0.14 },
      { at: [-23, 4, 4], tone: '#ffac58', power: 1.8, reach: 28, waver: 0.14 },
    ],
  },
  // Fire-bowls at the Colossus's feet; the desert's moon.
  colossus_pyramids: {
    keys: [
      { at: [0, 28, 6], tone: '#ffac4c', power: 3.2, reach: 46, casts: true, waver: 0.12 },
      { at: [4, -4, 19], tone: '#dce0ff', power: 1.7, reach: 50 },
      { at: [-24, 2, 4], tone: '#ffb458', power: 1.9, reach: 30, waver: 0.14 },
      { at: [24, 2, 4], tone: '#ffb458', power: 1.9, reach: 30, waver: 0.14 },
    ],
  },
  // The altar's braziers, and the pits' cold.
  yig: {
    keys: [
      { at: [0, 24, 5], tone: '#ff9c48', power: 3, reach: 40, casts: true, waver: 0.14 },
      { at: [0, -4, 17], tone: '#b4d8f4', power: 2.6, reach: 50 },
      { at: [-23, 0, 3], tone: '#6cb8dc', power: 1.8, reach: 28 },
      { at: [23, 0, 3], tone: '#ffa450', power: 1.7, reach: 28, waver: 0.14 },
    ],
  },
  // The fire in the channels, from under.
  nug: {
    keys: [
      { at: [0, 22, 3.4], tone: '#ff7828', power: 3.8, reach: 46, casts: true, waver: 0.1 },
      { at: [0, -2, 17], tone: '#a4bce8', power: 3, reach: 52 },
      { at: [-22, -4, 2.6], tone: '#ff8a34', power: 2.8, reach: 32, waver: 0.12 },
      { at: [22, -4, 2.6], tone: '#ff8a34', power: 2.8, reach: 32, waver: 0.12 },
    ],
  },
  // The moon on the lake of Ib, and the green-gold of the temple's lamps.
  bokrug: {
    keys: [
      { at: [6, 12, 18], tone: '#e8f0e4', power: 2.2, reach: 50, casts: true },
      { at: [0, 26, 4], tone: '#e8cc68', power: 2.4, reach: 36, waver: 0.05 },
      { at: [-23, 0, 3.4], tone: '#90bccc', power: 1.6, reach: 28 },
      { at: [23, -2, 3.4], tone: '#d8c070', power: 1.6, reach: 28, waver: 0.06 },
    ],
  },
  // The Door stands open, and what light there is in there falls out over him.
  cthulhu: {
    keys: [
      { at: [0, 46, 12], tone: '#dce884', power: 4.4, reach: 78, casts: true, soft: 0.03 },
      { at: [-10, 4, 26], tone: '#c4e8ec', power: 3.4, reach: 78, soft: 0.026 },
      { at: [-42, 6, 8], tone: '#5cacc8', power: 3.6, reach: 52, soft: 0.04 },
      { at: [42, 6, 8], tone: '#c8d070', power: 3.2, reach: 52, soft: 0.04 },
    ],
  },
  // The Yellow Sign's lamps, and the light of the two suns gone under the lake.
  hastur: {
    keys: [
      { at: [0, 28, 8], tone: '#ffcc40', power: 3.2, reach: 48, casts: true, waver: 0.05 },
      { at: [-6, -2, 19], tone: '#fff0cc', power: 1.7, reach: 52 },
      { at: [-24, 2, 4], tone: '#ffc048', power: 1.8, reach: 28, waver: 0.08 },
      { at: [24, 2, 4], tone: '#94a4d0', power: 1.7, reach: 30 },
    ],
  },
  // Two suns, one white and one coral.
  zkauba: {
    keys: [
      { at: [-16, 14, 17], tone: '#fff0cc', power: 3.6, reach: 52, casts: true },
      { at: [22, 14, 9], tone: '#ff9468', power: 2.2, reach: 42 },
      { at: [0, 25, 3], tone: '#c0d470', power: 1.9, reach: 30 },
    ],
  },
  // The eclipse over the summit.
  other_gods: {
    keys: [
      { at: [0, 24, 15], tone: '#ffd888', power: 2.2, reach: 52, casts: true },
      { at: [-20, -6, 10], tone: '#b4ccff', power: 1.1, reach: 44 },
      { at: [21, -6, 5], tone: '#a0bcf4', power: 0.8, reach: 32 },
    ],
  },
  // The altar at the wood's heart, and pale light down between the boughs.
  shub_niggurath: {
    keys: [
      { at: [0, 26, 9], tone: '#ff7440', power: 3.4, reach: 50, casts: true, waver: 0.08 },
      { at: [3, -4, 17], tone: '#ecdcc4', power: 2.8, reach: 52 },
      { at: [-26, 2, 4], tone: '#c4c468', power: 1.8, reach: 32 },
      { at: [26, 2, 4], tone: '#ff8c50', power: 1.6, reach: 30, waver: 0.1 },
    ],
  },
  // A light with no hour in it.
  ancient_ones: {
    keys: [
      { at: [0, 25, 11], tone: '#fff4d8', power: 2.7, reach: 50, casts: true },
      { at: [0, -5, 18], tone: '#d0dcfc', power: 1.7, reach: 50 },
      { at: [-23, 2, 5], tone: '#ecc874', power: 1.7, reach: 30 },
      { at: [23, 2, 5], tone: '#a4bcec', power: 1.7, reach: 30 },
    ],
  },
  // The blue fires they dance to.
  daemon_pipers: {
    keys: [
      { at: [0, 21, 4], tone: '#7cb4ff', power: 3, reach: 40, casts: true, waver: 0.14 },
      { at: [0, -4, 16], tone: '#ecf0ff', power: 1.7, reach: 46 },
      { at: [-20, 0, 4], tone: '#ffb870', power: 1.7, reach: 28, waver: 0.12 },
      { at: [20, 0, 4], tone: '#68a4f4', power: 1.7, reach: 28, waver: 0.14 },
    ],
  },
  // Out of the Gate.
  yog_sothoth: {
    keys: [
      { at: [0, 33, 11], tone: '#ffecb4', power: 3.4, reach: 58, casts: true, soft: 0.05 },
      { at: [-14, -2, 20], tone: '#acc4ff', power: 2, reach: 56 },
      { at: [-32, 4, 6], tone: '#78a4f4', power: 1.8, reach: 36 },
      { at: [32, 4, 6], tone: '#ffd078', power: 1.8, reach: 36 },
    ],
  },
  // The white heat of him, and slag.
  azathoth: {
    keys: [
      { at: [0, 38, 12], tone: '#ffe8bc', power: 3.6, reach: 70, casts: true, soft: 0.04, waver: 0.06 },
      { at: [0, -8, 24], tone: '#bcc8f0', power: 1.8, reach: 66, soft: 0.04 },
      { at: [-38, 0, 4], tone: '#ff8838', power: 2.2, reach: 40, waver: 0.12 },
      { at: [38, 0, 4], tone: '#ff8838', power: 2.2, reach: 40, waver: 0.12 },
    ],
  },
  // The throne's lamps of gold, and the lapis dark.
  nyarlathotep: {
    keys: [
      { at: [0, 30, 8], tone: '#ffc850', power: 3.2, reach: 50, casts: true, waver: 0.06 },
      { at: [0, -5, 18], tone: '#a4bcff', power: 2.6, reach: 56 },
      { at: [-28, 2, 5], tone: '#ffb848', power: 1.9, reach: 32, waver: 0.1 },
      { at: [28, 2, 5], tone: '#4c80e8', power: 1.9, reach: 34 },
    ],
  },
};
