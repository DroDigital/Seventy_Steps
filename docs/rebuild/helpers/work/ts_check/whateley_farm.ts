// The first draft of whateley_farm, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/whateley_farm.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  // the round prints go from the burst west end over the west wall; the runway's gate is barred from the other side; the house's door is timbered within
  {
    id: 'yard',
    kind: 'court',
    at: [-10.6, 0, -27.3],
    shape: { kind: 'poly', points: [[8.1, -26.8], [13.1, -26.8], [24.6, -21.3], [24.6, 17.5], [8.2, 17.5], [8, 23.7], [-23.2, 23.7], [-27.4, 16.7], [-27.4, -2.3], [-20.4, -3.3], [-20.4, -15.3], [-7.4, -22.3]] },
    high: 14,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([23.6, 2.9], [23.6, 9.5], 0, 4.7, 1.4, { under: 'open' }), // the outside stair of the shed
      slab(22.9, 9.5, 24.6, 10.7, 4.7), // its head
    ],
    foes: [
      { id: 'martense_degenerate', at: [-3.4, 20.7] }, // goes along the front wall, trying boards
    ],
    set: [
      { id: 'timbers_burst', at: [-19.4, 20.3] }, // under the burst west end, and flung across the yard
      { id: 'timbers_burst', at: [-11.4, 11.7] }, // under the burst west end, and flung across the yard
      { id: 'timbers_burst', at: [-22.4, 8.7] }, // under the burst west end, and flung across the yard
      { id: 'well_sweep', at: [1.6, -1.3] }, // left of the way to the house
      { id: 'cart_broken_a', at: [19.6, -19.9] }, // by the wall
      { id: 'wall_tumbled_a', at: [-19.8, -13.3] }, // the west wall, where the strip leaves
      { id: 'wall_tumbled_a', at: [-19.8, -7.3] }, // the west wall, where the strip leaves
      { id: 'wall_tumbled_a', at: [-26.8, 2.7] }, // the west wall, where the strip leaves
      { id: 'wall_tumbled_a', at: [-26.8, 9.7] }, // the west wall, where the strip leaves
    ],
  },
  // the roof is low on the west
  {
    id: 'toolhouse',
    kind: 'hall',
    at: [-35.6, 0, -18],
    shape: { kind: 'rect', wide: 6, long: 8 },
    high: 2.6,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    foes: [
      { id: 'rat_swarm', at: [-1, 2.4] }, // under the trough
    ],
    set: [
      { id: 'pen_broken', at: [-0.4, 3.4] }, // smaller, in its corner
    ],
  },
  // a grindstone; harness on the walls
  {
    id: 'shed',
    kind: 'hall',
    at: [19.2, 0, -34],
    shape: { kind: 'rect', wide: 8, long: 14 },
    high: 3,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [0.4, -4] }, // sits in the sleigh
    ],
    set: [
      { id: 'sleigh_cutter', at: [1.6, -5] }, // its north end
      { id: 'cowbells_nails', at: [-2.2, 6.7] }, // on the wall by the cow-run's door, 1.8 m up
      { id: 'tools_a', at: [3.7, 0] }, // on the east wall
      { id: 'barrel_oak_a', at: [-3.4, -5] }, // at the wall
      { id: 'barrel_oak_a', at: [-3.4, -3.8] }, // at the wall
      { id: 'barrel_oak_a', at: [-2.4, -5.6] }, // at the wall
    ],
  },
  // the ridge runs north to south; the lit window in the south gable at (19.2, -27)
  {
    id: 'garret',
    kind: 'hall',
    at: [19.2, 4.7, -34],
    shape: { kind: 'rect', wide: 8, long: 14 },
    high: 1.3,
    roof: { kind: 'truss', rise: 2.2 },
    skin,
    cache: [-0.6, -6], // an Echo casket, y 4.7: beneath the bureau
    set: [
      { id: 'bed_double_long', at: [3.2, 0.6] }, // under the slope of the roof
      { id: 'bureau_ledgers', at: [-0.8, -6.4] }, // under the lit window of the south gable, the lamp on it
      { id: 'lamp_oil_a', at: [-0.8, -6.3] }, // lit
      { id: 'coat_enormous', at: [3.6, 6] }, // on its nail
      { id: 'casket_echo_a', at: [-0.6, -6.1] }, // beneath the bureau
    ],
  },
  {
    id: 'penrow',
    kind: 'passage',
    at: [19.6, 0, -58.6],
    shape: { kind: 'rect', wide: 6, long: 28.4 },
    high: 3,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [-0.6, 3] }, // crouches in the fourth stall on the left, a chain round its own ankle, long enough
    ],
    set: [
      { id: 'stall_chain_row', at: [-1.8, -9.6] }, // the west side, their backs of slats toward the runway
      { id: 'stall_chain_row', at: [-1.8, 0.4] }, // the west side, their backs of slats toward the runway
      { id: 'stall_chain_row', at: [-1.8, 10.4] }, // the west side, their backs of slats toward the runway
      { id: 'stall_chain_row', at: [1.8, -9.6] }, // the east side
      { id: 'stall_chain_row', at: [1.8, 0.4] }, // the east side
      { id: 'stall_chain_row', at: [1.8, 10.4] }, // the east side
    ],
  },
  // trap: the kegs come down the middle, from the north end to the south; the ridge runs north to south; hay door in the west wall at z -66
  {
    id: 'hayloft',
    kind: 'hall',
    at: [19.6, 4.7, -58.6],
    shape: { kind: 'rect', wide: 6, long: 28.4 },
    high: 1.3,
    roof: { kind: 'truss', rise: 2.6 },
    skin,
    set: [
      { id: 'keg_a', at: [-0.6, 13] }, // the nail-kegs that are pushed down
      { id: 'keg_a', at: [0.2, 13] }, // the nail-kegs that are pushed down
      { id: 'keg_a', at: [1, 13] }, // the nail-kegs that are pushed down
      { id: 'keg_a', at: [-0.2, 12] }, // the nail-kegs that are pushed down
      { id: 'keg_a', at: [0.6, 12] }, // the nail-kegs that are pushed down
      { id: 'keg_a', at: [-1.2, 12.2] }, // the nail-kegs that are pushed down
      { id: 'hay_bale_a', at: [-2.2, 9.4] }, // at the sides, with bays between
      { id: 'hay_bale_a', at: [2.2, 5.4] }, // at the sides, with bays between
      { id: 'hay_bale_a', at: [-2.2, 1.4] }, // at the sides, with bays between
      { id: 'hay_bale_a', at: [2.2, -2.6] }, // at the sides, with bays between
      { id: 'hay_bale_a', at: [-2.2, -6.6] }, // at the sides, with bays between
      { id: 'hay_bale_a', at: [2.2, -10.6] }, // at the sides, with bays between
    ],
  },
  {
    id: 'stalls',
    kind: 'hall',
    at: [13, 0, -87],
    shape: { kind: 'rect', wide: 15, long: 24 },
    high: 3,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [3, -7] }, // in the bedding
      { id: 'rat_swarm', at: [-3, 5] }, // in the bedding
      { id: 'thousand_young', at: [4.4, 8.4] }, // where the bull's box is, its back pressed to the beams
    ],
    set: [
      { id: 'stall_chain_row', at: [-5.6, -9] }, // the bedded stall and the next
      { id: 'stall_chain_row', at: [-5.6, -4] }, // the bedded stall and the next
      { id: 'cow_dead_sores', at: [-4.2, -9] }, // the red one, and the white beside it
      { id: 'cow_dead_sores', at: [-4, -6.4] }, // the red one, and the white beside it
    ],
  },
  // the roof is low on the west; slits of moon between the boards of the west wall
  {
    id: 'hay_stair',
    kind: 'stair',
    at: [2.8, 0, -92],
    shape: { kind: 'rect', wide: 2.8, long: 11 },
    high: 7.4,
    roof: { kind: 'slant', low: 7, toward: 'v+' }, // toward which side: the book
    skin,
    decks: [
      flight([0, -4], [0, 2.8], 0, 4.7, 2.4, { under: 'solid' }),
      slab(-1.4, 2.8, 1.4, 5.5, 4.7, { under: 'solid' }), // the head
    ],
  },
  {
    id: 'barn',
    kind: 'hall',
    at: [13, 4.7, -87],
    shape: { kind: 'rect', wide: 15, long: 24 },
    high: 5.3,
    roof: { kind: 'truss', rise: 5.5 },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [-4, -6] }, // forks old hay from one mow to the other, and then back
      { id: 'martense_degenerate', at: [4.6, -5] }, // asleep in the hay that is being moved
    ],
    set: [
      { id: 'block_reading', at: [-0.6, 1] }, // the middle of the threshing floor
      { id: 'hay_bale_a', at: [-6, -9] }, // in the mows
      { id: 'hay_bale_a', at: [5.8, -9] }, // in the mows
      { id: 'hay_bale_a', at: [-5.6, -5] }, // in the mows
      { id: 'hay_bale_a', at: [6, -1] }, // in the mows
      { id: 'tools_a', at: [-6.8, 10.6] }, // by the great doors
      { id: 'sacks_a', at: [6.4, 9] }, // by the mow
      { id: 'sacks_a', at: [-6.4, -1] }, // by the mow
    ],
  },
  // the ground is one field: 4.7 behind the barn and at the west corner, 8.4 along the middle; along its south edge the shingles of the house come down to it (the eaves at 8, the ridge at 15)
  {
    id: 'pasture',
    kind: 'court',
    at: [-15.2, 4.7, -95.1],
    shape: { kind: 'poly', points: [[37.2, 5.5], [37.2, 15.9], [-23.3, 15.9], [-23.3, -21.5], [-14.8, -19.5], [14.2, -19.5], [14.2, 5.5]] },
    high: 12.3,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-8.8, -19.5, 4.2, 15.9, 8.4, { under: 'solid' }), // the height of the field, level with the eaves
      flight([17.2, 10.7], [4.2, 10.7], 4.7, 8.4, 9.6, { under: 'solid', ramp: true }), // the field climbs west
      flight([-8.8, -4.1], [-17.8, -4.1], 8.4, 4.7, 34, { under: 'solid', ramp: true }), // and falls to the lean-to at the corner of the house
    ],
    foes: [
      { id: 'mi_go', at: [-0.8, 13.5], y: 8.4 }, // stands on the wall at the top, looking at the house also
      { id: 'martense_degenerate', at: [-4.8, -13.1], y: 8.4 }, // digs
    ],
    set: [
      { id: 'hides_fence', at: [28.8, 8.9] }, // along the barn's back
      { id: 'hides_fence', at: [33.8, 9.3] }, // along the barn's back
      { id: 'timbers_burst', at: [-19.4, -17.1] }, // flung on the hill side
      { id: 'rock_granite_ledge_a', at: [1.2, 2.9], y: 8.4 }, // in the slope
      { id: 'rock_granite_ledge_a', at: [-6.4, -3.1], y: 8.4 }, // in the slope
      { id: 'rock_granite_ledge_a', at: [2.2, -7.1], y: 8.4 }, // in the slope
      { id: 'rock_granite_ledge_a', at: [-3.8, 7.9], y: 8.4 }, // in the slope
      { id: 'wall_tumbled_a', at: [2.2, 14.9], y: 8.4 }, // its top
      { id: 'wall_tumbled_a', at: [-4.8, 14.9], y: 8.4 }, // its top
      { id: 'fence_rail_a', at: [2.8, -18.7], y: 8.4 }, // along the edge over the roof
      { id: 'fence_rail_a', at: [0.4, -18.7], y: 8.4 }, // along the edge over the roof
      { id: 'fence_rail_a', at: [-2, -18.7], y: 8.4 }, // along the edge over the roof
      { id: 'fence_rail_a', at: [-4.4, -18.7], y: 8.4 }, // along the edge over the roof
      { id: 'fence_rail_a', at: [-6.8, -18.7], y: 8.4 }, // along the edge over the roof
      { id: 'fence_rail_a', at: [27.6, 6.3] }, // along the barn
      { id: 'fence_rail_a', at: [30, 6.3] }, // along the barn
      { id: 'fence_rail_a', at: [32.4, 6.3] }, // along the barn
      { id: 'fence_rail_a', at: [34.8, 6.3] }, // along the barn
    ],
  },
  // the roof is low on the west and torn open at its north end, where one comes in
  {
    id: 'loft',
    kind: 'shaft',
    at: [-36.4, -3.6, -66],
    shape: { kind: 'rect', wide: 4.6, long: 9 },
    high: 9.6,
    roof: { kind: 'slant', low: 8, toward: 'v+' }, // toward which side: the book
    skin,
    decks: [
      slab(-2.3, -4.5, 2.3, 4.5, 0, { holes: [{ shape: { kind: 'poly', points: [[-0.9, -0.6], [-0.9, -2], [-2.3, -2], [-2.3, -0.6]] } }] }), // a deck at the kitchen's height
      slab(-2.3, 1.4, 2.3, 4.5, 4.7, { holes: [{ shape: { kind: 'poly', points: [[-0.9, 2.6], [-0.9, 1.4], [-2.3, 1.4], [-2.3, 2.6]] } }] }), // what is left of the upper floor
      { kind: 'ladder', at: [-1.5, 1.2], face: 270, y0: 0, y1: 4.7, look: 'wood' }, // wood (it faces the nearest wall, 0.8 m off: see the book)
      { kind: 'ladder', at: [-1.5, -2.2], face: 270, y0: -3.6, y1: 0, look: 'wood' }, // wood (it faces the nearest wall, 0.8 m off: see the book)
    ],
    set: [
      { id: 'ladder_wood_a', at: [-1.5, 1.2], y: 0 }, // from deck to deck
      { id: 'ladder_wood_a', at: [-1.5, -2.2] }, // the same
      { id: 'barrel_oak_a', at: [1.4, 3.6], y: 0 }, // 
      { id: 'sacks_a', at: [0, 3.8], y: 0 }, // 
    ],
  },
  {
    id: 'goldcellar',
    kind: 'cave',
    at: [-27.2, -3.6, -58],
    shape: { kind: 'cave', points: [[-5.3, 3], [-5.3, -2.5], [-1.8, -3.4], [5.2, -3.4], [5.7, 1], [2.2, 4]] },
    high: 2,
    roof: { kind: 'cave', rise: 0.5 },
    skin,
    foes: [
      { id: 'rat_swarm', at: [2.2, -0.4] }, // keeps the gold
    ],
    // the old gold: 600 Echoes at [4.2, -2.4], y -3.6: in the fourth chest
    set: [
      { id: 'gold_chest_old', at: [2.6, -2.8] }, // its end; the last still has coin in it
      { id: 'gold_chest_old', at: [3.4, -2.8] }, // its end; the last still has coin in it
      { id: 'gold_chest_old', at: [4.6, -1.4] }, // its end; the last still has coin in it
      { id: 'gold_chest_old', at: [4.2, -2.6] }, // its end; the last still has coin in it
      { id: 'cradle_gnawed', at: [-4.4, -0.6] }, // by the entrance
      { id: 'jar_stoneware_a', at: [-4.4, 2.4] }, // along the rock
      { id: 'jar_stoneware_a', at: [-3.28, 2.5] }, // along the rock
      { id: 'jar_stoneware_a', at: [-2.16, 2.6] }, // along the rock
      { id: 'jar_stoneware_a', at: [-1.04, 2.7] }, // along the rock
      { id: 'jar_stoneware_a', at: [0.08, 2.8] }, // along the rock
      { id: 'jar_stoneware_a', at: [1.2, 2.9] }, // along the rock
    ],
  },
  // one drop from the ceiling in a while, at (-24, -60)
  {
    id: 'kitchen',
    kind: 'hall',
    at: [-27, 0, -59.6],
    shape: { kind: 'rect', wide: 11, long: 12 },
    high: 3.2,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [-2.4, -0.6] }, // stands on the table, its ear against the ceiling
    ],
    // the *Woodsman's Axe* at [-4, -5], y 0: in the block by the wood-box
    set: [
      { id: 'range_rusty_pipe', at: [0, 5.4] }, // against the north wall, on the patch where the great chimney stood
      { id: 'table_plank_a', at: [-2.4, -0.6] }, // the table one stands on
      { id: 'chair_ladderback_a', at: [-1, 0.8] }, // 
      { id: 'chair_ladderback_a', at: [-4, -1.6] }, // 
      { id: 'axe_a', at: [-4, -5] }, // in the block by the wood-box
      { id: 'planks_a', at: [3.4, -5.6] }, // over the window
    ],
  },
  // the bed's quilt takes one slow drip
  {
    id: 'boarded',
    kind: 'hall',
    at: [-15.4, 0, -57.6],
    shape: { kind: 'rect', wide: 9, long: 8 },
    high: 3.2,
    roof: { kind: 'beams' },
    skin,
    box: [-3.4, 3], // a box of cartridges, y 0: in the drawer of the night-stand
    set: [
      { id: 'bed_iron_a', at: [-1, 1.8] }, // the old man's
      { id: 'chair_ladderback_a', at: [0.8, 2.4] }, // the high one
      { id: 'stool_a', at: [-2.6, 0.8] }, // the low one
      { id: 'clock_longcase_a', at: [3.4, 3.6] }, // stopped
      { id: 'drawers_a', at: [-3.4, 3.2] }, // the night-stand
      { id: 'cartridge_box_a', at: [-3.4, 3] }, // in its drawer
    ],
  },
  {
    id: 'bookroom',
    kind: 'hall',
    at: [-15.4, 0, -66.8],
    shape: { kind: 'rect', wide: 9, long: 7.6 },
    high: 3.2,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [-2.2, 1.8] }, // in the lowest shelf, in a nest of black-letter
    ],
    set: [
      { id: 'shelving_books_rot', at: [-4.1, -2.2] }, // the west wall
      { id: 'shelving_books_rot', at: [-4.1, 0] }, // the west wall
      { id: 'shelving_books_rot', at: [-4.1, 2.2] }, // the west wall
      { id: 'shelving_books_rot', at: [-2.6, -3.4] }, // the south wall, to both sides of the door
      { id: 'shelving_books_rot', at: [3, -3.4] }, // the south wall, to both sides of the door
      { id: 'shelving_books_rot', at: [4.1, 0.8] }, // the east wall; the last stands out from it
      { id: 'shelving_books_rot', at: [4.1, 2.8] }, // the east wall; the last stands out from it
      { id: 'shelving_books_rot', at: [-3, 3.3] }, // the corners before the rock
      { id: 'shelving_books_rot', at: [2.8, 3.3] }, // the corners before the rock
      { id: 'table_plank_a', at: [0, 1.8] }, // under the reading-shelf
    ],
  },
  {
    id: 'backhall',
    kind: 'passage',
    at: [-7.4, 0, -62.6],
    shape: { kind: 'rect', wide: 4.6, long: 16 },
    high: 3.2,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'planks_a', at: [1.8, -5.6] }, // over doors and windows
      { id: 'planks_a', at: [1.8, -0.6] }, // over doors and windows
      { id: 'planks_a', at: [1.8, 4.4] }, // over doors and windows
      { id: 'planks_a', at: [-2, -4.6] }, // over doors and windows
      { id: 'planks_a', at: [0, -7.6] }, // over doors and windows
    ],
  },
  // the space under the ramp is open: one can walk beneath its upper half
  {
    id: 'landing',
    kind: 'court',
    at: [6.7, 0, -59.3],
    shape: { kind: 'poly', points: [[-8.1, -12.7], [8.1, -12.7], [8.1, 12.7], [-8.1, 12.7]] },
    high: 14,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([3.7, 6.7], [-8.1, 6.7], 0, 4.5, 2.6, { under: 'open', ramp: true }), // the cleated runway
    ],
    set: [
      { id: 'door_plank_high', at: [-7.8, 6.7], y: 4.5 }, // at the head of the runway
      { id: 'runway_cleated', at: [1.7, 6.7] }, // end to end, each on higher trestles than the last (y is the foot of the trestles)
      { id: 'runway_cleated', at: [-2.2, 6.7] }, // end to end, each on higher trestles than the last (y is the foot of the trestles)
      { id: 'runway_cleated', at: [-6.1, 6.7] }, // end to end, each on higher trestles than the last (y is the foot of the trestles)
      { id: 'gate_barred_cattle', at: [-1.7, -12.3] }, // the bar toward the court
    ],
  },
  // the west third of the roof (x -33 to -23) and the west gable are gone from 1.3 m above the floor up: ribs, hanging boards, sky; three posts of the old frame at (-24.6, -58), (-24.6, -67.2) and (-4.4, -56.4), .3 m thick; the planked bulk of the stair-head, 2 by 2.6 m and 1.2 high, at (-5, -70); the scar of the chimney at (-16, -62.6), 2.4 m square
  {
    id: 'upstairs',
    kind: 'hall',
    at: [-18, 4.5, -62.6],
    shape: { kind: 'rect', wide: 30, long: 19 },
    high: 3.5,
    roof: { kind: 'truss', rise: 7 },
    skin,
    ring: { at: [4, 0], r: 9 },
    // the *Silver Vial of the Boarded Rooms* at [4, 0], y 4.5: on the boards, in the moon, when he is dead
    set: [
      { id: 'rafters_stub', at: [-12, 9.25] }, // the north wall
      { id: 'rafters_stub', at: [-5, 9.25] }, // the north wall
      { id: 'rafters_stub', at: [2, 9.25] }, // the north wall
      { id: 'rafters_stub', at: [9, 9.25] }, // the north wall
      { id: 'rafters_stub', at: [-12, -9.25] }, // the south wall
      { id: 'rafters_stub', at: [-5, -9.25] }, // the south wall
      { id: 'rafters_stub', at: [2, -9.25] }, // the south wall
      { id: 'rafters_stub', at: [9, -9.25] }, // the south wall
      { id: 'trough_doors', at: [-13, -2.6] }, // under the ribs
      { id: 'pen_broken', at: [-10, 3.8] }, // broken outward
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('yard', null, { at: [0, -0.4], y: 0, wide: 4, high: 3.4 }), // the farm's gate, off its hinges
  way('yard', 'toolhouse', { at: [-31.8, -18], y: 0, wide: 1.5, high: 2.2 }), // a sound new door, its padlock burst outward
  way('yard', 'shed', { at: [14.6, -34], y: 0, wide: 2.6, high: 2.6 }), // a sliding door, half back
  way('garret', 'yard', { at: [14.6, -37.2], y: 4.7, wide: 1.2, high: 2.2, kind: 'shortcut' }), // a door at the head of an outside stair, bolted within
  way('shed', 'penrow', { at: [19.2, -42.7], y: 0, wide: 1.6, high: 2.3 }),
  way('penrow', 'stalls', { at: [18, -73.9], y: 0, wide: 1.8, high: 2.4 }),
  way('penrow', 'landing', { at: [15.7, -58], y: 1.1, wide: 3, high: 1, kind: 'window' }), // a slatted cattle-window
  way('stalls', 'hay_stair', { at: [4.8, -89], y: 0, wide: 1.4, high: 2.3 }), // the ground passage of the barn's west side
  way('hay_stair', 'barn', { at: [4.8, -96], y: 4.7, wide: 1.6, high: 2.4 }), // up on the threshing floor
  way('barn', 'hayloft', { at: [19.6, -73.8], y: 4.7, wide: 1.6, high: 2.4 }),
  way('hayloft', 'garret', { at: [19.4, -42.7], y: 4.7, wide: 1.4, high: 2.2 }), // under the same roof, a plank door
  way('hayloft', 'landing', { at: [15.7, -66], y: 5.6, wide: 1.8, high: 1.8, kind: 'window' }), // the hay door: hoist beam and empty air
  way('barn', 'pasture', { at: [9, -99.8], y: 4.7, wide: 4, high: 4 }), // the great doors, uphill side: a cart drives in from the field
  way('pasture', 'loft', { at: [-36.4, -72.1], y: 4.7, wide: 1.5, high: 2.2, head: 'broken' }), // where the lean-to roof is torn
  way('loft', 'goldcellar', { at: [-33.3, -61.8], y: -3.6, wide: 1.3, high: 2.2, head: 'broken' }), // behind a stack of boards
  way('loft', 'kitchen', { at: [-33.3, -64.4], y: 0, wide: 1.3, high: 2.2, kind: 'shortcut' }), // a cupboard's back, nailed from the kitchen, kicked out from the loft
  way('kitchen', 'yard', { at: [-27, -52.3], y: 0, wide: 1.5, high: 2.3, kind: 'shortcut' }), // the only ground-floor door: a timber across it, inside
  way('kitchen', 'boarded', { at: [-20.7, -57.6], y: 0, wide: 1.3, high: 2.2 }),
  way('boarded', 'bookroom', { at: [-15.4, -62.3], y: 0, wide: 1.3, high: 2.2 }),
  way('bookroom', 'backhall', { at: [-10.3, -66], y: 0, wide: 1.2, high: 2.2 }), // behind the last bookcase
  way('backhall', 'landing', { at: [-3.2, -57], y: 0, wide: 1.2, high: 2.2 }), // nailed up from inside with four planks (they break)
  way('landing', 'yard', { at: [5, -45.7], y: 0, wide: 3, high: 2.6, kind: 'shortcut' }), // the barred gate of the runway's court
  way('landing', 'upstairs', { at: [-2.2, -66], y: 4.5, wide: 1.8, high: 2.6 }), // the mist; the plank door in the rear of the east gable end
];
