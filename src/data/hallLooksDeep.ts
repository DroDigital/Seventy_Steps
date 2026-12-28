/**
 * The looks of the boss halls of the deep and the far, under the sea, the ice and the earth, in the Dreamlands and beyond them
 * (2026-12-25; data/hallLooksHouses.ts has those of the settled lands, and what they are for). Those open to the sky keep a low mist and
 * their realm's wind. By boss (none of them is in the demo). Data only.
 */

import type { HallLook } from './hallLooks';
import { look } from './looks';

export const DEEP_LOOKS: Readonly<Record<string, HallLook>> = __DEMO__ ? {} : {
  // Dagon's temple in Y'ha-nthlei: drowned gold in deep blue water.
  father_dagon: {
    look: look({
      grade: ['#030a14', '#163a62', '#7098a8', '#fff0b8'], native: 0.74, accents: ['#c89c3c', '#3c8098'], mist: '#4c84a0',
      sky: ['#5c90b0', '#0c1826'], ambient: ['#7ca0c0', 0.94], moon: ['#b8dcf4', 0.68], far: '#16283a', glow: 1.2,
    }),
    dark: 0.88,
    mist: { density: 0.022, height: 1.4, haze: 0.003, moon: 0.3, patchy: 0.75 }, // (thin: seen from the door, any more lies over the light in the middle)
    cloth: [0.54, 0.44, 0.24], // sea-gold
  },
  // The abyss under the Old Ones' city: blue ice lit from within, black water, blind white birds.
  shoggoth: {
    look: look({
      grade: ['#030b12', '#10464e', '#78b8b4', '#f4fffa'], native: 0.72, accents: ['#5ca4c8', '#b88c4c'], mist: '#7ca4c8',
      sky: ['#88b4d4', '#101f36'], ambient: ['#8cb0dc', 0.5], moon: ['#d0ecff', 0.35], far: '#1c3450', glow: 1.2, // (its stone is nearly white, and there is snow: half the light of the other halls)
    }),
    dark: 0.88,
    mist: { density: 0.035, height: 1.3, haze: 0.0035, moon: 0.3, patchy: 0.7 },
    cloth: [0.36, 0.27, 0.13], // ochre, as their painters' was
  },
  // The vault of the archives: warm basalt and brass, and the cold draught out of the sealed traps.
  flying_polyp: {
    look: look({
      grade: ['#0a0908', '#3c3630', '#a49278', '#ffeccc'], native: 0.74, accents: ['#c07c3c', '#54889c'], mist: '#7c8488',
      sky: ['#8ca0a8', '#17191b'], ambient: ['#94a0ac', 0.86], moon: ['#d4e4ec', 1], far: '#202326',
    }),
    dark: 0.88,
    mist: { density: 0.04, height: 1.5, haze: 0.005, moon: 0, patchy: 0.8, wind: [1.4, 0.5] },
    cloth: [0.42, 0.29, 0.14], // bronze
  },
  // N'kai: a lightless gulf, amber on black stone where his temple burns, K'n-yan's blue far overhead.
  tsathoggua: {
    look: look({
      grade: ['#06070c', '#24283c', '#8c8474', '#ffe8ac'], native: 0.76, accents: ['#d08a2c', '#3c5ca0'], mist: '#4c5470',
      sky: ['#4c6498', '#080b16'], ambient: ['#8090b8', 0.88], moon: ['#a8c0f0', 0.57], far: '#121826', glow: 0.8,
    }),
    dark: 0.88,
    mist: { density: 0.04, height: 1.3, haze: 0.004, moon: 0.1, patchy: 0.7 },
    cloth: [0.46, 0.3, 0.1], // black amber
  },
  // The monastery on Leng: saffron silk against slate and snow-light.
  high_priest: {
    look: look({
      grade: ['#0a0a10', '#3a3a48', '#a09a90', '#fff0b0'], native: 0.74, accents: ['#dcae30', '#8c4038'], mist: '#8c90a0',
      sky: ['#a4a8b8', '#20222e'], ambient: ['#a0a4b8', 0.9], moon: ['#e8ecfc', 0.65], far: '#2c2e3a',
    }),
    dark: 0.87,
    mist: { density: 0.03, height: 1.2, haze: 0.003, moon: 0.35, patchy: 0.6, wind: [0.8, 0.2] },
    cloth: [0.6, 0.41, 0.11], // yellow silk
  },
  // Kadath's onyx: the gods' own lamps, gold on black under a hard crown of stars.
  great_ones: {
    look: look({
      grade: ['#07080f', '#2c3454', '#98949c', '#fff2c4'], native: 0.74, accents: ['#e0b448', '#5478b0'], mist: '#6c7ca0',
      sky: ['#8498c4', '#0e1428'], ambient: ['#94a4cc', 0.92], moon: ['#dce8ff', 0.68], far: '#202a44', glow: 1.4,
    }),
    dark: 0.87,
    mist: { density: 0.03, height: 1.1, haze: 0.003, moon: 0.3, patchy: 0.6 },
    cloth: [0.46, 0.34, 0.14], // gold on onyx
    floor: 0.58,
  },
  // Hypnos's studio on the Kentish coast: the red-gold beam from the corner of night, on white marble.
  hypnos: {
    look: look({
      grade: ['#0a0810', '#443a4c', '#b09c94', '#fff0dc'], native: 0.76, accents: ['#e08c40', '#6c88a8'], mist: '#9490a0',
      sky: ['#a8a8c0', '#1c1b26'], ambient: ['#a4a8bc', 0.92], moon: ['#e4ecfc', 1.1], far: '#292a39',
    }),
    dark: 0.87,
    mist: { density: 0.035, height: 1.2, haze: 0.0055, moon: 0, patchy: 0.7, wind: [0.1, 0.05] },
  },
  // The mi-go's hall of cylinders on Yuggoth: brass coils, ember tubes, fungus the colour of liver.
  rhan_tegoth: {
    look: look({
      grade: ['#0a0606', '#46282a', '#a4806c', '#ffe4bc'], native: 0.76, accents: ['#dc7c30', '#6c8c50'], mist: '#74605c',
      sky: ['#947a70', '#1a1312'], ambient: ['#9c9494', 0.9], moon: ['#f0d4c0', 0.6], far: '#2a2020', glow: 0.9,
    }),
    dark: 0.88,
    mist: { density: 0.028, height: 1.3, haze: 0.0035, moon: 0.1, patchy: 0.8 },
    cloth: [0.48, 0.24, 0.12], // rust
    floor: 0.7,
  },
  // Beyond the First Gate: hexagon thrones, pale gold on nothing.
  umr_at_tawil: {
    look: look({
      grade: ['#05060a', '#2c3240', '#9ca0a0', '#fffbe8'], native: 0.72, accents: ['#d8c07c', '#6c90b8'], mist: '#7c8898',
      sky: ['#a0acb8', '#0a0c14'], ambient: ['#a4b0c0', 0.92], moon: ['#f4f4e8', 0.65], far: '#262c38', glow: 1.3,
    }),
    dark: 0.87,
    mist: { density: 0.035, height: 1.2, haze: 0.0035, moon: 0.3, patchy: 0.4 },
    cloth: [0.42, 0.44, 0.48], // silver
  },
};
