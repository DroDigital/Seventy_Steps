// The first draft of shunned_cellar, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/shunned_cellar.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'doorway',
    kind: 'court',
    at: [-6.5, 0, 0],
    shape: { kind: 'poly', points: [[-6.5, 1.6], [6.5, 1.6], [6.5, -1.6], [-6.5, -1.6]] },
    high: 14,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +5
    // still to be placed: a flight that climbs 5 m on a run of 7.4
  },
  {
    id: 'garden',
    kind: 'court',
    at: [-24.4, 5, -10.55],
    shape: { kind: 'poly', points: [[23.6, -7.85], [23.6, 10.45], [-5.6, 13.45], [-23.6, 9.45], [-23.6, -13.45], [10.3, -13.45], [10.3, -7.85]] },
    high: 16,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'stairwell',
    kind: 'stair',
    at: [-20.1, 5.4, 10.4],
    shape: { kind: 'poly', points: [[-2.5, 6], [2.5, 6], [2.5, -6], [-2.5, -6]] },
    high: 7.8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +10.2
    // still to be placed: a flight that climbs 4.8 m on a run of 6.4
  },
  {
    id: 'parlour',
    kind: 'hall',
    at: [-9.25, 5.4, 10.4],
    shape: { kind: 'poly', points: [[-7.25, 6], [7.25, 6], [7.25, -6], [-7.25, -6]] },
    high: 3.3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 2
  },
  {
    id: 'back_kitchen',
    kind: 'hall',
    at: [-29.35, 5.4, 9.7],
    shape: { kind: 'poly', points: [[-5.65, 5.3], [5.65, 5.3], [5.65, -5.3], [-5.65, -5.3]] },
    high: 3.3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'upstairs',
    kind: 'hall',
    at: [-29.35, 10.2, 10.4],
    shape: { kind: 'poly', points: [[-5.65, 6], [5.65, 6], [5.65, -6], [-5.65, -6]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'bedroom',
    kind: 'hall',
    at: [-9.25, 10.2, 10.4],
    shape: { kind: 'poly', points: [[-7.25, 6], [7.25, 6], [7.25, -6], [-7.25, -6]] },
    high: 3,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'upper_landing',
    kind: 'shaft',
    at: [-20.1, 10.2, 20],
    shape: { kind: 'poly', points: [[-2.9, 2.5], [2.9, 2.5], [2.9, -2.5], [-2.9, -2.5]] },
    high: 6.8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +14.2
    // still to be placed: a ladder of 4 m
  },
  {
    id: 'gable',
    kind: 'hall',
    at: [-18.5, 14.2, 10.4],
    shape: { kind: 'poly', points: [[-16.5, 6], [16.5, 6], [16.5, -6], [-16.5, -6]] },
    high: 1,
    roof: { kind: 'flat' }, // not said here: 6.4 m of rise
    skin,
    // still to be placed: foes: 2
  },
  {
    id: 'back_stair',
    kind: 'stair',
    at: [-39.8, 5.4, 11.3],
    shape: { kind: 'poly', points: [[-3.6, 3.7], [3.6, 3.7], [3.6, -3.7], [-3.6, -3.7]] },
    high: 11.8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +14.2
    // still to be placed: a floor at +9.8
    // still to be placed: a flight that climbs 2.2 m on a run of 3.6
    // still to be placed: a flight that climbs 2.2 m on a run of 3.6
    // still to be placed: a flight that climbs 2.2 m on a run of 3.6
    // still to be placed: a flight that climbs 2.2 m on a run of 3.6
  },
  {
    id: 'cellar_stair',
    kind: 'stair',
    at: [-33.5, 0, 17.6],
    shape: { kind: 'poly', points: [[-4.9, 1.4], [4.9, 1.4], [4.9, -1.4], [-4.9, -1.4]] },
    high: 8.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +5.4
    // still to be placed: a flight that climbs 5.4 m on a run of 7.2
  },
  {
    id: 'bins',
    kind: 'hall',
    at: [-44.8, 0, 17.3],
    shape: { kind: 'poly', points: [[-5.2, 7.3], [5.2, 7.3], [5.2, -7.3], [-5.2, -7.3]] },
    high: 3.2,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'grave',
    kind: 'cave',
    at: [-40.5, -3.2, 33.35],
    shape: { kind: 'cave', points: [[-8.5, 7.35], [1.5, 7.65], [9, 6.85], [10.5, 0.35], [6.5, -6.15], [-3.5, -7.65], [-10.5, -2.65]] },
    high: 5.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a flight that climbs 3.2 m on a run of 4.4
    // still to be placed: foes: 2
  },
  {
    id: 'nitre',
    kind: 'passage',
    at: [-34.9, -8, 15.5],
    shape: { kind: 'poly', points: [[-1.7, -9.1], [-2.3, 1.5], [-0.9, 9.1], [2.3, 9.1], [2.1, 1.5], [1.7, -9.1]] },
    high: 7,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at -3.2
    // still to be placed: a ramp that climbs 4.8 m on a run of 14
    // still to be placed: foes: 1
  },
  {
    id: 'elbow',
    kind: 'cave',
    at: [-17.5, -12, 16.75],
    shape: { kind: 'cave', points: [[-13.9, 11.75], [-6.5, 15.25], [5.5, 15.75], [12.5, 11.75], [14.1, 2.75], [12.3, -7.25], [12.1, -14.75], [7.5, -15.75], [-0.5, -12.25], [-9.5, -11.25], [-13.9, -3.25], [-14.1, 4.75]] },
    high: 7.6,
    roof: { kind: 'flat' }, // not said here: 2.4 m of rise
    skin,
    // still to be placed: a floor at -8
    // still to be placed: a ramp that climbs 4 m on a run of 9.2
  },
  {
    id: 'cellar_well',
    kind: 'shaft',
    at: [-2.5, -12, 30.4],
    shape: { kind: 'poly', points: [[-1.7, 2], [1.7, 2], [1.7, -2], [-1.7, -2]] },
    high: 14.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at -5
    // still to be placed: a floor at +0
    // still to be placed: a ladder of 7 m
    // still to be placed: a ladder of 5 m
  },
  {
    id: 'street_cellar',
    kind: 'passage',
    at: [-2.35, 0, 16],
    shape: { kind: 'poly', points: [[-1.45, 11], [1.45, 11], [1.45, -11], [-1.45, -11]] },
    high: 3.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [-16.25, 0, 16],
    shape: { kind: 'poly', points: [[-11.35, 11], [11.35, 11], [11.35, -11], [-11.35, -11]] },
    high: 3.9,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('doorway', null, { at: [0, 0], y: 0, wide: 1.8, high: 3 }), // a gap in the bank wall, two granite posts, no gate
  way('doorway', 'garden', { at: [-13.6, 0], y: 5, wide: 2, high: 3 }), // open
  way('garden', 'stairwell', { at: [-20.1, 3.6], y: 5.4, wide: 1.4, high: 2.7 }), // THE FRONT DOOR: flat under a broken fanlight, Ionic pilasters, pediment; unlocked
  way('stairwell', 'parlour', { at: [-17, 8], y: 5.4, wide: 1.3, high: 2.4 }), // flat; six-panel door, open
  way('stairwell', 'back_kitchen', { at: [-23.1, 13], y: 5.4, wide: 1.3, high: 2.4, kind: 'shortcut' }), // flat; six-panel door, a dresser fallen against it on the kitchen side (which side opens it: the book)
  way('stairwell', 'upstairs', { at: [-23.1, 8], y: 10.2, wide: 1.3, high: 2.3 }), // flat; open
  way('stairwell', 'bedroom', { at: [-17, 8], y: 10.2, wide: 1.3, high: 2.3, kind: 'shortcut' }), // flat; two bolts on the landing side rusted fast, the panel broken out from within (which side opens it: the book)
  way('stairwell', 'upper_landing', { at: [-20, 17], y: 10.2, wide: 1.4, high: 2.3 }), // flat; no leaf
  way('upper_landing', 'gable', { at: [-20, 17], y: 14.2, wide: 1.4, high: 2.3 }), // a hatch in the eaves, no leaf
  way('gable', 'bedroom', { at: [-9, 10], y: 14.2, wide: 2, high: 2, kind: 'drop' }), // boards gone between two joists
  way('gable', 'back_stair', { at: [-35.6, 11], y: 14.2, wide: 1.3, high: 2.3 }), // flat, low; batten door, open
  way('back_stair', 'back_kitchen', { at: [-35.6, 11], y: 5.4, wide: 1.3, high: 2.3 }), // flat; batten door, open
  way('back_kitchen', 'cellar_stair', { at: [-30, 15.6], y: 5.4, wide: 1.3, high: 2.4 }), // flat; a plank door, its lock drawn
  way('cellar_stair', 'bins', { at: [-39, 17.6], y: 0, wide: 1.4, high: 2.4 }), // flat, brick jambs
  way('bins', 'grave', { at: [-44, 25.2], y: 0, wide: 1.6, high: 2.2 }), // broken: the foundation fallen outward
  way('grave', 'nitre', { at: [-34.8, 25.5], y: -3.2, wide: 1.8, high: 2.2 }), // broken, between two roots
  way('nitre', 'elbow', { at: [-32, 8.5], y: -8, wide: 2.4, high: 2.8 }), // broken
  way('elbow', 'cellar_well', { at: [-4.8, 30.4], y: -12, wide: 1.6, high: 2.4 }), // slab: a stone of the well's lining fallen
  way('cellar_well', 'street_cellar', { at: [-2.3, 27.7], y: 0, wide: 1.4, high: 2.3 }), // flat; no leaf
  way('street_cellar', 'doorway', { at: [-2, 3.3], y: 0, wide: 1.4, high: 2.4, kind: 'shortcut' }), // THE STREET DOOR: thin boards, bolted within (which side opens it: the book)
  way('street_cellar', 'cellar', { at: [-4.35, 16], y: 0, wide: 1.8, high: 2.5 }), // flat; "the decrepit plank door", standing open; the mist
];
