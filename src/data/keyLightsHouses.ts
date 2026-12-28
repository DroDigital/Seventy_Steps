/** The great lights of the boss halls of the settled lands (data/keyLights.ts says what they are). Their roofs are data/hallVaults.ts's. Data only. */

import type { StageLight } from './keyLights';

export const HOUSE_KEYS: Readonly<Record<string, StageLight>> = {
  // The skylight over the cold room, frost on its panes; the engine's fire-box in the far corner.
  dr_munoz: {
    keys: [
      { at: [0.4, 0.6, 14], to: [-1, -1.5, 0], ends: 8.5, tone: '#cfe4ff', lays: 1.15, reach: 36 },
      { at: [-12, 14, 3], tone: '#ff9440', lays: 2, reach: 20, waver: 0.14 },
      { at: [17, 14, 5], tone: '#8cc4f0', lays: 0.8, reach: 17 },
      { at: [14, -16, 5], tone: '#a8ccec', lays: 0.4, reach: 14 },
    ],
    shafts: [
      { from: [0, 1, 15], to: [-1.5, -2, 0], wide: 5.6, ends: 10, tone: '#bcd8f8', gain: 0.17 },
    ],
  },
  // The athanor that never went out, and grey day down the chimney of the vault and through the slit in the far wall.
  charles_le_sorcier: {
    keys: [
      { at: [-10, 13, 3.4], tone: '#ff8a34', lays: 3.4, reach: 30, waver: 0.16 },
      { at: [0, 0, 12.4], to: [0.6, -0.6, 0], tone: '#e8d8b4', lays: 2.1, reach: 36 },
      { at: [0, 22, 10.2], to: [1, 8, 0], ends: 4.6, tone: '#e0c890', lays: 1.3, reach: 36 },
      { at: [14, 16, 4.5], tone: '#b8c46c', lays: 1.7, reach: 17 },
      { at: [16, -12, 5], tone: '#7ca0ac', lays: 1, reach: 15 },
    ],
    shafts: [
      { from: [0, 0, 13.6], to: [1, -1, 0], wide: 2, ends: 4.6, tone: '#e0d0a8', gain: 0.18 },
      { from: [0, 23.3, 10.6], to: [1, 8, 0], wide: 2, ends: 4.4, tone: '#e0c890', gain: 0.17 },
    ],
  },
  // Moon through the clerestory he climbed to, and the revellers' candles under it.
  the_outsider: {
    keys: [
      { at: [0, -1, 9], to: [0, -1, 0], tone: '#ffd694', lays: 0.95, reach: 32, waver: 0.05 },
      { at: [15, 5, 13], to: [-1, 3, 0], tone: '#b8ccff', lays: 0.8, reach: 48 },
      { at: [-17, 3, 4], tone: '#ffbe70', lays: 1.5, reach: 16, waver: 0.1 },
      { at: [0, 20, 6], tone: '#c4a8a4', lays: 0.8, reach: 17 },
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
      { at: [5, -4, 11.5], to: [1.5, -0.5, 0], tone: '#d0dcd4', lays: 2.3, reach: 36 },
      { at: [0, 19, 4.2], tone: '#dee4dc', lays: 2.2, reach: 22 },
      { at: [-16, -10, 3], tone: '#ff9a4c', lays: 2.4, reach: 18, waver: 0.12 },
      { at: [15, 4, 4], tone: '#ffb468', lays: 1.5, reach: 15, waver: 0.1 },
    ],
    shafts: [
      { from: [9, -6, 12], to: [3, -2, 0], wide: 0.7, ends: 2.2, tone: '#d0dcd4', gain: 0.17 },
      { from: [-8, 2, 12], to: [-11, 5, 0], wide: 0.5, ends: 1.7, tone: '#d0dcd4', gain: 0.15 },
    ],
  },
  // St John's grave dug open: a lantern in it, and the moon down the digger's shaft.
  the_hound: {
    keys: [
      { at: [0, 0, 12.5], to: [0, 0, 0], tone: '#e2ecc8', lays: 2.8, reach: 36 },
      { at: [-10, 15, 2.6], tone: '#ffb258', lays: 3.2, reach: 24, waver: 0.08 },
      { at: [16, 10, 4], tone: '#b4c078', lays: 1.7, reach: 17 },
      { at: [-17, -15, 4], tone: '#e0a468', lays: 1.2, reach: 14, waver: 0.1 },
    ],
    shafts: [
      { from: [0.3, 0.3, 17.8], to: [0, 0, 0], wide: 3.2, ends: 5.4, tone: '#dce8c8', gain: 0.2 },
    ],
  },
  // The moon through the round window of the attic's gable, with whatever is left of the face in its glass.
  the_unnamable: {
    keys: [
      { at: [0.2, 21.5, 12], to: [0.5, 3, 0], ends: 9.5, tone: '#cfe0ff', lays: 2.8, reach: 50 },
      { at: [-15, 12, 3], tone: '#ffb060', lays: 2.4, reach: 18, waver: 0.1 },
      { at: [14, 3, 6], tone: '#9cb8e0', lays: 1, reach: 17 },
      { at: [-14, -14, 4], tone: '#c89c74', lays: 1, reach: 14 },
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
      { at: [0.6, 0.8, 10.5], to: [0, 0, 0], tone: '#ecebc4', lays: 2.8, reach: 34 },
      { at: [-15, 2, 2.6], tone: '#ffb45c', lays: 2.6, reach: 19, waver: 0.09 },
      { at: [14, 15, 4.4], tone: '#ff9c58', lays: 2, reach: 18, waver: 0.06 },
      { at: [14, -13, 4.4], tone: '#8cb0c0', lays: 1, reach: 15 },
    ],
    shafts: [
      { from: [0.8, 1, 12.8], to: [0, 0, 0], wide: 4.6, ends: 7, tone: '#dfe2b8', gain: 0.24 },
    ],
  },
  // The bonfires on Sentinel Hill, and the sky's own light where it is torn.
  dunwich_horror: {
    keys: [
      { at: [-15, 13, 3.2], tone: '#ff8a34', lays: 3.4, reach: 32, waver: 0.2 },
      { at: [-1.5, 14, 18], to: [0, 2, 0], ends: 11, tone: '#dce4ff', lays: 2.1, reach: 54 },
      { at: [17, 11, 3], tone: '#ff9c48', lays: 2.8, reach: 20, waver: 0.2 },
      { at: [14, -15, 3], tone: '#ff9c48', lays: 2.4, reach: 18, waver: 0.2 },
    ],
    shafts: [{ from: [-4, 30, 34], to: [0, 9, 0], wide: 3, ends: 11, tone: '#ccd4ec', gain: 0.2 }],
  },
  // The storm through the hole the twin left, and a barn lantern swinging from the hay track.
  wilbur_whateley: {
    keys: [
      { at: [0, 21, 12.3], to: [0.5, 5, 0], tone: '#b4ccf8', lays: 2.4, reach: 48 },
      { at: [0, -4, 9], to: [0, -4, 0], ends: 10.5, tone: '#ffb45c', lays: 2.2, reach: 26, waver: 0.06 },
      { at: [-17, 6, 3.4], tone: '#ff9c48', lays: 2.3, reach: 18, waver: 0.1 },
      { at: [17, -8, 3.4], tone: '#e0a868', lays: 1.6, reach: 16, waver: 0.1 },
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
      { at: [0, 21, 9], to: [0, 7, 0], ends: 9.5, tone: '#bcd8e4', lays: 2.3, reach: 42 },
      { at: [0, -3, 8.2], to: [0, -3, 0], ends: 9, tone: '#ffcf9c', lays: 1.5, reach: 28 },
      { at: [-17, -2, 3], tone: '#ff8e44', lays: 3, reach: 20, waver: 0.14 },
      { at: [16, 4, 4], tone: '#ffc878', lays: 2, reach: 16 },
    ],
    shafts: [
      { from: [-1.3, 23.3, 9], to: [-3, 8, 0], wide: 2.2, ends: 4, tone: '#bcd4e0', gain: 0.2 },
      { from: [1.3, 23.3, 9], to: [3.5, 8, 0], wide: 2.2, ends: 4, tone: '#bcd4e0', gain: 0.2 },
    ],
  },
  // The pit's one mouth, far up.
  curwen_pit_thing: {
    keys: [
      { at: [0, 0, 13], to: [0, 0, 0], ends: 12, tone: '#dcecec', lays: 1.1, reach: 40 },
      { at: [-5.5, 5, 2.6], tone: '#c8a860', lays: 1.2, reach: 8, waver: 0.12 },
    ],
    shafts: [{ from: [0, 0, 19], to: [0, 0, 0], wide: 3.6, ends: 5, tone: '#d4e4e4', gain: 0.24 }],
  },
  // Night through the slit over the altar, blue as the saltes that burn in their lekythoi; two braziers.
  joseph_curwen: {
    keys: [
      { at: [0, 21.5, 9.6], to: [0, 4.5, 0], ends: 9, tone: '#a8ccff', lays: 2.4, reach: 46 },
      { at: [13.5, 0, 3.6], tone: '#ffa450', lays: 2, reach: 20, waver: 0.14 },
      { at: [-15, 14, 4], tone: '#6cb4f4', lays: 2.6, reach: 18, waver: 0.08 },
      { at: [-14, -13, 4], tone: '#e0b070', lays: 1.5, reach: 15, waver: 0.1 },
    ],
    shafts: [
      { from: [0, 23.3, 9.6], to: [0, 9, 0], wide: 1.4, ends: 3.4, tone: '#b0d0fc', gain: 0.2 },
    ],
  },
  // Blades of night between the louvres, and candles round the pillar the Trapezohedron stands on.
  haunter_of_the_dark: {
    keys: [
      { at: [0, 8, 5], tone: '#ffc060', lays: 2.6, reach: 26, waver: 0.1 },
      { at: [-20.5, 0, 12.6], to: [-1.5, 1, 0], ends: 9, tone: '#b8ccfc', lays: 1.5, reach: 52 },
      { at: [0, 0, 20], to: [0, 0, 0], ends: 12, tone: '#9cb0dc', lays: 1, reach: 50 },
      { at: [17, -12, 4], tone: '#d89c54', lays: 1.7, reach: 16, waver: 0.1 },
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
      { at: [1, -1, 7.8], to: [1, 0, 0], tone: '#d8d0a0', lays: 2.6, reach: 30 },
      { at: [-11, 14, 1.6], tone: '#e4e878', lays: 3, reach: 24, waver: 0.05 },
      { at: [1, 19, 3], tone: '#ffa04c', lays: 2.6, reach: 18, waver: 0.14 },
      { at: [21, -10.6, 5.8], to: [11, -8, 0], ends: 5, tone: '#a8bccc', lays: 1.6, reach: 28 },
      { at: [-14, -10, 3.4], tone: '#e0b070', lays: 1.6, reach: 16, waver: 0.12 },
    ],
    shafts: [
      { from: [23, -11, 6.1], to: [11, -8, 0], wide: 1, ends: 2.6, tone: '#b8c8d8', gain: 0.2 },
    ],
  },
  // Red braziers on the gold pedestal, and the river's grey down the old light-wells.
  lilith: {
    keys: [
      { at: [0, 0, 13], to: [0, 0, 0], ends: 11, tone: '#ffc884', lays: 2.5, reach: 38 },
      { at: [-10, 15, 4.4], tone: '#ff6430', lays: 3.4, reach: 28, waver: 0.14 },
      { at: [15, 14, 4], tone: '#ffa03c', lays: 2.2, reach: 17, waver: 0.14 },
      { at: [14, -14, 5], tone: '#7ca4bc', lays: 1, reach: 16 },
    ],
    shafts: [
      { from: [0, 0, 19.8], to: [0, 0, 0], wide: 4.2, ends: 7, tone: '#ffc890', gain: 0.17 },
    ],
  },
  // Lamplight through a hundred bottles, and the harbour's moon at the stern windows.
  terrible_old_man: {
    keys: [
      { at: [0, 0, 8.6], to: [0, 0, 0], tone: '#ffd08c', lays: 2.4, reach: 32 },
      { at: [0, 21, 9], to: [0, 9, 0], ends: 7, tone: '#a8ccdc', lays: 1.6, reach: 36 },
      { at: [5, 13, 4], tone: '#ffbc5c', lays: 2.4, reach: 20, waver: 0.05 },
      { at: [-12, 17, 4], tone: '#c0d870', lays: 2, reach: 17 },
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
      { at: [20.5, 0, 9], to: [4, 0, 0], tone: '#c4e4f4', lays: 2.4, reach: 46 },
      { at: [-14, 14, 2.6], tone: '#ff9040', lays: 3.2, reach: 26, waver: 0.16 },
      { at: [-3, 2, 9], to: [-3, 2, 0], ends: 9, tone: '#ffcc88', lays: 1.2, reach: 30 },
      { at: [13, -15, 4], tone: '#d8a060', lays: 1.2, reach: 14, waver: 0.1 },
    ],
    shafts: [
      { from: [23.3, -6, 8.8], to: [5, -4, 0], wide: 2.4, ends: 4, tone: '#c0e0ec', gain: 0.21 },
      { from: [23.3, 6, 8.8], to: [5, 5, 0], wide: 2.4, ends: 4, tone: '#c0e0ec', gain: 0.21 },
    ],
  },
  // One candle on Zann's table; the window that looks on nothing gives the rest.
  zann_window_thing: {
    keys: [
      { at: [0, 21, 11.5], to: [0, 4, 0], tone: '#c0ccfc', lays: 2.6, reach: 48 },
      { at: [-14, 12, 3], tone: '#ffb458', lays: 2.6, reach: 18, waver: 0.16 },
      { at: [15, -8, 4], tone: '#e0a464', lays: 1.4, reach: 15, waver: 0.12 },
      { at: [-12, -10, 11], to: [0, 0, 1], ends: 9, tone: '#8c98c4', lays: 0.6, reach: 44 },
    ],
    shafts: [
      { from: [0, 23.3, 11.5], to: [0, 5, 0], wide: 3.4, ends: 6.4, tone: '#bcc8f8', gain: 0.22 },
    ],
  },
};
