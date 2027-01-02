// The first draft of sentinel_hill, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/sentinel_hill.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  // round prints a metre and a half broad in the strip, half filled with water
  {
    id: 'path',
    kind: 'court',
    at: [-0.3, 0, -7.8],
    shape: { kind: 'poly', points: [[-2.7, -7.3], [3.3, -7.3], [12.3, -3.8], [15.3, 5.7], [-14.7, 5.7], [-12.7, -3.8]] },
    high: 8,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([0.3, -2.3], [0.3, 5.7], 0, 3, 6, { under: 'solid', ramp: true }), // the bank, trodden down by it
    ],
    pits: [
      { kind: 'pool', at: [0, 0], shape: { kind: 'poly', points: [[-3.1, -2.7], [-3.1, -3.9], [-12.6, -3.9], [-12.6, -2.7]] }, y: -0.45, water: -0.15 }, // the brook: water a foot deep between grass banks: how deep, the book
      { kind: 'pool', at: [0, 0], shape: { kind: 'poly', points: [[12.2, -2.7], [12.2, -3.9], [3.7, -3.9], [3.7, -2.7]] }, y: -0.45, water: -0.15 }, // the brook: water a foot deep, east of the strip; under the strip it runs beneath trodden mud: how deep, the book
    ],
    foes: [
      { id: 'martense_degenerate', at: [8.9, -1.8] }, // stoops in the brook, its arms in it to the elbows, washing something
    ],
    set: [
      { id: 'sapling_crushed', at: [-1.7, -3.6] }, // along the strip, every stem pointing up the hill
      { id: 'sapling_crushed', at: [1.9, -0.2], y: 0.8 }, // the same
      { id: 'sapling_crushed', at: [-1.1, 3.2], y: 2.06 }, // the same
      { id: 'bridge_plank_brook', at: [5.2, -1.8] }, // over the brook, beside the strip, untouched: its length north to south
      { id: 'log_rotten_a', at: [-9.1, -1.2] }, // by the brook
      { id: 'rubble_fieldstone_a', at: [-4.1, -4.8] }, // the wall, thrown forward
      { id: 'rubble_fieldstone_a', at: [-1.3, -5.4] }, // the wall, thrown forward
      { id: 'rubble_fieldstone_a', at: [3.7, -5] }, // the wall, thrown forward
      { id: 'rubble_fieldstone_a', at: [5.7, -4.8] }, // the wall, thrown forward
      { id: 'wall_tumbled_a', at: [-6.1, -5.4] }, // to both sides of the gap
      { id: 'wall_tumbled_a', at: [-8.9, -4.6] }, // to both sides of the gap
      { id: 'wall_tumbled_a', at: [6.7, -5.7] }, // to both sides of the gap
      { id: 'wall_tumbled_a', at: [9.3, -4.6] }, // to both sides of the gap
    ],
  },
  // the strip crosses it at x -4.8 to 4.8 and stands up against the cliff there
  {
    id: 'terrace',
    kind: 'court',
    at: [-0.9, 3, -22.8],
    shape: { kind: 'poly', points: [[-24.1, -6.8], [23.9, -6.8], [25.9, -0.8], [20.9, 7.2], [-19.1, 7.2], [-26.1, 1.2]] },
    high: 30,
    roof: { kind: 'sky' },
    skin,
    // the sign `dunwich_sentinel`, "Sentinel Terrace" (rest) at [-19.1, -1.8], y 3: at the west end, a flat stone before it
    set: [
      { id: 'telescope_tripod', at: [7.3, -0.8] }, // beside the strip, trained on the cliff's brink
      { id: 'wagon_farm_shaft', at: [17.9, -1.8] }, // its east end
      { id: 'firepit_a', at: [11.5, -2.8] }, // cold
      { id: 'sapling_crushed', at: [-1.5, -4.8] }, // along the strip
      { id: 'sapling_crushed', at: [2.9, -1.8] }, // along the strip
      { id: 'sapling_crushed', at: [-0.7, 1.8] }, // along the strip
      { id: 'sapling_crushed', at: [3.3, 5.2] }, // along the strip
      { id: 'rock_granite_erratic_a', at: [-14.7, 6.2] }, // over the mouth in the bank
      { id: 'rock_granite_cluster_a', at: [-24.1, -0.8] }, // its west and east edges
      { id: 'rock_granite_cluster_a', at: [23.9, -2.8] }, // its west and east edges
      { id: 'rubble_fieldstone_a', at: [-11.1, -5.4] }, // on the bank
      { id: 'rubble_fieldstone_a', at: [12.9, -5.4] }, // on the bank
      { id: 'wall_tumbled_a', at: [-17.1, -5.8] }, // along the bank
      { id: 'wall_tumbled_a', at: [19.9, -5.4] }, // along the bank
    ],
  },
  // trap: the hill's breath (gas, and the mind) at (-9, -44), the floor between the walls
  {
    id: 'hollow',
    kind: 'cave',
    at: [-11.7, 3, -41.1],
    shape: { kind: 'cave', points: [[-6.3, -9.1], [2.2, -9.8], [4.2, -3.1], [5.2, 4.9], [9.2, 7.9], [9.7, 10.4], [3.7, 10.5], [-0.3, 7.9], [-5.3, 1.9], [-8.3, -4.1]] },
    high: 3,
    roof: { kind: 'cave', rise: 2 },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [-1.9, -1.1] }, // sits in the widening with its back to one, rocking
    ],
  },
  // the rent is a fall to death; three times in a minute it groans and breathes; the hidden slab is in the north wall over the gallery
  {
    id: 'circle',
    kind: 'cave',
    at: [0, 3, -66],
    shape: { kind: 'round', r: 13 },
    high: 19,
    roof: { kind: 'cave', rise: 5.5 },
    skin,
    decks: [
      { kind: 'ring', inner: 4, y: 14 }, // the gallery
      { kind: 'ladder', at: [1.6, -8.65], face: 173, y0: 3, y1: 14, look: 'wood' }, // the notched trunk: it lies on the gallery till it is pushed over the edge (it faces the nearest wall, 4.1 m off: see the book)
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-9.6, 4.4], [-4, 5], [1, 3.4], [6.4, 0.4], [6.2, -0.2], [1.4, 0.6], [-3.4, 2], [-9.4, 3.6]] } }, // the rent, no bottom found
    ],
    foes: [
      { id: 'martense_degenerate', at: [3, -1.4] }, // lies on its belly at the rent, its head over the edge, listening
      { id: 'thousand_young', at: [8, -7.6], y: 14 }, // stands on the gallery, south-east, black on black, taken for a pillar of the rock till it lifts a foot
    ],
    box: [8, 0.6], // a box of cartridges, y 3: at the east end of the rent, behind the listener
    set: [
      { id: 'ladder_notched', at: [0, -11.6], y: 14 }, // on the gallery at the gap in the south
      { id: 'cartridge_box_a', at: [8, 0.6] }, // at the east end of the rent
    ],
  },
  {
    id: 'barrow',
    kind: 'hall',
    at: [-21, 3.4, -66],
    shape: { kind: 'oval', wide: 11, long: 9 },
    high: 2.6,
    roof: { kind: 'corbel', rise: 3 },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [-2, 0.4] }, // gnaws, at the edge of the heap
      { id: 'martense_degenerate', at: [0.6, 0.2] }, // gnaws beside it
    ],
    // ordinary spoil at [2.6, -2.6], y 3.4: in the stone box by the south way
    set: [
      { id: 'barrow_mouth', at: [5, 0] }, // about its two ways
      { id: 'barrow_mouth', at: [-1, -4] }, // about its two ways
      { id: 'stone_box', at: [3.4, 2] }, // against the north wall and by the south way
      { id: 'stone_box', at: [2.6, -2.8] }, // against the north wall and by the south way
      { id: 'bone_mound', at: [-0.8, 2.8] }, // by the gnawers, against the north wall
      { id: 'bones_ribcage_a', at: [-4, -1.6] }, // cattle, by the west wall
      { id: 'bones_ribcage_a', at: [-3, -2.8] }, // cattle, by the west wall
      { id: 'bones_limb_a', at: [-4.9, 0.4] }, // in the niches, sorted
      { id: 'bones_limb_a', at: [4.1, -1.4] }, // in the niches, sorted
      { id: 'bones_limb_a', at: [1.4, -3.4] }, // in the niches, sorted
    ],
  },
  {
    id: 'scarp',
    kind: 'stair',
    at: [-22, 3.4, -54],
    shape: { kind: 'rect', wide: 2.6, long: 13 },
    high: 11.2,
    roof: { kind: 'night' },
    skin,
    decks: [
      flight([0, 5.7], [0, -5.5], 3.4, 12, 2.6, { under: 'solid' }),
      slab(-1.3, -6.5, 1.3, -5.5, 12, { under: 'solid' }), // the head
    ],
    set: [
      { id: 'bones_limb_a', at: [0.8, -6], y: 12 }, // at the head, to one side
    ],
  },
  // trap: boulders come down it from the north end to the south; three hollows to stand in, in the rock wall on the east at z -52, -64 and -77
  {
    id: 'ledge',
    kind: 'court',
    at: [-33.4, 12, -64.2],
    shape: { kind: 'poly', points: [[8.4, -20.2], [8.4, -11.7], [3.9, -7.2], [3.4, 19.8], [5.4, 23.4], [-2.6, 23.4], [-6, 13.8], [-6, -6.2], [-3.6, -19.2]] },
    high: 7,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([-0.6, 15.8], [-0.6, 20.8], 12, 14, 9, { under: 'solid', ramp: true }), // its last metres rise
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[5.4, 23.4], [-2.6, 23.4], [-3.52, 20.8], [3.96, 20.8]] }, y: 14, under: 'solid' }, // the north end
    ],
    foes: [
      { id: 'martense_degenerate', at: [-2.6, 1.8] }, // on watch over the valley, behind the only big boulder
    ],
    set: [
      { id: 'standing_stone_small', at: [-3.6, -15.2] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-3.66, -11] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-3.72, -6.8] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-3.78, -2.6] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-3.84, 1.6] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-3.9, 5.8] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-3.96, 10] }, // in a line along its foot
      { id: 'standing_stone_small', at: [-4.02, 14.2] }, // in a line along its foot
      { id: 'growth_bluegrey', at: [2, -6.2] }, // under the rock wall
      { id: 'growth_bluegrey', at: [1.3, -4] }, // under the rock wall
      { id: 'growth_bluegrey', at: [0.6, -1.8] }, // under the rock wall
      { id: 'growth_bluegrey', at: [2, 0.4] }, // under the rock wall
      { id: 'growth_bluegrey', at: [1.3, 2.6] }, // under the rock wall
      { id: 'growth_bluegrey', at: [0.6, 4.8] }, // under the rock wall
      { id: 'growth_bluegrey', at: [2, 7] }, // under the rock wall
      { id: 'growth_bluegrey', at: [1.3, 9.2] }, // under the rock wall
      { id: 'growth_bluegrey', at: [0.6, 11.4] }, // under the rock wall
      { id: 'growth_bluegrey', at: [2, 13.6] }, // under the rock wall
      { id: 'rock_granite_erratic_a', at: [-3, -0.6] }, // the watcher sits behind it
      { id: 'rock_granite_ledge_a', at: [2.4, -0.2] }, // in the leaning face
      { id: 'rock_granite_ledge_a', at: [2.4, 9.8] }, // in the leaning face
      { id: 'rock_granite_ledge_a', at: [5.4, -11.6] }, // in the leaning face
      { id: 'rock_granite_cluster_a', at: [-5.4, -2.2] }, // its outer edge
      { id: 'rock_granite_cluster_a', at: [-5.4, 7.8] }, // its outer edge
    ],
  },
  {
    id: 'lookout',
    kind: 'court',
    at: [-27, 14, -98],
    shape: { kind: 'round', r: 9 },
    high: 7,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'mi_go', at: [0, 2.4] }, // at work on the leaning column, cutting something loose
      { id: 'martense_degenerate', at: [2.6, -1] }, // holds the ladder for it
    ],
    cache: [-2.8, 3], // an Echo casket, y 14: in the lee of the leaning column
    set: [
      { id: 'column_rough_b', at: [0, 0] }, // the leaning one in the middle
      { id: 'scaffold_poles', at: [0, 0] }, // about it
      { id: 'standing_stone_small', at: [-6, -4] }, // 
      { id: 'standing_stone_small', at: [-7, 2] }, // 
      { id: 'standing_stone_small', at: [5, 6] }, // 
      { id: 'casket_echo_a', at: [-2.8, 3] }, // 
    ],
  },
  {
    id: 'cleft',
    kind: 'passage',
    at: [-14.8, 14, -83.5],
    turn: 139.8,
    shape: { kind: 'rect', wide: 2.6, long: 17.5 },
    high: 3.4,
    roof: { kind: 'cave', rise: 0.6 },
    skin,
  },
  {
    id: 'altar',
    kind: 'cave',
    at: [0, 14, -85.5],
    shape: { kind: 'round', r: 5.2 },
    high: 3.5,
    roof: { kind: 'cave', rise: 3.5 },
    skin,
    // the tome *Old Whateley's Ledger* at [1.6, 2.1], y 14: on the bench
    // the hoard, 1,400 Echoes at [2.6, 2.5], y 14: under the bench
    set: [
      { id: 'altar_rock_a', at: [2, 2.5] }, // a bench, the tome on it
      { id: 'barrel_oak_a', at: [-3, 2.5] }, // pitch-torches in it
      { id: 'sacks_a', at: [-4, -0.5] }, // 
      { id: 'sacks_a', at: [-3.6, -2.1] }, // 
      { id: 'bones_limb_a', at: [-3.4, -1.1] }, // through a sack
    ],
  },
  {
    id: 'standing',
    kind: 'cave',
    at: [21.5, 14, -66],
    shape: { kind: 'oval', wide: 13, long: 22 },
    high: 5,
    roof: { kind: 'cave', rise: 2 },
    skin,
    foes: [
      { id: 'thousand_young', at: [3.3, -1.4] }, // among the three that stand: the fourth; it moves when one has gone by
    ],
    set: [
      { id: 'column_on_bed', at: [-2.5, -6.4] }, // in two rows, their length north to south
      { id: 'column_on_bed', at: [-2.5, 6.4] }, // in two rows, their length north to south
      { id: 'column_on_bed', at: [2.7, 5.8] }, // in two rows, their length north to south
      { id: 'column_on_bed', at: [2.3, -6.6] }, // in two rows, their length north to south
      { id: 'column_on_bed', at: [0.1, -0.6] }, // in two rows, their length north to south
      { id: 'quarry_face', at: [-4.9, -5.8] }, // along the two long walls
      { id: 'quarry_face', at: [-4.9, 5.8] }, // along the two long walls
      { id: 'quarry_face', at: [5.3, -4.4] }, // along the two long walls
      { id: 'quarry_face', at: [5.3, 3.6] }, // along the two long walls
      { id: 'menhir_granite_a', at: [5.4, -0.4] }, // leaning on the wall, made and not carried
      { id: 'menhir_granite_a', at: [3.5, 8] }, // leaning on the wall, made and not carried
      { id: 'menhir_granite_a', at: [-0.1, -10.2] }, // leaning on the wall, made and not carried
    ],
  },
  // water down the steps
  {
    id: 'climb',
    kind: 'stair',
    at: [21.5, 14, -85],
    shape: { kind: 'rect', wide: 3, long: 13 },
    high: 11,
    roof: { kind: 'cave', rise: 0.4 },
    skin,
    decks: [
      flight([0, -5.5], [0, 5.5], 14, 22, 3, { under: 'solid' }),
      slab(-1.5, 5.5, 1.5, 6.5, 22, { under: 'solid' }), // the head
    ],
  },
  // trap: boulders from the summit's rim at the corner about (30, -100)
  {
    id: 'stones',
    kind: 'court',
    at: [30.4, 22, -84.5],
    shape: { kind: 'poly', points: [[-16.4, 9.5], [-16.4, 21.5], [-2.4, 23.5], [7.6, 13.5], [9, -4.5], [9, -20.5], [7.1, -34], [0.1, -34], [0.1, 1.5], [-3.4, 8.5]] },
    high: 6,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'mi_go', at: [4.2, -12.5] }, // settled on a fallen column, its wings half open
      { id: 'martense_degenerate', at: [-4.4, 16.5] }, // drags a calf's leg along the shelf
    ],
    set: [
      { id: 'menhir_granite_b', at: [1.6, 14.5] }, // fallen, over and under them
      { id: 'menhir_granite_b', at: [3.2, 5.5] }, // fallen, over and under them
      { id: 'menhir_granite_b', at: [6, -12.5] }, // fallen, over and under them
      { id: 'menhir_granite_b', at: [2.6, -24.5] }, // fallen, over and under them
      { id: 'column_broken_knee', at: [5, -3.5] }, // among the fallen
      { id: 'rock_granite_erratic_a', at: [-0.4, 19.1] }, // at the bend
      { id: 'rock_granite_erratic_a', at: [-5.8, 12.5] }, // at the bend
      { id: 'rock_granite_cluster_a', at: [7.6, 7.5] }, // its outer edge
      { id: 'rock_granite_cluster_a', at: [8.2, -14.5] }, // its outer edge
      { id: 'rock_granite_ledge_a', at: [0.6, -0.5] }, // at the summit's foot
      { id: 'rock_granite_ledge_a', at: [0.6, -18.5] }, // at the summit's foot
      { id: 'growth_bluegrey', at: [3.6, -30.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [5.84, -25.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [1.33, -20.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [3.64, -15.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [5.82, -10.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [1.31, -5.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [3.69, -0.5] }, // among the fallen columns
      { id: 'growth_bluegrey', at: [5.8, 4.5] }, // among the fallen columns
      { id: 'log_rotten_a', at: [1.2, -32.3] }, // drawn aside at the foot
    ],
  },
  // open to the night
  {
    id: 'ascent',
    kind: 'stair',
    at: [34, 22, -42.8],
    shape: { kind: 'rect', wide: 3, long: 12 },
    high: 10,
    roof: { kind: 'night' },
    skin,
    decks: [
      flight([0, 5.2], [0, -4.4], 22, 29, 3, { under: 'solid' }),
      slab(-1.5, -6, 1.5, -4.4, 29, { under: 'solid' }), // the head
    ],
    set: [
      { id: 'rope_coil_a', at: [1, -5.4], y: 29 }, // let down
    ],
  },
  // the brink is its south edge, x 6 to 31; the strip as seen from above falls from (5, -37)
  {
    id: 'crown',
    kind: 'court',
    at: [18.7, 29, -38.3],
    shape: { kind: 'poly', points: [[-12.4, -6.3], [12.3, -6.3], [12.3, 3.7], [5.3, 7.7], [-4.7, 7], [-12.4, 3.8]] },
    high: 6,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([-7.7, 4.1], [-7.7, 5.6], 29, 29.7, 3, { under: 'solid' }), // two steps of rock up to the ring
    ],
    set: [
      { id: 'sprayer_insect', at: [1.9, 0.7] }, // empty
      { id: 'rifle_case', at: [0.7, 1.9] }, // open
      { id: 'rope_coil_a', at: [-11.3, -3.7] }, // tied to the boulder
      { id: 'rock_granite_cluster_a', at: [-11.5, -5.3] }, // at the brink; along the south edge
      { id: 'rock_granite_cluster_a', at: [3.3, -5.3] }, // at the brink; along the south edge
      { id: 'growth_bluegrey', at: [-9.7, -5.5] }, // at the brink
      { id: 'growth_bluegrey', at: [-5.3, -5.3] }, // at the brink
      { id: 'growth_bluegrey', at: [-1.7, -5.5] }, // at the brink
      { id: 'growth_bluegrey', at: [8.3, -4.9] }, // at the brink
    ],
  },
  {
    id: 'sheer',
    kind: 'shaft',
    at: [0, 3, -36],
    shape: { kind: 'rect', wide: 10, long: 9 },
    high: 30,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-5, 0.5, 5, 4.5, 11.5, { under: 'solid' }), // the first shelf
      slab(-5, 2.3, 5, 4.5, 20, { under: 'solid' }), // the second shelf
      slab(2.6, -0.2, 5, 4.5, 29), // the brink
      { kind: 'ladder', at: [-2, 0.2], face: 270, y0: 3, y1: 11.5, look: 'rope' }, // rope, thrown down from the crown; one faces north on it (it faces the nearest wall, 3 m off: see the book)
      { kind: 'ladder', at: [0, 2], face: 0, y0: 11.5, y1: 20, look: 'rope' }, // rope; one faces north on it (it faces the nearest wall, 2.5 m off: see the book)
      { kind: 'ladder', at: [2.3, 3.4], face: 0, y0: 20, y1: 29, look: 'rope' }, // rope; one faces east on it, and steps off on the brink (it faces the nearest wall, 1.1 m off: see the book)
    ],
    set: [
      { id: 'sapling_crushed', at: [3.6, 1.4], y: 11.5 }, // pressed into the rock
      { id: 'sapling_crushed', at: [-3.4, 3.4], y: 20 }, // the same
      { id: 'rope_coil_a', at: [-3.6, 1.4], y: 11.5 }, // on the first shelf
    ],
  },
  // the way up is between the two tallest pillars, at (11, -45.2); the table-rock on the axis at the north end; the strip comes over the rim at (-2.7, -43)
  {
    id: 'summit',
    kind: 'court',
    at: [0, 30, -66],
    shape: { kind: 'oval', wide: 40, long: 48 },
    high: 14,
    roof: { kind: 'sky' },
    skin,
    ring: { at: [0, -4.5], r: 17.5 },
    set: [
      { id: 'table_rock', at: [0, 18.5] }, // on the axis, outside the ring
      { id: 'bone_mound', at: [-4.6, 18.8] }, // about it on three sides
      { id: 'bone_mound', at: [4.6, 18.8] }, // about it on three sides
      { id: 'bone_mound', at: [0, 22] }, // about it on three sides
      { id: 'bones_ribcage_a', at: [3.4, 17] }, // on the mound
      { id: 'pyre_burned', at: [-9.5, 14.5] }, // west of the stone; the fire on it
      { id: 'column_rough_a', at: [6.67, 21.99] }, // round the rim
      { id: 'column_rough_a', at: [17.22, 10.99] }, // round the rim
      { id: 'column_rough_a', at: [18.55, -7.23] }, // round the rim
      { id: 'column_rough_a', at: [12.53, -17.93] }, // round the rim
      { id: 'column_rough_a', at: [-12.53, -17.93] }, // round the rim
      { id: 'column_rough_a', at: [-19.31, -3.26] }, // round the rim
      { id: 'column_rough_a', at: [-6.67, 21.99] }, // round the rim
      { id: 'column_rough_b', at: [12.79, 17.66] }, // round the rim, between
      { id: 'column_rough_b', at: [19.43, 2.04] }, // round the rim, between
      { id: 'column_rough_b', at: [-16.89, -11.7] }, // round the rim, between
      { id: 'column_rough_b', at: [-16.89, 11.7] }, // round the rim, between
      { id: 'column_broken_knee', at: [-2.7, -23.05] }, // where the strip comes up; it lies along the rim
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('path', null, { at: [0, -0.4], y: 0, wide: 4, high: 3 }), // a gap in a tumbled stone wall, thirty feet of it gone
  way('path', 'terrace', { at: [0, -14.8], y: 3, wide: 6, high: 4 }), // the bank, trodden down
  way('terrace', 'hollow', { at: [-14, -30.8], y: 3, wide: 3, high: 3, head: 'broken' }), // a mouth in the hill under a fallen boulder
  way('terrace', 'sheer', { at: [0, -30.7], y: 3, wide: 9.6, high: 29 }), // no wall at all: the swath's cliff, seen from the terrace to its brink
  way('hollow', 'circle', { at: [-4.4, -52.4], y: 3, wide: 2.2, high: 2.6, head: 'broken' }), // a split between two rocks
  way('circle', 'barrow', { at: [-14.2, -66], y: 3.4, wide: 1.4, high: 2.2, head: 'slab' }), // a low lintelled creep-way
  way('barrow', 'scarp', { at: [-22, -60.9], y: 3.4, wide: 1.4, high: 2.2, head: 'slab' }), // the same, on the south
  way('scarp', 'ledge', { at: [-24.2, -49], y: 12, wide: 2, high: 2.6, head: 'broken' }), // out into the wind
  way('ledge', 'lookout', { at: [-31, -88.2], y: 14, wide: 5, high: 4 }), // between two boulders
  way('lookout', 'cleft', { at: [-20.8, -90.8], y: 14, wide: 2, high: 2.8, head: 'broken' }), // a crack that goes in
  way('cleft', 'circle', { at: [-8.9, -76], y: 14, wide: 2, high: 2.8, head: 'broken' }), // on to the gallery
  way('circle', 'altar', { at: [0, -79.6], y: 14, wide: 1.2, high: 2.2, head: 'broken' }), // hidden (insight 8); a slab like the wall
  way('circle', 'standing', { at: [14, -66], y: 14, wide: 3, high: 3.4, head: 'trapezoid' }), // squared by hands
  way('standing', 'climb', { at: [21.5, -77.8], y: 14, wide: 2, high: 2.6, head: 'slab' }),
  way('climb', 'stones', { at: [21.5, -92.3], y: 22, wide: 2, high: 2.8, head: 'broken' }), // out again
  way('stones', 'ascent', { at: [34, -49.7], y: 22, wide: 2.4, high: 3 }), // between two leaning columns
  way('ascent', 'crown', { at: [31.7, -38], y: 29, wide: 2, high: 3 }),
  way('crown', 'sheer', { at: [5.6, -37], y: 29, wide: 2, high: 3, kind: 'shortcut' }), // the ropes lie coiled here, tied to a boulder: thrown down from above
  way('crown', 'summit', { at: [11, -45.2], y: 29.7, wide: 3, high: 5 }), // the mist; between the two southern pillars of the ring
];
