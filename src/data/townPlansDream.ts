/**
 * The towns of the Dreamlands as the tales tell them (2026-11-28; data/townTypes.ts): Ulthar beyond the Skai, its cobbled hill streets
 * under the round ivied Temple of the Elder Ones; Nir on the road to it; Hatheg under its mountain; Dylath-Leen's thin angular towers
 * of basalt and its wharves; and Ilarnek, where the sea-green idol was carried from the shore of Ib. Metres from each town's centre. Data only.
 */

import { civic, street, type TownPlan } from './townTypes';

/** The Dreamlands' towns, by realm and key, as data/townPlans.ts keeps the waking world's. */
export const DREAM_PLANS: Readonly<Record<string, Readonly<Record<string, TownPlan>>>> = {
  dreamlands: {
    ulthar: {
      name: 'Ulthar',
      streets: [
        street('The High Street', [0, -70], [0, 40]), street('Market Street', [-70, -10], [70, -10]), street("The Cotters' Lane", [-60, -50], [60, -50]),
        street('Temple Hill', [44, -50], [44, 36]), street('Skai Lane', [-44, -50], [-44, 36]),
      ],
      civics: [
        civic('elder_temple', 'The Temple of the Elder Ones', 'tower', 22, 14, 'The Other Gods', { steeple: 'round', style: 'stone' }),
        civic('ulthar_market', 'The Market-Place of Ulthar', 'green', -22, -30, 'The Cats of Ulthar', { face: 0 }),
        civic('kranon', "Old Kranon's House", 'manse', 22, -30, 'The Cats of Ulthar', { face: 0 }),
        civic('cotters_yard', "The Cotter's Yard", 'cots', -66, 14, 'The Cats of Ulthar', { face: 90 }),
      ],
    },
    nir: {
      name: 'Nir',
      streets: [street('The Skai Road', [-46, 0], [46, 0]), street('The Bridge Lane', [0, -36], [0, 36])],
      civics: [civic('nir_inn', 'The Inn at Nir', 'inn', 22, 20, 'The Dream-Quest of Unknown Kadath', { face: 180 })],
      lot: 13,
    },
    hatheg: {
      name: 'Hatheg',
      streets: [street('The Desert Road', [-46, 0], [46, 0]), street("The Pilgrims' Way", [0, -36], [0, 36])],
      civics: [civic('hatheg_shrine', 'The Shrine under Hatheg-Kla', 'tower', -22, 20, 'The Other Gods', { steeple: 'round' })],
      lot: 13,
    },
    dylath_leen: {
      name: 'Dylath-Leen',
      streets: [street('The Street of Wharves', [-66, -30], [66, -30]), street('The Basalt Way', [0, -30], [0, 60]), street('The Street of Taverns', [-60, 14], [60, 14])],
      civics: [
        civic('basalt_tower_a', 'The First Tower of Basalt', 'tower', -30, 38, 'The Dream-Quest of Unknown Kadath', { steeple: 'spire' }),
        civic('basalt_tower_b', 'The Lean Tower', 'tower', 30, 38, 'The Dream-Quest of Unknown Kadath', { steeple: 'spire' }),
        civic('basalt_tower_c', 'The Harbour Tower', 'tower', 44, -8, 'The Dream-Quest of Unknown Kadath', { steeple: 'spire' }),
        civic('sea_tavern', 'The Sea-Tavern', 'inn', -28, -8, 'The Dream-Quest of Unknown Kadath', { face: 180 }),
        civic('galley_wharf', 'The Wharf of the Black Galleys', 'wharf', -34, -46, 'The Dream-Quest of Unknown Kadath', { face: 180 }),
        civic('ruby_wharf', 'The Ruby Traders\' Wharf', 'wharf', 30, -46, 'The Dream-Quest of Unknown Kadath', { face: 180 }),
      ],
    },
    ilarnek: {
      name: 'Ilarnek',
      streets: [
        street('The Caravan Road', [-75, 20], [22, 20]), street('The Street of the Idol', [-20, -70], [-20, 70]), street("The Potters' Row", [-70, -30], [60, -30]),
        street('The Lake Road', [20, -70], [20, 20]),
      ],
      civics: [
        civic('high_temple', 'The High Temple of Ilarnek', 'hall', -47, -5, 'The Doom That Came to Sarnath', { face: 90 }),
        civic('ilarnek_market', 'The Caravan Yard', 'green', -47, 46, 'The Doom That Came to Sarnath', { face: 180 }),
      ],
    },
  },
};
