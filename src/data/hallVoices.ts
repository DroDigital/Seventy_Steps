/**
 * How each place gives a sound back (2026-12-28; docs/PLACE_SOUND.md). Until now every vault, cave and drowned hall of the game answered with
 * one long tail and one short; a book-lined foyer, a steeple thirty metres high and an oubliette differed only in how loud and how dull
 * it was. Now each has the tail its own size and stuff would give it: what every wall drinks of the lows, the middle and the highs
 * (`SOAKS`), the metres between its walls (from the layout: render/audio/hallPlan.ts), the times its first reflections come back at.
 *
 * And some places do what no plain box does, as their tale or their shape has it (`HALL_VOICES`): the steeple's bell hums to what is
 * said under it, the pit is a bottle that claps, the cliff at Martin's Beach hands the surf back, the stair of the pyramids chirps
 * as a great stair of stone does, and at the court of the daemon-sultan the answer comes swelling after the sound, as though something
 * else had made it. Numbers only; render/audio/hallImpulse.ts draws them.
 */

import type { KitTexture } from './kits';

/** The share of a sound's energy a surface takes, low (250 Hz), middle (1 kHz), high (4 kHz). */
export type Soak = readonly [low: number, mid: number, high: number];

export const SOAKS = {
  stone: [0.02, 0.03, 0.05],
  polished: [0.01, 0.015, 0.03], // marble, onyx, obsidian, glass-smooth
  brick: [0.03, 0.04, 0.07],
  rock: [0.03, 0.06, 0.09],
  boards: [0.16, 0.1, 0.1], // thin wood over air: it takes the lows
  plaster: [0.16, 0.07, 0.07],
  panel: [0.2, 0.09, 0.08],
  books: [0.22, 0.38, 0.5],
  cloth: [0.12, 0.4, 0.6],
  earth: [0.15, 0.32, 0.45],
  weed: [0.06, 0.12, 0.34], // wet stone hung with it
  growth: [0.14, 0.34, 0.55], // fungus, moss
  metal: [0.05, 0.03, 0.03],
  glass: [0.16, 0.05, 0.03],
  ice: [0.02, 0.03, 0.05],
  snow: [0.25, 0.65, 0.85],
  sand: [0.15, 0.4, 0.55],
  flesh: [0.25, 0.45, 0.6],
  water: [0.01, 0.01, 0.02],
  sky: [1, 1, 1],
} as const satisfies Record<string, Soak>;

export type SoakId = keyof typeof SOAKS;

/** What a kit's or a skin's texture is, to the ear. */
export const SOAK_OF: Readonly<Record<KitTexture, SoakId>> = {
  stone: 'stone', slab: 'stone', wood: 'boards', rot: 'boards', flesh: 'flesh', brick: 'brick', rock: 'rock', cobble: 'stone', mud: 'earth', shingle: 'boards',
  clapboard: 'boards', grass: 'earth', sand: 'sand', snow: 'snow', dirt: 'earth', gravel: 'earth', leaves: 'earth',
  plaster: 'plaster', panel: 'panel', tile: 'polished', parquet: 'boards',
  hewn: 'rock', rubble: 'rock', basalt: 'stone', octa: 'stone', elder: 'ice', frieze: 'stone', onyx: 'polished', drowned: 'weed', obsidian: 'polished', mycel: 'growth',
  paper: 'plaster', boards: 'boards', marble: 'polished', tomette: 'stone', encaustic: 'polished', mosaic: 'polished', rosette: 'ice', keyed: 'stone', wrack: 'weed', cyclops: 'stone', fungus: 'growth',
};

/** What a place does to a sound besides holding it. Times in ms, `gain` against the whole tail's own level. */
export interface Quirks {
  taps?: readonly { ms: number; gain: number; hz: number; wide?: number }[]; // the sound handed back whole, once each: a cliff, a far wall, the hills; dulled to `hz`, smeared over `wide` ms
  flutter?: { ms: number; gain: number; fall: number; hz: number }; // clapped to and fro between two faces: again every `ms`, each `fall` of the last
  chirp?: { from: number; to: number; ms: number; gain: number }; // a great stair: its steps give it back one after another, the gaps widening from `from` to `to` ms over `ms`
  bloom?: number; // the tail comes swelling, its height this many ms after the sound
  ring?: { hz: readonly number[]; seconds: number; gain: number }; // what hangs or stands there hums to it
}

/** A place's own voice over what its size and stuff give: what is said here goes before what the layout says. */
export interface HallVoice extends Quirks {
  size?: readonly [across: number, along: number, high: number];
  walls?: SoakId;
  floor?: SoakId;
  roof?: SoakId;
  fill?: number; // the furnishing: a share of the walls' surface again, that drinks as cloth and wood do (0.12 unless told)
}

/** The horrors' halls and open arenas, by horror. An open one stands under the sky within its own walls. */
export const HALL_VOICES: Readonly<Record<string, HallVoice>> = {
  // the lairs
  dr_munoz: { walls: 'plaster', roof: 'glass', ring: { hz: [2093, 3136, 4710], seconds: 0.5, gain: 0.1 } }, // iron and frosted panes overhead
  charles_le_sorcier: { flutter: { ms: 62, gain: 0.2, fall: 0.6, hz: 2600 } }, // one long barrel: its two sides clap
  the_outsider: { walls: 'polished', fill: 0.05 }, // high, bare, mirrored
  the_hound: { bloom: 70 }, // a hive of brick gathers it to the middle and lets it fall
  the_unnamable: { fill: 0.2 },
  voice_in_the_tomb: { walls: 'growth', taps: [{ ms: 92, gain: 0.35, hz: 1500, wide: 8 }] },
  shunned_house_entity: { fill: 0.16, floor: 'earth' }, // low, damp, drunk by the earth floor
  lilith: { flutter: { ms: 48, gain: 0.16, fall: 0.62, hz: 3000 }, ring: { hz: [1568, 2349, 3322], seconds: 0.7, gain: 0.06 } }, // the dome, and the nine bells
  terrible_old_man: { fill: 0.18, ring: { hz: [1175, 1480, 1976, 2637], seconds: 0.6, gain: 0.1 } }, // forty-four bottles over one's head
  wilbur_whateley: { walls: 'boards', taps: [{ ms: 210, gain: 0.2, hz: 900, wide: 30 }] }, // a gutted barn with its gable burst: Sentinel Hill hands it back
  ephraim_waite: { walls: 'books', fill: 0.22 },
  hypnos: { roof: 'polished', bloom: 120 }, // a sail of marble with all the stars on it
  zann_window_thing: { fill: 0.1, taps: [{ ms: 330, gain: 0.3, hz: 1300, wide: 40 }] }, // the window gives it back from no street
  // the waking
  keziah_mason: { fill: 0.14, taps: [{ ms: 137, gain: 0.24, hz: 1900, wide: 3 }, { ms: 353, gain: 0.16, hz: 1200, wide: 5 }] }, // an angle too many: something answers from farther than the wall
  dunwich_horror: { roof: 'sky', taps: [{ ms: 420, gain: 0.5, hz: 1300, wide: 50 }, { ms: 870, gain: 0.34, hz: 850, wide: 90 }, { ms: 1420, gain: 0.2, hz: 600, wide: 140 }] }, // the round-topped hills roll it from one to the next
  father_dagon: { roof: 'sky', walls: 'weed', floor: 'water', bloom: 90 },
  joseph_curwen: { ring: { hz: [987, 1318], seconds: 0.35, gain: 0.05 } },
  curwen_pit_thing: { size: [30, 30, 19], walls: 'rock', fill: 0.03, flutter: { ms: 110, gain: 0.5, fall: 0.74, hz: 1500 } }, // a bottle of stone: floor and neck clap
  haunter_of_the_dark: { size: [47, 47, 33], fill: 0.05, flutter: { ms: 191, gain: 0.26, fall: 0.6, hz: 2200 }, ring: { hz: [196, 233, 294, 392, 523], seconds: 2.4, gain: 0.14 } }, // the bell over it hums to the blows
  whisperer: { fill: 0.2, walls: 'panel' },
  shoggoth: { roof: 'sky', walls: 'ice', taps: [{ ms: 610, gain: 0.32, hz: 1500, wide: 60 }, { ms: 1180, gain: 0.18, hz: 900, wide: 110 }] }, // the mountains beyond the city
  flying_polyp: { size: [47, 47, 25], fill: 0.03, taps: [{ ms: 146, gain: 0.3, hz: 1700, wide: 10 }] },
  // the deep and the dream
  tsathoggua: { roof: 'sky', walls: 'polished', floor: 'flesh', bloom: 160 }, // black slime underfoot, and the abyss it came out of
  high_priest: { roof: 'polished', bloom: 240, taps: [{ ms: 136, gain: 0.2, hz: 1500, wide: 14 }] }, // the windowless monastery's dome
  great_ones: { roof: 'sky', walls: 'polished', taps: [{ ms: 760, gain: 0.22, hz: 1000, wide: 90 }] },
  ghatanothoa: { roof: 'sky', taps: [{ ms: 240, gain: 0.26, hz: 900, wide: 30 }] },
  rhan_tegoth: { roof: 'sky', walls: 'metal', ring: { hz: [622, 932, 1397], seconds: 0.8, gain: 0.09 } }, // a wall of a thousand small cylinders
  umr_at_tawil: { roof: 'sky', bloom: 380 },
  // the open arenas
  colour_out_of_space: { walls: 'stone', floor: 'earth', taps: [{ ms: 285, gain: 0.3, hz: 1100, wide: 25 }] }, // the dam's face all round; the ash drinks the rest
  black_man: { walls: 'growth', floor: 'earth', taps: [{ ms: 160, gain: 0.18, hz: 1800, wide: 40 }] }, // seventy-nine stones, each a little of it
  medusa_gorgon: { walls: 'brick', floor: 'earth', taps: [{ ms: 178, gain: 0.3, hz: 1700, wide: 12 }] }, // the house's burnt front
  martins_beach_horror: { walls: 'stone', floor: 'sand', taps: [{ ms: 182, gain: 0.46, hz: 1500, wide: 18 }] }, // the cliff
  simon_orne: { walls: 'stone', floor: 'earth', taps: [{ ms: 205, gain: 0.16, hz: 1400, wide: 30 }] },
  edward_hutchinson: { walls: 'stone', floor: 'stone', taps: [{ ms: 262, gain: 0.34, hz: 1500, wide: 16 }, { ms: 940, gain: 0.16, hz: 700, wide: 120 }] }, // his keep, then the mountains
  colossus_pyramids: { walls: 'stone', floor: 'sand', chirp: { from: 1.6, to: 3.4, ms: 150, gain: 0.5 }, taps: [{ ms: 300, gain: 0.28, hz: 1300, wide: 20 }] }, // the two giant stairs
  yig: { walls: 'earth', floor: 'earth' },
  nug: { walls: 'stone', floor: 'stone', flutter: { ms: 232, gain: 0.24, fall: 0.5, hz: 1300 } }, // two temple fronts, face to face
  bokrug: { walls: 'stone', floor: 'water', taps: [{ ms: 470, gain: 0.3, hz: 1200, wide: 30 }] }, // over still water, the sea-wall of Sarnath
  cthulhu: { walls: 'stone', floor: 'weed', bloom: 120, taps: [{ ms: 250, gain: 0.2, hz: 1000, wide: 20 }, { ms: 340, gain: 0.26, hz: 1000, wide: 20 }, { ms: 470, gain: 0.33, hz: 950, wide: 20 }] }, // walls that meet at no right angle: the answer grows before it goes
  hastur: { walls: 'polished', floor: 'polished', flutter: { ms: 27, gain: 0.3, fall: 0.8, hz: 3200 }, taps: [{ ms: 236, gain: 0.2, hz: 1500, wide: 24 }] }, // the tiers of a theatre, each step a little late
  zkauba: { walls: 'metal', floor: 'metal', ring: { hz: [440, 554, 831, 1109], seconds: 1.3, gain: 0.12 } },
  other_gods: { walls: 'snow', floor: 'snow', taps: [{ ms: 1250, gain: 0.12, hz: 500, wide: 160 }] }, // snow drinks it: the driest place there is, and one far peak
  shub_niggurath: { walls: 'flesh', floor: 'flesh', bloom: 60 },
  ancient_ones: { walls: 'polished', floor: 'polished', bloom: 260, ring: { hz: [523, 784, 1046], seconds: 1.8, gain: 0.08 } },
  daemon_pipers: { walls: 'polished', floor: 'polished', ring: { hz: [147, 175, 220, 262, 330, 392], seconds: 1.1, gain: 0.2 } }, // the wall is an organ: every blow blows it a little
  yog_sothoth: { walls: 'polished', floor: 'polished', flutter: { ms: 90, gain: 0.3, fall: 0.82, hz: 2400 } }, // past, present, future: the same sound again, and again, evenly
  azathoth: { walls: 'polished', floor: 'polished', bloom: 520 },
  nyarlathotep: { walls: 'polished', floor: 'polished', taps: [{ ms: 330, gain: 0.26, hz: 1600, wide: 16 }] },
};

/** What a whole dungeon's rooms have of their own, over their kit's stuff and their own size. */
export const DUNGEON_VOICES: Readonly<Record<string, HallVoice>> = {
  library: { fill: 0.34 }, // the books
  witch_house: { fill: 0.16 },
  yhanthlei: { fill: 0.08, bloom: 45 },
  curwen_catacombs: { fill: 0.07 },
  starry_wisdom: { fill: 0.1 },
  akeley: { fill: 0.16 },
  archives: { fill: 0.03 }, // bare basalt, and corridors made for things that slid
  slumber: { bloom: 55, fill: 0.05 },
  munoz_rooms: { fill: 0.24 },
  alchemist_cellars: { fill: 0.1 },
  outsider_crypt: { fill: 0.05 },
  hound_churchyard: { fill: 0.08 },
  swamp_tomb: { fill: 0.08 },
  shunned_cellar: { fill: 0.16 },
  red_hook_vaults: { fill: 0.09 },
  old_man_house: { fill: 0.2 },
  waite_house: { fill: 0.26 },
  sculptor_studio: { fill: 0.04 },
  rue_dauseil: { fill: 0.1 },
  risen_rlyeh: { fill: 0.04, bloom: 70, taps: [{ ms: 118, gain: 0.2, hz: 1200, wide: 12 }] }, // the leaning blocks beyond the walls
  ultimate_void: { fill: 0.02, bloom: 180 },
  migo_cities: { fill: 0.05 },
};

/** How the impulses are drawn (render/audio/hallImpulse.ts). */
export const HALL = {
  fill: 0.12,
  most: 4.6, // seconds: the longest a tail is let be (an empty vault of this size would hold a sound for twelve, and every blow of a fight would lie on the last)
  least: 0.18,
  air: [0, 0.003, 0.02] as Soak, // what the air itself takes of each metre cubed, four times its share a metre
  reflections: 3, // how many walls a first reflection may have met
  bands: [420, 2600] as const, // Hz: where low meets middle, and middle high
  slice: 6144, // samples drawn at a time...
  budget: 2, // ...for at most this many ms of a frame
  keep: 12, // the voices kept drawn, the least lately heard let go first
  open: { hall: 0.17, dark: 5200, pre: 12, bed: 0.12 }, // the row an open arena is heard by, within its ring: more than a field's, less than a vault's
  crown: 0.62, // a vault is as high, on the whole, as this share of the way from its spring to its crown
  ruined: 4.4, // metres: the broken tops of a roofless dungeon's walls
} as const;
