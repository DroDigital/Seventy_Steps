/**
 * What the greater dungeons of the waking world sound of: Sentinel Hill, the drowned city, Curwen's catacombs, the church on Federal Hill,
 * Akeley's farm and the mine under it, the city of the Old Ones, the Great Race's archives (docs/PLACE_SOUND.md). Data only.
 */

import type { PlaceZone, StageSound } from '../placeSound';
import { chain, cloth, here, inRoom, lantern, piece, rope, well } from './forms';

export const WAKING: Readonly<Record<string, readonly PlaceZone[]>> = {
  // The hill had no sound of its own at all: now its winds, its whippoorwills, and the "loud crackings and rumblings from the ground below".
  sentinel_hill: [
    {
      bed: { id: 'sentinel_hill/hill' },
      matter: 'earth',
      things: [
        well('circle', 0.7),
        { id: 'shared/branch_creak', at: [inRoom('hollow', -5.2, -5, 6), inRoom('hollow', 5.4, 4.8, 6), inRoom('standing', -4.8, 5.6, 6), inRoom('standing', 5, -5.4, 6)], range: 18, every: [7, 20], gain: 0.5 },
      ],
      spots: [
        { id: 'sentinel_hill/cracking', every: [60, 140], gain: 0.75, lowpass: 900, away: [10, 20], when: 'living' },
        { id: 'shared/whippoorwills', every: [55, 130], gain: 0.5, lowpass: 3600, away: [18, 28] },
      ],
      haunts: [{ id: 'sentinel_hill/passing', way: 'past', every: [110, 230], gain: 0.9, lowpass: 1500, when: 'living' }],
    },
    {
      rooms: ['ledge', 'lookout', 'stones', 'ascent', 'crown', 'sheer'],
      bed: { id: 'sentinel_hill/crown' },
      matter: 'stone',
      things: [{ id: 'shared/branch_creak', at: [inRoom('ledge', -5.2, -5, 6), inRoom('ledge', 5.4, 4.8, 6), inRoom('stones', -4.8, 5.6, 6), inRoom('crown', 5.4, 4.8, 6), inRoom('crown', -5.2, -5, 6)], range: 18, every: [7, 20], gain: 0.55 }],
      spots: [
        { id: 'sentinel_hill/cracking', every: [45, 110], gain: 0.85, lowpass: 1200, away: [8, 18], when: 'living' },
        { id: 'shared/whippoorwills', every: [70, 160], gain: 0.45, lowpass: 2600, away: [22, 30] },
      ],
      haunts: [{ id: 'sentinel_hill/passing', way: 'past', every: [100, 220], gain: 0.8, lowpass: 1100, when: 'living' }],
    },
  ],

  yhanthlei: [
    {
      bed: { id: 'yhanthlei/halls', gain: 1.25 },
      matter: 'water',
      things: [
        { id: 'shared/bubbles', at: [inRoom('drowned', -4, 3, 0), inRoom('drowned', 4, -3, 0), inRoom('cells', 0, 3, 0), inRoom('causeway', 0, -3, 0), inRoom('mouth', 0, 3, 0)], range: 12, gain: 0.45 },
        { id: 'yhanthlei/eggs', at: [inRoom('nursery', 7, 0, 1.6), inRoom('nursery', -7, 0, 1.6), inRoom('nursery', 0, 7, 1.6)], range: 13, gain: 0.55 },
        { id: 'yhanthlei/current', at: inRoom('span', 0, 0, -6), range: 24, gain: 0.7 },
        { id: 'yhanthlei/grating', at: [inRoom('sluice', 0, 6, 1.5), inRoom('sluice', 0, -5, 1.5)], range: 16, every: [12, 32], gain: 0.55 },
      ],
      spots: [
        { id: 'yhanthlei/song', every: [80, 180], gain: 0.55, lowpass: 900, away: [18, 26], when: 'living' },
        { id: 'yhanthlei/grating', every: [60, 150], gain: 0.4, lowpass: 900 },
      ],
      haunts: [
        { id: 'yhanthlei/swimmer', way: 'over', every: [90, 200], gain: 0.9, lowpass: 1000 },
        { id: 'yhanthlei/swimmer', way: 'past', every: [120, 260], gain: 0.8, lowpass: 700 },
      ],
    },
    {
      rooms: ['cells_deep', 'oubliette', 'undertow'],
      bed: { id: 'yhanthlei/deep' },
      matter: 'stone',
      things: [{ id: 'shared/bubbles', at: [inRoom('oubliette', -4, 4, -2), inRoom('oubliette', 4, -4, -2)], range: 12, gain: 0.4 }],
      spots: [{ id: 'yhanthlei/song', every: [55, 130], gain: 0.7, lowpass: 1200, away: [14, 24], when: 'living' }],
      haunts: [{ id: 'yhanthlei/swimmer', way: 'up', every: [90, 200], gain: 1, lowpass: 800 }],
    },
  ],

  // Curwen's wells: "a dull wail, a doom-dragged whine", heard before the pits are seen.
  curwen_catacombs: [
    {
      bed: { id: 'curwen_catacombs/vaults' },
      matter: 'stone',
      things: [
        well('cistern'),
        { id: 'shared/bottle_clink', at: piece('lb_bottle_table', 1.2), range: 11, every: [4, 11], gain: 0.4, pitch: [0.9, 1.3] },
        { id: 'curwen_catacombs/jar', at: [inRoom('saltes', 1.7, -4, 1.6), inRoom('saltes', -1.7, 1, 1.6), inRoom('saltes', 1.7, 5, 1.6)], range: 10, every: [9, 24], gain: 0.5, when: 'living' },
        { id: 'shared/draught', at: [inRoom('vestibule', 0, 5, 2), inRoom('passage', 0, 5, 2)], range: 13, gain: 0.45 },
      ],
      spots: [
        { id: 'curwen_catacombs/whine', every: [80, 190], gain: 0.4, lowpass: 800, away: [20, 28] },
        { id: 'shared/grit', every: [40, 100], gain: 0.4 },
      ],
      haunts: [{ id: 'curwen_catacombs/chant', way: 'past', every: [130, 280], gain: 0.7, lowpass: 700, when: 'living' }],
    },
    {
      rooms: ['pens', 'catacomb', 'charnel', 'crypt'],
      bed: { id: 'curwen_catacombs/pens', gain: 1.3 },
      matter: 'iron',
      things: [
        { id: 'shared/chain_clink', at: [inRoom('pens', 1.8, -4, 1.4), inRoom('pens', -1.8, 0, 1.4), inRoom('pens', 1.8, 4, 1.4)], range: 13, every: [9, 26], gain: 0.55 },
      ],
      spots: [{ id: 'curwen_catacombs/whine', every: [35, 85], gain: 0.6, lowpass: 1500, away: [14, 22] }],
      haunts: [{ id: 'shared/rats', way: 'wall', every: [110, 240], gain: 0.5, lowpass: 3200 }],
    },
  ],

  starry_wisdom: [
    {
      bed: { id: 'starry_wisdom/church' },
      matter: 'timber',
      things: [
        chain([inRoom('nave', 0, -3.5, 4.4), inRoom('nave', 0, 3.5, 4.4)], [12, 34]),
        { id: 'shared/louvres', at: [inRoom('aisle', 7.3, 0, 4), inRoom('aisle', -7.3, -1, 4), inRoom('chapel', 7.3, 3, 4), inRoom('chapel', -7.3, 0, 4), inRoom('cloister', 1.9, -4.7, 4), inRoom('cloister', -1.9, -1, 4)], range: 17, every: [7, 20], gain: 0.45, pitch: [0.88, 1.1] },
        { id: 'shared/draught', at: [inRoom('aisle', 7.3, 0, 4), inRoom('chapel', -7.3, 0, 4)], range: 13, gain: 0.45 },
        { id: 'library/page', at: inRoom('vestry', 1.6, 2, 1.8), range: 9, every: [40, 100], gain: 0.4 },
        cloth(inRoom('sacristy', 1.7, -2, 1.4), [9, 24], 0.4),
      ],
      spots: [{ id: 'starry_wisdom/stir', every: [70, 170], gain: 0.6, lowpass: 700, away: [12, 18], when: 'living' }],
      haunts: [{ id: 'starry_wisdom/wings', way: 'over', every: [130, 280], gain: 0.6, lowpass: 800, when: 'living' }],
    },
    {
      rooms: ['crypt_stair', 'undercroft', 'catacomb'],
      bed: { id: 'starry_wisdom/crypt' },
      matter: 'stone',
      spots: [
        { id: 'the_hound/lid', every: [100, 220], gain: 0.4, lowpass: 1500 },
        { id: 'shared/grit', every: [35, 90], gain: 0.45 },
      ],
      haunts: [{ id: 'shared/rats', way: 'wall', every: [100, 220], gain: 0.5, lowpass: 3000 }],
    },
    {
      rooms: ['organ', 'loft', 'gallery', 'balcony', 'choir', 'belfry', 'spire', 'tower'],
      bed: { id: 'starry_wisdom/heights', gain: 0.8 },
      matter: 'timber',
      things: [
        { id: 'starry_wisdom/organ', at: piece('sw_organ', 3), range: 24, every: [16, 46], gain: 0.55, pitch: [0.8, 1.12] },
        rope([inRoom('belfry', -1.2, 0.9, 4), inRoom('belfry', 0, 0.9, 4), inRoom('belfry', 1.2, 0.9, 4)], [6, 16]),
        { id: 'shared/louvres', at: [inRoom('gallery', 1.9, -4.7, 4), inRoom('gallery', -1.9, -4.7, 4)], range: 16, every: [8, 22], gain: 0.5, pitch: [0.88, 1.1] },
      ],
      spots: [{ id: 'starry_wisdom/stir', every: [40, 100], gain: 0.75, lowpass: 1200, away: [9, 14], when: 'living' }],
      haunts: [{ id: 'starry_wisdom/wings', way: 'over', every: [80, 180], gain: 0.8, lowpass: 1500, when: 'living' }],
    },
  ],

  // Akeley's farm: the dogs that bark at what comes in the night, and the claws on the roof. Under it, the Outer Ones' engines.
  akeley: [
    {
      rooms: ['porch', 'parlour', 'kitchen', 'barn', 'cellar', 'root_cellar'],
      bed: { id: 'akeley/house' },
      matter: 'timber',
      things: [
        { id: 'shared/pans_clink', at: inRoom('kitchen', 0, 2.5, 4.4), range: 14, every: [9, 26], gain: 0.45, pitch: [0.92, 1.1] },
        { id: 'shared/pulley', at: inRoom('barn', 0, 1, 3.4), range: 15, every: [10, 28], gain: 0.5 },
        lantern([inRoom('parlour', 0, 0, 4.4), inRoom('barn', 2.5, -3, 4.2)], [14, 38], 0.45),
      ],
      spots: [
        { id: 'akeley/dogs', every: [100, 220], gain: 0.6, lowpass: 1900, away: [20, 28], when: 'living' },
        { id: 'shared/wood_creak', every: [28, 70], gain: 0.42, lowpass: 2800 },
      ],
      haunts: [
        { id: 'akeley/claws', way: 'over', every: [100, 220], gain: 0.65, lowpass: 1500, when: 'living', steps: { n: [4, 8], gap: [0.5, 0.75] } },
        { id: 'akeley/wings', way: 'over', every: [140, 300], gain: 0.7, lowpass: 1600, when: 'living' },
      ],
    },
    {
      bed: { id: 'akeley/mine', gain: 1.6 },
      matter: 'grit',
      things: [
        { id: 'akeley/wheel', at: inRoom('outpost', 0, 0, 4), range: 20, gain: 0.65 },
        { id: 'akeley/machine', at: piece('ak_machine', 1.4), range: 17, gain: 0.6 },
        { id: 'akeley/cylinders', at: [inRoom('vault', 7.2, 0.8, 1.6), inRoom('vault', -7.2, -0.8, 1.6), inRoom('cylinders', 7.2, 0.8, 1.6)], range: 15, gain: 0.6 },
        { id: 'shared/cable_hum', at: [inRoom('tunnel', 0, 0, 5), inRoom('gallery', 0, 0, 5), inRoom('span', 0, 0, 5), inRoom('hangar', 0, 5, 5)], range: 13, gain: 0.4 },
        { id: 'shared/chasm_air', at: inRoom('span', 0, 0, -6), range: 20, gain: 0.5 },
        { id: 'akeley/pods', at: [inRoom('hangar', 0, -6, 4.6), inRoom('hangar', 0, -3, 4.6), inRoom('hangar', 0, 0, 4.6), inRoom('hangar', 0, 3, 4.6), inRoom('hangar', 0, 6, 4.6)], range: 14, every: [6, 16], gain: 0.55 },
        well('outpost', 0.4),
      ],
      spots: [
        { id: 'shared/spark', every: [40, 100], gain: 0.35, lowpass: 5000 },
        { id: 'shared/grit', every: [30, 80], gain: 0.45 },
      ],
      haunts: [{ id: 'akeley/wings', way: 'past', every: [100, 220], gain: 0.8, lowpass: 2200, when: 'living' }],
    },
  ],

  // "The terrible antarctic wind, whose cadences sometimes held vague suggestions of a wild and half-sentient musical piping."
  elder_city: [
    {
      bed: { id: 'elder_city/city' },
      matter: 'ice',
      things: [{ id: 'shared/draught', at: [inRoom('arcade', 0, 4, 3), inRoom('frieze', 0, -4, 3), inRoom('spire', 0, 5, 4)], range: 14, gain: 0.45 }],
      spots: [
        { id: 'elder_city/ice_fall', every: [80, 180], gain: 0.6, lowpass: 1800, away: [18, 28] },
        { id: 'elder_city/piping', every: [110, 240], gain: 0.4, lowpass: 1500, away: [22, 30], when: 'living' },
      ],
    },
    {
      rooms: ['deep_stair', 'hatchery', 'tunnels', 'warren', 'gallery', 'span'],
      bed: { id: 'elder_city/below' },
      matter: 'stone',
      things: [
        { id: 'elder_city/gulf', at: inRoom('span', 0, 0, -6), range: 24, gain: 0.7 },
        { id: 'shared/draught', at: [inRoom('tunnels', 0, 5, 2), inRoom('warren', 0, 5, 2)], range: 14, gain: 0.5 },
      ],
      spots: [
        { id: 'elder_city/piping', every: [60, 140], gain: 0.55, lowpass: 2200, away: [18, 26], when: 'living' },
        { id: 'shared/grit', every: [40, 100], gain: 0.4 },
      ],
      haunts: [{ id: 'elder_city/slide', way: 'past', every: [90, 200], gain: 0.9, lowpass: 900, when: 'living' }],
    },
  ],

  // The Great Race's archives: "singular whistling noises" out of the sealed abysses, and the wind that comes up the burst trap-door.
  archives: [
    {
      bed: { id: 'archives/archives' },
      matter: 'stone',
      things: [{ id: 'archives/resonance', at: [inRoom('machines', 7, 0, 1.6), inRoom('earth_race', 7, 0, 1.6)], range: 14, gain: 0.45 }],
      spots: [
        { id: 'archives/whistle', every: [130, 280], gain: 0.4, lowpass: 900, away: [22, 30], when: 'living' },
        { id: 'shared/grit', every: [45, 110], gain: 0.4 },
      ],
      haunts: [{ id: 'archives/gust', way: 'past', every: [150, 320], gain: 0.6, lowpass: 900, when: 'living' }],
    },
    {
      rooms: ['trapdoor', 'shaft', 'basalt', 'down', 'deep', 'sill'],
      bed: { id: 'archives/deep' },
      matter: 'stone',
      things: [
        { id: 'archives/updraught', at: inRoom('trapdoor', 0, 0, 0.8), range: 24, gain: 0.8 },
        { id: 'shared/draught', at: [inRoom('deep', 0, 0, 0.2), inRoom('sill', 0, 5, 0.2)], range: 14, gain: 0.5 },
      ],
      spots: [{ id: 'archives/whistle', every: [55, 130], gain: 0.6, lowpass: 1800, away: [16, 24], when: 'living' }],
      haunts: [{ id: 'archives/gust', way: 'up', every: [90, 200], gain: 0.8, lowpass: 1400, when: 'living' }],
    },
  ],
};

export const WAKING_HALLS: Readonly<Record<string, StageSound>> = {
  dunwich_horror: {
    bed: { id: 'dunwich_horror/air' },
    roused: { id: 'dunwich_horror/roused' },
    wake: 'dunwich_horror/wake',
    end: 'dunwich_horror/end',
    matter: 'earth',
    also: 'stone',
    things: [
      { id: 'dunwich_horror/pyre', at: piece('wa_sen_pyre', 1.2), range: 32, gain: 0.8 },
      { id: 'dunwich_horror/embers', at: piece('wa_sen_embers', 0.4), range: 15, gain: 0.5 },
    ],
    spots: [
      { id: 'sentinel_hill/cracking', every: [35, 90], gain: 0.8, lowpass: 1300, away: [8, 18], when: 'calm' },
      { id: 'shared/whippoorwills', every: [40, 100], gain: 0.45, lowpass: 3000, away: [20, 28] },
    ],
  },
  father_dagon: {
    bed: { id: 'father_dagon/air', gain: 1.3 },
    roused: { id: 'father_dagon/roused' },
    wake: 'father_dagon/wake',
    end: 'father_dagon/end',
    matter: 'water',
    also: 'stone',
    things: [
      { id: 'father_dagon/drain', at: piece('sw_pipe_big', 1.2), range: 24, gain: 0.55 },
      { id: 'yhanthlei/grating', at: [here(-10.9, 18.9, 2), here(10.9, 18.9, 2)], range: 24, every: [10, 28], gain: 0.5 },
      { id: 'shared/bubbles', at: [here(-6, -8, 0), here(8, 4, 0), here(-10, 10, 0)], range: 15, gain: 0.5 },
    ],
    spots: [{ id: 'yhanthlei/song', every: [60, 140], gain: 0.6, lowpass: 1100, away: [20, 28], when: 'calm' }],
  },
  // The first pit has its own horror, and no script: it is roused by its wounds.
  curwen_pit_thing: {
    bed: { id: 'curwen_pit_thing/air' },
    roused: { id: 'curwen_pit_thing/roused' },
    wake: 'curwen_pit_thing/wake',
    end: 'curwen_pit_thing/end',
    matter: 'iron',
    also: 'chain',
    things: [rope(here(-4.7, 6.8, 1.6), [10, 28]), { id: 'shared/chain_clink', at: [here(7, 3, 1.4), here(-7, -3, 1.4)], range: 13, every: [9, 26], gain: 0.5 }],
    spots: [{ id: 'curwen_catacombs/whine', every: [22, 55], gain: 0.7, lowpass: 2200, away: [6, 10], when: 'living' }],
  },
  joseph_curwen: {
    bed: { id: 'joseph_curwen/air' },
    roused: { id: 'joseph_curwen/roused' },
    wake: 'joseph_curwen/wake',
    end: 'joseph_curwen/end',
    matter: 'stone',
    also: 'glass',
    things: [
      { id: 'joseph_curwen/kylix', at: here(20.2, 5.5, 1.4), range: 18, gain: 0.55, when: 'living' },
      chain([here(20.1, 3.1, 3.8), here(20.1, 7.9, 3.8), here(18.3, 5.5, 3.8)], [7, 20]),
      { id: 'shared/well_air', at: here(17, 17, 0.4), range: 17, gain: 0.7 },
    ],
    spots: [{ id: 'curwen_catacombs/whine', every: [60, 150], gain: 0.5, lowpass: 900, away: [18, 26], when: 'calm' }],
  },
  haunter_of_the_dark: {
    bed: { id: 'haunter_of_the_dark/air' },
    roused: { id: 'haunter_of_the_dark/roused' },
    wake: 'haunter_of_the_dark/wake',
    end: 'haunter_of_the_dark/end',
    matter: 'timber',
    also: 'glass',
    things: [
      { id: 'haunter_of_the_dark/stone', at: here(0, 14.9, 1.6), range: 24, gain: 0.6, when: 'living' },
      { id: 'haunter_of_the_dark/bell', at: here(0, 3.45, 4.2), range: 34, every: [18, 48], gain: 0.6, pitch: [0.92, 1.04] },
      { id: 'shared/louvres', at: [here(23, 6, 4), here(-23, -6, 4), here(8, 23, 4), here(-8, -23, 4)], range: 26, every: [7, 20], gain: 0.5, pitch: [0.85, 1.08] },
    ],
  },
  whisperer: {
    bed: { id: 'whisperer/air' },
    roused: { id: 'whisperer/roused' },
    wake: 'whisperer/wake',
    end: 'whisperer/end',
    matter: 'timber',
    also: 'glass',
    things: [
      { id: 'whisperer/wall', at: [here(-9, 23.2, 2.6), here(0, 23.2, 2.6), here(9, 23.2, 2.6)], range: 26, gain: 0.6, when: 'living' },
      { id: 'whisperer/gramophone', at: piece('og_gramophone', 1.2), range: 17, gain: 0.5 },
      { id: 'shared/spark', at: [here(-6, 23.2, 3), here(5, 23.2, 2), here(11, 23.2, 4)], range: 22, every: [8, 24], gain: 0.4, when: 'living' },
    ],
    spots: [{ id: 'akeley/dogs', every: [100, 220], gain: 0.45, lowpass: 1200, away: [20, 28], when: 'calm' }],
  },
  shoggoth: {
    bed: { id: 'shoggoth/air' },
    roused: { id: 'shoggoth/roused' },
    wake: 'shoggoth/wake',
    end: 'shoggoth/end',
    matter: 'ice',
    also: 'stone',
    things: [
      { id: 'shoggoth/tunnel', at: piece('kc_gate_rock', 2), range: 36, gain: 0.8 },
      { id: 'shared/mire', at: [here(8, 1.5, 0), here(15, -8, 0)], range: 17, gain: 0.55 },
    ],
    spots: [
      { id: 'elder_city/piping', every: [45, 110], gain: 0.6, lowpass: 2600, away: [16, 24], when: 'calm' },
      { id: 'elder_city/slide', every: [70, 160], gain: 0.7, lowpass: 900, away: [14, 20], when: 'calm' },
    ],
  },
  flying_polyp: {
    bed: { id: 'flying_polyp/air' },
    roused: { id: 'flying_polyp/roused' },
    wake: 'flying_polyp/wake',
    end: 'flying_polyp/end',
    matter: 'stone',
    also: 'iron',
    things: [
      { id: 'flying_polyp/seams', at: here(0, 13.8, 0.4), range: 26, gain: 0.7 },
      { id: 'flying_polyp/trapdoor', at: piece('ar_trap', 0.2), range: 28, every: [8, 24], gain: 0.6, when: 'living', pitch: [0.86, 1.08] },
      { id: 'flying_polyp/resonator', at: piece('uv_armillary', 2.4), range: 26, every: [14, 38], gain: 0.5 },
    ],
    spots: [{ id: 'archives/whistle', every: [40, 100], gain: 0.55, lowpass: 2400, away: [16, 24], when: 'calm' }],
  },
};
