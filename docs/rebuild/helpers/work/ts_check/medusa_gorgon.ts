// The first draft of medusa_gorgon, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/medusa_gorgon.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'drive',
    kind: 'court',
    at: [0, 0, 17],
    shape: { kind: 'poly', points: [[-4, 16.5], [4, 16.5], [8.6, 9], [9, 1], [4.4, -7], [1.4, -13], [5, -18.4], [-6.4, -18.4], [-8.6, -12], [-5, -4], [-1, 2.4], [-1.6, 8.4]] },
    high: 7,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [5.4, 4] }, // out of the briers at the drive's second bend, close to the ground; it has been licking the pillar's foot
    ],
    set: [
      { id: 'gate_pillar_carved', at: [-3.3, 15.6] }, // and its fellow at x 3.3
      { id: 'linden_dying', at: [7.6, 5] }, // one of seven along the bends
    ],
  },
  {
    id: 'lawn',
    kind: 'court',
    at: [0, 0, 46],
    shape: { kind: 'poly', points: [[-14, 9], [16, 9.4], [25, 4], [25, -10], [13.4, -10.4], [13.4, -7.4], [-13.4, -7.4], [-13.4, -10.4], [-25, -10], [-24, 4]] },
    high: 13,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([0, -4.6], [0, -7.2], 0, 1.6, 14, { under: 'solid' }), // the broad stone steps
    ],
    foes: [
      { id: 'martense_degenerate', at: [-9.6, 1] }, // stands among the stone people as still as they, one arm up; it moves when it has been passed
      { id: 'martense_degenerate', at: [15, -4] }, // the second, in another row, on all fours beside a stone dog
    ],
    set: [
      { id: 'stone_guest_woman', at: [-4.6, 2] }, // the stone people: nine here, three of each kind, all with the head lifted to one window
      { id: 'stone_guest_man', at: [5.2, 3.4] }, // 
      { id: 'stone_guest_child', at: [-3.4, 4.6] }, // 
    ],
  },
  {
    id: 'portico',
    kind: 'hall',
    at: [0, 1.6, 58],
    shape: { kind: 'rect', wide: 24.6, long: 7 },
    high: 10.4,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-12.2, -3.4, -3, -0.6, 7.4), // the upper balcony, what holds
      { kind: 'ladder', at: [-9.4, 0.1], face: 270, y0: 1.6, y1: 7.4 }, // its fallen half, aslant, climbed as a ladder (it faces the nearest wall, 2.9 m off: see the book)
    ],
    set: [
      { id: 'column_ionic_burnt', at: [-9.8, 2.4] }, // one of six, 4 m apart; the fifth lies on the lawn
    ],
  },
  {
    id: 'hall',
    kind: 'hall',
    at: [0, 1.6, 72.8],
    turn: 180,
    shape: { kind: 'apse', wide: 11, long: 20 },
    high: 10,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-5.5, -10, 5.5, -7.2, 7.4), // the gallery over the door
      slab(3, -7.2, 5.5, 4.2, 7.4), // the west gallery
      slab(-5.5, -7.2, -3, 4.5, 7.4), // the east gallery
      { kind: 'spiral', at: [0, 4.5], r0: 2.5, r1: 5.5, y0: 1.6, y1: 7.4, from: 90, sweep: -180 }, // the great curved staircase, half round the end of the hall under the Palladian window
    ],
    set: [
      { id: 'console_empire', at: [-4.4, -6.2] }, // with the small lamp, lit
      { id: 'pier_glass_empire', at: [4.9, -4.8] }, // turned to the wall
    ],
  },
  {
    id: 'parlour',
    kind: 'hall',
    at: [12, 1.6, 68.6],
    shape: { kind: 'rect', wide: 10.6, long: 11.6 },
    high: 4.8,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [2.8, 2.6] }, // in the sofa by the long window; comes out through its seat when one is under the stain
    ],
    box: [-3.6, 4.2], // a box of cartridges, y 1.6: in the sewing table
    set: [
      { id: 'sofa_empire', at: [2.6, 2.6] }, // under the long window
      { id: 'chimneypiece_marble_a', at: [0, -5] }, // 
    ],
  },
  {
    id: 'marceline',
    kind: 'hall',
    at: [12, 7.4, 68.6],
    shape: { kind: 'rect', wide: 10.6, long: 11.6 },
    high: 4.2,
    roof: { kind: 'flat' },
    skin,
    set: [
      { id: 'mirror_long', at: [0.6, -4.8] }, // against the chimney breast
      { id: 'dressing_table_marceline', at: [4.2, 1.6] }, // 
    ],
  },
  {
    id: 'corner_room',
    kind: 'hall',
    at: [-12, 7.4, 68],
    shape: { kind: 'rect', wide: 10.6, long: 10.4 },
    high: 4.2,
    roof: { kind: 'flat' },
    skin,
    cache: [-3.6, -3.6], // an Echo casket, y 7.4: in the planter's secretary, beside the revolver that is gone
    set: [
      { id: 'secretary_planter', at: [-3.8, -1] }, // 
      { id: 'bed_fourposter_a', at: [-2.6, 2.6] }, // 
    ],
  },
  {
    id: 'back_stair',
    kind: 'stair',
    at: [-10.4, -3.6, 81.4],
    shape: { kind: 'rect', wide: 5.4, long: 13.4 },
    high: 19.6,
    roof: { kind: 'flat' },
    skin,
    decks: [
      flight([-1.4, 4], [-1.4, -4], -3.6, 1.6, 2.5, { under: 'open' }), // cellar to ground
      slab(-2.7, -6.7, 2.7, -4, 1.6), // the ground landing
      flight([1.4, -4], [1.4, 3.8], 1.6, 7.4, 2.5, { under: 'open' }), // ground to second floor
      slab(-2.7, 3.8, 2.7, 6.7, 7.4), // the upper landing
      flight([-1.4, 3.8], [-1.4, -4], 7.4, 12.6, 2.5, { under: 'open' }), // the attic steps, several treads missing
      slab(-2.7, -6.7, 2.7, -4, 12.6), // the attic landing
    ],
  },
  {
    id: 'back_passage',
    kind: 'passage',
    at: [-0.4, 1.6, 88],
    shape: { kind: 'rect', wide: 9.6, long: 7.8 },
    high: 3.6,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [2.8, -1.4] }, // in the fallen plaster under the bell board; a bell rings when it is roused
    ],
  },
  {
    id: 'attic_corridor',
    kind: 'passage',
    at: [0, 12.6, 75.4],
    shape: { kind: 'rect', wide: 2.8, long: 25.2 },
    high: 3,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    foes: [
      { id: 'rat_swarm', at: [0, 5] }, // under the rotten carpet: the carpet runs
    ],
  },
  {
    id: 'studio',
    kind: 'hall',
    at: [-9.2, 12.6, 68],
    shape: { kind: 'rect', wide: 13, long: 11 },
    high: 2.6,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [2.6, -2.6] }, // young, in a travelling coat, with the machete from the wall; stands with his face to the shrouded easel and guards it
    ],
    set: [
      { id: 'easel_shrouded', at: [-0.2, -0.4] }, // in the centre of the floor
      { id: 'trophy_wall', at: [-5.8, -3] }, // on the west knee-wall
    ],
  },
  {
    id: 'marsh_room',
    kind: 'hall',
    at: [6.8, 12.6, 78.6],
    shape: { kind: 'rect', wide: 8, long: 7 },
    high: 2.4,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    cache: [2.8, -2.2], // an Echo casket, y 12.6: under the painter's cot
    set: [
      { id: 'bed_iron_a', at: [2.2, 1.6] }, // 
    ],
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [4, -3.6, 74],
    shape: { kind: 'poly', points: [[-10.4, 10], [12, 10.6], [12, 0], [9.6, 0], [9.6, -8.4], [-10.4, -8.4]] },
    high: 3.4,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [7, -5] }, // out of the lime by the wine casks, thin, white with it, a black coil fast about him from throat to knee; he comes slowly, for it drags him back
      { id: 'reanimated_corpse', at: [-7.6, 8] }, // tall, old, burnt, on a spade: he turns only if the far grave is trodden on
    ],
    box: [10.4, 9.4], // a box of cartridges, y -3.6: behind the casks
    set: [
      { id: 'cask_rack_a', at: [10.6, 4] }, // three in a row by the wall
      { id: 'grave_lime', at: [6.8, -2.4] }, // and hers beside it, 2 m to the north, open and empty
    ],
  },
  {
    id: 'bulkhead',
    kind: 'stair',
    at: [8, -3.6, 87.7],
    shape: { kind: 'rect', wide: 3.4, long: 8.4 },
    high: 6.6,
    roof: { kind: 'flat' },
    skin,
    decks: [
      flight([0, 3.1], [0, -2.5], -3.6, 0, 3.4, { under: 'solid' }), // the bulkhead steps
      slab(-1.7, -4.2, 1.7, -2.5, 0, { under: 'solid' }), // the head
    ],
  },
  {
    id: 'rear_yard',
    kind: 'court',
    at: [0, 0, 109],
    shape: { kind: 'poly', points: [[-24, 15], [-14, 17], [-6, 15.6], [14, 15.6], [22, 12], [23.6, 1], [21, -16.4], [-21, -16.4], [-25, -3]] },
    high: 8,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-3, 13.4, 3, 15.6, 1.6, { under: 'solid' }), // the back step
      flight([0, 11.2], [0, 13.4], 0, 1.6, 3, { under: 'solid' }),
    ],
    // the page The Overseer's Letter at [3.4, -9], y 0: where it lies today, 8 m before the gate
    set: [
      { id: 'storehouse_lime_barrel', at: [-16, 6] }, // five before the storehouse's ruin
      { id: 'wash_kettle', at: [12, 8] }, // over a dead fire
    ],
  },
  {
    id: 'cabin',
    kind: 'hall',
    at: [30, 0.4, 108],
    turn: 90,
    shape: { kind: 'rect', wide: 8, long: 6.4 },
    high: 2.5,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    cache: [-2.6, 2.4], // an Echo casket, y 0.4: under the bed, in a cloth, put there for someone
    set: [
      { id: 'rocking_chair_cabin', at: [-1.6, -1] }, // by the cold hearth
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('drive', null, { at: [0, 0], y: 0, wide: 6, high: 5 }), // between the carved stone pillars
  way('drive', 'lawn', { at: [-0.6, 36.2], y: 0, wide: 8, high: 6, head: 'broken' }),
  way('lawn', 'portico', { at: [0, 54], y: 1.6, wide: 13, high: 9 }), // the open front, between the columns
  way('portico', 'hall', { at: [0, 62.1], y: 1.6, wide: 2, high: 3.6, head: 'round' }), // the six-panelled door under its fanlight
  way('hall', 'portico', { at: [-4.2, 62.1], y: 7.4, wide: 1.4, high: 2.6, kind: 'shortcut' }), // the balcony door, its shutter nailed on the inside
  way('hall', 'parlour', { at: [6.1, 70.6], y: 1.6, wide: 2.2, high: 3 }), // two leaves, one off its hinge
  way('hall', 'back_stair', { at: [-6.6, 76], y: 7.4, wide: 1.6, high: 2.6 }),
  way('hall', 'corner_room', { at: [-6.1, 69], y: 7.4, wide: 1.4, high: 2.6 }), // a door that is kept locked, and is not
  way('hall', 'marceline', { at: [6.1, 70.4], y: 7.4, wide: 1.6, high: 2.6 }),
  way('back_stair', 'back_passage', { at: [-6.6, 86.8], y: 1.6, wide: 1.6, high: 2.5 }),
  way('back_passage', 'hall', { at: [0, 83.4], y: 1.6, wide: 1.8, high: 2.4, kind: 'shortcut' }), // the service door under the great stair, bolted on the passage's side
  way('back_stair', 'attic_corridor', { at: [-4.6, 86.6], y: 12.6, wide: 1.8, high: 2.4 }),
  way('attic_corridor', 'studio', { at: [-2, 66.4], y: 12.6, wide: 1.8, high: 2.5 }), // the last door on the left
  way('attic_corridor', 'marsh_room', { at: [2.1, 78.6], y: 12.6, wide: 1.4, high: 2.4 }),
  way('studio', null, { at: [-10, 62], y: 13.5, wide: 5, high: 1.6, head: 'segment', kind: 'balcony' }), // the dormer lights to the north: the lawn and the drive
  way('back_stair', 'cellar', { at: [-7, 76], y: -3.6, wide: 1.6, high: 2.4, head: 'segment' }),
  way('cellar', 'bulkhead', { at: [8, 83], y: -3.6, wide: 2.2, high: 2.6, head: 'segment' }),
  way('bulkhead', 'rear_yard', { at: [8, 92.6], y: 0, wide: 2.6, high: 2.6 }), // two sloping doors, thrown back
  way('rear_yard', 'back_passage', { at: [0, 92.7], y: 1.6, wide: 1.8, high: 2.6, kind: 'shortcut' }), // the back door, a plank nailed across it on the yard's side
  way('rear_yard', 'cabin', { at: [25.4, 108], y: 0.2, wide: 1.4, high: 2.2 }), // a plank door on leather hinges
  way('rear_yard', null, { at: [0, 126], y: 0, wide: 8, high: 4.6 }), // the arena's own gate
];
