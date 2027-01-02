// The first draft of tsath, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/tsath.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'blue_gate',
    kind: 'court',
    at: [0, 0, -7],
    shape: { kind: 'poly', points: [[-8, -6.5], [8, -6.5], [10, 0], [7, 6], [-7, 6], [-10, 0]] },
    high: 16,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'kn_yan_dweller', at: [5, 2.5] }, // a freeman set to the gate for some offence, half faded, turning slowly on the spot where the light is best
    ],
    set: [
      { id: 'pylon_knyan', at: [-6.6, -5.2] }, // and its fellow on the other side; the two inner ones are the same turned about
    ],
  },
  {
    id: 'guardhouse',
    kind: 'hall',
    at: [16, 0, -7.5],
    shape: { kind: 'rect', wide: 9.6, long: 12, cut: 1.5 },
    high: 5,
    roof: { kind: 'corbel', rise: 2 },
    skin,
    foes: [
      { id: 'ym_bhi', at: [1.5, 3] }, // stands in the row of niches with the empty ones and comes out of it last
      { id: 'kn_yan_dweller', at: [2.4, -2.9] }, // reclining, bored, watching the door in a dish of polished metal
    ],
    box: [-3, -4.3], // a box of cartridges, y 0: in the confiscated goods: they came through the mound like the pick and the shovel
    set: [
      { id: 'ymbhi_niche', at: [3.8, 0] }, // a rank of five along the east wall, two of them empty
    ],
  },
  {
    id: 'avenue',
    kind: 'court',
    at: [-2, 0, -46],
    shape: { kind: 'poly', points: [[-4, -31.8], [8, -31.8], [8.5, -25], [1.5, -16], [3, -2], [10, 9], [11, 20], [17, 32], [4, 32], [-1, 21], [-5, 12], [-11.6, 1], [-11.6, -24]] },
    high: 34,
    roof: { kind: 'sky' },
    skin,
    // the Elder Sign of the Avenue of Tsath (knyan_tsath), where one rests at [4.4, -21.5], y 0: in the bay the street makes before the black temple's shut door
    set: [
      { id: 'tower_front_a', at: [9.8, 12] }, // the long carved fronts, alternating with the next, twelve in all, both sides
      { id: 'tower_front_b', at: [-10.8, -2] }, // 
      { id: 'brazier_stone_a', at: [-10, -17.4] }, // before the shut door, and one on its other side: cold
    ],
  },
  {
    id: 'suite',
    kind: 'hall',
    at: [18, 0, -51],
    shape: { kind: 'poly', points: [[-7.6, 11], [-8.4, 3.5], [-14.8, -6.5], [-15.8, -11], [12, -11], [15, -5], [15, 11]] },
    high: 7,
    roof: { kind: 'groin', bays: [4, 3], rise: 2 }, // its bays are my guess
    skin,
    foes: [
      { id: 'ym_bhi', at: [4, 4] }, // still adjusting the hangings, as it was told to in some morning long past
    ],
    box: [12.6, 8.6], // a box of cartridges, y 0: among the brushes on the last desk
    set: [
      { id: 'pigeonholes_ebony', at: [13.8, 1] }, // nine standing free as screens that make the one vault into four rooms
      { id: 'writing_machine', at: [3, -6] }, // three; one has written the same sign down forty feet of membrane
      { id: 'desk_membrane', at: [-4, 7] }, // four
      { id: 'tabouret_lacquer', at: [-6, -4] }, // six, with the next
      { id: 'cushions_velvet', at: [-9, -8] }, // the reclining-corner; a hollow in it, and a rosary's one bead
    ],
  },
  {
    id: 'supply_shaft',
    kind: 'shaft',
    at: [25, -9, -65.6],
    shape: { kind: 'round', r: 2.3 },
    high: 46,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'lift', id: 'supply_shaft_lift', at: [0, 0], shape: { kind: 'round', r: 1.6 }, stops: [-9, 0, 30], look: 'cage' }, // the supplies' lift
      { kind: 'ring', inner: 0.68, y: 0 }, // the kerb at the suite
      { kind: 'ring', inner: 0.68, y: 30 }, // the kerb at the terrace
    ],
  },
  {
    id: 'terrace',
    kind: 'hall',
    at: [18, 30, -51],
    shape: { kind: 'poly', points: [[-7.6, 11], [-8.2, 3.5], [-14, -6], [-15, -11], [10, -11], [13, -5], [13, 11]] },
    high: 6,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'kn_yan_dweller', at: [-4, -5] }, // at the balustrade, looking down into the street; the dust has no prints but its own, to and fro
    ],
    cache: [10.6, -9], // an Echo casket, y 30: in the far corner, in dust to the ankle
    set: [
      { id: 'cushions_velvet', at: [-11, -7] }, // gone to grey lace
      { id: 'energy_globe', at: [0, -1] }, // three hang dead; one lies cracked on the floor
    ],
  },
  {
    id: 'market',
    kind: 'court',
    at: [12, 0, -90],
    shape: { kind: 'poly', points: [[-10.5, -10.6], [3.6, -10.6], [8, -18], [21, -18], [26.5, -8], [26.5, 8], [20, 16], [-4, 16], [-22, 15], [-30, 6], [-26, -6]] },
    high: 22,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[13, -18], [21, -18], [26.5, -8], [26.5, 8], [13, 8]] }, y: 4, under: 'solid' }, // the first terrace
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[19.6, -18], [21, -18], [26.5, -8], [26.5, 8], [19.6, 8]] }, y: 8, under: 'solid' }, // the second terrace
      flight([7.7, -5], [13, -5], 0, 4, 6, { under: 'solid' }),
      flight([14.3, 3], [19.6, 3], 4, 8, 4, { under: 'solid' }),
    ],
    foes: [
      { id: 'kn_yan_dweller', at: [-18, 4] }, // one of three about the thing that lies on the auction slab
      { id: 'ym_bhi', at: [-10, 9] }, // carries an empty tray round the plaza, always the same way
      { id: 'kn_yan_dweller', at: [22.5, -2], y: 8 }, // on the upper terrace among the cushions; comes down only if a shot is fired
    ],
    // a vial's silver, the merchant's price at [24.8, -6], y 8: on the upper terrace, in a dish of beads
    set: [
      { id: 'fountain_tsath', at: [-5, 1] }, // dry, in the middle of the plaza
      { id: 'slab_auction', at: [-20, 6] }, // the black slab of the auctions, straps on it
      { id: 'stall_silk_knyan', at: [4, 10] }, // five along the north side
      { id: 'vase_clay_b', at: [6, 8.4] }, // a dozen about the stalls
    ],
  },
  {
    id: 'baths',
    kind: 'hall',
    at: [-9.5, 0, -116],
    shape: { kind: 'round', r: 8.4 },
    high: 4.5,
    roof: { kind: 'dome', rise: 5 },
    skin,
    foes: [
      { id: 'serpent_man', at: [-3, 4] }, // lies in the hottest basin with its eyes over the rim
    ],
    set: [
      { id: 'basin_bath_gold', at: [-3.1, 4.2] }, // five in a ring under the dome, each with a mouth over it
    ],
  },
  {
    id: 'tribunal',
    kind: 'hall',
    at: [12, 0, -117.2],
    shape: { kind: 'rect', wide: 18, long: 19.6 },
    high: 8,
    roof: { kind: 'barrel', rise: 6 },
    skin,
    decks: [
      slab(-9, 4.3, 9, 9.8, 1.2), // the judges' floor
      flight([0, 2.5], [0, 4.3], 0, 1.2, 8, { under: 'solid' }),
    ],
    foes: [
      { id: 'kn_yan_dweller', at: [-5, 7.4], y: 1.2 }, // in the left seat of three, asleep or gone thin; it rises when the middle of the floor is trodden
      { id: 'kn_yan_dweller', at: [5, 7.4], y: 1.2 }, // in the right seat
    ],
    cache: [0, 8.8], // an Echo casket, y 1.2: behind the middle seat, where the seized things were laid
    set: [
      { id: 'seat_gnag', at: [0, 7.8], y: 1.2 }, // three in a row, the middle one a head higher and empty
      { id: 'fountain_stone_a', at: [-7, -7.2] }, // one basin, for the judges' hands
    ],
  },
  {
    id: 'runway',
    kind: 'passage',
    at: [27.5, -9, -119.5],
    shape: { kind: 'rect', wide: 5.4, long: 24.6 },
    high: 12.6,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-2.7, -12.3, 2.7, -9.5, 0, { under: 'solid' }), // the head
      flight([0, -9.5], [0, 10.9], 0, -9, 5.4, { under: 'solid', ramp: true }), // the runway
    ],
  },
  {
    id: 'transport',
    kind: 'passage',
    at: [-10, -9, -134],
    shape: { kind: 'poly', points: [[33.6, -8], [33.6, -2.4], [16, 1], [-10, 4], [-33, 3], [-33, -3], [-10, -2], [14.6, -4.6], [14.6, -36.8], [20.4, -36.8], [20.4, -5.6]] },
    high: 3.6,
    roof: { kind: 'barrel', rise: 1.2, across: true },
    skin,
    foes: [
      { id: 'ym_bhi', at: [-2, 1] }, // pushes at the dead car, as it has since the current failed
      { id: 'ym_bhi', at: [17.4, -22] }, // comes down the branch from the stables with a yoke and no buckets
    ],
    set: [
      { id: 'transport_car', at: [-6, 1.2] }, // askew across the rails; one passes it on the north side, sideways
      { id: 'transport_car', at: [24, -4.4] }, // the second, nose to the wall, its door down
    ],
  },
  {
    id: 'stables',
    kind: 'hall',
    at: [18, -9, -83.2],
    shape: { kind: 'rect', wide: 24, long: 25 },
    high: 5,
    roof: { kind: 'groin', bays: [3, 3], rise: 1.6 }, // its bays are my guess
    skin,
    foes: [
      { id: 'gyaa_yothn', at: [-7, -7.2] }, // in its stall; it grazes on what is in the trough
      { id: 'gyaa_yothn', at: [7, 6.8] }, // loose, gold ingots still roped on its back: the one that bolted
    ],
    cache: [-10, 10.2], // an Echo casket, y -9: under Zamacona's own five pack-saddles
    set: [
      { id: 'stall_gyaa', at: [-8, -10.6] }, // seven, along the south and west walls
    ],
  },
  {
    id: 'yoth',
    kind: 'hall',
    at: [-54, -9, -132],
    shape: { kind: 'poly', points: [[9.4, 10], [9.4, -6], [0, -11], [-9, -7.5], [-9.5, 6], [-1, 13]] },
    high: 6,
    roof: { kind: 'cave', rise: 1.5 },
    skin,
    foes: [
      { id: 'gyaa_yothn', at: [-1, -4] }, // at the edge, its face to the red light, lowing
    ],
    set: [
      { id: 'bones_ribcage_a', at: [2, 9] }, // and what else was driven here
    ],
  },
  {
    id: 'yoth_steps',
    kind: 'shaft',
    at: [-76, -46, -131.5],
    shape: { kind: 'round', r: 11 },
    high: 42.5,
    roof: { kind: 'dome', rise: 2.5 },
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 6, r1: 10.6, y0: -46, y1: -9, from: 90, sweep: 720, ramp: true }, // the beasts' ramp, twice about the shaft
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[7.6, 0], [10.8, 0], [10.4, -3.9], [7.2, -3.9]] }, y: -9 }, // the lip
    ],
  },
  {
    id: 'red_yoth',
    kind: 'cave',
    at: [-66, -46, -80],
    shape: { kind: 'cave', points: [[40, -30], [40, 28], [22, 37], [4, 39], [-14, 38.5], [-28, 34], [-38, 16], [-41, -8], [-32, -24], [-14, -35], [4, -39], [24, -39]] },
    high: 24,
    roof: { kind: 'cave', rise: 6 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-22, -14], [14, -18], [18, 8], [6, 20], [-20, 18]] }, y: -41, under: 'solid' }, // the first platform of the ruin
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-16, -8], [4, -10], [8, 6], [-14, 8]] }, y: -36.4, under: 'solid' }, // the second platform
      flight([0, 32.4], [0, 19.6], -46, -41, 7, { under: 'solid', ramp: true }),
      flight([-10, 18], [-10, 7.2], -41, -36.4, 5, { under: 'solid', ramp: true }),
      flight([0, -29.2], [0, -16.3], -46, -41, 7, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'gyaa_yothn', at: [20, -6] }, // one of the wild ones, in the lee of the ruin; there is a trodden ring round it
      { id: 'serpent_man', at: [-4, 0], y: -36.4 }, // on the second platform before the empty altar, upright, where nothing upright ever prayed
    ],
    cache: [-32, -10], // an Echo casket, y -46: in a doorway of the outermost ruin, behind the great mass, off every path
    set: [
      { id: 'altar_yoth_low', at: [-4, -4], y: -36.4 }, // on the second platform: a slab at the height of a crouching beast
      { id: 'relief_quadruped', at: [-20.4, 0], y: -41 }, // eight about the faces of the platforms
      { id: 'image_tsathoggua', at: [4.4, -4], y: -36.4 }, // one of four left where they stood when the others were taken; the rest at the feet of the ramps
      { id: 'rock_cavern_a', at: [-32, -18] }, // fallen from the roof, a dozen
    ],
  },
  {
    id: 'dark_way',
    kind: 'cave',
    at: [-68, -46, -34],
    shape: { kind: 'cave', points: [[-11, 6.6], [-3, 7], [2, 2], [10.7, 3.4], [10.7, -3.4], [2, -7], [-8, -5], [-13, 0]] },
    high: 2.6,
    roof: { kind: 'cave', rise: 1.2 },
    skin,
    foes: [
      { id: 'beast_in_the_cave', at: [1, -2.5] }, // sits in the dark against the south wall and does not attack a lowered lantern at once
    ],
    set: [
      { id: 'stalagmite_cluster_a', at: [-4, -2] }, // six, two broken through at the height of a hoist-cart
      { id: 'bones_limb_a', at: [0, -4.6] }, // the beast's leavings
    ],
  },
  {
    id: 'zin_ramp',
    kind: 'shaft',
    at: [-89.5, -58, -34],
    shape: { kind: 'round', r: 6.4 },
    high: 15.4,
    roof: { kind: 'dome', rise: 1 },
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 2.2, r1: 6, y0: -58, y1: -46, from: 10, sweep: 440, ramp: true },
    ],
  },
  {
    id: 'serpent_vault',
    kind: 'hall',
    at: [-89.5, -58, -68.9],
    shape: { kind: 'rect', wide: 18, long: 53 },
    high: 7,
    roof: { kind: 'barrel', rise: 2.4 },
    skin,
    decks: [
      slab(-9, 17.1, 9, 26.5, -56.8, { under: 'solid' }), // the archive's floor
      flight([0, 13.9], [0, 17.1], -58, -56.8, 8, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'serpent_man', at: [4.5, 21.1], y: -56.8 }, // reads the plates with its hands
    ],
    // Zamacona's Manuscript at [0, 23.1], y -56.8: on the reading slab, a cylinder of the dark metal beside it
    // the hoard (4600 Echoes, two stones) at [-6.1, 24.5], y -56.8: in the last pigeon-hole of the archive
    set: [
      { id: 'case_plates_yoth', at: [-8.1, 21.1], y: -56.8 }, // eleven, along the walls at the height of a knee
      { id: 'relief_quadruped', at: [-8.5, -8.9] }, // twelve, a band down both walls
      { id: 'column_serpent_a', at: [-4.5, -18.9] }, // ten in two rows
    ],
  },
  {
    id: 'rise',
    kind: 'shaft',
    at: [-51.6, -46, -34],
    shape: { kind: 'round', r: 4.1 },
    high: 52,
    roof: { kind: 'flat' },
    skin,
    decks: [
      { kind: 'lift', id: 'rise_lift', at: [0, 0], shape: { kind: 'round', r: 2.7 }, stops: [-46, 0], look: 'cage' }, // the idols' hoist
      { kind: 'ring', inner: 1.36, y: 0 }, // the kerb at the top
    ],
    set: [
      { id: 'hoist_idol', at: [0, 0] }, // the platform itself
      { id: 'image_dissolved', at: [-1, 1.2] }, // still roped on it, half gone
    ],
  },
  {
    id: 'cloister',
    kind: 'court',
    at: [-34, 0, -30],
    shape: { kind: 'poly', points: [[19.1, -5.2], [19.1, -13.5], [4, -16.5], [-11, -13], [-12.4, 4], [-10, 19], [-1, 20], [2, 15], [2, -5.2]] },
    high: 14,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'serpent_man', at: [-4, -9] }, // behind the third tree
      { id: 'serpent_man', at: [-5, 14] }, // at the north end; it comes when the first is struck, not before
    ],
    set: [
      { id: 'tree_knyan_evergreen', at: [-4, -8] }, // nine; the grove
      { id: 'brazier_stone_a', at: [0, -3.6] }, // three along the temple wall
    ],
  },
  {
    id: 'temple',
    kind: 'hall',
    at: [-23, -3.2, -34.5],
    shape: { kind: 'rect', wide: 16, long: 17 },
    high: 8.4,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(-8, -8.5, 8, 8.5, 0, { under: 'solid', holes: [{ shape: { kind: 'poly', points: [[1.9, 8.5], [1.9, 3.9], [-1.5, 3.9], [-1.5, 8.5]] } }] }), // the temple's floor
      flight([0.2, 3.9], [0.2, 8.2], 0, -3.2, 3.2, { under: 'solid' }), // the slot under the pedestal
    ],
    foes: [
      { id: 'kn_yan_dweller', at: [-4.5, -4.5], y: 0 }, // kneels to the empty pedestal under the cloths of another god
    ],
    set: [
      { id: 'pedestal_onyx', at: [0.2, 2.1], y: 0 }, // pushed back off the slot, the grooves of it fresh
      { id: 'cloths_shub', at: [-6.4, 4.5], y: 0 }, // hung from the roof slabs on both sides
    ],
  },
  {
    id: 'temple_stair',
    kind: 'stair',
    at: [-22.8, -52, -80],
    shape: { kind: 'rect', wide: 3.6, long: 72 },
    high: 52,
    roof: { kind: 'flat' },
    skin,
    decks: [
      slab(-1.8, -36, 1.8, -34.8, -3.2, { under: 'solid' }),
      flight([0, -34.8], [0, -13.3], -3.2, -19.5, 3.6, { under: 'solid' }),
      slab(-1.8, -13.3, 1.8, -11, -19.5, { under: 'solid' }), // the first landing
      flight([0, -11], [0, 10.5], -19.5, -35.8, 3.6, { under: 'solid' }),
      slab(-1.8, 10.5, 1.8, 12.8, -35.8, { under: 'solid' }), // the second landing
      flight([0, 12.8], [0, 34.2], -35.8, -52, 3.6, { under: 'solid' }),
    ],
    set: [
      { id: 'seal_basalt', at: [0, 35] }, // the hole in it is the way
    ],
  },
  {
    id: 'span',
    kind: 'cave',
    at: [-22, -78, -135],
    shape: { kind: 'cave', points: [[-10, -17], [8, -17.5], [18, -10], [22, 4], [14, 17], [-10, 18], [-20, 7], [-19, -8]] },
    high: 36,
    roof: { kind: 'cave', rise: 3 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-3, -17.4], [1.4, -17.4], [5, -4], [9, 3], [0, 4.5], [-1.5, -5]] }, y: -52 }, // the channel and the rock it runs to
      flight([3.4, 3.6], [2, 17.4], -52, -57.5, 4.4, { under: 'open', ramp: true }), // the channel going down
      slab(7.5, -1.2, 20.8, 2.4, -52), // the side channel
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-9.99, -16.98], [7.99, -17.48], [17.98, -9.99], [21.98, 4], [13.99, 16.98], [-9.99, 17.98], [-19.98, 6.99], [-18.98, -7.99]] } }, // the gulf
    ],
    set: [
      { id: 'searchlight_atom', at: [6.4, 1.6], y: -52 }, // the first, on the rock where the channels part, dead
    ],
  },
  {
    id: 'troughs',
    kind: 'cave',
    at: [16, -52, -136],
    shape: { kind: 'cave', points: [[-13.8, -8], [-3, -14], [11, -9], [15, 3], [7, 13], [-7, 11], [-13.6, 5]] },
    high: 2.8,
    roof: { kind: 'cave', rise: 1.4 },
    skin,
    foes: [
      { id: 'formless_spawn', at: [4, 2] }, // fills one trough from lip to lip, quite level, and is taken for the pitch in the others
      { id: 'formless_spawn', at: [-5, 7] }, // drains out of a burrow in the wall when the searchlight is touched
    ],
    cache: [11, -3], // an Echo casket, y -52: under the arm of the farthest of the dead
    set: [
      { id: 'harness_expedition', at: [9, -5] }, // seven, lying as they were laid down by what drained away from under them
      { id: 'searchlight_atom', at: [-2, -3] }, // the second, on its face
    ],
  },
  {
    id: 'nkai',
    kind: 'cave',
    at: [-20, -57.5, -187],
    shape: { kind: 'cave', points: [[-8, -32], [8, -32], [22, -27], [31, -15], [33, 1], [28, 17], [16, 29], [-2, 32], [-20, 27], [-31, 13], [-33, -3], [-29, -18], [-19, -28]] },
    high: 20,
    roof: { kind: 'cave', rise: 12 },
    skin,
    ring: { at: [0, 0], r: 22 },
    set: [
      { id: 'searchlight_atom', at: [-21, -19] }, // the third, fallen on its side against the west wall, alight
      { id: 'image_tsathoggua', at: [-26, 9] }, // fourteen in the burrow-mouths of the wall, all sizes, all turned inward
      { id: 'trough_lip', at: [12, -26.5] }, // six, where the channels come down out of the wall
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('blue_gate', null, { at: [0, 0], y: 0, wide: 7, high: 9, head: 'trapezoid' }), // between two sculptured pylons
  way('blue_gate', 'guardhouse', { at: [10.6, -7], y: 0, wide: 2.4, high: 3, head: 'trapezoid' }), // a leaf of gold, thrown back
  way('blue_gate', 'avenue', { at: [0, -13.6], y: 0, wide: 8, high: 12, head: 'trapezoid' }), // the inner pylons, nothing hung in them
  way('temple', 'avenue', { at: [-14.3, -31], y: 0, wide: 3, high: 3.8, kind: 'shortcut' }), // two leaves of black stone, a bar of the same behind them
  way('avenue', 'suite', { at: [4.8, -49], y: 0, wide: 2.6, high: 3.4, head: 'trapezoid' }), // a lacquered door, ajar
  way('avenue', 'market', { at: [9, -78.7], y: 0, wide: 11, high: 14, head: 'trapezoid' }), // the street lets out under a bridge of gold that joins its two towers
  way('suite', 'supply_shaft', { at: [25, -62.65], y: 0, wide: 2.2, high: 2.8 }), // the lift's grille
  way('terrace', 'supply_shaft', { at: [25, -62.65], y: 30, wide: 2.2, high: 2.8 }),
  way('terrace', 'avenue', { at: [9.4, -58], y: 31, wide: 6, high: 2.8, kind: 'balcony' }), // a balustrade over the gorge of the street
  way('terrace', 'avenue', { at: [5, -48.5], y: 31, wide: 4, high: 2.8, kind: 'balcony' }), // another, straight over the black temple
  way('market', 'baths', { at: [-9.5, -106.3], y: 0, wide: 3, high: 3.6, head: 'round' }),
  way('baths', 'tribunal', { at: [1, -114], y: 0, wide: 2.2, high: 3, head: 'round' }), // the robing passage
  way('market', 'tribunal', { at: [12, -106.7], y: 0, wide: 6, high: 7, head: 'trapezoid' }), // the palace door, both leaves lying on the steps
  way('runway', 'market', { at: [27.5, -106.6], y: 0, wide: 4.6, high: 3.4, kind: 'shortcut' }), // the beasts' gate: gilt bars, dropped
  way('tribunal', 'runway', { at: [22.9, -109], y: 0, wide: 2, high: 2.6 }), // the door the condemned went by
  way('runway', 'transport', { at: [24.2, -129.8], y: -9, wide: 3.4, high: 3.4, head: 'segment' }),
  way('transport', 'stables', { at: [7.5, -96.4], y: -9, wide: 4.6, high: 3.6, head: 'segment' }),
  way('stables', 'supply_shaft', { at: [25, -69.3], y: -9, wide: 2.2, high: 2.8 }), // the lift's grille
  way('transport', 'yoth', { at: [-43.8, -134], y: -9, wide: 5, high: 4, head: 'broken' }), // the lining stops; bare rock
  way('yoth', 'yoth_steps', { at: [-64.2, -130.6], y: -9, wide: 5, high: 5, head: 'broken' }), // the rock opens on the shaft and its red light
  way('yoth_steps', 'red_yoth', { at: [-76, -119.5], y: -46, wide: 7, high: 3.4, head: 'trapezoid' }), // a door made low and broad, for things that went on four feet
  way('red_yoth', 'dark_way', { at: [-74, -42.4], y: -46, wide: 3, high: 2.6, head: 'broken' }),
  way('dark_way', 'zin_ramp', { at: [-82, -34], y: -46, wide: 2.4, high: 2.4, head: 'broken' }), // hidden, as the vault was: it shows itself to an insight of 24
  way('zin_ramp', 'serpent_vault', { at: [-89.5, -41.4], y: -58, wide: 5, high: 2.8, head: 'trapezoid' }),
  way('dark_way', 'rise', { at: [-56.5, -34], y: -46, wide: 3.4, high: 2.8, head: 'segment' }),
  way('rise', 'red_yoth', { at: [-51.6, -39.5], y: -40, wide: 4.4, high: 15, head: 'broken', kind: 'balcony' }), // the shaft's torn side: the red city goes down past it
  way('rise', 'cloister', { at: [-46.9, -34], y: 0, wide: 3.4, high: 3.6, head: 'trapezoid' }),
  way('cloister', 'temple', { at: [-31.5, -31], y: 0, wide: 3, high: 3.6 }), // the temple has never had a second door-leaf here; a curtain of hide, torn
  way('temple', 'temple_stair', { at: [-22.8, -43.5], y: -3.2, wide: 2.8, high: 2.6 }),
  way('temple_stair', 'red_yoth', { at: [-25.3, -74], y: -22.2, wide: 5, high: 3, head: 'broken', kind: 'balcony' }), // the first rent
  way('temple_stair', 'red_yoth', { at: [-25.3, -85.5], y: -30.9, wide: 4, high: 3, head: 'broken', kind: 'balcony' }), // the second
  way('temple_stair', 'red_yoth', { at: [-25.3, -101], y: -40.9, wide: 6, high: 3.4, head: 'broken', kind: 'balcony' }), // the third, the largest
  way('temple_stair', 'span', { at: [-22.8, -116.8], y: -52, wide: 2.8, high: 3.2, head: 'broken' }), // the seal, and the hole that was made in it from the other side
  way('span', 'troughs', { at: [1.4, -135.6], y: -52, wide: 2.8, high: 2.4, head: 'broken' }),
  way('span', 'nkai', { at: [-20, -153.9], y: -57.5, wide: 4.4, high: 4, head: 'broken' }), // the mist
];
