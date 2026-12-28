/**
 * The looks of the boss halls of the settled lands, New England's houses, tombs and cellars (2026-12-25, asked: "review every boss arena
 * and boss room, and make them look significantly better"): each was its realm's look in a darker key, so that six halls were one brown
 * dark. By boss (data/hallLooks.ts says how a look is laid). Each is two lights: what the place is lit by, warm or cold, against the
 * other in its shadow (data/keyLightsHouses.ts are those lights). The darkest eight take less of the night's dark and more light from all
 * round (2026-12-28: from their doors the pillars, the vault and the floor beyond the pool were nothing but black). Data only.
 */

import type { HallLook } from './hallLooks';
import { look } from './looks';

const IN = { moon: 0, wind: [0.08, 0.04] } as const; // under a roof the mist has no light of the moon's, and hardly stirs

export const HOUSE_LOOKS: Readonly<Record<string, HallLook>> = {
  // Muñoz's cold rooms: ammonia frost, and the gas engine's one warm eye.
  dr_munoz: {
    look: look({
      grade: ['#070c16', '#28405c', '#86a2b8', '#eef8ff'], native: 0.74, accents: ['#c8863e', '#4e7c8c'], mist: '#8aa8c4',
      sky: ['#7e9cb8', '#16202c'], ambient: ['#90acd0', 0.92], moon: ['#c8dcf4', 1], far: '#1c2834',
    }),
    dark: 0.87,
    mist: { ...IN, density: 0.05, height: 0.9, haze: 0.0045, patchy: 0.6 },
    floor: 0.6, // (white tiles: they outshone him)
  },
  // The cellars of the last Charles: furnace orange on verdigris and soot.
  charles_le_sorcier: {
    look: look({
      grade: ['#0d0705', '#4a2418', '#b08648', '#ffe6b0'], native: 0.76, accents: ['#d8702a', '#4c7a66'], mist: '#8a6a48',
      sky: ['#9a7a54', '#1c140e'], ambient: ['#8c9490', 0.86], moon: ['#ffd8a8', 1], far: '#241a14',
    }),
    dark: 0.88,
    mist: { ...IN, density: 0.045, height: 1.3, haze: 0.005, patchy: 0.7 },
    cloth: [0.18, 0.27, 0.44], // a count's blue, two hundred years faded
  },
  // The Outsider's ballroom under the ground: old gold, dusty rose, and the moon he climbed to.
  the_outsider: {
    look: look({
      grade: ['#0b0910', '#40304a', '#a08c94', '#ffeed0'], native: 0.74, accents: ['#c8963c', '#8c4a48'], mist: '#8c84a0',
      sky: ['#9896b4', '#15171f'], ambient: ['#9c9cb4', 0.86], moon: ['#d4dcf4', 0.66], far: '#22202c',
    }),
    dark: 0.88,
    mist: { ...IN, density: 0.045, height: 1.1, haze: 0.004, patchy: 0.6 },
    cloth: [0.4, 0.35, 0.24], // mouldered cloth of gold
    floor: 0.8,
  },
  // Keziah's garret: plaster the colour of old teeth, her pale unearthly light in the angle, and one hearth.
  keziah_mason: {
    look: look({
      grade: ['#0b0a0c', '#3c3630', '#a2988a', '#fff0d8'], native: 0.76, accents: ['#c87838', '#7c8498'], mist: '#8c8a94',
      sky: ['#9a98a8', '#181820'], ambient: ['#a0a0ac', 1.2], moon: ['#dcdcf0', 1], far: '#242228',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.035, height: 1.4, haze: 0.005, patchy: 0.8 },
  },
  // The coffin under the Holland churchyard: bone ivory, grave earth, corpse-lanterns.
  the_hound: {
    look: look({
      grade: ['#0a0b05', '#2f3a1a', '#b08c50', '#fff0c4'], native: 0.74, accents: ['#b8782c', '#5c6a4c'], mist: '#84886a',
      sky: ['#8c9074', '#161810'], ambient: ['#98a08c', 1.26], moon: ['#e4e8c8', 1], far: '#1f2118',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.05, height: 1.3, haze: 0.0045, patchy: 0.75 },
    cloth: [0.28, 0.3, 0.2], // grave-moss
  },
  // The deserted house's attic: moon through the pane that holds a face, on dust and grey boards.
  the_unnamable: {
    look: look({
      grade: ['#080a0e', '#2a3440', '#8c96a0', '#f4f6f0'], native: 0.7, accents: ['#a07848', '#5a7488'], mist: '#7c8a98',
      sky: ['#8296ac', '#121821'], ambient: ['#8ea0b8', 0.84], moon: ['#d8e6fc', 1], far: '#1a212b',
    }),
    dark: 0.88,
    mist: { ...IN, density: 0.03, height: 1.8, haze: 0.006, patchy: 0.5 },
    cloth: [0.42, 0.2, 0.12], // russet, eaten through
  },
  // The vault in Big Cypress Swamp: marsh light through standing water, wet moss, a telephone's dead wire.
  voice_in_the_tomb: {
    look: look({
      grade: ['#040a0a', '#163c38', '#a68a48', '#fff2c0'], native: 0.78, accents: ['#a8a03a', '#6a5238'], mist: '#74805a',
      sky: ['#7e8a66', '#121710'], ambient: ['#98a094', 1.5], moon: ['#dce8b8', 1], far: '#1a2016',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.06, height: 1.5, haze: 0.005, patchy: 0.7 },
    cloth: [0.3, 0.32, 0.2], // a pall gone to mildew
  },
  // Sentinel Hill's crown: bonfires under a sky torn open, the stones wet with rain.
  dunwich_horror: {
    look: look({
      grade: ['#070b14', '#22304c', '#a08868', '#ffe4b0'], native: 0.76, accents: ['#d06a28', '#5c6c88'], mist: '#7c7484',
      sky: ['#b0704a', '#1a1b24'], ambient: ['#8e92a8', 0.9], moon: ['#d8dcf0', 0.62], far: '#26222e', glow: 1.3,
    }),
    dark: 0.88,
    mist: { density: 0.035, height: 1.2, haze: 0.003, moon: 0.45, patchy: 0.75, wind: [0.9, 0.3] },
    cloth: [0.42, 0.3, 0.18], // trodden straw and earth
  },
  // The Whateleys' upper floor, its partitions torn out: lantern amber on hay and hide, cold blue where the boards are gone.
  wilbur_whateley: {
    look: look({
      grade: ['#0d0906', '#48321c', '#b0884c', '#ffe8b4'], native: 0.74, accents: ['#c07c30', '#54708c'], mist: '#8c7458',
      sky: ['#a08260', '#1c1610'], ambient: ['#8894a8', 1.2], moon: ['#c8d8f4', 1], far: '#241d18',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.035, height: 1.4, haze: 0.0055, patchy: 0.6 },
    cloth: [0.44, 0.27, 0.15], // homespun
  },
  // Ephraim Waite's study: port wine, brass and tooled leather, the sea's grey in the tall panes.
  ephraim_waite: {
    look: look({
      grade: ['#0c0608', '#4c2426', '#a87c64', '#ffe8c4'], native: 0.74, accents: ['#c88a3a', '#4c7078'], mist: '#7c6c6c',
      sky: ['#8c8c92', '#1a1416'], ambient: ['#94949c', 0.8], moon: ['#c4dce4', 1], far: '#241a1c',
    }),
    dark: 0.88,
    mist: { ...IN, density: 0.03, height: 1.2, haze: 0.0045, patchy: 0.5 },
    cloth: [0.16, 0.34, 0.32], // the harbour's green
  },
  // The pit under Pawtuxet: a well's throat, daylight-pale at the top of it and nothing at the bottom.
  curwen_pit_thing: {
    look: look({
      grade: ['#050a08', '#20382e', '#8a9c70', '#f6f6dc'], native: 0.72, accents: ['#8c7a40', '#506c68'], mist: '#78867c',
      sky: ['#8a988c', '#141816'], ambient: ['#929e98', 0.76], moon: ['#dce8e4', 1], far: '#1c2220',
    }),
    dark: 0.90,
    mist: { ...IN, density: 0.05, height: 1.6, haze: 0.005, patchy: 0.7 },
    cloth: [0.32, 0.27, 0.21], // sacking
  },
  // Curwen's laboratory: salts burning blue in their lekythoi, candles gone to amber.
  joseph_curwen: {
    look: look({
      grade: ['#040a12', '#173a5c', '#a08c70', '#ffe8c0'], native: 0.76, accents: ['#c8883c', '#3e7cb0'], mist: '#6c809a',
      sky: ['#7890b0', '#10161f'], ambient: ['#8498b8', 0.82], moon: ['#c0d8f8', 1], far: '#18202c',
    }),
    dark: 0.88,
    mist: { ...IN, density: 0.045, height: 1.1, haze: 0.005, patchy: 0.65 },
  },
  // The steeple of the Starry Wisdom: soot, tarnished gilt, blades of night between the louvres.
  haunter_of_the_dark: {
    look: look({
      grade: ['#05060c', '#1e2440', '#988468', '#fff0c4'], native: 0.72, accents: ['#c09038', '#4c5870'], mist: '#6c7080',
      sky: ['#7e88a4', '#0e0f15'], ambient: ['#8c94a8', 0.74], moon: ['#ccd8f4', 1], far: '#16181f',
    }),
    dark: 0.90,
    mist: { ...IN, density: 0.035, height: 1.6, haze: 0.006, patchy: 0.6 },
    cloth: [0.24, 0.26, 0.3], // soot
  },
  // The shunned house's cellar: fungus light, sickly yellow on nitre and wet brick.
  shunned_house_entity: {
    look: look({
      grade: ['#090806', '#3a3420', '#9a8c54', '#fbf6b8'], native: 0.72, accents: ['#b0a838', '#7c4c3a'], mist: '#8a8458',
      sky: ['#94906a', '#191710'], ambient: ['#a09c84', 1.2], moon: ['#ece8bc', 1], far: '#222018',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.048, height: 1.2, haze: 0.0055, patchy: 0.8 },
    cloth: [0.36, 0.34, 0.18], // mildew
  },
  // Lilith's shrine under Red Hook: brazier red on wet brick and gilding.
  lilith: {
    look: look({
      grade: ['#0e0504', '#5c1e14', '#b8704a', '#ffe0a0'], native: 0.76, accents: ['#e08030', '#3c6470'], mist: '#8c4e38',
      sky: ['#a86040', '#1f100c'], ambient: ['#8c8a90', 1.17], moon: ['#ffd0a0', 1], far: '#2a1814',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.05, height: 1.2, haze: 0.005, patchy: 0.7 },
  },
  // The Terrible Old Man's room: lamplight through a hundred bottles, tarred oak, salt.
  terrible_old_man: {
    look: look({
      grade: ['#0a0a07', '#3a4022', '#b0904c', '#fff0b4'], native: 0.78, accents: ['#8ca43c', '#c87c34'], mist: '#807c5a',
      sky: ['#8a907c', '#181812'], ambient: ['#929c98', 1.23], moon: ['#d0e0dc', 1], far: '#20211b',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.03, height: 1.2, haze: 0.005, patchy: 0.6 },
  },
  // Akeley's study: the hearth on pine panel, and what is not the moon at the panes.
  whisperer: {
    look: look({
      grade: ['#0b0807', '#40301f', '#a08a62', '#ffeec8'], native: 0.76, accents: ['#d07c30', '#5c8494'], mist: '#807c74',
      sky: ['#8ca4a8', '#17171a'], ambient: ['#90a0ac', 0.82], moon: ['#c8e0ec', 1], far: '#20201f',
    }),
    dark: 0.88,
    mist: { ...IN, density: 0.035, height: 1.1, haze: 0.005, patchy: 0.6 },
  },
  // Zann's garret in the Rue d'Auseil: one candle, a viol, and a window with nothing in it.
  zann_window_thing: {
    look: look({
      grade: ['#07070c', '#2c3044', '#a48c70', '#ffeccc'], native: 0.74, accents: ['#d08c38', '#546894'], mist: '#74748a',
      sky: ['#7c84a4', '#0c0c14'], ambient: ['#8c90a8', 1.17], moon: ['#c8d4f8', 1], far: '#181822',
    }),
    dark: 0.56,
    mist: { ...IN, density: 0.035, height: 1.7, haze: 0.0055, patchy: 0.8, wind: [0.6, 0.35] },
    cloth: [0.2, 0.25, 0.4], // midnight blue
  },
};
