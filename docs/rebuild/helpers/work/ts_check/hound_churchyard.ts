// The first draft of hound_churchyard, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/hound_churchyard.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'lychgate',
    kind: 'hall',
    at: [0, 0, 4.5],
    shape: { kind: 'rect', wide: 7, long: 8 },
    high: 3.2,
    roof: { kind: 'truss', rise: 2.4 },
    skin,
    set: [
      { id: 'bier_parish', at: [0, -0.1] }, // on the coffin-stone, in the middle
      { id: 'bench_stone_a', at: [-2.9, -2.3] }, // along both sides
      { id: 'bench_stone_a', at: [2.9, -0.1] }, // along both sides
    ],
  },
  // the grave's hole is open to `coffin` below (its crown): rails 1.1 m high round it, nobody falls in; the insects: twenty dim specks about (-30, 55), r 5, none over 1 m
  {
    id: 'tombs',
    kind: 'court',
    at: [-8.1, 0, 37.3],
    shape: { kind: 'poly', points: [[2.1, 27.7], [15.1, 27.7], [28.1, 24.3], [30.6, 7.3], [29.6, -12.7], [25.1, -24.7], [11.1, -27.5], [-15.9, -27.5], [-27.9, -24.7], [-30.4, -6.7], [-29.4, 21.3], [-13.9, 26.8]] },
    high: 8,
    roof: { kind: 'sky' },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[0.1, 1.8], [1.03, 1.58], [1.86, 0.94], [2.53, -0.05], [2.95, -1.31], [3.1, -2.7], [2.95, -4.09], [2.53, -5.35], [1.86, -6.34], [1.03, -6.98], [0.1, -7.2], [-0.83, -6.98], [-1.66, -6.34], [-2.33, -5.35], [-2.75, -4.09], [-2.9, -2.7], [-2.75, -1.31], [-2.33, -0.05], [-1.66, 0.94], [-0.83, 1.58]] } }, // the fallen grave: a hole down into `coffin`
    ],
    foes: [
      { id: 'ghoul', at: [21.1, 8.3] }, // its arms in a box tomb, back to the path
      { id: 'ghoul', at: [-26.9, 10.3] }, // going from slab to slab along the west wall, its head on the stone, listening
      { id: 'ghoul', at: [-21.9, -17.7] }, // lying in wait under the yews
    ],
    set: [
      { id: 'fence_iron_a', at: [1.83, 2.63] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [4.63, 0.59] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [5.7, -2.7] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [4.63, -5.99] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [1.83, -8.03] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [-1.63, -8.03] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [-4.43, -5.99] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [-5.5, -2.7] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [-4.43, 0.59] }, // round the fallen grave, lower than a man
      { id: 'fence_iron_a', at: [-1.63, 2.63] }, // round the fallen grave, lower than a man
      { id: 'tree_drooping_a', at: [6.85, 5.34] }, // about the grave, each turned otherwise
      { id: 'tree_drooping_a', at: [8.14, -9.45] }, // about the grave, each turned otherwise
      { id: 'tree_drooping_a', at: [-5.92, -11.3] }, // about the grave, each turned otherwise
      { id: 'tree_drooping_a', at: [-7.94, 4.05] }, // about the grave, each turned otherwise
      { id: 'ledger_ghoul', at: [-0.1, -7.8] }, // tipped over the south brink
      { id: 'yew_double', at: [-21.9, -19.2] }, // two grown into one roof
      { id: 'grave_table_a', at: [-24.3, -15.7] }, // under the yews and by the path
      { id: 'grave_table_a', at: [-19.3, -21.1] }, // under the yews and by the path
      { id: 'grave_table_a', at: [11.5, 17.3] }, // under the yews and by the path
      { id: 'grave_table_a', at: [12.7, -14.7] }, // under the yews and by the path
      { id: 'grave_slate_skull_a', at: [17.1, 19.3] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [17.1, 14.3] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [17.1, 9.3] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [17.1, 4.3] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [17.1, -0.7] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [17.1, -5.7] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [17.1, -10.7] }, // the first row of the east half
      { id: 'grave_slate_skull_a', at: [20.5, 17.3] }, // the second row
      { id: 'grave_slate_skull_a', at: [20.5, 12.3] }, // the second row
      { id: 'grave_slate_skull_a', at: [20.5, 7.3] }, // the second row
      { id: 'grave_slate_skull_a', at: [20.5, 2.3] }, // the second row
      { id: 'grave_slate_skull_a', at: [20.5, -2.7] }, // the second row
      { id: 'grave_slate_skull_a', at: [20.5, -7.7] }, // the second row
      { id: 'grave_slate_skull_a', at: [20.5, -12.7] }, // the second row
      { id: 'grave_slate_urn_a', at: [26.1, 20.3] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.19, 16.63] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.28, 12.97] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.37, 9.3] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.46, 5.63] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.54, 1.97] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.63, -1.7] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.72, -5.37] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.81, -9.03] }, // along the east wall
      { id: 'grave_slate_urn_a', at: [26.9, -12.7] }, // along the east wall
      { id: 'grave_tablet_a', at: [-9.9, 19.3] }, // scattered
      { id: 'grave_tablet_a', at: [-15.9, 13.3] }, // scattered
      { id: 'grave_tablet_a', at: [-7.9, 10.3] }, // scattered
      { id: 'grave_tablet_a', at: [-19.9, 3.3] }, // scattered
      { id: 'grave_tablet_a', at: [-13.9, -8.7] }, // scattered
      { id: 'grave_tablet_a', at: [-5.9, -17.7] }, // scattered
      { id: 'grave_tablet_a', at: [8.1, -20.7] }, // scattered
      { id: 'grave_tablet_a', at: [14.1, -2.7] }, // scattered
      { id: 'grave_tablet_a', at: [-24.9, -2.7] }, // scattered
      { id: 'grave_broken_a', at: [7.1, 3.3] }, // near the hole, leaning to it
      { id: 'grave_broken_a', at: [-6.5, 1.3] }, // near the hole, leaning to it
      { id: 'grave_broken_a', at: [-7.3, -6.7] }, // near the hole, leaning to it
      { id: 'grave_broken_a', at: [6.7, -9.7] }, // near the hole, leaning to it
      { id: 'grave_broken_a', at: [-1.9, 6.9] }, // near the hole, leaning to it
      { id: 'grave_broken_a', at: [-27.3, 4.3] }, // near the hole, leaning to it
      { id: 'grave_broken_a', at: [-27.7, -7.7] }, // near the hole, leaning to it
      { id: 'grave_box_a', at: [23.5, 13.3] }, // the ghoul's is the middle one
      { id: 'grave_box_a', at: [22.7, 7.1] }, // the ghoul's is the middle one
      { id: 'grave_box_a', at: [23.7, -3.7] }, // the ghoul's is the middle one
      { id: 'cross_stone_a', at: [-21.9, 20.3] }, // north-west
      { id: 'cross_stone_a', at: [-25.3, 15.7] }, // north-west
      { id: 'cross_stone_a', at: [-18.3, 22.7] }, // north-west
      { id: 'cross_stone_a', at: [-13.9, 17.3] }, // north-west
      { id: 'statue_hooded_a', at: [8.1, -25.3] }, // by the church door
      { id: 'tools_a', at: [1.7, 4.5] }, // at the heap of thrown earth, north of the hole
    ],
  },
  // eleven floor slabs lifted beside dark places no deeper than a coffin, along the lane; the lane from the north door to the altar rail is clear, 3 m broad
  {
    id: 'church',
    kind: 'hall',
    at: [-4, 0, 72],
    turn: 90,
    shape: { kind: 'apse', wide: 11, long: 36 },
    high: 8,
    roof: { kind: 'barrel', rise: 5 },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [3, 1.6] }, // in the front pew, its hands on the rail; up when one is past the pulpit
      { id: 'ghoul', at: [2.6, -15.6] }, // half in an opened floor-grave by the tower arch
    ],
    set: [
      { id: 'pulpit_dutch', at: [4.2, -2] }, // south wall, second window to third
      { id: 'kroon_brass', at: [0, -9] }, // one hanging in the third bay, turning; one fallen before the pulpit
      { id: 'kroon_brass', at: [1.6, 0.6] }, // one hanging in the third bay, turning; one fallen before the pulpit
      { id: 'deathboard', at: [-4.8, -14] }, // high on the north wall, 4 m up
      { id: 'deathboard', at: [-4.8, 10] }, // high on the north wall, 4 m up
      { id: 'deathboard', at: [4.8, -8] }, // high on the south wall
      { id: 'deathboard', at: [4.8, 8] }, // high on the south wall
      { id: 'pew_a', at: [-4.4, -16] }, // thrown to the north wall
      { id: 'pew_a', at: [-4.4, -13] }, // thrown to the north wall
      { id: 'pew_a', at: [-4.4, -10] }, // thrown to the north wall
      { id: 'pew_a', at: [-4.4, -7] }, // thrown to the north wall
      { id: 'pew_a', at: [-4.4, -4] }, // thrown to the north wall
      { id: 'pew_a', at: [4.4, -13] }, // thrown to the south wall
      { id: 'pew_a', at: [4.4, -9.2] }, // thrown to the south wall
      { id: 'pew_a', at: [4.4, -5.4] }, // thrown to the south wall
      { id: 'pew_a', at: [2.4, 1.6] }, // still in place before the pulpit
      { id: 'pew_a', at: [2.4, 3.4] }, // still in place before the pulpit
      { id: 'pew_a', at: [2.4, 5.2] }, // still in place before the pulpit
      { id: 'pew_a', at: [2.4, 7] }, // still in place before the pulpit
      { id: 'rubble_brick_a', at: [-3, 11] }, // under the fallen boards
      { id: 'rubble_brick_a', at: [3, 13] }, // under the fallen boards
    ],
  },
  {
    id: 'tower',
    kind: 'shaft',
    at: [-27.4, 0, 72],
    shape: { kind: 'rect', wide: 6, long: 6 },
    high: 16,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-3, -3, 3, 3, 9, { holes: [{ shape: { kind: 'poly', points: [[-1.3, 0.8], [-1.3, -0.8], [-3, -0.8], [-3, 0.8]] } }, { shape: { kind: 'poly', points: [[0.7, 0.7], [0.7, -0.7], [-0.7, -0.7], [-0.7, 0.7]] } }] }), // the ringers' floor
      { kind: 'ladder', at: [-2.2, 0], face: 270, y0: 0, y1: 9, look: 'wood' }, // (it faces the nearest wall, 0.8 m off: see the book)
    ],
    cache: [2, -2.3], // an Echo casket, y 9: on the ringers' bench
    set: [
      { id: 'ladder_wood_a', at: [2.4, 2] }, // spare, against the wall
      { id: 'casket_echo_a', at: [2, -2.3], y: 9 }, // on the ringers' bench
    ],
  },
  {
    id: 'mausoleum',
    kind: 'hall',
    at: [-15.5, 0, 84],
    shape: { kind: 'rect', wide: 10, long: 8.5 },
    high: 4.5,
    roof: { kind: 'groin', bays: [1, 1], rise: 1.9 }, // its bays are my guess
    skin,
    foes: [
      { id: 'ghoul', at: [3.1, 1.4] }, // eating at the far side of the sepulchre
      { id: 'ghoul', at: [3.1, -1.6] }, // eating beside it
    ],
    // the parish strong-box: ordinary spoil at [-4.2, -3.4], y 0: broken open
    set: [
      { id: 'tomb_transi', at: [0, 0] }, // in the middle, feet to the east
      { id: 'gate_iron_a', at: [1.3, 3.7] }, // the wrought gate, open
      { id: 'deathboard', at: [4.7, 2] }, // on the east wall, 3 m up
      { id: 'deathboard', at: [4.7, -2] }, // on the east wall, 3 m up
      { id: 'statue_hooded_a', at: [-4.1, 3.2] }, // in the corner
      { id: 'chest_iron_a', at: [-4.2, -3.4] }, // the parish strong-box
    ],
  },
  // west wall: the cold hearth at (-4.2, 90.2); south window at (0, 92), broken from without
  {
    id: 'library',
    kind: 'hall',
    at: [0, 0, 85.5],
    shape: { kind: 'rect', wide: 9, long: 13 },
    high: 2.6,
    roof: { kind: 'groin', bays: [1, 1], rise: 1.7 }, // its bays are my guess
    skin,
    set: [
      { id: 'press_chained', at: [-2.6, 3.9] }, // in the west aisle
      { id: 'press_chained', at: [-2.6, 1] }, // in the west aisle
      { id: 'press_chained', at: [-2.6, -1.9] }, // in the west aisle
      { id: 'press_chained', at: [2, 3.9] }, // in the east aisle
      { id: 'press_chained', at: [2, -4.1] }, // in the east aisle
      { id: 'press_chained', at: [3.4, -1.4] }, // swung out from the wall before the stair
      { id: 'tile_prints', at: [0.2, -5.1] }, // end to end from the south window toward the swung press
      { id: 'tile_prints', at: [1.4, -2.9] }, // end to end from the south window toward the swung press
      { id: 'chair_wing_a', at: [-3.2, -3.7] }, // at the hearth
      { id: 'chair_wing_a', at: [-2.2, -5.5] }, // at the hearth
      { id: 'chimneypiece_marble_a', at: [-4.2, -4.7] }, // west wall, cold
      { id: 'candlestick_brass_a', at: [-2.4, 1.1] }, // on the desks
      { id: 'candlestick_brass_a', at: [2, 4.1] }, // on the desks
      { id: 'table_round_a', at: [-1.4, -4.3] }, // the decanter on it
    ],
  },
  {
    id: 'vault_steps',
    kind: 'stair',
    at: [11.4, -20, 85.5],
    shape: { kind: 'round', r: 4.3 },
    high: 23,
    roof: { kind: 'truss', rise: 2 },
    skin,
    decks: [
      slab(-4.2, -1.5, -1.6, 0, 0), // the head
      { kind: 'spiral', at: [0, 0], r0: 1.6, r1: 4.1, y0: 0, y1: -20, from: 270, sweep: 1440 },
    ],
  },
  // lights: a low green one in the throat of each basalt daemon at x .5 and -8, a low orange one in the onyx ones there; none in the third pair; the pipes lift the hangings one after another from east to west, all but the one at (-4, 92)
  {
    id: 'museum',
    kind: 'hall',
    at: [-10.5, -20, 85.5],
    turn: 90,
    shape: { kind: 'rect', wide: 14, long: 30 },
    high: 6.5,
    roof: { kind: 'barrel', rise: 3 },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-5.4, -10.9] }, // in the case nearest the breach, held by its straps until one has gone by
      { id: 'reanimated_corpse', at: [5.4, -10.7] }, // in the case across from it, the same
    ],
    set: [
      { id: 'daemon_basalt', at: [-5.3, 11] }, // north side; the light of the western one is dead, and it lies on its face
      { id: 'daemon_basalt', at: [-5.3, 2.5] }, // north side; the light of the western one is dead, and it lies on its face
      { id: 'daemon_basalt', at: [-5.3, -5] }, // north side; the light of the western one is dead, and it lies on its face
      { id: 'daemon_onyx', at: [5.3, 11] }, // south side; the western one is dead
      { id: 'daemon_onyx', at: [5.3, 2.5] }, // south side; the western one is dead
      { id: 'daemon_onyx', at: [5.3, -5] }, // south side; the western one is dead
      { id: 'hanging_charnel', at: [-6.5, 7.9] }, // on the north wall between the daemons, whole
      { id: 'hanging_charnel', at: [-6.5, -0.2] }, // on the north wall between the daemons, whole
      { id: 'hanging_charnel', at: [6.5, 6.5] }, // on the south wall, whole; the first, at x -4, hides the inmost room's door and never lifts
      { id: 'hanging_charnel', at: [6.5, -0.2] }, // on the south wall, whole; the first, at x -4, hides the inmost room's door and never lifts
      { id: 'hanging_charnel', at: [-6.5, -13.1] }, // west of the third pair, charred to half their length
      { id: 'hanging_charnel', at: [6.5, -7.9] }, // west of the third pair, charred to half their length
      { id: 'hanging_charnel', at: [6.5, -13.1] }, // west of the third pair, charred to half their length
      { id: 'hanging_charnel', at: [-1.9, -14.6] }, // west of the third pair, charred to half their length
      { id: 'hanging_charnel', at: [2.1, -14.6] }, // west of the third pair, charred to half their length
      { id: 'case_mummy', at: [-6.2, 13.5] }, // between the columns
      { id: 'case_mummy', at: [-6.2, 4.8] }, // between the columns
      { id: 'case_mummy', at: [-6.2, -2.4] }, // between the columns
      { id: 'case_mummy', at: [6.2, 13.5] }, // between the columns
      { id: 'case_mummy', at: [6.2, 4.3] }, // between the columns
      { id: 'case_mummy', at: [6.2, -2.4] }, // between the columns
      { id: 'case_empty', at: [-6.1, -10.9] }, // the two nearest the breach hold those who step down
      { id: 'case_empty', at: [6.1, -10.7] }, // the two nearest the breach hold those who step down
      { id: 'case_empty', at: [-4.3, -14.2] }, // the two nearest the breach hold those who step down
      { id: 'case_empty', at: [4.4, -14.2] }, // the two nearest the breach hold those who step down
      { id: 'cabinet_ebony', at: [-4.9, 14.5] }, // against the east wall
      { id: 'cabinet_ebony', at: [2.7, 14.5] }, // against the east wall
      { id: 'cabinet_ebony', at: [5.1, 14.5] }, // against the east wall
      { id: 'instruments_charnel', at: [3.1, 8.3] }, // south side
      { id: 'portfolio_stand', at: [-2.1, 14.3] }, // beside the single door
      { id: 'candelabrum_floor_a', at: [-3.5, 12.9] }, // unlit, beside the first pair
      { id: 'candelabrum_floor_a', at: [3.5, 12.9] }, // unlit, beside the first pair
      { id: 'bones_skulls_a', at: [-6.6, 5.9] }, // in the niches
      { id: 'bones_skulls_a', at: [6.6, 8.9] }, // in the niches
      { id: 'bones_skulls_a', at: [-6.6, -3.4] }, // in the niches
      { id: 'rubble_ashlar_a', at: [-6.1, -6.5] }, // in the breach
      { id: 'rubble_ashlar_a', at: [-3.5, -7.9] }, // in the breach
      { id: 'rubble_brick_a', at: [0.1, -12.3] }, // the west end
    ],
  },
  {
    id: 'charnel',
    kind: 'hall',
    at: [-4, -20, 97.5],
    shape: { kind: 'rect', wide: 8, long: 6 },
    high: 3,
    roof: { kind: 'groin', bays: [1, 1], rise: 0.8 }, // its bays are my guess
    skin,
    // the tome *St John's Diary* at [0, -0.9], y -20: on the prie-dieu
    // the hoard, 700 Echoes at [0, -2.3], y -20: at the niche's foot
    set: [
      { id: 'shrine_amulet', at: [0, -2.4] }, // the south niche
      { id: 'lectern_a', at: [0, -0.9] }, // the prie-dieu
      { id: 'tome_a', at: [0, -0.9] }, // on it
      { id: 'candelabrum_floor_a', at: [-2, -1.9] }, // to both sides
      { id: 'candelabrum_floor_a', at: [2, -1.9] }, // to both sides
      { id: 'candlestick_brass_a', at: [-0.9, -1.9] }, // the one that burns
      { id: 'cabinet_ebony', at: [-3.2, 2.1] }, // by the door
    ],
  },
  // trap: the robbers' spikes at (-13, 72), the passage's breadth, 1.6 m of its length
  {
    id: 'catacomb',
    kind: 'passage',
    at: [-9.5, -20, 72],
    turn: 90,
    shape: { kind: 'rect', wide: 5, long: 44 },
    high: 2.2,
    roof: { kind: 'barrel', rise: 1.6 },
    skin,
    foes: [
      { id: 'ghoul', at: [-1.4, 5.5] }, // in a loculus of the second tier; out feet first behind whoever has passed
      { id: 'rat_swarm', at: [0, 16.5] }, // pours from the gutter by the lift
    ],
    set: [
      { id: 'skeleton_lying_a', at: [-2, -14.5] }, // in the open loculi
      { id: 'skeleton_lying_a', at: [2, -6.5] }, // in the open loculi
      { id: 'skeleton_lying_a', at: [-2, 1.5] }, // in the open loculi
      { id: 'skeleton_lying_a', at: [2, 11.5] }, // in the open loculi
      { id: 'bones_limb_a', at: [0, -17.5] }, // in the gutter
      { id: 'bones_limb_a', at: [0.4, -4.5] }, // in the gutter
      { id: 'coffin_pine_a', at: [-1.6, 18.9] }, // stacked at the east end
      { id: 'coffin_pine_a', at: [-1.6, 21.1] }, // stacked at the east end
      { id: 'coffin_pine_a', at: [1.8, 18.9] }, // the same
      { id: 'coffin_pine_a', at: [1.8, 21.1] }, // the same
    ],
  },
  {
    id: 'catafalque',
    kind: 'shaft',
    at: [18.2, -20, 72],
    shape: { kind: 'rect', wide: 4.4, long: 3.8 },
    high: 23.4,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-2.2, -1.9, -1.3, 1.9, 0), // the sill behind the altar
      { kind: 'lift', id: 'catafalque_lift1', at: [0.4, 0], shape: { kind: 'round', r: 1.6 }, stops: [-20, 0], look: 'cage' }, // the coffin-lift; it stands at the bottom
    ],
    set: [
      { id: 'catafalque_lift', at: [0.4, 0] }, // the lift's car
      { id: 'lantern_hanging_a', at: [1.6, 1.4] }, // lit
    ],
  },
  // the wall is bones laid end outward to 2 m, over them one course of skulls; the lamp at (-29.2, 52.8) throws the shadow of the hill
  {
    id: 'ossuary',
    kind: 'hall',
    at: [-31, -25, 58],
    shape: { kind: 'round', r: 9 },
    high: 10,
    roof: { kind: 'dome', rise: 3 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[5, -7.42], [3.57, -8.21], [2.01, -8.72], [1.3, -5.65], [2.31, -5.32], [3.24, -4.81]] }, y: -20, under: 'solid' }, // the threshold
      { kind: 'spiral', at: [0, 0], r0: 5.8, r1: 9, y0: -20, y1: -25, from: 166, sweep: 196, ramp: true }, // the ramp of trodden earth
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0, 3.2], [1.22, 2.96], [2.26, 2.26], [2.96, 1.22], [3.2, 0], [2.96, -1.22], [2.26, -2.26], [1.22, -2.96], [0, -3.2], [-1.22, -2.96], [-2.26, -2.26], [-2.96, -1.22], [-3.2, 0], [-2.96, 1.22], [-2.26, 2.26], [-1.22, 2.96]] }, y: -21.2, under: 'solid' }, // the hill of bones, heaped to 4 m
    ],
    foes: [
      { id: 'ghoul', at: [4.4, 0.8] }, // squatting at the foot of the hill, sorting
      { id: 'reanimated_corpse', at: [-4.2, -2] }, // against the hill, to its armpits in bones
    ],
    set: [
      { id: 'bones_skulls_a', at: [3, 3.6] }, // about the hill
      { id: 'bones_skulls_a', at: [-2.6, 3.8] }, // about the hill
      { id: 'bones_skulls_a', at: [-4.6, 0] }, // about the hill
      { id: 'bones_limb_a', at: [0, 3.9] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [2.76, 2.76] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [3.9, 0] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [2.76, -2.76] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [0, -3.9] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [-2.76, -2.76] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [-3.9, 0] }, // at the foot of the hill
      { id: 'bones_limb_a', at: [-2.76, 2.76] }, // at the foot of the hill
      { id: 'bones_ribcage_a', at: [1.47, 4.04] }, // at the foot of the hill
      { id: 'bones_ribcage_a', at: [4.04, -1.47] }, // at the foot of the hill
      { id: 'bones_ribcage_a', at: [-1.47, -4.04] }, // at the foot of the hill
      { id: 'bones_ribcage_a', at: [-4.04, 1.47] }, // at the foot of the hill
      { id: 'lantern_hanging_a', at: [1.8, 5.2] }, // on the kerb at the foot of the ramp, lit
    ],
  },
  // trap: the robbers' spikes at (-31.8, 34), the tunnel's breadth, 1.6 m of its length, under boards; the black corner stands out of the east side at (-28, 29)
  {
    id: 'delving',
    kind: 'cave',
    at: [-29.5, -25, 24.2],
    shape: { kind: 'cave', points: [[0.1, -23.6], [-0.1, -16.8], [-1.1, -10.8], [2.1, -5.8], [3.1, 0.2], [1.5, 7.2], [2.9, 14.2], [6.3, 17.4], [6.3, 21.2], [2.1, 21], [-0.9, 16.2], [-1.9, 7.2], [-1.1, 0.2], [-3.1, -5.8], [-4.9, -11.8], [-3.5, -17.8], [-3.1, -23.6]] },
    high: 2.2,
    roof: { kind: 'cave', rise: 0.8 },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [0.1, 4.2] }, // comes and goes between the bends with an empty sack over its shoulder
    ],
    set: [
      { id: 'sacks_a', at: [-2.4, -21.2] }, // by the barrow
      { id: 'sacks_a', at: [1.5, -4.8] }, // by the barrow
      { id: 'planks_a', at: [-2.9, -8.2] }, // at the bends
      { id: 'planks_a', at: [2.3, 2.2] }, // at the bends
      { id: 'tools_a', at: [-0.1, 14.2] }, // on the wall
      { id: 'lantern_hanging_a', at: [5.5, 18.4] }, // the second lamp, at the end
    ],
  },
  {
    id: 'robbers',
    kind: 'hall',
    at: [-16.5, -25, 4.5],
    shape: { kind: 'rect', wide: 10, long: 8.5 },
    high: 3.2,
    roof: { kind: 'slabs' },
    skin,
    box: [-3.3, 2.3], // a box of cartridges, y -25: on a cot
    set: [
      { id: 'table_plank_a', at: [-0.5, 2.5] }, // the trestle: bread, the chalk
      { id: 'bedroll_a', at: [-3.3, 2.3] }, // the two cots
      { id: 'bedroll_a', at: [2.5, 2.9] }, // the two cots
      { id: 'brazier_a', at: [-1.9, -0.1] }, // cold
      { id: 'tools_a', at: [-4.3, -1.5] }, // spades by size
      { id: 'tools_a', at: [3.5, 3.5] }, // spades by size
      { id: 'sacks_a', at: [4.1, -3.1] }, // 
      { id: 'sacks_a', at: [-4.1, -3.1] }, // 
      { id: 'rope_coil_a', at: [4.3, 2.1] }, // 
      { id: 'rope_coil_a', at: [-2.9, -3.5] }, // 
      { id: 'lantern_hanging_a', at: [-4.5, 0.9] }, // on the west wall
      { id: 'planks_a', at: [-0.9, -3.7] }, // 
      { id: 'cartridge_box_a', at: [-3.3, 2.3] }, // on a cot
    ],
  },
  {
    id: 'grave',
    kind: 'shaft',
    at: [-7.7, -25, 4.5],
    shape: { kind: 'rect', wide: 4.4, long: 4.4 },
    high: 27.6,
    roof: { kind: 'truss', rise: 1.2 },
    skin,
    decks: [
      slab(-2.2, -2.2, 2.2, 2.2, 0, { holes: [{ shape: { kind: 'poly', points: [[-0.8, 2.2], [-0.8, 0.5], [-2.2, 0.5], [-2.2, 2.2]] } }] }), // the bier-house
      slab(-2.2, -2.2, 2.2, 2.2, -8.4, { holes: [{ shape: { kind: 'poly', points: [[2.2, -0.5], [2.2, -2.2], [0.8, -2.2], [0.8, -0.5]] } }] }), // a landing
      slab(-2.2, -2.2, 2.2, 2.2, -16.8, { holes: [{ shape: { kind: 'poly', points: [[-0.8, -0.5], [-0.8, -2.2], [-2.2, -2.2], [-2.2, -0.5]] } }] }), // a landing
      { kind: 'ladder', at: [-1.7, -1.3], face: 270, y0: -25, y1: -16.8, look: 'wood' }, // (it faces the nearest wall, 0.5 m off: see the book)
      { kind: 'ladder', at: [1.7, -1.3], face: 90, y0: -16.8, y1: -8.4, look: 'wood' }, // (it faces the nearest wall, 0.5 m off: see the book)
      { kind: 'ladder', at: [-1.7, 1.3], face: 270, y0: -8.4, y1: 0, look: 'wood' }, // (it faces the nearest wall, 0.5 m off: see the book)
    ],
    set: [
      { id: 'coffin_pine_a', at: [1.1, 1.5] }, // broken up into sheeting
      { id: 'rope_coil_a', at: [1.7, -1.7], y: 0 }, // the lowering-ropes
      { id: 'rope_coil_a', at: [1.7, 1.7], y: 0 }, // the lowering-ropes
    ],
  },
  // no light of its own: the moon in the door at its end
  {
    id: 'dromos',
    kind: 'passage',
    at: [-13.67, -25, 16.37],
    turn: 166.5,
    shape: { kind: 'rect', wide: 5, long: 11.2 },
    high: 5.5,
    roof: { kind: 'corbel', rise: 2 },
    skin,
    set: [
      { id: 'hound_winged', at: [-1.6, -2.6] }, // two and two, turned inward
      { id: 'hound_winged', at: [-1.6, 2.59] }, // two and two, turned inward
      { id: 'hound_winged', at: [1.6, -2.59] }, // two and two, turned inward
      { id: 'hound_winged', at: [1.6, 2.6] }, // two and two, turned inward
    ],
  },
  // the crown is open to the grave in `tombs`: an oval 6 by 9 m about (-8, 40); the one beam falls from it to z 43 to 52; twelve piers at r 14.4
  {
    id: 'coffin',
    kind: 'hall',
    at: [-8, -25, 40],
    shape: { kind: 'round', r: 17.5 },
    high: 9.5,
    roof: { kind: 'dome', rise: 12 },
    skin,
    ring: { at: [0, 0], r: 12.5 },
    // the *Silver Vial of the Jade Amulet* at [0, -11.5], y -25: when the hound is dead
    set: [
      { id: 'coffin_ghoul', at: [0, -14] }, // under the broken arch, before the south wall
      { id: 'lintel_hound', at: [-4, 16.4] }, // over the door, inside, 4.5 m up
      { id: 'rubble_ashlar_a', at: [14.4, -7.6] }, // under the snapped piers, outward
      { id: 'rubble_ashlar_a', at: [-14.6, -7] }, // under the snapped piers, outward
      { id: 'rubble_ashlar_a', at: [13.4, 9] }, // under the snapped piers, outward
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('lychgate', null, { at: [0, 0.2], y: 0, wide: 2.8, high: 2.8 }), // the entrance: oak posts, no leaf
  way('lychgate', 'tombs', { at: [0, 9], y: 0, wide: 2.8, high: 2.8 }), // posts and a tie-beam
  way('grave', 'lychgate', { at: [-4.5, 4.5], y: 0, wide: 1.3, high: 2.2, kind: 'shortcut' }), // the bier-house door, plank, barred within
  way('tombs', 'church', { at: [-4, 65.7], y: 0, wide: 2, high: 3.6, head: 'pointed' }), // the north door; one leaf hangs, one lies
  way('church', 'tower', { at: [-23.2, 72], y: 0, wide: 2, high: 3.4, head: 'pointed' }), // the tower arch, a rood of rope behind it
  way('tower', null, { at: [-27.4, 68.4], y: 9, wide: 1.4, high: 2.2, head: 'pointed', kind: 'window' }), // the ringers' look-out, north over the yard
  way('church', 'mausoleum', { at: [-15.5, 78.6], y: 0, wide: 2.4, high: 3.2, head: 'round' }), // a wrought gate stands open
  way('church', 'library', { at: [0, 78.3], y: 0, wide: 1.4, high: 2.4, head: 'segment' }), // iron-bound oak, ajar
  way('library', 'vault_steps', { at: [5.8, 85.5], y: 0, wide: 1.2, high: 2.3 }), // a book-press swung out on a pivot
  way('vault_steps', 'museum', { at: [5.8, 85.5], y: -20, wide: 1.4, high: 2.4, head: 'pointed' }), // "the single door": scored near its foot
  way('museum', 'charnel', { at: [-4, 93.5], y: -20, wide: 1.3, high: 2.4 }), // hidden (insight 4); behind the one hanging that does not lift when the others do
  way('museum', 'catacomb', { at: [-19, 76.5], y: -20, wide: 2.4, high: 2.6, head: 'broken' }), // the breach, 4 m through fallen stone
  way('catacomb', 'catafalque', { at: [14.2, 72], y: -20, wide: 2.6, high: 2.8, head: 'segment' }), // an iron grille folded back
  way('catafalque', 'church', { at: [15, 72], y: 0, wide: 2.6, high: 2.8, head: 'segment', kind: 'shortcut' }), // the grille behind the altar, latched on the lift's side
  way('catacomb', 'ossuary', { at: [-28.5, 68.1], y: -20, wide: 1.8, high: 2.4, head: 'round' }), // two worn steps
  way('ossuary', 'delving', { at: [-31, 48.4], y: -25, wide: 1.8, high: 2.4, head: 'broken' }), // knocked through a wall of bones
  way('delving', 'robbers', { at: [-22.3, 4.9], y: -25, wide: 2, high: 2.4 }), // two props and a cap
  way('robbers', 'grave', { at: [-10.7, 4.5], y: -25, wide: 1.4, high: 2.3 }), // two props and a cap
  way('robbers', 'dromos', { at: [-15.1, 9.5], y: -25, wide: 2.8, high: 3.2, head: 'trapezoid' }), // black jambs leaning in
  way('dromos', 'coffin', { at: [-12.22, 22.4], y: -25, wide: 3, high: 4.4, head: 'trapezoid' }), // the mist; the temple's door
];
