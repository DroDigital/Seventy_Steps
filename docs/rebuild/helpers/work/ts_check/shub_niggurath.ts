// The first draft of shub_niggurath, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/shub_niggurath.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'verge',
    kind: 'court',
    at: [0, 0, 13],
    shape: { kind: 'poly', points: [[-4, 12.5], [4, 12.5], [7, 7], [5.2, 1], [3, -3], [6.6, -8], [7, -13.4], [-7, -13.4], [-6.4, -8.6], [-1.4, -3.4], [-1, 2], [-5.6, 6]] },
    high: 9,
    roof: { kind: 'sky' },
    skin,
    set: [
      { id: 'trunk_forked', at: [5.6, -7] }, // the first of the trees that fork like horns; its fellow across the path
    ],
  },
  {
    id: 'swamp',
    kind: 'court',
    at: [21, -1.2, 13],
    shape: { kind: 'cave', points: [[-11.6, 6], [-7, 10.6], [2, 11.4], [10, 7], [13, -1], [9, -8.6], [0, -11], [-8, -8], [-12, -1]] },
    high: 9,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-11.6, 6], [-7, 10.6], [-3, 10.8], [-4.6, 5], [-6, 0], [-7.4, -7.6], [-8, -8], [-12, -1]] }, y: 0 }, // the firm side
      flight([-5.4, 3.4], [-2.4, 3.4], 0, -1.2, 3, { under: 'solid', ramp: true }), // the slope into the wet
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[3, 4.6], [7.4, 5], [8.4, 0], [4, -1.6]] }, y: -0.4 }, // the hummock
    ],
    foes: [
      { id: 'being_from_beyond', at: [6.4, 1.4], y: -0.4 }, // drifts above the hummock, half seen, and is solid only when one stands in the wet
    ],
    cache: [5.6, 0.4], // an Echo casket, y -0.4: on the hummock, in a dead goat's ribs
    set: [
      { id: 'bones_ribcage_a', at: [5.4, 1], y: -0.4 }, // 
    ],
  },
  {
    id: 'well',
    kind: 'court',
    at: [0, -30, 44],
    shape: { kind: 'round', r: 16 },
    high: 36,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-8.95, 13.26], [-7.41, 14.18], [-5.79, 14.92], [-4.09, 15.47], [-2.34, 15.83], [-0.56, 15.99], [1.23, 15.95], [3, 15.72], [4.73, 15.28], [6.41, 14.66], [8, 13.86], [5.3, 9.18], [4.24, 9.71], [3.13, 10.13], [1.99, 10.41], [0.81, 10.57], [-0.37, 10.59], [-1.55, 10.49], [-2.71, 10.25], [-3.83, 9.88], [-4.91, 9.39], [-5.93, 8.79]] }, y: 0 }, // the brink, a part of a ring, r 10.6 to 16, bearings -34° to 30° (0 = north, clockwise)
      { kind: 'spiral', at: [0, 0], r0: 12.8, r1: 16, y0: 0, y1: -8, from: 30, sweep: 60 }, // the first onyx steps: seven, nine, seven, nine
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[16, 0], [15.98, -0.78], [15.92, -1.56], [15.83, -2.34], [15.7, -3.11], [15.52, -3.87], [15.32, -4.62], [15.07, -5.37], [14.79, -6.1], [14.48, -6.81], [14.13, -7.51], [9.36, -4.98], [9.59, -4.51], [9.8, -4.04], [9.99, -3.56], [10.15, -3.06], [10.29, -2.56], [10.4, -2.06], [10.49, -1.55], [10.55, -1.03], [10.59, -0.52], [10.6, 0]] }, y: -8 }, // the landing before the cave, r 10.6 to 16, bearings 90° to 118°
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-3.33, 15.65], [-2.34, 15.83], [-1.34, 15.94], [-0.34, 16], [0.67, 15.99], [1.67, 15.91], [2.67, 15.78], [3.65, 15.58], [4.62, 15.32], [5.58, 15], [6.51, 14.62], [4.39, 9.87], [3.76, 10.12], [3.12, 10.34], [2.47, 10.51], [1.8, 10.65], [1.13, 10.74], [0.45, 10.79], [-0.23, 10.8], [-0.9, 10.76], [-1.58, 10.68], [-2.25, 10.56]] }, y: -16 }, // the landing under the brink, r 10.8 to 16, bearings -12° to 24°
      { kind: 'spiral', at: [0, 0], r0: 12.8, r1: 16, y0: -16, y1: -24, from: 348, sweep: -60 }, // the second onyx steps: seven, nine, seven, nine
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-15.76, -2.78], [-15.87, -2.01], [-15.95, -1.23], [-15.99, -0.45], [-16, 0.34], [-15.96, 1.12], [-15.89, 1.89], [-15.78, 2.67], [-15.63, 3.44], [-15.44, 4.2], [-15.22, 4.94], [-10.08, 3.28], [-10.23, 2.78], [-10.35, 2.28], [-10.45, 1.77], [-10.53, 1.26], [-10.57, 0.74], [-10.6, 0.22], [-10.6, -0.3], [-10.57, -0.81], [-10.52, -1.33], [-10.44, -1.84]] }, y: -24 }, // the landing where the steps end, r 10.6 to 16, bearings 260° to 288°
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0, 6.2], [2.12, 5.83], [3.99, 4.75], [5.37, 3.1], [6.11, 1.08], [6.11, -1.08], [5.37, -3.1], [3.99, -4.75], [2.12, -5.83], [0, -6.2], [-2.12, -5.83], [-3.99, -4.75], [-5.37, -3.1], [-6.11, -1.08], [-6.11, 1.08], [-5.37, 3.1], [-3.99, 4.75], [-2.12, 5.83]] }, y: -29.1 }, // the round terrace, r 6.2
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0, 3.6], [1.23, 3.38], [2.31, 2.76], [3.12, 1.8], [3.55, 0.63], [3.55, -0.63], [3.12, -1.8], [2.31, -2.76], [1.23, -3.38], [0, -3.6], [-1.23, -3.38], [-2.31, -2.76], [-3.12, -1.8], [-3.55, -0.63], [-3.55, 0.63], [-3.12, 1.8], [-2.31, 2.76], [-1.23, 3.38]] }, y: -28.2, under: 'solid' }, // the altar's step, r 3.6
      flight([0, 9.4], [0, 6.1], -30, -29.1, 5, { under: 'solid', ramp: true }),
      flight([0, 5.4], [0, 3.5], -29.1, -28.2, 4, { under: 'solid' }),
      flight([0, -5.4], [0, -3.5], -29.1, -28.2, 4, { under: 'solid' }),
      flight([0, -9.4], [0, -6.1], -30, -29.1, 5, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'cthulhu_cultist', at: [-1.8, 2.4], y: -28.2 }, // the Hooded One at the altar, who bleats one word, twice, when he sees the comer
      { id: 'thousand_young', at: [-7, -12] }, // kneeling as a stump kneels, at the terrace's south; it gets up at the cry
      { id: 'thousand_young', at: [9.6, 8] }, // the second, slower, by the temple's door
    ],
    set: [
      { id: 'phonograph_stump', at: [12.8, -5.17], y: -8 }, // on its stump, running down and never stopping
      { id: 'altar_goat', at: [0, 0], y: -28.2 }, // the black altar
    ],
  },
  {
    id: 'cave_mouth',
    kind: 'cave',
    at: [22, -8, 44],
    shape: { kind: 'cave', points: [[-4.1, 3], [2, 3.8], [6, 1], [6.4, -4], [2, -7], [-3.2, -6.4], [-4.8, -3]] },
    high: 4.4,
    roof: { kind: 'cave', rise: 1 },
    skin,
    foes: [
      { id: 'mi_go', at: [2.6, -1.6] }, // stands with its back to the comer and its head to the way in, listening to the phonograph, and buzzes one word after it
    ],
    set: [
      { id: 'stone_round', at: [2, -5] }, // the round stone that closed the cave, rolled off its groove
    ],
  },
  {
    id: 'warren',
    kind: 'cave',
    at: [18, -16, 28],
    shape: { kind: 'cave', points: [[0.8, -10.6], [6.6, -10.8], [9.4, -6], [10.4, 1], [7, 7.4], [-1, 10.4], [-9, 9.6], [-15, 7.4], [-16.4, 2], [-10, 0.4], [-4.4, -2.6], [-0.6, -7]] },
    high: 10.5,
    roof: { kind: 'cave', rise: 1.5 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0.8, -10.6], [6.6, -10.8], [8, -8.4], [0.3, -8.4]] }, y: -8, under: 'solid' }, // the upper gallery
      flight([4.8, -8.4], [6.4, 0.8], -8, -12, 3.4, { under: 'solid', ramp: true }), // the first root
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[4, 0.8], [10.3, 0.8], [7, 7.4], [1, 9.6], [1, 4.4]] }, y: -12, under: 'solid' }, // the turn
      flight([1, 7], [-8.1, 7], -12, -16, 3.4, { under: 'solid', ramp: true }), // the second root
    ],
    foes: [
      { id: 'rat_swarm', at: [4.4, 4.6], y: -12 }, // in the turn, out of the roots; leaves over the edge of the second root when it is broken
      { id: 'rat_swarm', at: [-11.6, 5.4] }, // at the lower mouth, on what the wood has dropped there
    ],
    box: [6.4, 4.6], // a box of cartridges, y -12: in a pack: Akeley's people, or the State College's
    set: [
      { id: 'root_arch_low', at: [3, -5.4] }, // 
    ],
  },
  {
    id: 'brood',
    kind: 'cave',
    at: [-28, -30, 47],
    shape: { kind: 'oval', wide: 18, long: 22 },
    high: 10,
    roof: { kind: 'cave', rise: 2 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[8.9, 1], [8, 5], [5.2, 9], [2, 10.6], [2, 6], [5.6, 3.6]] }, y: -24, under: 'solid' }, // the lip
      flight([3.6, 6.6], [-5.4, 1], -24, -30, 2.8, { under: 'open' }), // a root as broad as a cart, slanting down through the room
    ],
    foes: [
      { id: 'thousand_young', at: [-3, -6] }, // small for its kind, among the pods, tending; it is not seen to be one of the trees' feet until it turns
    ],
    box: [4, -7], // a box of cartridges, y -30: in a hunter's bag, grown over
    set: [
      { id: 'pod_cluster', at: [-6, -3.6] }, // and five more, hung and standing
      { id: 'pod_open', at: [2, -8.6] }, // 
    ],
  },
  {
    id: 'temple',
    kind: 'hall',
    at: [24.6, -30, 44],
    turn: 90,
    shape: { kind: 'rect', wide: 13, long: 11 },
    high: 4.6,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(-5.4, 2, 5.4, 5.5, -29.2), // the shrine's step
      flight([0, 0.4], [0, 2], -30, -29.2, 5, { under: 'solid' }),
    ],
    foes: [
      { id: 'mi_go', at: [-3, 3.8], y: -29.2 }, // copying the shrine's copper with one claw; it takes no notice until the copper is touched
    ],
    cache: [2.8, 4.2], // an Echo casket, y -29.2: before the shrine
    set: [
      { id: 'shrine_mother', at: [0, 4.4], y: -29.2 }, // against the east wall
    ],
  },
  {
    id: 'pit',
    kind: 'cave',
    at: [0, -42, 74],
    shape: { kind: 'cave', points: [[-9.6, 12], [-1, 12.4], [6.6, 10], [8.6, 2], [9, -7], [4, -13], [-5, -13.6], [-10.6, -9], [-11.4, 2]] },
    high: 15,
    roof: { kind: 'cave', rise: 2 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-9.6, 12], [-1, 12.4], [4, 11.3], [3.4, 8.4], [-10.2, 8.4]] }, y: -30, under: 'solid' }, // the ledge
      flight([-8.4, 8.4], [-8.4, -8], -30, -42, 3, { under: 'solid' }), // the last of the six thousand steps
    ],
    foes: [
      { id: 'shoggoth', at: [1, -4] }, // fills the south half of the pit and is quiet; the lantern wakes it, not the foot
    ],
    // the hoard: Echoes, two upgrade stones at [4.6, -9.4], y -42: behind it
    set: [
      { id: 'column_onyx_a', at: [-4, 5.6] }, // one of four, broken, that held a roof
    ],
  },
  {
    id: 'hollow_tree',
    kind: 'shaft',
    at: [15.2, -30, 61.6],
    shape: { kind: 'round', r: 5.4 },
    high: 35.5,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-0.94, 0.34], [-5.07, 1.85], [-4.42, 3.1], [-3.47, 4.14], [-1.85, 5.07], [-0.94, 5.32], [-0.17, 0.98]] }, y: -30 }, // the foot, r 1 to 5.4, bearings 290° to 350°
      { kind: 'spiral', at: [0, 0], r0: 3, r1: 5.4, y0: -30, y1: 0, from: 350, sweep: 560 }, // the way up inside the wood: risers grown, not cut
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-0.94, -5.32], [-1.85, -5.07], [-2.7, -4.68], [-3.47, -4.14], [-4.14, -3.47], [-4.68, -2.7], [-5.07, -1.85], [-2.13, -0.57], [-0.38, -2.17]] }, y: 0 }, // the knot, r 2.2 to 5.4, bearings 190° to 255°
    ],
  },
  {
    id: 'brink_walk',
    kind: 'court',
    at: [-19, 0, 44],
    shape: { kind: 'poly', points: [[10, 20], [6.6, 22], [0, 17], [-5.4, 8], [-6, -3], [-2, -13], [2.4, -19.4], [8, -16.4], [4, -11.6], [1.4, -4], [1.2, 4], [5, 11.4]] },
    high: 6,
    roof: { kind: 'sky' },
    skin,
  },
  {
    id: 'porch',
    kind: 'court',
    at: [0, 0, 75],
    shape: { kind: 'poly', points: [[-8.6, 13.4], [8.4, 13.4], [9.6, 8], [14.6, 6.8], [17, 0], [14, -14.2], [-14, -14.2], [-17, -1], [-13.4, 9]] },
    high: 9,
    roof: { kind: 'sky' },
    skin,
    set: [
      { id: 'trunk_forked', at: [-12.6, 2] }, // 
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('verge', null, { at: [0, 0], y: 0, wide: 6, high: 5, head: 'broken' }), // the wood's last open side
  way('verge', 'swamp', { at: [8, 9.4], y: 0, wide: 3, high: 3, head: 'broken' }),
  way('verge', 'well', { at: [0, 27.4], y: 0, wide: 9, high: 5.6, head: 'broken' }), // the wood stops; the brink
  way('well', 'cave_mouth', { at: [16.54, 46.92], y: -8, wide: 2.6, high: 3.2, head: 'broken' }), // the round stone, rolled aside
  way('cave_mouth', 'warren', { at: [21.6, 39.5], y: -8, wide: 2.2, high: 2.8, head: 'broken' }),
  way('warren', 'well', { at: [4.4, 27.5], y: -16, wide: 2.6, high: 3.2, head: 'broken' }),
  way('well', 'brood', { at: [-17.6, 40.6], y: -24, wide: 2.8, high: 3.2, head: 'broken' }),
  way('brood', 'well', { at: [-17.8, 50], y: -30, wide: 3.2, high: 3.4, head: 'broken' }),
  way('well', 'temple', { at: [17, 44], y: -30, wide: 3.4, high: 3.8, head: 'trapezoid' }), // two copper leaves, one standing open
  way('well', 'pit', { at: [0, 60.8], y: -30, wide: 3, high: 3.4, head: 'trapezoid' }),
  way('well', 'hollow_tree', { at: [11.2, 56.4], y: -30, wide: 2.2, high: 3, head: 'broken' }), // between two roots
  way('hollow_tree', 'well', { at: [9.96, 57.93], y: -14.6, wide: 2.6, high: 2.6, head: 'broken', kind: 'window' }), // a knot-hole over the floor of the well
  way('hollow_tree', 'porch', { at: [13.2, 67.4], y: 0, wide: 2.2, high: 3, head: 'broken' }),
  way('porch', 'well', { at: [0, 60.8], y: 0, wide: 13, high: 5, head: 'broken', kind: 'window' }), // the well's south rim: a parapet of roots, breast high
  way('porch', 'brink_walk', { at: [-13.4, 63.7], y: 0, wide: 2.4, high: 3.4, head: 'broken' }),
  way('brink_walk', 'verge', { at: [-8.3, 23.4], y: 0, wide: 2.4, high: 3.4, head: 'broken', kind: 'shortcut' }), // a mat of living withes, cut from the brink walk's side
  way('porch', null, { at: [0, 90], y: 0, wide: 9, high: 8 }), // the arena's own gate, between the two great trees
];
