/**
 * What the houses, crypts and lairs of New England and Europe sound of (docs/PLACE_SOUND.md says why each has what it has, by the words of
 * its tale). The positions are the pieces' own, read out of the built rooms. Data only.
 */

import type { PlaceZone, StageSound } from '../placeSound';
import { chain, cloth, here, inRoom, lantern, paper, piece, rope, well } from './forms';

export const LAIRS: Readonly<Record<string, readonly PlaceZone[]>> = {
  // Armitage's library: the great clock in the foyer, a beat a second as its pendulum is seen to pass; the night at the broken window; the
  // watchdog out on the campus. Below, the book lift's wheel that no one stops.
  library: [
    {
      bed: { id: 'library/library' },
      matter: 'paper',
      things: [
        { id: 'library/clock', at: inRoom('foyer', -6.35, 7.1, 1.7), range: 15, beat: { s: 1 }, gain: 0.5, pitch: [0.98, 1.02] },
        { id: 'shared/window_wind', at: inRoom('reading', -4.6, 7.2, 2.4), range: 14, gain: 0.7 },
        cloth([inRoom('reading', -5.9, 7.2, 2.4), inRoom('reading', -3.25, 7.2, 2.4)], [8, 22]),
        { id: 'library/page', at: [inRoom('restricted', -3, 2, 1.2), inRoom('periodicals', 0, 0, 1.2), inRoom('reading', 2, 0, 1.2)], range: 11, every: [35, 90], gain: 0.5 },
      ],
      spots: [
        { id: 'library/watchdog', every: [120, 260], gain: 0.75, lowpass: 1100, away: [18, 26] },
        { id: 'library/book', every: [90, 220], gain: 0.55, lowpass: 2600, away: [12, 20] },
        { id: 'shared/wood_creak', every: [30, 80], gain: 0.4, lowpass: 3200 },
      ],
      haunts: [{ id: 'shared/tread_soft', way: 'past', every: [170, 340], gain: 0.55, lowpass: 2200, steps: { n: [6, 10], gap: [0.62, 0.8] } }],
    },
    {
      rooms: ['descent', 'charnel', 'sealed_stacks', 'vaults', 'archive', 'bindery', 'lift'],
      bed: { id: 'library/below' },
      matter: 'stone',
      things: [
        { id: 'library/lift_wheel', at: inRoom('lift', 2.3, 6.6, 4.7), range: 17, gain: 0.6 },
        well('archive'),
        paper([inRoom('bindery', -2, -5, 4.4), inRoom('bindery', 2, -2, 4.4), inRoom('bindery', -1, 1, 4.4), inRoom('bindery', 1, 4, 4.4)]),
        { id: 'shared/chain_clink', at: [inRoom('sealed_stacks', 1.8, 3, 1.5), inRoom('sealed_stacks', -1.8, -3, 1.5)], range: 11, every: [25, 70], gain: 0.4 },
      ],
      spots: [
        { id: 'library/book', every: [110, 240], gain: 0.45, lowpass: 1400 },
        { id: 'shared/grit', every: [40, 100], gain: 0.4 },
      ],
      haunts: [{ id: 'shared/rats', way: 'wall', every: [110, 240], gain: 0.5, lowpass: 3000 }],
    },
  ],

  // Muñoz's boarding house: his engine is heard through the floors from the front door on (dr_munoz/engine, below), and once he is dead
  // the house is only a house.
  munoz_rooms: [
    {
      bed: { id: 'munoz_rooms/house' },
      matter: 'timber',
      things: [
        { id: 'shared/pans_clink', at: inRoom('kitchen', 0, 0, 3.9), range: 13, every: [18, 50], gain: 0.45, pitch: [0.92, 1.08] },
        { id: 'shared/bell_board', at: inRoom('back_hall', 1.8, -5, 3.3), range: 13, every: [35, 90], gain: 0.4, when: 'living' },
        { id: 'munoz_rooms/ammonia_drip', at: inRoom('parlour', 3.7, 2.4, 0.2), range: 12, every: [9, 24], gain: 0.5, when: 'living' },
        lantern([inRoom('hall', 0, 0, 4), inRoom('upper_hall', 0, 0, 4)], [24, 60], 0.35),
      ],
      spots: [
        { id: 'munoz_rooms/pipe_knock', every: [50, 120], gain: 0.4, lowpass: 1500 },
        { id: 'shared/wood_creak', every: [30, 75], gain: 0.4, lowpass: 2600 },
      ],
      haunts: [{ id: 'shared/tread_boards', way: 'over', every: [120, 260], gain: 0.6, lowpass: 900, when: 'living', steps: { n: [5, 8], gap: [0.95, 1.3] } }],
    },
    {
      rooms: ['plant', 'landing', 'boiler', 'coal_room'],
      bed: { id: 'munoz_rooms/plant' },
      matter: 'iron',
      things: [
        { id: 'munoz_rooms/flywheel', at: inRoom('plant', 1.6, 0, 3.1), range: 15, gain: 0.7, when: 'living' },
        { id: 'munoz_rooms/boiler', at: inRoom('coal_room', 0, 3.9, 1), range: 18, gain: 0.8 },
        chain(inRoom('landing', 0, 0, 3.5), [20, 50], 0.4),
      ],
      spots: [{ id: 'munoz_rooms/pipe_knock', every: [22, 60], gain: 0.55 }],
    },
  ],

  alchemist_cellars: [
    {
      bed: { id: 'alchemist_cellars/vaults' },
      matter: 'stone',
      things: [
        well('cistern'),
        chain(inRoom('cistern', 0, 0, 2.75)),
        { id: 'alchemist_cellars/gibbet', at: inRoom('dungeon', 0, 0, 3.4), range: 18, every: [11, 26], gain: 0.6, pitch: [0.9, 1.06] },
        { id: 'shared/chain_clink', at: [inRoom('cells', -7.4, -2.9, 1.6), inRoom('cells', -7.4, 5.1, 1.6), inRoom('cells', -2.9, 7.4, 1.6), inRoom('cells', 5.1, 7.4, 1.6)], range: 13, every: [14, 38], gain: 0.5 },
        { id: 'shared/wood_creak', at: inRoom('gate', 0, -1, 4), range: 13, every: [20, 50], gain: 0.45 },
        cloth([inRoom('armoury', -3.5, -3, 3), inRoom('armoury', 3.5, -3, 3), inRoom('armoury', -3.5, 3, 3), inRoom('armoury', 3.5, 3, 3)], [14, 36], 0.4),
      ],
      spots: [
        { id: 'alchemist_cellars/far_door', every: [110, 230], gain: 0.7, lowpass: 700, away: [16, 24], when: 'living' },
        { id: 'shared/grit', every: [35, 90], gain: 0.4 },
      ],
      haunts: [
        { id: 'alchemist_cellars/robe', way: 'past', every: [160, 320], gain: 0.7, lowpass: 2400, when: 'living' },
        { id: 'shared/rats', way: 'wall', every: [130, 280], gain: 0.45, lowpass: 2800 },
      ],
    },
  ],

  // The Outsider's castle: the crypt has no sound of life at all; above, behind the painted door, the revel he was never asked to. Once he has
  // seen himself, no one dances.
  outsider_crypt: [
    {
      bed: { id: 'outsider_crypt/crypt', gain: 1.3 },
      matter: 'bone',
      things: [
        well('shaft'),
        chain(inRoom('nave', 0, 0, 4), [22, 55]),
      ],
      spots: [
        { id: 'shared/shake_bone', every: [110, 240], gain: 0.22, lowpass: 1800 },
        { id: 'shared/grit', every: [40, 100], gain: 0.4 },
      ],
      haunts: [
        { id: 'outsider_crypt/drag', way: 'past', every: [150, 320], gain: 0.7, lowpass: 1900, when: 'living' },
        { id: 'shared/rats', way: 'wall', every: [120, 260], gain: 0.45, lowpass: 2600 },
      ],
    },
    {
      rooms: ['gallery', 'cloister', 'antechamber', 'climb'],
      bed: { id: 'outsider_crypt/castle', gain: 0.75 },
      matter: 'stone',
      things: [
        { id: 'outsider_crypt/revel', at: inRoom('antechamber', 0, 1.9, 1.6), range: 30, gain: 0.6, when: 'living' },
        { id: 'shared/draught', at: [inRoom('gallery', 0, 0, 4), inRoom('cloister', 0, 0, 4)], range: 14, gain: 0.45 },
      ],
      spots: [{ id: 'shared/bats', every: [60, 140], gain: 0.4, lowpass: 3000 }],
    },
  ],

  // "The sinister scurrying of rats in the wormy partitions, and the creaking of hidden timbers in the centuried house."
  witch_house: [
    {
      bed: { id: 'witch_house/house' },
      matter: 'timber',
      things: [
        { id: 'shared/pans_clink', at: inRoom('kitchen', 0, 0, 4.9), range: 13, every: [16, 44], gain: 0.45, pitch: [0.88, 1.05] },
        { id: 'witch_house/angles', at: inRoom('closet', 0, 0, 1.6), range: 15, gain: 0.55 },
      ],
      spots: [
        { id: 'witch_house/timbers', every: [28, 70], gain: 0.6, lowpass: 2800 },
        { id: 'witch_house/nest', every: [70, 160], gain: 0.4, lowpass: 2600, away: [4, 8], when: 'living' },
      ],
      haunts: [
        { id: 'shared/rats', way: 'wall', every: [55, 130], gain: 0.65, lowpass: 3600 },
        { id: 'shared/tread_boards', way: 'over', every: [130, 280], gain: 0.6, lowpass: 800, when: 'living', steps: { n: [4, 9], gap: [0.7, 1] } },
      ],
    },
    {
      rooms: ['cellar', 'vault', 'cistern', 'sump', 'ratholes', 'burrow'],
      bed: { id: 'witch_house/under' },
      matter: 'earth',
      things: [
        well('cistern'),
        { id: 'witch_house/nest', at: inRoom('burrow', 0, 3, 0.2), range: 13, every: [7, 20], gain: 0.55, when: 'living' },
      ],
      spots: [{ id: 'shared/rats', every: [35, 90], gain: 0.45, lowpass: 3000, away: [6, 14] }],
      haunts: [{ id: 'shared/rats', way: 'wall', every: [50, 120], gain: 0.7, lowpass: 4200 }],
    },
  ],

  // St John's night-wind, and the baying: "the faint, distant baying as of some gigantic hound". Their museum breathes through its pipes.
  hound_churchyard: [
    {
      rooms: ['lychgate', 'tombs', 'mausoleum'],
      bed: { id: 'hound_churchyard/yard' },
      matter: 'stone',
      things: [
        lantern(inRoom('lychgate', 0, 0, 3.7), [12, 32]),
        { id: 'shared/bats', at: inRoom('mausoleum', 0.2, -0.5, 5.6), range: 15, every: [18, 50], gain: 0.5 },
      ],
      spots: [
        { id: 'hound_churchyard/baying', every: [80, 180], gain: 0.7, lowpass: 1200, away: [22, 30], when: 'living' },
        { id: 'shared/branch_creak', every: [30, 80], gain: 0.4, lowpass: 3500 },
      ],
      haunts: [{ id: 'hound_churchyard/wings', way: 'over', every: [120, 260], gain: 0.7, lowpass: 2200, when: 'living' }],
    },
    {
      bed: { id: 'hound_churchyard/catacomb' },
      matter: 'bone',
      things: [
        lantern(inRoom('robbers', -1.8, 5, 2)),
        chain(inRoom('ossuary', 0, 0, 4)),
      ],
      spots: [
        { id: 'hound_churchyard/baying', every: [110, 240], gain: 0.55, lowpass: 600, away: [20, 28], when: 'living' },
        { id: 'shared/grit', every: [35, 90], gain: 0.45 },
      ],
      haunts: [{ id: 'hound_churchyard/wings', way: 'past', every: [140, 300], gain: 0.6, lowpass: 1100, when: 'living' }],
    },
    {
      rooms: ['charnel'],
      bed: { id: 'hound_churchyard/museum' },
      matter: 'glass',
      things: [
        { id: 'hound_churchyard/pipes', at: [inRoom('charnel', -7, 0, 5.4), inRoom('charnel', 7, 0, 5.4), inRoom('charnel', 0, 7, 5.4)], range: 13, gain: 0.55 },
        cloth([inRoom('charnel', -5, 3, 3), inRoom('charnel', 5, 3, 3), inRoom('charnel', -5, -4, 3), inRoom('charnel', 5, -4, 3)], [8, 20], 0.4),
      ],
    },
  ],

  deserted_house: [
    {
      bed: { id: 'deserted_house/house' },
      matter: 'timber',
      things: [
        lantern(inRoom('porch', 0, 0, 5), [12, 34]),
        { id: 'shared/pans_clink', at: inRoom('kitchen', 0.2, 6.5, 1.3), range: 11, every: [25, 60], gain: 0.35 },
        { id: 'shared/window_wind', at: inRoom('bedroom', 0, 7.2, 2.4), range: 13, gain: 0.5 },
      ],
      spots: [
        { id: 'deserted_house/sash', every: [90, 200], gain: 0.6, lowpass: 1600, away: [12, 20], when: 'living' },
        { id: 'shared/wood_creak', every: [24, 60], gain: 0.45, lowpass: 3000 },
      ],
      haunts: [{ id: 'deserted_house/claws', way: 'over', every: [90, 200], gain: 0.7, lowpass: 1000, when: 'living', steps: { n: [3, 7], gap: [1, 1.5] } }],
    },
    {
      rooms: ['cellar_stair', 'cellar'],
      bed: { id: 'deserted_house/cellar' },
      matter: 'earth',
      spots: [
        { id: 'shared/grit', every: [30, 80], gain: 0.4 },
        { id: 'shared/wood_creak', every: [40, 100], gain: 0.4, lowpass: 1200 },
      ],
      haunts: [
        { id: 'deserted_house/claws', way: 'over', every: [110, 230], gain: 0.55, lowpass: 600, when: 'living', steps: { n: [3, 6], gap: [1, 1.5] } },
        { id: 'shared/rats', way: 'wall', every: [120, 260], gain: 0.45, lowpass: 2600 },
      ],
    },
  ],

  // Carter's telephone: the line clicks at the slab and all the way down, and at the end of it the receiver lies off its hook.
  swamp_tomb: [
    {
      rooms: ['slab', 'reeds', 'sunken_door'],
      bed: { id: 'swamp_tomb/swamp' },
      matter: 'water',
      things: [
        { id: 'swamp_tomb/line', at: inRoom('slab', 0, 2, 0.5), range: 13, every: [12, 34], gain: 0.5, when: 'living' },
        { id: 'swamp_tomb/reeds', at: [inRoom('reeds', -3.5, 0, 1), inRoom('reeds', 3.5, 0, 1), inRoom('reeds', 0, -4, 1), inRoom('reeds', 0, 4, 1)], range: 13, every: [12, 30], gain: 0.5 },
        { id: 'shared/bubbles', at: [inRoom('reeds', -4, 0, 0), inRoom('reeds', 4, 0, 0)], range: 9, gain: 0.35 },
      ],
      spots: [{ id: 'swamp_tomb/reeds', every: [40, 100], gain: 0.35, lowpass: 3000 }],
    },
    {
      bed: { id: 'swamp_tomb/tomb', gain: 0.82 },
      matter: 'stone',
      things: [
        { id: 'swamp_tomb/line', at: [inRoom('side_vault', 0, 0, 0.5), inRoom('passage', 0, 0, 0.5)], range: 12, every: [20, 55], gain: 0.4, when: 'living' },
        rope(inRoom('bone_pit', 4.4, 4.4, 3)),
        { id: 'shared/water_lap', at: [inRoom('flooded', 0, -4, 0), inRoom('flooded', 0, 4, 0)], range: 13, gain: 0.6 },
      ],
      spots: [{ id: 'shared/grit', every: [40, 100], gain: 0.4 }],
      haunts: [{ id: 'swamp_tomb/below', way: 'up', every: [130, 280], gain: 0.9, lowpass: 500, when: 'living' }],
    },
  ],

  shunned_cellar: [
    {
      bed: { id: 'shunned_cellar/house', gain: 1.6 },
      matter: 'timber',
      spots: [
        { id: 'shared/wood_creak', every: [30, 75], gain: 0.4, lowpass: 2600 },
        { id: 'shunned_cellar/sigh', every: [80, 180], gain: 0.45, lowpass: 600, when: 'living' },
      ],
      haunts: [{ id: 'shunned_cellar/breath', way: 'round', every: [120, 260], gain: 0.55, when: 'living' }],
    },
    {
      rooms: ['cellar_stair', 'nitre', 'grave'],
      bed: { id: 'shunned_cellar/cellar', gain: 2.2 },
      matter: 'earth',
      things: [
        { id: 'shunned_cellar/sigh', at: [inRoom('nitre', 1, 3, 0.1), inRoom('nitre', 1, -4, 0.1)], range: 12, every: [12, 30], gain: 0.5, when: 'living' },
        chain(inRoom('grave', 0, 1, 3.6)),
      ],
      spots: [{ id: 'shared/grit', every: [35, 90], gain: 0.4 }],
      haunts: [{ id: 'shunned_cellar/breath', way: 'round', every: [90, 200], gain: 0.6, when: 'living' }],
    },
  ],

  // Red Hook: the organ's "hideous cracked bass notes" over the dance-hall, and under it the canal with its bells.
  red_hook_vaults: [
    {
      rooms: ['dance_hall', 'bar', 'back_stair'],
      bed: { id: 'red_hook_vaults/hall' },
      matter: 'timber',
      things: [
        { id: 'red_hook_vaults/organ', at: inRoom('dance_hall', 4.5, 7.2, 2), range: 26, every: [30, 80], gain: 0.55, when: 'living', pitch: [0.84, 1.04] },
        lantern([inRoom('dance_hall', 0, 0, 4), inRoom('bar', 0, 0, 4)], [18, 46], 0.35),
        { id: 'shared/bottle_clink', at: inRoom('bar', 1.6, 0, 1.4), range: 11, every: [30, 80], gain: 0.35 },
      ],
      spots: [
        { id: 'shared/wood_creak', every: [30, 80], gain: 0.4, lowpass: 2800 },
        { id: 'red_hook_vaults/far_bells', every: [110, 230], gain: 0.4, lowpass: 1400, when: 'living' },
      ],
    },
    {
      bed: { id: 'red_hook_vaults/canal' },
      matter: 'stone',
      things: [
        { id: 'red_hook_vaults/culvert', at: [inRoom('sewer', -2, 0, 0.6), inRoom('sewer', 2, 0, 0.6), inRoom('canal_head', 2, 0, 0.6), inRoom('canal_head', 0, 2, 0.6)], range: 14, gain: 0.45 },
        chain([inRoom('crypt', 1.6, 2.8, 3.6), inRoom('crypt', -4.3, 1.8, 3.6), inRoom('crypt', 1, -4.6, 3.6), inRoom('crypt', 2.4, -2.2, 3.6)], [10, 28], 0.5),
        { id: 'shared/water_lap', at: [inRoom('canal', 4.7, 2.4, -2.4), inRoom('landing_stage', 2, 0, -0.5), inRoom('quay', 0, 5, -0.5)], range: 15, gain: 0.55 },
        { id: 'shared/wood_creak', at: inRoom('canal', 4.7, 2.4, -2.2), range: 14, every: [10, 26], gain: 0.5 },
        { id: 'red_hook_vaults/bells', at: [inRoom('quay', -0.9, -0.9, 4), inRoom('quay', 0.9, -0.9, 4), inRoom('quay', -0.9, 0.9, 4), inRoom('quay', 0.9, 0.9, 4)], range: 16, every: [5, 14], gain: 0.45, pitch: [0.85, 1.18] },
        lantern(inRoom('landing_stage', 1.7, 0, 2.2)),
      ],
      spots: [{ id: 'red_hook_vaults/far_bells', every: [70, 160], gain: 0.5, lowpass: 2200, when: 'living' }],
      haunts: [
        { id: 'red_hook_vaults/launch', way: 'past', every: [130, 280], gain: 0.7, lowpass: 2400, when: 'living' },
        { id: 'shared/rats', way: 'wall', every: [70, 160], gain: 0.55, lowpass: 3600 },
      ],
    },
  ],

  // The Terrible Old Man's cottage: the surf, his ship's bells, and his cane, crossing the floor above.
  old_man_house: [
    {
      rooms: ['gate', 'garden', 'well_yard'],
      bed: { id: 'old_man_house/yard' },
      matter: 'stone',
      things: [{ id: 'shared/branch_creak', at: inRoom('well_yard', 0, 5.5, 3.6), range: 16, every: [10, 28], gain: 0.5 }],
      spots: [{ id: 'shared/bottle_clink', every: [60, 140], gain: 0.4, lowpass: 2400, when: 'living' }],
    },
    {
      bed: { id: 'old_man_house/house' },
      matter: 'timber',
      things: [
        { id: 'old_man_house/ships_bell', at: [inRoom('stair', 2.5, 6.8, 1.7), inRoom('front_hall', 7, 4, 2.8)], range: 17, every: [22, 60], gain: 0.45 },
        rope(inRoom('front_hall', 7, 4, 2.2), [18, 48], 0.4),
        lantern(inRoom('front_hall', 0, 0, 3.9), [14, 38], 0.45),
        { id: 'old_man_house/kettle', at: inRoom('kitchen', 0, 1.6, 1.1), range: 11, gain: 0.5, when: 'living' },
      ],
      spots: [
        { id: 'shared/bottle_clink', every: [35, 90], gain: 0.4, lowpass: 1800, when: 'living' },
        { id: 'shared/wood_creak', every: [30, 80], gain: 0.45, lowpass: 2600 },
      ],
      haunts: [{ id: 'old_man_house/cane', way: 'over', every: [80, 180], gain: 0.7, lowpass: 1400, when: 'living', steps: { n: [4, 7], gap: [1.5, 2] } }],
    },
  ],

  // Whateley's farm: what is boarded up overhead is heard from every room under it.
  whateley_farm: [
    {
      bed: { id: 'whateley_farm/farm' },
      matter: 'timber',
      things: [
        lantern(inRoom('barn', 0, 4, 3.8), [12, 32]),
        { id: 'shared/pulley', at: [inRoom('stalls', 1.2, 0, 3), inRoom('hayloft', 0, 1.2, 3)], range: 14, every: [10, 26], gain: 0.5 },
      ],
      spots: [
        { id: 'shared/whippoorwills', every: [80, 180], gain: 0.4, lowpass: 2600, away: [20, 28] },
        { id: 'shared/wood_creak', every: [24, 60], gain: 0.45, lowpass: 3000 },
      ],
      haunts: [{ id: 'whateley_farm/above', way: 'over', every: [70, 160], gain: 0.9, lowpass: 700, when: 'living', steps: { n: [2, 5], gap: [2, 3] } }],
    },
    {
      rooms: ['garret', 'landing', 'loft', 'boarded'],
      bed: { id: 'whateley_farm/boarded', gain: 0.8 },
      matter: 'timber',
      spots: [
        { id: 'whateley_farm/lapping', every: [60, 140], gain: 0.55, lowpass: 900, when: 'living' },
        { id: 'shared/wood_creak', every: [20, 50], gain: 0.5, lowpass: 2600 },
      ],
      haunts: [{ id: 'whateley_farm/above', way: 'past', every: [80, 180], gain: 0.8, lowpass: 900, when: 'living', steps: { n: [2, 4], gap: [2, 3] } }],
    },
  ],

  // Ephraim's house: "three-and-two strokes", Edward's own knock, at the door; and in the cellar what he buried there: "glub... glub... glub".
  waite_house: [
    {
      bed: { id: 'waite_house/house' },
      matter: 'timber',
      things: [
        { id: 'waite_house/knocks', at: [inRoom('stoop', 1.9, 0, 1.6), inRoom('landing', 0, 1.9, 1.6)], range: 18, every: [45, 120], gain: 0.55, when: 'living' },
        lantern([inRoom('parlour', 0, 0, 4), inRoom('library', 0, 0, 4)], [18, 48], 0.4),
        { id: 'shared/bell_board', at: inRoom('servants_stair', 2.9, 5.6, 3.2), range: 14, every: [16, 44], gain: 0.42, pitch: [0.86, 1.16] },
      ],
      spots: [{ id: 'shared/wood_creak', every: [30, 75], gain: 0.42, lowpass: 2600 }],
      haunts: [{ id: 'shared/tread_boards', way: 'over', every: [120, 260], gain: 0.55, lowpass: 900, when: 'living', steps: { n: [4, 8], gap: [1, 1.4] } }],
    },
    {
      rooms: ['cellar_stair', 'cellar'],
      bed: { id: 'waite_house/cellar' },
      matter: 'earth',
      things: [
        { id: 'waite_house/glub', at: piece('lb_buried_boxes', 0.2), range: 13, every: [16, 44], gain: 0.6, when: 'living' },
        lantern(inRoom('cellar', 3, 0, 3.7)),
        { id: 'shared/weed_slap', at: [inRoom('cellar_stair', 2.6, 4, 1), inRoom('cellar_stair', -2.6, -4, -2)], range: 12, every: [14, 36], gain: 0.4 },
      ],
      spots: [{ id: 'shared/rats', every: [80, 180], gain: 0.4, lowpass: 2400 }],
    },
  ],

  // Hypnos: "I heard a clock strike somewhere, not ours", and "a low and damnably insistent whine... from the northeast".
  sculptor_studio: [
    {
      bed: { id: 'sculptor_studio/tower', gain: 0.75 },
      matter: 'stone',
      things: [{ id: 'shared/draught', at: [inRoom('outer_stair', 0, 4, 3), inRoom('turret', 0, -4, 3)], range: 13, gain: 0.4 }],
      spots: [
        { id: 'sculptor_studio/clock', every: [110, 230], gain: 0.5, lowpass: 1000, away: [18, 26], when: 'living' },
        { id: 'sculptor_studio/whine', every: [130, 280], gain: 0.4, lowpass: 2400, away: [22, 30], when: 'living' },
      ],
    },
    {
      rooms: ['terrace', 'loggia', 'garden', 'fountain'],
      bed: { id: 'sculptor_studio/garden' },
      matter: 'stone',
      things: [
        { id: 'sculptor_studio/mask', at: [inRoom('fountain', 0, 7, 1), inRoom('fountain', 7, 0, 1), inRoom('fountain', -7, 0, 1)], range: 14, gain: 0.55 },
        well('fountain', 0.4),
      ],
      spots: [
        { id: 'sculptor_studio/whine', every: [90, 200], gain: 0.5, lowpass: 3000, away: [22, 30], when: 'living' },
        { id: 'sculptor_studio/clock', every: [140, 280], gain: 0.4, lowpass: 800, when: 'living' },
      ],
    },
  ],

  // The Rue d'Auseil: Zann's viol, "strange music from the peaked garret overhead", from the street up; and nothing, once it is over.
  rue_dauseil: [
    {
      rooms: ['street', 'alley'],
      bed: { id: 'rue_dauseil/street' },
      matter: 'stone',
      spots: [
        { id: 'rue_dauseil/viol', every: [60, 140], gain: 0.4, lowpass: 1000, away: [20, 28], when: 'living' },
        { id: 'shared/wood_creak', every: [35, 90], gain: 0.4, lowpass: 2400 },
      ],
    },
    {
      bed: { id: 'rue_dauseil/house' },
      matter: 'timber',
      things: [
        cloth([inRoom('lodging', -4, -1, 4), inRoom('lodging', 0, 0, 4), inRoom('lodging', 4, 1, 4)], [10, 26], 0.4),
        paper([inRoom('second_flight', 2.9, -5, 2), inRoom('second_flight', -2.9, 0, 3), inRoom('second_flight', 2.9, 5, 4), inRoom('back_stair', 2.9, -6.4, 2), inRoom('back_stair', -2.9, 6.4, 4), inRoom('first_flight', 2.9, -6.4, 2), inRoom('first_flight', -2.9, 6.4, -2)], [6, 18]),
      ],
      spots: [
        { id: 'rue_dauseil/viol', every: [45, 110], gain: 0.55, lowpass: 1500, away: [12, 20], when: 'living' },
        { id: 'shared/wood_creak', every: [20, 55], gain: 0.5, lowpass: 3000 },
      ],
      haunts: [{ id: 'shared/tread_boards', way: 'over', every: [120, 260], gain: 0.5, lowpass: 1000, when: 'living', steps: { n: [3, 6], gap: [0.9, 1.3] } }],
    },
  ],
};

export const LAIR_HALLS: Readonly<Record<string, StageSound>> = {
  // "The machine's rhythmic throb": a stroke that is never let stop, until he does; then the thaw.
  dr_munoz: {
    bed: { id: 'dr_munoz/air' },
    roused: { id: 'dr_munoz/roused' },
    wake: 'dr_munoz/wake',
    end: 'dr_munoz/end',
    matter: 'glass',
    also: 'ice',
    things: [
      { id: 'dr_munoz/engine', at: piece('mun_engine', 1.4), range: 46, gain: 0.85, when: 'living' },
      { id: 'dr_munoz/coil', at: piece('mun_coil', 2), range: 20, gain: 0.5, when: 'living' },
      { id: 'dr_munoz/bath', at: piece('mun_bath', 0.8), range: 18, every: [12, 34], gain: 0.5 },
      { id: 'dr_munoz/melt', at: [here(15, 16, 1), here(-15, 16, 1), here(9, -6, 0.2), here(-9, -6, 0.2)], range: 24, gain: 0.7, when: 'after' },
      chain([here(19, -14, 4), here(-19, 6, 4), here(12, 20, 4)], [22, 60], 0.35),
    ],
  },
  charles_le_sorcier: {
    bed: { id: 'charles_le_sorcier/air' },
    roused: { id: 'charles_le_sorcier/roused' },
    wake: 'charles_le_sorcier/wake',
    end: 'charles_le_sorcier/end',
    matter: 'glass',
    also: 'chain',
    things: [
      { id: 'charles_le_sorcier/athanor', at: here(-9.6, 15.4, 0.9), range: 24, gain: 0.7 },
      { id: 'charles_le_sorcier/still', at: piece('al_still', 1.2), range: 19, gain: 0.6, when: 'living' },
      chain([here(0, -4.6, 6), here(0, 9, 4.5), here(0, -9, 4.5), here(14, 8, 7), here(-14, -8, 7)], [9, 26], 0.5),
    ],
    spots: [{ id: 'alchemist_cellars/far_door', every: [110, 230], gain: 0.5, lowpass: 600 }],
  },
  the_outsider: {
    bed: { id: 'the_outsider/air' },
    roused: { id: 'the_outsider/roused' },
    wake: 'the_outsider/wake',
    end: 'the_outsider/end',
    matter: 'crystal',
    also: 'stone',
    things: [
      { id: 'the_outsider/glass', at: piece('out_arch', 3), range: 22, gain: 0.6, when: 'living' },
      { id: 'the_outsider/chandelier', at: piece('pd_chandelier', 7), range: 24, every: [9, 26], gain: 0.5, pitch: [0.9, 1.1] },
      { id: 'shared/window_wind', at: [here(16.2, -23, 2.5), here(-11.8, -23, 2.5)], range: 20, gain: 0.7 },
      cloth([here(16.2, -23, 2.5), here(-11.8, -23, 2.5), here(-10, 10, 4), here(10, 10, 4)], [7, 20]),
    ],
  },
  keziah_mason: {
    bed: { id: 'keziah_mason/air' },
    roused: { id: 'keziah_mason/roused' },
    wake: 'keziah_mason/wake',
    end: 'keziah_mason/end',
    matter: 'timber',
    things: [
      { id: 'keziah_mason/seam', at: [here(-12, 20, 3.7), here(0, 20, 3.7), here(12, 20, 3.7)], range: 24, gain: 0.6, when: 'living' },
      { id: 'keziah_mason/nibble', at: here(5.5, 23.2, 0.2), range: 20, every: [8, 24], gain: 0.55, when: 'living' },
      rope([here(-17.5, -16.3, 4.4), here(11.8, -19, 4.4), here(-0.7, -12.3, 4.4), here(-14.2, -8.4, 4.4), here(18.4, 18, 4.4)], [9, 26]),
    ],
    spots: [{ id: 'witch_house/timbers', every: [24, 60], gain: 0.5, lowpass: 2600 }],
  },
  the_hound: {
    bed: { id: 'the_hound/air' },
    roused: { id: 'the_hound/roused' },
    wake: 'the_hound/wake',
    end: 'the_hound/end',
    matter: 'stone',
    also: 'bone',
    things: [
      { id: 'shared/bats', at: [here(-12, 6, 9.4), here(10, -8.4, 9.5), here(2, 15.7, 7.9), here(-16.4, -14, 6.7), here(15.1, 11.8, 6.4)], range: 24, every: [8, 24], gain: 0.5, when: 'living' },
      { id: 'the_hound/lid', at: [here(-17, 16, 0.8), here(12, 14, 0.8), here(-12, -12, 0.8)], range: 22, every: [35, 90], gain: 0.5, when: 'living' },
      chain([here(8, 0, 6), here(-8, 4, 6)], [16, 44]),
    ],
  },
  the_unnamable: {
    bed: { id: 'the_unnamable/air' },
    roused: { id: 'the_unnamable/roused' },
    wake: 'the_unnamable/wake',
    end: 'the_unnamable/end',
    matter: 'timber',
    things: [
      { id: 'the_unnamable/shutter', at: here(23.1, -1.8, 2), range: 32, every: [7, 20], gain: 0.55 },
      { id: 'shared/window_wind', at: here(23, 0, 2.2), range: 24, gain: 0.7 },
      rope([here(18.9, -11.7, 4), here(3.8, -15.4, 4), here(8.6, -2.8, 4), here(-15.1, -9.4, 4), here(9.7, 7, 4), here(-2.7, 9.9, 4)], [10, 28]),
    ],
  },
  voice_in_the_tomb: {
    bed: { id: 'voice_in_the_tomb/air' },
    roused: { id: 'voice_in_the_tomb/roused' },
    wake: 'voice_in_the_tomb/wake',
    end: 'voice_in_the_tomb/end',
    matter: 'stone',
    also: 'water',
    things: [
      { id: 'voice_in_the_tomb/telephone', at: piece('swp_telephone', 0.8), range: 24, every: [9, 24], gain: 0.6, when: 'living' },
      { id: 'shared/bubbles', at: [here(-11.8, -5.5, 0), here(9.7, 5.8, 0), here(-4, 14, 0), here(15.6, -14.3, 0)], range: 13, gain: 0.5 },
      { id: 'shared/draught', at: here(-19.2, 0, 1.5), range: 18, gain: 0.6 },
      lantern(here(-15, -2, 1.8), [14, 38], 0.4),
    ],
  },
  shunned_house_entity: {
    bed: { id: 'shunned_house_entity/air', gain: 1.7 }, // (nearly all of it lies under 400 Hz, where the ear hears least)
    roused: { id: 'shunned_house_entity/roused' },
    wake: 'shunned_house_entity/wake',
    end: 'shunned_house_entity/end',
    matter: 'earth',
    also: 'glass',
    things: [
      { id: 'shunned_house_entity/tube', at: piece('shn_vigil', 1.2), range: 18, gain: 0.4 },
      { id: 'shunned_house_entity/pit', at: piece('shn_pit', 0.1), range: 20, gain: 0.65, when: 'living' },
      { id: 'shared/bottle_clink', at: piece('shn_carboys', 0.7), range: 14, every: [22, 60], gain: 0.4 },
      lantern(here(3, -6, 5), [16, 44], 0.4),
    ],
  },
  lilith: {
    bed: { id: 'lilith/air' },
    roused: { id: 'lilith/roused' },
    wake: 'lilith/wake',
    end: 'lilith/end',
    matter: 'stone',
    also: 'water',
    things: [
      { id: 'shared/water_lap', at: [here(-8, 22, 0), here(0, 22, 0), here(8, 22, 0)], range: 24, gain: 0.7 },
      { id: 'lilith/bells', at: [here(-6, 22, 4), here(0, 22, 4), here(6, 22, 4)], range: 30, every: [7, 20], gain: 0.5, pitch: [0.86, 1.14] },
      cloth(piece('cu_curtains', 2.5), [9, 26], 0.4),
      lantern([here(9, 9, 4), here(-9, 9, 4), here(9, -9, 4), here(-9, -9, 4)], [14, 40], 0.4),
    ],
  },
  terrible_old_man: {
    bed: { id: 'terrible_old_man/air' },
    roused: { id: 'terrible_old_man/roused' },
    wake: 'terrible_old_man/wake',
    end: 'terrible_old_man/end',
    matter: 'glass',
    also: 'timber',
    things: [
      { id: 'terrible_old_man/bottles', at: [here(6.5, 0, 3.5), here(-6.5, 0, 3.5), here(0, 6.5, 3.5), here(0, -6.5, 3.5)], range: 22, gain: 0.6, when: 'living' },
      { id: 'terrible_old_man/answer', at: [here(-3, 18.8, 3.8), here(-1.8, 18.8, 3.8), here(-0.6, 18.8, 3.8), here(0.6, 18.8, 3.8), here(1.8, 18.8, 3.8), here(3, 18.8, 3.8)], range: 26, every: [7, 20], gain: 0.6, when: 'living', pitch: [0.8, 1.25] },
      { id: 'shared/bottle_clink', at: [here(6.5, 0, 3.5), here(-6.5, 0, 3.5), here(0, 6.5, 3.5), here(0, -6.5, 3.5)], range: 18, every: [5, 14], gain: 0.4, pitch: [0.8, 1.25], when: 'after' },
      lantern([here(0, 6.4, 3.7), here(0, -6.4, 3.7)], [14, 38], 0.4),
    ],
  },
  wilbur_whateley: {
    bed: { id: 'wilbur_whateley/air' },
    roused: { id: 'wilbur_whateley/roused' },
    wake: 'wilbur_whateley/wake',
    end: 'wilbur_whateley/end',
    matter: 'timber',
    things: [
      { id: 'wilbur_whateley/gable', at: here(0, 21, 3), range: 34, gain: 0.7 },
      { id: 'wilbur_whateley/birds', at: [here(-10, -8.5, 5.5), here(8, -8.5, 5.5), here(-6, 0, 5.5), here(12, 0, 5.5), here(0, 8.5, 5.5), here(-14, 17, 5.5), here(10, 17, 5.5)], range: 22, every: [6, 17], gain: 0.5, when: 'living' },
      { id: 'shared/whippoorwills', at: [here(-10, 17, 5.5), here(12, 0, 5.5), here(0, -17, 5.5)], range: 30, every: [22, 60], gain: 0.5, when: 'living' },
      rope([here(12.3, 9.1, 4), here(2.4, 14, 4), here(-14.4, -3.4, 4), here(-2.9, 12.4, 4)], [12, 34]),
    ],
  },
  ephraim_waite: {
    bed: { id: 'ephraim_waite/air' },
    roused: { id: 'ephraim_waite/roused' },
    wake: 'ephraim_waite/wake',
    end: 'ephraim_waite/end',
    matter: 'timber',
    also: 'glass',
    things: [
      { id: 'ephraim_waite/reef', at: here(0, 23.2, 2.9), range: 34, gain: 0.6 },
      cloth([here(6.2, 23, 2.8), here(-6.2, 23, 2.8)], [9, 24]),
      chain([here(9, 9, 4), here(-9, 9, 4), here(9, -9, 4), here(-9, -9, 4)], [14, 40], 0.4),
    ],
    spots: [{ id: 'waite_house/knocks', every: [80, 190], gain: 0.4, lowpass: 900, away: [16, 22], when: 'calm' }],
  },
  hypnos: {
    bed: { id: 'hypnos/air' },
    roused: { id: 'hypnos/roused' },
    wake: 'hypnos/wake',
    end: 'hypnos/end',
    matter: 'crystal',
    also: 'stone',
    things: [
      { id: 'hypnos/ray', at: here(0, 19.7, 3.5), range: 28, gain: 0.55, when: 'living' },
      cloth([here(7.8, 23, 3), here(-7.8, 23, 3)], [10, 28]),
      { id: 'shared/window_wind', at: here(0, 23, 3), range: 20, gain: 0.4 },
    ],
    spots: [{ id: 'sculptor_studio/whine', every: [70, 160], gain: 0.5, lowpass: 3000, away: [22, 30], when: 'calm' }],
  },
  zann_window_thing: {
    bed: { id: 'zann_window_thing/air' },
    roused: { id: 'zann_window_thing/roused' },
    wake: 'zann_window_thing/wake',
    end: 'zann_window_thing/end',
    matter: 'paper',
    also: 'glass',
    things: [
      { id: 'zann_window_thing/window', at: here(0, 22, 3), range: 38, gain: 0.7, when: 'living' },
      paper([here(-15, -18, 9), here(15, -11.5, 9), here(-15, -5, 9), here(15, 1.5, 9), here(-15, 8, 9), here(15, 14.5, 9)], [5, 14], 0.5),
    ],
  },
};
