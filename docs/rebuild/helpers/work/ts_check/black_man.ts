// The first draft of black_man, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/black_man.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'mouth',
    kind: 'court',
    at: [0, 0, -9],
    shape: { kind: 'poly', points: [[-5, -8.5], [5, -8.5], [11, -3], [10, 5], [3, 11.6], [-3.4, 5.6], [-9.4, 1.6], [-9, -4]] },
    high: 11,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[10.4, 1], [10, 5], [3, 11.6], [-1, 7.85], [0.8, 6.2], [3.4, 7.4], [6.2, 3.6]] }, y: 6.5, under: 'solid' }, // the ledge the rope hangs from
      { kind: 'ladder', at: [5.6, 3.2], face: 43, y0: 0, y1: 6.5 }, // a rope ladder, once it is let down (it faces the nearest wall, 4.3 m off: see the book)
    ],
    set: [
      { id: 'firepit_a', at: [3.6, -2.6] }, // and by it two bedrolls and a tent of blankets: the camp left in a hurry
      { id: 'thorn_wind_bent', at: [-6.2, -1.6] }, // 
    ],
  },
  {
    id: 'first_reach',
    kind: 'court',
    at: [-13.6, 0, -31.2],
    turn: -35,
    shape: { kind: 'rect', wide: 10.5, long: 27 },
    high: 11.5,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(1.25, -13.5, 5.25, 13.5, 6.5, { under: 'solid' }), // the watchers' ledge, on the right hand
    ],
    foes: [
      { id: 'cthulhu_cultist', at: [-2, 8] }, // by the fire basket at the reach's far end, warming one hand; he carries the word up if he is let
      { id: 'cthulhu_cultist', at: [3.4, 10], y: 6.5 }, // on the ledge, looking down into the yard on the other side; comes to the edge when the one below calls
    ],
    box: [3.6, -10.8], // a box of cartridges, y 6.5: on the watchers' ledge, by the hurdle
    set: [
      { id: 'fire_basket_stake', at: [-3.4, 8.8] }, // 
      { id: 'dark_lantern_police', at: [-4, -5] }, // dropped, its glass starred
    ],
  },
  {
    id: 'leaning_room',
    kind: 'cave',
    at: [-23, 0, -26.6],
    turn: -35,
    shape: { kind: 'rect', wide: 6, long: 8 },
    high: 1.7,
    roof: { kind: 'slant', low: 2.3, toward: 'v+' }, // toward which side: the book
    skin,
    foes: [
      { id: 'being_from_beyond', at: [0.59, 1.6] }, // hangs in the corner where the three slabs meet, half in it; seen only when the lantern has been inside a breath or two
    ],
    cache: [-1.8, 2.9], // an Echo casket, y 0: under the low corner
  },
  {
    id: 'coffin',
    kind: 'cave',
    at: [-22, 0, -54.2],
    shape: { kind: 'cave', points: [[-3.02, -7.73], [1.55, -8.21], [2.96, -4.33], [2.59, -0.27], [2, 2.81], [3.22, 7.71], [-0.95, 8.14], [-2.17, 4.25], [-1.49, 1.16], [-3.2, -3.69]] },
    high: 2.4,
    roof: { kind: 'cave', rise: 0.8 },
    skin,
    foes: [
      { id: 'rat_swarm', at: [0.15, 1.39] }, // on the bones of the feast, in the narrowest place; runs from the light first, then comes back along the wall
    ],
    set: [
      { id: 'robe_tree', at: [1.07, -5.14] }, // the vestry: the coven change here
    ],
  },
  {
    id: 'boulders',
    kind: 'court',
    at: [-22, 6.5, -56],
    shape: { kind: 'poly', points: [[-4, -8.8], [1.6, -9.4], [6.4, -5.6], [5.8, 1.4], [-0.6, 8.4], [-6.4, 9.4], [-8, 0]] },
    high: 5,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'ghoul', at: [-2, 1] }, // crouched over a crack in the boulders, listening to the rats in the cave under it
    ],
  },
  {
    id: 'black_yard',
    kind: 'court',
    at: [-7.6, -2, -74.6],
    turn: 49,
    shape: { kind: 'rect', wide: 15, long: 29 },
    high: 13.5,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-3.5, -14.5, 7.5, -12.3, 0, { under: 'solid' }), // the shelf at the way in
      flight([3, -12.29], [3, -7.4], 0, -2, 4, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-7.5, -14.5], [-3.5, -14.5], [-3.49, 14.5], [-7.5, 14.5]] }, y: 6.5, under: 'solid' }, // the long ledge, on the left hand
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[4.3, 1], [7.5, 1.01], [7.5, 7], [4.3, 7]] }, y: 6.5, under: 'solid' }, // the pulpit
      slab(-3.6, 2.7, 4.4, 5.3, 6.5), // the fallen slab, a bridge
    ],
    foes: [
      { id: 'cthulhu_cultist', at: [0.4, -1] }, // at the cauldron, stirring, his back to the shelf
      { id: 'cthulhu_cultist', at: [2.61, 4.4] }, // splitting wood for the fire, under the slab
      { id: 'reanimated_corpse', at: [-1.4, 9] }, // stands by the way out, a body from the potter's field with its shroud pinned on; does not move until one is past the fire
    ],
    cache: [6.2, 5.59], // an Echo casket, y 6.5: on the pulpit, across the slab
    set: [
      { id: 'cauldron_tripod', at: [0.4, 1.4] }, // over the fire
      { id: 'goat_stake', at: [5.6, -3] }, // 
      { id: 'cock_crate', at: [5.81, 8.6] }, // 
      { id: 'balefire_stack', at: [-1.4, 4.59] }, // unlit, for the night itself
    ],
  },
  {
    id: 'bald',
    kind: 'court',
    at: [15.4, -2, -94.6],
    shape: { kind: 'round', r: 14 },
    high: 13,
    roof: { kind: 'sky' },
    skin,
    set: [
      { id: 'white_stone', at: [0, 0] }, // in the middle, its broad faces to the way in and the way out
    ],
  },
  {
    id: 'cleft',
    kind: 'stair',
    at: [-5.3, -2, -94.2],
    shape: { kind: 'rect', wide: 9.4, long: 6.8 },
    high: 12.4,
    roof: { kind: 'cave', rise: 1 },
    skin,
    decks: [
      flight([3.7, 1.9], [-1.8, 1.9], -2, 2.25, 2.2, { under: 'solid' }),
      slab(-4.7, -3.4, -1.8, 3.4, 2.25, { under: 'solid' }), // the turn
      flight([-1.8, -1.9], [3.7, -1.9], 2.25, 6.5, 2.2, { under: 'solid' }),
      slab(3.7, -3.4, 4.7, -0.6, 6.5), // the head
    ],
  },
  {
    id: 'strait',
    kind: 'passage',
    at: [-1.9, -2, -110.9],
    turn: -42,
    shape: { kind: 'rect', wide: 3.2, long: 12.6 },
    high: 12,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-1.6, 2.39], [1.59, 2.4], [1.6, 6.3], [-1.6, 6.3]] }, y: 0, under: 'solid' }, // the threshold
      flight([0, -3], [-0.01, 2.4], -2, 0, 3.2, { under: 'solid', ramp: true }),
    ],
  },
  {
    id: 'rows',
    kind: 'court',
    at: [0, 0, -129],
    shape: { kind: 'poly', points: [[-20, -9], [-13, -10.8], [-1, -10.8], [8, -12.4], [17, -10], [20, -2], [20, 11.4], [-20, 11.4]] },
    high: 7,
    roof: { kind: 'sky' },
    skin,
    // the page Goodwife Pickman's Deposition at [-3.4, 4], y 0: where it lies today, 9 m before the gate
    set: [
      { id: 'row_stone_a', at: [-9.6, -4] }, // the first of the row that runs on over the water
      { id: 'row_stone_b', at: [7.4, -6.6] }, // 
    ],
  },
  {
    id: 'look_out',
    kind: 'cave',
    at: [-30, 0, -134],
    shape: { kind: 'cave', points: [[8.4, -9.4], [8.4, -3], [6, 3], [5, 10.6], [-6, 12], [-9, 4], [-6, -6], [1, -10.4]] },
    high: 5.4,
    roof: { kind: 'cave', rise: 1.2 },
    skin,
    decks: [
      flight([5.6, -5], [-0.4, -1], 0, 2.2, 2.6, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-0.4, -4.4], [1.4, 2], [5.2, 7], [5, 10.6], [-6, 12], [-9, 4], [-6, -6]] }, y: 2.2, under: 'solid' }, // the shelf over the water
    ],
    foes: [
      { id: 'moon_bog_wraith', at: [-3, 7], y: 2.2 }, // at the shelf's edge, looking across at the island with its back to the cave
    ],
    box: [-5.6, 9], // a box of cartridges, y 2.2: in the skiff
    set: [
      { id: 'skiff_a', at: [-4.6, 8], y: 2.2 }, // drawn up on two rollers
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('mouth', null, { at: [0, 0], y: 0, wide: 6, high: 5, head: 'broken' }), // the open foot of the ravine
  way('mouth', 'first_reach', { at: [-6.8, -15.4], y: 0, wide: 5, high: 6, head: 'broken' }),
  way('first_reach', 'mouth', { at: [-1.4, -20.1], y: 6.5, wide: 2.2, high: 4, head: 'broken', kind: 'shortcut' }), // a thorn hurdle, pulled in from the ledge; then the rope ladder is let down
  way('first_reach', 'leaning_room', { at: [-19.54, -29.48], y: 0, wide: 1.3, high: 2.3, head: 'trapezoid' }), // a gap between two leaning slabs
  way('first_reach', 'coffin', { at: [-22.1, -44.6], y: 0, wide: 3.2, high: 2.5, head: 'broken' }),
  way('first_reach', 'boulders', { at: [-18.8, -45.8], y: 6.5, wide: 3, high: 4, head: 'broken' }),
  way('coffin', 'black_yard', { at: [-19.9, -62.8], y: 0, wide: 3, high: 2.5, head: 'broken' }),
  way('boulders', 'black_yard', { at: [-23.6, -66.4], y: 6.5, wide: 3, high: 4, head: 'broken' }),
  way('black_yard', 'bald', { at: [4.2, -84.8], y: -2, wide: 4.4, high: 7, head: 'broken' }),
  way('bald', 'cleft', { at: [0.4, -96.1], y: -2, wide: 1.8, high: 3, head: 'broken' }), // a crack that is not seen till it is passed
  way('cleft', 'black_yard', { at: [-2, -90], y: 6.5, wide: 1.8, high: 3, head: 'broken' }),
  way('bald', 'strait', { at: [4.2, -104.4], y: -2, wide: 2.8, high: 7, head: 'broken' }),
  way('strait', 'rows', { at: [-6.6, -117], y: 0, wide: 3, high: 7, head: 'broken' }),
  way('rows', 'look_out', { at: [-20.8, -128], y: 0, wide: 2.4, high: 3, head: 'broken' }),
  way('look_out', null, { at: [-31.4, -146.4], y: 3.1, wide: 7, high: 2.6, head: 'broken', kind: 'balcony' }), // the cave's open side, over the river
  way('rows', null, { at: [0, -141], y: 0, wide: 7, high: 3.4 }), // the arena's own gate: the boulder in the ford
];
