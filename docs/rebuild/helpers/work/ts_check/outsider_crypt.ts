// The first draft of outsider_crypt, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/outsider_crypt.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'door',
    kind: 'court',
    at: [0, -5, 9],
    shape: { kind: 'poly', points: [[-2.2, 9], [2.2, 9], [2.6, 0], [1.4, -9], [-3, -9], [-2, 0]] },
    high: 6.6,
    roof: { kind: 'sky' },
    skin,
    decks: [
      flight([0, 6], [-0.6, -8.4], 0, -5, 3.6, { under: 'open', ramp: true }), // a sunk road, its ruts filled with leaves
    ],
  },
  {
    id: 'lane',
    kind: 'cave',
    at: [-1.9, -13, 39.9],
    shape: { kind: 'cave', points: [[3.1, 20.7], [3.9, 9.9], [2.5, -2.1], [0.3, -13.1], [-0.7, -20.3], [-5.1, -20.3], [-3.9, -12.1], [-1.5, -1.1], [-0.1, 9.9], [-1.3, 20.7]] },
    high: 9,
    roof: { kind: 'cave', rise: 1.4 }, // "roots and earth, following the road down 3.4 over it", 1.4 m of rise
    skin,
    decks: [
      flight([0.9, 20.4], [1.9, 8.9], -5, -7.4, 3.4, { under: 'open', ramp: true }),
      flight([1.9, 8.9], [0.4, -2.1], -7.4, -9.8, 3.4, { under: 'open', ramp: true }),
      flight([0.4, -2.1], [-2.7, -19.1], -9.8, -13, 3.4, { under: 'open', ramp: true }),
    ],
  },
  {
    id: 'bones',
    kind: 'hall',
    at: [-6, -13, 68],
    shape: { kind: 'rect', wide: 15, long: 13, cut: 2 },
    high: 3.2,
    roof: { kind: 'groin', bays: [2, 2], rise: 1.2 }, // "rough groin vault", 1.2 m of rise
    skin,
    // still to be placed: 2 `exham_troglodyte`, cracking what lies there for the marrow
  },
  {
    id: 'catacomb',
    kind: 'passage',
    at: [-25.8, -13, 58.9],
    shape: { kind: 'poly', points: [[11.2, -10.1], [1.8, -7.1], [-5.7, 1.9], [-7.4, 12.9], [-4.2, 12.9], [-2.8, 3.5], [3.4, -4.1], [11.2, -7.1]] },
    high: 2.4,
    roof: { kind: 'barrel', rise: 0.6 }, // "low barrel", 0.6 m of rise
    skin,
  },
  {
    id: 'niches',
    kind: 'hall',
    at: [-39, -13, 38],
    shape: { kind: 'rect', wide: 9, long: 14 },
    high: 3.2,
    roof: { kind: 'slabs' }, // "slabs on corbels", 1 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, on the shelves with the rest until one is between them
  },
  {
    id: 'shaft',
    kind: 'shaft',
    at: [-39, -25, 25.6],
    shape: { kind: 'round', r: 2.6 },
    high: 14.4,
    roof: { kind: 'cave', rise: 0.8 }, // "roots", 0.8 m of rise
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[2.6, 0], [2.4, -0.99], [1.84, -1.84], [0.99, -2.4], [0, -2.6], [-0.99, -2.4], [-1.84, -1.84], [-2.4, -0.99], [-2.6, 0]] }, y: -13 }, // the lip
      { kind: 'ladder', at: [0, 2.2], face: 6, y0: -13, y1: -25, look: 'holds' }, //
    ],
  },
  {
    id: 'wood',
    kind: 'cave',
    at: [-25.6, -41, 53.7],
    shape: { kind: 'cave', points: [[-32.4, 17.7], [-20.4, 23.2], [-8.4, 24.1], [5.6, 26.7], [19.6, 23.7], [31.6, 20.7], [36.6, 11.7], [36.6, -22.8], [-35.4, -22.8], [-38.4, -6.3], [-37.4, 7.7]] },
    high: 22,
    roof: { kind: 'night' }, // "the under side of the earth, never seen", 3.5 m of rise
    skin,
    // still to be placed: 2 `exham_troglodyte`, under the great tree, looking up
    // still to be placed: 1 `rat_swarm`, that makes no sound, along the moat
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-14.5, 23.9], [-12.3, 23.9], [-10.4, 14.7], [-12.8, 14.7]] }, y: -25 }, // a bough as broad as a cart
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-8.4, 12.2], [-8.46, 12.79], [-8.63, 13.35], [-8.91, 13.87], [-9.28, 14.32], [-9.73, 14.69], [-10.25, 14.97], [-10.81, 15.14], [-11.4, 15.2], [-11.98, 15.14], [-12.55, 14.97], [-13.07, 14.69], [-13.52, 14.32], [-13.89, 13.87], [-14.17, 13.35], [-14.34, 12.79], [-14.4, 12.2], [-14.34, 11.62], [-14.17, 11.05], [-13.89, 10.53], [-13.52, 10.08], [-13.07, 9.71], [-12.55, 9.43], [-11.98, 9.26], [-11.4, 9.2], [-10.81, 9.26], [-10.25, 9.43], [-9.73, 9.71], [-9.28, 10.08], [-8.91, 10.53], [-8.63, 11.05], [-8.46, 11.62]] }, y: -25 }, // the crown of the bole
      { kind: 'ladder', at: [-9.6, 10.3], face: 356, y0: -25, y1: -33.5, look: 'rope' }, // (it faces the nearest wall, 13.7 m off: see the book)
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-8.5, 12.2], [-8.56, 12.77], [-8.72, 13.31], [-8.99, 13.81], [-9.35, 14.25], [-9.79, 14.61], [-10.29, 14.88], [-10.83, 15.04], [-11.4, 15.1], [-11.97, 15.04], [-12.51, 14.88], [-13.01, 14.61], [-13.45, 14.25], [-13.81, 13.81], [-14.08, 13.31], [-14.24, 12.77], [-14.3, 12.2], [-14.24, 11.63], [-14.08, 11.09], [-13.81, 10.59], [-13.45, 10.15], [-13.01, 9.79], [-12.51, 9.52], [-11.97, 9.36], [-11.4, 9.3], [-10.83, 9.36], [-10.29, 9.52], [-9.79, 9.79], [-9.35, 10.15], [-8.99, 10.59], [-8.72, 11.09], [-8.56, 11.63]] }, y: -33.5 }, // a burr
      { kind: 'ladder', at: [-13.4, 10.5], face: 356, y0: -33.5, y1: -41, look: 'rope' }, // (it faces the nearest wall, 13.2 m off: see the book)
      slab(0.5, -22.9, 3.7, -15.3, -41), // the bridge, one flat arch
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-35.4, -15.8], [29.6, -15.8], [29.6, 11.7], [36.6, 11.7], [36.6, -22.8], [-35.4, -22.8]] } }, // pit
    ],
  },
  {
    id: 'hangings',
    kind: 'hall',
    at: [-23.5, -41, 90],
    shape: { kind: 'rect', wide: 27, long: 20 },
    high: 9,
    roof: { kind: 'groin', bays: [4, 3], rise: 3, pointed: true }, // "pointed groin vault, three bays by two", 3 m of rise
    skin,
    // still to be placed: 1 `rat_swarm`, noiseless, in the fallen cloth
  },
  {
    id: 'black_arch',
    kind: 'passage',
    at: [-6, -41, 90],
    shape: { kind: 'rect', wide: 5, long: 9 },
    high: 5,
    roof: { kind: 'barrel', rise: 1 }, // "barrel vault", 1 m of rise
    skin,
  },
  {
    id: 'nave',
    kind: 'hall',
    at: [12, -41, 90],
    shape: { kind: 'rect', wide: 28, long: 20 },
    high: 10,
    roof: { kind: 'groin', bays: [4, 3], rise: 4, pointed: true }, // "pointed groin vault, three bays by two", 4 m of rise
    skin,
    // still to be placed: 1 `reanimated_corpse`, standing before the empty frame
    // still to be placed: 1 `rat_swarm`, along the foot of the wall
  },
  {
    id: 'crypt_stair',
    kind: 'stair',
    at: [28.3, -48.5, 90.8],
    shape: { kind: 'poly', points: [[-1.1, 7.2], [1.1, 7.2], [1.1, -7.2], [-1.1, -7.2]] },
    high: 9.9,
    roof: { kind: 'slant', low: 9.9, toward: 'v+' }, // "sloping vault"
    skin,
    decks: [
      flight([0, 5.8], [0, -4.2], -41, -48.5, 2, { under: 'open' }),
    ],
  },
  {
    id: 'undercrypt',
    kind: 'hall',
    at: [15.6, -48.5, 92],
    shape: { kind: 'rect', wide: 20, long: 12 },
    high: 3.2,
    roof: { kind: 'groin', bays: [3, 2], rise: 1.4 }, // "heavy groin vault on short round piers", 1.4 m of rise
    skin,
    // still to be placed: 2 `reanimated_corpse`, among the heaps by the far wall
  },
  {
    id: 'library',
    kind: 'hall',
    at: [21, -41, 60],
    shape: { kind: 'rect', wide: 14, long: 34 },
    high: 9,
    roof: { kind: 'barrel', rise: 2 }, // "barrel vault", 2 m of rise
    skin,
    decks: [
      { kind: 'ring', inner: 2, y: -36.6 }, // an oak gallery, gaps in its rail
      flight([-5.4, 11.6], [-5.4, 5.6], -41, -36.6, 1.4, { under: 'open' }), // along the west wall
    ],
  },
  {
    id: 'rise',
    kind: 'shaft',
    at: [21, -41, 33.5],
    shape: { kind: 'round', r: 6 },
    high: 36.2,
    roof: { kind: 'slabs' }, // "the slab"
    skin,
    // still to be placed: 1 `rat_swarm`, on the landing where the stairs cease
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 3.6, r1: 5.8, y0: -41, y1: -23, from: 190, sweep: 400 }, // against the wall, worn, with no rail
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-3, -5.2], [-4.99, -3.33], [-5.95, -0.78], [-5.68, 1.93], [-4.24, 4.24], [-1.93, 5.68], [0.78, 5.95], [3.33, 4.99], [5.2, 3], [2.94, 1.7], [1.89, 2.83], [0.44, 3.37], [-1.09, 3.22], [-2.4, 2.4], [-3.22, 1.09], [-3.37, -0.44], [-2.83, -1.89], [-1.7, -2.94]] }, y: -23 }, // where the stairs cease
      { kind: 'ladder', at: [2.8, 4.9], face: 28, y0: -23, y1: -12, look: 'holds' }, //
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[1.04, 5.91], [2.3, 5.54], [3.44, 4.91], [4.42, 4.05], [5.2, 3], [5.72, 1.8], [5.98, 0.52], [5.95, -0.78], [5.64, -2.05], [3.57, -1.3], [3.77, -0.5], [3.79, 0.33], [3.62, 1.14], [3.29, 1.9], [2.8, 2.57], [2.18, 3.11], [1.45, 3.51], [0.66, 3.74]] }, y: -12 }, // a ledge one stone broad and three deep
      { kind: 'ladder', at: [3.9, 1.5], face: 73, y0: -12, y1: -4.9, look: 'holds' }, // (it faces the nearest wall, 1.8 m off: see the book)
    ],
  },
  {
    id: 'tomb',
    kind: 'hall',
    at: [21, -3.2, 33.5],
    shape: { kind: 'round', r: 8.2 },
    high: 2.8,
    roof: { kind: 'dome', rise: 1.2 }, // "shallow stone dome, dark", 1.2 m of rise
    skin,
  },
  {
    id: 'moon_steps',
    kind: 'stair',
    at: [7.9, -3.2, 33.5],
    shape: { kind: 'poly', points: [[-3.7, 1.3], [3.8, 1.3], [3.8, -1.3], [-3.7, -1.3]] },
    high: 5.7,
    roof: { kind: 'slant', low: 5.7, toward: 'v+' }, // "sloping, open at its upper end"
    skin,
    decks: [
      flight([2.7, 0], [-2.3, 0], -3.2, 0, 2.2, { under: 'open' }),
      slab(-3.7, -1.3, -2.2, 1.3, 0), // the head of the steps
    ],
  },
  {
    id: 'churchyard',
    kind: 'court',
    at: [-16.3, 0, 33],
    shape: { kind: 'poly', points: [[19.5, 11], [19.5, -17], [4.3, -20], [-21.7, -18], [-22.7, -3], [-19.7, 11], [0.8, 12.5], [1.8, 32.2], [11.9, 32.2], [11.5, 13]] },
    high: 4,
    roof: { kind: 'sky' },
    skin,
    // still to be placed: 2 `reanimated_corpse`, one half out of its ground, one at the arch
  },
  {
    id: 'park',
    kind: 'court',
    at: [-0.4, 0, 66.2],
    shape: { kind: 'poly', points: [[-38.6, 11.2], [-11.6, 9.7], [4.4, 12.2], [34.4, 10.2], [39.4, 2.2], [39.4, -10.6], [-38.6, -10.6]] },
    high: 12,
    roof: { kind: 'sky' },
    skin,
  },
  {
    id: 'gallery',
    kind: 'hall',
    at: [-23.5, 0.4, 90],
    shape: { kind: 'rect', wide: 27, long: 20 },
    high: 7.4,
    roof: { kind: 'flat' }, // "coved plaster ceiling", 1.6 m of rise
    skin,
    // still to be placed: 1 `exham_troglodyte`, at the spilled supper
    decks: [
      slab(-13.5, -10, 1.5, -6.6, 4.6), // the musicians' loft
      flight([3.1, -8.6], [8.5, -8.6], 4.6, 0.4, 1.6, { under: 'open' }),
    ],
  },
  {
    id: 'cloister',
    kind: 'passage',
    at: [-23.5, 0.4, 104.6],
    shape: { kind: 'rect', wide: 27, long: 5.4 },
    high: 4.2,
    roof: { kind: 'flat' }, // "glass and iron", 1 m of rise
    skin,
    // still to be placed: 1 `being_from_beyond`, that only a failing mind sees
  },
  {
    id: 'antechamber',
    kind: 'passage',
    at: [-6, 0.4, 90],
    shape: { kind: 'rect', wide: 5, long: 9 },
    high: 5,
    roof: { kind: 'barrel', rise: 1 }, // "gilt barrel vault", 1 m of rise
    skin,
  },
  {
    id: 'mirror',
    kind: 'hall',
    at: [12, 0.4, 90],
    shape: { kind: 'rect', wide: 28, long: 20 },
    high: 8.4,
    roof: { kind: 'flat' }, // "coved ceiling with a painted oval", 3.6 m of rise
    skin,
    // still to be placed: boss the_outsider
    ring: { at: [-0.6, 0], r: 9.4 },
  },
  {
    id: 'climb',
    kind: 'stair',
    at: [-6, -13, 82.2],
    shape: { kind: 'round', r: 2.3 },
    high: 16.2,
    roof: { kind: 'flat' }, // "plaster", 0.4 m of rise
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 0.3, r1: 2.2, y0: -13, y1: 0.4, from: 0, sweep: 1620 },
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('door', null, { at: [0, 0], y: 0, wide: 3.4, high: 3.6, head: 'slab' }), // two uprights and a slab, older than the road
  way('door', 'lane', { at: [-0.9, 18.6], y: -5, wide: 3, high: 3.4, head: 'broken' }), // where the roots close over
  way('lane', 'bones', { at: [-5, 60.9], y: -13, wide: 2.4, high: 3, head: 'segment' }), // a broken wall: the road ran on, the crypt was dug across it
  way('bones', 'catacomb', { at: [-14.1, 67.6], y: -13, wide: 2, high: 2.4, head: 'round' }), // an arch with its last voussoirs held up by thigh-bones
  way('catacomb', 'niches', { at: [-33.9, 44], y: -13, wide: 1.8, high: 2.3, head: 'slab' }), // under a slab one could touch: slate berths beyond, and a grey smear
  way('niches', 'shaft', { at: [-39, 29.6], y: -13, wide: 1.8, high: 2.4, head: 'broken' }), // the back of the last shelf, fallen through
  way('shaft', 'wood', { at: [-39, 28.9], y: -25, wide: 2, high: 2.8, head: 'broken' }), // out among the roots, on to the bough
  way('wood', 'hangings', { at: [-23.5, 78.2], y: -41, wide: 3.2, high: 4.4, head: 'pointed' }), // two leaves of black oak, one fallen on the bridge; the gate of the first castle
  way('hangings', 'black_arch', { at: [-9.2, 90], y: -41, wide: 3.6, high: 4.6, head: 'round' }), // a gap where the brown cloth has rotted from its rings
  way('black_arch', 'nave', { at: [-2.7, 90], y: -41, wide: 4, high: 5.4, head: 'round' }), // the great arch, plain and black
  way('nave', 'crypt_stair', { at: [26.6, 85], y: -41, wide: 1.8, high: 2.5, head: 'pointed' }), // in the corner behind the table, cold air at the ankles
  way('crypt_stair', 'undercrypt', { at: [26.4, 96.8], y: -48.5, wide: 1.8, high: 2.4, head: 'round' }), // at the stair's foot
  way('nave', 'library', { at: [20, 78.5], y: -41, wide: 2.4, high: 3.4, head: 'pointed' }), // rows of books closing to a point
  way('library', 'rise', { at: [21, 41.2], y: -41, wide: 1.8, high: 2.8, head: 'pointed' }), // the tower's foot
  way('rise', 'tomb', { at: [24.9, 32], y: -3.2, wide: 1.2, high: 2.2, kind: 'hatch' }), // the slab trap-door, pushed up with the head and falling shut; through the floor above
  way('tomb', 'moon_steps', { at: [12.2, 33.5], y: -3.2, wide: 1.8, high: 2.6 }), // a portal of stone, rough with strange chiselling, burst inward; a bar of moonlight round it, then seventeen steps
  way('moon_steps', 'churchyard', { at: [3.7, 33.5], y: 0, wide: 1.8, high: 2.6 }), // the ornate grating of iron, ajar; at the head of the steps
  way('churchyard', 'door', { at: [-3.2, 2.6], y: 0, wide: 1.4, high: 2.5, kind: 'shortcut' }), // an iron wicket, chained on the yard's side; **way back 1**: by the entrance (which side opens it: the book)
  way('churchyard', 'park', { at: [-20, 54], y: 0, wide: 3, high: 4.2, head: 'pointed' }), // "under an arch out of that region of slabs and columns"
  way('park', 'gallery', { at: [-20, 78.4], y: 0.4, wide: 2.2, high: 3.6 }), // the low window, its sashes thrown up
  way('gallery', 'cloister', { at: [-30, 101], y: 0.4, wide: 2.4, high: 3.2 }), // glass doors, one broken
  way('gallery', 'antechamber', { at: [-9.2, 90], y: 0.4, wide: 3.6, high: 4.6, head: 'round' }), // between two gold hangings, the black arch's own place and size
  way('antechamber', 'mirror', { at: [-2.7, 90], y: 0.4, wide: 4, high: 5.4, head: 'round' }), // the mist; the golden arch, the same as the black one under it
  way('antechamber', 'climb', { at: [-6, 85], y: 0.4, wide: 1.2, high: 2.3 }), // a servants' door in the panelling
  way('climb', 'bones', { at: [-6, 77.2], y: -13, wide: 1.4, high: 2.4, head: 'round', kind: 'shortcut' }), // an old plank door barred on the stair; **way back 2**: to the crypt's first room (which side opens it: the book)
  way('hangings', 'wood', { at: [-33, 78.2], y: -36.5, wide: 1.4, high: 4, head: 'pointed', kind: 'window' }), // a window with a candle in it
  way('hangings', 'wood', { at: [-14, 78.2], y: -36.5, wide: 1.4, high: 4, head: 'pointed', kind: 'window' }), // a window with a candle in it
  way('library', 'wood', { at: [12.5, 52], y: -35, wide: 1.2, high: 3.4, head: 'pointed', kind: 'window' }), // a window with two candles in it
  way('library', 'wood', { at: [12.5, 68], y: -35, wide: 1.2, high: 3.4, head: 'pointed', kind: 'window' }), // a dark window
  way('gallery', 'park', { at: [-31, 78.4], y: 1.2, wide: 2, high: 5, head: 'round', kind: 'window' }), // lit
  way('gallery', 'park', { at: [-14, 78.4], y: 1.2, wide: 2, high: 5, head: 'round', kind: 'window' }), // lit
  way('mirror', 'park', { at: [3, 78.4], y: 2.4, wide: 2, high: 5, head: 'round', kind: 'window' }), // lit
  way('mirror', 'park', { at: [12, 78.4], y: 2.4, wide: 2, high: 5, head: 'round', kind: 'window' }), // lit
  way('mirror', 'park', { at: [21, 78.4], y: 2.4, wide: 2, high: 5, head: 'round', kind: 'window' }), // lit
];
