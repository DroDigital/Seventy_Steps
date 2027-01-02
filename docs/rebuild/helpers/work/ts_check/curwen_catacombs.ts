// The first draft of curwen_catacombs, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/curwen_catacombs.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'bungalow',
    kind: 'hall',
    at: [0, 0, 4.6],
    shape: { kind: 'rect', wide: 11, long: 8.8 },
    high: 2.9,
    roof: { kind: 'flat' }, // "matchboard ceiling"
    skin,
  },
  {
    id: 'cellar_stair',
    kind: 'stair',
    at: [7.4, -3.9, 5.4],
    shape: { kind: 'poly', points: [[-0.7, 4], [0.8, 4], [0.8, -4], [-0.7, -4]] },
    high: 6.4,
    roof: { kind: 'slant', low: 6.4, toward: 'v+' }, // "sloping, the under side of a stair to the loft"
    skin,
    decks: [
      flight([0.05, -3], [0.05, 2], 0, -3.9, 1.2, { under: 'open' }),
    ],
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [0, -7, 4.8],
    shape: { kind: 'rect', wide: 10, long: 8.4 },
    high: 5.5,
    roof: { kind: 'flat' }, // "joists"
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-5, 4.2], [5, 4.2], [5, -4.2], [-2.2, -4.2], [-2.2, -2.6], [-3.8, -2.6], [-3.8, -4.2], [-5, -4.2]] }, y: -3.9, under: 'solid' }, // the cement floor, solid beneath
      { kind: 'ladder', at: [-3, -2.9], face: 180, y0: -7, y1: -3.9, look: 'iron' }, // (it faces the nearest wall, 1.3 m off: see the book)
    ],
  },
  {
    id: 'steps',
    kind: 'stair',
    at: [0.2, -13, 16.1],
    shape: { kind: 'poly', points: [[-3.95, 5.7], [-2.45, 5.7], [-2.45, 2.6], [3.8, 2.6], [3.8, -3.9], [-3.9, -3.9], [-3.9, -2.4], [2.3, -2.4], [2.3, 1.1], [-3.95, 1.1]] },
    high: 8.4,
    roof: { kind: 'barrel', rise: 3.88 }, // "a rough barrel that follows the steps"
    skin,
    decks: [
      flight([-3.2, 5.3], [-3.2, 2.7], -7, -8.6, 1.4, { under: 'open' }),
      slab(-3.95, 1.1, -2.4, 2.7, -8.6),
      flight([-2.4, 1.85], [2.1, 1.85], -8.6, -10.8, 1.4, { under: 'open' }),
      slab(2.1, 0.8, 3.8, 2.6, -10.8),
      flight([3.05, 0.8], [3.05, -1.2], -10.8, -12, 1.4, { under: 'open' }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[2.3, -1.2], [3.8, -1.2], [3.8, -3.9], [2.1, -3.9], [2.1, -2.4]] }, y: -12 },
      flight([2.1, -3.15], [0.5, -3.15], -12, -13, 1.4, { under: 'open' }),
    ],
  },
  {
    id: 'catacomb',
    kind: 'passage',
    at: [-2, -13, 42.1],
    shape: { kind: 'poly', points: [[-1.7, 20.9], [1.7, 20.9], [1.7, -20.9], [-1.7, -20.9]] },
    high: 3.1,
    roof: { kind: 'barrel', rise: 1.2 }, // "Cyclopean barrel vault", 1.2 m of rise
    skin,
    // still to be placed: 1 `ghoul`, going from arch to arch
  },
  {
    id: 'crypt',
    kind: 'hall',
    at: [-10.2, -13, 31],
    shape: { kind: 'rect', wide: 10.6, long: 9.6 },
    high: 3,
    roof: { kind: 'groin', bays: [1, 1], rise: 1.3 }, // "groined", 1.3 m of rise
    skin,
  },
  {
    id: 'storeroom',
    kind: 'hall',
    at: [5.9, -13, 32],
    shape: { kind: 'rect', wide: 10, long: 8 },
    high: 2.9,
    roof: { kind: 'groin', bays: [1, 1], rise: 1.2 }, // "groined", 1.2 m of rise
    skin,
    // still to be placed: 1 `ghoul`, under the great broken still
  },
  {
    id: 'study',
    kind: 'hall',
    at: [6.6, -13, 46.5],
    shape: { kind: 'rect', wide: 11.4, long: 9.4 },
    high: 3,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.3 }, // "groined", 1.3 m of rise
    skin,
  },
  {
    id: 'great_stair',
    kind: 'stair',
    at: [-14.3, -13, 57.2],
    shape: { kind: 'poly', points: [[-9.3, 1.6], [9.3, 1.6], [9.3, -1.6], [-9.3, -1.6]] },
    high: 16.4,
    roof: { kind: 'slant', low: 16.4, toward: 'v+' }, // "sloping barrel, broken through near its head"
    skin,
    decks: [
      flight([8.9, 0], [-8.1, 0], -13, 0, 2.8, { under: 'open' }),
    ],
  },
  {
    id: 'outhouse',
    kind: 'hall',
    at: [-29.4, 0, 57.2],
    shape: { kind: 'rect', wide: 7.6, long: 9 },
    high: 5.4,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 1 `winged_hybrid`, on the fallen beam
  },
  {
    id: 'pens',
    kind: 'hall',
    at: [-2, -13, 89.5],
    shape: { kind: 'round', r: 25 },
    high: 5.6,
    roof: { kind: 'groin', bays: [7, 7], rise: 2.6 }, // "low groins on stout pillars, their webs black", 2.6 m of rise
    skin,
    // still to be placed: 3 `ghoul`, two worrying at the edge of a pierced slab, one in an open cell
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[8.1, -9.9], [8.09, -9.76], [8.05, -9.63], [7.98, -9.51], [7.89, -9.41], [7.79, -9.32], [7.67, -9.25], [7.54, -9.21], [7.4, -9.2], [7.26, -9.21], [7.13, -9.25], [7.01, -9.32], [6.91, -9.41], [6.82, -9.51], [6.75, -9.63], [6.71, -9.76], [6.7, -9.9], [6.71, -10.04], [6.75, -10.17], [6.82, -10.29], [6.91, -10.39], [7.01, -10.48], [7.13, -10.55], [7.26, -10.59], [7.4, -10.6], [7.54, -10.59], [7.67, -10.55], [7.79, -10.48], [7.89, -10.39], [7.98, -10.29], [8.05, -10.17], [8.09, -10.04]] } }, // pit
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-5.9, -11.5], [-5.91, -11.36], [-5.95, -11.23], [-6.02, -11.11], [-6.11, -11], [-6.21, -10.92], [-6.33, -10.85], [-6.46, -10.81], [-6.6, -10.8], [-6.74, -10.81], [-6.87, -10.85], [-6.99, -10.92], [-7.1, -11], [-7.18, -11.11], [-7.25, -11.23], [-7.29, -11.36], [-7.3, -11.5], [-7.29, -11.64], [-7.25, -11.77], [-7.18, -11.89], [-7.1, -12], [-6.99, -12.08], [-6.87, -12.15], [-6.74, -12.19], [-6.6, -12.2], [-6.46, -12.19], [-6.33, -12.15], [-6.21, -12.08], [-6.11, -12], [-6.02, -11.89], [-5.95, -11.77], [-5.91, -11.64]] } }, // pit
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-10.3, -7.5], [-10.31, -7.36], [-10.35, -7.23], [-10.42, -7.11], [-10.51, -7], [-10.61, -6.92], [-10.73, -6.85], [-10.86, -6.81], [-11, -6.8], [-11.14, -6.81], [-11.27, -6.85], [-11.39, -6.92], [-11.49, -7], [-11.58, -7.11], [-11.65, -7.23], [-11.69, -7.36], [-11.7, -7.5], [-11.69, -7.64], [-11.65, -7.77], [-11.58, -7.89], [-11.49, -8], [-11.39, -8.08], [-11.27, -8.15], [-11.14, -8.19], [-11, -8.2], [-10.86, -8.19], [-10.73, -8.15], [-10.61, -8.08], [-10.51, -8], [-10.42, -7.89], [-10.35, -7.77], [-10.31, -7.64]] } }, // pit
    ],
  },
  {
    id: 'pits',
    kind: 'hall',
    at: [31, -13, 77.6],
    shape: { kind: 'round', r: 8.6 },
    high: 4.4,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.8 }, // "groined on the wall alone", 1.8 m of rise
    skin,
    // still to be placed: boss curwen_pit_thing
  },
  {
    id: 'niches',
    kind: 'hall',
    at: [23, -13, 116],
    shape: { kind: 'rect', wide: 12, long: 9 },
    high: 2.9,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.2 }, // "groined", 1.2 m of rise
    skin,
    // still to be placed: 2 `ghoul`, under the hung and baled clothing, still until one is between the rows
  },
  {
    id: 'cistern',
    kind: 'hall',
    at: [-2, -13, 122.4],
    shape: { kind: 'round', r: 6.6 },
    high: 3.6,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.6 }, // "groined on one pier", 1.6 m of rise
    skin,
    // still to be placed: 1 `ghoul`, lapping at the overflow
    // still to be placed: 1 `winged_hybrid`, on the rim of the great vat
  },
  {
    id: 'river_way',
    kind: 'passage',
    at: [38.2, -15, 94.6],
    shape: { kind: 'poly', points: [[-13.8, 2.6], [-4.2, 3], [13.8, -0.9], [13.8, -4.1], [-4.6, -0.2], [-13.8, -0.6]] },
    high: 5.2,
    roof: { kind: 'barrel', rise: 13.8, across: true }, // "brick barrel, sagging toward its end"
    skin,
    // still to be placed: 1 `ghoul`, at the oak door, listening
    decks: [
      flight([-13.4, 1], [-3.2, 1.3], -13, -15, 3, { under: 'open', ramp: true }),
    ],
  },
  {
    id: 'cloister',
    kind: 'passage',
    at: [-41.4, -13, 109.7],
    shape: { kind: 'poly', points: [[-19.6, 1.7], [19.6, 1.7], [19.6, -1.7], [-19.6, -1.7]] },
    high: 3.1,
    roof: { kind: 'barrel', rise: 1.2, across: true }, // "Cyclopean barrel vault", 1.2 m of rise
    skin,
    // still to be placed: 1 `winged_hybrid`, crawling on the vault's haunch
  },
  {
    id: 'ossuary',
    kind: 'stair',
    at: [-19.5, -22, 114.4],
    shape: { kind: 'poly', points: [[-6.9, 0.9], [6.9, 0.9], [6.9, -0.9], [-6.9, -0.9]] },
    high: 11.3,
    roof: { kind: 'slant', low: 11.3, toward: 'v+' }, // "sloping, one stone wide"
    skin,
    decks: [
      flight([-6.1, 0], [5.9, 0], -13, -22, 1.6, { under: 'open' }),
    ],
  },
  {
    id: 'place_below',
    kind: 'cave',
    at: [-3.6, -22, 101.5],
    shape: { kind: 'cave', points: [[-13.4, -10.5], [-16, -2.5], [-13.4, 5.9], [-5.4, 10.5], [4.6, 11.1], [12.6, 8.5], [17.2, 2.1], [15, -4.9], [7.6, -9.1], [-2.4, -10.3]] },
    high: 4.6,
    roof: { kind: 'cave', rise: 1.9 }, // "living rock, the brick drums of three wells going up into it", 1.9 m of rise
    skin,
    // still to be placed: 1 `being_from_beyond`, that only a failing mind sees
  },
  {
    id: 'vestibule',
    kind: 'hall',
    at: [-50, -13, 100.6],
    shape: { kind: 'rect', wide: 25, long: 11.4 },
    high: 3.6,
    roof: { kind: 'groin', bays: [3, 1], rise: 1.6 }, // "groined, five bays", 1.6 m of rise
    skin,
  },
  {
    id: 'charnel',
    kind: 'hall',
    at: [-69.6, -13, 100.6],
    shape: { kind: 'rect', wide: 11.4, long: 10 },
    high: 3,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.2 }, // "groined", 1.2 m of rise
    skin,
    // still to be placed: 2 `ghoul`, at the coffins
  },
  {
    id: 'saltes',
    kind: 'hall',
    at: [-50, -13, 84.6],
    shape: { kind: 'rect', wide: 13, long: 16.4 },
    high: 4.2,
    roof: { kind: 'barrel', rise: 1.2 }, // "shallow barrel", 1.2 m of rise
    skin,
  },
  {
    id: 'laboratory',
    kind: 'hall',
    at: [-50, -13, 62.8],
    shape: { kind: 'rect', wide: 24, long: 23 },
    high: 6,
    roof: { kind: 'night' }, // "one great groin, its ribs meeting in the dark", 2.6 m of rise
    skin,
    // still to be placed: boss joseph_curwen
    ring: { at: [0, 0], r: 10.6 },
  },
  {
    id: 'passage',
    kind: 'passage',
    at: [-32.4, -13, 55.3],
    shape: { kind: 'poly', points: [[-9.6, -25.7], [-3.6, -21.7], [-3.6, 10.3], [4.4, 21.3], [15.4, 24.7], [15.4, 22.1], [5.8, 18.9], [-1, 9.5], [-1, -23.3], [-9.6, -28.7]] },
    high: 2.5,
    roof: { kind: 'barrel', rise: 0.5 }, // "rough barrel", 0.5 m of rise
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('bungalow', null, { at: [0, 0.2], y: 0, wide: 1.2, high: 2.3 }), // the bungalow's front door, off its latch
  way('bungalow', 'cellar_stair', { at: [6.1, 8.6], y: 0, wide: 1.2, high: 2.2 }), // a kitchen door, open; light on whitewash, coming from below
  way('cellar_stair', 'cellar', { at: [5.8, 2.4], y: -3.9, wide: 1.2, high: 2.2 }), // at the stair's foot
  way('cellar', 'steps', { at: [-3, 9.7], y: -7, wide: 1.2, high: 2.2, head: 'broken' }), // where the concrete drop strikes the old steps
  way('steps', 'catacomb', { at: [-2.4, 20.6], y: -13, wide: 1.4, high: 2.3, head: 'round' }), // the last step: "lofty corridor walls"
  way('catacomb', 'crypt', { at: [-4.3, 31], y: -13, wide: 1.8, high: 2.5, head: 'round' }), // a six-panelled door, open; to the sign
  way('catacomb', 'storeroom', { at: [0.3, 32], y: -13, wide: 1.8, high: 2.5, head: 'round' }), // its leaf hangs from one hinge; dust, with one track in it
  way('catacomb', 'study', { at: [0.3, 46.5], y: -13, wide: 1.6, high: 2.4, head: 'round' }), // a six-panelled door, ajar, light round it; the one warm light in the corridor
  way('catacomb', 'great_stair', { at: [-4.3, 57.2], y: -13, wide: 2.6, high: 3.4, head: 'round' }), // "Once a great stone staircase mounted at his right"
  way('great_stair', 'outhouse', { at: [-24.6, 57.2], y: 0, wide: 2.2, high: 2.6 }), // up through the outbuilding's floor
  way('outhouse', null, { at: [-29.4, 52.4], y: 0, wide: 1.6, high: 2.4, kind: 'shortcut' }), // an oak door barred within, half buried on its outer side; **way back 1**: on to the land, sixty metres from the bungalow (which side opens it: the book)
  way('catacomb', 'pens', { at: [-2, 63.8], y: -13, wide: 3.4, high: 4.2, head: 'round' }), // "Suddenly the walls seemed to fall away ahead"
  way('pens', 'pits', { at: [22.4, 80.3], y: -13, wide: 4.4, high: 4.2, head: 'round' }), // the mist; off the rim, on the side away from the lamp
  way('pens', 'niches', { at: [16.6, 110.6], y: -13, wide: 2, high: 2.4, head: 'round' }), // a black doorway
  way('pens', 'cistern', { at: [-2, 115.2], y: -13, wide: 2.2, high: 2.6, head: 'round' }), // a black doorway
  way('pens', 'river_way', { at: [23.6, 93.6], y: -13, wide: 2.8, high: 3, head: 'round' }), // a black doorway, cold
  way('pens', 'cloister', { at: [-21.2, 109.2], y: -13, wide: 3, high: 3.6, head: 'round' }), // "another corridor like that from which he had come"
  way('cloister', 'ossuary', { at: [-25, 112.4], y: -13, wide: 1.1, high: 2.2, head: 'slab' }), // a stone that is not in the wall for one who has insight enough (`hidden`, 9)
  way('ossuary', 'place_below', { at: [-13.8, 112.8], y: -22, wide: 1.2, high: 2.2, head: 'broken' }), // the slit ends in the side of a cave, and the lantern finds no other side
  way('cloister', 'vestibule', { at: [-50, 107.2], y: -13, wide: 2.4, high: 3, head: 'round' }), // the lamp stands beside it
  way('vestibule', 'charnel', { at: [-63.2, 100.6], y: -13, wide: 2, high: 2.6, head: 'round' }), // the first of the three archways
  way('vestibule', 'saltes', { at: [-50, 93.8], y: -13, wide: 2, high: 2.6, head: 'round' }), // the third archway
  way('saltes', 'laboratory', { at: [-50, 75.4], y: -13, wide: 1.5, high: 2.4 }), // the mist, in a small door under the sign of Koth; "a small door at the farther end of the room"
  way('saltes', 'passage', { at: [-42.7, 82.5], y: -13, wide: 1.4, high: 2.3 }), // behind the last shelves of the Materia
  way('passage', 'crypt', { at: [-16.2, 31.9], y: -13, wide: 1.4, high: 2.3, head: 'round', kind: 'shortcut' }), // an oak door barred in the passage; **way back 2**: beside the sign (which side opens it: the book)
];
