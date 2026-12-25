/** The great lights of the boss halls of the settled lands (data/keyLights.ts says what they are). Their roofs are data/hallVaults.ts's. Data only. */

import type { StageLight } from './keyLights';

export const HOUSE_KEYS: Readonly<Record<string, StageLight>> = {
  // The skylight over the cold room, frost on its panes; the engine's fire-box in the far corner.
  dr_munoz: {
    keys: [
      { at: [0, 2, 11], tone: '#cfe4ff', power: 2.5, reach: 38, casts: true },
      { at: [-15, 17, 2.6], tone: '#ff9440', power: 2.1, reach: 24, waver: 0.14 },
      { at: [17, 14, 5], tone: '#8cc4f0', power: 1.7, reach: 26 },
      { at: [14, -16, 5], tone: '#a8ccec', power: 1.1, reach: 22 },
    ],
    shafts: [
      { from: [0, 1, 15], to: [-1.5, -2, 0], wide: 5.6, ends: 10, tone: '#bcd8f8', gain: 0.17 },
    ],
  },
  // The athanor that never went out, and grey day down the chimney of the vault.
  charles_le_sorcier: {
    keys: [
      { at: [-11, 15, 3.4], tone: '#ff8a34', power: 3.8, reach: 34, casts: true, waver: 0.16 },
      { at: [0, 0, 12], tone: '#e8d8b4', power: 1.9, reach: 36 },
      { at: [14, 16, 4.5], tone: '#b8c46c', power: 2, reach: 24 },
      { at: [16, -12, 5], tone: '#7ca0ac', power: 1.5, reach: 24 },
    ],
    shafts: [
      { from: [0, 0, 13.6], to: [1, -1, 0], wide: 2, ends: 4.6, tone: '#e0d0a8', gain: 0.18 },
      { from: [0, 23.3, 10.6], to: [1, 8, 0], wide: 2, ends: 4.4, tone: '#e0c890', gain: 0.17 },
    ],
  },
  // Moon through the clerestory he climbed to, and the revellers' candles under it.
  the_outsider: {
    keys: [
      { at: [0, -1, 9], tone: '#ffd694', power: 2.2, reach: 34, casts: true, waver: 0.05 },
      { at: [14, 5, 13.5], tone: '#b8ccff', power: 2.3, reach: 40 },
      { at: [-19, 0, 4], tone: '#ffbe70', power: 1.8, reach: 24, waver: 0.1 },
      { at: [0, 20, 6], tone: '#c4a8a4', power: 1.4, reach: 24 },
    ],
    shafts: [
      { from: [15.9, -4.5, 13], to: [-1, -3.5, 0], wide: 2.2, ends: 4.4, tone: '#b4c8f8', gain: 0.22 },
      { from: [15.9, 4.5, 13], to: [-1.5, 5, 0], wide: 2.2, ends: 4.4, tone: '#b4c8f8', gain: 0.22 },
      { from: [15.9, 13.5, 13], to: [0, 14, 0], wide: 2.2, ends: 4.4, tone: '#b4c8f8', gain: 0.2 },
    ],
  },
  // The pale light that hung about her in the angle (grey, not the violet: that colour is madness's own), a hearth's glow from the stair.
  keziah_mason: {
    keys: [
      { at: [0, 9, 3.9], tone: '#dee4dc', power: 2.4, reach: 32, casts: true },
      { at: [-16, -10, 3], tone: '#ff9a4c', power: 2, reach: 26, waver: 0.12 },
      { at: [15, 4, 4], tone: '#ffb468', power: 1.5, reach: 22, waver: 0.1 },
      { at: [2, -16, 8], tone: '#b8c4b8', power: 1.2, reach: 26 },
    ],
    shafts: [
      { from: [9, -6, 12], to: [3, -2, 0], wide: 0.7, ends: 2.2, tone: '#d0dcd4', gain: 0.17 },
      { from: [-8, 2, 12], to: [-11, 5, 0], wide: 0.5, ends: 1.7, tone: '#d0dcd4', gain: 0.15 },
    ],
  },
  // St John's grave dug open: a lantern in it, and the moon down the digger's shaft.
  the_hound: {
    keys: [
      { at: [-10, 15, 2.6], tone: '#ffb258', power: 3.6, reach: 30, casts: true, waver: 0.08 },
      { at: [1, 0, 11], tone: '#e2ecc8', power: 2.8, reach: 34 },
      { at: [16, 10, 4], tone: '#b4c078', power: 2.3, reach: 26 },
      { at: [-15, -14, 4], tone: '#e0a468', power: 1.7, reach: 22, waver: 0.1 },
    ],
    shafts: [
      { from: [0.3, 0.3, 17.8], to: [0, 0, 0], wide: 3.2, ends: 5.4, tone: '#dce8c8', gain: 0.2 },
    ],
  },
  // The moon through the round window of the attic's gable, with whatever is left of the face in its glass.
  the_unnamable: {
    keys: [
      { at: [2, 19, 12], tone: '#cfe0ff', power: 3.6, reach: 42, casts: true },
      { at: [-15, 12, 3], tone: '#ffb060', power: 2.6, reach: 26, waver: 0.1 },
      { at: [16, 2, 6], tone: '#9cb8e0', power: 2.3, reach: 28 },
      { at: [-14, -14, 4], tone: '#c89c74', power: 1.4, reach: 22 },
    ],
    shafts: [
      { from: [0, 23.3, 12.2], to: [0.5, 3, 0], wide: 3, ends: 6, tone: '#c4d8fc', gain: 0.26 },
      { from: [8, 13, 12], to: [6, 9, 0], wide: 0.5, ends: 1.5, tone: '#c4d8fc', gain: 0.15 },
      { from: [-9, -5, 12], to: [-10, -8, 0], wide: 0.4, ends: 1.4, tone: '#c4d8fc', gain: 0.14 },
    ],
  },
  // The swamp's own light down through the broken crown, and the lantern Warren took below.
  voice_in_the_tomb: {
    keys: [
      { at: [2, 1, 9], tone: '#ecebc4', power: 3, reach: 36, casts: true },
      { at: [-15, 2, 2.6], tone: '#ffb45c', power: 3.2, reach: 28, waver: 0.09 },
      { at: [11, 18, 4.4], tone: '#ff9c58', power: 2.4, reach: 28, waver: 0.06 },
      { at: [14, -13, 4.4], tone: '#8cb0c0', power: 1.9, reach: 26 },
    ],
    shafts: [
      { from: [0.8, 1, 12.8], to: [0, 0, 0], wide: 4.6, ends: 7, tone: '#dfe2b8', gain: 0.24 },
    ],
  },
  // The bonfires on Sentinel Hill, and the sky's own light where it is torn.
  dunwich_horror: {
    keys: [
      { at: [-15, 13, 3.2], tone: '#ff8a34', power: 3, reach: 34, casts: true, waver: 0.2 },
      { at: [3, 5, 15], tone: '#dce4ff', power: 1.6, reach: 44 },
      { at: [17, 11, 3], tone: '#ff9c48', power: 1.8, reach: 24, waver: 0.2 },
      { at: [14, -15, 3], tone: '#ff9c48', power: 1.5, reach: 22, waver: 0.2 },
    ],
    shafts: [{ from: [-4, 30, 34], to: [0, 9, 0], wide: 3, ends: 11, tone: '#ccd4ec', gain: 0.12 }],
  },
  // The storm through the hole the twin left, and a barn lantern swinging from the hay track.
  wilbur_whateley: {
    keys: [
      { at: [0, 19.5, 12], tone: '#b4ccf8', power: 3.8, reach: 42, casts: true },
      { at: [0, -4, 8.5], tone: '#ffb45c', power: 3.8, reach: 34, waver: 0.06 },
      { at: [-17, 6, 3.4], tone: '#ff9c48', power: 2.9, reach: 26, waver: 0.1 },
      { at: [17, -8, 3.4], tone: '#e0a868', power: 2.6, reach: 26, waver: 0.1 },
    ],
    shafts: [
      { from: [-5, 23.3, 12.4], to: [-3, 6, 0], wide: 2.2, ends: 4.6, tone: '#b4ccf4', gain: 0.22 },
      { from: [5, 23.3, 12.4], to: [4, 6, 0], wide: 2.2, ends: 4.6, tone: '#b4ccf4', gain: 0.22 },
      { from: [13, -4, 12.5], to: [9, -7, 0], wide: 0.5, ends: 1.6, tone: '#b4ccf4', gain: 0.15 },
      { from: [-13, 9, 12.5], to: [-10, 5, 0], wide: 0.5, ends: 1.6, tone: '#b4ccf4', gain: 0.15 },
    ],
  },
  // The window on Devil Reef, the hearth, and a reading lamp by the cases.
  ephraim_waite: {
    keys: [
      { at: [0, 20, 9], tone: '#bcd8e4', power: 2.5, reach: 40, casts: true },
      { at: [-17, -2, 3], tone: '#ff8e44', power: 2.2, reach: 26, waver: 0.14 },
      { at: [16, 4, 4], tone: '#ffc878', power: 1.8, reach: 24 },
      { at: [0, -12, 8], tone: '#d8a884', power: 1.2, reach: 28 },
    ],
    shafts: [
      { from: [-1.3, 23.3, 9], to: [-3, 8, 0], wide: 2.2, ends: 4, tone: '#bcd4e0', gain: 0.2 },
      { from: [1.3, 23.3, 9], to: [3.5, 8, 0], wide: 2.2, ends: 4, tone: '#bcd4e0', gain: 0.2 },
    ],
  },
  // The pit's one mouth, far up.
  curwen_pit_thing: {
    keys: [
      { at: [0, 0, 13], tone: '#dcecec', power: 2.8, reach: 26, casts: true },
      { at: [-5.5, 5, 2.6], tone: '#c8a860', power: 1.2, reach: 13, waver: 0.12 },
    ],
    shafts: [{ from: [0, 0, 19], to: [0, 0, 0], wide: 3.6, ends: 5, tone: '#d4e4e4', gain: 0.24 }],
  },
  // The saltes burning blue in their lekythoi, two braziers at the altar.
  joseph_curwen: {
    keys: [
      { at: [16, 0, 3.6], tone: '#ffa450', power: 2.9, reach: 30, casts: true, waver: 0.14 },
      { at: [0, 4, 11], tone: '#a8ccff', power: 2.4, reach: 36 },
      { at: [-15, 14, 4], tone: '#6cb4f4', power: 2.3, reach: 26, waver: 0.08 },
      { at: [-14, -13, 4], tone: '#e0b070', power: 1.4, reach: 22, waver: 0.1 },
    ],
    shafts: [
      { from: [0, 23.3, 9.6], to: [0, 9, 0], wide: 1.4, ends: 3.4, tone: '#b0d0fc', gain: 0.2 },
    ],
  },
  // Blades of night between the louvres, and candles round the pillar the Trapezohedron stands on.
  haunter_of_the_dark: {
    keys: [
      { at: [0, 8, 5], tone: '#ffc060', power: 3, reach: 30, casts: true, waver: 0.1 },
      { at: [-20, 0, 13], tone: '#b8ccfc', power: 3.1, reach: 42 },
      { at: [0, 0, 20], tone: '#9cb0dc', power: 3, reach: 42 },
      { at: [17, -12, 4], tone: '#d89c54', power: 2.4, reach: 25, waver: 0.1 },
    ],
    shafts: [
      { from: [-23.3, -7, 12.4], to: [-2, -5, 0], wide: 2, ends: 3.6, tone: '#b4c8f8', gain: 0.24 },
      { from: [-23.3, 0, 12.4], to: [-1, 1, 0], wide: 2, ends: 3.6, tone: '#b4c8f8', gain: 0.24 },
      { from: [-23.3, 7, 12.4], to: [-2, 8, 0], wide: 2, ends: 3.6, tone: '#b4c8f8', gain: 0.24 },
      { from: [-23.3, 14, 12.4], to: [-3, 14, 0], wide: 2, ends: 3.6, tone: '#b4c8f8', gain: 0.18 },
    ],
  },
  // The great hearth, and the light the mould gives of itself.
  shunned_house_entity: {
    keys: [
      { at: [-11, 14, 1.6], tone: '#e4e878', power: 3.6, reach: 30, casts: true, waver: 0.05 },
      { at: [1, 19, 3], tone: '#ffa04c', power: 3, reach: 26, waver: 0.14 },
      { at: [2, -2, 8.5], tone: '#d8d0a0', power: 3.4, reach: 34 },
      { at: [15, -14, 3.6], tone: '#a8bccc', power: 3, reach: 27 },
      { at: [-16, -8, 3.4], tone: '#e0b070', power: 2.4, reach: 24, waver: 0.12 },
    ],
    shafts: [
      { from: [23, -11, 6.1], to: [11, -8, 0], wide: 1, ends: 2.6, tone: '#b8c8d8', gain: 0.2 },
    ],
  },
  // Red braziers on the gold pedestal, and the river's grey down the old light-wells.
  lilith: {
    keys: [
      { at: [-10, 15, 4.4], tone: '#ff6430', power: 3.3, reach: 34, casts: true, waver: 0.14 },
      { at: [0, 0, 13], tone: '#ffc884', power: 2, reach: 36 },
      { at: [15, 14, 4], tone: '#ffa03c', power: 2.3, reach: 26, waver: 0.14 },
      { at: [14, -14, 5], tone: '#7ca4bc', power: 1.6, reach: 26 },
    ],
    shafts: [
      { from: [0, 0, 19.8], to: [0, 0, 0], wide: 4.2, ends: 7, tone: '#ffc890', gain: 0.17 },
    ],
  },
  // Lamplight through a hundred bottles, and the harbour's moon at the stern windows.
  terrible_old_man: {
    keys: [
      { at: [5, 13, 4], tone: '#ffbc5c', power: 2.6, reach: 32, casts: true, waver: 0.05 },
      { at: [-12, 17, 4], tone: '#c0d870', power: 2, reach: 26 },
      { at: [0, -2, 9], tone: '#ffd08c', power: 1.4, reach: 32 },
      { at: [0, 20.5, 9], tone: '#a8ccdc', power: 2, reach: 34 },
    ],
    shafts: [
      { from: [-3.8, 23.3, 8.8], to: [-3, 9, 0], wide: 2.3, ends: 3.8, tone: '#b0d0dc', gain: 0.2 },
      { from: [0, 23.3, 8.8], to: [0, 9, 0], wide: 2.3, ends: 3.8, tone: '#b0d0dc', gain: 0.18 },
      { from: [3.8, 23.3, 8.8], to: [3, 9, 0], wide: 2.3, ends: 3.8, tone: '#b0d0dc', gain: 0.2 },
    ],
  },
  // The hearth Akeley's chair is drawn up to, and what is outside the glass.
  whisperer: {
    keys: [
      { at: [-14, 14, 2.6], tone: '#ff9040', power: 2.7, reach: 32, casts: true, waver: 0.16 },
      { at: [18, 0, 9], tone: '#c4e4f4', power: 2.2, reach: 38 },
      { at: [0, 2, 9], tone: '#ffcc88', power: 1.4, reach: 30 },
      { at: [13, -15, 4], tone: '#d8a060', power: 1.2, reach: 22, waver: 0.1 },
    ],
    shafts: [
      { from: [23.3, -6, 8.8], to: [5, -4, 0], wide: 2.4, ends: 4, tone: '#c0e0ec', gain: 0.21 },
      { from: [23.3, 6, 8.8], to: [5, 5, 0], wide: 2.4, ends: 4, tone: '#c0e0ec', gain: 0.21 },
    ],
  },
  // One candle on Zann's table; the window that looks on nothing gives the rest.
  zann_window_thing: {
    keys: [
      { at: [0, 19.5, 11], tone: '#c0ccfc', power: 2.6, reach: 42, casts: true },
      { at: [-14, 12, 3], tone: '#ffb458', power: 2.2, reach: 26, waver: 0.16 },
      { at: [15, -8, 4], tone: '#e0a464', power: 1.4, reach: 24, waver: 0.12 },
      { at: [0, -6, 11], tone: '#8c98c4', power: 1.3, reach: 32 },
    ],
    shafts: [
      { from: [0, 23.3, 11.5], to: [0, 5, 0], wide: 3.4, ends: 6.4, tone: '#bcc8f8', gain: 0.22 },
    ],
  },
};
