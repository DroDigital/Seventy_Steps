// The first draft of witch_house, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/witch_house.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'hallway',
    kind: 'passage',
    at: [-6, 0, 0],
    shape: { kind: 'rect', wide: 12, long: 3.2 },
    high: 3.6,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'crate_low_a', at: [-4.6, -1] }, // five letter-boxes knocked from it
      { id: 'lamp_oil_a', at: [-5.2, 1.1] }, // on the bracket shelf
      { id: 'pump_yard_iron', at: [5, -1.2] }, // outside, in the yard at (−30, 26): only its handle is seen from the half landings
    ],
  },
  {
    id: 'parlour',
    kind: 'hall',
    at: [-6.5, 0, 8],
    shape: { kind: 'rect', wide: 10, long: 10 },
    high: 3.6,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [-2.9, -2.6] }, // boils out from under the bed to the candle grease
      { id: 'rat_swarm', at: [3.1, 2.6] }, // under the loom bench, a breath later
    ],
    // the weapon `razor` at [4.1, -4], y 0: on the washstand
    set: [
      { id: 'bed_iron_a', at: [-3.5, -3.4] }, // a grey blanket
      { id: 'shrine_loomfixer', at: [-4.5, 0] }, // by the bricked-up hearth, three of its candles lit
      { id: 'bench_loomfixer', at: [4.3, 2] }, // under the street window
      { id: 'stove_iron_a', at: [-4.1, 2.6] }, // its pipe in the old hearth
      { id: 'washstand_a', at: [4.3, -4.2] }, // 
    ],
  },
  {
    id: 'stair',
    kind: 'stair',
    at: [-18.25, 0, 0],
    shape: { kind: 'rect', wide: 9.5, long: 9.5 },
    high: 8.6,
    roof: { kind: 'beams' },
    skin,
    decks: [
      flight([2.85, -3.6], [-1.35, -3.6], 0, 2.5, 1.9, { under: 'solid' }),
      slab(-4.75, -4.75, -1.35, -2.4, 2.5, { under: 'solid' }), // the turn
      flight([-3.5, -2.4], [-3.5, 1.7], 2.5, 5, 2.3, { under: 'solid' }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-4.75, 4.75], [4.75, 4.75], [4.75, 2.5], [-2.05, 2.5], [-2.05, 1.7], [-4.75, 1.7]] }, y: 5 }, // the gallery of the second storey, over the way to the kitchen
    ],
  },
  {
    id: 'kitchen',
    kind: 'hall',
    at: [-29.75, 0, 0.5],
    shape: { kind: 'rect', wide: 10.5, long: 10 },
    high: 3.6,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-3.65, -2.1] }, // lurks behind the hearth's cheek, kneeling with its head in the bake-oven
    ],
    box: [3.75, -0.5], // cartridges, y 0: on the deal table's far end
    set: [
      { id: 'range_iron_a', at: [-4.25, 1.5] }, // crooked in the first house's hearth, 3 m broad under an oak lintel; its door open on embers
      { id: 'table_plank_a', at: [2.35, -0.3] }, // tin plates
      { id: 'stool_a', at: [0.75, -1.9] }, // 
      { id: 'bucket_a', at: [4.55, -4.3] }, // 
      { id: 'chair_ladderback_a', at: [3.75, 1.5] }, // one, thrown over
    ],
  },
  {
    id: 'pantry',
    kind: 'hall',
    at: [-30, 0, 11.5],
    shape: { kind: 'poly', points: [[-5, 4.5], [5, 4.5], [5, -1.4], [-5, -4.5]] },
    high: 3.4,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'barrel_oak_a', at: [4, 3.5] }, // flour, with small hand prints in it
      { id: 'jar_stoneware_a', at: [-4.2, 3.5] }, // on the shelves, six
      { id: 'sacks_a', at: [2, 3.7] }, // 
    ],
  },
  {
    id: 'lodgers',
    kind: 'passage',
    at: [-29.75, 5, -2.8],
    shape: { kind: 'rect', wide: 10.5, long: 3.4 },
    high: 3.4,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-3.85, 0] }, // stands with its brow against Dombrowski's door-frame, and turns when a board speaks
    ],
    set: [
      { id: 'washstand_a', at: [3.75, -1.1] }, // 
      { id: 'lamp_oil_a', at: [-4.45, -1] }, // on the floor at the far end, so that who stands in the passage is black against it
    ],
  },
  {
    id: 'elwood',
    kind: 'hall',
    at: [-6.5, 5, 1.2],
    shape: { kind: 'rect', wide: 10, long: 11.6 },
    high: 3.4,
    roof: { kind: 'flat' },
    skin,
    set: [
      { id: 'bed_iron_a', at: [-3.3, -4] }, // the host's couch
      { id: 'couch_stained', at: [3.1, -3.4] }, // the guest's couch: "a great red stain" gone brown, the bedclothes pulled down
      { id: 'rug_worn_a', at: [0.5, -1.8] }, // "the carpet's edge", and a strip of bare boards between it and the base-board
      { id: 'table_plank_a', at: [2.5, 3.8] }, // differential equations; the two chairs they sat up in
      { id: 'chair_ladderback_a', at: [1.1, 2.8] }, // two
      { id: 'lamp_oil_a', at: [2.9, 4.2] }, // green-shaded, low
      { id: 'tin_sheet_gnawed', at: [4.7, -5.2] }, // at .35 m, nailed over the first hole; the fresh one is beside it
    ],
  },
  {
    id: 'desrochers',
    kind: 'hall',
    at: [-30, 5, 8.5],
    shape: { kind: 'poly', points: [[-5, 7.5], [5, 7.5], [5, -4.4], [-5, -7.5]] },
    high: 3.4,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [-3.2, -4.9] }, // comes out of the laths of the slant when one is half way to the table
    ],
    set: [
      { id: 'table_plank_a', at: [0, -0.5] }, // pushed under the middle of Gilman's floor
      { id: 'stool_a', at: [0, -0.5] }, // on the table: he stood on it to listen
      { id: 'bed_iron_a', at: [3.6, 5.5] }, // dragged to the wall farthest from the slant
      { id: 'trunk_steamer_a', at: [-3.8, 5.5] }, // 
      { id: 'snowshoes_ash', at: [4.4, 2.5] }, // on their nail
    ],
  },
  {
    id: 'dombrowski',
    kind: 'hall',
    at: [-41.25, 5, -1.5],
    shape: { kind: 'rect', wide: 9.5, long: 11 },
    high: 3.4,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-2.75, -2.9] }, // in the armchair, the rent book on its knee
      { id: 'rat_swarm', at: [-3.15, 3.9] }, // in the open wardrobe
    ],
    cache: [3.25, -4.1], // an Echo casket, y 5: in the half-packed trunk (`cache`)
    set: [
      { id: 'wardrobe_a', at: [-3.95, 4.1] }, // one door open
      { id: 'chair_wing_a', at: [-3.15, -3.3] }, // 
      { id: 'drawers_a', at: [0.25, -4.9] }, // 
      { id: 'samovar_brass_dombrowski', at: [0.25, -4.9] }, // on the drawers
      { id: 'bed_iron_a', at: [2.25, 3.9] }, // a feather bed on it
      { id: 'trunk_steamer_a', at: [3.45, -4.3] }, // half packed
      { id: 'lamp_oil_a', at: [0.65, 2.5] }, // red-shaded
      { id: 'table_round_a', at: [-0.75, -0.1] }, // tins of mouse-bane stacked like a shop
    ],
  },
  {
    id: 'back_stair',
    kind: 'stair',
    at: [-30.5, -4.4, -9.75],
    shape: { kind: 'rect', wide: 7, long: 7.5 },
    high: 18,
    roof: { kind: 'slant', low: 18, toward: 'v+' }, // toward which side: the book
    skin,
    decks: [
      flight([1.8, -2.15], [1.8, 1.85], -4.4, -2.2, 3.4, { under: 'solid' }),
      slab(-3.5, 1.85, 3.5, 3.75, -2.2, { under: 'solid' }), // half landing
      flight([-1.8, 1.85], [-1.8, -2.15], -2.2, 0, 3.4, { under: 'solid' }),
      slab(-3.5, -3.75, 3.5, -2.15, 0), // landing
      flight([1.8, -2.15], [1.8, 1.85], 0, 2.5, 3.4, { under: 'open' }),
      slab(-3.5, 1.85, 3.5, 3.75, 2.5), // half landing
      flight([-1.8, 1.85], [-1.8, -2.15], 2.5, 5, 3.4, { under: 'open' }),
      slab(-3.5, -3.75, 3.5, -2.15, 5), // landing
      flight([1.8, -2.15], [1.8, 1.85], 5, 7.5, 3.4, { under: 'open' }),
      slab(-3.5, 1.85, 3.5, 3.75, 7.5), // half landing
      flight([-1.8, 1.85], [-1.8, -2.15], 7.5, 10, 3.4, { under: 'open' }),
      slab(-3.5, -3.75, 3.5, -2.15, 10), // landing
    ],
    foes: [
      { id: 'reanimated_corpse', at: [-0.1, 2.81], y: 2.5 }, // on the half landing, going down, always down
    ],
    set: [
      { id: 'lantern_hanging_a', at: [-2.9, -3.15] }, // on a nail; another at the attic's landing; between them nothing
    ],
  },
  {
    id: 'landing',
    kind: 'hall',
    at: [-29.75, 10, -0.25],
    shape: { kind: 'rect', wide: 10.5, long: 8.5 },
    high: 6.6,
    roof: { kind: 'truss', rise: 2 },
    skin,
    decks: [
      slab(-5.25, -4.25, 5.25, 4.25, 15, { holes: [{ shape: { kind: 'poly', points: [[3.75, 3.75], [3.75, 1.75], [1.75, 1.75], [1.75, 3.75]] } }] }), // the cobwebbed level loft of loose planks
      { kind: 'ladder', at: [2.75, 2.05], face: 0, y0: 10, y1: 15 }, // (it faces the nearest wall, 2.2 m off: see the book)
    ],
    // THE SIGN `arkham_witch`, *Witch House Stair*; one rests at (−32.4, −1.8) at [-3.45, 3.35], y 10: on the −z wall
    set: [
      { id: 'chair_ladderback_a', at: [-3.85, -1.85] }, // and a blanket over it
      { id: 'lamp_oil_a', at: [-4.25, -1.05] }, // lit
      { id: 'aperture_pegged_planks', at: [-0.25, -4.05], y: 15 }, // in the +z partition, its pegs driven from the other side
    ],
  },
  {
    id: 'closet',
    kind: 'hall',
    at: [-40.75, 10, -0.25],
    shape: { kind: 'rect', wide: 8.5, long: 5.9 },
    high: 3,
    roof: { kind: 'flat' },
    skin,
    // the tome *Keziah's Formulae* (Insight 1) at [-2.85, 1.35], y 10: on a plank desk
    set: [
      { id: 'table_plank_a', at: [-3.25, 1.15] }, // a plank desk
      { id: 'stool_a', at: [-1.85, 0.95] }, // 
      { id: 'candles_a', at: [-3.25, 2.15] }, // unlit
      { id: 'tome_a', at: [-3.05, 1.25] }, // 
    ],
  },
  {
    id: 'gilman',
    kind: 'hall',
    at: [-30, 10, 10.75],
    shape: { kind: 'poly', points: [[-5, 5.25], [5, 5.25], [5, -2.15], [-5, -5.25]] },
    high: 2.3,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    // his notes at [-3.4, 2.75], y 10: on the table: a line for the journal, if one is already in the game
    set: [
      { id: 'bed_iron_a', at: [-0.4, 1.35] }, // "the meagre iron bed", across the middle of the floor
      { id: 'table_plank_a', at: [-3.8, 2.75] }, // under the one narrow window
      { id: 'chair_ladderback_a', at: [-2.4, 2.75] }, // 
      { id: 'rathole_plaster_gnawed', at: [3.4, -2.15] }, // the same model at a tenth: a hand high, a small brown bone before it
      { id: 'candlestick_brass_a', at: [3.4, -2.25] }, // jammed in the hole
      { id: 'tin_sheet_gnawed', at: [2.8, -2.25] }, // at .35 m, torn
      { id: 'plumb_bob_chalk', at: [-1, -3.45] }, // hung from a nail in the slant
    ],
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [-30, -4.4, 0.5],
    shape: { kind: 'rect', wide: 12, long: 10 },
    high: 3,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'rat_swarm', at: [4.4, -3.3] }, // in the chimney's arched base, where the potatoes were
    ],
    set: [
      { id: 'barrel_oak_a', at: [-4.8, -3.5] }, // ash, three
      { id: 'crate_low_a', at: [-4.6, 3.5] }, // 
      { id: 'sacks_a', at: [4, -4.3] }, // 
      { id: 'lantern_hanging_a', at: [-3, -4.1] }, // on the coal
    ],
  },
  {
    id: 'vault',
    kind: 'hall',
    at: [-16, -4.4, -1],
    shape: { kind: 'rect', wide: 12, long: 14 },
    high: 2,
    roof: { kind: 'barrel', rise: 1 },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-4, 5] }, // at the far arch, its face to the bricks
      { id: 'rat_swarm', at: [3.6, -5.4] }, // comes in by the hole as one looks at it
    ],
    set: [
      { id: 'bottles_a', at: [-5.3, -3] }, // in the arches
      { id: 'candles_a', at: [-5.2, -5.6] }, // one, lit, in the third arch
      { id: 'rubble_brick_a', at: [4.8, -6.2] }, // at the gnawed hole
      { id: 'trunk_steamer_a', at: [5, 5.6] }, // 
    ],
  },
  {
    id: 'cistern',
    kind: 'hall',
    at: [-3, -4.4, -1],
    shape: { kind: 'round', r: 5.5 },
    high: 2.4,
    roof: { kind: 'dome', rise: 1 },
    skin,
    pits: [
      { kind: 'pool', at: [0, 0], shape: { kind: 'poly', points: [[3.4, 0], [3.28, 0.88], [2.94, 1.7], [2.4, 2.4], [1.7, 2.94], [0.88, 3.28], [0, 3.4], [-0.88, 3.28], [-1.7, 2.94], [-2.4, 2.4], [-2.94, 1.7], [-3.28, 0.88], [-3.4, 0], [-3.28, -0.88], [-2.94, -1.7], [-2.4, -2.4], [-1.7, -2.94], [-0.88, -3.28], [0, -3.4], [0.88, -3.28], [1.7, -2.94], [2.4, -2.4], [2.94, -1.7], [3.28, -0.88]] }, y: -6, water: -4.65 }, // the pool, its black water .5 under the walk and 4 m deep: how deep, the book
    ],
    // a vial of the oil at [4.5, 0], y -4.4: on the far side of the walk
  },
  {
    id: 'sump',
    kind: 'hall',
    at: [-30, -4.4, 11.5],
    shape: { kind: 'poly', points: [[-5, 4.5], [5, 4.5], [5, -1.4], [-5, -4.5]] },
    high: 3,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [3, 2.5] }, // lurks in the ash, one hand out of it
    ],
    set: [
      { id: 'candles_a', at: [-1.6, -3] }, // burning in the crack of the slant, on the wrong side of it
      { id: 'sacks_a', at: [-3, 2.5] }, // 
    ],
  },
  {
    id: 'ratholes',
    kind: 'passage',
    at: [-9.5, -12.7, 19.4],
    turn: 168.23,
    shape: { kind: 'rect', wide: 2.8, long: 24.52 },
    high: 2.4,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    decks: [
      slab(-1.4, -12.26, 1.4, -10.46, -4.4, { under: 'solid' }),
      flight([0, -10.46], [0, 10.46], -4.4, -12.7, 2.8, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'rat_swarm', at: [-0.06, -9.59], y: -5.2 }, // coming up against one, all at once, as from something
      { id: 'rat_swarm', at: [-0.04, 7.16], y: -11.7 }, // below the bones, slower, larger
    ],
    set: [
      { id: 'bones_limb_a', at: [-0.07, -0.8], y: -8.4 }, // of fowls, for the most part
      { id: 'rubble_fieldstone_a', at: [0.58, 11.12] }, // 
    ],
  },
  {
    id: 'burrow',
    kind: 'cave',
    at: [1.2, -12.7, 30.2],
    shape: { kind: 'round', r: 5 },
    high: 3.2,
    roof: { kind: 'cave', rise: 0.6 },
    skin,
    // the tome *Gilman's Dream-Diary* and the hoard, 500 Echoes at [2.4, -1.4], y -12.7: under the torn paper
    set: [
      { id: 'nest_jenkin', at: [2.8, 1.6] }, // 
      { id: 'crucifix_nickel_broken', at: [1.4, 2.6] }, // its chain broken: Gilman wore it
      { id: 'casket_echo_a', at: [2.4, -1.6] }, // 
      { id: 'bones_limb_a', at: [-0.2, -3.4] }, // 
    ],
  },
  {
    id: 'slate_way',
    kind: 'passage',
    at: [-10.1, -21, 44.8],
    turn: 195.88,
    shape: { kind: 'rect', wide: 2.8, long: 24.12 },
    high: 2.6,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    decks: [
      slab(-1.4, -12.06, 1.4, -10.26, -12.7, { under: 'solid' }),
      flight([0, -10.26], [0, 10.26], -12.7, -21, 2.8, { under: 'solid', ramp: true }),
    ],
  },
  {
    id: 'abyss',
    kind: 'cave',
    at: [-38, -50, 50],
    shape: { kind: 'poly', points: [[-24, -6.8], [-16, 21.2], [-2, 29], [14, 29], [20, 22], [21, 1.2], [22.4, -16.8], [14, -27.8], [-2, -29.8], [-16, -20.8]] },
    high: 33.5,
    roof: { kind: 'night' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[13.5, -3], [21.4, -3], [21.9, -10.5], [13.5, -10.5]] }, y: -21 }, // the slab
      flight([13.5, -7.6], [1, -12], -21, -26, 4, { under: 'open', ramp: true }),
      slab(-13, -20, 1, -7, -26), // the tilted square, of one polished sheet
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-21.5, -11], [-13, -11], [-13, -17], [-18.1, -17]] }, y: -26 }, // the gap between two prism-clusters
      flight([-8, -7], [-8, 4], -26, -30, 4, { under: 'open', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0, 16.5], [-17, 16.5], [-20.8, 4], [0, 4]] }, y: -30 }, // the roof of a building that is not one
      flight([0, 9], [11.2, 9.8], -30, -25.5, 4, { under: 'open', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[19.5, 10], [18.92, 12.15], [17.35, 13.72], [15.2, 14.3], [13.05, 13.72], [11.48, 12.15], [10.9, 10], [11.48, 7.85], [13.05, 6.28], [15.2, 5.7], [17.35, 6.28], [18.92, 7.85]] }, y: -25.5 }, // the prism-cluster, cut off level
      flight([13.7, 13.8], [9.8, 24], -25.5, -21, 4, { under: 'open', ramp: true }),
      slab(3, 24, 13, 28.7, -21), // the ledge before the crack
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-23.95, -6.79], [-15.96, -20.77], [-1.99, -29.75], [13.97, -27.75], [22.35, -16.78], [20.95, 1.2], [20.95, 1.2], [19.95, 21.98], [13.98, 28.95], [-1.99, 28.95], [-15.96, 21.17]] } }, // all of its floor is a fatal depth
    ],
  },
  {
    id: 'hillside',
    kind: 'cave',
    at: [-79, -26, 70],
    shape: { kind: 'cave', points: [[14, 9.2], [19, -0.8], [11, -12.8], [-7, -14.8], [-19, -2.8], [-15, 9.2], [-1, 13.7]] },
    high: 9,
    roof: { kind: 'cave', rise: 4 },
    skin,
    decks: [
      flight([12, 2.4], [-3.4, -1], -26, -20, 10, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-3.4, 11], [-14, 8], [-17.4, -2.6], [-7, -13], [-3.4, -12.6]] }, y: -20, under: 'solid' }, // the top of the slope
    ],
    cache: [-9, -3], // an Echo casket, y -20: at the kneeling rock's foot
    set: [
      { id: 'rock_crone_kneeling', at: [-9.4, -2], y: -20 }, // 
      { id: 'rock_small_pointing', at: [-7.6, -4], y: -20 }, // 
      { id: 'casket_echo_a', at: [-9, -3.2], y: -20 }, // 
    ],
  },
  {
    id: 'terrace',
    kind: 'court',
    at: [-84.75, -62, 33.8],
    shape: { kind: 'rect', wide: 42.5, long: 38 },
    high: 46,
    roof: { kind: 'night' },
    skin,
    decks: [
      slab(10.25, -13.2, 21.25, 12.8, -30, { under: 'solid' }), // the pavement of the terrace
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[10.25, 19], [10.25, -19], [-21.25, -19], [-21.25, 19]] } }, // the depth over the city
    ],
    // a hoard, 700 Echoes at [15.75, -12], y -30: under the gap in the rail where a figure was snapped off
    set: [
      { id: 'balustrade_dream_terrace', at: [10.55, -0.2], y: -30 }, // ten lengths along the open edge, two at the ends
      { id: 'casket_echo_a', at: [15.75, -12], y: -30 }, // 
      { id: 'city_disc_pinnacle', at: [0.75, 3.8] }, // seven, the nearest true, the rest at a half and a quarter farther off
      { id: 'city_domes_minarets', at: [-5.25, -6.2] }, // nine between them
    ],
  },
  {
    id: 'gulf',
    kind: 'shaft',
    at: [-30, -21, 16.3],
    shape: { kind: 'poly', points: [[-8, -1.75], [8, 3.2], [8, -3.2], [-8, -3.2]] },
    high: 40,
    roof: { kind: 'night' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.8, 1.28], [8, 3.2], [8, -3.2], [1.8, -3.2]] }, y: -12.7 }, // ledge
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-5.5, -0.98], [1.6, 1.22], [1.6, -3.2], [-5.5, -3.2]] }, y: -4.4 }, // ledge behind the sump
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.8, 1.28], [8, 3.2], [8, -3.2], [1.8, -3.2]] }, y: 0 }, // ledge behind the pantry
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-5.5, -0.98], [1.6, 1.22], [1.6, -3.2], [-5.5, -3.2]] }, y: 5 }, // ledge behind Desrochers
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.8, 1.28], [8, 3.2], [8, -3.2], [1.8, -3.2]] }, y: 10 }, // ledge behind Gilman's room
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-5.5, -0.98], [1.6, 1.22], [1.6, -3.2], [-5.5, -3.2]] }, y: 15 }, // ledge at the sealed loft's open side
      { kind: 'ladder', at: [1, -2.3], face: 180, y0: -21, y1: -12.7 }, // (it faces the nearest wall, 0.9 m off: see the book)
      { kind: 'ladder', at: [2.4, -0.7], face: 343, y0: -12.7, y1: -4.4 }, // (it faces the nearest wall, 2.1 m off: see the book)
      { kind: 'ladder', at: [1, -2.3], face: 180, y0: -4.4, y1: 0 }, // (it faces the nearest wall, 0.9 m off: see the book)
      { kind: 'ladder', at: [2.4, -0.7], face: 343, y0: 0, y1: 5 }, // (it faces the nearest wall, 2.1 m off: see the book)
      { kind: 'ladder', at: [1, -2.3], face: 180, y0: 5, y1: 10 }, // (it faces the nearest wall, 0.9 m off: see the book)
      { kind: 'ladder', at: [2.4, -0.7], face: 343, y0: 10, y1: 15 }, // (it faces the nearest wall, 2.1 m off: see the book)
    ],
    set: [
      { id: 'bones_small_heap', at: [6.4, -0.1] }, // the broad end, behind the fallen timber; the way passes beside it, not over it
      { id: 'knife_grotesque_great', at: [6.4, 0.3] }, // "on this deep bony layer", laid, not dropped
      { id: 'rathole_plaster_gnawed', at: [3.4, 1.3] }, // three metres high
    ],
  },
  {
    id: 'loft',
    kind: 'hall',
    at: [-30, 15, 10.5],
    shape: { kind: 'poly', points: [[-5, 5.5], [5, 5.5], [5, -2.4], [-5, -5.5]] },
    high: 2.2,
    roof: { kind: 'truss', rise: 2 },
    skin,
    set: [
      { id: 'image_spiky_bluestone', at: [-3.6, 4.5] }, // on the cases, left of the table
      { id: 'bookcase_low_witch', at: [-4.4, 1.5] }, // five along the two low sides, propped level
      { id: 'table_bench_fixed', at: [0, 0.5] }, // 
      { id: 'bowl_chased_pale', at: [0, 0.5] }, // on the table
      { id: 'tome_a', at: [-0.4, 0.5] }, // of prodigious size, shut (at 1.6 times); a grey quill
    ],
  },
  {
    id: 'garret',
    kind: 'hall',
    at: [-35, -21, 5],
    shape: { kind: 'poly', points: [[-13, 12.3], [13, 12.3], [13, -7], [-13, -15]] },
    high: 6,
    roof: { kind: 'slant', low: 2.6, toward: 'v+' }, // toward which side: the book
    skin,
    ring: { at: [-0.6, 0.7], r: 11 },
    set: [
      { id: 'bed_iron_a', at: [-12.3, 2] }, // at its true size: the bed, the table and the chair stand where they stood, lost along the foot of the gable
      { id: 'table_plank_a', at: [-12.3, -4] }, // 
      { id: 'chair_ladderback_a', at: [-11.8, -5.4] }, // 
      { id: 'tin_sheet_gnawed', at: [4.6, -8.4] }, // on the slant, at 4.5 m, as large as a barn door
      { id: 'candles_a', at: [-9.4, -11.6] }, // one tallow light on her table
      { id: 'table_bench_fixed', at: [-9.4, -11.4] }, // in the far corner, as in the loft: beside it the floor is cut away in a black triangle behind a beam at 1 m
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('hallway', null, { at: [0, 0], y: 0, wide: 1.6, high: 2.6 }), // a plank door on strap hinges, ajar
  way('hallway', 'parlour', { at: [-5, 2.3], y: 0, wide: 1.3, high: 2.4 }), // a four-panel door, open
  way('hallway', 'stair', { at: [-12.7, 0], y: 0, wide: 2, high: 2.8 }), // its lintel sagging to one side
  way('stair', 'kitchen', { at: [-23.7, -3.2], y: 0, wide: 1.4, high: 2.4 }), // a batten door, open
  way('kitchen', 'pantry', { at: [-30, 6.2], y: 0, wide: 1.3, high: 2.4 }), // a flour sack for a curtain
  way('back_stair', 'kitchen', { at: [-29, -5.2], y: 0, wide: 1.3, high: 2.4, kind: 'shortcut' }), // a batten door, a sea-chest jammed under its latch on the kitchen side; pushed open from the stair
  way('pantry', 'sump', { at: [-32, 11], y: 0, wide: 1.6, high: 1.6, kind: 'hatch' }), // rotted boards by the slant wall, over an ash heap .8 high
  way('stair', 'lodgers', { at: [-23.7, -3.2], y: 5, wide: 1.4, high: 2.4 }),
  way('stair', 'elwood', { at: [-12.5, -3.4], y: 5, wide: 1.4, high: 2.4 }), // a door with a visiting card tacked to it, open
  way('lodgers', 'desrochers', { at: [-31, 0], y: 5, wide: 1.3, high: 2.4 }), // a door, its keyhole stopped with bread
  way('lodgers', 'dombrowski', { at: [-35.7, -2.8], y: 5, wide: 1.3, high: 2.4 }), // a door off one hinge
  way('lodgers', 'back_stair', { at: [-29, -5.2], y: 5, wide: 1.3, high: 2.4 }), // a batten door, open
  way('back_stair', 'landing', { at: [-29, -5.2], y: 10, wide: 1.3, high: 2.4 }),
  way('landing', 'closet', { at: [-35.7, -0.25], y: 10, wide: 1.2, high: 2.3 }), // hidden (Insight 1): sheathing like the rest of the wall
  way('landing', 'gilman', { at: [-30, 4.7], y: 10, wide: 1.3, high: 2.4 }), // a door with a new lock and an old keyhole, open
  way('back_stair', 'cellar', { at: [-29, -5.2], y: -4.4, wide: 1.4, high: 2.3 }),
  way('cellar', 'vault', { at: [-23, -1], y: -4.4, wide: 1.8, high: 2.4, head: 'segment' }),
  way('cellar', 'sump', { at: [-30, 6.2], y: -4.4, wide: 1.4, high: 2.2, head: 'broken' }), // broken through the fieldstone
  way('vault', 'cistern', { at: [-9.2, -1], y: -4.4, wide: 1.8, high: 2.3, head: 'round' }),
  way('vault', 'ratholes', { at: [-12.2, 6.6], y: -4.4, wide: 1.8, high: 2.2, head: 'broken' }), // gnawed through brick, mortar and the oak sill
  way('ratholes', 'burrow', { at: [-5.1, 29.9], y: -12.7, wide: 1.4, high: 2.2, head: 'broken' }), // hidden (Insight 3)
  way('ratholes', 'slate_way', { at: [-6.9, 32.2], y: -12.7, wide: 2.2, high: 2.4, head: 'broken' }), // the clay ends in a dressed edge
  way('slate_way', 'abyss', { at: [-14.6, 57], y: -21, wide: 2.2, high: 2.6, head: 'trapezoid' }), // not one side of it upright
  way('abyss', 'hillside', { at: [-60.4, 65], y: -26, wide: 4, high: 5, head: 'broken' }), // between the edges of two prism-clusters, at the one angle that is regular
  way('abyss', 'terrace', { at: [-61.2, 43], y: -30, wide: 5, high: 6, head: 'trapezoid' }),
  way('abyss', 'gulf', { at: [-30, 20.2], y: -21, wide: 2.6, high: 4.2, head: 'trapezoid' }), // from this side a gate; from the other a crack between two studs
  way('gulf', 'garret', { at: [-26.6, 14], y: -21, wide: 2.6, high: 3.2, head: 'round' }), // THE RAT-HOLE, gnawed through lath and plaster as thick as a man is long; the mist stands in it
  way('gulf', 'sump', { at: [-31.6, 15.6], y: -3.6, wide: 0.5, high: 1.2, kind: 'window' }), // a split in the fieldstone
  way('gulf', 'pantry', { at: [-26.6, 14], y: 0.9, wide: 0.5, high: 1.2, kind: 'window' }), // a gap between two shelves
  way('gulf', 'desrochers', { at: [-31.6, 15.6], y: 5.9, wide: 0.5, high: 1.2, kind: 'window' }), // fallen plaster, the laths left, a rag pushed in from his side
  way('gulf', 'gilman', { at: [-26.6, 14], y: 10.05, wide: 0.5, high: 1.6, kind: 'window' }), // the rat-hole at the foot, and over it the split the tin has started
  way('gulf', 'loft', { at: [-31.6, 15.6], y: 15, wide: 3, high: 3, head: 'broken' }), // the slant wall is wanting here: "On the left the floor fell abruptly away"
  way('loft', 'landing', { at: [-30, 4.5], y: 15, wide: 1.3, high: 2.2, kind: 'shortcut' }), // THE PEGGED PLANKS: nine wooden pegs struck out from the loft; it falls flat onto the level loft
];
