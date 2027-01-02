// The first draft of martins_beach_horror, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/martins_beach_horror.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'porch',
    kind: 'hall',
    at: [0, 0, -5.6],
    shape: { kind: 'rect', wide: 18, long: 10 },
    high: 5.2,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'omnibus_station', at: [5, -0.2] }, // the hotel's omnibus, shafts down
    ],
  },
  {
    id: 'undercroft',
    kind: 'hall',
    at: [-2, 0, -17.6],
    shape: { kind: 'rect', wide: 20, long: 11 },
    high: 4.6,
    roof: { kind: 'groin', bays: [3, 2], rise: 0.8 }, // its bays are my guess
    skin,
    foes: [
      { id: 'innsmouth_hybrid', at: [-6.6, 1] }, // in a porter's cap, setting a trunk from one pile on the other; when he has done he sets it back
    ],
    set: [
      { id: 'trunk_steamer_a', at: [-8, 2.4] }, // a wall of trunks: three stacks of these and crates; the season left without them
      { id: 'luggage_cart', at: [5.4, -2.6] }, // 
    ],
  },
  {
    id: 'lift_shaft',
    kind: 'shaft',
    at: [2, 0, -27],
    shape: { kind: 'rect', wide: 5, long: 5 },
    high: 21.5,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'lift', id: 'lift_shaft_lift', at: [0, 0], shape: { kind: 'round', r: 1.5 }, stops: [0, 12, 17], look: 'cage' },
      slab(-2.4, 1.5, 2.4, 2.45, 12), // a sill
      slab(-2.4, 1.5, 2.4, 2.45, 17), // a sill
    ],
    set: [
      { id: 'lift_cage', at: [0, 0] }, // the car
    ],
  },
  {
    id: 'lobby',
    kind: 'hall',
    at: [0, 12, -38.3],
    shape: { kind: 'rect', wide: 24, long: 15 },
    high: 10,
    roof: { kind: 'beams' },
    skin,
    decks: [
      { kind: 'ring', inner: 2.6, y: 17 }, // the gallery
      flight([-1.2, 0], [-9.4, 0], 12, 17, 3.4, { under: 'open' }), // the grand stair
    ],
    foes: [
      { id: 'innsmouth_hybrid', at: [8.8, -3.9] }, // behind the desk, turning the leaves of the register with a wet thumb; it looks up only when the lift's gate has been opened
    ],
    set: [
      { id: 'reception_desk', at: [8.6, -2.3] }, // against the east wall
      { id: 'palm_jardiniere', at: [-6.4, 5.7] }, // one of six
    ],
  },
  {
    id: 'ballroom',
    kind: 'hall',
    at: [25.5, 12, -38.3],
    shape: { kind: 'rect', wide: 24, long: 15 },
    high: 8,
    roof: { kind: 'barrel', rise: 2, across: true },
    skin,
    decks: [
      slab(-11.9, -7.4, -9.1, 7.4, 17), // the gallery over the doors
      flight([-9.1, -5.9], [-0.9, -5.9], 17, 12, 2.8, { under: 'open' }), // its stair
      slab(7.1, -3.4, 11.9, 7.3, 12.7), // the orchestra's stand
      flight([6.1, 0], [7.1, 0], 12, 12.7, 4, { under: 'solid' }),
    ],
    foes: [
      { id: 'innsmouth_hybrid', at: [-4.5, 2.3] }, // in evening clothes that were not made for it, facing the sea windows, swaying backward and forward
      { id: 'innsmouth_hybrid', at: [-0.5, -1.9] }, // the same, a step behind
      { id: 'innsmouth_hybrid', at: [3.1, 2.7] }, // the same; when one is struck the others go on swaying for a breath, then turn together
    ],
    set: [
      { id: 'piano_grand', at: [9.7, -2.3], y: 12.7 }, // 
      { id: 'ballroom_chandelier', at: [0, 0] }, // over the middle, from the vault
    ],
  },
  {
    id: 'veranda',
    kind: 'hall',
    at: [9, 12, -50],
    shape: { kind: 'rect', wide: 58, long: 6 },
    high: 5,
    roof: { kind: 'beams' },
    skin,
    set: [
      { id: 'rocking_chair_veranda', at: [-15, -1.6] }, // nineteen in a row, all turned to the sea
    ],
  },
  {
    id: 'cliff_steps',
    kind: 'court',
    at: [31, 0, -67.2],
    shape: { kind: 'rect', wide: 4.8, long: 25.4 },
    high: 16,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-2.4, -12.7, 2.4, -10.2, 12, { under: 'solid' }), // the head
      flight([0, -10.2], [0, -1.6], 12, 6, 4.7, { under: 'solid' }), // the upper steps
      slab(-2.4, -1.6, 2.4, 1, 6, { under: 'solid' }), // the turnstile landing
      flight([0, 1], [0, 9.6], 6, 0, 4.7, { under: 'solid' }), // the lower steps
    ],
  },
  {
    id: 'sands',
    kind: 'court',
    at: [4, 0, -75],
    shape: { kind: 'poly', points: [[-23, -18], [-12, -19.6], [4, -18.6], [16, -19.4], [22.2, -17], [22.6, 5], [23, 16.4], [-24, 16.4], [-24, -1]] },
    high: 8,
    roof: { kind: 'sky' },
    skin,
    // the page The Coastguard's Log at [-7.6, 10], y 0: where it lies today, 7 m before the gate
    set: [
      { id: 'bathing_hut', at: [10, -15] }, // seven in a row under the cliff, and one on its wheels at the tide mark
      { id: 'lifeguard_station', at: [2, 5] }, // 
      { id: 'rope_great', at: [-4, 11] }, // from the station to the gate, and under it
    ],
  },
  {
    id: 'kitchens',
    kind: 'hall',
    at: [-20, 12, -37.3],
    shape: { kind: 'rect', wide: 13, long: 13 },
    high: 4,
    roof: { kind: 'beams' },
    skin,
    foes: [
      { id: 'deep_one', at: [-2.6, 3.1] }, // at the fish slab, its back to the swing door, eating what the last season left in the ice
    ],
    box: [4.6, -4.7], // a box of cartridges, y 12: in the housekeeper's cupboard
    set: [
      { id: 'range_iron_a', at: [-5.4, -3.3] }, // three side by side
    ],
  },
  {
    id: 'service',
    kind: 'stair',
    at: [-16.4, 0, -18.6],
    shape: { kind: 'rect', wide: 5.6, long: 13 },
    high: 15.4,
    roof: { kind: 'flat' },
    skin,
    decks: [
      flight([1.5, 3.8], [1.5, -4.4], 0, 6, 2.3, { under: 'solid' }),
      slab(-2.8, -6.5, 2.8, -4.4, 6), // the turn
      flight([-1.5, -4.4], [-1.5, 3.8], 6, 12, 2.3, { under: 'solid' }),
      slab(-2.8, 3.8, -0.2, 6.5, 12), // the head
    ],
  },
  {
    id: 'tower_suite',
    kind: 'hall',
    at: [-20.2, 17, -34.6],
    shape: { kind: 'rect', wide: 13, long: 8 },
    high: 3.4,
    roof: { kind: 'flat' },
    skin,
    cache: [-4.4, -2.8], // an Echo casket, y 17: in Captain Orne's sea chest
  },
  {
    id: 'tower',
    kind: 'shaft',
    at: [-33, 17, -38],
    shape: { kind: 'round', r: 4.8 },
    high: 14,
    roof: { kind: 'dome', rise: 1.6 },
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 2.6, r1: 4.8, y0: 17, y1: 27, from: 100, sweep: 330 }, // the winding stair
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[4.51, 1.64], [4.07, 2.54], [3.45, 3.33], [2.68, 3.98], [1.8, 4.45], [0.83, 4.73], [-0.17, 4.8], [-1.16, 4.66], [-2.1, 4.31], [-2.95, 3.78], [-3.68, 3.09], [-4.24, 2.25], [-4.61, 1.32], [-4.79, 0.34], [-4.75, -0.67], [-4.51, -1.64], [-4.07, -2.54], [-3.45, -3.33], [-2.68, -3.98], [-1.8, -4.45], [-0.11, -0.38], [0.38, 0.14]] }, y: 27 }, // the lantern room, r .4 to 4.8, bearings -166° to 70° (0 = north, clockwise)
    ],
    foes: [
      { id: 'dagon_priest', at: [-1.6, 1.6], y: 27 }, // at the telescope, looking at the reefs; there is no one to call from up here, so he fights
    ],
    set: [
      { id: 'telescope_brass', at: [-2.4, 2.8], y: 27 }, // 
    ],
  },
  {
    id: 'smoking_room',
    kind: 'hall',
    at: [44.4, 12, -38.3],
    shape: { kind: 'rect', wide: 11, long: 12 },
    high: 4.4,
    roof: { kind: 'beams' },
    skin,
    cache: [3.2, 4.1], // an Echo casket, y 12: under the naturalists' table
    set: [
      { id: 'cast_six_toed', at: [0, 0] }, // on the long table
    ],
  },
  {
    id: 'cove',
    kind: 'court',
    at: [-29.5, 0, -73],
    shape: { kind: 'poly', points: [[-8.1, -16], [-0.5, -18], [8.5, -16.4], [8.1, 3], [8.1, 17], [-8.3, 17]] },
    high: 8,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-8.2, -11, -4.9, 13, 1.2), // the hotel wharf
      slab(-4.9, -11, 1.1, -8.4, 1.2), // its foot
      flight([3.1, -9.7], [1.1, -9.7], 0, 1.2, 2.4, { under: 'solid' }),
    ],
    pits: [
      { kind: 'pool', at: [0, 0], shape: { kind: 'poly', points: [[-4.8, 16.9], [-4.8, -8.3], [-0.9, -8.3], [2.1, 3], [2.9, 16.9]] }, y: -1.6, water: -0.25 }, // deep water: how deep, the book
    ],
    foes: [
      { id: 'deep_one', at: [-6.3, 9], y: 1.2 }, // on the end of the wharf, holding the vessel's stern line as one holds a dog
    ],
    set: [
      { id: 'ticket_booth', at: [-3.7, -9.7], y: 1.2 }, // at the wharf's foot
    ],
  },
  {
    id: 'museum',
    kind: 'hall',
    at: [-44.6, -1.8, -73],
    shape: { kind: 'poly', points: [[4.8, -13], [4.2, -15.4], [-4.2, -15.4], [-4.8, -13], [-5, 0], [-4, 9], [-1.6, 14], [0, 15.8], [1.6, 14], [4, 9], [5, 0]] },
    high: 6.4,
    roof: { kind: 'beams' },
    skin,
    decks: [
      { kind: 'ring', inner: 2.1, y: 1.2 }, // the visitors' gallery
      flight([-2.3, -12.6], [2, -12.6], -1.8, 1.2, 1.6, { under: 'open' }), // the keeper's steps
    ],
    foes: [
      { id: 'deep_one', at: [0, 5] }, // lying in the cradle, where the infant lay, on its side; it gets up when one is on the keeper's steps
    ],
    cache: [0, 11.6], // an Echo casket, y -1.8: in the guard's bunk, forward
    set: [
      { id: 'cradle_monster', at: [0, 0] }, // fifteen metres of it, along the keel
    ],
  },
  {
    id: 'sea_cave',
    kind: 'cave',
    at: [-22, 0, -42],
    shape: { kind: 'cave', points: [[14.6, -11], [10, -12], [0, -10.6], [-11, -7], [-15, 1], [-12, 9], [-5, 11.6], [2, 9], [6, 2], [12.4, -5]] },
    high: 6.4,
    roof: { kind: 'cave', rise: 2.4 },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-2, -5], [-9, -2], [-10, 6], [-5.6, 8], [-1, 2]] } }, // the surge channel
    ],
    foes: [
      { id: 'deep_one', at: [4, -1] }, // at the edge of the surge channel, hauling a net in
      { id: 'innsmouth_hybrid', at: [-9.6, -5] }, // holding the lamp for it
    ],
    box: [8.6, -9], // a box of cartridges, y 0: by the iron door
  },
];

export const ways: readonly WayDef[] = [
  way('porch', null, { at: [0, 0], y: 0, wide: 7, high: 4, head: 'segment' }), // the carriage arch
  way('porch', 'undercroft', { at: [-1, -11.3], y: 0, wide: 3.2, high: 3, head: 'segment' }), // two glazed doors, one wedged
  way('undercroft', 'lift_shaft', { at: [2, -23.8], y: 0, wide: 2, high: 2.6 }), // a folding brass gate
  way('lift_shaft', 'lobby', { at: [2, -30.2], y: 12, wide: 2, high: 2.6 }), // a folding brass gate
  way('lift_shaft', 'lobby', { at: [2, -30.2], y: 17, wide: 2, high: 2.6 }), // the same, above
  way('ballroom', 'lobby', { at: [12.7, -38.3], y: 12, wide: 4, high: 3.8, head: 'round', kind: 'shortcut' }), // two leaves with etched glass, a chair through their handles on the farther side
  way('lobby', 'ballroom', { at: [12.7, -43.4], y: 17, wide: 2, high: 2.8, head: 'round' }), // a glazed door, ajar
  way('veranda', 'lobby', { at: [0, -46.4], y: 12, wide: 3.6, high: 3.6, head: 'segment', kind: 'shortcut' }), // glass doors, locked for the season; opened from the veranda
  way('ballroom', 'veranda', { at: [18.5, -46.4], y: 12, wide: 3, high: 4, head: 'round' }), // french windows, open
  way('ballroom', 'veranda', { at: [30.5, -46.4], y: 12, wide: 3, high: 4, head: 'round' }), // french windows, open
  way('ballroom', 'smoking_room', { at: [38.2, -33.4], y: 12, wide: 1.6, high: 2.6 }), // a baize door
  way('veranda', null, { at: [-12, -53], y: 13, wide: 10, high: 3.6, head: 'segment', kind: 'balcony' }), // the open side: post and rail the whole length
  way('veranda', null, { at: [4, -53], y: 13, wide: 14, high: 3.6, head: 'segment', kind: 'balcony' }),
  way('veranda', null, { at: [20, -53], y: 13, wide: 12, high: 3.6, head: 'segment', kind: 'balcony' }),
  way('veranda', 'cliff_steps', { at: [31, -53.8], y: 12, wide: 3.6, high: 3.6, head: 'segment' }),
  way('cliff_steps', 'sands', { at: [27.6, -78.4], y: 0, wide: 3, high: 4, head: 'broken' }),
  way('sands', 'cove', { at: [-20.6, -73], y: 0, wide: 4, high: 5, head: 'broken' }), // round the foot of the rock, over weed
  way('cove', 'museum', { at: [-38.7, -70], y: 1.2, wide: 1.8, high: 2.4 }), // the gangway, under a painted board without letters
  way('cove', 'sea_cave', { at: [-27.5, -54.4], y: 0, wide: 5, high: 4.4, head: 'broken' }),
  way('sea_cave', 'undercroft', { at: [-9.2, -27], y: 0, wide: 1.8, high: 2.6, head: 'segment', kind: 'shortcut' }), // the iron door by which fish and ice came in, barred on the cave's side
  way('lobby', 'kitchens', { at: [-12.7, -42.6], y: 12, wide: 1.8, high: 2.6 }), // a swing door with a round pane
  way('kitchens', 'service', { at: [-18, -28], y: 12, wide: 1.8, high: 2.6 }),
  way('service', 'undercroft', { at: [-12.8, -23.2], y: 0, wide: 1.8, high: 2.6, kind: 'shortcut' }), // the baggage door, bolted on the stair's side
  way('lobby', 'tower_suite', { at: [-12.8, -34.6], y: 17, wide: 1.6, high: 2.6 }), // a door with a brass number plate, blank
  way('tower_suite', 'tower', { at: [-27.5, -36], y: 17, wide: 1.5, high: 2.4, head: 'round' }),
  way('tower', null, { at: [-35.4, -42.2], y: 27.9, wide: 5, high: 2.6, head: 'round', kind: 'balcony' }), // the windows to the sea
  way('sands', null, { at: [0, -92], y: 0, wide: 8, high: 4.6 }), // the arena's own gate in the sea wall
];
