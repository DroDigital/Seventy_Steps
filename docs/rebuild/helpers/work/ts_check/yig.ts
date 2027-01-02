// The first draft of yig, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/yig.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'rattle',
    kind: 'passage',
    at: [0, 0, 15],
    shape: { kind: 'poly', points: [[1.35, 14.5], [2.1, 13.5], [2.1, 12.1], [1.5, 11.2], [2.37, 10.2], [2.37, 8.8], [1.65, 7.9], [2.64, 6.9], [2.64, 5.5], [1.8, 4.6], [2.91, 3.6], [2.91, 2.2], [1.95, 1.3], [3.18, 0.3], [3.18, -1.1], [2.1, -2], [3.45, -3], [3.45, -4.4], [2.25, -5.3], [3.72, -6.3], [3.72, -7.7], [2.4, -8.6], [3.99, -9.6], [3.99, -11], [2.55, -11.9], [4.26, -12.9], [4.26, -14.3], [2.9, -15.2], [-2.9, -15.2], [-4.26, -14.3], [-4.26, -12.9], [-2.55, -11.9], [-3.99, -11], [-3.99, -9.6], [-2.4, -8.6], [-3.72, -7.7], [-3.72, -6.3], [-2.25, -5.3], [-3.45, -4.4], [-3.45, -3], [-2.1, -2], [-3.18, -1.1], [-3.18, 0.3], [-1.95, 1.3], [-2.91, 2.2], [-2.91, 3.6], [-1.8, 4.6], [-2.64, 5.5], [-2.64, 6.9], [-1.65, 7.9], [-2.37, 8.8], [-2.37, 10.2], [-1.5, 11.2], [-2.1, 12.1], [-2.1, 13.5], [-1.35, 14.5]] },
    high: 3.4,
    roof: { kind: 'corbel', rise: 2 },
    skin,
    set: [
      { id: 'rattle_ring', at: [0, 6] }, // nine, one round each lobe, each a little larger, each loose upon the next
    ],
  },
  {
    id: 'tail',
    kind: 'passage',
    at: [5, 0, 43],
    shape: { kind: 'poly', points: [[-2.2, 11.6], [-1.8, 6.5], [1, 1.5], [7.6, -2.6], [10.4, -10.7], [4.8, -10.7], [3, -6.6], [-3, -3.2], [-7, 3], [-7.8, 11.6]] },
    high: 4,
    roof: { kind: 'barrel', rise: 2 },
    skin,
    foes: [
      { id: 'child_of_yig', at: [4.5, -3] }, // lies along the third rib like another rib
    ],
    set: [
      { id: 'rib_vertebra_arch', at: [-1, 0] }, // eleven, a pace and a half apart
      { id: 'wagon_davis', at: [6.4, -7.6] }, // on its side against the ribs: the tail closed on it
    ],
  },
  {
    id: 'cabin',
    kind: 'hall',
    at: [-8.5, -4.4, 45],
    shape: { kind: 'rect', wide: 8.4, long: 7.4 },
    high: 7,
    roof: { kind: 'beams' },
    skin,
    decks: [
      slab(-4.2, -3.7, 4.2, 3.7, 0, { holes: [{ shape: { kind: 'poly', points: [[-2.1, -1.9], [-2.1, -3.6], [-4.1, -3.6], [-4.1, -1.9]] } }] }), // the stone slab that is the floor
      { kind: 'ladder', at: [-3, -2.7], face: 180, y0: -4.4, y1: 0 }, // holds in the broken edge of the slab, beside the hearth (it faces the nearest wall, 1 m off: see the book)
    ],
    foes: [
      { id: 'child_of_yig', at: [2.5, -1.6], y: 0 }, // coiled on the bed, in the shape of whoever lay there
    ],
    // the page The Settler's Warning at [-2.1, 1.6], y 0: in the drawer of the table: a page of a feed-store ledger
    box: [3.5, 3], // a box of cartridges, y 0: on the shelf over the bed, with the flour
    set: [
      { id: 'hearth_davis', at: [0, -3.2], y: 0 }, // in the south wall
      { id: 'bed_davis', at: [2.9, -1.4], y: 0 }, // in the far corner
      { id: 'table_plank_a', at: [-2.1, 1.8], y: 0 }, // under the one window, an alarm clock on it
      { id: 'chair_ladderback_a', at: [-0.9, 1], y: 0 }, // overturned
      { id: 'axe_a', at: [1.1, 0.4], y: 0 }, // on the slab, where Audrey dropped it
    ],
  },
  {
    id: 'burrow',
    kind: 'cave',
    at: [-8, -12, 70],
    shape: { kind: 'cave', points: [[-2.6, 20], [1.6, 20], [1, 14], [-0.6, 9], [1.4, 4], [6, 0], [6.5, -7], [4.4, -12], [5.6, -19.9], [2, -19.9], [0.4, -12], [-5.5, -8], [-7, 0], [-6, 8], [-4.6, 15]] },
    high: 9.6,
    roof: { kind: 'cave', rise: 0.6 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-2.6, 20], [1.6, 20], [1.45, 18.4], [-2.9, 18.4]] }, y: -4.4, under: 'solid' },
      flight([-0.6, 18.5], [-3.2, 9.3], -4.4, -8.1, 3, { under: 'solid', ramp: true }),
      slab(-5.9, 8, -0.4, 9.5, -8.1, { under: 'solid' }), // a shelf
      flight([-3.2, 8.1], [-1.4, -1.4], -8.1, -12, 3, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'child_of_yig', at: [-2, -3.5] }, // the brood's guard, across the gap between the two boulders
      { id: 'child_of_yig', at: [2.4, -14] }, // asleep, digesting; may be stepped past
    ],
    cache: [-5.2, -1.4], // an Echo casket, y -12: between the two boulders, under what lies there
    set: [
      { id: 'boulders_brood', at: [-4, 0.4] }, // the pair with the gap between
    ],
  },
  {
    id: 'drums',
    kind: 'court',
    at: [12.6, 0, 63],
    shape: { kind: 'round', r: 8.2 },
    high: 9,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'ym_bhi', at: [3.2, -5] }, // beats a tom-tom with both hands, headless, exactly in time
      { id: 'ym_bhi', at: [-4.6, 4] }, // beats another; when the first falls it does not stop
    ],
    set: [
      { id: 'tomtom_great', at: [2.2, -3.6] }, // six in a ring
      { id: 'medicine_pole', at: [0, 0] }, // in the middle, and four smaller round the wall
      { id: 'corn_stook', at: [-6, -3] }, // seven: the first of the harvest, given
    ],
  },
  {
    id: 'flank',
    kind: 'stair',
    at: [29.5, 0, 63],
    turn: 90,
    shape: { kind: 'rect', wide: 3.4, long: 15.4 },
    high: 15,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([0, -7.3], [0, 6.8], 0, 10.6, 3.4, { under: 'solid' }),
      slab(-1.7, 6.8, 1.7, 7.7, 10.6, { under: 'solid' }),
    ],
  },
  {
    id: 'back',
    kind: 'court',
    at: [46, 10.6, 68],
    shape: { kind: 'poly', points: [[1.48, -44.82], [2.91, -42.22], [4.22, -38], [5.37, -32.31], [6.32, -25.39], [7.02, -17.49], [7.45, -8.92], [7.56, -2.4], [-2, -2.4], [-2, 2.4], [7.56, 2.4], [7.45, 8.92], [7.02, 17.49], [6.32, 25.39], [5.37, 32.31], [4.22, 38], [2.91, 42.22], [1.48, 44.82], [0, 45.7], [-1.48, 44.82], [-2.91, 42.22], [-4.22, 38], [-5.37, 32.31], [-6.32, 25.39], [-7.02, 17.49], [-7.45, 8.92], [-7.6, 0], [-7.45, -8.92], [-7.02, -17.49], [-6.32, -25.39], [-5.37, -32.31], [-4.22, -38], [-2.91, -42.22], [-1.48, -44.82], [0, -45.7]] },
    high: 12,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'ym_bhi', at: [1, 34] }, // the night sentinel: a woman's body without a head, a torch of blue light in one hand, pacing the whole length and back, as it was told
      { id: 'kn_yan_dweller', at: [-1, -34] }, // the day sentinel, squatting among the brush at the south end till its turn comes; it comes when the torch falls
    ],
    box: [0, 41], // a box of cartridges, y 10.6: in a rotted knapsack: the hill has had other diggers
    set: [
      { id: 'shrub_knyan', at: [-4, 18] }, // dense everywhere but on one trodden line down the middle
    ],
  },
  {
    id: 'hole',
    kind: 'stair',
    at: [51.4, 2.6, 68],
    turn: 90,
    shape: { kind: 'rect', wide: 2.6, long: 12.6 },
    high: 11.4,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-1.3, -6.3, 1.3, -5.7, 10.6, { under: 'solid' }),
      flight([0, -5.7], [0, 4.7], 10.6, 2.6, 2.6, { under: 'solid' }),
    ],
    set: [
      { id: 'torch_williams', at: [-0.8, 3.6], y: 3.3 }, // on the lowest step but one
    ],
  },
  {
    id: 'winding',
    kind: 'stair',
    at: [50, -12, 83],
    shape: { kind: 'poly', points: [[4.9, 12.6], [7.9, 12.6], [7.9, 0.6], [-3.4, 0.6], [-3.4, -13], [-6.4, -13], [-6.4, 3.6], [4.9, 3.6]] },
    high: 20.9,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(4.9, 12, 7.9, 12.6, 2.6, { under: 'solid' }),
      flight([6.4, 12], [6.4, 3.6], 2.6, -3.7, 3, { under: 'solid' }),
      slab(4.9, 0.6, 7.9, 3.6, -3.7, { under: 'solid' }), // the first bend
      flight([4.9, 2.1], [-3.4, 2.1], -3.7, -9.9, 3, { under: 'solid' }),
      slab(-6.4, 0.6, -3.4, 3.6, -9.9, { under: 'solid' }), // the second bend
      flight([-4.9, 0.6], [-4.9, -2.3], -9.9, -12, 3, { under: 'solid' }),
    ],
    set: [
      { id: 'relief_yig_narrative', at: [-4.9, -5] }, // fourteen panels down both walls, from the first bend to the last
    ],
  },
  {
    id: 'crypt',
    kind: 'hall',
    at: [30, -12, 92.6],
    shape: { kind: 'round', r: 12 },
    high: 5,
    roof: { kind: 'dome', rise: 5.5 },
    skin,
    foes: [
      { id: 'ym_bhi', at: [-8, -6.4] }, // one of the garrison, padding from the images to the stair's arch and back
      { id: 'ym_bhi', at: [4, 8.6] }, // another, sitting on a crate marked for Binger
      { id: 'kn_yan_dweller', at: [-3, 6.6] }, // a freeman worn so thin by coming and going that the wall shows through him
    ],
    cache: [-8.6, 8], // an Echo casket, y -12: among the heaps of packages, in one that has not faded
    set: [
      { id: 'heap_packages', at: [4, -8.4] }, // nine heaps, against the wall all round but at the two arches
      { id: 'tools_a', at: [-2, -10.8] }, // the pick and the shovel, side by side, "leaning neatly"
      { id: 'lamp_garrison', at: [0, 0] }, // in the middle, on the floor, alight, blue
    ],
  },
  {
    id: 'between',
    kind: 'passage',
    at: [2, -12, 92.6],
    shape: { kind: 'poly', points: [[14.8, 5], [14.8, -5], [9, -5], [9, -1.2], [-15, -1.2], [-15, 1.2], [9, 1.2], [9, 5]] },
    high: 5,
    roof: { kind: 'barrel', rise: 1.4, across: true },
    skin,
    set: [
      { id: 'idol_yig_niche', at: [12, 4] }, // in the north niche
      { id: 'idol_tulu_niche', at: [12, -4] }, // in the south niche, glaring at the other
    ],
  },
  {
    id: 'pens',
    kind: 'hall',
    at: [-21.2, -12, 92.6],
    shape: { kind: 'poly', points: [[7, 2], [6.8, 2], [6.8, 8], [3, 8], [3, 2], [1.9, 2], [1.9, 8], [-1.9, 8], [-1.9, 2], [-3, 2], [-3, 8], [-6.8, 8], [-6.8, 2], [-7, 2], [-7, -2], [-6.8, -2], [-6.8, -8], [-3, -8], [-3, -2], [-1.9, -2], [-1.9, -8], [1.9, -8], [1.9, -2], [3, -2], [3, -8], [6.8, -8], [6.8, -2], [7, -2]] },
    high: 3.4,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'serpent_man', at: [4.8, -6] }, // the third on the left; it was a man named on the page in the cabin's drawer, and lies on its belly, and has learned to stand again
      { id: 'serpent_man', at: [-4.8, 5.6] }, // the last on the right, behind an open door
    ],
    set: [
      { id: 'straw_den', at: [4.9, 5.6] }, // one in each of the six
      { id: 'chains_a', at: [0, 7.6] }, // 
    ],
  },
  {
    id: 'sloughs',
    kind: 'shaft',
    at: [-40.4, -12, 96],
    shape: { kind: 'oval', wide: 20, long: 24 },
    high: 21,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'ring', inner: 2.2, y: 0 }, // the rim, under the beams
      { kind: 'ladder', at: [8, 7.6], face: 237, y0: -12, y1: 0 }, // the skinners' holds
    ],
    foes: [
      { id: 'serpent_man', at: [-2.6, -5] }, // among the hanging skins, wearing one
    ],
    cache: [-8.6, -1], // an Echo casket, y 0: on the west rim, across the pit from the ladder
    set: [
      { id: 'slough_great', at: [0.4, 0] }, // the oldest, down the middle, its end lying on the floor in folds
      { id: 'slough_a', at: [-4.6, 4] }, // forty and more, hung in rows by age, the newest to the south
      { id: 'beam_rib', at: [0.4, 10], y: 0 }, // nine across the pit's mouth
    ],
  },
  {
    id: 'beat',
    kind: 'hall',
    at: [-30.5, -20, 121.5],
    shape: { kind: 'oval', wide: 26, long: 22 },
    high: 12,
    roof: { kind: 'corbel', rise: 5.4 },
    skin,
    decks: [
      { kind: 'ring', inner: 2.6, y: -12 }, // the gallery of days
      flight([-8.1, 6.9], [-8.1, -3.9], -12, -20, 2.6, { under: 'open' }), // down to the drum
    ],
    foes: [
      { id: 'kn_yan_dweller', at: [6.5, 0] }, // the keeper of the count, laying one black bead on a cord at every beat
      { id: 'serpent_man', at: [-0.5, 8.3], y: -12 }, // on the gallery, going round against the way one comes
    ],
    cache: [-0.5, -7.5], // an Echo casket, y -20: behind the drum, among the offered corn
    set: [
      { id: 'yig_calendar', at: [0, -7.9] }, // enthroned against the south wall, 15 m high
      { id: 'drum_day', at: [0, 0] }, // under the tail, set in the floor
      { id: 'tripod_basin_gold', at: [7.9, 3.9] }, // four about the drum
      { id: 'altar_hollow_gold', at: [6.5, -4.5] }, // the pyramidal altar with the hollow top
      { id: 'corn_stook', at: [-4.5, -6.1] }, // and the corn of every year heaped behind
    ],
  },
  {
    id: 'gullet',
    kind: 'stair',
    at: [-14.6, -12, 116.2],
    shape: { kind: 'rect', wide: 2.8, long: 19 },
    high: 16,
    roof: { kind: 'flat' },
    skin,
    decks: [
      flight([0, 8.3], [0, -7.7], -12, 0, 2.8, { under: 'solid' }), // the gullet
      slab(-1.4, -9.5, 1.4, -7.7, 0, { under: 'solid' }),
    ],
    set: [
      { id: 'rib_vertebra_arch', at: [0, 0.2], y: -6 }, // seven, closer and closer
    ],
  },
  {
    id: 'jaw_yard',
    kind: 'court',
    at: [0, 0, 119],
    shape: { kind: 'poly', points: [[-11.6, 11], [11, 11], [14, 1], [12, -10.3], [-11.8, -10.3]] },
    high: 9,
    roof: { kind: 'sky' },
    skin,
    set: [
      { id: 'fang_shed', at: [7, -2] }, // three, lying where they dropped; each year he sheds them too
      { id: 'bones_ribcage_a', at: [9.6, 6] }, // 
      { id: 'tomtom_great', at: [-8, 7] }, // one, its skin split. The last thing that was tried
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('rattle', null, { at: [0, 0], y: 0, wide: 2.4, high: 3, head: 'round' }), // the last button of the rattle, gone, and its socket open
  way('rattle', 'tail', { at: [0, 30.8], y: 0, wide: 4.6, high: 4.2, head: 'round' }),
  way('tail', 'cabin', { at: [-2.4, 43], y: 0, wide: 1.6, high: 2.3 }), // a plank door of the Oklahoma sort, in a wall of ribs; a short neck
  way('cabin', 'burrow', { at: [-8.5, 49.3], y: -4.4, wide: 3, high: 2.4, head: 'broken' }), // under the slab
  way('tail', 'drums', { at: [12.6, 54.2], y: 0, wide: 4.4, high: 4.4, head: 'round' }),
  way('drums', 'flank', { at: [21.3, 63], y: 0, wide: 3, high: 4, head: 'slab' }),
  way('flank', 'back', { at: [37.8, 63], y: 10.6, wide: 3, high: 4, head: 'broken' }), // a cleft in the brush
  way('back', 'hole', { at: [44.55, 68], y: 10.6, wide: 1.4, high: 2.2, head: 'broken' }), // the opening "at least three feet square"
  way('hole', 'winding', { at: [56.4, 69.85], y: 2.6, wide: 2.4, high: 2.8, head: 'slab' }),
  way('winding', 'crypt', { at: [42.8, 92.6], y: -12, wide: 3, high: 3.6, head: 'round' }), // "an arched opening"
  way('crypt', 'between', { at: [17.4, 92.6], y: -12, wide: 7, high: 4.8, head: 'round' }), // the second arch, the two images either side within it
  way('between', 'burrow', { at: [-4.2, 90.65], y: -12, wide: 2.2, high: 2.3, head: 'broken', kind: 'shortcut' }), // the garrison's packages, shoved into its mouth and shored with a plank
  way('between', 'pens', { at: [-13.6, 92.6], y: -12, wide: 2.2, high: 2.6 }), // a grey door with a small panel at the height of a tall man's eyes, open
  way('pens', 'sloughs', { at: [-29.3, 92.6], y: -12, wide: 3, high: 3, head: 'round' }),
  way('sloughs', null, { at: [-30.6, 90], y: 0, wide: 2.4, high: 3, head: 'slab', kind: 'shortcut' }), // a hurdle of ribs, tied on the inside; out on the meadow by the Elder Sign
  way('sloughs', 'beat', { at: [-37, 109.4], y: -12, wide: 3, high: 3.2, head: 'round' }),
  way('beat', 'gullet', { at: [-18.2, 113.4], y: -12, wide: 2.4, high: 3, head: 'round' }),
  way('gullet', 'jaw_yard', { at: [-12.5, 124.6], y: 0, wide: 2.2, high: 3, head: 'round' }),
  way('jaw_yard', null, { at: [-0.3, 107.4], y: 0, wide: 3, high: 3.6, head: 'broken', kind: 'shortcut' }), // two ribs grown across it, that spring apart from within; 14 m from the Elder Sign
  way('jaw_yard', null, { at: [0, 129.9], y: 0, wide: 8, high: 6 }), // the arena's own gate, the jaw
];
