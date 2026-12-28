/** The great lights of the boss halls of the deep and the far (data/keyLights.ts says what they are). Data only. */

import type { StageLight } from './keyLights';

export const DEEP_KEYS: Readonly<Record<string, StageLight>> = {
  // The sea's light through what is left of the vault, and gold the temple keeps lit.
  father_dagon: {
    keys: [
      { at: [-2, 6, 15], to: [0, 1, 0], ends: 10, tone: '#bce0f8', lays: 2, reach: 46 },
      { at: [-13, -15, 12], to: [0, 1, 4], ends: 13, tone: '#a8d8ec', lays: 0.55, reach: 56 },
      { at: [0, 17, 5], tone: '#ffd070', lays: 2.8, reach: 30, waver: 0.05 },
      { at: [-17, 4, 4], tone: '#68b0dc', lays: 1.6, reach: 17 },
      { at: [17, 4, 4], tone: '#68b0dc', lays: 1.6, reach: 17 },
    ],
    shafts: [
      { from: [-10, 10, 26], to: [-4, 2, 0], wide: 1.6, ends: 5, tone: '#a8d4f0', gain: 0.3 },
      { from: [4, 16, 26], to: [6, 7, 0], wide: 1.2, ends: 4, tone: '#a8d4f0', gain: 0.26 },
      { from: [13, 0, 26], to: [10, -9, 0], wide: 1.2, ends: 4, tone: '#a8d4f0', gain: 0.22 },
    ],
  },
  // Light held in the ice of the abyss, and the Old Ones' lamp still burning at the tunnel's mouth.
  shoggoth: {
    keys: [
      { at: [2, 3, 15], to: [0, 0, 0], ends: 12, tone: '#e0eefa', lays: 0.9, reach: 44 },
      { at: [0, 18, 6], tone: '#c0e2f8', lays: 0.8, reach: 28 },
      { at: [-17, -4, 3.4], tone: '#ffbc70', lays: 1.6, reach: 18, waver: 0.08 },
      { at: [15, 8, 4], tone: '#6cacec', lays: 0.8, reach: 18 },
    ],
    shafts: [{ from: [3, 8, 28], to: [0, 0, 0], wide: 2.4, ends: 7, tone: '#c4e4fc', gain: 0.17 }],
  },
  // The desert's light a long way down the shaft in the vault, lamps in the record cases, and the cold that comes up round the sealed trap.
  flying_polyp: {
    keys: [
      { at: [0, 0, 17], to: [0, 0, 0], ends: 12, tone: '#d8ecf8', lays: 2.8, reach: 46 },
      { at: [9, -12, 10], to: [0, 1, 4], ends: 12, tone: '#b8d8ec', lays: 0.4, reach: 52 },
      { at: [-17, 3, 5], tone: '#ffb45c', lays: 2.8, reach: 30, waver: 0.04 },
      { at: [18, 8, 5], tone: '#ffb45c', lays: 2.4, reach: 22, waver: 0.04 },
      { at: [0, 18, 5], tone: '#84c0dc', lays: 1.8, reach: 18 },
    ],
    shafts: [
      { from: [0, 0, 26], to: [0, 0, 0], wide: 6.2, ends: 9, tone: '#cce4f0', gain: 0.2 },
    ],
  },
  // His altar's fires, and K'n-yan's blue a long way up and before him.
  tsathoggua: {
    keys: [
      { at: [0, 19, 4], tone: '#ffa63c', lays: 3, reach: 30, waver: 0.12 },
      { at: [-1.5, 4, 19], to: [0, 0, 0], ends: 12, tone: '#8cacf4', lays: 1.2, reach: 50 },
      { at: [15, -9, 14], to: [0, 1, 1.5], ends: 12, tone: '#a4b8f0', lays: 0.7, reach: 54 },
      { at: [-18, 0, 3.6], tone: '#ffb858', lays: 2, reach: 17, waver: 0.12 },
      { at: [15, -3, 5], tone: '#5c88e4', lays: 1.3, reach: 19 },
    ],
    shafts: [{ from: [-6, 12, 30], to: [-1, 1, 0], wide: 2, ends: 6.5, tone: '#8cb0f4', gain: 0.26 }],
  },
  // Snow-light on Leng, down the vault and in by the door, and the butter-lamps about the throne of yellow silk.
  high_priest: {
    keys: [
      { at: [0, 19, 5], tone: '#ffcc48', lays: 2.4, reach: 28, waver: 0.08 },
      { at: [6, 4, 17], to: [1, 0, 0], ends: 12, tone: '#e0e8ff', lays: 0.6, reach: 48 },
      { at: [-15, -8, 14], to: [0, 1, 1], ends: 12, tone: '#cfd8f4', lays: 0.5, reach: 54 },
      { at: [-18, 2, 3.4], tone: '#ffc060', lays: 1.7, reach: 17, waver: 0.1 },
      { at: [18, 2, 3.4], tone: '#ffc060', lays: 1.7, reach: 17, waver: 0.1 },
    ],
    shafts: [{ from: [12, 8, 28], to: [3, 1, 0], wide: 2, ends: 6, tone: '#dce4fc', gain: 0.14 }],
  },
  // The gods' own lamps: gold from the thrones, and starlight laid low over the onyx.
  great_ones: {
    keys: [
      { at: [0, 17, 19], to: [0, 4, 0], ends: 12, tone: '#ffe0a0', lays: 0.75, reach: 56 },
      { at: [0, 20, 7], tone: '#ffd878', lays: 2.2, reach: 28 },
      { at: [-15, -9, 15], to: [0, 1, 2], ends: 12, tone: '#c4d8ff', lays: 0.5, reach: 54 },
      { at: [-17, 4, 5], tone: '#ffc860', lays: 1.6, reach: 18 },
      { at: [17, 4, 5], tone: '#ffc860', lays: 1.6, reach: 18 },
    ],
    shafts: [
      { from: [-9, 24, 28], to: [-4, 6, 0], wide: 1.8, ends: 5, tone: '#ffe4a4', gain: 0.17 },
      { from: [9, 24, 28], to: [4, 6, 0], wide: 1.8, ends: 5, tone: '#ffe4a4', gain: 0.17 },
    ],
  },
  // "A horrible red-gold light" from the corner of the night, the marble white under the moon.
  hypnos: {
    keys: [
      { at: [5.4, 21.5, 9.2], to: [0, 2, 0], ends: 8.5, tone: '#ff9a50', lays: 2.1, reach: 50 },
      { at: [-21.5, -5.8, 9.2], to: [-4, -4, 0], ends: 8.5, tone: '#dce6ff', lays: 0.9, reach: 46 },
      { at: [17, -6, 4], tone: '#ffc888', lays: 1.5, reach: 16 },
      { at: [-17, 12, 4], tone: '#a8c0e8', lays: 1.2, reach: 17 },
    ],
    shafts: [
      { from: [6, 23.3, 9.2], to: [0, 2, 0], wide: 2.4, ends: 4.6, tone: '#ffa860', gain: 0.32 },
      { from: [-23.3, -6, 9.2], to: [-6, -4, 0], wide: 1.8, ends: 3.8, tone: '#d4e0fc', gain: 0.18 },
    ],
  },
  // The mi-go's furnaces, their glow come in behind the investigator too, and the cylinders' small green lamps.
  rhan_tegoth: {
    keys: [
      { at: [0, 19, 5], tone: '#ff9a58', lays: 2.8, reach: 30, waver: 0.08 },
      { at: [-3, 5, 17], to: [0, 0, 0], ends: 10, tone: '#f0dcd0', lays: 1.15, reach: 48 },
      { at: [15, -8, 13], to: [0, 1, 1.5], ends: 12, tone: '#f0c8a8', lays: 0.75, reach: 52 },
      { at: [-15, -3, 4], tone: '#b8cc70', lays: 1.5, reach: 18 },
      { at: [15, 3, 4], tone: '#ffb060', lays: 1.7, reach: 18, waver: 0.06 },
    ],
    shafts: [{ from: [-8, 14, 28], to: [-2, 3, 0], wide: 2, ends: 6, tone: '#ecd0c0', gain: 0.24 }],
  },
  // The Most Ancient One's hall: a light with no source, from beyond the arch.
  umr_at_tawil: {
    keys: [
      { at: [0, 25, 11], to: [0, 5, 0], ends: 11, tone: '#fff0c4', lays: 1.9, reach: 54 },
      { at: [0, -3, 16], to: [0, -3, 0], ends: 11, tone: '#d4e4f8', lays: 0.9, reach: 42 },
      { at: [-16, 3, 5], tone: '#a4c4ec', lays: 1.3, reach: 18 },
      { at: [16, 3, 5], tone: '#f0d49c', lays: 1.3, reach: 18 },
    ],
    shafts: [
      { from: [0, 27, 12], to: [0, 5, 0], wide: 3.4, ends: 7, tone: '#ffecc4', gain: 0.2 },
    ],
  },
};
