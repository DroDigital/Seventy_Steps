// The first draft of deserted_house, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/deserted_house.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'porch',
    kind: 'passage',
    at: [2.1, 0, 0],
    shape: { kind: 'poly', points: [[-2.1, 2.1], [2.1, 2.1], [2.1, -2.1], [-2.1, -2.1]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'stair_hall',
    kind: 'stair',
    at: [7.7, 0, 0],
    shape: { kind: 'poly', points: [[-2.5, 4.4], [2.5, 4.4], [2.5, -4.4], [-2.5, -4.4]] },
    high: 7.3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +4.4
    // still to be placed: a flight that climbs 4.4 m on a run of 5.9
  },
  {
    id: 'front_room',
    kind: 'hall',
    at: [10.7, 0, -11.2],
    shape: { kind: 'poly', points: [[-5.5, 5.8], [5.5, 5.8], [5.5, -5.8], [-5.5, -5.8]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'kitchen',
    kind: 'hall',
    at: [10.7, 0, 11.9],
    shape: { kind: 'poly', points: [[-5.5, 6.5], [5.5, 6.5], [5.5, -6.5], [-5.5, -6.5]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'back_room',
    kind: 'hall',
    at: [22.6, 0, 3.25],
    shape: { kind: 'poly', points: [[-4.2, 10.75], [4.2, 10.75], [4.2, -10.75], [-4.2, -10.75]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'bedroom',
    kind: 'hall',
    at: [10.7, 4.4, -11.2],
    shape: { kind: 'poly', points: [[-5.5, 5.8], [5.5, 5.8], [5.5, -5.8], [-5.5, -5.8]] },
    high: 2.9,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'upstairs',
    kind: 'hall',
    at: [10.7, 4.4, 11.9],
    shape: { kind: 'poly', points: [[-5.5, 6.5], [5.5, 6.5], [5.5, -6.5], [-5.5, -6.5]] },
    high: 2.9,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'cellar_stair',
    kind: 'stair',
    at: [21.5, -4.2, -13],
    shape: { kind: 'poly', points: [[-3.1, 4], [3.1, 4], [3.1, -4], [-3.1, -4]] },
    high: 7,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a flight that climbs 4.2 m on a run of 5.8
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [10.7, -4.2, -9.75],
    shape: { kind: 'poly', points: [[-5.5, 7.25], [5.5, 7.25], [5.5, -7.25], [-5.5, -7.25]] },
    high: 2.7,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 2
  },
  {
    id: 'dug_way',
    kind: 'passage',
    at: [23.1, -4.6, -2.95],
    shape: { kind: 'poly', points: [[-5.7, 3.95], [-0.1, 3.25], [5.7, -1.35], [5.7, -3.95], [4.1, -3.95], [-1.3, 0.65], [-5.7, 1.35]] },
    high: 2.7,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at -4.2
  },
  {
    id: 'crypt',
    kind: 'cave',
    at: [36.2, -4.6, 0.5],
    shape: { kind: 'cave', points: [[-6.2, 4.5], [6.2, 4.5], [6.2, -4.5], [-6.2, -4.5]] },
    high: 4.8,
    roof: { kind: 'flat' }, // not said here: 2.4 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a flight that climbs 4.6 m on a run of 6.2
    // still to be placed: foes: 1
  },
  {
    id: 'burying_ground',
    kind: 'court',
    at: [53, 0, -1],
    shape: { kind: 'poly', points: [[-37, 38], [21, 38], [33, 23], [37, -1], [31, -27], [17, -38], [-24.5, -38], [-24.5, -8], [-9.2, -7.4], [-9.2, 4.4], [-24.5, 5], [-24.5, 18.8], [-37, 18.8]] },
    high: 16,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 3
  },
  {
    id: 'fallen_roof',
    kind: 'court',
    at: [10.9, 0.4, -28.85],
    shape: { kind: 'poly', points: [[-3.5, 9.75], [3.5, 9.75], [3.5, -9.75], [-3.5, -9.75]] },
    high: 20,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +8.6
    // still to be placed: a ramp that climbs 8.2 m on a run of 18.4
  },
  {
    id: 'landing',
    kind: 'hall',
    at: [10.9, 8.6, -12.5],
    shape: { kind: 'poly', points: [[-6.3, 5.5], [6.3, 5.5], [6.3, -5.5], [-6.3, -5.5]] },
    high: 2,
    roof: { kind: 'flat' }, // not said here: 8.6 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'attic_stair',
    kind: 'stair',
    at: [19.8, 4.4, -13],
    shape: { kind: 'poly', points: [[-1.4, 4], [1.4, 4], [1.4, -4], [-1.4, -4]] },
    high: 7,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +8.6
    // still to be placed: a flight that climbs 4.2 m on a run of 5.6
  },
  {
    id: 'attic',
    kind: 'hall',
    at: [15.6, 8.6, 8],
    shape: { kind: 'poly', points: [[-11, 12.4], [11, 12.4], [11, -12.4], [-11, -12.4]] },
    high: 2,
    roof: { kind: 'flat' }, // not said here: 9 m of rise
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('porch', null, { at: [0, 0], y: 0, wide: 1.4, high: 2.4 }), // flat; a studded batten door, hanging inward
  way('porch', 'stair_hall', { at: [4.7, 0], y: 0, wide: 1.4, high: 2.4 }), // flat; no leaf
  way('stair_hall', 'front_room', { at: [6.9, -4.9], y: 0, wide: 1.3, high: 2.3 }), // flat; batten door, open
  way('stair_hall', 'kitchen', { at: [6.9, 4.9], y: 0, wide: 1.3, high: 2.3 }), // flat; batten door, open
  way('kitchen', 'back_room', { at: [17.3, 10.5], y: 0, wide: 1.4, high: 2.3 }), // flat; no leaf: the old back door of the first house
  way('front_room', 'cellar_stair', { at: [17.3, -15.8], y: 0, wide: 1.2, high: 2.3 }), // flat; batten door under the end of the chimney breast
  way('cellar_stair', 'cellar', { at: [17.3, -10], y: -4.2, wide: 1.3, high: 2.3 }), // flat, a timber lintel in fieldstone
  way('stair_hall', 'bedroom', { at: [6.9, -4.9], y: 4.4, wide: 1.3, high: 2.3 }), // flat; door shut, not locked
  way('stair_hall', 'upstairs', { at: [6.9, 4.9], y: 4.4, wide: 1.3, high: 2.3 }), // flat; open
  way('cellar', 'dug_way', { at: [16.8, -5.6], y: -4.2, wide: 1.6, high: 2.2 }), // broken: the foundation stones taken out, by hand, long ago
  way('dug_way', 'crypt', { at: [29.4, -0.3], y: -4.6, wide: 1.6, high: 2.3 }), // round head of brick, the bricks pushed inward
  way('crypt', 'burying_ground', { at: [43.1, 0.5], y: 0, wide: 2.6, high: 2.5 }), // broken: "the cavernous rift"
  way('burying_ground', 'back_room', { at: [27.6, 10.5], y: 0, wide: 1.4, high: 2.3, kind: 'shortcut' }), // flat; the back door, a fallen slab leaning on it from outside (which side opens it: the book)
  way('burying_ground', 'fallen_roof', { at: [15.2, -36], y: 0.4, wide: 3, high: 4 }), // open ground
  way('fallen_roof', 'landing', { at: [10.9, -18.6], y: 8.6, wide: 2.4, high: 2.8 }), // the window that lost its whole frame, its sill torn out
  way('landing', 'attic', { at: [8.2, -5.7], y: 8.6, wide: 2.4, high: 2.8 }), // between the chimney and the slope of the roof; the mist stands in it
  way('landing', 'attic_stair', { at: [17.8, -15.8], y: 8.6, wide: 1.2, high: 2.3 }), // flat; no leaf: a hole in the floor boarded round
  way('attic_stair', 'bedroom', { at: [17.3, -10], y: 4.4, wide: 1.2, high: 2.3, kind: 'shortcut' }), // THE LOCKED DOOR: oak, iron-strapped, clawed thin from the stair side; broken out from within (which side opens it: the book)
  way('landing', 'bedroom', { at: [8, -13], y: 8.6, wide: 2, high: 2, kind: 'drop' }), // a hole in the attic floor; onto the old man's bed
];
