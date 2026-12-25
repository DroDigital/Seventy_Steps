/** The great lights of the boss halls of the deep and the far (data/keyLights.ts says what they are). Data only. */

import type { StageLight } from './keyLights';

export const DEEP_KEYS: Readonly<Record<string, StageLight>> = {
  // The sea's light through what is left of the vault, and gold the temple keeps lit.
  father_dagon: {
    keys: [
      { at: [0, 4, 13], tone: '#bce0f8', power: 2.3, reach: 42, casts: true },
      { at: [0, 22, 5], tone: '#ffd070', power: 2.6, reach: 32, waver: 0.05 },
      { at: [-17, 4, 4], tone: '#68b0dc', power: 1.8, reach: 26 },
      { at: [17, 4, 4], tone: '#68b0dc', power: 1.8, reach: 26 },
    ],
    shafts: [
      { from: [-10, 10, 26], to: [-4, 2, 0], wide: 1.6, ends: 5, tone: '#a8d4f0', gain: 0.17 },
      { from: [4, 16, 26], to: [6, 7, 0], wide: 1.2, ends: 4, tone: '#a8d4f0', gain: 0.15 },
      { from: [13, 0, 26], to: [10, -9, 0], wide: 1.2, ends: 4, tone: '#a8d4f0', gain: 0.13 },
    ],
  },
  // Light held in the ice of the abyss, and the Old Ones' lamp still burning at the tunnel's mouth.
  shoggoth: {
    keys: [
      { at: [0, 21, 6], tone: '#c0e2f8', power: 1.1, reach: 40, casts: true },
      { at: [2, -3, 14], tone: '#e0eefa', power: 0.5, reach: 40 },
      { at: [-17, -4, 3.4], tone: '#ffbc70', power: 1.5, reach: 26, waver: 0.08 },
      { at: [18, 6, 4], tone: '#6cacec', power: 0.9, reach: 28 },
    ],
    shafts: [{ from: [3, 8, 28], to: [0, 0, 0], wide: 2.4, ends: 7, tone: '#c4e4fc', gain: 0.17 }],
  },
  // Lamps in the record cases, and the cold that comes up round the sealed trap.
  flying_polyp: {
    keys: [
      { at: [0, 3, 15], tone: '#d8ecf8', power: 3.6, reach: 44, casts: true },
      { at: [-18, 8, 5], tone: '#ffb45c', power: 3.3, reach: 28, waver: 0.04 },
      { at: [18, 8, 5], tone: '#ffb45c', power: 3.3, reach: 28, waver: 0.04 },
      { at: [0, 21, 4], tone: '#84c0dc', power: 2.7, reach: 26 },
    ],
    shafts: [
      { from: [0, 0, 26], to: [0, 0, 0], wide: 6.2, ends: 9, tone: '#cce4f0', gain: 0.2 },
    ],
  },
  // His altar's fires, and K'n-yan's blue a long way up.
  tsathoggua: {
    keys: [
      { at: [0, 19, 4], tone: '#ffa63c', power: 2.9, reach: 36, casts: true, waver: 0.12 },
      { at: [0, 0, 17], tone: '#8cacf4', power: 2, reach: 46 },
      { at: [-18, 0, 3.6], tone: '#ffb858', power: 1.8, reach: 24, waver: 0.12 },
      { at: [18, -4, 5], tone: '#5c88e4', power: 1.9, reach: 28 },
    ],
    shafts: [{ from: [-6, 12, 30], to: [-1, 1, 0], wide: 2, ends: 6.5, tone: '#8cb0f4', gain: 0.16 }],
  },
  // Snow-light on Leng, and the butter-lamps about the throne of yellow silk.
  high_priest: {
    keys: [
      { at: [0, 19, 5], tone: '#ffcc48', power: 2.5, reach: 36, casts: true, waver: 0.08 },
      { at: [3, -4, 14], tone: '#e0e8ff', power: 1.4, reach: 44 },
      { at: [-18, 2, 3.4], tone: '#ffc060', power: 1.8, reach: 24, waver: 0.1 },
      { at: [18, 2, 3.4], tone: '#ffc060', power: 1.8, reach: 24, waver: 0.1 },
    ],
    shafts: [{ from: [12, 8, 28], to: [3, 1, 0], wide: 2, ends: 6, tone: '#dce4fc', gain: 0.14 }],
  },
  // The gods' own lamps: gold from the thrones, starlight on the onyx.
  great_ones: {
    keys: [
      { at: [0, 20, 8], tone: '#ffd878', power: 3, reach: 40, casts: true },
      { at: [0, -5, 16], tone: '#c4d8ff', power: 2.1, reach: 46 },
      { at: [-18, 6, 5], tone: '#ffc860', power: 1.8, reach: 26 },
      { at: [18, 6, 5], tone: '#ffc860', power: 1.8, reach: 26 },
    ],
    shafts: [
      { from: [-9, 24, 28], to: [-4, 6, 0], wide: 1.8, ends: 5, tone: '#ffe4a4', gain: 0.17 },
      { from: [9, 24, 28], to: [4, 6, 0], wide: 1.8, ends: 5, tone: '#ffe4a4', gain: 0.17 },
    ],
  },
  // "A horrible red-gold light" from the corner of the night, the marble white under the moon.
  hypnos: {
    keys: [
      { at: [3, 20, 9], tone: '#ff9a50', power: 3, reach: 42, casts: true },
      { at: [-14, -2, 11], tone: '#dce6ff', power: 2, reach: 38 },
      { at: [17, -6, 4], tone: '#ffc888', power: 1.4, reach: 24 },
      { at: [-17, 12, 4], tone: '#a8c0e8', power: 1.5, reach: 26 },
    ],
    shafts: [
      { from: [6, 23.3, 9.2], to: [0, 2, 0], wide: 2.4, ends: 4.6, tone: '#ffa860', gain: 0.32 },
      { from: [-23.3, -6, 9.2], to: [-6, -4, 0], wide: 1.8, ends: 3.8, tone: '#d4e0fc', gain: 0.18 },
    ],
  },
  // The mi-go's furnaces, and the cylinders' small green lamps.
  rhan_tegoth: {
    keys: [
      { at: [0, 19, 5], tone: '#ff9a58', power: 2.9, reach: 36, casts: true, waver: 0.08 },
      { at: [2, -3, 14], tone: '#f0dcd0', power: 1.7, reach: 42 },
      { at: [-18, 0, 4], tone: '#b8cc70', power: 1.9, reach: 26 },
      { at: [18, 0, 4], tone: '#ffb060', power: 1.7, reach: 26, waver: 0.06 },
    ],
    shafts: [{ from: [-8, 14, 28], to: [-2, 3, 0], wide: 2, ends: 6, tone: '#ecd0c0', gain: 0.13 }],
  },
  // The Most Ancient One's hall: a light with no source, from beyond the arch.
  umr_at_tawil: {
    keys: [
      { at: [0, 23, 7], tone: '#fff0c4', power: 3.2, reach: 44, casts: true },
      { at: [0, 0, 16], tone: '#d4e4f8', power: 1.8, reach: 46 },
      { at: [-18, 2, 5], tone: '#a4c4ec', power: 1.7, reach: 26 },
      { at: [18, 2, 5], tone: '#f0d49c', power: 1.7, reach: 26 },
    ],
    shafts: [
      { from: [0, 27, 12], to: [0, 5, 0], wide: 3.4, ends: 7, tone: '#ffecc4', gain: 0.2 },
    ],
  },
};
