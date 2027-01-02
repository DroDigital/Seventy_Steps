/**
 * What the places outside the waking world sound of: Tsath and N'kai, the stairs of slumber, Ulthar to Kadath, risen R'lyeh, the Mi-Go's
 * cities, the ultimate void (docs/PLACE_SOUND.md). Most of them stand under an open sky, and had no sound of their own at all. Data only.
 */

import type { PlaceZone, StageSound } from '../placeSound';
import { chain, here, inRoom, piece, well } from './forms';

const FLIGHTS = ['light_1', 'light_2'] as const;
const DEEP_FLIGHTS = ['deep_1', 'deep_2', 'deep_3', 'deep_4'] as const; // under the vault that comes apart...
const GULF_FLIGHTS = ['deep_5', 'deep_6', 'deep_7', 'deep_8', 'deep_9', 'deep_10'] as const; // ...out among the dreams...
const DARK_FLIGHTS = ['deep_11', 'deep_12', 'deep_13', 'deep_14'] as const; // ...and under the roots of the wood
/** The void on both sides of a flight of the stairs. */
const gulfs = (rooms: readonly string[]) => rooms.map((r) => inRoom(r, 0, 0, -9));

export const DEEP: Readonly<Record<string, readonly PlaceZone[]>> = {
  tsath: [
    {
      bed: { id: 'tsath/city' },
      matter: 'stone',
      things: [
        chain([inRoom('blue_gate', 0, 0, 4.1), inRoom('guardhouse', 0, 0, 4), inRoom('market', 0, -5.3, 4), inRoom('market', 0, 0, 4), inRoom('market', 0, 5.3, 4), inRoom('baths', 0, 0, 4), inRoom('temple', 0, -3, 4.2), inRoom('temple', 0, 3.5, 4.2)], [7, 20]),
        { id: 'shared/chasm_air', at: inRoom('span', 0, 0, -6), range: 24, gain: 0.6 },
      ],
      spots: [
        { id: 'tsath/gong', every: [110, 230], gain: 0.5, lowpass: 1500, away: [22, 30] },
        { id: 'shared/grit', every: [50, 120], gain: 0.35 },
      ],
      haunts: [{ id: 'tsath/beast', way: 'past', every: [120, 260], gain: 0.7, lowpass: 2200 }],
    },
    {
      rooms: ['yoth', 'yoth_steps', 'red_yoth', 'serpent_vault', 'dark_way', 'rise'],
      bed: { id: 'tsath/yoth' },
      matter: 'grit',
      things: [
        { id: 'shared/chasm_air', at: [inRoom('yoth', -4, 0, -4), inRoom('yoth', 4, 0, -4)], range: 17, gain: 0.7 },
        { id: 'shared/mire', at: inRoom('dark_way', 0, 5, 0), range: 11, gain: 0.35 },
      ],
      spots: [
        { id: 'sentinel_hill/cracking', every: [100, 220], gain: 0.5, lowpass: 700, away: [16, 24] },
        { id: 'shared/grit', every: [30, 80], gain: 0.45 },
      ],
      haunts: [{ id: 'tsath/beast', way: 'past', every: [80, 180], gain: 0.8, lowpass: 2600 }],
    },
  ],

  slumber: [
    {
      rooms: ['threshold', ...FLIGHTS],
      bed: { id: 'slumber/light' },
      matter: 'stone',
      things: [{ id: 'shared/chasm_air', at: gulfs(FLIGHTS), range: 26, gain: 0.45 }],
      spots: [{ id: 'slumber/sleeper', every: [40, 90], gain: 0.55, lowpass: 900, away: [12, 20] }],
    },
    {
      rooms: ['cavern'],
      bed: { id: 'slumber/cavern' },
      matter: 'grit',
      things: [
        { id: 'slumber/flame', at: inRoom('cavern', 0, 0, 2.5), range: 44, gain: 0.85 },
        { id: 'slumber/fissure', at: [inRoom('cavern', 12, 7.6, 1), inRoom('cavern', -12, 7.6, 1), inRoom('cavern', 12, -7.6, 1), inRoom('cavern', -12, -7.6, 1)], range: 18, gain: 0.55 },
        chain([inRoom('cavern', -9, 8, 3), inRoom('cavern', 9, 8, 3), inRoom('cavern', -9, -6, 3), inRoom('cavern', 9, -6, 3)], [6, 17]),
      ],
    },
    {
      rooms: DEEP_FLIGHTS,
      bed: { id: 'slumber/deep', gain: 1.3 },
      matter: 'stone',
      things: [{ id: 'shared/chasm_air', at: gulfs(DEEP_FLIGHTS), range: 28, gain: 0.6 }],
      spots: [
        { id: 'slumber/stones', every: [14, 34], gain: 0.75, lowpass: 2600, away: [7, 18] }, // the vault letting go of itself
        { id: 'slumber/sleeper', every: [55, 130], gain: 0.6, lowpass: 600, away: [14, 24] },
      ],
      shown: ['slumber/laughter'],
    },
    {
      rooms: ['landing_1', 'turn_1', 'span', 'turn_2', ...GULF_FLIGHTS],
      bed: { id: 'slumber/gulf', gain: 1.25 },
      matter: 'stone',
      things: [{ id: 'shared/chasm_air', at: gulfs([...GULF_FLIGHTS, 'span']), range: 28, gain: 0.45 }],
      spots: [
        { id: 'slumber/sphere', every: [22, 60], gain: 0.5, lowpass: 3200, away: [16, 28] },
        { id: 'slumber/stones', every: [45, 110], gain: 0.5, lowpass: 900, away: [20, 30] },
        { id: 'slumber/sleeper', every: [70, 150], gain: 0.6, lowpass: 600, away: [14, 24] },
      ],
      haunts: [{ id: 'slumber/gaunt', way: 'over', every: [110, 240], gain: 0.7, lowpass: 2400 }],
      shown: ['slumber/laughter'],
    },
    {
      rooms: ['landing_2', 'deeper', ...DARK_FLIGHTS],
      bed: { id: 'slumber/dark' },
      matter: 'void',
      things: [
        { id: 'shared/chasm_air', at: gulfs(DARK_FLIGHTS), range: 30, gain: 0.7 },
        { id: 'slumber/roots', at: [inRoom('deeper', 2.3, 4.3, 4.4), inRoom('deeper', -1.2, -4.5, 4.4), inRoom('deeper', -4.8, 3.7, 4.4), inRoom('deeper', 5.2, 4.1, 4.4)], range: 15, every: [6, 17], gain: 0.55 },
        { id: 'slumber/gate', at: inRoom('deeper', 0, 5, 2), range: 24, gain: 0.7 },
        { id: 'slumber/rift', at: inRoom('deeper', 0, 7.5, 9), range: 62, gain: 0.8 }, // the city far below, through the rift
      ],
      spots: [
        { id: 'slumber/far_thing', every: [60, 150], gain: 0.8, lowpass: 500, away: [18, 28] },
        { id: 'slumber/sphere', every: [50, 120], gain: 0.4, lowpass: 1800, away: [20, 30] },
      ],
      haunts: [
        { id: 'slumber/gaunt', way: 'round', every: [80, 180], gain: 0.7, lowpass: 2800 },
        { id: 'slumber/far_thing', way: 'up', every: [140, 300], gain: 0.9, lowpass: 500 },
      ],
      shown: ['slumber/laughter'],
    },
  ],

  ulthar_kadath: [
    {
      rooms: ['ulthar_gate', 'ulthar', 'cats_lane', 'elder_temple'],
      bed: { id: 'ulthar_kadath/ulthar' },
      matter: 'stone',
      things: [{ id: 'ulthar_kadath/cats', at: [inRoom('ulthar', -7.4, 3, 4), inRoom('ulthar', 7.4, -3, 4), inRoom('ulthar', 0, 7.4, 4), inRoom('cats_lane', 1.9, 3, 4), inRoom('cats_lane', -1.9, -3, 4), inRoom('ulthar_gate', 1.9, 2, 4)], range: 19, every: [10, 28], gain: 0.4, pitch: [0.88, 1.12] }],
      spots: [{ id: 'shared/wood_creak', every: [50, 120], gain: 0.35, lowpass: 2600 }],
    },
    {
      rooms: ['docks', 'wharf', 'galleys', 'dylath_leen'],
      bed: { id: 'ulthar_kadath/docks' },
      matter: 'stone',
      things: [
        { id: 'ulthar_kadath/galley', at: inRoom('wharf', 14, -3, 3), range: 28, gain: 0.7 },
        { id: 'shared/rope_creak', at: [inRoom('docks', 1.9, 0, 1.5), inRoom('galleys', 1.9, 0, 1.5)], range: 14, every: [8, 22], gain: 0.5 },
      ],
      spots: [{ id: 'ulthar_kadath/flute', every: [70, 160], gain: 0.35, lowpass: 1400, away: [22, 30] }],
    },
    {
      rooms: ['road', 'leng_climb', 'monastery'],
      bed: { id: 'ulthar_kadath/leng' },
      matter: 'grit',
      spots: [
        { id: 'ulthar_kadath/flute', every: [45, 110], gain: 0.5, lowpass: 2600, away: [18, 28], when: 'living' },
        { id: 'shared/grit', every: [35, 90], gain: 0.4 },
      ],
      haunts: [{ id: 'ulthar_kadath/shantak', way: 'over', every: [90, 200], gain: 0.8, lowpass: 2600 }],
    },
    {
      rooms: ['zin_steps', 'zin', 'gug_city', 'koth', 'koth_top', 'zin_span'],
      bed: { id: 'ulthar_kadath/zin' },
      matter: 'stone',
      things: [{ id: 'shared/chasm_air', at: inRoom('zin_span', 0, 0, -6), range: 24, gain: 0.65 }],
      spots: [{ id: 'shared/grit', every: [30, 80], gain: 0.45 }],
      haunts: [{ id: 'ulthar_kadath/gug', way: 'past', every: [70, 160], gain: 1, lowpass: 500, steps: { n: [4, 7], gap: [1.6, 2.2] } }],
    },
    {
      rooms: ['kadath_climb'],
      bed: { id: 'ulthar_kadath/kadath' },
      matter: 'snow',
      haunts: [{ id: 'ulthar_kadath/shantak', way: 'past', every: [80, 180], gain: 0.8, lowpass: 1800 }],
    },
  ],

  // R'lyeh: the walls still running with the sea, stone that shifts; and at the door, "a nasty, slopping sound down there".
  risen_rlyeh: [
    {
      bed: { id: 'risen_rlyeh/city' },
      matter: 'stone',
      things: [
        { id: 'risen_rlyeh/runnel', at: [inRoom('shore', -7.4, 0, 1.5), inRoom('sunken_court', 7.4, 0, 1.5), inRoom('angles', -5, -5, 1.5), inRoom('vestibule', 7.4, 0, 1.5), inRoom('leaning_hall', -7.4, 0, 1.5), inRoom('angled_gallery', 1.9, 0, 1.5), inRoom('angle_top', -1.9, 4, 1.5)], range: 14, gain: 0.5 },
        { id: 'shared/weed_slap', at: [inRoom('shore', -7.4, 4, 1.4), inRoom('shore', 7.4, -7, 1.4), inRoom('sunken_court', -7.4, 0, 1.4), inRoom('sunken_court', 7.4, 4, 1.4), inRoom('tide_pools', -7.4, 2, 1.4)], range: 14, every: [6, 18], gain: 0.5, pitch: [0.84, 1.1] },
        { id: 'shared/bubbles', at: [inRoom('tide_pools', -3, 3, 0), inRoom('tide_pools', 3, -3, 0)], range: 13, gain: 0.6 },
        { id: 'risen_rlyeh/slopping', at: inRoom('antechamber', 0, 7.4, 1.4), range: 24, every: [9, 24], gain: 0.7, when: 'living' },
      ],
      spots: [{ id: 'risen_rlyeh/stone_groan', every: [55, 130], gain: 0.7, lowpass: 900, away: [16, 28] }],
      haunts: [{ id: 'risen_rlyeh/stone_groan', way: 'round', every: [130, 280], gain: 0.7, lowpass: 1200 }],
    },
    {
      rooms: ['crypts', 'star_tomb', 'monolith', 'wrong', 'reliquary'],
      bed: { id: 'risen_rlyeh/depths' },
      matter: 'stone',
      things: [
        well('crypts', 0.7),
        { id: 'shared/chasm_air', at: inRoom('wrong', 0, 0, -6), range: 24, gain: 0.6 },
        { id: 'risen_rlyeh/runnel', at: [inRoom('monolith', 0, 7.4, 1.5), inRoom('star_tomb', 3, 7.4, 1.5), inRoom('reliquary', 0, 7.4, 1.5)], range: 14, gain: 0.5 },
      ],
      spots: [{ id: 'risen_rlyeh/stone_groan', every: [45, 110], gain: 0.8, lowpass: 700, away: [12, 22] }],
      haunts: [{ id: 'yhanthlei/swimmer', way: 'up', every: [120, 260], gain: 0.8, lowpass: 600 }],
    },
  ],

  migo_cities: [
    {
      bed: { id: 'migo_cities/city' },
      matter: 'earth',
      things: [
        { id: 'migo_cities/spores', at: [inRoom('fungus', -4, 3, 1.5), inRoom('fungus', 4, -3, 1.5), inRoom('spore_field', -5, 0, 1.5), inRoom('spore_field', 5, 4, 1.5), inRoom('hive', 1, 1, 0.3), inRoom('hive', -1, -4, 0.3)], range: 14, every: [6, 17], gain: 0.5, pitch: [0.8, 1.12] },
        { id: 'shared/cable_hum', at: [inRoom('fungus', 6.9, 3.9, 1.2), inRoom('black_tower', 6.9, -2.7, 1.2), inRoom('black_tower', -6.9, 0.3, 1.2)], range: 12, gain: 0.45 },
        { id: 'shared/chasm_air', at: [inRoom('pitch_bridge', 0, 0, -6), inRoom('pits', 0, 4, -5)], range: 22, gain: 0.6 },
      ],
      spots: [{ id: 'migo_cities/buzz', every: [50, 120], gain: 0.5, lowpass: 2200, away: [18, 28] }],
      haunts: [{ id: 'migo_cities/flight', way: 'over', every: [70, 160], gain: 0.8, lowpass: 3000 }],
    },
    {
      rooms: ['surgery', 'brain_rack', 'spire', 'chute', 'conduit', 'antechamber'],
      bed: { id: 'migo_cities/works' },
      matter: 'iron',
      things: [
        { id: 'migo_cities/arms', at: inRoom('surgery', 0, 0, 4.4), range: 18, gain: 0.65 },
        { id: 'shared/spark', at: [inRoom('surgery', -2.4, 0, 3), inRoom('surgery', 2.4, 0, 3)], range: 14, every: [5, 15], gain: 0.4, pitch: [0.9, 1.3] },
        { id: 'migo_cities/conduit', at: [inRoom('spire', 7.6, 2, 5.5), inRoom('spire', -7.6, 2, 5.5), inRoom('chute', -7.6, 2, 5.5), inRoom('conduit', -7.6, 2, 5.5)], range: 17, gain: 0.6 },
        { id: 'akeley/cylinders', at: [inRoom('brain_rack', 7, 0, 1.6), inRoom('brain_rack', -7, 0, 1.6), inRoom('surgery', 6.9, -5.5, 1.4), inRoom('conduit', 6.9, -2.3, 1.4)], range: 14, gain: 0.55 },
      ],
      spots: [{ id: 'migo_cities/buzz', every: [45, 110], gain: 0.45, lowpass: 1800, away: [16, 26] }],
      haunts: [{ id: 'migo_cities/flight', way: 'past', every: [90, 200], gain: 0.7, lowpass: 2200 }],
    },
  ],

  ultimate_void: [
    {
      bed: { id: 'ultimate_void/void' },
      matter: 'void',
      things: [
        { id: 'ultimate_void/slab', at: [inRoom('first_gate', 0, -4, 10), inRoom('drift', 2.7, 3.2, 7), inRoom('drift', -1.5, 4.8, 9), inRoom('span', 3.8, 4, 12), inRoom('eddies', 0, 0, 10)], range: 26, every: [8, 22], gain: 0.6, pitch: [0.78, 1.05] },
        { id: 'ultimate_void/mirror', at: [inRoom('mirrors', 7, 0, 3), inRoom('mirrors', -7, 0, 3), inRoom('mirrors', 0, 7, 3)], range: 18, every: [6, 17], gain: 0.5, pitch: [0.75, 1.2] },
        { id: 'shared/chasm_air', at: inRoom('span', 0, 0, -6), range: 24, gain: 0.5 },
      ],
      haunts: [{ id: 'ultimate_void/presence', way: 'round', every: [80, 180], gain: 0.8 }],
    },
    {
      rooms: ['antechamber', 'spheres', 'nadir', 'lattice'],
      bed: { id: 'ultimate_void/rings' },
      matter: 'crystal',
      things: [
        { id: 'ultimate_void/ring', at: [inRoom('antechamber', 0, 0, 9), inRoom('nadir', 0, 0, 9)], range: 32, gain: 0.7 },
        { id: 'ultimate_void/spheres', at: [inRoom('spheres', -3, -0.8, 7), inRoom('spheres', 4, 5.7, 7)], range: 22, gain: 0.6 },
        { id: 'ultimate_void/lattice', at: inRoom('lattice', 0, 0, 9), range: 30, gain: 0.7 },
        well('spheres', 0.4),
      ],
      haunts: [{ id: 'ultimate_void/presence', way: 'past', every: [90, 200], gain: 0.8 }],
    },
  ],
};

export const DEEP_HALLS: Readonly<Record<string, StageSound>> = {
  tsathoggua: {
    bed: { id: 'tsathoggua/air' },
    roused: { id: 'tsathoggua/roused' },
    wake: 'tsathoggua/wake',
    end: 'tsathoggua/end',
    matter: 'grit',
    also: 'flesh',
    things: [
      { id: 'tsathoggua/slime', at: [here(-5.5, 23, 1.5), here(0.4, 23, 1.5), here(6.2, 23, 1.5)], range: 28, gain: 0.6 },
      { id: 'tsathoggua/heave', at: [here(-16, 22, 0.8), here(-8, 22, 0.8), here(0, 22, 0.8), here(8, 22, 0.8), here(16, 22, 0.8), here(-11, 22, 1.6), here(9.5, 22, 1.6)], range: 28, every: [4, 12], gain: 0.55, pitch: [0.8, 1.1] },
      { id: 'shared/draught', at: piece('kc_gate_rock', 2), range: 24, gain: 0.6 },
    ],
  },
  high_priest: {
    bed: { id: 'high_priest/air' },
    roused: { id: 'high_priest/roused' },
    wake: 'high_priest/wake',
    end: 'high_priest/end',
    matter: 'stone',
    also: 'grit',
    things: [
      { id: 'shared/silk', at: [here(2.2, 0, 11), here(-2.2, 0, 11), here(0, 2.2, 11), here(0, -2.2, 11)], range: 26, every: [5, 14], gain: 0.55, pitch: [0.86, 1.1] },
      chain(here(0, 0, 12), [12, 32], 0.6),
      { id: 'shared/draught', at: [here(20, 20, 6), here(-20, 20, 6)], range: 22, gain: 0.4 },
    ],
    spots: [{ id: 'ulthar_kadath/flute', every: [45, 110], gain: 0.5, lowpass: 2000, away: [16, 24], when: 'calm' }],
  },
  great_ones: {
    bed: { id: 'great_ones/air' },
    roused: { id: 'great_ones/roused' },
    wake: 'great_ones/wake',
    end: 'great_ones/end',
    matter: 'stone',
    also: 'snow',
    things: [
      chain([here(8.6, 24, 12), here(-8.6, 24, 12)], [10, 28], 0.6),
      { id: 'other_gods/snow', at: [here(-22, 0, 4), here(22, 6, 4), here(0, 24, 4)], range: 34, every: [9, 26], gain: 0.5 },
    ],
  },
  // Mu's crypt: the mountain's fire breathes under the floor (render/yaddithGho/embers.ts), and the sea still falls on it.
  ghatanothoa: {
    bed: { id: 'ghatanothoa/air' },
    roused: { id: 'ghatanothoa/roused' },
    wake: 'ghatanothoa/wake',
    end: 'ghatanothoa/end',
    matter: 'stone',
    also: 'grit',
    things: [
      { id: 'ghatanothoa/fire', at: [here(0, 0, -2), here(-16, 14, -0.5), here(14, 13, -0.5), here(16.4, -9.6, -0.5)], range: 30, gain: 0.7 },
      { id: 'ghatanothoa/hiss', at: [here(8, 7.9, 0), here(5, 10.1, 0), here(-18.7, 18.2, 0), here(-14.6, 10.4, 0), here(16.4, -9.6, 0), here(11.2, 18.6, 0)], range: 22, every: [2.5, 8], gain: 0.42, pitch: [0.8, 1.25] },
    ],
    spots: [{ id: 'sentinel_hill/cracking', every: [35, 90], gain: 0.7, lowpass: 800, away: [14, 22], when: 'calm' }],
  },
  rhan_tegoth: {
    bed: { id: 'rhan_tegoth/air' },
    roused: { id: 'rhan_tegoth/roused' },
    wake: 'rhan_tegoth/wake',
    end: 'rhan_tegoth/end',
    matter: 'glass',
    also: 'ice',
    things: [
      { id: 'rhan_tegoth/reeds', at: [here(21.4, -1.1, 2), here(-21.4, -1.1, 2), here(17.7, 12, 2), here(-17.7, 12, 2)], range: 24, gain: 0.55 },
      { id: 'rhan_tegoth/cables', at: [here(20, 14, 10), here(-20, 14, 10), here(20, 22, 10), here(-20, 22, 10)], range: 34, every: [8, 24], gain: 0.55, pitch: [0.84, 1.08] },
      { id: 'akeley/cylinders', at: [here(-10, 23, 3), here(10, 23, 3)], range: 24, gain: 0.55 },
    ],
  },
  umr_at_tawil: {
    bed: { id: 'umr_at_tawil/air' },
    roused: { id: 'umr_at_tawil/roused' },
    wake: 'umr_at_tawil/wake',
    end: 'umr_at_tawil/end',
    matter: 'crystal',
    also: 'void',
    things: [
      { id: 'umr_at_tawil/gate', at: here(0, 26, 9), range: 46, gain: 0.7 },
      { id: 'umr_at_tawil/pulse', at: here(0, 20, 7), range: 44, every: [4, 9], gain: 0.42, when: 'calm' }, // (the pale rings that leave the gate)
      { id: 'ultimate_void/slab', at: [here(9, 6, 9), here(-11, 10, 9), here(6, -13, 9), here(-8, -9, 9)], range: 28, every: [7, 20], gain: 0.5, pitch: [0.85, 1.15] },
    ],
  },
};
