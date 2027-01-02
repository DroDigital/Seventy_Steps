// The first draft of edward_hutchinson, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/edward_hutchinson.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'gorge',
    kind: 'cave',
    at: [8.3, -24, -31.5],
    shape: { kind: 'cave', points: [[-17.3, -31.5], [0.7, -31.5], [1.7, -22.5], [21.7, -19.5], [52.7, -14.5], [62.7, 8.5], [64.1, 22.5], [57.7, 27.3], [42.3, 27.3], [38.7, 19.9], [1.7, 20.1], [-30.3, 19.9], [-61.3, 16.5], [-61.3, -17.5], [-36.3, -20.5], [-18.3, -22.5]] },
    high: 38,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 1 `winged_hybrid`, on the parapet of the third pier
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-17.3, -31.5], [0.7, -31.5], [1.7, -22.5], [1.7, -19.5], [-18.3, -19.5], [-18.3, -22.5]] }, y: 0 }, // the road's end, rock to the bottom
      slab(-10.6, -19.5, -6, 20.2, 0), // the causeway on its four piers, the last bay of timber
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-61.3, -17.5], [-36.3, -20.5], [-18.3, -19.5], [1.7, -19.5], [21.7, -19.5], [52.7, -14.5], [62.7, 8.5], [64.1, 22.5], [57.7, 27.3], [42.3, 27.3], [38.7, 19.9], [1.7, 20.1], [-30.3, 19.9], [-61.3, 16.5]] } }, // pit
    ],
  },
  {
    id: 'gatehouse',
    kind: 'passage',
    at: [0, 0, -58.4],
    shape: { kind: 'rect', wide: 9, long: 10.6 },
    high: 4.6,
    roof: { kind: 'barrel', rise: 1.8 }, // "pointed barrel vault", 1.8 m of rise
    skin,
  },
  {
    id: 'guard_stair',
    kind: 'stair',
    at: [-8.7, -8, -57],
    shape: { kind: 'round', r: 2.8 },
    high: 11,
    roof: { kind: 'dome', rise: 1 }, // "small dome", 1 m of rise
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.7, y0: 0, y1: -8, from: 90, sweep: 900 },
    ],
  },
  {
    id: 'barracks',
    kind: 'hall',
    at: [-24, -8, -59.8],
    shape: { kind: 'rect', wide: 21, long: 11 },
    high: 3,
    roof: { kind: 'barrel', rise: 2.4, across: true }, // "barrel vault", 2.4 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, on the plank beds with their boots on
  },
  {
    id: 'refectory',
    kind: 'hall',
    at: [-44.4, -8, -66],
    shape: { kind: 'rect', wide: 14.6, long: 20, cut: 2.4 },
    high: 4.4,
    roof: { kind: 'groin', bays: [2, 3], rise: 2 }, // "groined on two octagon pillars", 2 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, one at the table, one in the hearth's mouth turning a bare spit
  },
  {
    id: 'cellar_stair',
    kind: 'stair',
    at: [-29.6, -16, -71.4],
    shape: { kind: 'poly', points: [[-6.4, 1.2], [6.4, 1.2], [6.4, -1.2], [-6.4, -1.2]] },
    high: 10.6,
    roof: { kind: 'slant', low: 10.6, toward: 'v+' }, // "sloping barrel"
    skin,
    decks: [
      flight([-5.4, 0], [5.2, 0], -8, -16, 2.2, { under: 'open' }),
    ],
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [-10.4, -16, -76.4],
    shape: { kind: 'poly', points: [[-11.6, 11.6], [1.4, 11.6], [1.4, -3.4], [25, -3.4], [25, -7.4], [-11.6, -7.4]] },
    high: 4,
    roof: { kind: 'barrel', rise: 2, across: true }, // "three barrel vaults side by side", 2 m of rise
    skin,
    // still to be placed: 1 `ghoul`, in the stove-in cask
  },
  {
    id: 'keep',
    kind: 'shaft',
    at: [27, -44, -80],
    shape: { kind: 'round', r: 8.5 },
    high: 64,
    roof: { kind: 'flat' }, // "open timber cone, half its shingles gone", 5 m of rise
    skin,
    // still to be placed: 1 `ghoul`, on the stage half way
    // still to be placed: 1 `ghoul`, at the bottom, by the spoil
    decks: [
      { kind: 'ring', inner: 2.3, y: -16 }, // a ledge of rock and plank
      { kind: 'ring', inner: 2, y: 0 }, // a stone gallery
      { kind: 'ring', inner: 2, y: 8 }, // an oak gallery
      { kind: 'ring', inner: 2, y: 15 }, // an oak gallery
      { kind: 'spiral', at: [0, 0], r0: 6.3, r1: 8.4, y0: -16, y1: -30, from: 270, sweep: 200 }, // timber, bracketed from the rock
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[7.89, -2.87], [7.45, -3.88], [6.88, -4.82], [6.19, -5.67], [5.4, -6.43], [4.51, -7.08], [3.55, -7.61], [2.53, -8.01], [1.46, -8.27], [0.94, -5.32], [1.62, -5.15], [2.28, -4.89], [2.9, -4.55], [3.47, -4.14], [3.98, -3.65], [4.42, -3.1], [4.79, -2.49], [5.07, -1.85]] }, y: -30 }, // a stage of planks
      { kind: 'spiral', at: [0, 0], r0: 6.3, r1: 8.4, y0: -30, y1: -44, from: 170, sweep: 200 },
      { kind: 'lift', id: 'keep_lift7', at: [0, 0], shape: { kind: 'poly', points: [[1.9, 0], [1.86, 0.37], [1.75, 0.73], [1.58, 1.06], [1.34, 1.34], [1.06, 1.58], [0.73, 1.75], [0.37, 1.86], [0, 1.9], [-0.37, 1.86], [-0.73, 1.75], [-1.06, 1.58], [-1.34, 1.34], [-1.58, 1.06], [-1.75, 0.73], [-1.86, 0.37], [-1.9, 0], [-1.86, -0.37], [-1.75, -0.73], [-1.58, -1.06], [-1.34, -1.34], [-1.06, -1.58], [-0.73, -1.75], [-0.37, -1.86], [0, -1.9], [0.37, -1.86], [0.73, -1.75], [1.06, -1.58], [1.34, -1.34], [1.58, -1.06], [1.75, -0.73], [1.86, -0.37]] }, stops: [-44, -16, 0, 8, 15], look: 'treadwheel' }, // an iron-bound cage on a cable, worked by the wheel under the roof; a drawbridge of planks swings out to it on each gallery
    ],
  },
  {
    id: 'legions',
    kind: 'hall',
    at: [5, -44, -97],
    shape: { kind: 'rect', wide: 21, long: 46 },
    high: 3.6,
    roof: { kind: 'barrel', rise: 1.4 }, // "low vaults on seventy short piers", 1.4 m of rise
    skin,
    // still to be placed: 3 `reanimated_corpse`, in the ranks: three that turn their heads
  },
  {
    id: 'sphinxes',
    kind: 'hall',
    at: [27, -44, -99],
    shape: { kind: 'oval', wide: 13, long: 16 },
    high: 5,
    roof: { kind: 'cave', rise: 2 }, // "rock, dressed to a rough dome", 2 m of rise
    skin,
  },
  {
    id: 'library',
    kind: 'hall',
    at: [43.6, 15, -80],
    shape: { kind: 'rect', wide: 12, long: 28 },
    high: 4.4,
    roof: { kind: 'truss', rise: 5 }, // "open collar-beam truss", 5 m of rise
    skin,
  },
  {
    id: 'newel',
    kind: 'stair',
    at: [43.6, 0, -61.4],
    shape: { kind: 'round', r: 2.5 },
    high: 20,
    roof: { kind: 'barrel', rise: 2.4 }, // "star vault", 2.4 m of rise
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.4, y0: 0, y1: 8, from: 0, sweep: 990 },
      { kind: 'spiral', at: [0, 0], r0: 0.35, r1: 2.4, y0: 8, y1: 15, from: 270, sweep: 810 },
    ],
  },
  {
    id: 'guest_room',
    kind: 'hall',
    at: [26.6, 8, -62],
    shape: { kind: 'rect', wide: 15, long: 14.6 },
    high: 3.6,
    roof: { kind: 'beams' }, // "painted beams"
    skin,
  },
  {
    id: 'gallery',
    kind: 'passage',
    at: [60.2, 9.5, -61.4],
    shape: { kind: 'poly', points: [[-12.8, 1.4], [12.8, 1.4], [12.8, -1.4], [-12.8, -1.4]] },
    high: 2.8,
    roof: { kind: 'flat' }, // "open rafters", 1.2 m of rise
    skin,
  },
  {
    id: 'neboisa',
    kind: 'shaft',
    at: [79, 1, -61.4],
    shape: { kind: 'ngon', n: 8, r: 4.62 },
    high: 18.4,
    roof: { kind: 'flat' }, // "steep timber spire", 6 m of rise
    skin,
    // still to be placed: 1 `winged_hybrid`, among the rafters
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.91, -4.62], [4.62, -1.91], [4.62, 1.91], [1.91, 4.62], [-1.91, 4.62], [-4.62, 1.91], [-4.62, -1.91], [-1.91, -4.62]] }, y: 9.5 },
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.91, -4.62], [4.62, -1.91], [4.62, 1.91], [1.91, 4.62], [-1.91, 4.62], [-4.62, 1.91], [-4.62, -1.91], [-1.91, -4.62]] }, y: 15 },
      { kind: 'ladder', at: [2.6, 0], face: 90, y0: 1, y1: 9.5, look: 'wood' }, // (it faces the nearest wall, 2 m off: see the book)
      { kind: 'ladder', at: [0, -2.8], face: 180, y0: 9.5, y1: 15, look: 'wood' }, // (it faces the nearest wall, 1.8 m off: see the book)
    ],
  },
  {
    id: 'hall',
    kind: 'hall',
    at: [43.6, 0, -80],
    shape: { kind: 'rect', wide: 12, long: 27 },
    high: 7.6,
    roof: { kind: 'groin', bays: [2, 4], rise: 3.6, pointed: true, ribs: true }, // "pointed ribbed vault in two aisles", 3.6 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, behind the Baron's chair and at the door
  },
  {
    id: 'ward',
    kind: 'court',
    at: [8.3, 0, -89.6],
    shape: { kind: 'poly', points: [[-25.3, -23.6], [7.3, -23.6], [7.3, 1], [27.7, 1], [27.7, 5.6], [43.7, 5.6], [43.7, 16.4], [-25.3, 16.4]] },
    high: 10,
    roof: { kind: 'sky' },
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('gorge', null, { at: [0, 0], y: 0, wide: 5, high: 5 }), // the road's end, between hedges the height of a house
  way('gorge', 'gatehouse', { at: [0, -52.4], y: 0, wide: 4, high: 4.4, head: 'pointed' }), // a portcullis, up, its counterweight cut through; off the timber bay
  way('gatehouse', 'guard_stair', { at: [-5.2, -57], y: 0, wide: 1.3, high: 2.3, head: 'pointed' }), // the left-hand door
  way('guard_stair', 'barracks', { at: [-12.6, -57.4], y: -8, wide: 1.4, high: 2.4, head: 'pointed' }), // coats, seen from behind
  way('barracks', 'refectory', { at: [-35.8, -61], y: -8, wide: 2.2, high: 2.8, head: 'segment' }), // red light, and the smell of a kitchen
  way('refectory', 'cellar_stair', { at: [-36.5, -71.4], y: -8, wide: 1.8, high: 2.6, head: 'round' }), // beside the kitchen hearth
  way('cellar_stair', 'cellar', { at: [-22.6, -71.4], y: -16, wide: 2.2, high: 3, head: 'round' }), // the cask-slide runs through it on to the cellar floor
  way('cellar', 'keep', { at: [16.6, -76], y: -16, wide: 3, high: 3.6, head: 'broken' }), // the cellar's end wall, knocked out
  way('keep', 'legions', { at: [17.6, -82], y: -44, wide: 2.6, high: 2.8, head: 'trapezoid' }), // timbered
  way('keep', 'sphinxes', { at: [27, -89.8], y: -44, wide: 3.4, high: 3.6, head: 'trapezoid' }), // with rails of oak laid through it
  way('keep', 'library', { at: [36.6, -80], y: 15, wide: 1.8, high: 2.6, head: 'pointed' }), // from the third gallery
  way('library', 'newel', { at: [43.6, -65], y: 15, wide: 1.4, high: 2.4, head: 'pointed' }), // behind the desk, where he went out
  way('newel', 'guest_room', { at: [37.6, -62], y: 8, wide: 1.4, high: 2.4, head: 'pointed' }), // an oak door with its bolt on the outer side; a passage in the wall's depth; the bolt is on one's own side of the door
  way('newel', 'gallery', { at: [46.8, -61.4], y: 9.5, wide: 1.4, high: 2.4, head: 'pointed' }), // the wind is in it before it is opened
  way('gallery', 'neboisa', { at: [73.8, -61.4], y: 9.5, wide: 1.4, high: 2.4, head: 'pointed' }), // over a gap of two metres on planks that could be thrown down
  way('guest_room', 'keep', { at: [27, -70.4], y: 8, wide: 1.2, high: 2.3, kind: 'shortcut' }), // an iron-bound door bolted in the room; on to the second gallery (which side opens it: the book)
  way('newel', 'hall', { at: [43.6, -65], y: 0, wide: 2, high: 3, head: 'pointed' }), // behind the high table
  way('hall', 'ward', { at: [43.6, -94.4], y: 0, wide: 3, high: 4.2, head: 'pointed' }), // the hall porch
  way('ward', 'keep', { at: [17, -80], y: 0, wide: 1.6, high: 2.6, head: 'pointed', kind: 'shortcut' }), // an iron door barred on the ward's side; **way back 1**: the lift, at the level of the ward (which side opens it: the book)
  way('ward', 'gatehouse', { at: [0, -65], y: 0, wide: 4, high: 4.4, head: 'pointed', kind: 'shortcut' }), // two leaves of oak barred on the ward's side; **way back 2**: straight in from the causeway (which side opens it: the book)
  way('ward', null, { at: [0, -107], y: 0, wide: 8, high: 6, head: 'pointed' }), // the arena's own gate and mist; the last way
  way('barracks', 'gorge', { at: [-20, -52.9], y: -7, wide: 1.2, high: 2, kind: 'window' }), // a gun-loop, one of three
  way('refectory', 'gorge', { at: [-44, -52.4], y: -6.6, wide: 1.4, high: 2.4, head: 'segment', kind: 'window' }), // the kitchen window, bones thrown from it for years
  way('guest_room', 'gorge', { at: [26.6, -53.2], y: 8.8, wide: 1.6, high: 2, kind: 'window' }), // barred: Ward's window, the road below him
];
