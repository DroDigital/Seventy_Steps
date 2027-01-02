// The first draft of akeley, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/akeley.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  // one line of light between the blinds of the study's second window; the bell-pull does nothing
  {
    id: 'porch',
    kind: 'court',
    at: [-18.4, 0, -12.9],
    shape: { kind: 'poly', points: [[-31.6, -11.9], [20.9, -12.4], [32.4, -4.9], [34.4, 9.1], [31.4, 11.5], [-31.6, 11.5]] },
    high: 12,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'mi_go', at: [-1.6, 1.1] }, // on the path, sweeping out its own prints with a hemlock bough
    ],
    set: [
      { id: 'doorway_georgian', at: [-9.6, 11.1] }, // in the house's front
      { id: 'kennel_chain', at: [-30.2, -2.9] }, // along the west side, chains run out
      { id: 'kennel_chain', at: [-30.2, 0.77] }, // along the west side, chains run out
      { id: 'kennel_chain', at: [-30.2, 4.43] }, // along the west side, chains run out
      { id: 'kennel_chain', at: [-30.2, 8.1] }, // along the west side, chains run out
      { id: 'fence_picket_a', at: [-31, -9.9] }, // its west end
      { id: 'fence_picket_a', at: [-31, -5.9] }, // its west end
      { id: 'fence_picket_a', at: [33.4, 7.1] }, // by the way to the yard
      { id: 'fence_picket_a', at: [32.8, 10.1] }, // by the way to the yard
    ],
  },
  {
    id: 'barnyard',
    kind: 'court',
    at: [4.7, 0, -32],
    shape: { kind: 'poly', points: [[-17.3, -6.4], [17.3, -6.4], [17.3, 6.4], [-17.3, 6.4]] },
    high: 12,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'mi_go', at: [-11.7, -1] }, // stands against the windmill's dark side, its wings folded, very like part of it
      { id: 'mi_go', at: [10.3, 0] }, // at the Ford, taking something out of its engine
    ],
    set: [
      { id: 'windmill_farm', at: [-14.3, 3.4] }, // between house and barn, at the back
      { id: 'car_battered_ford', at: [13.9, -3] }, // in the open shelter
    ],
  },
  // the stall at the west wall about (-10.4, -42.4) has a back of boards without a gap: it slides, from behind
  {
    id: 'barn',
    kind: 'hall',
    at: [-3, 0, -51],
    shape: { kind: 'rect', wide: 16, long: 22 },
    high: 5,
    roof: { kind: 'truss', rise: 5 },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [4.6, 6] }, // goes through the feed-bins
    ],
    set: [
      { id: 'hay_bale_a', at: [6.8, -8.4] }, // along the east wall
      { id: 'hay_bale_a', at: [6.8, -4.92] }, // along the east wall
      { id: 'hay_bale_a', at: [6.8, -1.44] }, // along the east wall
      { id: 'hay_bale_a', at: [6.8, 2.04] }, // along the east wall
      { id: 'hay_bale_a', at: [6.8, 5.52] }, // along the east wall
      { id: 'hay_bale_a', at: [6.8, 9] }, // along the east wall
      { id: 'crate_stack_a', at: [-6.6, 8.6] }, // dog biscuit
      { id: 'mattress_window', at: [-7.6, -1] }, // under a loophole
      { id: 'sacks_a', at: [3, 10] }, // at the bins
      { id: 'sacks_a', at: [5, 10] }, // at the bins
    ],
  },
  // the roof is low on the south
  {
    id: 'woodshed',
    kind: 'hall',
    at: [-16.9, 0, -54.4],
    shape: { kind: 'rect', wide: 7, long: 8.4 },
    high: 2.8,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    set: [
      { id: 'woodpile_a', at: [-2.1, -3.4] }, // the south side
      { id: 'woodpile_a', at: [-0.1, -3.4] }, // the south side
      { id: 'woodpile_a', at: [1.9, -3.4] }, // the south side
      { id: 'woodpile_a', at: [-2.1, 3.6] }, // the north side
      { id: 'woodpile_a', at: [-0.1, 3.6] }, // the north side
      { id: 'woodpile_a', at: [1.9, 3.6] }, // the north side
      { id: 'table_plank_a', at: [-0.1, 0] }, // the trestles, the tarpaulin, the outline
    ],
  },
  // every window has a mattress; the trap stands propped open over the stair at the north wall; the telephone on the west wall, its cord cut
  {
    id: 'kitchen',
    kind: 'hall',
    at: [-28, -3.4, -50.6],
    shape: { kind: 'rect', wide: 9, long: 13 },
    high: 6.1,
    roof: { kind: 'beams' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-4.5, -6.5], [4.5, -6.5], [4.5, 6.5], [2.8, 6.5], [2.8, 5.1], [-4.5, 5.1]] }, y: 0, under: 'solid' }, // the kitchen's own floor
      flight([2.8, 5.8], [-2, 5.8], 0, -3.4, 1.4, { under: 'solid' }), // the cellar stair, under a trap along the north wall
    ],
    // the sign `vermont_farm`, "Akeley Farmhouse" (rest) at [0, 0.4], y 0: by the table
    set: [
      { id: 'range_iron_a', at: [3.8, -3.6], y: 0 }, // warm
      { id: 'table_plank_a', at: [-1, -1.6], y: 0 }, // the rifle in pieces on it
      { id: 'chair_ladderback_a', at: [-2.4, -1.6], y: 0 }, // at the table
      { id: 'chair_ladderback_a', at: [-1, -2.8], y: 0 }, // at the table
      { id: 'chair_ladderback_a', at: [0.6, -1], y: 0 }, // at the table
      { id: 'lamp_oil_a', at: [-1.4, -1.4], y: 0 }, // on the table, turned low
      { id: 'crate_stack_a', at: [-3.6, 4.2], y: 0 }, // shells, by size
      { id: 'mattress_window', at: [-4.2, 0.8], y: 0 }, // every window
      { id: 'mattress_window', at: [-4.2, -5.2], y: 0 }, // every window
      { id: 'mattress_window', at: [4.2, 0], y: 0 }, // every window
      { id: 'mattress_window', at: [4.2, -5.6], y: 0 }, // every window
    ],
  },
  {
    id: 'dining',
    kind: 'hall',
    at: [-40.8, 0, -47.6],
    shape: { kind: 'rect', wide: 10.4, long: 9 },
    high: 2.8,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'martense_degenerate', at: [1.6, -2] }, // under the table, asleep, too soundly
    ],
    box: [-4.6, 0], // rifle cartridges: small spoil, y 0: in the sideboard
    set: [
      { id: 'table_laid_one', at: [0, 0] }, // in the middle
      { id: 'drawers_a', at: [-4.8, 0] }, // the sideboard
    ],
  },
  {
    id: 'hall',
    kind: 'hall',
    at: [-28, 0, -33.6],
    shape: { kind: 'rect', wide: 4.4, long: 16 },
    high: 9.2,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-2.2, 5.2, 2.2, 8, 6.4), // the upper landing
      slab(-2.2, -8, 0, 5.2, 6.4), // the gallery along the west wall
      flight([1.4, -4], [1.4, 5.2], 0, 6.4, 1.6, { under: 'open' }), // the front stair, along the east wall
    ],
    set: [
      { id: 'clock_longcase_a', at: [-1.8, -5.6] }, // going
      { id: 'trunk_steamer_a', at: [1.6, -7.2] }, // the two valises on it
      { id: 'rug_worn_a', at: [-0.6, -2.6] }, // 
    ],
  },
  // four tall windows in the south wall, x -45, -41, -37 and -33, blinds shut; one slat broken in the second from the seat: a blade of moon past the chair's arm to the middle; the door is in the east wall at z -36.4
  {
    id: 'study',
    kind: 'hall',
    at: [-39.4, 0, -33.6],
    shape: { kind: 'rect', wide: 16, long: 16 },
    high: 5,
    roof: { kind: 'flat' },
    skin,
    ring: { at: [-2.6, -2.6], r: 8 },
    set: [
      { id: 'bookcase_walnut_a', at: [-7.7, 6.4] }, // along the west wall
      { id: 'bookcase_walnut_a', at: [-7.7, 3.4] }, // along the west wall
      { id: 'bookcase_walnut_a', at: [-7.7, 0.4] }, // along the west wall
      { id: 'bookcase_walnut_a', at: [-7.7, -2.6] }, // along the west wall
      { id: 'bookcase_walnut_a', at: [-6.2, 7.7] }, // along the north wall
      { id: 'bookcase_walnut_a', at: [-4.2, 7.7] }, // along the north wall
      { id: 'bookcase_walnut_a', at: [-2.2, 7.7] }, // along the north wall
      { id: 'cylinder_brain', at: [-7.7, 6.8] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 6.35] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 5.9] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 5.45] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 5] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 4.55] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 4.1] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 3.65] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 3.2] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 2.75] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 2.3] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 1.85] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 1.4] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 0.95] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 0.5] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, 0.05] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, -0.4] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, -0.85] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, -1.3] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'cylinder_brain', at: [-7.7, -1.75] }, // in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny
      { id: 'machine_lenses', at: [-7.8, -2.3] }, // behind the fresh cylinder, on the high shelf, 2.9 m up
      { id: 'machine_tubes', at: [-7.8, -2.9] }, // beside it, on the shelf
      { id: 'machine_disc', at: [7.4, -6.6] }, // in the near corner, among cords
      { id: 'bust_poet_blind', at: [-2.2, 7.6] }, // on the last bookcase of the north wall
      { id: 'lamp_oil_a', at: [-2.8, 7.6] }, // beside it, turned low
      { id: 'phonograph_stand', at: [7.2, 7.2] }, // the north-east corner
      { id: 'chimneypiece_marble_a', at: [0.8, 7.7] }, // the north wall, cold
      { id: 'table_refectory_a', at: [4.2, 7] }, // the great centre-table, pushed aside; letters and prints on it
      { id: 'rug_worn_a', at: [0, -0.2] }, // worn to its string from door to chair
    ],
  },
  // the roof is low on the west; the window in the north wall stands open over the ell; standing still on the floor one hears the voices below
  {
    id: 'guest',
    kind: 'hall',
    at: [-37.4, 6.4, -33.6],
    shape: { kind: 'rect', wide: 12, long: 12 },
    high: 2.2,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    set: [
      { id: 'bed_fourposter_a', at: [3.4, 4] }, // turned down
      { id: 'washstand_a', at: [-5.4, -2.6] }, // 
      { id: 'trunk_steamer_a', at: [0.8, -5.2] }, // his valise on it
    ],
  },
  {
    id: 'parlour',
    kind: 'hall',
    at: [-19.8, 0, -30.8],
    shape: { kind: 'rect', wide: 9.6, long: 10.4 },
    high: 3,
    roof: { kind: 'flat' },
    skin,
    // a purse at [2.8, 1.2], y 0: on the table, under the letters
    set: [
      { id: 'settle_a', at: [0.2, 4.4] }, // the couch
      { id: 'table_round_a', at: [2.8, 1.2] }, // the letters on it
      { id: 'rug_worn_a', at: [0, 0.2] }, // 
      { id: 'bookcase_walnut_a', at: [4.4, -2.8] }, // the east wall
    ],
  },
  {
    id: 'buttery',
    kind: 'passage',
    at: [-23, 0, -39.6],
    shape: { kind: 'rect', wide: 3.4, long: 4.4 },
    high: 2.7,
    roof: { kind: 'flat' },
    skin,
    set: [
      { id: 'shelf_jars_a', at: [1.3, 1] }, // the first swings: the lift is behind it
      { id: 'shelf_jars_a', at: [-1.2, 1.8] }, // the first swings: the lift is behind it
      { id: 'shelf_jars_a', at: [0.4, -1.8] }, // the first swings: the lift is behind it
      { id: 'lamp_oil_a', at: [-0.6, 1.8] }, // left lit
    ],
  },
  {
    id: 'lift',
    kind: 'shaft',
    at: [-16.5, -26, -41.6],
    shape: { kind: 'round', r: 2.6 },
    high: 28.8,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-1.84, 1.84], [-2.25, 1.3], [-2.51, 0.67], [-2.6, 0], [-2.51, -0.67], [-2.25, -1.3], [-1.84, -1.84], [-1.3, -2.25], [-0.67, -2.51], [0, -2.6], [0.67, -2.51], [1.3, -2.25], [1.84, -1.84], [2.25, -1.3], [2.51, -0.67], [2.6, 0], [2.51, 0.67], [2.25, 1.3], [1.84, 1.84], [1.5, 2.1], [1.5, -0.9], [-1.5, -0.9], [-1.5, 2.1]] }, y: 0 }, // the sill at the top
      { kind: 'lift', id: 'lift_lift1', at: [0, 0.6], shape: { kind: 'round', r: 1.4 }, stops: [-26, 0], look: 'cage' }, // the small lift
    ],
    set: [
      { id: 'disc_lift', at: [0, 0.6] }, // the smaller: the same disc at 2.8 m broad
    ],
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [-28, -3.8, -63.6],
    shape: { kind: 'rect', wide: 11, long: 9 },
    high: 2.6,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [-3.4, 2.4] }, // in the coal
    ],
    set: [
      { id: 'barrel_oak_a', at: [4.6, -2.6] }, // cider
      { id: 'barrel_oak_a', at: [4.6, -1.4] }, // cider
      { id: 'barrel_oak_a', at: [4.6, -0.2] }, // cider
      { id: 'shelf_jars_a', at: [5.1, 2.4] }, // the east wall
      { id: 'lamp_oil_a', at: [-2.4, -4] }, // on the bottom step
    ],
  },
  {
    id: 'root_cellar',
    kind: 'cave',
    at: [-28, -4, -73.6],
    shape: { kind: 'rect', wide: 5, long: 8 },
    high: 2,
    roof: { kind: 'cave', rise: 0.8 },
    skin,
    foes: [
      { id: 'rat_swarm', at: [0, 2] }, // comes out of the hole and past one; it is not hunting
    ],
    set: [
      { id: 'sacks_a', at: [-2, -2.6] }, // at the bins
      { id: 'sacks_a', at: [2, -1.6] }, // at the bins
    ],
  },
  // trap: the arc of the two nozzles across the tunnel at z -85.5, a hum a full second before the flame
  {
    id: 'tunnel',
    kind: 'cave',
    at: [-30.9, -6.4, -86.4],
    shape: { kind: 'poly', points: [[4.9, -7.6], [0.9, -7.6], [-0.7, -2.4], [-3.7, 1.6], [-3.7, 8], [-0.1, 8], [-0.1, 2.6], [3.5, -2.4]] },
    high: 5,
    roof: { kind: 'cave', rise: 0.2 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[4.9, -7.6], [0.9, -7.6], [0.1, -5], [4.2, -5]] }, y: -4, under: 'solid' }, // its mouth
      flight([2, -5], [-1.9, 4.2], -4, -6.4, 4.6, { under: 'solid', ramp: true }), // the burrow falls
    ],
    foes: [
      { id: 'mi_go', at: [-1.9, 5.2] }, // in the bend, mending the third nozzle
    ],
    set: [
      { id: 'nozzle_arc', at: [-0.4, 6.2] }, // the third, in the bend, under repair
      { id: 'nozzle_arc', at: [-0.7, -1], y: -5.2 }, // left of the way, 1.2 m up
      { id: 'nozzle_arc', at: [1.5, -0.8], y: -5.2 }, // right of the way
    ],
  },
  // the boulder stops its mouth at (-16, -94); a thin ring of moon round it falls on the flat stone at (-20, -101)
  {
    id: 'cave',
    kind: 'cave',
    at: [-20.4, -7, -102],
    shape: { kind: 'oval', wide: 20, long: 17 },
    high: 6,
    roof: { kind: 'cave', rise: 6 },
    skin,
    pits: [
      { kind: 'pool', at: [0, 0], shape: { kind: 'poly', points: [[-6.1, 6.8], [0.4, 6], [5.4, 3.4], [8, -1], [9, -0.6], [6.2, 4.4], [0.8, 7.4], [-5.6, 7.8]] }, y: -7.5, water: -7.15 }, // the stream: black water, shin-deep, out of the marsh along the north and east walls: how deep, the book
    ],
    foes: [
      { id: 'mi_go', at: [-1.6, 4.4] }, // at the stream, speaking
      { id: 'mi_go', at: [1.8, 3.6] }, // at the stream, answering
    ],
    set: [
      { id: 'boulder_round', at: [4.4, -7.4] }, // in the cave's mouth, high in the south wall: its middle 10.5 m over the floor
      { id: 'stalagmite_cluster_a', at: [-6.4, 4.8] }, // by the stream
      { id: 'stalagmite_cluster_a', at: [4.8, 1] }, // by the stream
      { id: 'stalagmite_cluster_a', at: [7.8, -3] }, // by the stream
    ],
  },
  {
    id: 'climb',
    kind: 'stair',
    at: [-33.4, -7, -118],
    shape: { kind: 'rect', wide: 3, long: 29 },
    high: 20,
    roof: { kind: 'cave', rise: 1 },
    skin,
    decks: [
      flight([0, -13], [0, -1.1], -7, 2, 3, { under: 'solid' }),
      slab(-1.5, -1.1, 1.5, 0.3, 2, { under: 'solid' }), // the landing with the slit
      flight([0, 0.3], [0, 12.2], 2, 11, 3, { under: 'solid' }),
      slab(-1.5, 12.2, 1.5, 14.5, 11, { under: 'solid' }), // the head
    ],
  },
  // its south side is open for fourteen metres; the lip of rock is 1.1 m high; the scraped place by the edge at (-14, -119)
  {
    id: 'hangar',
    kind: 'cave',
    at: [-16.5, 11, -127],
    shape: { kind: 'oval', wide: 26, long: 20 },
    high: 4,
    roof: { kind: 'cave', rise: 2.5 },
    skin,
    foes: [
      { id: 'mi_go', at: [2.5, -7] }, // at the edge, its back to one
      { id: 'mi_go', at: [-5.5, 4] }, // sewing felt
    ],
    cache: [-10.5, -2.4], // an Echo casket, y 11: at the west wall
    box: [-10.9, -0.6], // a box of cartridges, y 11: beside it
    set: [
      { id: 'crates_felt', at: [-1.5, 4] }, // in rows
      { id: 'crates_felt', at: [2.1, 4] }, // in rows
      { id: 'crates_felt', at: [5.7, 3] }, // in rows
      { id: 'crates_felt', at: [5.5, -0.4] }, // in rows
      { id: 'crates_felt', at: [8.5, -3] }, // in rows
      { id: 'rack_wings', at: [10.7, 4] }, // along the east wall
      { id: 'rack_wings', at: [11.1, 0.3] }, // along the east wall
      { id: 'rack_wings', at: [11.5, -3.4] }, // along the east wall
      { id: 'casket_echo_a', at: [-10.5, -2.4] }, // at the west wall
      { id: 'cartridge_box_a', at: [-10.9, -0.6] }, // beside it
    ],
  },
  // the disc stands at +11 the first time; it halts at -8 for a breath, with a plain wall before it, unless one has the insight
  {
    id: 'shaft',
    kind: 'shaft',
    at: [-16.5, -26, -146.6],
    shape: { kind: 'round', r: 7.2 },
    high: 41,
    roof: { kind: 'cave', rise: 3 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-1.86, -6.95], [0, -7.2], [1.86, -6.95], [3.5, -6.28], [3.5, -4], [-3.5, -4], [-3.5, -6.28]] }, y: 11 }, // the sill at the hangar
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[6.95, -1.86], [7.2, 0], [6.95, 1.86], [6.73, 2.4], [4, 2.4], [4, -2.6], [6.65, -2.6]] }, y: -8 }, // the hidden sill
      { kind: 'lift', id: 'shaft_lift2', at: [0, 0], shape: { kind: 'round', r: 3.6 }, stops: [-26, -8, 11], look: 'cage' }, // the great lift; it stands at the top
    ],
    set: [
      { id: 'disc_lift', at: [0, 0] }, // 7.2 m broad, fills the middle; it stands at the top the first time
      { id: 'lattice_globe', at: [-4.5, -3.6] }, // two at its foot, weak, violet-grey
      { id: 'lattice_globe', at: [4.5, -3.6] }, // two at its foot, weak, violet-grey
      { id: 'crates_felt', at: [4.1, 3.4] }, // by the disc's halt
    ],
  },
  // on both sides of the beam a cleft without a bottom
  {
    id: 'span',
    kind: 'passage',
    at: [0.9, -8, -146.6],
    shape: { kind: 'rect', wide: 17.4, long: 5 },
    high: 5.5,
    roof: { kind: 'cave', rise: 0.5 },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[8.7, 2.5], [8.7, 1.2], [-8.7, 1.2], [-8.7, 2.5]] } }, // the cleft, no bottom seen
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[8.7, -1.2], [8.7, -2.5], [-8.7, -2.5], [-8.7, -1.2]] } }, // the cleft, on the other side
    ],
  },
  {
    id: 'vault',
    kind: 'cave',
    at: [16.6, -8, -146.6],
    shape: { kind: 'round', r: 6 },
    high: 4,
    roof: { kind: 'cave', rise: 2.5 },
    skin,
    foes: [
      { id: 'mi_go', at: [2, 1.8] }, // the keeper, a jeweller's eyeglass in its nippers
    ],
    // the tome *Akeley's Phonograph Record* at [0, 5], y -8: on its own shelf
    // the hoard, 2,600 Echoes and one star-stone at [4.2, -1.6], y -8: at the keeper's back
    set: [
      { id: 'shelf_curiosities', at: [-3.6, -4.4] }, // round the wall
      { id: 'shelf_curiosities', at: [3, -4.4] }, // round the wall
      { id: 'shelf_curiosities', at: [-4, 3.8] }, // round the wall
      { id: 'lattice_globe', at: [4.8, 2] }, // 
      { id: 'star_stone_a', at: [4.2, -1.6] }, // with the hoard
    ],
  },
  // the lamps are the two lattice globes: violet-grey, weak
  {
    id: 'outpost',
    kind: 'cave',
    at: [-16.5, -26, -124.6],
    shape: { kind: 'round', r: 13.4 },
    high: 9,
    roof: { kind: 'cave', rise: 5 },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[0, 3.5], [1.34, 3.23], [2.47, 2.47], [3.23, 1.34], [3.5, 0], [3.23, -1.34], [2.47, -2.47], [1.34, -3.23], [0, -3.5], [-1.34, -3.23], [-2.47, -2.47], [-3.23, -1.34], [-3.5, 0], [-3.23, 1.34], [-2.47, 2.47], [-1.34, 3.23]] } }, // the mine: no bottom seen
    ],
    foes: [
      { id: 'mi_go', at: [-5.1, 1.4] }, // at the pit's edge
      { id: 'mi_go', at: [4.5, -3.6] }, // at the hopper
    ],
    set: [
      { id: 'hopper_pit', at: [0, 4.6] }, // over the pit in its middle
      { id: 'clamps_stone', at: [8.9, 0] }, // east of the pit
      { id: 'stone_black', at: [8.9, 0] }, // in them, upright
      { id: 'lattice_globe', at: [-4.1, -3] }, // on the pit's edge
      { id: 'lattice_globe', at: [4.1, 3] }, // on the pit's edge
      { id: 'trough_sleeper', at: [-10.1, -5.6] }, // west of the pit, in a row, feet to the wall
      { id: 'trough_sleeper', at: [-10.1, -3.7] }, // west of the pit, in a row, feet to the wall
      { id: 'trough_sleeper', at: [-10.1, -1.8] }, // west of the pit, in a row, feet to the wall
      { id: 'trough_sleeper', at: [-10.1, 0.1] }, // west of the pit, in a row, feet to the wall
      { id: 'trough_sleeper', at: [-10.1, 2] }, // west of the pit, in a row, feet to the wall
      { id: 'trough_sleeper', at: [-10.1, 3.9] }, // west of the pit, in a row, feet to the wall
      { id: 'trough_sleeper', at: [-10.1, 5.8] }, // west of the pit, in a row, feet to the wall
    ],
  },
  // trap: the arc in three pairs, z -107, -103.4 and -99.8, sounding one after another toward one
  {
    id: 'gallery',
    kind: 'passage',
    at: [-16.5, -26, -103],
    shape: { kind: 'rect', wide: 4.4, long: 13.4 },
    high: 4.4,
    roof: { kind: 'corbel', rise: 0.8 },
    skin,
    foes: [
      { id: 'mi_go', at: [0, -5.4] }, // beyond the last pair of nozzles
    ],
    set: [
      { id: 'nozzle_arc', at: [-1.9, 4] }, // three pairs, 1.2 m up
      { id: 'nozzle_arc', at: [1.9, 4] }, // three pairs, 1.2 m up
      { id: 'nozzle_arc', at: [-1.9, 0.4] }, // three pairs, 1.2 m up
      { id: 'nozzle_arc', at: [1.9, 0.4] }, // three pairs, 1.2 m up
      { id: 'nozzle_arc', at: [-1.9, -3.2] }, // three pairs, 1.2 m up
      { id: 'nozzle_arc', at: [1.9, -3.2] }, // three pairs, 1.2 m up
    ],
  },
  // all the way one steady yellow point, oil light: it comes down the small lift from the pantry's lamp
  {
    id: 'cylinders',
    kind: 'hall',
    at: [-16.5, -26, -70.8],
    shape: { kind: 'rect', wide: 8, long: 48 },
    high: 6,
    roof: { kind: 'barrel', rise: 2 },
    skin,
    foes: [
      { id: 'mi_go', at: [-1.5, 17.2] }, // at a bench down the middle, with small bright tools
      { id: 'mi_go', at: [2.5, 3.2] }, // shelving
      { id: 'mi_go', at: [-0.5, -12.8] }, // walks
    ],
    set: [
      { id: 'shelf_cylinders', at: [-3.6, 22.6] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, 19.37] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, 16.14] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, 12.91] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, 9.68] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, 6.45] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, 3.22] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -0.01] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -3.24] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -6.47] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -9.7] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -12.93] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -16.16] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -19.39] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [-3.6, -22.62] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 22.6] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 19.37] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 16.14] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 12.91] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 9.68] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 6.45] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, 3.22] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -0.01] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -3.24] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -6.47] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -9.7] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -12.93] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -16.16] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -19.39] }, // from end to end, a pier of rock between two and two
      { id: 'shelf_cylinders', at: [3.6, -22.62] }, // from end to end, a pier of rock between two and two
      { id: 'cylinder_brain', at: [-3.1, 10.58] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 9.98] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 9.38] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 8.78] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 7.35] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 6.75] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 6.15] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 5.55] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 4.12] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 3.52] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 2.92] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 2.32] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 0.89] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, 0.29] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, -0.31] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, -0.91] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, -2.34] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, -2.94] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, -3.54] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [-3.1, -4.14] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 10.58] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 9.98] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 9.38] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 8.78] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 7.35] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 6.75] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 6.15] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 5.55] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 4.12] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 3.52] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 2.92] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 2.32] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 0.89] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, 0.29] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, -0.31] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, -0.91] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, -2.34] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, -2.94] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, -3.54] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'cylinder_brain', at: [3.1, -4.14] }, // the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle
      { id: 'machine_lenses', at: [-2.9, 19.2] }, // at every tenth, joined to a cylinder; its lenses turn as one goes by
      { id: 'machine_lenses', at: [2.9, 11.2] }, // at every tenth, joined to a cylinder; its lenses turn as one goes by
      { id: 'machine_lenses', at: [-2.9, 3.2] }, // at every tenth, joined to a cylinder; its lenses turn as one goes by
      { id: 'machine_lenses', at: [2.9, -4.8] }, // at every tenth, joined to a cylinder; its lenses turn as one goes by
      { id: 'machine_lenses', at: [-2.9, -12.8] }, // at every tenth, joined to a cylinder; its lenses turn as one goes by
      { id: 'machine_lenses', at: [2.9, -20.8] }, // at every tenth, joined to a cylinder; its lenses turn as one goes by
      { id: 'machine_tubes', at: [0, 16.2] }, // on the bench down the middle
      { id: 'machine_tubes', at: [0, 13.2] }, // on the bench down the middle
      { id: 'machine_tubes', at: [0, 1.2] }, // on the bench down the middle
      { id: 'machine_disc', at: [0, 14.6] }, // the same
      { id: 'machine_disc', at: [0, -0.2] }, // the same
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('porch', null, { at: [0, -0.4], y: 0, wide: 3.4, high: 3 }), // the drive's gap in the white stones
  way('porch', 'barnyard', { at: [4, -25], y: 0, wide: 5, high: 4 }), // between two sheds
  way('hall', 'porch', { at: [-28, -25], y: 0, wide: 1.5, high: 2.6, head: 'fan', kind: 'shortcut' }), // the Georgian doorway, locked and barred within
  way('barnyard', 'barn', { at: [-1, -39.2], y: 0, wide: 3.6, high: 3.6 }), // the barn's great door, one leaf
  way('barn', 'woodshed', { at: [-12.2, -54.4], y: 0, wide: 1.4, high: 2.3 }),
  way('woodshed', 'kitchen', { at: [-21.9, -54.4], y: 0, wide: 1.2, high: 2.2 }), // the arcade: one goes dry-shod to the kitchen
  way('kitchen', 'dining', { at: [-34, -47.6], y: 0, wide: 1.3, high: 2.2 }),
  way('hall', 'kitchen', { at: [-28, -42.8], y: 0, wide: 1.2, high: 2.2, kind: 'shortcut' }), // the baize door, bolted on the hall's side
  way('kitchen', 'cellar', { at: [-31, -58.1], y: -3.4, wide: 1.3, high: 2.2 }), // at the foot of the cellar stair, which goes down under a trap along the kitchen's end wall
  way('cellar', 'root_cellar', { at: [-28, -68.8], y: -4, wide: 1.2, high: 2.2, head: 'slab' }),
  way('root_cellar', 'tunnel', { at: [-28, -78.2], y: -4, wide: 1.6, high: 2.4, head: 'broken' }), // the back wall, broken in from outside
  way('tunnel', 'cave', { at: [-30.4, -96.4], y: -6.6, wide: 2, high: 2.6, head: 'broken' }),
  way('cave', null, { at: [-16, -94], y: 2.4, wide: 2.6, high: 2.2, kind: 'window' }), // high under the roof: its mouth, shut by a rounded boulder; the moon comes in round the boulder's edge
  way('cave', 'climb', { at: [-31.2, -104.4], y: -7, wide: 1.8, high: 2.6, head: 'broken' }),
  way('climb', 'hangar', { at: [-30.2, -131.2], y: 11, wide: 2.2, high: 2.8, head: 'broken' }),
  way('hangar', null, { at: [-16.5, -116.8], y: 12.1, wide: 14, high: 4, kind: 'balcony' }), // the hill's open mouth, over all the farm
  way('hangar', 'shaft', { at: [-16.5, -138.2], y: 11, wide: 3.6, high: 4, head: 'trapezoid' }),
  way('shaft', 'span', { at: [-8.9, -146.6], y: -8, wide: 2, high: 2.6, head: 'trapezoid' }), // hidden (insight 14); a wall that is not one, at the lift's middle halt
  way('span', 'vault', { at: [10.1, -146.6], y: -8, wide: 1.8, high: 2.4, head: 'trapezoid' }),
  way('shaft', 'outpost', { at: [-16.5, -138.7], y: -26, wide: 4, high: 5, head: 'trapezoid' }),
  way('outpost', 'gallery', { at: [-16.5, -110.5], y: -26, wide: 3.4, high: 3.8, head: 'trapezoid' }),
  way('gallery', 'cylinders', { at: [-16.5, -95.5], y: -26, wide: 3.4, high: 3.8, head: 'trapezoid' }),
  way('cylinders', 'lift', { at: [-16.5, -45.5], y: -26, wide: 2, high: 2.8, head: 'trapezoid' }), // the light at the end
  way('lift', 'barn', { at: [-12.4, -42.4], y: 0, wide: 1.6, high: 2.4, kind: 'shortcut' }), // a stall's back wall, that slides
  way('lift', 'buttery', { at: [-20.2, -40.6], y: 0, wide: 1.4, high: 2.3 }), // behind the buttery's shelves
  way('buttery', 'hall', { at: [-25.4, -39.4], y: 0, wide: 1.1, high: 2.2 }), // under the stairs
  way('parlour', 'hall', { at: [-25.2, -27.6], y: 0, wide: 1.2, high: 2.3 }),
  way('hall', 'guest', { at: [-30.8, -30], y: 6.4, wide: 1.2, high: 2.2 }), // off the upper landing
  way('hall', 'study', { at: [-30.8, -36.4], y: 0, wide: 1.3, high: 2.3 }), // the mist; the six-panelled white door on the left
];
