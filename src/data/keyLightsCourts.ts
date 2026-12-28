/** The great lights of the open horrors' courts (data/keyLights.ts says what they are): the moon does the rest. Data only. */

import type { StageLight } from './keyLights';

export const COURT_KEYS: Readonly<Record<string, StageLight>> = {
  // The well's own glow is the Colour's, and madness's; about it, the farmhouse's last lamp and a cold moon.
  colour_out_of_space: {
    keys: [
      { at: [0, 2, 15], to: [0, 0, 0], ends: 13, tone: '#dce4f4', lays: 1.4, reach: 46 },
      { at: [-20, 22, 4], tone: '#ffc070', lays: 2.6, reach: 24, waver: 0.05 },
      { at: [22, 14, 4], tone: '#c8c4a0', lays: 1.2, reach: 20 },
    ],
  },
  // The coven's fires on the island, and the moon over them.
  black_man: {
    keys: [
      { at: [0, 21, 4], tone: '#ff943c', lays: 3.2, reach: 34, waver: 0.2 },
      { at: [4, -4, 17], to: [0, 0, 0], ends: 12, tone: '#c4dcff', lays: 0.95, reach: 48 },
      { at: [-23, 2, 4], tone: '#ffa850', lays: 2.2, reach: 20, waver: 0.2 },
      { at: [23, 2, 4], tone: '#6ca0d8', lays: 1.2, reach: 20 },
    ],
  },
  // What is left burning of the house, behind her: a fire behind its columns, and its glow out from under the eaves.
  medusa_gorgon: {
    keys: [
      { at: [0, 27, 5], tone: '#ff7c34', lays: 3.2, reach: 38, waver: 0.18 },
      { at: [0, 26, 10], to: [0, 11, 0], ends: 12, tone: '#ff8a48', lays: 1.3, reach: 48, waver: 0.14 },
      { at: [16, -7, 14], to: [0, 1, 1], ends: 12, tone: '#dce4f8', lays: 0.95, reach: 54 },
      { at: [22, 6, 3.4], tone: '#ff9444', lays: 2.2, reach: 20, waver: 0.2 },
      { at: [-23, 4, 5], tone: '#88acc4', lays: 1.1, reach: 20 },
    ],
  },
  // The hotel's veranda lamps, and the search-light of the revenue cutter gone out over the water.
  martins_beach_horror: {
    keys: [
      { at: [18, 28, 15], to: [2, 5, 0], ends: 9, tone: '#c4e8f8', lays: 1.1, reach: 68 },
      { at: [-21, -4, 5], tone: '#ffbe64', lays: 2.4, reach: 24, waver: 0.04 },
      { at: [22, -8, 4], tone: '#ffb458', lays: 1.8, reach: 20, waver: 0.06 },
    ],
    shafts: [{ from: [26, 40, 20], to: [2, 6, 0], wide: 1.6, ends: 8, tone: '#c0e4f4', gain: 0.13 }],
  },
  // The sexton's lanterns, and a light down in the open vault.
  simon_orne: {
    keys: [
      { at: [0, 23, 4], tone: '#ffb860', lays: 2.8, reach: 32, waver: 0.07 },
      { at: [15, -2, 14], to: [0, 0, 0], ends: 12, tone: '#dce8f0', lays: 0.95, reach: 52 },
      { at: [-23, 0, 3], tone: '#ffb050', lays: 2, reach: 18, waver: 0.1 },
      { at: [23, 4, 3], tone: '#a4c4b4', lays: 1.2, reach: 18 },
    ],
  },
  // The chapel's panes and the lightning's own blue over the keep.
  edward_hutchinson: {
    keys: [
      { at: [0, 27, 12], to: [0, 11, 0], ends: 12, tone: '#ff8c50', lays: 2, reach: 50, waver: 0.04 },
      { at: [-16, -6, 14], to: [0, 0, 1], ends: 12, tone: '#bcd4ff', lays: 1.05, reach: 54 },
      { at: [22, 4, 4], tone: '#ffac58', lays: 2, reach: 20, waver: 0.14 },
      { at: [-23, 4, 4], tone: '#ffac58', lays: 2, reach: 20, waver: 0.14 },
    ],
  },
  // Fire-bowls at the Colossus's feet; the desert's moon, low.
  colossus_pyramids: {
    keys: [
      { at: [0, 22, 3.8], tone: '#ffac4c', lays: 2.6, reach: 38, waver: 0.12 },
      { at: [-18, -8, 16], to: [0, 1, 3], ends: 13, tone: '#dce0ff', lays: 0.7, reach: 58 },
      { at: [-24, 2, 4], tone: '#ffb458', lays: 1.8, reach: 21, waver: 0.14 },
      { at: [24, 2, 4], tone: '#ffb458', lays: 1.8, reach: 21, waver: 0.14 },
    ],
  },
  // The altar's braziers, and the pits' cold.
  yig: {
    keys: [
      { at: [0, 20, 3.6], tone: '#ff9c48', lays: 3, reach: 36, waver: 0.14 },
      { at: [-16, -8, 14], to: [0, 1, 1], ends: 12, tone: '#b4d8f4', lays: 1.05, reach: 54 },
      { at: [-23, 0, 3], tone: '#6cb8dc', lays: 1.4, reach: 19 },
      { at: [23, 0, 3], tone: '#ffa450', lays: 2, reach: 19, waver: 0.14 },
    ],
  },
  // The fire in the channels, from under.
  nug: {
    keys: [
      { at: [0, 22, 3.4], tone: '#ff7828', lays: 3.4, reach: 38, waver: 0.1 },
      { at: [0, -2, 17], to: [0, 0, 0], ends: 12, tone: '#a4bce8', lays: 1.2, reach: 46 },
      { at: [-22, -4, 2.6], tone: '#ff8a34', lays: 2.6, reach: 21, waver: 0.12 },
      { at: [22, -4, 2.6], tone: '#ff8a34', lays: 2.6, reach: 21, waver: 0.12 },
    ],
  },
  // The moon on the lake of Ib, and the green-gold of the temple's lamps.
  bokrug: {
    keys: [
      { at: [6, 12, 18], to: [0, 1, 0], ends: 13, tone: '#e8f0e4', lays: 1.4, reach: 56 },
      { at: [0, 26, 4], tone: '#e8cc68', lays: 2.4, reach: 30, waver: 0.05 },
      { at: [-23, 0, 3.4], tone: '#90bccc', lays: 1.2, reach: 19 },
      { at: [23, -2, 3.4], tone: '#d8c070', lays: 1.6, reach: 19, waver: 0.06 },
    ],
  },
  // The Door is given inward at the top, and what light there is in there falls out over him (from before its leaf: behind it, none came by); the drowned moon on his other side.
  cthulhu: {
    keys: [
      { at: [0, 39, 20], to: [0, 14, 0], ends: 24, tone: '#dce884', lays: 1.5, reach: 96 },
      { at: [-30, -14, 28], to: [0, 4, 5], ends: 24, tone: '#c4e8ec', lays: 1.1, reach: 92 },
      { at: [-42, 6, 8], tone: '#5cacc8', lays: 1.8, reach: 44, soft: 0.12 },
      { at: [42, 6, 8], tone: '#c8d070', lays: 1.8, reach: 44, soft: 0.12 },
    ],
  },
  // The Yellow Sign's lamps, and the light of the two suns gone under the lake.
  hastur: {
    keys: [
      { at: [0, 29, 10], to: [0, 12, 0], ends: 12, tone: '#ffcc40', lays: 1.6, reach: 50, waver: 0.05 },
      { at: [0, 27, 5], tone: '#ffcc40', lays: 2.2, reach: 30, waver: 0.05 },
      { at: [-6, -2, 19], to: [0, -2, 0], ends: 12, tone: '#fff0cc', lays: 0.9, reach: 50 },
      { at: [-24, 2, 4], tone: '#ffc048', lays: 1.8, reach: 20, waver: 0.08 },
      { at: [24, 2, 4], tone: '#94a4d0', lays: 1.2, reach: 20 },
    ],
  },
  // Two suns, one white and one coral.
  zkauba: {
    keys: [
      { at: [-16, 14, 17], to: [-1, 0, 0], ends: 13, tone: '#fff0cc', lays: 1.7, reach: 64 },
      { at: [22, 14, 10], to: [7, 4, 0], tone: '#ff9468', lays: 1.1, reach: 48 },
      { at: [0, 25, 3], tone: '#c0d470', lays: 1.8, reach: 22 },
    ],
  },
  // The eclipse over the summit.
  other_gods: {
    keys: [
      { at: [0, 24, 16], to: [0, 4, 0], ends: 13, tone: '#ffd888', lays: 0.75, reach: 62 },
      { at: [-20, -6, 11], to: [-2, 0, 0], tone: '#b4ccff', lays: 0.5, reach: 50 },
      { at: [21, -6, 5], tone: '#a0bcf4', lays: 0.8, reach: 20 },
    ],
  },
  // The altar at the wood's heart, and pale light in between the boughs.
  shub_niggurath: {
    keys: [
      { at: [0, 26, 6], tone: '#ff7440', lays: 3, reach: 40, waver: 0.08 },
      { at: [0, 27, 12], to: [0, 12, 0], ends: 13, tone: '#ff8450', lays: 1.5, reach: 52, waver: 0.08 },
      { at: [-17, -10, 16], to: [0, 1, 3], ends: 13, tone: '#ecdcc4', lays: 0.95, reach: 58 },
      { at: [-26, 2, 4], tone: '#c4c468', lays: 1.7, reach: 23 },
      { at: [26, 2, 4], tone: '#ff8c50', lays: 1.7, reach: 22, waver: 0.1 },
    ],
  },
  // A light with no hour in it.
  ancient_ones: {
    keys: [
      { at: [0, 26, 13], to: [0, 8, 0], ends: 13, tone: '#fff4d8', lays: 1, reach: 56 },
      { at: [15, -7, 14], to: [0, -1, 0], ends: 12, tone: '#d0dcfc', lays: 0.7, reach: 52 },
      { at: [-23, 2, 5], tone: '#ecc874', lays: 1.6, reach: 21 },
      { at: [23, 2, 5], tone: '#a4bcec', lays: 1.3, reach: 21 },
    ],
  },
  // The blue fires they dance to.
  daemon_pipers: {
    keys: [
      { at: [0, 21, 4], tone: '#7cb4ff', lays: 2.8, reach: 34, waver: 0.14 },
      { at: [0, -4, 16], to: [0, 0, 0], ends: 12, tone: '#ecf0ff', lays: 1.3, reach: 46 },
      { at: [-20, 0, 4], tone: '#ffb870', lays: 1.8, reach: 20, waver: 0.12 },
      { at: [20, 0, 4], tone: '#68a4f4', lays: 1.8, reach: 20, waver: 0.14 },
    ],
  },
  // Out of the Gate.
  yog_sothoth: {
    keys: [
      { at: [0, 34, 13], to: [0, 12, 0], ends: 17, tone: '#ffecb4', lays: 2, reach: 68 },
      { at: [-14, -2, 21], to: [0, -4, 0], ends: 16, tone: '#acc4ff', lays: 1, reach: 66 },
      { at: [-32, 4, 6], tone: '#78a4f4', lays: 1.6, reach: 27 },
      { at: [32, 4, 6], tone: '#ffd078', lays: 1.8, reach: 27 },
    ],
  },
  // The white heat of him, and slag.
  azathoth: {
    keys: [
      { at: [0, 39, 15], to: [0, 14, 0], ends: 22, tone: '#ffe8bc', lays: 2.2, reach: 88, waver: 0.06 },
      { at: [0, -8, 25], to: [0, -5, 0], ends: 18, tone: '#bcc8f0', lays: 1, reach: 68 },
      { at: [-38, 0, 4], tone: '#ff8838', lays: 3, reach: 30, waver: 0.12 },
      { at: [38, 0, 4], tone: '#ff8838', lays: 3, reach: 30, waver: 0.12 },
    ],
  },
  // The throne's lamps of gold, and the lapis dark.
  nyarlathotep: {
    keys: [
      { at: [0, 31, 10], to: [0, 13, 0], ends: 14, tone: '#ffc850', lays: 1.9, reach: 54, waver: 0.06 },
      { at: [0, 29, 5], tone: '#ffc850', lays: 2.4, reach: 34, waver: 0.06 },
      { at: [0, -5, 19], to: [0, -3, 0], ends: 14, tone: '#a4bcff', lays: 1.2, reach: 52 },
      { at: [-28, 2, 5], tone: '#ffb848', lays: 2, reach: 24, waver: 0.1 },
      { at: [28, 2, 5], tone: '#4c80e8', lays: 2, reach: 25 },
    ],
  },
};
