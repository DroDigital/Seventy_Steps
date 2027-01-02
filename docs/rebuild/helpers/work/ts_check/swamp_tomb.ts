// The first draft of swamp_tomb, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/swamp_tomb.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  // the wire: from the gap (0, -.5) down the path, over the grass to the trench at (-7, -35) and under the lip
  {
    id: 'slab',
    kind: 'court',
    at: [-6.4, -6, -22.6],
    shape: { kind: 'poly', points: [[8.6, -22.1], [10.4, -15.6], [16.4, -10.6], [18.9, -0.6], [15.4, 10.4], [7.4, 17.4], [2.4, 18.4], [-3.6, 18.4], [-12.6, 15.4], [-18.6, 7.4], [-18.6, -5.6], [-11.6, -14.6], [2.4, -16.6], [4.2, -22.1]] },
    high: 11,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[16.4, -10.6], [18.9, -0.6], [15.4, 10.4], [7.4, 17.4], [2.4, 18.4], [0.6, 18.4], [0.6, 12.4], [-1.8, 12.4], [-1.8, 18.4], [-3.6, 18.4], [-12.6, 15.4], [-18.6, 7.4], [-18.6, -5.6], [-11.6, -14.6], [2.4, -16.6], [4.2, -22.1], [4.6, -22.1], [4.6, -14.1], [8.2, -14.1], [8.2, -22.1], [8.6, -22.1], [10.4, -15.6]] }, y: -3, under: 'solid' }, // the hollow's floor
      flight([6.4, -22.1], [6.4, -14.1], 0, -3, 3.6, { under: 'solid', ramp: true }), // the path down
      flight([-0.6, 12.4], [-0.6, 17], -3, -6, 2.4, { under: 'solid' }), // the first steps of the tomb, in their trench
    ],
    foes: [
      { id: 'moon_bog_wraith', at: [-14.6, -2.6], y: -3 }, // drifts from one mausoleum's door to the next along the west bank
    ],
    set: [
      { id: 'slab_granite_immense', at: [-3.5, 15.6], y: -3 }, // the three about the trench: the first in its old place, the second across the far end, the third pried up and tipped over
      { id: 'slab_granite_immense', at: [2.3, 15.4], y: -3 }, // the three about the trench: the first in its old place, the second across the far end, the third pried up and tipped over
      { id: 'slab_granite_immense', at: [-0.6, 17.6] }, // the lip one goes in under, 3 m over the steps
      { id: 'front_mausoleum_worn', at: [-17.9, 2.4], y: -3 }, // in the banks; the first has lost a leaf (`sunken_door`)
      { id: 'front_mausoleum_worn', at: [-14.4, -9.2], y: -3 }, // in the banks; the first has lost a leaf (`sunken_door`)
      { id: 'front_mausoleum_worn', at: [15.7, 7.4], y: -3 }, // in the banks; the first has lost a leaf (`sunken_door`)
      { id: 'front_mausoleum_worn', at: [10.6, 13.8], y: -3 }, // in the banks; the first has lost a leaf (`sunken_door`)
      { id: 'front_mausoleum_worn', at: [-6.7, 16.6], y: -3 }, // in the banks; the first has lost a leaf (`sunken_door`)
      { id: 'urn_pillar_worn', at: [11.5, 4.1], y: -3 }, // one fallen
      { id: 'urn_pillar_worn', at: [11.5, -9.3], y: -3 }, // one fallen
      { id: 'urn_pillar_worn', at: [-11.7, -9.3], y: -3 }, // one fallen
      { id: 'urn_pillar_worn', at: [-11.7, 4.1], y: -3 }, // one fallen
      { id: 'cenotaph_worn', at: [-13.4, 12.4], y: -3 }, // the second is the stone door of the long stair
      { id: 'cenotaph_worn', at: [17.7, -0.6], y: -3 }, // the second is the stone door of the long stair
      { id: 'cenotaph_worn', at: [14.8, -10.2], y: -3 }, // the second is the stone door of the long stair
      { id: 'doorway_alone_ruin', at: [7.8, 8.7], y: -3 }, // the stony ruin
      { id: 'gravestone_seat', at: [-0.1, -2.6], y: -3 }, // where a man sat; the second aperture lies beneath it
      { id: 'grave_slate_skull_a', at: [-7.2, -12.8], y: -3 }, // leaning
      { id: 'grave_slate_skull_a', at: [-8.2, 6.8], y: -3 }, // leaning
      { id: 'grave_slate_skull_a', at: [9.8, -11.4], y: -3 }, // leaning
      { id: 'grave_slate_skull_a', at: [12.6, -1.8], y: -3 }, // leaning
      { id: 'grave_tablet_a', at: [4.4, 10], y: -3 }, // leaning
      { id: 'grave_tablet_a', at: [-13, -4.4], y: -3 }, // leaning
      { id: 'grave_tablet_a', at: [13.8, -5.6], y: -3 }, // leaning
      { id: 'grave_broken_a', at: [-15.2, 6.6], y: -3 }, // 
      { id: 'grave_broken_a', at: [7, 13], y: -3 }, // 
      { id: 'stone_flat_a', at: [-4.2, -9.2], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [-6.4, 0], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [3.4, -8], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [7.8, 0.8], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [-3.2, 6.4], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [-9.6, 1.4], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [10.4, -13], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [14, 2.8], y: -3 }, // flat, sunk in the grass
      { id: 'stone_flat_a', at: [-14.2, 9], y: -3 }, // flat, sunk in the grass
      { id: 'tools_a', at: [3.4, 12.4], y: -3 }, // the two spades in the sod
      { id: 'planks_a', at: [-10.2, 14.8], y: -3 }, // through the north bank
      { id: 'wall_tumbled_a', at: [-11.2, -13.4], y: -3 }, // the burying-ground wall, along the top of the south bank
      { id: 'wall_tumbled_a', at: [-7.6, -14.2], y: -3 }, // the burying-ground wall, along the top of the south bank
      { id: 'wall_tumbled_a', at: [-2.6, -15], y: -3 }, // the burying-ground wall, along the top of the south bank
      { id: 'wall_tumbled_a', at: [1, -15.6], y: -3 }, // the burying-ground wall, along the top of the south bank
      { id: 'wall_tumbled_a', at: [11.4, -14], y: -3 }, // the burying-ground wall, along the top of the south bank
      { id: 'wall_tumbled_a', at: [13.8, -11.8], y: -3 }, // the burying-ground wall, along the top of the south bank
      { id: 'wall_tumbled_a', at: [16, -9.8], y: -3 }, // the burying-ground wall, along the top of the south bank
    ],
  },
  // black water .3 m deep over the floor (its surface -3.1) but for the hummocks: about (-8, -83.4) r 3.5, (-33, -52) r 3, (-30, -76) r 3.2, (-3, -65) r 3; the boards lie dry at -3, end to end from the gap in the south bank by both sides of the pool to the table tomb; trap: the marsh gas over the boards at (-18, -78)
  {
    id: 'reeds',
    kind: 'court',
    at: [-16.6, -3.4, -66.9],
    shape: { kind: 'poly', points: [[-19.4, -22.9], [-0.9, -24.6], [-0.4, -13.4], [12.6, -11.9], [22.6, -4.9], [25.6, 9.1], [12.6, 21.1], [-9.4, 19.1], [-21.4, 3.1]] },
    high: 8.4,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'moon_bog_wraith', at: [4.6, 1.1] }, // stands in the water among the reeds and is taken for one
      { id: 'rat_swarm', at: [-13.4, 10.1] }, // in the second coffin
    ],
    cache: [8.6, 16.5], // an Echo casket, y -3.4: on the table tomb, on the farthest hummock
    set: [
      { id: 'cypress_dead', at: [17.6, 7.1] }, // dead, its knees about it; seen from the gap over the bank
      { id: 'grave_slate_urn_a', at: [-7.4, -14.9] }, // to the shoulders in water
      { id: 'grave_slate_urn_a', at: [-14.4, -8.9] }, // to the shoulders in water
      { id: 'grave_slate_urn_a', at: [-3.4, -0.9] }, // to the shoulders in water
      { id: 'grave_slate_urn_a', at: [-10.4, 5.1] }, // to the shoulders in water
      { id: 'grave_tablet_a', at: [2.6, -6.9] }, // the same
      { id: 'grave_tablet_a', at: [10.6, 3.1] }, // the same
      { id: 'coffin_pine_a', at: [0.6, 7.1] }, // afloat on end
      { id: 'coffin_pine_a', at: [-14, 11.5] }, // afloat on end
      { id: 'stone_flat_a', at: [-16.4, -16.9] }, // 
      { id: 'stone_flat_a', at: [14.6, -2.9] }, // 
      { id: 'planks_a', at: [-4.4, -19.9] }, // the boards round the pools
      { id: 'planks_a', at: [-8.4, -10.9] }, // the boards round the pools
      { id: 'planks_a', at: [-6.4, -2.9] }, // the boards round the pools
      { id: 'planks_a', at: [-1.4, 11.1] }, // the boards round the pools
      { id: 'planks_a', at: [5.6, 13.1] }, // the boards round the pools
      { id: 'planks_a', at: [8.6, -4.9] }, // the boards round the pools
      { id: 'planks_a', at: [3.6, -10.3] }, // the boards round the pools
      { id: 'log_rotten_a', at: [-10.4, -4.9] }, // in the water
      { id: 'log_rotten_a', at: [12.6, 13.1] }, // in the water
      { id: 'grave_table_a', at: [8.6, 16.5] }, // on the farthest hummock
      { id: 'casket_echo_a', at: [8.6, 16.5] }, // on it
    ],
  },
  {
    id: 'sunken_door',
    kind: 'hall',
    at: [-31.6, -4.4, -25],
    turn: 90,
    shape: { kind: 'rect', wide: 7, long: 9 },
    high: 2.8,
    roof: { kind: 'barrel', rise: 1.4 },
    skin,
    decks: [
      slab(-1.4, 3.6, 1.4, 4.5, -3, { under: 'solid' }), // the threshold
      flight([0, 3.6], [0, 1.6], -3, -4.4, 1.8, { under: 'solid' }),
    ],
    foes: [
      { id: 'reanimated_corpse', at: [2.5, -2.4] }, // on the third shelf, on the side away from the door; down when one has the grate in hand
    ],
    set: [
      { id: 'coffin_pine_a', at: [2, -3.7] }, // on the shelves of the west wall, two high
      { id: 'coffin_pine_a', at: [-1.4, -3.7] }, // on the shelves of the west wall, two high
      { id: 'coffin_pine_a', at: [3, 0] }, // on the side shelves, two high
      { id: 'coffin_pine_a', at: [-2.9, 0] }, // on the side shelves, two high
      { id: 'statue_hooded_a', at: [0.2, -3.8] }, // the mourner, against the west wall
      { id: 'gate_iron_a', at: [-3.2, -1.9] }, // the grate in the north wall, bolted beyond
    ],
  },
  {
    id: 'rungs',
    kind: 'shaft',
    at: [-33.5, -26, -31.6],
    shape: { kind: 'rect', wide: 3, long: 3 },
    high: 23.8,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(-1.5, -1.5, 1.5, 1.5, -4.4, { holes: [{ shape: { kind: 'poly', points: [[1.5, 1.5], [1.5, 0.4], [0.4, 0.4], [0.4, 1.5]] } }] }), // behind the grate
      slab(-1.5, -1.5, 1.5, 1.5, -15.2, { holes: [{ shape: { kind: 'poly', points: [[-0.4, 1.5], [-0.4, 0.4], [-1.5, 0.4], [-1.5, 1.5]] } }] }), // a ledge
      { kind: 'ladder', at: [1.1, 0.9], face: 90, y0: -15.2, y1: -4.4, look: 'iron' }, //
      { kind: 'ladder', at: [-1.1, 0.9], face: 270, y0: -26, y1: -15.2, look: 'iron' }, //
    ],
  },
  // trap: the vapour at (-8.6, -50.6), just under the turn: it breathes out every few seconds; a wet film runs down the middle of the steps
  {
    id: 'drowned_steps',
    kind: 'stair',
    at: [-9, -12, -48.5],
    shape: { kind: 'poly', points: [[3.2, -6.4], [3.2, 3.3], [-6.2, 3.3], [-6.2, 0.9], [0.8, 0.9], [0.8, -6.4]] },
    high: 8.4,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(0.8, -6.4, 3.2, -5.9, -6, { under: 'solid' }), // the head
      flight([2, -5.9], [2, 0.5], -6, -10.2, 2.4, { under: 'solid' }),
      slab(0.8, 0.5, 3.2, 3.3, -10.2, { under: 'solid' }), // the turn
      flight([0.8, 2.1], [-2, 2.1], -10.2, -12, 2.4, { under: 'solid' }),
    ],
  },
  // the middle is empty from -12 to -40; water falls through it in single drops
  {
    id: 'well',
    kind: 'shaft',
    at: [-14, -40, -63],
    shape: { kind: 'round', r: 9 },
    high: 31,
    roof: { kind: 'corbel', rise: 2.5 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[3.35, -8.3], [1.71, -8.79], [0, -8.95], [0, -5.8], [1.11, -5.69], [2.17, -5.38]] }, y: -12 }, // the head
      { kind: 'spiral', at: [0, 0], r0: 5.8, r1: 9, y0: -12, y1: -40, from: 180, sweep: 900 }, // the stair along the wall, no rail
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-1.4, 8.84], [0, 8.95], [1.4, 8.84], [0.91, 5.73], [0, 5.8], [-0.91, 5.73]] }, y: -17.6 }, // the brick vault's landing
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-8.84, -1.4], [-8.95, 0], [-8.84, 1.4], [-5.73, 0.91], [-5.8, 0], [-5.73, -0.91]] }, y: -26 }, // the landing at the breach
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-1.4, 8.84], [0, 8.95], [1.4, 8.84], [0.91, 5.73], [0, 5.8], [-0.91, 5.73]] }, y: -28.8 }, // the great hall's landing
    ],
    foes: [
      { id: 'ghoul', at: [-7.4, 0], y: -26 }, // squats on the sill of the breach
      { id: 'reanimated_corpse', at: [-3, -3] }, // comes up the stair from the bottom, slowly, one hand on the wall, once one is past the second turn
    ],
    set: [
      { id: 'rubble_ashlar_a', at: [-8, -1], y: -26 }, // on the breach's sill
    ],
  },
  {
    id: 'side_vault',
    kind: 'hall',
    at: [-14, -17.6, -80.6],
    shape: { kind: 'rect', wide: 8, long: 14 },
    high: 2.8,
    roof: { kind: 'barrel', rise: 1.6 },
    skin,
    foes: [
      { id: 'reanimated_corpse', at: [-2.9, 4.8] }, // in the split coffin on the left at the far end
    ],
    box: [2.4, 6.2], // a box of cartridges, y -17.6: at the far end, behind the split coffin
    set: [
      { id: 'coffin_lead_body', at: [-3.3, -5.6] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [-3.3, -3.35] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [-3.3, -1.1] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [-3.3, 1.15] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [-3.3, 3.4] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [3.3, -5.6] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [3.3, -3.27] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [3.3, -0.93] }, // on the shelves, two high
      { id: 'coffin_lead_body', at: [3.3, 1.4] }, // on the shelves, two high
      { id: 'coffin_lead_split', at: [-3.2, 4.8] }, // split; the first holds what lies in wait
      { id: 'coffin_lead_split', at: [-1, -1.6] }, // split; the first holds what lies in wait
      { id: 'coffin_lead_split', at: [3.1, 4] }, // split; the first holds what lies in wait
      { id: 'coffin_lead_split', at: [1, 6.4] }, // split; the first holds what lies in wait
      { id: 'cartridge_box_a', at: [2.4, 6.2] }, // behind the last
    ],
  },
  {
    id: 'bone_pit',
    kind: 'cave',
    at: [-33.2, -29, -50.2],
    shape: { kind: 'cave', points: [[-2.8, -15], [4.2, -14.7], [7.2, -8.2], [7.9, -0.2], [8.6, 6.8], [8, 13.3], [3.2, 15.8], [-3.8, 12.8], [-8.8, 4.8], [-9.3, -5.2], [-6.8, -12.2]] },
    high: 6.5,
    roof: { kind: 'cave', rise: 2.5 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[8.6, 9.6], [8, 13.3], [5.8, 14.5], [6.6, 9.8]] }, y: -26, under: 'solid' }, // under the breach
      flight([6.6, 11.8], [-0.2, 7.4], -26, -29, 3, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-2.8, -15], [4.2, -14.7], [3.8, -11.8], [-4.4, -11.8]] }, y: -26, under: 'solid' }, // before the shaft
      flight([-0.8, -11.8], [-2.2, -3.8], -26, -29, 3, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'rat_swarm', at: [2.2, 0.8] }, // goes round one, not at one, until one stops
      { id: 'rat_swarm', at: [-4.8, -0.2] }, // the same
    ],
    set: [
      { id: 'bones_scree', at: [3.6, 7.2] }, // from the breach, and from the shaft
      { id: 'bones_scree', at: [1.8, -8.2] }, // from the breach, and from the shaft
      { id: 'bones_limb_a', at: [0.2, 2.8] }, // on the floor
      { id: 'bones_limb_a', at: [-2.8, 1.8] }, // on the floor
      { id: 'bones_limb_a', at: [-4.8, -3.2] }, // on the floor
      { id: 'bones_limb_a', at: [-0.8, -1.2] }, // on the floor
      { id: 'bones_limb_a', at: [3.2, -2.6] }, // on the floor
      { id: 'bones_limb_a', at: [-6.2, 1.8] }, // on the floor
      { id: 'bones_limb_a', at: [-3.2, 6.8] }, // on the floor
      { id: 'bones_limb_a', at: [-6.8, -5.6] }, // on the floor
      { id: 'bones_ribcage_a', at: [-1.8, 4.8] }, // on the floor
      { id: 'bones_ribcage_a', at: [-5.8, -0.8] }, // on the floor
      { id: 'bones_ribcage_a', at: [1.2, -4.2] }, // on the floor
      { id: 'bones_ribcage_a', at: [-7.4, -3.2] }, // on the floor
      { id: 'bones_ribcage_a', at: [-3.8, 9.8] }, // on the floor
      { id: 'bones_skulls_a', at: [-8.4, -0.2] }, // along the wall
      { id: 'bones_skulls_a', at: [-8.2, -5.2] }, // along the wall
      { id: 'bones_skulls_a', at: [-5.4, 9.8] }, // along the wall
      { id: 'bones_skulls_a', at: [6.4, -0.2] }, // along the wall
      { id: 'rubble_ashlar_a', at: [6.4, 5.4] }, // the wall of the well
      { id: 'rubble_ashlar_a', at: [2.2, 11.8] }, // the wall of the well
      { id: 'rubble_ashlar_a', at: [-0.8, 12.4] }, // the wall of the well
      { id: 'coffin_pine_a', at: [-4.4, -7.6] }, // broken
      { id: 'coffin_pine_a', at: [3.2, 2.8] }, // broken
    ],
  },
  // eight plain tables cut from the dark stone, 2.2 by .9 m and .8 high, stand down the middle (x -14, z -77 to -98, every 3 m); the niches are 1.1 m broad, 1.9 high, .3 deep behind the ledge, every 1.4 m
  {
    id: 'cells',
    kind: 'hall',
    at: [-14, -28.8, -87.2],
    shape: { kind: 'rect', wide: 14, long: 27 },
    high: 6.3,
    roof: { kind: 'corbel', rise: 2 },
    skin,
    decks: [
      slab(-7, -13.2, -6.4, 13.2, -26.7), // a ledge two feet broad: the floor of the second tier of niches
      slab(6.4, -13.2, 7, 13.2, -26.7), // a ledge two feet broad: the floor of the second tier of niches
      slab(-7, -13.2, -6.4, 13.2, -24.6), // the third tier
      slab(6.4, -13.2, 7, 13.2, -24.6), // the third tier
    ],
    foes: [
      { id: 'reanimated_corpse', at: [2, -7.2] }, // walks the row of tables from end to end and back
      { id: 'reanimated_corpse', at: [-6.05, 1.8] }, // in its niche by the fourth table; steps down when one has passed it
      { id: 'reanimated_corpse', at: [6.05, 1.8] }, // in the niche across, the same
    ],
    set: [
      { id: 'dead_wrapped_b', at: [-6.7, -12.2] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [-6.7, -9.4] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [-6.7, -8] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [-6.7, -3.8] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [-6.7, -2.4] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [-6.7, -1] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [-6.7, 0.4] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [-6.7, 3.2] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [-6.7, 4.6] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [-6.7, 7.4] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [-6.7, 8.8] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [-6.7, 11.6] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, -12.2] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [6.7, -10.8] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, -8] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [6.7, -6.6] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, -5.2] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, -3.8] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, -1] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, 0.4] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, 4.6] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [6.7, 6] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, 7.4] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [6.7, 10.2] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_a', at: [6.7, 11.6] }, // in the niches of the two long walls, the lowest tier; eleven stand empty
      { id: 'dead_wrapped_b', at: [-6.7, -12.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, -10.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, -9.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [-6.7, -8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, -6.6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, -5.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [-6.7, -3.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, -2.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, -1], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [-6.7, 0.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, 1.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, 3.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [-6.7, 4.6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, 6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, 7.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [-6.7, 8.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, 10.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [-6.7, 11.6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, -12.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [6.7, -10.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, -9.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, -8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [6.7, -6.6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, -5.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, -3.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [6.7, -2.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, -1], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, 0.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [6.7, 1.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, 3.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, 4.6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [6.7, 6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, 7.4], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, 8.8], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [6.7, 10.2], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_a', at: [6.7, 11.6], y: -26.7 }, // in the niches of the two long walls, the second tier
      { id: 'dead_wrapped_b', at: [-6.7, -12.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, -10.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, -9.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [-6.7, -8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, -6.6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, -5.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [-6.7, -3.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, -2.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, -1], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [-6.7, 0.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, 1.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, 3.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [-6.7, 4.6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, 6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, 7.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [-6.7, 8.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, 10.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [-6.7, 11.6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, -12.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [6.7, -10.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, -9.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, -8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [6.7, -6.6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, -5.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, -3.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [6.7, -2.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, -1], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, 0.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [6.7, 1.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, 3.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, 4.6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [6.7, 6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, 7.4], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, 8.8], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_b', at: [6.7, 10.2], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'dead_wrapped_a', at: [6.7, 11.6], y: -24.6 }, // in the niches of the two long walls, the third tier
      { id: 'coat_folded', at: [0, 10.8] }, // on the last table
    ],
  },
  // black water .25 m deep over the whole floor (its surface -40.15); sixteen square piers .9 m thick in two rows of eight: x 1.8 and 7.4, z -78.5 to -57.5 every 3 m; the wire from the door in the west to the one in the south, along the west row
  {
    id: 'flooded',
    kind: 'hall',
    at: [4.6, -40.4, -68],
    shape: { kind: 'rect', wide: 15, long: 24 },
    high: 4.4,
    roof: { kind: 'slabs' },
    skin,
    foes: [
      { id: 'moon_bog_wraith', at: [0, 0] }, // passes from pier to pier
    ],
    set: [
      { id: 'trough_stone', at: [-5.6, 9.6] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [-5.6, 5.4] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [-5.6, 1.2] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [-5.6, -7.2] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [0, 9.6] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [0, 4.6] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [0, -4.2] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [0, -9.2] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [5.2, 4.6] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [5.2, 0.4] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [5.2, -4.2] }, // in three rows between the piers, every lid on the east side
      { id: 'trough_stone', at: [5.2, -8.6] }, // in three rows between the piers, every lid on the east side
    ],
  },
  // the stone door at the head is a cenotaph's false door; a thread of moon at its edge
  {
    id: 'steps',
    kind: 'stair',
    at: [15.9, -40.4, -50.5],
    shape: { kind: 'rect', wide: 3.4, long: 60 },
    high: 40,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      flight([0, 27], [0, 10], -40.4, -27.9, 3.4, { under: 'solid' }),
      slab(-1.7, 8, 1.7, 10, -27.9, { under: 'solid' }), // a landing
      flight([0, 8], [0, -9], -27.9, -15.4, 3.4, { under: 'solid' }),
      slab(-1.7, -11, 1.7, -9, -15.4, { under: 'solid' }), // a landing
      flight([0, -11], [0, -28], -15.4, -3, 3.4, { under: 'solid' }),
      slab(-1.7, -30, 1.7, -28, -3, { under: 'solid' }), // the head, behind the stone door
    ],
  },
  {
    id: 'passage',
    kind: 'stair',
    at: [-2.7, -49, -47.7],
    shape: { kind: 'poly', points: [[3.9, 7.2], [3.9, -2.8], [-3.1, -2.8], [-3.1, -5.6], [-5.5, -5.6], [-5.5, -0.4], [1.5, -0.4], [1.5, 7.2]] },
    high: 11.2,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(1.5, 7, 3.9, 7.2, -40.4, { under: 'solid' }), // the head
      flight([2.7, 7], [2.7, -0.4], -40.4, -46, 2.4, { under: 'solid' }),
      slab(1.5, -2.8, 3.9, -0.4, -46, { under: 'solid' }), // the turn
      flight([1.5, -1.6], [-2.7, -1.6], -46, -49, 2.4, { under: 'solid' }),
    ],
    set: [
      { id: 'reel_wire_empty', at: [3.4, -2.3], y: -46 }, // on the landing at the turn
    ],
  },
  // the hollow's sky is rock, 20 m up and unlit; the wire ends between the slabs; no wind, no stir of leaf
  {
    id: 'vault',
    kind: 'cave',
    at: [-6.4, -49, -22.6],
    shape: { kind: 'poly', points: [[8.6, -22.1], [10.4, -15.6], [16.4, -10.6], [18.9, -0.6], [15.4, 10.4], [7.4, 17.4], [2.4, 18.4], [-3.6, 18.4], [-12.6, 15.4], [-18.6, 7.4], [-18.6, -5.6], [-11.6, -14.6], [2.4, -16.6], [4.2, -22.1]] },
    high: 11,
    roof: { kind: 'cave', rise: 7 },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[10.4, -15.6], [16.4, -10.6], [18.9, -0.6], [15.4, 10.4], [7.4, 17.4], [2.4, 18.4], [0.6, 18.4], [0.6, 12.4], [-1.8, 12.4], [-1.8, 18.4], [-3.6, 18.4], [-12.6, 15.4], [-18.6, 7.4], [-18.6, -5.6], [-11.6, -14.6], [2.4, -16.6], [4.2, -22.1], [8.6, -22.1]] }, y: -46, under: 'solid' }, // the hollow's floor
      flight([-0.6, 17], [-0.6, 12.4], -49, -46, 2.4, { under: 'solid' }), // up out of the trench
    ],
    ring: { at: [-0.1, -2.6], r: 12 },
    // the *Silver Vial of the Telephone Wire* at [-0.1, -2.6], y -46: between the slabs, after the silence
    set: [
      { id: 'slab_granite_immense', at: [-3.5, 15.6], y: -46 }, // as above
      { id: 'slab_granite_immense', at: [2.3, 15.4], y: -46 }, // as above
      { id: 'slab_granite_immense', at: [-0.6, 17.6] }, // the lip one comes out from under
      { id: 'front_mausoleum_whole', at: [-17.9, 2.4], y: -46 }, // where the worn ones stand above, doors open
      { id: 'front_mausoleum_whole', at: [-14.4, -9.2], y: -46 }, // where the worn ones stand above, doors open
      { id: 'front_mausoleum_whole', at: [15.7, 7.4], y: -46 }, // where the worn ones stand above, doors open
      { id: 'front_mausoleum_whole', at: [10.6, 13.8], y: -46 }, // where the worn ones stand above, doors open
      { id: 'front_mausoleum_whole', at: [-6.7, 16.6], y: -46 }, // where the worn ones stand above, doors open
      { id: 'urn_pillar_whole', at: [11.5, 4.1], y: -46 }, // as above, 13.4 m from the middle
      { id: 'urn_pillar_whole', at: [11.5, -9.3], y: -46 }, // as above, 13.4 m from the middle
      { id: 'urn_pillar_whole', at: [-11.7, -9.3], y: -46 }, // as above, 13.4 m from the middle
      { id: 'urn_pillar_whole', at: [-11.7, 4.1], y: -46 }, // as above, 13.4 m from the middle
      { id: 'cenotaph_whole', at: [-13.4, 12.4], y: -46 }, // as above, open
      { id: 'cenotaph_whole', at: [17.7, -0.6], y: -46 }, // as above, open
      { id: 'cenotaph_whole', at: [14.8, -10.2], y: -46 }, // as above, open
      { id: 'doorway_alone_whole', at: [7.8, 8.7], y: -46 }, // in the ruin's place
      { id: 'stone_blank_a', at: [-7.2, -12.8], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [-8.2, 6.8], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [9.8, -11.4], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [12.6, -1.8], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [4.4, 10], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [-13, -4.4], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [13.8, -5.6], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [-15.2, 6.6], y: -46 }, // where the leaning stones are, upright
      { id: 'stone_blank_a', at: [7, 13], y: -46 }, // where the leaning stones are, upright
      { id: 'lantern_electric', at: [2.5, -5.6], y: -46 }, // on its side, burning; the one thing within the ring (a foot high, nothing to stumble on)
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('slab', null, { at: [0, -0.4], y: 0, wide: 3, high: 3 }), // a gap in the burying-ground's wall, between two stumps of gate-posts
  way('slab', 'reeds', { at: [-17.3, -40.6], y: -3, wide: 3, high: 3 }), // a broken place in the north bank, a plank laid through it
  way('slab', 'sunken_door', { at: [-26.1, -25], y: -3, wide: 1.6, high: 2.4, head: 'trapezoid' }), // a mausoleum's front in the west bank, one bronze leaf fallen in
  way('slab', 'drowned_steps', { at: [-7, -41.6], y: -6, wide: 1.9, high: 2.3, head: 'slab' }), // the aperture, under the lip of the slab that was not moved
  way('rungs', 'sunken_door', { at: [-33.5, -29.3], y: -4.4, wide: 1.2, high: 2.2, kind: 'shortcut' }), // an iron grate, bolted from the shaft
  way('rungs', 'bone_pit', { at: [-33.5, -34.2], y: -26, wide: 1.2, high: 2.2, head: 'broken' }), // a hole through the wall of the pit
  way('drowned_steps', 'well', { at: [-14, -52.9], y: -12, wide: 2, high: 2.5, head: 'round' }), // an arch with no door
  way('well', 'side_vault', { at: [-14, -72.8], y: -17.6, wide: 1.6, high: 2.4, head: 'segment' }), // a brick arch, its iron door flat on the floor inside
  way('well', 'bone_pit', { at: [-24.1, -62.6], y: -26, wide: 1.8, high: 2.4, head: 'broken' }), // the wall of the well has fallen into the next room
  way('well', 'cells', { at: [-14, -72.9], y: -28.8, wide: 2, high: 2.8, head: 'trapezoid' }), // two leaning jambs
  way('well', 'flooded', { at: [-4, -64.5], y: -40.4, wide: 2.6, high: 3, head: 'round' }), // three steps down into water
  way('flooded', 'steps', { at: [13.2, -78.6], y: -40.4, wide: 1.6, high: 2.5, head: 'slab' }), // the foot of the long stair
  way('steps', 'slab', { at: [13.4, -22], y: -3, wide: 1.5, high: 2.3, kind: 'shortcut' }), // a cenotaph's false door in the east bank, stone, barred within
  way('flooded', 'passage', { at: [0, -55.4], y: -40.4, wide: 1.9, high: 2.3, head: 'slab' }), // the same mouth, the same lip
  way('passage', 'vault', { at: [-7, -41.6], y: -49, wide: 1.9, high: 2.3, head: 'slab' }), // the mist; the aperture again, from beneath
];
