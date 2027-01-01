/**
 * The looks of the open horrors' courts (2026-12-25, asked: "review every boss arena and boss room, and make them look significantly
 * better"): each was seen in its realm's one colour through a pale mist that hid its ground, its house and its sky. As a boss's hall has
 * (data/hallLooks.ts), each court now has a look of its own in place of its realm's, eased to as the camera crosses its wall
 * (render/courtMist.ts, render/realmLook.ts): its grade and its two accents, its sky, its moon, what the far land is drawn in; how much of
 * the night's dark lies on it (`dark`: a fight has to be read); and its mist's colour and how much of the moon that takes (`moon`; how
 * thick it lies is data/arenaMists.ts's). The mist is dark beside what stands in it, never paler than the stone: it is seen against, not
 * through. By boss. Data only.
 */

import type { HallLook } from './hallLooks';
import { look } from './looks';

/** A court's look: a hall's, less what a hall alone has. */
export type CourtLook = Pick<HallLook, 'look' | 'dark'> & { moon?: number };

export const COURT_LOOKS: Readonly<Record<string, CourtLook>> = {
  // The Gardners' farm: ash and dead straw, so that the one colour that is no colour is the only one there.
  colour_out_of_space: {
    look: look({
      grade: ['#0a0b10', '#343842', '#96948c', '#fbf4d8'], native: 0.72, accents: ['#a8925c', '#5c6c80'], mist: '#4c5058',
      sky: ['#74787c', '#11141d'], ambient: ['#9ca4b4', 0.72], moon: ['#e4e8f0', 0.63], far: '#1b1e26',
    }),
    dark: 0.86, moon: 0.4,
  },
  // The Black Man's island in the Miskatonic: ink-blue river, bonfire amber on wet stone.
  black_man: {
    look: look({
      grade: ['#05080f', '#22344a', '#7c8c94', '#ffe8b4'], native: 0.74, accents: ['#d07c2c', '#40688c'], mist: '#33485c',
      sky: ['#587490', '#080e1a'], ambient: ['#7c94b8', 0.74], moon: ['#c4d8f4', 0.63], far: '#111b28',
    }),
    dark: 0.87, moon: 0.4,
  },
  // The de Russy house burned down: charcoal, live embers, the river's cold behind it.
  medusa_gorgon: {
    look: look({
      grade: ['#0b0808', '#3a302e', '#968878', '#ffe2ac'], native: 0.76, accents: ['#d8642a', '#5c7884'], mist: '#44424a',
      sky: ['#8c5c44', '#12131b'], ambient: ['#8c98a8', 0.74], moon: ['#dce0e8', 0.6], far: '#1a191f', glow: 1.2,
    }),
    dark: 0.83, moon: 0.4,
  },
  // Martin's Beach: a black sea, wet sand, the hotel's lamps going out one by one.
  martins_beach_horror: {
    look: look({
      grade: ['#040b12', '#1c3c4c', '#74949c', '#fff0c0'], native: 0.74, accents: ['#d8a044', '#3c7488'], mist: '#30505e',
      sky: ['#547c90', '#081019'], ambient: ['#7ca0b4', 0.74], moon: ['#c8e4f0', 0.63], far: '#122029',
    }),
    dark: 0.87, moon: 0.4,
  },
  // Orne's burying ground: slate and yew, a sexton's lanterns, open graves with a light in them.
  simon_orne: {
    look: look({
      grade: ['#080a0c', '#2c3638', '#8c9490', '#ffeec4'], native: 0.74, accents: ['#c88c3c', '#5c7868'], mist: '#3c484e',
      sky: ['#68787c', '#0d1216'], ambient: ['#8c9ca4', 0.76], moon: ['#dce8ec', 0.65], far: '#181e21',
    }),
    dark: 0.86, moon: 0.4,
  },
  // Castle Ferenczy in the storm: gunmetal, wet cobble, a chapel's red and gold panes.
  edward_hutchinson: {
    look: look({
      grade: ['#070910', '#2c3444', '#8c94a0', '#fff0d0'], native: 0.74, accents: ['#c04a30', '#5c7ca8'], mist: '#3c4658',
      sky: ['#687890', '#0b0f19'], ambient: ['#8898b8', 0.76], moon: ['#d4e4ff', 0.67], far: '#161c28', glow: 1.3,
    }),
    dark: 0.86, moon: 0.4,
  },
  // The Colossus among the pyramids: lapis night over sand still warm.
  colossus_pyramids: {
    look: look({
      grade: ['#0a0912', '#40384c', '#b49a74', '#ffecb8'], native: 0.74, accents: ['#dc9434', '#4468a8'], mist: '#6c6470',
      sky: ['#8c84a0', '#0c1230'], ambient: ['#8c98c0', 0.76], moon: ['#ece4d4', 0.67], far: '#20262f', glow: 1.3,
    }),
    dark: 0.85, moon: 0.4,
  },
  // Yig's plateau under K'n-yan's light: terracotta, turquoise, the pits' breath.
  yig: {
    look: look({
      grade: ['#0b0a0e', '#40342c', '#b08c64', '#ffe8ac'], native: 0.76, accents: ['#d87434', '#3c8ca4'], mist: '#4c5c68',
      sky: ['#5c88a8', '#0a1220'], ambient: ['#88a4c0', 0.76], moon: ['#c8dcec', 0.63], far: '#1c2430',
    }),
    dark: 0.86, moon: 0.3,
  },
  // Nug and Yeb's cavern: basalt split by running fire, blue where the fire does not come.
  nug: {
    look: look({
      grade: ['#080709', '#322c34', '#947c70', '#ffdc9c'], native: 0.78, accents: ['#ec6c24', '#446c9c'], mist: '#3c3c4c',
      sky: ['#505c80', '#0a0a12'], ambient: ['#7c8cb0', 0.76], moon: ['#a8bcdc', 0.55], far: '#181822',
    }),
    dark: 0.87, moon: 0.1,
  },
  // Ib's drowned city on the still lake: grey-green stone, a moon like old silver, marsh gold.
  bokrug: {
    look: look({
      grade: ['#070c0e', '#2c4048', '#8c9c98', '#fdf4c8'], native: 0.72, accents: ['#c0a44c', '#5c8898'], mist: '#40565c',
      sky: ['#7890a0', '#0f1722'], ambient: ['#90a4b4', 0.78], moon: ['#e8ecdc', 0.67], far: '#1a252c', glow: 1.3,
    }),
    dark: 0.85, moon: 0.45,
  },
  // The house of R'lyeh: black water, brine-green stone gone almost blue, a sour light on the edges.
  cthulhu: {
    look: look({
      grade: ['#03080c', '#183640', '#6c9094', '#f4fcbc'], native: 0.74, accents: ['#b8b83c', '#2c6474'], mist: '#243e48',
      sky: ['#5c8088', '#070d12'], ambient: ['#7ca0a8', 0.76], moon: ['#d4ecdc', 0.67], far: '#101c21', glow: 1.3,
    }),
    dark: 0.82, moon: 0.4,
  },
  // Carcosa: tattered gold, black stars, the lake with no reflection in it.
  hastur: {
    look: look({
      grade: ['#0a0806', '#443618', '#b89848', '#fff0a4'], native: 0.68, accents: ['#ecc03c', '#5c6480'], mist: '#5c5030',
      sky: ['#c49c44', '#1c1a22'], ambient: ['#9c9ca4', 0.76], moon: ['#fff0c0', 0.65], far: '#26211a', glow: 1.5,
    }),
    dark: 0.84, moon: 0.35,
  },
  // Yaddith under its suns' last light: pale metal, coral, burrowed earth.
  zkauba: {
    look: look({
      grade: ['#0c0a0c', '#3c3c40', '#a49c84', '#fff4c4'], native: 0.76, accents: ['#dc7c4c', '#80a044'], mist: '#4c4c54',
      sky: ['#a88468', '#14151e'], ambient: ['#98a0ac', 0.78], moon: ['#f8ecd0', 0.65], far: '#22222a', glow: 1.3,
    }),
    dark: 0.85, moon: 0.25,
  },
  // Hatheg-Kla's top: the eclipse's gold rim, blue snow, the cloud-sea far under.
  other_gods: {
    look: look({
      grade: ['#070a16', '#303e60', '#9ca4b0', '#fff2b4'], native: 0.72, accents: ['#ecb83c', '#6c8cc0'], mist: '#5c6884',
      sky: ['#c8a868', '#0c1228'], ambient: ['#94a8d0', 0.76], moon: ['#fff0cc', 0.53], far: '#222a42', glow: 1.6,
    }),
    dark: 0.84, moon: 0.45,
  },
  // The Black Goat's wood: bark, bone and milk, one red thing at the heart of it.
  shub_niggurath: {
    look: look({
      grade: ['#0a0605', '#3c281e', '#94785c', '#ffe4b4'], native: 0.74, accents: ['#b83c24', '#6c7c48'], mist: '#3c302c',
      sky: ['#74544c', '#0d0a0c'], ambient: ['#948c90', 0.78], moon: ['#ece0cc', 0.63], far: '#1b1514',
    }),
    dark: 0.86, moon: 0.2,
  },
  // The Ancient Ones' hall of the lattice: pearl on deep shadow, and a thread of gold.
  ancient_ones: {
    look: look({
      grade: ['#0b0c14', '#40445c', '#a8a8b0', '#fffae8'], native: 0.68, accents: ['#d8b45c', '#7c94bc'], mist: '#60667c',
      sky: ['#b0b4c4', '#1a1d2e'], ambient: ['#a8b0c4', 0.78], moon: ['#fcf8ec', 0.65], far: '#2e3244', glow: 1.3,
    }),
    dark: 0.84, moon: 0.4,
  },
  // The daemon pipers' floor: silver and soot, and a blue fire that gives no warmth.
  daemon_pipers: {
    look: look({
      grade: ['#06060a', '#282a38', '#8c8c98', '#fdf6e0'], native: 0.72, accents: ['#5c98dc', '#c89454'], mist: '#363a4c',
      sky: ['#686c88', '#08080f'], ambient: ['#8c98b8', 0.78], moon: ['#dce4fc', 0.63], far: '#15161f',
    }),
    dark: 0.85, moon: 0.2,
  },
  // The Gate and the Key: indigo, oil-gold, white where the spheres meet.
  yog_sothoth: {
    look: look({
      grade: ['#06060f', '#2c3058', '#8c90b0', '#fffae0'], native: 0.74, accents: ['#e0b85c', '#5c8cd0'], mist: '#3c4268',
      sky: ['#7480b0', '#080a1a'], ambient: ['#8c9ccc', 0.78], moon: ['#f4f0dc', 0.67], far: '#181c34', glow: 1.4,
    }),
    dark: 0.84, moon: 0.25,
  },
  // The centre of ultimate chaos: white heat at the middle, slag about it, black past that.
  azathoth: {
    look: look({
      grade: ['#070506', '#34262a', '#a08478', '#fff4d0'], native: 0.76, accents: ['#f0842c', '#6474a4'], mist: '#40343c',
      sky: ['#8c6458', '#09070d'], ambient: ['#9498ac', 0.78], moon: ['#fff0d8', 0.65], far: '#1c161c', glow: 1.5,
    }),
    dark: 0.84, moon: 0.1,
  },
  // The Crawling Chaos in his own court: black basalt, pharaoh's gold, lapis.
  nyarlathotep: {
    look: look({
      grade: ['#05060c', '#242c48', '#8c8880', '#ffecac'], native: 0.76, accents: ['#e4a830', '#345cb0'], mist: '#2c3450',
      sky: ['#5c6c9c', '#060814'], ambient: ['#8494c4', 0.78], moon: ['#ecdcb8', 0.65], far: '#131a2e', glow: 1.3,
    }),
    dark: 0.84, moon: 0.2,
  },
};
