// The first draft of simon_orne, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/simon_orne.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'kleinstrasse',
    kind: 'court',
    at: [0.2, 0, -16],
    shape: { kind: 'poly', points: [[-3.4, -16], [3, -16], [3.4, -4], [6.2, 3], [6.4, 12], [-6.2, 12], [-5.6, 2], [-3.8, -5]] },
    high: 13,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 1 `ghoul`, under the lamp bracket, at a gutter grate
  },
  {
    id: 'house',
    kind: 'hall',
    at: [0, 0, -36.2],
    shape: { kind: 'rect', wide: 14, long: 14 },
    high: 3.3,
    roof: { kind: 'barrel', rise: 1.1 }, // "cellar vaults on one square pillar", 1.1 m of rise
    skin,
  },
  {
    id: 'spindle',
    kind: 'stair',
    at: [10.6, -5.2, -36],
    shape: { kind: 'round', r: 2.4 },
    high: 19.6,
    roof: { kind: 'barrel', rise: 1 }, // "star vault", 1 m of rise
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.3, y0: -5.2, y1: 0, from: 270, sweep: 720 },
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.3, y0: 0, y1: 5.4, from: 270, sweep: 720 },
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.3, y0: 5.4, y1: 10.8, from: 270, sweep: 720 },
    ],
  },
  {
    id: 'writing_room',
    kind: 'hall',
    at: [0, 5.4, -36.2],
    shape: { kind: 'rect', wide: 14, long: 14 },
    high: 3.4,
    roof: { kind: 'flat' }, // "painted joists"
    skin,
  },
  {
    id: 'attic',
    kind: 'hall',
    at: [0, 10.8, -36.2],
    shape: { kind: 'rect', wide: 14, long: 14 },
    high: 1.3,
    roof: { kind: 'flat' }, // "rafters to the ridge, two rows of dormers", 6.2 m of rise
    skin,
    // still to be placed: 1 `being_from_beyond`, that only a failing mind sees
  },
  {
    id: 'gothic_cellar',
    kind: 'hall',
    at: [0, -5.2, -36.2],
    shape: { kind: 'rect', wide: 13, long: 13 },
    high: 2.4,
    roof: { kind: 'barrel', rise: 1.3 }, // "pointed barrel vaults", 1.3 m of rise
    skin,
    // still to be placed: 1 `ghoul`, asleep in a packing-case
  },
  {
    id: 'romanesque',
    kind: 'hall',
    at: [0, -10.8, -36.2],
    shape: { kind: 'rect', wide: 13, long: 13 },
    high: 2.8,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.3 }, // "groined in four bays on one round pillar", 1.3 m of rise
    skin,
    decks: [
      { kind: 'ladder', at: [-3.6, 4.4], face: 0, y0: -10.8, y1: -6.7, look: 'wood' }, // (it faces the nearest wall, 2.1 m off: see the book)
    ],
  },
  {
    id: 'old_stair',
    kind: 'stair',
    at: [10.4, -10.8, -14.9],
    shape: { kind: 'poly', points: [[-1.2, 7.9], [1.2, 7.9], [1.2, -7.9], [-1.2, -7.9]] },
    high: 13.4,
    roof: { kind: 'slant', low: 13.4, toward: 'v+' }, // "sloping slabs"
    skin,
    decks: [
      flight([0, 7.3], [0, -6.6], -10.8, 0, 2.2, { under: 'open' }),
    ],
  },
  {
    id: 'buried_street',
    kind: 'passage',
    at: [8.4, -10.8, -45.1],
    shape: { kind: 'poly', points: [[-0.2, -21.1], [3.6, -21.1], [3.6, -1.1], [0.2, 12.9], [-4.6, 20.9], [-8, 18.9], [-3.2, 11.5], [0, -1.7]] },
    high: 4,
    roof: { kind: 'flat' }, // "arches and planks under the upper street"
    skin,
    // still to be placed: 2 `ghoul`, carrying a box between them
  },
  {
    id: 'packing_room',
    kind: 'hall',
    at: [20.4, -10.8, -40],
    shape: { kind: 'rect', wide: 11.6, long: 14 },
    high: 2.8,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.2 }, // "groined", 1.2 m of rise
    skin,
    // still to be placed: 1 `reanimated_corpse`, holding a hammer, by the last box
  },
  {
    id: 'stone_store',
    kind: 'hall',
    at: [-8.6, -10.8, -52.6],
    shape: { kind: 'rect', wide: 17, long: 13 },
    high: 2.9,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.3 }, // "three rows of groins on square piers", 1.3 m of rise
    skin,
    // still to be placed: 2 `ghoul`, lying along the feet of the third and the fifth row until one is between
  },
  {
    id: 'dug_way',
    kind: 'cave',
    at: [-2.7, -13, -80.2],
    shape: { kind: 'cave', points: [[2.9, -12.8], [5.7, -12], [4.3, -4.2], [0.5, 3.8], [-5.3, 12.2], [-8.1, 11.2], [-2.3, 2.8], [1.3, -5.2]] },
    high: 4.7,
    roof: { kind: 'cave', rise: 1 }, // "clay and roots, propped"
    skin,
    decks: [
      flight([4.2, -12.2], [2.7, -4.2], -10.8, -11.5, 2.4, { under: 'open', ramp: true }),
      flight([2.7, -4.2], [-1, 3.4], -11.5, -12.2, 2.4, { under: 'open', ramp: true }),
      flight([-1, 3.4], [-6.5, 11.4], -12.2, -13, 2.4, { under: 'open', ramp: true }),
    ],
  },
  {
    id: 'under_ground',
    kind: 'cave',
    at: [-1.6, -13, -104.2],
    shape: { kind: 'cave', points: [[-32.4, -6.2], [-18.4, -10.2], [-2.4, -10.4], [11.6, -9.6], [27.6, -8.2], [34.6, -0.2], [28.6, 8.4], [9.6, 10.8], [-10.4, 9.8], [-28.4, 7.4], [-34.4, 0.8]] },
    high: 8.2,
    roof: { kind: 'flat' }, // "the under side of the burying ground, coffins coming through it", 2.2 m of rise
    skin,
    // still to be placed: 2 `ghoul`, drawing a coffin out of the wall
    // still to be placed: 1 `ghoul`, on the first stage, watching them
    decks: [
      flight([-12.4, 6.6], [-5.8, 7.2], -13, -8.6, 2.4, { under: 'open' }), // of planks on trestles
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-5.8, 8.6], [-5.8, 5.6], [13.6, 6.2], [21.6, 3.8], [23.6, 6.2], [14.2, 9.2]] }, y: -8.6 }, // the first stage
      flight([22.2, 4.4], [24.2, 0], -8.6, -6, 2.4, { under: 'open' }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[22.8, 0.4], [26, -0.8], [23.6, -8.3], [17.2, -8.9], [17.2, -5.4], [21, -5]] }, y: -6 }, // the second stage
    ],
  },
  {
    id: 'question_vault',
    kind: 'hall',
    at: [-46.6, -13, -104.4],
    shape: { kind: 'ngon', n: 8, r: 7.76 },
    high: 4,
    roof: { kind: 'dome', rise: 2.4 }, // "rubble dome", 2.4 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, standing where they were left when they had answered
  },
  {
    id: 'tomb_house',
    kind: 'stair',
    at: [15.6, -6, -87.2],
    shape: { kind: 'rect', wide: 9.2, long: 11 },
    high: 10.4,
    roof: { kind: 'barrel', rise: 1.6 }, // "barrel vault of lead over brick", 1.6 m of rise
    skin,
    decks: [
      flight([3.2, 4.6], [3.2, -3.4], -6, 0, 2, { under: 'open' }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-4.6, 5.5], [2.1, 5.5], [2.1, -3.5], [4.6, -3.5], [4.6, -5.5], [-4.6, -5.5]] }, y: 0, under: 'solid' }, // the floor of the tomb, slabs, solid beneath
    ],
  },
  {
    id: 'lane',
    kind: 'court',
    at: [0.2, 0, -72.2],
    shape: { kind: 'poly', points: [[-6.6, -27.6], [6.8, -27.6], [9.2, -14.2], [9.4, 21.2], [10.8, 23.2], [10.8, 24.8], [-11.2, 24.8], [-9.8, 15.8], [-8.6, -12.2]] },
    high: 4,
    roof: { kind: 'sky' },
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('kleinstrasse', null, { at: [0, 0], y: 0, wide: 3.4, high: 4.4, head: 'round' }), // under a gate-tower's arch: the old town begins
  way('kleinstrasse', 'house', { at: [1.6, -28.6], y: 0, wide: 1.8, high: 3, head: 'round' }), // a studded door, ajar, "11" cut in its lintel; Kleinstrasse 11
  way('house', 'spindle', { at: [7.6, -36], y: 0, wide: 1.3, high: 2.3, head: 'pointed' }), // in the corner: up to him, down to the cellar
  way('spindle', 'writing_room', { at: [7.6, -36], y: 5.4, wide: 1.3, high: 2.3, head: 'pointed' }), // lamplight on the steps
  way('spindle', 'attic', { at: [7.6, -36], y: 10.8, wide: 1.2, high: 2.2 }), // a plank door on a latch of string
  way('spindle', 'gothic_cellar', { at: [7.4, -36], y: -5.2, wide: 1.3, high: 2.3, head: 'pointed' }), // the stair's foot; shavings on the last steps
  way('romanesque', 'gothic_cellar', { at: [-3.6, -40.6], y: -5.2, wide: 1.4, high: 1.4, kind: 'hatch' }), // a hole broken in the cellar's floor, a ladder standing in it
  way('romanesque', 'buried_street', { at: [7.4, -33], y: -10.8, wide: 1.5, high: 2.6, head: 'round' }), // the house door of the year 1200, on the street of the year 1200
  way('buried_street', 'old_stair', { at: [10.4, -23.4], y: -10.8, wide: 1.8, high: 2.6, head: 'segment' }), // the end of the old street toward the town, and where daylight used to come in
  way('old_stair', 'kleinstrasse', { at: [6.4, -8.4], y: 0, wide: 1.3, high: 2.3, head: 'segment', kind: 'shortcut' }), // a cellar door barred within; **way back 1**: up to the head of Kleinstrasse (which side opens it: the book)
  way('buried_street', 'packing_room', { at: [13.3, -38], y: -10.8, wide: 1.8, high: 2.6, head: 'round' }), // another house of the old street
  way('buried_street', 'stone_store', { at: [3, -54.6], y: -10.8, wide: 1.8, high: 2.6, head: 'round' }), // and another
  way('buried_street', 'dug_way', { at: [1.8, -66.4], y: -10.8, wide: 1.8, high: 2.3, head: 'broken' }), // where the street was walled off and the wall has been cut
  way('dug_way', 'under_ground', { at: [-9.6, -93.2], y: -13, wide: 2.2, high: 2.5, head: 'broken' }), // the props stop, and so do the walls
  way('under_ground', 'question_vault', { at: [-37, -104.4], y: -13, wide: 1.8, high: 2.5, head: 'round' }), // a bone-house door, met from outside its wall
  way('under_ground', 'tomb_house', { at: [18.8, -94], y: -6, wide: 1.8, high: 2.5, head: 'round' }), // the back of the family's vault, broken in from beneath
  way('tomb_house', 'lane', { at: [10.2, -87], y: 0, wide: 1.6, high: 2.8 }), // iron doors, one leaf open; out among the stones
  way('lane', 'house', { at: [-1.6, -43.9], y: 0, wide: 1.4, high: 2.4, kind: 'shortcut' }), // the back door, a beam across it on the lane's side; **way back 2**: straight through the house (which side opens it: the book)
  way('lane', null, { at: [0, -97.4], y: 0, wide: 7, high: 4.2 }), // the arena's own gate and mist; the last way
  way('writing_room', 'lane', { at: [-3.2, -43.9], y: 6.2, wide: 1.4, high: 1.8, kind: 'window' }), // the back window: the lane, the gate, the limes, the lamps nobody lit
  way('writing_room', 'kleinstrasse', { at: [-1, -28.6], y: 6.2, wide: 2.6, high: 1.9, kind: 'window' }), // the oriel over the street
];
