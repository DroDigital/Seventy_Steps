// The first draft of colour_out_of_space, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/colour_out_of_space.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'brook',
    kind: 'court',
    at: [-20, -2.2, 0],
    shape: { kind: 'poly', points: [[19.5, 8], [19.5, -8], [14, -17], [4, -19], [-3, -15], [-8, -8], [-20, -8], [-20, 5], [-17, 16], [-10, 21], [2, 18], [12, 19]] },
    high: 15,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[19.6, 8], [12.5, 18.6], [12.5, -17.2], [14, -17], [19.6, -8]] }, y: 0, under: 'solid' }, // the bank by the road
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[4.5, 18.2], [4.5, -19], [4, -19], [-3, -15], [-8, -8], [-20, -8], [-20, 5], [-17, 16], [-10, 21], [2, 18]] }, y: 0, under: 'solid' }, // the farther bank
      slab(4.4, -1.6, 12.6, 1.6, 0), // the rustic bridge
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-6.6, 11.2], [-9.4, 17.8], [-14, 17.8], [-14, 11.6], [-9.5, 10.2]] }, y: 4, under: 'solid' }, // the landing among the oaks
      slab(-20, -8, -14.6, 3, 8, { under: 'solid' }), // the brow
      flight([0.8, 2.5], [-8, 13.2], 0, 4, 3.6, { under: 'solid', ramp: true }),
      flight([-12, 12.4], [-17.2, 2.6], 4, 8, 3.6, { under: 'solid', ramp: true }),
      flight([12.4, -7], [7.2, -7], 0, -2.2, 2.6, { under: 'solid', ramp: true }),
      flight([4.6, -12], [9.8, -12], 0, -2.2, 2.6, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'moon_bog_wraith', at: [8.4, 11] }, // stands over the water above the bridge like the low mist, and comes along the bed after whoever wades; it leaves the bridge alone
    ],
    box: [-11.5, -5.6], // a box of cartridges, y 0: in the bramble hollow under the brow, seen from above on the brow and come to by the bank
    set: [
      { id: 'signpost_a', at: [15.6, -5.4], y: 0 }, // the arm to the farm road broken off
      { id: 'tree_orchard_grey_b', at: [-14, 7], y: 0 }, // and three more on the slope, as the wood gives way
    ],
  },
  {
    id: 'lane',
    kind: 'court',
    at: [-66, 0, 28],
    shape: { kind: 'poly', points: [[52, 7], [46, 7], [42, 3], [6, 1.5], [-33, 3], [-45, 7], [-46.5, 13], [-53, 13], [-51.5, 4], [-38, -2.5], [6, -4], [46, -3], [53.5, 0]] },
    high: 3,
    roof: { kind: 'sky' },
    skin,
    set: [
      { id: 'sapling_hitching', at: [-38, 3.4] }, // the pair the horses were tied to, one torn off
    ],
  },
  {
    id: 'pasture',
    kind: 'court',
    at: [-58, 8, -3],
    shape: { kind: 'poly', points: [[16.5, 0], [16.5, -10], [10, -18], [-2, -20], [-14, -16], [-17.5, -9], [-17.5, 9], [-12, 17], [2, 20], [12, 12]] },
    high: 5,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-16.2, 6.6] }, // one of the reservoir's men, sitting against the brow wall with his back to the comer, looking at the farm; rises only when passed
      { id: 'reanimated_corpse', at: [5, -12] }, // another, walking a small round about the dead cattle as if he still had to keep them off the grass
    ],
    set: [
      { id: 'bones_ribcage_a', at: [6, -9] }, // the cattle, fallen in where they stood, four of them about here
      { id: 'hay_wain', at: [-4, 14] }, // on its ruts by the north wall
    ],
  },
  {
    id: 'orchard',
    kind: 'court',
    at: [-85.5, 3.5, 3],
    shape: { kind: 'poly', points: [[8.5, 18], [8.5, -9], [6.5, -21], [-5.5, -21], [-8.5, -11], [-8.5, 18]] },
    high: 9.5,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(7.3, -1, 8.6, 7, 8, { under: 'solid' }), // the path's head
      flight([7.3, 3], [-4.2, 3], 8, 3.5, 4.4, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'ghoul', at: [0.5, -16.5] }, // digging in the railed plot, and finding only dust; its back to the path
      { id: 'reanimated_corpse', at: [-6.3, 9.6] }, // by the open woodshed, splitting nothing on the block, over and over
    ],
    cache: [-3.1, -18.4], // an Echo casket, y 3.5: on the turned earth of the newest grave
    set: [
      { id: 'tree_orchard_grey_a', at: [2.5, -5] }, // the orchard: eight in two rows, four either side of the ramp
      { id: 'beehives_bench', at: [-7.3, -8] }, // against the wall
      { id: 'pine_boxes_blanket', at: [-7.1, 14.5] }, // at the back of the open woodshed
    ],
  },
  {
    id: 'barn',
    kind: 'hall',
    at: [-85, 3.5, -22.5],
    shape: { kind: 'rect', wide: 14, long: 12 },
    high: 4.2,
    roof: { kind: 'truss', rise: 4.6 },
    skin,
    decks: [
      slab(3, -6, 7, 6, 6.4), // the east loft
      slab(-7, -6, -3, 6, 6.4), // the west loft
      slab(-3, 4.2, 3, 6, 6.4), // the plank between them
      { kind: 'ladder', at: [2.6, -4], face: 180, y0: 3.5, y1: 6.4 }, // up through a trap in the east loft (it faces the nearest wall, 2 m off: see the book)
    ],
    foes: [
      { id: 'reanimated_corpse', at: [-1, 1.5] }, // in the threshing floor's far end, holding a halter that has nothing in it
      { id: 'reanimated_corpse', at: [-5, -2.5], y: 6.4 }, // lies in the grey hay of the west loft and gets up when the plank is trodden
    ],
    cache: [-5.6, 4.3], // an Echo casket, y 6.4: in the west loft, by the hay door
    set: [
      { id: 'cart_farm_a', at: [0, -3.1] }, // on the threshing floor, its shafts down
    ],
  },
  {
    id: 'kitchen',
    kind: 'hall',
    at: [-98, 3.5, 1.5],
    shape: { kind: 'poly', points: [[3, 4.5], [3, -4.5], [-3, -4.5], [-3, 10.8], [-0.6, 10.8], [-0.6, 4.5]] },
    high: 2.5,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'hearth_cavernous', at: [-2.4, 0] }, // in the west wall, its back to the stack
      { id: 'couch_gardner', at: [2, -3.4] }, // along the south wall
      { id: 'table_plank_a', at: [0.6, 2.1] }, // 
    ],
  },
  {
    id: 'stair',
    kind: 'stair',
    at: [-98.2, 0.3, 7.8],
    shape: { kind: 'rect', wide: 6.4, long: 1.6 },
    high: 9.1,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(1.9, -0.8, 3.2, 0.8, 3.5), // the foot, by the kitchen
      flight([1.9, 0], [-2.7, 0], 3.5, 7, 1.6, { under: 'open' }),
      slab(-3.2, -0.8, -2.7, 0.8, 7), // the head
      slab(-3.2, -0.8, -1.8, 0.8, 3.5), // the cellar stair's head
      flight([-1.8, 0], [2.4, 0], 3.5, 0.3, 1.6, { under: 'open' }),
    ],
  },
  {
    id: 'attic_hall',
    kind: 'passage',
    at: [-103.3, 3.5, -0.35],
    shape: { kind: 'rect', wide: 1.8, long: 17.9 },
    high: 5.8,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-0.9, -8.95, 0.9, 3.15, 7, { under: 'solid' }), // the hall, over the chimney
      flight([0, 7.75], [0, 3.15], 3.5, 7, 1.8, { under: 'solid' }),
    ],
    set: [
      { id: 'trunk_steamer_a', at: [-0.4, -7.95], y: 7 }, // at the hall's blind end
    ],
  },
  {
    id: 'thaddeus',
    kind: 'hall',
    at: [-97.7, 7, 1],
    shape: { kind: 'rect', wide: 5.4, long: 8 },
    high: 1.4,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    box: [1.5, -2.8], // a box of cartridges, y 7: under the boy's bed
    set: [
      { id: 'bed_iron_a', at: [1.3, -2.9] }, // 
    ],
  },
  {
    id: 'nabby',
    kind: 'hall',
    at: [-107.5, 7, 3.5],
    shape: { kind: 'rect', wide: 4.6, long: 9 },
    high: 2.1,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [0.9, -3.1] }, // in the far corner, low, moving very slowly and crumbling as it moves; it does not come out of the room
    ],
    set: [
      { id: 'window_barred_ash', at: [-2.1, -0.5] }, // fills the opening in the west wall until it falls
      { id: 'bed_iron_a', at: [-1.1, 2.9] }, // overturned against the door side
    ],
  },
  {
    id: 'sitting_room',
    kind: 'hall',
    at: [-107.6, 3.5, -4.15],
    shape: { kind: 'rect', wide: 4.8, long: 10.3 },
    high: 2.4,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'mantel_gardner', at: [2, -0.95] }, // on the east wall
      { id: 'settle_a', at: [1.6, 2.45] }, // drawn before the pantry-side door
    ],
  },
  {
    id: 'forecourt',
    kind: 'court',
    at: [-117.4, 0, 0.5],
    shape: { kind: 'poly', points: [[5.9, 12.5], [5.9, -12.5], [-5.9, -12.5], [-5.9, 12.5]] },
    high: 7,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(3.8, -12.5, 6, 12.5, 3.5, { under: 'solid' }), // the dooryard
      flight([3.8, -2.9], [-1, -2.9], 3.5, 0, 3, { under: 'solid' }),
    ],
    // the page The Surveyors' Report at [-0.6, 4.1], y 0: where it lies today, 8 m before the gate
    set: [
      { id: 'rubble_ashlar_a', at: [-3.6, 9.9] }, // a spare ring of the works' curbstones, never set
    ],
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [-98, -8.2, 1.5],
    shape: { kind: 'rect', wide: 6, long: 9 },
    high: 10.7,
    roof: { kind: 'beams' },
    skin,
    decks: [
      slab(-3, -4.5, 3, 4.5, 0.3, { under: 'solid', holes: [{ shape: { kind: 'poly', points: [[0, 3.1], [0, -0.5], [-3, -0.5], [-3, 3.1]] } }] }), // the cellar floor
      { kind: 'ladder', at: [-0.2, 0.1], face: 270, y0: -8.2, y1: 0.3 }, // two farm ladders lashed (it faces the nearest wall, 2.8 m off: see the book)
    ],
    box: [2.1, 3.7], // a box of cartridges, y 0.3: on the potato bin
  },
  {
    id: 'culvert',
    kind: 'passage',
    at: [-131, -8.2, -4],
    shape: { kind: 'poly', points: [[28.7, -2.6], [28.7, -5.8], [12.4, 3], [-27.4, -5.4], [-27.4, -2.2], [12.2, 6.4]] },
    high: 1.9,
    roof: { kind: 'barrel', rise: 1.2, across: true },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [7, 3] }, // one of the gang, still shovelling toward the light
      { id: 'reanimated_corpse', at: [-15, -1.4] }, // another, standing with his face to the light and his back to whoever comes
    ],
  },
  {
    id: 'well_foot',
    kind: 'cave',
    at: [-168, -8.2, 0],
    shape: { kind: 'round', r: 8.6 },
    high: 4.6,
    roof: { kind: 'dome', rise: 1.9 },
    skin,
    pits: [
      { kind: 'pool', at: [0, 0], shape: { kind: 'poly', points: [[4.4, 0], [4.38, 0.43], [4.31, 0.86], [4.21, 1.28], [4.06, 1.68], [3.88, 2.07], [3.66, 2.44], [3.4, 2.79], [3.11, 3.11], [2.79, 3.4], [2.44, 3.66], [2.07, 3.88], [1.68, 4.07], [1.28, 4.21], [0.86, 4.32], [0.43, 4.38], [0, 4.4], [-0.43, 4.38], [-0.86, 4.32], [-1.28, 4.21], [-1.68, 4.07], [-2.07, 3.88], [-2.44, 3.66], [-2.79, 3.4], [-3.11, 3.11], [-3.4, 2.79], [-3.66, 2.44], [-3.88, 2.07], [-4.06, 1.68], [-4.21, 1.28], [-4.31, 0.86], [-4.38, 0.43], [-4.4, 0], [-4.38, -0.43], [-4.31, -0.86], [-4.21, -1.28], [-4.06, -1.68], [-3.88, -2.07], [-3.66, -2.44], [-3.4, -2.79], [-3.11, -3.11], [-2.79, -3.4], [-2.44, -3.66], [-2.07, -3.88], [-1.68, -4.07], [-1.28, -4.21], [-0.86, -4.32], [-0.43, -4.38], [0, -4.4], [0.43, -4.38], [0.86, -4.32], [1.28, -4.21], [1.68, -4.07], [2.07, -3.88], [2.44, -3.66], [2.79, -3.4], [3.11, -3.11], [3.4, -2.79], [3.66, -2.44], [3.88, -2.07], [4.06, -1.68], [4.21, -1.28], [4.31, -0.86], [4.38, -0.43]] }, y: -9.8, water: -8.45 }, // ooze: how deep, the book
    ],
    cache: [-5.8, 2.4], // an Echo casket, y -8.2: on the ledge across the ooze, among the small bones
    set: [
      { id: 'bones_skulls_a', at: [-4.6, -2.6] }, // two, not grown men's, at the ledge's far side
      { id: 'bones_limb_a', at: [1, 6.4] }, // the deer
    ],
  },
  {
    id: 'valve_shaft',
    kind: 'shaft',
    at: [-119, -8.2, -14.8],
    shape: { kind: 'round', r: 1.7 },
    high: 11.4,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.75, 0], [1.74, 0.17], [1.72, 0.34], [1.67, 0.51], [1.62, 0.67], [1.54, 0.82], [1.45, 0.97], [1.35, 1.11], [1.24, 1.24], [1.11, 1.35], [0.97, 1.45], [0.83, 1.54], [0.67, 1.62], [0.51, 1.68], [0.34, 1.72], [0.17, 1.74], [0, 1.75], [-0.17, 1.74], [-0.34, 1.72], [-0.51, 1.68], [-0.67, 1.62], [-0.83, 1.54], [-0.97, 1.45], [-1.11, 1.35], [-1.24, 1.24], [-1.35, 1.11], [-1.45, 0.97], [-1.54, 0.82], [-1.62, 0.67], [-1.67, 0.51], [-1.72, 0.34], [-1.74, 0.17], [-1.75, 0], [-1.74, -0.17], [-1.72, -0.34], [-1.67, -0.51], [-1.62, -0.67], [-1.54, -0.83], [-1.45, -0.97], [-1.35, -1.11], [-1.24, -1.24], [-1.11, -1.35], [-0.97, -1.46], [-0.83, -1.54], [-0.67, -1.62], [-0.51, -1.68], [-0.34, -1.72], [-0.17, -1.74], [0, -1.75], [0.17, -1.74], [0.34, -1.72], [0.51, -1.68], [0.67, -1.62], [0.83, -1.54], [0.97, -1.46], [1.11, -1.35], [1.24, -1.24], [1.35, -1.11], [1.45, -0.97], [1.54, -0.83], [1.62, -0.67], [1.67, -0.51], [1.72, -0.34], [1.74, -0.17]] }, y: 0, holes: [{ shape: { kind: 'poly', points: [[0.6, 1.5], [0.6, 0.3], [-0.6, 0.3], [-0.6, 1.5]] } }] }, // the valve floor
      { kind: 'ladder', at: [0, 0.6], face: 8, y0: -8.2, y1: 0 }, // (it faces the nearest wall, 1.1 m off: see the book)
    ],
    set: [
      { id: 'penstock_wheel', at: [-1, -0.8], y: 0 }, // the valve pedestal
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('brook', null, { at: [0, 0], y: 0, wide: 4, high: 4 }), // a gap in the north road's stone wall
  way('brook', 'lane', { at: [-17, 20], y: 0, wide: 3, high: 3 }), // the old front road, open
  way('brook', 'pasture', { at: [-40.75, 2], y: 8, wide: 4, high: 4, head: 'broken' }), // bars let down between two field stones
  way('pasture', 'orchard', { at: [-76.2, 0], y: 8, wide: 4.4, high: 4, head: 'broken' }), // the path through the fields
  way('pasture', null, { at: [-73.4, -15.4], y: 9, wide: 7, high: 3.5, head: 'broken', kind: 'balcony' }), // the brow's north-west corner: a tumbled wall one looks over, through the gap between barn and house
  way('orchard', 'barn', { at: [-85, -15.7], y: 3.5, wide: 3.6, high: 3.6 }), // a pair of barn doors on wooden rails, one fallen
  way('barn', null, { at: [-92.4, -22.5], y: 6.4, wide: 1.6, high: 1.9, kind: 'window' }), // the hay door in the gable, over the dam's end
  way('orchard', 'kitchen', { at: [-94.5, 3], y: 3.5, wide: 1.2, high: 2.2 }), // the back door, off its latch
  way('kitchen', 'stair', { at: [-95.7, 6.5], y: 3.5, wide: 1.1, high: 2.2 }), // the boxed-in staircase's door
  way('kitchen', 'stair', { at: [-100.45, 6.5], y: 3.5, wide: 1.1, high: 2.2 }), // the cellar door
  way('attic_hall', 'kitchen', { at: [-101.7, -8.65], y: 3.5, wide: 1.2, high: 2.2, kind: 'shortcut' }), // a plank door bolted on the stair side
  way('stair', 'attic_hall', { at: [-101.9, 7.8], y: 7, wide: 1.1, high: 2.2 }),
  way('stair', 'cellar', { at: [-95.6, 6.5], y: 0.3, wide: 1.1, high: 2.2 }),
  way('attic_hall', 'thaddeus', { at: [-101.4, -2], y: 7, wide: 1.1, high: 2.2 }), // a low white door, open, beside the chimney
  way('attic_hall', 'nabby', { at: [-104.7, 3], y: 7, wide: 1.1, high: 2.2 }), // the low white door, its bolt drawn
  way('nabby', null, { at: [-110.3, 4], y: 7.5, wide: 3, high: 1.6, head: 'broken', kind: 'balcony' }), // a panel of the ash wall with the small barred window in it; it stands until it is leaned on or struck, then goes to dust; over the dam, down on the well
  way('attic_hall', 'sitting_room', { at: [-104.7, -8.65], y: 3.5, wide: 1.2, high: 2.2 }),
  way('sitting_room', 'forecourt', { at: [-110.75, -4], y: 3.5, wide: 1.2, high: 2.2, kind: 'shortcut' }), // the front door, its heavy extra bar dropped on the inside
  way('sitting_room', 'forecourt', { at: [-110.75, -1], y: 4.3, wide: 1.6, high: 1.3, kind: 'window' }), // small panes
  way('forecourt', 'lane', { at: [-116, 14], y: 0, wide: 3.4, high: 3, kind: 'shortcut' }), // a five-barred gate, its chain hooked on the yard's side
  way('cellar', 'culvert', { at: [-101.6, 0.2], y: -8.2, wide: 2.2, high: 2.4, head: 'segment' }),
  way('culvert', 'valve_shaft', { at: [-119, -11.8], y: -8.2, wide: 1.2, high: 2.2, head: 'segment' }),
  way('valve_shaft', 'forecourt', { at: [-119, -12.5], y: 0, wide: 1.2, high: 2.2, kind: 'shortcut' }), // an iron door that opens from within
  way('culvert', 'well_foot', { at: [-159, -0.2], y: -8.2, wide: 2.6, high: 2.8, head: 'broken' }),
  way('forecourt', null, { at: [-123.8, 0], y: 0, wide: 8, high: 6.5 }), // the arena's own gate, the sluice
];
