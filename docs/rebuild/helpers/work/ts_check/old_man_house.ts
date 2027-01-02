// The first draft of old_man_house, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/old_man_house.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'gate',
    kind: 'court',
    at: [2.2, 0, 0],
    shape: { kind: 'poly', points: [[-2.2, 1.8], [2.2, 1.8], [2.2, -1.8], [-2.2, -1.8]] },
    high: 8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'garden',
    kind: 'court',
    at: [19, 0, -6.4],
    shape: { kind: 'poly', points: [[-13.4, -0.4], [-10, 13.6], [7, 15.6], [13.4, 9.6], [13.4, -13.4], [1, -15.6], [-13.4, -14.4]] },
    high: 14,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'well_yard',
    kind: 'court',
    at: [19, 0, 22.8],
    shape: { kind: 'poly', points: [[-13.4, 12.4], [1, 11.2], [13.4, 13.2], [13.4, -10.2], [-1, -13.2], [-13.4, -8.2]] },
    high: 14,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'kitchen',
    kind: 'hall',
    at: [39.6, 0, 13.4],
    shape: { kind: 'poly', points: [[-5, 5.2], [5, 5.2], [5, -5.2], [-5, -5.2]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'stair',
    kind: 'stair',
    at: [39.6, 0, 21.1],
    shape: { kind: 'poly', points: [[-5, 1.3], [5, 1.3], [5, -1.3], [-5, -1.3]] },
    high: 7.2,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +4.2
    // still to be placed: a flight that climbs 4.2 m on a run of 5.8
  },
  {
    id: 'upper',
    kind: 'hall',
    at: [44.8, 4.2, 13.4],
    shape: { kind: 'poly', points: [[-10.2, 5.2], [10.2, 5.2], [10.2, -5.2], [-10.2, -5.2]] },
    high: 1.4,
    roof: { kind: 'flat' }, // not said here: 4.2 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'pantry',
    kind: 'hall',
    at: [50.5, -4.6, 11.3],
    shape: { kind: 'poly', points: [[-4.5, 3.1], [4.5, 3.1], [4.5, -3.1], [-4.5, -3.1]] },
    high: 7.6,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a ladder of 4.6 m
    // still to be placed: foes: 1
  },
  {
    id: 'hull',
    kind: 'hall',
    at: [46.5, -9.2, -0.6],
    shape: { kind: 'poly', points: [[-15.5, 0], [-13.1, 3.6], [-8.5, 5.4], [1.5, 6], [15.5, 5.6], [15.5, -5.6], [1.5, -6], [-8.5, -5.4], [-13.1, -3.6]] },
    high: 7.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at -4.6
    // still to be placed: a flight that climbs 4.6 m on a run of 6.2
    // still to be placed: foes: 3
  },
  {
    id: 'lazaret',
    kind: 'hall',
    at: [68.3, -9.2, -0.6],
    shape: { kind: 'poly', points: [[-5.1, 4.8], [5.1, 4.8], [5.1, -4.8], [-5.1, -4.8]] },
    high: 3.1,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'tide_cave',
    kind: 'cave',
    at: [76.5, -9.8, -0.5],
    shape: { kind: 'cave', points: [[-1.7, 6.7], [-4.5, 6.9], [-4.5, 13.5], [-13.5, 13.5], [-13.5, 20.5], [-2.5, 24.5], [8.5, 21.5], [13.5, 9.5], [13.5, -8.5], [9.5, -20.5], [-1.5, -24.5], [-11.5, -19.5], [-13.1, -10.5], [-10.5, -6.7], [-1.7, -6.5]] },
    high: 6.4,
    roof: { kind: 'flat' }, // not said here: 2.2 m of rise
    skin,
    // still to be placed: a floor at -9.2
    // still to be placed: a floor at -4.6
    // still to be placed: a ladder of 4.6 m
    // still to be placed: foes: 2
  },
  {
    id: 'cabin',
    kind: 'hall',
    at: [68.3, -4.6, -0.6],
    shape: { kind: 'poly', points: [[-5.1, 4.8], [5.1, 4.8], [5.1, -4.8], [-5.1, -4.8]] },
    high: 2.9,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'companion',
    kind: 'shaft',
    at: [67.2, -4.6, -9.7],
    shape: { kind: 'poly', points: [[-2.8, 2.9], [2.8, 2.9], [2.8, -2.9], [-2.8, -2.9]] },
    high: 7.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a ladder of 4.6 m
  },
  {
    id: 'sea_passage',
    kind: 'passage',
    at: [56.3, 0, -15.7],
    shape: { kind: 'poly', points: [[-13.7, 1.3], [13.7, 1.3], [13.7, -1.3], [-13.7, -1.3]] },
    high: 2.6,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'front_hall',
    kind: 'hall',
    at: [38, 0, -6],
    shape: { kind: 'poly', points: [[-3.4, 11], [3.4, 11], [3.4, -11], [-3.4, -11]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'bottles',
    kind: 'hall',
    at: [53, 0, -3],
    shape: { kind: 'poly', points: [[-10.4, 10], [10.4, 10], [10.4, -10], [-10.4, -10]] },
    high: 4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('gate', null, { at: [0, 0], y: 0, wide: 1.4, high: 2.6 }), // flat, in the stone wall; the front gate, wooden, swinging
  way('gate', 'garden', { at: [5, 0], y: 0, wide: 1.4, high: 2.6 }), // open
  way('garden', 'well_yard', { at: [20, 10.4], y: 0, wide: 2, high: 2.8 }), // a gap in a low wall, between two of the painted stones
  way('garden', 'front_hall', { at: [33.5, 0], y: 0, wide: 1.4, high: 2.3, kind: 'shortcut' }), // THE WEATHER-STAINED OAKEN DOOR: barred within (which side opens it: the book)
  way('garden', 'front_hall', { at: [33.5, -9], y: 1, wide: 1.6, high: 1.1, kind: 'window' }), // THE ONE LIGHTED WINDOW: small dusty panes, one star-broken by a stone
  way('well_yard', 'kitchen', { at: [33.5, 14], y: 0, wide: 1.2, high: 2.2 }), // flat, low; a split door, its upper half open
  way('kitchen', 'stair', { at: [36, 19.2], y: 0, wide: 1.2, high: 2.2 }), // flat, low; no leaf
  way('stair', 'upper', { at: [43, 19.2], y: 4.2, wide: 1.2, high: 2.2 }), // flat, low; no leaf
  way('kitchen', 'pantry', { at: [45.3, 11], y: 0, wide: 1.2, high: 2.2 }), // flat, low; batten door, open
  way('pantry', 'hull', { at: [50, 6.8], y: -4.6, wide: 1.4, high: 2.2 }), // a gun port sawn down to the deck: a chamfered sill .5 thick
  way('hull', 'cabin', { at: [62.6, 0], y: -4.6, wide: 1.2, high: 2.3, kind: 'shortcut' }), // the bulkhead door, panelled, barred on the cabin side (which side opens it: the book)
  way('hull', 'lazaret', { at: [62.6, 0], y: -9.2, wide: 1.4, high: 2.3 }), // broken through the after bulkhead
  way('lazaret', 'tide_cave', { at: [74.1, 1.5], y: -9.2, wide: 2.4, high: 2.6 }), // broken: her planks stove in from outside
  way('tide_cave', 'cabin', { at: [74.1, -3.5], y: -4.6, wide: 1.4, high: 2.3 }), // the quarter gallery's door, off its hinges
  way('cabin', 'tide_cave', { at: [74.1, 1.5], y: -3.8, wide: 5, high: 1.5, kind: 'window' }), // THE STERN WINDOWS: five lights, small panes, dusty
  way('cabin', 'companion', { at: [67, -6.1], y: -4.6, wide: 1.2, high: 2.2 }), // flat; no leaf
  way('companion', 'sea_passage', { at: [67, -13.5], y: 0, wide: 1.2, high: 2.2 }), // flat, low; a coaming to step over
  way('sea_passage', 'front_hall', { at: [42, -15.7], y: 0, wide: 1.3, high: 2.3 }), // flat, low; no leaf
  way('front_hall', 'bottles', { at: [42, -3], y: 0, wide: 1.6, high: 2.5 }), // flat, low; a plain boarded door standing open; the mist
];
