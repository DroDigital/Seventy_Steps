// The first draft of archives, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/archives.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'stacks',
    kind: 'cave',
    at: [-6.8, -9.5, -13],
    shape: { kind: 'poly', points: [[6.3, -9], [6.3, -18.4], [-5.6, -18.4], [-6.2, -5], [-5.8, 11], [-6.2, 19.4], [5.2, 19.4], [5.8, 7]] },
    high: 11.5,
    roof: { kind: 'cave', rise: 2.5 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[6.4, -9.2], [6.4, -18.5], [-5.7, -18.5], [-5.9, -9.2]] }, y: 0, under: 'solid' }, // the lip, under the opening
      flight([0, -9.2], [0, 13.4], 0, -9.5, 9.6, { under: 'solid', ramp: true }), // the fall of masonry
    ],
    set: [
      { id: 'block_convex_carved', at: [-3.8, -16], y: 0 }, // the first of the heap; twelve more, down the fall and outside
      { id: 'digger_camp_kit', at: [3.8, -16.8], y: 0 }, // under the lip, out of the sun: tarpaulin, water-cans, a pick
    ],
  },
  {
    id: 'hoist',
    kind: 'shaft',
    at: [-15.6, -19, 1.5],
    shape: { kind: 'round', r: 1.8 },
    high: 22.4,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'ring', inner: 0.5, y: 0 }, // the lip about the cage
      { kind: 'lift', id: 'hoist_lift1', at: [0, 0], shape: { kind: 'round', r: 1.3 }, stops: [-19, 0], look: 'cage' }, // the diggers' cage
    ],
    set: [
      { id: 'hoist_tripod_cage', at: [0, 0] }, // the cage, and over the shaft's head its three legs and drum
    ],
  },
  {
    id: 'gallery',
    kind: 'passage',
    at: [-35.2, -9.5, -27.5],
    turn: 90,
    shape: { kind: 'rect', wide: 9, long: 41.6 },
    high: 6,
    roof: { kind: 'groin', bays: [1, 5], rise: 3.2 }, // its bays are my guess
    skin,
    foes: [
      { id: 'nameless_city_reptile', at: [-1.5, 4.2] }, // crawling along the foot of the wall from round window to round window, looking up
    ],
    set: [
      { id: 'boat_car_wreck', at: [-2.5, -6.8] }, // on its side against the north wall, two thirds buried
      { id: 'relief_curvilinear_a', at: [4.3, 15.2] }, // both walls, one module to a bay between half-round piers
      { id: 'lattice_round_window', at: [4.1, 0.2] }, // in each of the three, sill a metre up
    ],
  },
  {
    id: 'catalogue',
    kind: 'hall',
    at: [-25, -9.5, -40],
    shape: { kind: 'oval', wide: 15, long: 12 },
    high: 5.6,
    roof: { kind: 'dome', rise: 2.6 },
    skin,
    foes: [
      { id: 'yithian', at: [-2, 1.5] }, // putting cases back into a vault that has no bottom; they fall through, and it takes them up again
    ],
    box: [-5.2, -1.6], // a box of cartridges, y -9.5: in the pocket of a digger's coat, hung on a knob
    set: [
      { id: 'shelf_vault_wall', at: [0, 5.4] }, // seven modules round the oval
      { id: 'case_metal_heap', at: [2.6, 2.6] }, // below the vault without a bottom
    ],
  },
  {
    id: 'reading',
    kind: 'hall',
    at: [-35, -19, -1],
    shape: { kind: 'rect', wide: 30, long: 40 },
    high: 12.6,
    roof: { kind: 'groin', bays: [4, 5], rise: 5.2 }, // its bays are my guess
    skin,
    decks: [
      slab(4, 5, 9, 14, -14), // a table, its top
      flight([6.5, -6.6], [6.5, 5], -19, -14, 2.6, { under: 'open', ramp: true }), // a bookcase fallen against it
    ],
    cache: [6, 12.6], // an Echo casket, y -14: on the table's top, beside a book as long as a man
    set: [
      { id: 'table_colossal_a', at: [6.5, 9.5] }, // the one that can be walked on
      { id: 'table_colossal_a', at: [-7, 9.5] }, // and two more, at (-42, 9) and (-23.6, 13)
      { id: 'globe_crystal_lamp', at: [-8, 6.4] }, // on the western table's top (-14), alight: the one lamp in the archives that still is
      { id: 'book_colossal_open', at: [7.4, 8], y: -14 }, // open from the top, a rod across it
      { id: 'jars_rods_writing', at: [5, 7], y: -14 }, // purplish metal, stained rods
      { id: 'shelf_wood_colossal', at: [-13.6, 11] }, // along the west and east walls, eight, floor to springing
      { id: 'lattice_round_window', at: [14.6, 9] }, // three of six metres in the east wall, seven metres up, sand standing behind their glass; one burst
    ],
  },
  {
    id: 'shaft',
    kind: 'shaft',
    at: [-59.5, -46, -6],
    shape: { kind: 'poly', points: [[-0.5, 44], [2, 34], [1.1, 26], [1.1, 17], [4, 6], [6.5, -8], [5.5, -20], [6.9, -30], [4, -42], [0.5, -42], [-1.5, -32], [-1.5, -21], [-1.9, -9], [-4.5, 4], [-5.5, 17], [-5.5, 26], [-6.5, 35], [-2.9, 44]] },
    high: 36,
    roof: { kind: 'cave', rise: 6 },
    skin,
    decks: [
      flight([1.1, 21.5], [-5.5, 21.5], -9.5, -12, 3.4, { under: 'open', ramp: true }), // a door of the shelves fallen across: the incline's gap
      flight([6.1, -12], [-1.75, -12], -19, -20.5, 3.6, { under: 'open', ramp: true }), // a slab of the reading hall, hung by its edge
      flight([5.5, -20.5], [-1.45, -20.5], -31, -32.5, 3.6, { under: 'open', ramp: true }), // three vault stones that held
    ],
    foes: [
      { id: 'hybrid_mummy', at: [-1.5, 18] }, // at the bottom of the rift, broken by a fall and still going, on its arms
    ],
    cache: [-1.9, 40.4], // an Echo casket, y -46: at the rift's northern end, where the moon reaches
    set: [
      { id: 'shelf_vault_wall', at: [-0.1, -26] }, // torn in half and hanging out of the western wall at three heights
      { id: 'block_convex_carved', at: [1.5, 4] }, // a scree of them the whole length of the bottom
    ],
  },
  {
    id: 'down',
    kind: 'stair',
    at: [-77, -20.5, -27.5],
    turn: 90,
    shape: { kind: 'rect', wide: 7, long: 20.8 },
    high: 13.6,
    roof: { kind: 'barrel', rise: 2.4 },
    skin,
    decks: [
      slab(-3.5, 8.4, 3.5, 10.4, -12, { under: 'solid' }), // the incline's upper half
      flight([0, 8.4], [0, -10], -12, -20, 7, { under: 'solid', ramp: true }), // the incline
    ],
    foes: [
      { id: 'nameless_city_reptile', at: [1.5, -5], y: -17.8 }, // lying across the incline as if it were a bank of a river
    ],
    set: [
      { id: 'relief_curvilinear_a', at: [3.1, 2], y: -14.9 }, // on the southern wall, sheared by the rift
    ],
  },
  {
    id: 'purveyors',
    kind: 'cave',
    at: [-107, -20.5, -18],
    shape: { kind: 'poly', points: [[18, 5.4], [18, 14], [10, 19.5], [-5, 20.5], [-15, 15], [-17, -4], [-16.4, -27], [0, -27], [0, -5], [9, -0.5]] },
    high: 20,
    roof: { kind: 'night' },
    skin,
    decks: [
      flight([16, 9.5], [-3, 9.5], -20.5, -12.5, 8, { under: 'solid', ramp: true }), // the mountain of debris
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-3, 14.4], [-14.6, 14.6], [-16.2, -4.4], [-0.6, -4.4], [0, 0], [-3, 4]] }, y: -12.5, under: 'solid' }, // its summit
      flight([-8, -4.4], [-8, -23.4], -12.5, -20.5, 8, { under: 'solid', ramp: true }), // its farther side
    ],
    foes: [
      { id: 'hybrid_mummy', at: [-10, 7], y: -12.5 }, // on the summit, sent out by its masters to see what the wind brings; it stands with the torch's light behind it and does not turn
      { id: 'nameless_city_reptile', at: [-3.6, -19] }, // in the dark at the foot of the farther side
    ],
    cache: [13, 16.6], // an Echo casket, y -20.5: in the pocket north of the mountain's foot, under a table of metal
    set: [
      { id: 'table_colossal_a', at: [11, 15.4] }, // overturned, bent under the fall
      { id: 'metal_ingot_stack', at: [-13.6, -24.4] }, // what the house sold: bars of the rustless metal, still stacked
    ],
  },
  {
    id: 'squeeze',
    kind: 'passage',
    at: [-98.8, -20.5, 6.4],
    shape: { kind: 'poly', points: [[-7, 0.8], [-2.2, 0.2], [1.8, 1.8], [6.6, 1.6], [6.6, 0], [2.2, 0.2], [-2, -1.4], [-7, -0.8]] },
    high: 2.3,
    roof: { kind: 'slabs' },
    skin,
  },
  {
    id: 'crypt',
    kind: 'hall',
    at: [-82, -20.5, 5],
    shape: { kind: 'round', r: 9 },
    high: 2.9,
    roof: { kind: 'dome', rise: 1.4 },
    skin,
    set: [
      { id: 'pillar_symbol_a', at: [-6, 3.4] }, // one between every two arches, eight
    ],
  },
  {
    id: 'annex',
    kind: 'hall',
    at: [-78, -20.5, -12.4],
    shape: { kind: 'round', r: 7.4 },
    high: 4.2,
    roof: { kind: 'dome', rise: 3 },
    skin,
    foes: [
      { id: 'nameless_city_reptile', at: [-2, 3.2] }, // lurks behind the pedestal, curled about the thing of clay
    ],
    box: [4.6, -2.8], // a box of cartridges, y -20.5: on the floor under the star-headed pictures
    set: [
      { id: 'pedestal_low_metal', at: [0, 0] }, // in the middle
      { id: 'clay_thing_alien', at: [0, 0] }, // on it
      { id: 'relief_sggha', at: [5.6, 3.6] }, // on the eastern wall, chiselled in the blank between two proper panels
    ],
  },
  {
    id: 'crossing',
    kind: 'passage',
    at: [-67.4, -20.5, 6],
    turn: 90,
    shape: { kind: 'rect', wide: 9, long: 8.2 },
    high: 5,
    roof: { kind: 'groin', bays: [1, 1], rise: 2.4 }, // its bays are my guess
    skin,
    set: [
      { id: 'relief_curvilinear_a', at: [-4, -0.6] }, // whole; the best of them
    ],
  },
  {
    id: 'shelves',
    kind: 'hall',
    at: [-82, -20.5, 29.4],
    shape: { kind: 'rect', wide: 32, long: 24 },
    high: 4.2,
    roof: { kind: 'slabs' },
    skin,
    foes: [
      { id: 'yithian', at: [11, 5.4] }, // gliding down the eastern aisle with a case in its nippers, reading as it goes
      { id: 'yithian', at: [-10, -5.1] }, // trying the knobs of a bent door, over and over, in the right order
    ],
    set: [
      { id: 'shelf_vault_wall', at: [2, 5.4] }, // back to back in four rows of five, making five aisles
      { id: 'shelf_vault_sprung', at: [-7, -0.6] }, // four among them, bent or burst
      { id: 'case_metal_heap', at: [7, -5.6] }, // under the burst ones
    ],
  },
  {
    id: 'incline',
    kind: 'stair',
    at: [-102, -32.5, 25],
    shape: { kind: 'rect', wide: 6, long: 32 },
    high: 16.6,
    roof: { kind: 'barrel', rise: 1.6 },
    skin,
    decks: [
      slab(-3, -16, 3, -13, -20.5, { under: 'solid' }), // the head
      flight([0, -13], [0, 13], -20.5, -32, 6, { under: 'solid', ramp: true }), // the incline to the lowest level
    ],
    set: [
      { id: 'case_metal_heap', at: [-1.6, 5], y: -28.46 }, // slid down from above
    ],
  },
  {
    id: 'deep',
    kind: 'hall',
    at: [-82, -32.5, 21],
    shape: { kind: 'rect', wide: 32, long: 26 },
    high: 4.4,
    roof: { kind: 'slabs' },
    skin,
    foes: [
      { id: 'hybrid_mummy', at: [-11, -7] }, // asleep on its feet at the end of an aisle, among fallen cases
      { id: 'nameless_city_reptile', at: [10.5, -8] }, // turning over the brittle pages in a heap with its forefeet
    ],
    // the tome Pnakotic Manuscripts at [0, -1], y -32.5: on the reading-block in the middle, open from the top
    set: [
      { id: 'shelf_vault_wall', at: [-8, 1] }, // three rows of four
      { id: 'reading_block_metal', at: [0, -1] }, // the manuscripts' stand
      { id: 'weapon_camera_guard', at: [5, 10] }, // overthrown before the way to the trap, its glass toward it
    ],
  },
  {
    id: 'trapdoor',
    kind: 'hall',
    at: [-80, -32.5, -0.4],
    shape: { kind: 'round', r: 6.8 },
    high: 4.4,
    roof: { kind: 'dome', rise: 1.4 },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[2.5, 1.2], [2.49, 1.44], [2.45, 1.69], [2.39, 1.93], [2.31, 2.16], [2.2, 2.38], [2.08, 2.59], [1.93, 2.79], [1.77, 2.97], [1.59, 3.13], [1.39, 3.28], [1.18, 3.41], [0.96, 3.51], [0.73, 3.59], [0.49, 3.65], [0.25, 3.69], [0, 3.7], [-0.25, 3.69], [-0.49, 3.65], [-0.73, 3.59], [-0.96, 3.51], [-1.18, 3.41], [-1.39, 3.28], [-1.59, 3.13], [-1.77, 2.97], [-1.93, 2.79], [-2.08, 2.59], [-2.2, 2.38], [-2.31, 2.16], [-2.39, 1.93], [-2.45, 1.69], [-2.49, 1.44], [-2.5, 1.2], [-2.49, 0.95], [-2.45, 0.71], [-2.39, 0.47], [-2.31, 0.24], [-2.2, 0.02], [-2.08, -0.19], [-1.93, -0.39], [-1.77, -0.57], [-1.59, -0.73], [-1.39, -0.88], [-1.18, -1], [-0.96, -1.11], [-0.73, -1.19], [-0.49, -1.25], [-0.25, -1.29], [0, -1.3], [0.25, -1.29], [0.49, -1.25], [0.73, -1.19], [0.96, -1.11], [1.18, -1], [1.39, -0.88], [1.59, -0.73], [1.77, -0.57], [1.93, -0.39], [2.08, -0.19], [2.2, 0.02], [2.31, 0.24], [2.39, 0.47], [2.45, 0.71], [2.49, 0.95]] } }, // the open trap
    ],
    foes: [
      { id: 'flying_polyp', at: [-2.6, 4] }, // half out of the trap, half not there; the dust shows where it stands
    ],
    set: [
      { id: 'trapdoor_banded_open', at: [0, -2.8] }, // the lid, thrown back northward from the trap; its four metal bands torn like paper
      { id: 'yithian_husk', at: [4.4, -3] }, // the guard
    ],
  },
  {
    id: 'earth_race',
    kind: 'hall',
    at: [-85, -32.5, 39],
    shape: { kind: 'rect', wide: 15, long: 7 },
    high: 8.6,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(-7.5, -3.5, 7.5, -1.9, -28), // the upper shelf, its doors sprung
      { kind: 'ladder', at: [1, -1.4], face: 180, y0: -32.5, y1: -28 }, // the knobs and the edges of an open door (it faces the nearest wall, 2.1 m off: see the book)
    ],
    // the tome The Case of the Earth Race at [-5.6, -2.7], y -28: on the upper shelf, in its own case, pulled half out
    // the hoard (4200 echoes, 2 stones) at [6, -2.7], y -28: at the shelf's other end
    set: [
      { id: 'shelf_vault_sprung', at: [1, -2.6] }, // the shelf that is climbed
      { id: 'case_metal_heap', at: [5, 1.6] }, // lately fallen
    ],
  },
  {
    id: 'machines',
    kind: 'hall',
    at: [-35, -31, -1],
    shape: { kind: 'rect', wide: 30, long: 40 },
    high: 7,
    roof: { kind: 'barrel', rise: 3 },
    skin,
    foes: [
      { id: 'yithian', at: [9, 12] }, // at the one engine that still turns, tending it
      { id: 'hybrid_mummy', at: [-8, -7] }, // among the metal, with a rod in its hand it does not know the use of
    ],
    box: [13, -17.6], // a box of cartridges, y -31: in the corner, behind the fallen vaulting
    set: [
      { id: 'engine_colossal_a', at: [-5, 9] }, // three, half buried
      { id: 'engine_vitreous_b', at: [10.4, 15] }, // the one that turns
      { id: 'block_convex_carved', at: [-1, -5] }, // the fallen vaulting, a bank of it across the middle, open on both sides
    ],
  },
  {
    id: 'return',
    kind: 'shaft',
    at: [-35, -46, 34],
    shape: { kind: 'round', r: 12.6 },
    high: 34,
    roof: { kind: 'dome', rise: 3 },
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 4, r1: 12, y0: -46, y1: -19, from: 270, sweep: 810, ramp: true }, // the wound incline
    ],
    foes: [
      { id: 'flying_polyp', at: [5.4, -8.4] }, // at the foot of the wound incline: one hears it for a whole turn before one is down
    ],
    set: [
      { id: 'relief_curvilinear_a', at: [0, 3.8] }, // winding up the pier
      { id: 'boat_car_wreck', at: [7, -1.5] }, // at the bottom, where it ran down
    ],
  },
  {
    id: 'basalt',
    kind: 'hall',
    at: [-57, -46, 47],
    shape: { kind: 'rect', wide: 14, long: 17 },
    high: 6.4,
    roof: { kind: 'slabs' },
    skin,
    set: [
      { id: 'column_basalt_square', at: [-3.6, 4] }, // four, tapering, without a mark
      { id: 'trapdoor_banded_sealed', at: [3.6, -2] }, // in the floor, whole: the only one that held
    ],
  },
  {
    id: 'sill',
    kind: 'passage',
    at: [-69.8, -46, 51],
    turn: 90,
    shape: { kind: 'rect', wide: 4.6, long: 9.2 },
    high: 7,
    roof: { kind: 'slabs' },
    skin,
    set: [
      { id: 'basalt_door_leaf', at: [1.6, -2.2] }, // fallen inward flat against the wall
    ],
  },
  {
    id: 'vault',
    kind: 'hall',
    at: [-98, -46, 74],
    shape: { kind: 'round', r: 30.5 },
    high: 27,
    roof: { kind: 'corbel', rise: 9 },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-7.6, -23.4], [-7.62, -23.07], [-7.67, -22.74], [-7.75, -22.41], [-7.86, -22.1], [-8, -21.8], [-8.17, -21.51], [-8.37, -21.24], [-8.6, -21], [-8.84, -20.77], [-9.11, -20.57], [-9.4, -20.4], [-9.7, -20.26], [-10.01, -20.15], [-10.34, -20.06], [-10.67, -20.02], [-11, -20], [-11.33, -20.02], [-11.66, -20.06], [-11.99, -20.15], [-12.3, -20.26], [-12.6, -20.4], [-12.89, -20.57], [-13.16, -20.77], [-13.4, -21], [-13.63, -21.24], [-13.83, -21.51], [-14, -21.8], [-14.14, -22.1], [-14.25, -22.41], [-14.33, -22.74], [-14.38, -23.07], [-14.4, -23.4], [-14.38, -23.73], [-14.33, -24.06], [-14.25, -24.39], [-14.14, -24.7], [-14, -25], [-13.83, -25.29], [-13.63, -25.56], [-13.4, -25.8], [-13.16, -26.03], [-12.89, -26.23], [-12.6, -26.4], [-12.3, -26.54], [-11.99, -26.65], [-11.66, -26.73], [-11.33, -26.78], [-11, -26.8], [-10.67, -26.78], [-10.34, -26.73], [-10.01, -26.65], [-9.7, -26.54], [-9.4, -26.4], [-9.11, -26.23], [-8.84, -26.03], [-8.6, -25.8], [-8.37, -25.56], [-8.17, -25.29], [-8, -25], [-7.86, -24.7], [-7.75, -24.39], [-7.67, -24.06], [-7.62, -23.73]] } }, // the aperture
    ],
    ring: { at: [0, 0], r: 22 },
    set: [
      { id: 'trapdoor_banded_open', at: [-4, -25.4] }, // beside the aperture, its bands burst from beneath
      { id: 'yithian_husk', at: [19, -18] }, // five along the eastern wall, where a wind laid them
      { id: 'weapon_camera_guard', at: [15, -21] }, // two, crushed flat
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('stacks', null, { at: [0, 0], y: 0, wide: 4.2, high: 3.4, head: 'broken' }), // the rift among the blocks that Peaslee opened
  way('hoist', 'stacks', { at: [-13.2, 1.5], y: 0, wide: 1.6, high: 2.4, kind: 'shortcut' }), // a gap in the blocks shored with pit-props; the cage stands below until it is sent up from the reading hall
  way('hoist', 'reading', { at: [-18.8, 1.5], y: -19, wide: 1.8, high: 2.6, head: 'broken' }), // the hole the diggers broke in the east wall
  way('stacks', 'gallery', { at: [-13.7, -28.6], y: -9.5, wide: 7, high: 6, head: 'round' }),
  way('gallery', 'catalogue', { at: [-25, -33], y: -9.5, wide: 3.6, high: 6, head: 'round' }),
  way('gallery', 'reading', { at: [-26, -22], y: -8.4, wide: 3.4, high: 3.4, head: 'round', kind: 'window' }), // round, latticed with stout bars; one looks down on the tables
  way('gallery', 'reading', { at: [-35, -22], y: -8.4, wide: 3.4, high: 3.4, head: 'round', kind: 'window' }), // the same
  way('gallery', 'reading', { at: [-44, -22], y: -8.4, wide: 3.4, high: 3.4, head: 'round', kind: 'window' }), // the same, its lattice torn outward
  way('gallery', 'shaft', { at: [-57.2, -27.5], y: -9.5, wide: 7, high: 5.4, head: 'broken' }),
  way('shaft', 'down', { at: [-65.8, -27.5], y: -12, wide: 6, high: 6.4, head: 'broken' }),
  way('down', 'purveyors', { at: [-88.2, -27.5], y: -20.5, wide: 6, high: 6.4, head: 'broken' }),
  way('purveyors', 'squeeze', { at: [-106.4, 6.4], y: -20.5, wide: 1.4, high: 2.2, head: 'broken' }),
  way('squeeze', 'crypt', { at: [-91.6, 5.6], y: -20.5, wide: 1.4, high: 2.2, head: 'broken' }),
  way('crypt', 'annex', { at: [-80.4, -4.6], y: -20.5, wide: 2.4, high: 2.8, head: 'round' }),
  way('crypt', 'crossing', { at: [-72.4, 5.6], y: -20.5, wide: 2.6, high: 2.8, head: 'round' }),
  way('crypt', 'shelves', { at: [-82, 15.7], y: -20.5, wide: 2.6, high: 2.8, head: 'round' }),
  way('crossing', 'shaft', { at: [-62.4, 6], y: -20.5, wide: 5, high: 5.4, head: 'broken' }),
  way('shaft', 'reading', { at: [-51.7, 6], y: -19, wide: 5, high: 8, head: 'round' }), // one of the "high arched doors"
  way('shelves', 'incline', { at: [-98.5, 39.4], y: -20.5, wide: 2.8, high: 3, head: 'round' }),
  way('incline', 'deep', { at: [-98.5, 10.6], y: -32.5, wide: 2.8, high: 3, head: 'round' }),
  way('deep', 'trapdoor', { at: [-80, 7.2], y: -32.5, wide: 3, high: 3, head: 'round' }),
  way('deep', 'earth_race', { at: [-88, 34.8], y: -32.5, wide: 1.6, high: 2.4, head: 'broken' }), // hidden (insight 22, as today): a shelf-door that gives upon no shelf
  way('deep', 'shaft', { at: [-63.5, 14.5], y: -32.5, wide: 4, high: 4, head: 'round' }),
  way('shaft', 'machines', { at: [-52, 14.5], y: -31, wide: 4, high: 5, head: 'broken' }),
  way('return', 'reading', { at: [-35, 20.2], y: -19, wide: 6, high: 6.6, head: 'round', kind: 'shortcut' }), // a wedge of fallen vaulting, held up by one metal rod on the incline's side
  way('machines', 'return', { at: [-35, 20.2], y: -31, wide: 6, high: 6, head: 'round' }),
  way('return', 'basalt', { at: [-48.7, 39.6], y: -46, wide: 3, high: 3.6 }), // broken through the wall by nobody of the Great Race
  way('shaft', 'basalt', { at: [-57.2, 37.2], y: -46, wide: 3, high: 4, head: 'broken' }),
  way('basalt', 'sill', { at: [-64.6, 51], y: -46, wide: 3.6, high: 5.4, head: 'trapezoid' }),
  way('sill', 'vault', { at: [-75.2, 51.2], y: -46, wide: 4, high: 6.6, head: 'trapezoid' }), // one of the "huge doors"; the mist stands in it
];
