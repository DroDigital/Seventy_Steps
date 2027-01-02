// The first draft of waite_house, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/waite_house.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'stoop',
    kind: 'passage',
    at: [0, 0, -2.1],
    shape: { kind: 'poly', points: [[-3, 2.1], [3, 2.1], [3, -2.1], [-3, -2.1]] },
    high: 3.8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'hall',
    kind: 'passage',
    at: [0, 0, -16.45],
    shape: { kind: 'poly', points: [[-2.2, 11.05], [2.2, 11.05], [2.2, -11.05], [-2.2, -11.05]] },
    high: 4.2,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'parlour',
    kind: 'hall',
    at: [8.9, 0, -15.25],
    shape: { kind: 'poly', points: [[-4.7, -12.25], [5.5, -12.25], [5.5, 12.25], [-5.5, 12.25], [-5.5, -9.85], [-4.7, -9.85]] },
    high: 4.2,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 2
  },
  {
    id: 'library',
    kind: 'hall',
    at: [-8.9, 0, -15.25],
    shape: { kind: 'poly', points: [[4.7, -12.25], [-5.5, -12.25], [-5.5, 12.25], [5.5, 12.25], [5.5, -9.85], [4.7, -9.85]] },
    high: 4.2,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'laboratory',
    kind: 'hall',
    at: [-21.3, 0, -12.5],
    shape: { kind: 'poly', points: [[-5.7, 6.5], [5.7, 6.5], [5.7, -6.5], [-5.7, -6.5]] },
    high: 3.8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'kitchen',
    kind: 'hall',
    at: [14.7, 0, -36.2],
    shape: { kind: 'poly', points: [[-6.3, 6.8], [6.3, 6.8], [6.3, -6.8], [-6.3, -6.8]] },
    high: 3.6,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'cellar_stair',
    kind: 'stair',
    at: [-11.1, -5.2, -33.7],
    shape: { kind: 'poly', points: [[-2.9, 4.9], [2.9, 4.9], [2.9, -4.9], [-2.9, -4.9]] },
    high: 8.6,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a flight that climbs 5.2 m on a run of 7.2
  },
  {
    id: 'cellar',
    kind: 'hall',
    at: [-23.2, -5.2, -36],
    shape: { kind: 'poly', points: [[-7.8, 9], [7.8, 9], [7.8, -9], [-7.8, -9]] },
    high: 2.4,
    roof: { kind: 'flat' }, // not said here: 1.2 m of rise
    skin,
    // still to be placed: foes: 2
  },
  {
    id: 'farther_cellar',
    kind: 'hall',
    at: [-24.5, -5.2, -52.7],
    shape: { kind: 'poly', points: [[-6.5, 6.3], [6.5, 6.3], [6.5, -6.3], [-6.5, -6.3]] },
    high: 2.8,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'angles',
    kind: 'stair',
    at: [-24.5, -18, -67.4],
    shape: { kind: 'poly', points: [[-6.5, 7], [6.5, 7], [6.5, -7], [-6.5, -7]] },
    high: 15.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at -5.2
    // still to be placed: a ramp that climbs 2.134 m on a run of 6.6
    // still to be placed: a ramp that climbs 2.134 m on a run of 6.6
    // still to be placed: a ramp that climbs 2.134 m on a run of 6.6
    // still to be placed: a ramp that climbs 2.134 m on a run of 6.6
    // still to be placed: a ramp that climbs 2.134 m on a run of 6.6
    // still to be placed: a ramp that climbs 2.134 m on a run of 6.6
  },
  {
    id: 'ruin',
    kind: 'court',
    at: [-34.2, -18, -96],
    shape: { kind: 'poly', points: [[-11.8, -16], [2.2, -20], [20.2, -19], [21.8, -6], [21.8, 12], [4.2, 20], [-15.8, 12], [-21.8, -4]] },
    high: 14,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 2
  },
  {
    id: 'vast_stair',
    kind: 'stair',
    at: [-4, -40.6, -76.7],
    shape: { kind: 'poly', points: [[-6.6, 33.3], [6.6, 33.3], [6.6, -33.3], [-6.6, -33.3]] },
    high: 36.6,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at -18
    // still to be placed: a floor at -25.5
    // still to be placed: a floor at -33.1
    // still to be placed: a flight that climbs 7.5 m on a run of 12.6
    // still to be placed: a flight that climbs 7.6 m on a run of 12.6
    // still to be placed: a flight that climbs 7.5 m on a run of 12.6
    // still to be placed: foes: 1
  },
  {
    id: 'pit',
    kind: 'hall',
    at: [-4, -46, -18],
    shape: { kind: 'poly', points: [[24, 0], [23.54, -4.68], [22.17, -9.18], [19.95, -13.33], [16.97, -16.97], [13.33, -19.95], [9.18, -22.17], [4.68, -23.54], [0, -24], [-4.68, -23.54], [-9.18, -22.17], [-13.33, -19.95], [-16.97, -16.97], [-19.95, -13.33], [-22.17, -9.18], [-23.54, -4.68], [-24, 0], [-23.54, 4.68], [-22.17, 9.18], [-19.95, 13.33], [-16.97, 16.97], [-13.33, 19.95], [-9.18, 22.17], [-4.68, 23.54], [0, 24], [4.68, 23.54], [9.18, 22.17], [13.33, 19.95], [16.97, 16.97], [19.95, 13.33], [22.17, 9.18], [23.54, 4.68]] },
    high: 18,
    roof: { kind: 'flat' }, // not said here: 8 m of rise
    skin,
    // still to be placed: a floor at -40.6
    // still to be placed: a flight that climbs 5.4 m on a run of 8.6
    // still to be placed: foes: 2
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[4.5, -3], [4.35, -4.16], [3.9, -5.25], [3.18, -6.18], [2.25, -6.9], [1.17, -7.35], [0, -7.5], [-1.17, -7.35], [-2.25, -6.9], [-3.18, -6.18], [-3.9, -5.25], [-4.35, -4.16], [-4.5, -3], [-4.35, -1.84], [-3.9, -0.75], [-3.18, 0.18], [-2.25, 0.9], [-1.17, 1.35], [0, 1.5], [1.17, 1.35], [2.25, 0.9], [3.18, 0.18], [3.9, -0.75], [4.35, -1.84]] } }, // pit
    ],
  },
  {
    id: 'robing',
    kind: 'hall',
    at: [17.3, -46, -42],
    shape: { kind: 'poly', points: [[-3.7, 6], [3.7, 6], [3.7, -6], [-3.7, -6]] },
    high: 4.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'servants_stair',
    kind: 'stair',
    at: [26, -46, -38],
    shape: { kind: 'poly', points: [[3.6, 0], [3.48, -0.93], [3.12, -1.8], [2.55, -2.55], [1.8, -3.12], [0.93, -3.48], [0, -3.6], [-0.93, -3.48], [-1.8, -3.12], [-2.55, -2.55], [-3.12, -1.8], [-3.48, -0.93], [-3.6, 0], [-3.48, 0.93], [-3.12, 1.8], [-2.55, 2.55], [-1.8, 3.12], [-0.93, 3.48], [0, 3.6], [0.93, 3.48], [1.8, 3.12], [2.55, 2.55], [3.12, 1.8], [3.48, 0.93]] },
    high: 61,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: a floor at +0
    // still to be placed: a floor at +6.2
    // still to be placed: a floor at +11.4
    // still to be placed: a flight that climbs 6.4 m on a run of 9
    // still to be placed: foes: 1
  },
  {
    id: 'servant_hall',
    kind: 'hall',
    at: [23.5, 6.2, -49.1],
    shape: { kind: 'poly', points: [[-6.1, 5.9], [6.1, 5.9], [6.1, -5.9], [-6.1, -5.9]] },
    high: 3.2,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'padded_attic',
    kind: 'hall',
    at: [23.5, 11.4, -49.1],
    shape: { kind: 'poly', points: [[-6.1, 5.9], [6.1, 5.9], [6.1, -5.9], [-6.1, -5.9]] },
    high: 2.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'dressing_room',
    kind: 'hall',
    at: [11.8, 6.2, -49.7],
    shape: { kind: 'poly', points: [[-4.2, 5.3], [4.2, 5.3], [4.2, -5.3], [-4.2, -5.3]] },
    high: 3.4,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
    // still to be placed: foes: 1
  },
  {
    id: 'landing',
    kind: 'hall',
    at: [0.1, 6.2, -49.7],
    shape: { kind: 'poly', points: [[-6.1, 5.3], [6.1, 5.3], [6.1, -5.3], [-6.1, -5.3]] },
    high: 3.6,
    roof: { kind: 'flat' }, // not said here: 0 m of rise
    skin,
  },
  {
    id: 'stairs',
    kind: 'stair',
    at: [0, 0, -36],
    shape: { kind: 'poly', points: [[6.8, 0], [6.67, -1.33], [6.28, -2.6], [5.65, -3.78], [4.81, -4.81], [3.78, -5.65], [2.6, -6.28], [1.33, -6.67], [0, -6.8], [-1.33, -6.67], [-2.6, -6.28], [-3.78, -5.65], [-4.81, -4.81], [-5.65, -3.78], [-6.28, -2.6], [-6.67, -1.33], [-6.8, 0], [-6.67, 1.33], [-6.28, 2.6], [-5.65, 3.78], [-4.81, 4.81], [-3.78, 5.65], [-2.6, 6.28], [-1.33, 6.67], [0, 6.8], [1.33, 6.67], [2.6, 6.28], [3.78, 5.65], [4.81, 4.81], [5.65, 3.78], [6.28, 2.6], [6.67, 1.33]] },
    high: 16,
    roof: { kind: 'flat' }, // not said here: 4 m of rise
    skin,
    // still to be placed: a floor at +6.2
    // still to be placed: a flight that climbs 6.2 m on a run of 10.4
  },
  {
    id: 'study',
    kind: 'hall',
    at: [0, 6.2, -15.25],
    shape: { kind: 'poly', points: [[-13, 12.25], [13, 12.25], [13, -12.25], [-13, -12.25]] },
    high: 4.6,
    roof: { kind: 'flat' }, // not said here: 1.6 m of rise
    skin,
  },
];

export const ways: readonly WayDef[] = [
  way('stoop', null, { at: [0, 0], y: 0, wide: 1.8, high: 2.8 }), // flat under a fanlight; the front door, a six-panel leaf, unlatched
  way('stoop', 'hall', { at: [0, -4.8], y: 0, wide: 1.8, high: 2.8 }), // segment head, side lights; inner door open
  way('hall', 'parlour', { at: [2.8, -14], y: 0, wide: 1.4, high: 2.6 }), // flat, carved architrave; open
  way('hall', 'library', { at: [-2.8, -20], y: 0, wide: 1.4, high: 2.6 }), // flat, carved architrave; the lock is on the hall side, the key in it
  way('library', 'laboratory', { at: [-15, -12], y: 0, wide: 1.3, high: 2.4 }), // hidden (Insight 7): one press of the shelves
  way('hall', 'stairs', { at: [0, -28.4], y: 0, wide: 2.4, high: 3, kind: 'shortcut' }), // elliptical head; THE GRILLE: wrought iron, seen through, bolted on the stair side (which side opens it: the book)
  way('parlour', 'kitchen', { at: [11.4, -28.4], y: 0, wide: 1.3, high: 2.4 }), // flat; a baize door
  way('library', 'cellar_stair', { at: [-11, -28.2], y: 0, wide: 1.2, high: 2.4 }), // flat; a jib door of false book-backs, ajar
  way('kitchen', 'servants_stair', { at: [21.7, -38], y: 0, wide: 1.2, high: 2.3, kind: 'shortcut' }), // flat; a narrow door bolted on the stair side (which side opens it: the book)
  way('cellar_stair', 'cellar', { at: [-14.7, -37.5], y: -5.2, wide: 1.4, high: 2.3 }), // flat, brick
  way('cellar', 'farther_cellar', { at: [-24, -45.7], y: -5.2, wide: 1.4, high: 2.3 }), // segment arch; a board door, its hasp prised off
  way('farther_cellar', 'angles', { at: [-21, -59.7], y: -5.2, wide: 1.4, high: 2.3 }), // trapezoid: a dressed stone doorway in a brick wall
  way('angles', 'ruin', { at: [-22, -75.6], y: -18, wide: 1.6, high: 2.6 }), // trapezoid
  way('ruin', 'vast_stair', { at: [-11.5, -104], y: -18, wide: 6, high: 8 }), // trapezoid, a lintel of one stone nine metres long
  way('vast_stair', 'pit', { at: [-4, -42.7], y: -40.6, wide: 5, high: 7 }), // trapezoid; opens on the rim gallery
  way('pit', 'robing', { at: [13.2, -36.4], y: -46, wide: 1.6, high: 2.6 }), // flat, under the gallery
  way('robing', 'servants_stair', { at: [21.7, -38], y: -46, wide: 1.3, high: 2.3 }), // flat; an ordinary four-panel house door, painted, its china knob whole
  way('servants_stair', 'servant_hall', { at: [26, -42.4], y: 6.2, wide: 1.2, high: 2.3 }), // flat; open
  way('servants_stair', 'padded_attic', { at: [26, -42.4], y: 11.4, wide: 1.2, high: 2.2 }), // flat; a door with three bolts outside, all drawn
  way('servant_hall', 'dressing_room', { at: [16.7, -50], y: 6.2, wide: 1.3, high: 2.3 }), // flat; open
  way('dressing_room', 'landing', { at: [6.9, -50], y: 6.2, wide: 1.3, high: 2.4 }), // flat; open
  way('landing', 'stairs', { at: [0, -43.6], y: 6.2, wide: 1.8, high: 2.8 }), // elliptical head; on the gallery
  way('stairs', 'study', { at: [0, -28.3], y: 6.2, wide: 2.4, high: 3.2 }), // elliptical head, two leaves folded back; the mist
];
