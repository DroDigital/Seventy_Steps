// The first draft of alchemist_cellars, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/alchemist_cellars.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'causey',
    kind: 'court',
    at: [-10, 0, 0],
    turn: 270,
    shape: { kind: 'rect', wide: 5, long: 20 },
    high: 8.4,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([0, -9], [0, 7], 0, 5, 4.4, { under: 'solid', ramp: true }), // of cobbles, solid beneath
      slab(-2.5, 7, 2.5, 10, 5), // the head of the ramp
    ],
  },
  {
    id: 'moat',
    kind: 'court',
    at: [-25.9, 1, 7.9],
    shape: { kind: 'poly', points: [[-4.1, 28.4], [2.9, 28.4], [4.6, 16.9], [4.7, -2.1], [3.4, -16.1], [4.4, -28.6], [-4.1, -28.6]] },
    high: 14,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 1 `rat_swarm`, in the dust under the bridge
    decks: [
      slab(-0.1, 6.1, 4.7, 9.7, 5), // the two stone arches that are left of the bridge, parapets broken
      slab(-4.1, 6.3, -0.1, 9.5, 5), // the drawbridge, when it is down
      flight([3.4, 6], [3.4, -0.2], 5, 1, 2, { under: 'open' }), // worn, against the outer bank
    ],
  },
  {
    id: 'breach',
    kind: 'court',
    at: [-38, 1, 29.5],
    shape: { kind: 'round', r: 5.4 },
    high: 9,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([4.8, -0.5], [-4.6, 1.1], 1, 5, 5, { under: 'open', ramp: true }), // of fallen ashlar
    ],
  },
  {
    id: 'court',
    kind: 'court',
    at: [-55.4, 5, 7.6],
    shape: { kind: 'poly', points: [[-12.2, 15.6], [-5.6, 18.8], [9.4, 18.8], [10.6, 12.2], [10.6, -25.4], [4.4, -25.4], [4.4, -14.9], [-10.6, -14.9], [-12.2, -10.4]] },
    high: 12,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 2 `exham_troglodyte`, one digging with its hands at the old servant's grave, one watching the breach from the well-house step
  },
  {
    id: 'hall',
    kind: 'hall',
    at: [-74.6, 5, 9],
    shape: { kind: 'rect', wide: 11, long: 26 },
    high: 11,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 2 `exham_troglodyte`, one dragging a tapestry down for its nest under the hearth, one asleep in the nest
  },
  {
    id: 'tower',
    kind: 'shaft',
    at: [-74.5, 5, -13],
    shape: { kind: 'round', r: 6.2 },
    high: 20,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[6.2, 0], [6.08, 1.21], [5.73, 2.37], [5.16, 3.45], [4.38, 4.38], [3.44, 5.16], [2.37, 5.73], [1.21, 6.08], [0, 6.2], [-1.21, 6.08], [-2.37, 5.73], [-3.44, 5.16], [-4.38, 4.38], [-5.16, 3.45], [-5.73, 2.37], [-6.08, 1.21], [-6.2, 0], [-6.08, -1.21], [-5.73, -2.37], [-5.16, -3.45], [-4.38, -4.38], [-3.44, -5.16], [-2.37, -5.73], [-1.21, -6.08], [0, -6.2], [1.21, -6.08], [2.37, -5.73], [3.44, -5.16], [4.38, -4.38], [5.16, -3.45], [5.73, -2.37], [6.08, -1.21]] }, y: 11 }, // the bedchamber
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[6.2, 0], [6.08, 1.21], [5.73, 2.37], [5.16, 3.45], [4.38, 4.38], [3.44, 5.16], [2.37, 5.73], [1.21, 6.08], [0, 6.2], [-1.21, 6.08], [-2.37, 5.73], [-3.44, 5.16], [-4.38, 4.38], [-5.16, 3.45], [-5.73, 2.37], [-6.08, 1.21], [-6.2, 0], [-6.08, -1.21], [-5.73, -2.37], [-5.16, -3.45], [-4.38, -4.38], [-3.44, -5.16], [-2.37, -5.73], [-1.21, -6.08], [0, -6.2], [1.21, -6.08], [2.37, -5.73], [3.44, -5.16], [4.38, -4.38], [5.16, -3.45], [5.73, -2.37], [6.08, -1.21]] }, y: 17 }, // the library
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[6.2, 0], [6.08, 1.21], [5.73, 2.37], [5.16, 3.45], [4.38, 4.38], [3.44, 5.16], [2.37, 5.73], [1.21, 6.08], [0, 6.2], [-1.21, 6.08], [-2.37, 5.73], [-3.44, 5.16], [-4.38, 4.38], [-5.16, 3.45], [-5.73, 2.37], [-6.08, 1.21], [-6.2, 0], [-6.08, -1.21], [-5.73, -2.37], [-5.16, -3.45], [-4.38, -4.38], [-3.44, -5.16], [-2.37, -5.73], [-1.21, -6.08], [0, -6.2], [1.21, -6.08], [2.37, -5.73], [3.44, -5.16], [4.38, -4.38], [5.16, -3.45], [5.73, -2.37], [6.08, -1.21]] }, y: 23 }, // the leads
      { kind: 'spiral', at: [-3.9, -1], r0: 0.25, r1: 1.75, y0: 5, y1: 23, from: 90, sweep: 1800 }, // in its own cage of stone, a door on each floor
    ],
  },
  {
    id: 'parapet',
    kind: 'court',
    at: [-55.8, 11, -13.9],
    shape: { kind: 'poly', points: [[-11.4, 1.7], [11.4, 1.7], [11.4, -1.7], [-11.4, -1.7]] },
    high: 4,
    roof: { kind: 'sky' },
    skin,
  },
  {
    id: 'well_stair',
    kind: 'stair',
    at: [-38, -6, -14.5],
    shape: { kind: 'round', r: 5.2 },
    high: 21,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 1 `rat_swarm`, at the bottom, among the fallen stairs
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 3.1, r1: 5.1, y0: 11, y1: 3, from: 270, sweep: 200 }, // against the wall, its last steps gone
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[2.55, 4.42], [3.39, 3.81], [4.09, 3.05], [4.62, 2.17], [4.96, 1.19], [5.1, 0.17], [5.03, -0.86], [4.75, -1.86], [4.28, -2.78], [2.6, -1.69], [1.24, -2.84], [-0.52, -3.06], [-2.12, -2.26], [-3.01, -0.72], [-2.92, 1.05], [-1.85, 2.48], [-0.18, 3.09], [1.55, 2.68]] }, y: 0 }, // what is left of the second floor
      { kind: 'spiral', at: [0, 0], r0: 3.1, r1: 5.1, y0: 0, y1: -6, from: 180, sweep: -151 },
    ],
  },
  {
    id: 'cells',
    kind: 'passage',
    at: [-54, -6, -15.2],
    shape: { kind: 'poly', points: [[-10, 0.3], [-8, 0.3], [-8, 3.4], [-4.8, 3.4], [-4.8, 0.3], [-3.4, 0.3], [-3.4, 3.4], [-0.2, 3.4], [-0.2, 0.3], [1.2, 0.3], [1.2, 3.4], [4.4, 3.4], [4.4, 0.3], [5.8, 0.3], [5.8, 3.4], [9, 3.4], [9, 0.3], [9.4, 0.3], [9.4, -2.8], [-10, -2.8]] },
    high: 2.8,
    roof: { kind: 'barrel', rise: 0.6, across: true }, // "barrel vault", 0.6 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, lying in the second and the fourth cell until one is past them
  },
  {
    id: 'cellarway',
    kind: 'passage',
    at: [-55, -6, -6.3],
    shape: { kind: 'rect', wide: 3, long: 9.6 },
    high: 3,
    roof: { kind: 'barrel', rise: 0.8 }, // "barrel vault", 0.8 m of rise
    skin,
  },
  {
    id: 'dungeon',
    kind: 'hall',
    at: [-51.6, -6, 5],
    turn: 90,
    shape: { kind: 'rect', wide: 10, long: 16.8 },
    high: 4,
    roof: { kind: 'barrel', rise: 3 }, // "barrel vault", 3 m of rise
    skin,
    // still to be placed: 1 `reanimated_corpse`, sitting against a keg
  },
  {
    id: 'vault',
    kind: 'hall',
    at: [-70.2, -6, 2.5],
    shape: { kind: 'rect', wide: 11.4, long: 13 },
    high: 3.4,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.4 }, // "groin vault on one pillar", 1.4 m of rise
    skin,
  },
  {
    id: 'armoury',
    kind: 'hall',
    at: [-70.5, -6, 17.5],
    shape: { kind: 'rect', wide: 13, long: 11, cut: 1.5 },
    high: 3.6,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.2 }, // "groin vault", 1.2 m of rise
    skin,
    // still to be placed: 2 `exham_troglodyte`, one gnawing the leather off a brigandine, one at the way from the cistern
  },
  {
    id: 'brink',
    kind: 'shaft',
    at: [-74.5, -6, 29.8],
    shape: { kind: 'round', r: 5.3 },
    high: 18,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-4.98, 1.81], [-4.2, 3.23], [-3.04, 4.34], [-1.59, 5.05], [0, 5.3], [1.59, 5.05], [3.04, 4.34], [4.2, 3.23], [4.98, 1.81]] }, y: 5 }, // the ledge at the hall's door
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[4.06, 3.41], [4.78, 2.29], [5.2, 1.03], [5.29, -0.29], [5.05, -1.59], [4.5, -2.8], [3.67, -3.83], [2.6, -4.62], [1.37, -5.12], [0, -1.2]] }, y: 1.6 }, // a third of the floor below it
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[2.65, -4.59], [1.15, -5.17], [-0.46, -5.28], [-2.03, -4.9], [-3.41, -4.06], [-4.47, -2.85], [-5.12, -1.37], [-5.29, 0.23], [-4.98, 1.81], [-1, 0.3]] }, y: -2.2 }, // a tongue of the next
    ],
  },
  {
    id: 'cistern',
    kind: 'hall',
    at: [-53.6, -6, 17.6],
    shape: { kind: 'oval', wide: 14, long: 9.4 },
    high: 3.4,
    roof: { kind: 'groin', bays: [2, 1], rise: 1.4 }, // "groin vault on four pillars", 1.4 m of rise
    skin,
    // still to be placed: 1 `rat_swarm`, along the walk
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[4.5, 0], [4.41, 0.47], [4.16, 0.92], [3.74, 1.33], [3.18, 1.7], [2.5, 2], [1.72, 2.22], [0.88, 2.35], [0, 2.4], [-0.88, 2.35], [-1.72, 2.22], [-2.5, 2], [-3.18, 1.7], [-3.74, 1.33], [-4.16, 0.92], [-4.41, 0.47], [-4.5, 0], [-4.41, -0.47], [-4.16, -0.92], [-3.74, -1.33], [-3.18, -1.7], [-2.5, -2], [-1.72, -2.22], [-0.88, -2.35], [0, -2.4], [0.88, -2.35], [1.72, -2.22], [2.5, -2], [3.18, -1.7], [3.74, -1.33], [4.16, -0.92], [4.41, -0.47]] } }, // pit
    ],
  },
  {
    id: 'well_house',
    kind: 'shaft',
    at: [-53.8, -6, 25.5],
    shape: { kind: 'round', r: 1.5 },
    high: 14.2,
    roof: { kind: 'dome', rise: 1.5 }, // "small dome", 1.5 m of rise
    skin,
    decks: [
      { kind: 'ladder', at: [0, -1], face: 186, y0: -6, y1: 5, look: 'iron' }, // (it faces the nearest wall, 0.5 m off: see the book)
      slab(-1.2, 0.2, 1.2, 1.4, 5), // the well's curb
    ],
  },
  {
    id: 'gate',
    kind: 'passage',
    at: [-37, 5, 0],
    turn: 270,
    shape: { kind: 'rect', wide: 6.4, long: 12 },
    high: 4.2,
    roof: { kind: 'barrel', rise: 1.6 }, // "barrel vault with murder-holes", 1.6 m of rise
    skin,
  },
  {
    id: 'down',
    kind: 'stair',
    at: [-36.5, -10, 7.2],
    shape: { kind: 'round', r: 2.7 },
    high: 17.4,
    roof: { kind: 'groin', bays: [1, 1], rise: 0.8, ribs: true }, // "umbrella vault", 0.8 m of rise
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.6, y0: -10, y1: -6, from: 90, sweep: 540 },
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.6, y0: -6, y1: 5, from: 270, sweep: 1170 },
    ],
  },
  {
    id: 'nitre',
    kind: 'passage',
    at: [-21.3, -12.6, 7.2],
    shape: { kind: 'poly', points: [[-11.3, 1.15], [11.3, 1.15], [11.3, -1.15], [-11.3, -1.15]] },
    high: 5.1,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-11.3, -1.15, 7.3, 1.15, -10, { under: 'solid' }), // the paving, solid beneath
      flight([7.3, 0], [10.7, 0], -10, -12.6, 1.4, { under: 'open' }), // under the trap
    ],
  },
  {
    id: 'steps',
    kind: 'stair',
    at: [-0.2, -24.6, 7.2],
    shape: { kind: 'poly', points: [[-8.8, 1.1], [8.8, 1.1], [8.8, -1.1], [-8.8, -1.1]] },
    high: 14.4,
    roof: { kind: 'slant', low: 14.4, toward: 'v+' }, // "vault that slopes with the stair, 2.4 clear over it"
    skin,
    decks: [
      flight([-8.2, 0], [7.8, 0], -12.6, -24.6, 2, { under: 'open' }),
    ],
  },
  {
    id: 'long_passage',
    kind: 'passage',
    at: [-24.6, -24.6, 4.3],
    shape: { kind: 'poly', points: [[33.2, 1.7], [33.2, -0.6], [10.6, -0.6], [-7.4, -2.1], [-32.4, -0.9], [-32.4, 1.5], [-7.4, 0.2], [10.6, 1.6]] },
    high: 2,
    roof: { kind: 'barrel', rise: 0.5, across: true }, // "low barrel vault", 0.5 m of rise
    skin,
  },
  {
    id: 'laboratory',
    kind: 'hall',
    at: [-69.3, -24.6, 4],
    shape: { kind: 'poly', points: [[10.7, 8.5], [8.3, 11], [-4.7, 11], [-8.7, 8], [-12.1, 4.5], [-12.1, -4.5], [-8.7, -8], [-4.7, -11], [8.3, -11], [10.7, -8.5]] },
    high: 7,
    roof: { kind: 'cave', rise: 3.5 }, // "ribbed Gothic vault over two thirds, living rock over the last", 3.5 m of rise
    skin,
    // still to be placed: boss charles_le_sorcier
    ring: { at: [-0.3, 0], r: 10.4 },
  },
  // seen only
  {
    id: 'ravine',
    kind: 'cave',
    at: [-89.6, -29, 7.6],
    shape: { kind: 'cave', points: [[-5.9, 29.6], [1.6, 30.6], [5.1, 19.6], [6.2, 9.6], [6.2, -3.4], [4.6, -14.4], [5.6, -25.4], [2.6, -31.9], [-5.4, -30.4], [-3.9, -12.4], [-5.9, 2.6]] },
    high: 40,
    roof: { kind: 'sky' },
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('causey', null, { at: [0, 0], y: 0, wide: 3.2, high: 4, head: 'pointed' }), // the outer gate, two posts and a broken arch, open
  way('causey', 'moat', { at: [-20.6, 0], y: 5, wide: 3.4, high: 4, head: 'broken' }), // on to the bridge
  way('moat', 'breach', { at: [-31.3, 29.8], y: 1, wide: 4, high: 5, head: 'broken' }), // where the fallen tower lies out into the moat
  way('breach', 'court', { at: [-44, 28], y: 5, wide: 3, high: 4, head: 'broken' }), // over the last of the rubble
  way('court', 'hall', { at: [-68.3, 12], y: 5, wide: 2.6, high: 3.8, head: 'pointed' }), // the hall door, up from the court, its leaf fallen inward and walked over
  way('hall', 'tower', { at: [-74.5, -5.4], y: 5, wide: 1.6, high: 2.6, head: 'pointed' }), // oak, ajar; the door the last of the house used
  way('tower', 'parapet', { at: [-67.8, -14], y: 11, wide: 1.3, high: 2.3 }), // from the bedchamber on to the wall
  way('parapet', 'court', { at: [-56, -11.7], y: 11, wide: 17, high: 3, kind: 'balcony' }), // the inner parapet: the whole court under one
  way('parapet', 'well_stair', { at: [-43.8, -14.2], y: 11, wide: 1.3, high: 2.3, head: 'pointed' }), // into the dilapidated turret
  way('well_stair', 'cells', { at: [-43.9, -14], y: -6, wide: 2, high: 2.4, head: 'round' }), // at the turret's foot
  way('cells', 'cellarway', { at: [-55, -11.7], y: -6, wide: 2.4, high: 2.6, head: 'round' }), // past the gaoler's bench
  way('cellarway', 'dungeon', { at: [-55, -0.8], y: -6, wide: 2, high: 2.4, head: 'round' }), // a double door, copper-nailed, one leaf off; into the powder store
  way('dungeon', 'vault', { at: [-62.2, 5], y: -6, wide: 2.2, high: 2.6, head: 'round' }), // a passage
  way('vault', 'armoury', { at: [-70.5, 10.5], y: -6, wide: 2.4, high: 2.8, head: 'segment' }), // two steps' breadth of wall
  way('armoury', 'cistern', { at: [-62.2, 17.6], y: -6, wide: 1.8, high: 2.3, head: 'slab' }), // a drain one walks in stooping by the look of it, though one need not
  way('cistern', 'dungeon', { at: [-52.5, 11.5], y: -6, wide: 2, high: 2.4, head: 'round' }), // the way round: out of the water-walk into the back of the powder store
  way('hall', 'brink', { at: [-74.5, 23.2], y: 5, wide: 1.8, high: 2.8, head: 'broken' }), // the south-west tower's door, on to nothing much
  way('brink', 'armoury', { at: [-73, 23.8], y: -6, wide: 1.8, high: 2.4, head: 'round' }), // at the foot of the broken floors
  way('cistern', 'well_house', { at: [-53.8, 23.2], y: -6, wide: 1.2, high: 2.2, head: 'round' }), // through the well's side
  way('well_house', 'court', { at: [-53.8, 23.2], y: 5, wide: 1.3, high: 2.3, head: 'pointed', kind: 'shortcut' }), // an oak door barred within; **way back 1**: up the well (which side opens it: the book)
  way('dungeon', 'down', { at: [-41.2, 6.6], y: -6, wide: 1.8, high: 2.4, head: 'pointed' }), // to the last staircase
  way('down', 'gate', { at: [-36.6, 3.9], y: 5, wide: 1.3, high: 2.3, head: 'pointed', kind: 'shortcut' }), // an oak door barred on the stair; **way back 2**: into the gatehouse (which side opens it: the book)
  way('gate', 'court', { at: [-44, 0], y: 5, wide: 3.2, high: 4, head: 'pointed' }), // the gatehouse's inner arch
  way('gate', 'moat', { at: [-30.5, 0], y: 5, wide: 3.2, high: 4, head: 'pointed', kind: 'shortcut' }), // the drawbridge, let down by its windlass in the gate; **way back 3**: the front door, from within (which side opens it: the book)
  way('down', 'nitre', { at: [-33.2, 7.2], y: -10, wide: 1.6, high: 2.3, head: 'round' }), // at the foot of the last staircase
  way('nitre', 'steps', { at: [-9.5, 7.2], y: -12.6, wide: 1.5, high: 2.2 }), // under the blank wall
  way('steps', 'long_passage', { at: [7.7, 5.5], y: -24.6, wide: 1.6, high: 2.2, head: 'round' }), // at the foot, turning back
  way('long_passage', 'laboratory', { at: [-57.8, 4], y: -24.6, wide: 2, high: 2.5, head: 'pointed' }), // the massive oak door, dripping; the mist stands in the arch; "the ancient Gothic doorway"
  way('laboratory', 'ravine', { at: [-82.4, 4], y: -24.6, wide: 7, high: 7.5, head: 'broken', kind: 'balcony' }), // the farther end: open to the ravine over a sill of fallen rock breast high
  way('hall', 'ravine', { at: [-81.7, 0], y: 6, wide: 2.2, high: 5, head: 'pointed', kind: 'window' }), // the first of three tall windows with seats in the wall's depth
  way('hall', 'ravine', { at: [-81.7, 9], y: 6, wide: 2.2, high: 5, head: 'pointed', kind: 'window' }), // the second
  way('hall', 'ravine', { at: [-82, 18], y: 6, wide: 2.2, high: 5, head: 'pointed', kind: 'window' }), // the third, its mullion out
  way('brink', 'ravine', { at: [-82, 30], y: 5, wide: 5, high: 5, head: 'broken', kind: 'balcony' }), // the whole outer side of the tower, fallen
];
