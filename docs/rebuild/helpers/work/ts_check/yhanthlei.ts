// The first draft of yhanthlei, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/yhanthlei.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'mouth',
    kind: 'cave',
    at: [-6.4, 0, 0],
    shape: { kind: 'cave', points: [[5.9, 4], [5.9, -4], [2.4, -6.4], [-2.6, -5.6], [-5.6, -3.4], [-5.6, 3.6], [-1.6, 6], [2.8, 6]] },
    high: 4.6,
    roof: { kind: 'cave', rise: 1.4 },
    skin,
    cache: [-3.4, 4.4], // an Echo casket, y 0: among the glass beads
    set: [
      { id: 'offering_beads', at: [-2.2, -3.4] }, // what Obed dropped, and what comes back
    ],
  },
  {
    id: 'sink',
    kind: 'stair',
    at: [-24.2, -12, 0],
    turn: 90,
    shape: { kind: 'rect', wide: 9, long: 22 },
    high: 17,
    roof: { kind: 'corbel', rise: 1 },
    skin,
    decks: [
      slab(-4.5, 8.6, 4.5, 11, 0, { under: 'solid' }), // the head
      flight([0, 8.6], [0, -7.4], 0, -12, 8.6, { under: 'solid' }), // the drowned stair, sixty steps
    ],
    foes: [
      { id: 'deep_one', at: [-2.6, -9.2] }, // at the stair's foot, turning over what the last tide brought; it looks up the stair before it comes
    ],
  },
  {
    id: 'drowned',
    kind: 'hall',
    at: [-49.4, -12, 0],
    turn: 90,
    shape: { kind: 'rect', wide: 20, long: 26 },
    high: 10,
    roof: { kind: 'slabs' },
    skin,
    set: [
      { id: 'column_yhan', at: [-5.6, -7.6] }, // two rows of four, 6.4 m apart, along the hall
      { id: 'relief_panel_a', at: [9.4, 0] }, // and three more on the long walls
    ],
  },
  {
    id: 'cells',
    kind: 'passage',
    at: [-42, -12, 20],
    shape: { kind: 'rect', wide: 5, long: 17.6 },
    high: 3.8,
    roof: { kind: 'barrel', rise: 2.5 },
    skin,
    foes: [
      { id: 'innsmouth_hybrid', at: [0, -6] }, // in the last cell, whose door is open; it was put there, and has stayed
    ],
    // the cutlass at [1.4, -7.4], y -12: in the last cell, in a dead sailor's lap, as now
  },
  {
    id: 'pits',
    kind: 'cave',
    at: [-50, -16, -21.4],
    shape: { kind: 'cave', points: [[11, -10.2], [-11, -10], [-12.4, -1.4], [-10, 8.6], [-2, 10.6], [8, 9.6], [12.4, 2.6], [13, -5.4]] },
    high: 7,
    roof: { kind: 'cave', rise: 1.5 },
    skin,
    decks: [
      slab(-7, -10.1, 7, -7.4, -12, { under: 'solid' }), // the sill
      flight([0, -7.4], [0, -1.8], -12, -16, 4.6, { under: 'solid' }), // broken steps
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-6.6, 3.6], [-5.49, 3.42], [-4.48, 2.91], [-3.69, 2.12], [-3.18, 1.11], [-3, 0], [-3.18, -1.11], [-3.69, -2.12], [-4.48, -2.91], [-5.49, -3.42], [-6.6, -3.6], [-7.71, -3.42], [-8.72, -2.91], [-9.51, -2.12], [-10.02, -1.11], [-10.2, 0], [-10.02, 1.11], [-9.51, 2.12], [-8.72, 2.91], [-7.71, 3.42]] } }, // a drowned shaft
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[6.6, 5], [7.65, 4.83], [8.6, 4.35], [9.35, 3.6], [9.83, 2.65], [10, 1.6], [9.83, 0.55], [9.35, -0.4], [8.6, -1.15], [7.65, -1.63], [6.6, -1.8], [5.55, -1.63], [4.6, -1.15], [3.85, -0.4], [3.37, 0.55], [3.2, 1.6], [3.37, 2.65], [3.85, 3.6], [4.6, 4.35], [5.55, 4.83]] } }, // a drowned shaft
    ],
    foes: [
      { id: 'deep_one', at: [0, 6.2] }, // comes up out of the right-hand shaft when the middle is reached
    ],
    set: [
      { id: 'offering_trinkets_net', at: [9, 6.6] }, // 
    ],
  },
  {
    id: 'nursery',
    kind: 'hall',
    at: [-50, -20, -46],
    shape: { kind: 'round', r: 12.4 },
    high: 9,
    roof: { kind: 'dome', rise: 6 },
    skin,
    decks: [
      slab(-4, -12, 4, -9.6, -16, { under: 'solid' }), // the sill
      flight([0, -9.6], [0, -4.2], -16, -20, 6, { under: 'solid' }), // steps into the pools' hall
    ],
    foes: [
      { id: 'dagon_priest', at: [-5, 4] }, // in his tall tiara, going from pool to pool with a ladle, counting
      { id: 'deep_one', at: [7, -3] }, // the nurse, squatting; the pools behind her are the ones she will not leave
    ],
    box: [-8.6, -5], // a box of cartridges, y -20: in a drowned sea-bag
    set: [
      { id: 'spawn_pool_rim', at: [0, 5] }, // nine pools: one in the middle, eight about it
      { id: 'spawn_cluster', at: [-6, -2] }, // in each pool; one hung from the dome
    ],
  },
  {
    id: 'reliquary',
    kind: 'cave',
    at: [-31.4, -20, -46],
    shape: { kind: 'round', r: 4.6 },
    high: 5,
    roof: { kind: 'dome', rise: 1.4 },
    skin,
    // the hoard and the book Obed Marsh's Log at [2.4, 0], y -20: on the lead-lined chest
    set: [
      { id: 'lead_thingumajig', at: [1.8, 1.4] }, // Walakea's
    ],
  },
  {
    id: 'ossuary',
    kind: 'passage',
    at: [-76.4, -26, -47],
    turn: 90,
    shape: { kind: 'rect', wide: 5, long: 25.6 },
    high: 11,
    roof: { kind: 'corbel', rise: 1 },
    skin,
    decks: [
      slab(-2.5, 9.4, 2.5, 12.8, -20, { under: 'solid' }), // the head
      flight([0, 9.4], [0, 1.4], -20, -26, 5, { under: 'solid' }), // the steps of the dead
    ],
    foes: [
      { id: 'innsmouth_hybrid', at: [-0.6, -7.6] }, // laying a new one in his niche, with care
    ],
    set: [
      { id: 'niche_changed', at: [-2, -3.6] }, // the long walls are made of these, three high
    ],
  },
  {
    id: 'cells_deep',
    kind: 'hall',
    at: [-100, -30, -53],
    shape: { kind: 'poly', points: [[9.4, -9], [9.4, -1], [6, 8], [-4, 10], [-10.6, 5], [-11.4, -9]] },
    high: 9,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(6.6, -9, 9.4, -1, -26, { under: 'solid' }), // the threshold
      flight([6.6, -5.6], [1.2, -5.6], -26, -30, 4, { under: 'solid' }), // steps
    ],
    foes: [
      { id: 'innsmouth_hybrid', at: [-2.8, -2] }, // in the second lane, ear to the wall, listening along it as one goes by on the other side
      { id: 'deep_one', at: [-7, 6.4] }, // the one it is listening to
    ],
  },
  {
    id: 'gardens',
    kind: 'cave',
    at: [-126, -34, -29],
    shape: { kind: 'cave', points: [[12.6, 15], [12.6, -12], [2, -13.6], [-12, -12.6], [-17, -3], [-14, 11], [-2, 18], [8, 18]] },
    high: 15,
    roof: { kind: 'cave', rise: 3 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[12.6, 15], [12.6, 8], [-5, 6.4], [-15, 5], [-14, 11], [-2, 18], [8, 18]] }, y: -30, under: 'solid' }, // the upper terrace
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0, 6.8], [-5, 6.4], [-15, 5], [-17, -3], [0, -3]] }, y: -32, under: 'solid' }, // the middle terrace
      flight([-8, 6.6], [-8, 3.4], -30, -32, 5, { under: 'solid' }),
      flight([0, 0], [3.4, 0], -32, -34, 5, { under: 'solid' }), // to the lower garden
    ],
    foes: [
      { id: 'deep_one', at: [-5, 0.6], y: -32 }, // tending the pale coral with its hands
      { id: 'deep_one', at: [7, -6] }, // at the wall over the gulf, looking up at the hall one came from
    ],
    cache: [-13.4, -1], // an Echo casket, y -32: behind the oldest coral
    set: [
      { id: 'coral_leprous', at: [-8, -0.6], y: -32 }, // eleven in all, in beds
      { id: 'coral_brachiate', at: [5, 12], y: -30 }, // nine in all
    ],
  },
  {
    id: 'palace',
    kind: 'hall',
    at: [-128, -34, 4],
    shape: { kind: 'poly', points: [[14.6, 16.6], [14.6, -16], [7, -19.6], [-6, -19.6], [-14.6, -12], [-14.6, 12], [-6, 17.8], [8, 17.8]] },
    high: 17,
    roof: { kind: 'dome', rise: 4 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0, 17.8], [-6, 17.8], [-14.6, 12], [-14.6, -12], [-6, -19.6], [0, -19.6]] }, y: -30.5, under: 'solid' }, // the second terrace
      flight([6, 0], [0, 0], -34, -30.5, 9, { under: 'solid' }), // the great steps
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-8.4, 16.2], [-14.6, 12], [-14.6, -12], [-8.4, -17.4]] }, y: -26.5, under: 'solid' }, // the third terrace, hers
      flight([-1.4, -8], [-8.4, -8], -30.5, -26.5, 5, { under: 'solid' }),
      flight([-1.4, 8], [-8.4, 8], -30.5, -26.5, 5, { under: 'solid' }),
    ],
    foes: [
      { id: 'deep_one', at: [2.4, 13.4] }, // a guard with a barbed spear, left of the steps
      { id: 'deep_one', at: [2.4, -13] }, // the other, right of them
      { id: 'dagon_priest', at: [-10.8, -4.4], y: -26.5 }, // before the empty throne; he does not come down until both are dead
    ],
    set: [
      { id: 'throne_eighty', at: [-12.6, 0], y: -26.5 }, // hers
      { id: 'statue_deep_guard', at: [5.4, 6] }, // at the foot of the great steps, and its fellow at z 10
    ],
  },
  {
    id: 'bower',
    kind: 'hall',
    at: [-150, -26.5, 4],
    shape: { kind: 'oval', wide: 12, long: 9 },
    high: 5,
    roof: { kind: 'dome', rise: 2 },
    skin,
    cache: [-4, 0], // an Echo casket, y -26.5: by the couch
    set: [
      { id: 'couch_shell', at: [-2.6, 1.6] }, // 
      { id: 'chest_sea_marsh', at: [2, -3] }, // with a comb and a daguerreotype case in it, blank
    ],
  },
  {
    id: 'span',
    kind: 'cave',
    at: [-88, -84, -3],
    shape: { kind: 'cave', points: [[24.4, 31], [24.4, -25], [20, -34], [6, -38], [-10, -36], [-21, -29], [-24.4, -17], [-24.4, 33], [-16, 38], [-2, 37.6], [12, 38], [21, 36]] },
    high: 74,
    roof: { kind: 'cave', rise: 4 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-24.4, -4.5], [-24.4, -9.5], [-7, -6.9], [-7, -1.9]] }, y: -34 }, // the high bridge, west half
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-7, -5.6], [-7, -3.2], [1.4, -1.4], [1.4, -3.8]] }, y: -34 }, // a fallen column, laid across the gap
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.4, -5.2], [1.4, -0.2], [24.4, 3.4], [24.4, -1.6]] }, y: -34 }, // the high bridge, east half
      slab(17.4, -23.5, 24.4, 6, -60), // the lower quay
      slab(-24.4, -7.5, 17.4, 1.5, -60), // the long causeway
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[24.4, 31], [24.4, -25], [20, -34], [6, -38], [-10, -36], [-21, -29], [-24.4, -17], [-24.4, 33], [-16, 38], [-2, 37.6], [12, 38], [21, 36]] } }, // the gulf
    ],
    foes: [
      { id: 'deep_one', at: [-16, -5.6], y: -34 }, // on the bridge's west half, coming the other way
      { id: 'deep_one', at: [13, 0], y: -34 }, // at the bridge's farther end, waiting past the fallen column
    ],
    set: [
      { id: 'statue_deep_guard', at: [19.2, -21.6], y: -60 }, // on the lower quay, before the stage
    ],
  },
  {
    id: 'breach',
    kind: 'cave',
    at: [-51, -48, -11],
    shape: { kind: 'cave', points: [[-10.8, 20], [-10.8, -18.4], [-1, -20.6], [9, -19], [11.2, -13], [11.2, 13], [5, 21.6], [-5, 22]] },
    high: 19,
    roof: { kind: 'cave', rise: 2 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-10.8, -2], [-10.8, -14], [-4, -14.6], [-4, -2]] }, y: -34, under: 'solid' }, // the bridge's landing
      flight([-4, -9], [5.2, -9], -34, -40.8, 4.4, { under: 'solid' }), // a street of steps, aslant
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[5.2, -6], [5.2, -19.6], [9, -19], [11.2, -13], [11.2, -6]] }, y: -40.8, under: 'solid' }, // a roof that is a floor now
      flight([8.4, -6], [8.4, 3.6], -40.8, -48, 4.4, { under: 'solid' }), // a fallen front, walked down
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-3.6, 16], [-2.55, 15.83], [-1.6, 15.35], [-0.85, 14.6], [-0.37, 13.65], [-0.2, 12.6], [-0.37, 11.55], [-0.85, 10.6], [-1.6, 9.85], [-2.55, 9.37], [-3.6, 9.2], [-4.65, 9.37], [-5.6, 9.85], [-6.35, 10.6], [-6.83, 11.55], [-7, 12.6], [-6.83, 13.65], [-6.35, 14.6], [-5.6, 15.35], [-4.65, 15.83]] } }, // the hole the shell made
    ],
    foes: [
      { id: 'innsmouth_hybrid', at: [-0.6, 17.6] }, // dragging a slab off somebody; it has been at it since February
      { id: 'deep_one', at: [4.6, 11] }, // hurt, one-armed, in the ruin's corner; it fights sitting until it must get up
    ],
    box: [-8.6, 17], // a box of cartridges, y -48: a sealed Navy tin
    set: [
      { id: 'torpedo_spent', at: [-6, 16] }, // 
    ],
  },
  {
    id: 'goldsmiths',
    kind: 'hall',
    at: [-33, -40.8, 1],
    shape: { kind: 'rect', wide: 10, long: 11.4 },
    high: 4.6,
    roof: { kind: 'barrel', rise: 0.8 },
    skin,
    foes: [
      { id: 'innsmouth_hybrid', at: [2, 2.4] }, // at the bench, hammering a rim, without a light
    ],
    // two upgrade stones at [3.6, -3.6], y -40.8: in the crucible chest
    set: [
      { id: 'bench_goldsmith', at: [0, 3.6] }, // three in a row
    ],
  },
  {
    id: 'oubliette',
    kind: 'shaft',
    at: [-49, -56, -42.6],
    shape: { kind: 'round', r: 7 },
    high: 11.5,
    roof: { kind: 'corbel', rise: 1 },
    skin,
    decks: [
      { kind: 'ring', inner: 2.6, y: -48, gap: [[225, 135]] }, // the wardens' ledge
      { kind: 'ladder', at: [0, 4.8], face: 8, y0: -56, y1: -48 }, // staples in the wall (it faces the nearest wall, 2.2 m off: see the book)
    ],
    foes: [
      { id: 'deep_one', at: [2.4, -2.6] }, // on the floor among the bones, not a prisoner but the keeper
      { id: 'innsmouth_hybrid', at: [-2.8, 2] }, // the prisoner; he comes on too, because it is what is asked of him
    ],
  },
  {
    id: 'undertow',
    kind: 'passage',
    at: [-55.6, -60, -20],
    shape: { kind: 'cave', points: [[-3, 14], [3.2, 14.4], [3.6, 4], [2.2, -8], [3, -17], [-3.4, -17.4], [-4, -6], [-2.4, 4]] },
    high: 8.4,
    roof: { kind: 'cave', rise: 0.6 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-3, 14], [3.2, 14.4], [3.4, 11.4], [-2.8, 11.4]] }, y: -56, under: 'solid' }, // the lip
      flight([0.2, 11.4], [0.2, 5.8], -56, -60, 5, { under: 'solid' }), // worn steps
    ],
    set: [
      { id: 'weed_hanging', at: [2, -2] }, // both walls: it streams the way the water goes
    ],
  },
  {
    id: 'sluice',
    kind: 'shaft',
    at: [-57.6, -60, 16.4],
    shape: { kind: 'rect', wide: 8, long: 8 },
    high: 51.6,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'lift', id: 'sluice_lift', at: [0, 0], shape: { kind: 'round', r: 2.8 }, stops: [-60, -12], look: 'cage' },
      slab(-4, 2.9, 4, 4, -12), // a sill
    ],
    cache: [2.6, -2.6], // an Echo casket, y -60: offered
    set: [
      { id: 'stage_grating', at: [0, 0] }, // the stage
    ],
  },
  {
    id: 'causeway',
    kind: 'hall',
    at: [-120, -60, 0],
    turn: 90,
    shape: { kind: 'rect', wide: 30, long: 13 },
    high: 15,
    roof: { kind: 'slabs' },
    skin,
    set: [
      { id: 'column_yhan', at: [-8, 0] }, // two rows of three, a third larger
    ],
  },
  {
    id: 'temple',
    kind: 'hall',
    at: [-157.9, -60, 0],
    turn: 90,
    shape: { kind: 'rect', wide: 58, long: 60, cut: 9 },
    high: 20,
    roof: { kind: 'dome', rise: 4 },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-28.4, -18.1], [-27.2, -24.1], [27.2, -24.1], [28.4, -18.1]] } }, // the channel
    ],
    set: [
      { id: 'column_yhan', at: [-25.8, 10.9] }, // two rows of six along the long walls, z -25.8 and 25.8, x -130 to -172, scaled to 14 m
      { id: 'monolith_dagon', at: [0, -27.5] }, // across the channel, at the far end
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('mouth', null, { at: [0, 0], y: 0, wide: 5, high: 4, head: 'broken' }), // a cave near the top of the reef
  way('mouth', 'sink', { at: [-12.6, 0], y: 0, wide: 5, high: 4, head: 'broken' }),
  way('sink', 'drowned', { at: [-35.8, 0], y: -12, wide: 5, high: 6, head: 'trapezoid' }),
  way('drowned', 'span', { at: [-63, 0], y: -12, wide: 12, high: 6, head: 'trapezoid', kind: 'balcony' }), // the hall has lost its end wall: a sill, and the gulf
  way('drowned', 'cells', { at: [-42, 10.6], y: -12, wide: 2.2, high: 2.8, head: 'trapezoid' }),
  way('drowned', 'pits', { at: [-50, -10.6], y: -12, wide: 3.6, high: 4, head: 'trapezoid' }),
  way('pits', 'nursery', { at: [-50, -32.8], y: -16, wide: 3.4, high: 3.6, head: 'round' }),
  way('nursery', 'reliquary', { at: [-36.8, -46], y: -20, wide: 1.4, high: 2.4, head: 'round' }), // a slab like the others; HIDDEN: only who has the insight sees the joint
  way('nursery', 'ossuary', { at: [-63, -47], y: -20, wide: 2.6, high: 3.4, head: 'trapezoid' }),
  way('ossuary', 'span', { at: [-80, -42.6], y: -24.6, wide: 7, high: 3.6, head: 'trapezoid', kind: 'window' }), // a long opening in the wall of the dead
  way('ossuary', 'cells_deep', { at: [-89.9, -47], y: -26, wide: 2.4, high: 3.2, head: 'trapezoid' }),
  way('cells_deep', 'gardens', { at: [-112.4, -45], y: -30, wide: 3, high: 4, head: 'broken' }),
  way('gardens', 'span', { at: [-112.9, -27], y: -34, wide: 16, high: 7, head: 'broken', kind: 'balcony' }), // a low wall of coral over the gulf
  way('gardens', 'palace', { at: [-120, -14.7], y: -34, wide: 4, high: 5.4, head: 'round' }),
  way('palace', 'span', { at: [-112.9, 4], y: -34, wide: 5, high: 6, head: 'round' }), // the palace gate, on the high bridge
  way('palace', 'span', { at: [-112.9, -6], y: -30.4, wide: 6, high: 5, head: 'round', kind: 'window' }),
  way('palace', 'span', { at: [-112.9, 14], y: -30.4, wide: 6, high: 5, head: 'round', kind: 'window' }),
  way('palace', 'bower', { at: [-143.3, 4], y: -26.5, wide: 2, high: 3.4, head: 'round' }),
  way('span', 'breach', { at: [-62.7, -3.8], y: -34, wide: 4.4, high: 5, head: 'broken' }),
  way('breach', 'goldsmiths', { at: [-38.9, 1], y: -40.8, wide: 1.8, high: 2.6, head: 'trapezoid' }),
  way('breach', 'span', { at: [-62.7, -21], y: -47, wide: 9, high: 7, head: 'broken', kind: 'balcony' }), // torn open
  way('breach', 'oubliette', { at: [-49.6, -34.2], y: -48, wide: 2, high: 2.8, head: 'trapezoid' }),
  way('oubliette', 'undertow', { at: [-54.4, -36.2], y: -56, wide: 2, high: 2.6, head: 'round' }),
  way('undertow', 'span', { at: [-61.4, -5.4], y: -60, wide: 3.4, high: 4, head: 'broken' }),
  way('sluice', 'span', { at: [-62.6, 16.4], y: -60, wide: 5, high: 5, head: 'trapezoid' }),
  way('sluice', 'drowned', { at: [-57.6, 11.2], y: -12, wide: 4, high: 3.4, head: 'trapezoid', kind: 'shortcut' }), // a bronze grating, let down from the stage's side
  way('sluice', 'span', { at: [-62.6, 16.4], y: -44, wide: 4, high: 30, head: 'trapezoid', kind: 'window' }), // the shaft is open to the gulf from -44 to -14
  way('span', 'causeway', { at: [-113, 0], y: -60, wide: 10, high: 12, head: 'trapezoid' }),
  way('causeway', 'temple', { at: [-127.2, 0], y: -60, wide: 5, high: 7, head: 'trapezoid' }), // the one way in; the mist's place
];
