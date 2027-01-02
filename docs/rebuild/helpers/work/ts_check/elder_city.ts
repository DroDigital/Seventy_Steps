// The first draft of elder_city, written from its designer's own data by plankit/to_engine.py: every measure is the plan's. To be finished by hand from docs/places/elder_city.md
import { flight, slab, way, type ChamberDef, type WayDef } from '../../wt/engine/src/data/chambers';

const skin = '' as ChamberDef['skin']; // each chamber gets its own (data/skins.ts), from the book's section on it

export const chambers: readonly ChamberDef[] = [
  {
    id: 'gate',
    kind: 'court',
    at: [0, 0, -17],
    shape: { kind: 'poly', points: [[-3.6, -16.5], [3.6, -16.5], [5.2, -8], [3.6, 2], [3.6, 13], [5.5, 17.2], [-1.5, 17.2], [-4.6, 11], [-4.6, 0], [-2.6, -9]] },
    high: 16,
    roof: { kind: 'sky' },
    skin,
    decks: [
      slab(-4.6, 1.4, -4, 4.6, 1.2), // the archway's sill
      flight([-0.7, 3], [-4, 3], 0, 1.2, 3.2, { under: 'solid', ramp: true }), // drift and fallen blocks
      slab(-4.7, 7.4, 3.7, 10.6, 8.4), // the bridge overhead, one stone tube split open along its top
    ],
    set: [
      { id: 'elder_relief_band_a', at: [-3, -5] }, // its foot in the ice, only the star-heads out; two more along the east wall
      { id: 'ice_block_street', at: [2.4, -3.5] }, // fallen from the bridge; another by the star court
    ],
  },
  {
    id: 'star_court',
    kind: 'court',
    at: [6, 0, -45.5],
    shape: { kind: 'poly', points: [[0, 12], [2.71, 5.94], [4.81, 4.42], [11.41, 3.71], [6.49, -0.74], [5.69, -3.22], [7.05, -9.71], [1.3, -6.4], [-1.3, -6.4], [-7.05, -9.71], [-5.69, -3.22], [-6.49, -0.74], [-11.41, 3.71], [-4.81, 4.42], [-2.71, 5.94]] },
    high: 12,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'gnoph_keh', at: [1, 5.5] }, // on its hind legs against the north-east wall, scraping the ice off a carving with its horn; it hears a step on snow at once
    ],
    set: [
      { id: 'grave_mound_star', at: [3.5, -2.5] }, // five of them, one toward each point; one opened, long ago, from beneath
      { id: 'rock_slate_shard_a', at: [6.4, 2.9] }, // in the corner of a point, thrust up through the paving
    ],
  },
  {
    id: 'ramp',
    kind: 'court',
    at: [9, 0, -74],
    shape: { kind: 'poly', points: [[-11.56, -6.82], [-8.15, -4.97], [-4.99, -2.71], [-2.12, -0.09], [0.4, 2.86], [2.54, 6.1], [4.27, 9.57], [5.57, 13.23], [12.97, 11.11], [11.36, 6.57], [9.21, 2.25], [6.55, -1.77], [3.41, -5.44], [-0.14, -8.7], [-4.07, -11.5], [-8.31, -13.8]] },
    high: 11,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0.06, 2.42], [1.82, 4.91], [3.33, 7.56], [4.59, 10.35], [5.57, 13.23], [12.97, 11.11], [11.75, 7.52], [10.19, 4.07], [8.31, 0.78], [6.13, -2.32]] }, y: 6, under: 'solid' }, // the crest of the mound
      flight([-8.29, -9.43], [3.05, 0.08], 0, 6, 5.4, { under: 'solid', ramp: true }), // tumbled blocks
    ],
    set: [
      { id: 'rubble_ashlar_a', at: [8.8, 5.6], y: 6 }, // along the crest
      { id: 'petrified_door_a', at: [3.4, 5.2], y: 6 }, // the shortcut's leaf
    ],
  },
  {
    id: 'arcade',
    kind: 'passage',
    at: [-20.1, 1.2, -20],
    turn: 90,
    shape: { kind: 'rect', wide: 3.6, long: 27.8 },
    high: 6,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'elder_thing', at: [0, -5.9] }, // going slowly along the south wall, its tentacles on the carving, reading; it does not look round until the lantern falls on the wall before it
    ],
    set: [
      { id: 'elder_relief_band_a', at: [-1.6, 8.1] }, // in one band down both walls, at the height of a man's breast
      { id: 'elder_cartouche_a', at: [1.6, 2.1] }, // between them, every third module
      { id: 'niche_soapstone_a', at: [1.5, -3.9] }, // in the third niche; the other niches are empty
    ],
  },
  {
    id: 'murals',
    kind: 'hall',
    at: [-42, 1.2, -20],
    shape: { kind: 'poly', points: [[-12, 0], [-6.02, 2.77], [-4.5, 4.87], [-3.71, 11.41], [0.77, 6.58], [3.25, 5.78], [9.71, 7.05], [6.5, 1.3], [6.5, -1.3], [9.71, -7.05], [3.25, -5.78], [0.77, -6.58], [-3.71, -11.41], [-4.5, -4.87], [-6.02, -2.77]] },
    high: 6.1,
    roof: { kind: 'slabs' },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[2.1, 0], [1.82, 1.05], [1.05, 1.82], [0, 2.1], [-1.05, 1.82], [-1.82, 1.05], [-2.1, 0], [-1.82, -1.05], [-1.05, -1.82], [0, -2.1], [1.05, -1.82], [1.82, -1.05]] } }, // the light-well
    ],
    foes: [
      { id: 'elder_thing', at: [-7.5, 0] }, // standing upright and folded in the western point, as they slept; wakes when the well's parapet is passed
    ],
    // the tome Elder Thing Murals at [0, 3.6], y 1.2: on the well's curb, where whoever drew it had the light
    set: [
      { id: 'elder_relief_band_b', at: [-2.4, 9] }, // on the ten faces of the points, two bands one over the other
      { id: 'elder_cartouche_a', at: [7.6, -6.4] }, // in the south-eastern point
      { id: 'soapstone_tiles_fallen', at: [-3.4, -7.4] }, // off the ceiling, one heap to a point
    ],
  },
  {
    id: 'terraces',
    kind: 'stair',
    at: [-29, 1.2, -7],
    shape: { kind: 'poly', points: [[-13, 4], [-9.5, 4], [-9.5, 1.8], [13, 1.8], [13, -1.8], [-13, -1.8]] },
    high: 10.6,
    roof: { kind: 'flat' },
    skin,
    decks: [
      flight([-9.5, 0], [7.3, 0], 1.2, 8.4, 3.5, { under: 'solid', ramp: true }), // ribbed stone
      slab(7.3, -1.8, 13, 1.8, 8.4, { under: 'solid' }), // the head
    ],
    set: [
      { id: 'petrified_shutter_a', at: [-1, -1.4], y: 4.9 }, // a window in the south wall, its shutter closed; three of them up the slope
    ],
  },
  {
    id: 'observatory',
    kind: 'court',
    at: [-20, 8.4, -22],
    shape: { kind: 'poly', points: [[0, 13], [3.06, 6.42], [5.16, 4.9], [12.36, 4.02], [7.06, -0.92], [6.26, -3.4], [7.64, -10.52], [1.3, -7], [-1.3, -7], [-7.64, -10.52], [-6.26, -3.4], [-7.06, -0.92], [-12.36, 4.02], [-5.16, 4.9], [-3.06, 6.42]] },
    high: 3.3,
    roof: { kind: 'sky' },
    skin,
    foes: [
      { id: 'gnoph_keh', at: [0, 6.4] }, // asleep in the northern point out of the wind, on a bed of its own shed hair
    ],
    box: [-11.2, 3.7], // a box of cartridges, y 8.4: in the western point, under a fallen window-frame
    set: [
      { id: 'petrified_shutter_a', at: [6.4, -6.5] }, // lying on the snow under its window
      { id: 'elder_skyline_cone', at: [0, 9.4] }, // stands far beyond the wall: the nearest of the ring of towers the city is seen by (see 7)
    ],
  },
  {
    id: 'spire',
    kind: 'shaft',
    at: [13, -8.7, -26],
    shape: { kind: 'round', r: 6.5 },
    high: 21,
    roof: { kind: 'corbel', rise: 2.5 },
    skin,
    decks: [
      { kind: 'ring', inner: 2.2, y: 8.4 }, // the ledge the bridge opens on
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[3.5, 0], [3.48, 0.34], [3.43, 0.68], [3.35, 1.02], [3.23, 1.34], [3.09, 1.65], [2.91, 1.94], [2.71, 2.22], [2.47, 2.48], [2.22, 2.71], [1.94, 2.91], [1.65, 3.09], [1.34, 3.23], [1.02, 3.35], [0.68, 3.43], [0.34, 3.48], [0, 3.5], [-0.34, 3.48], [-0.68, 3.43], [-1.02, 3.35], [-1.34, 3.23], [-1.65, 3.09], [-1.94, 2.91], [-2.22, 2.71], [-2.47, 2.48], [-2.71, 2.22], [-2.91, 1.94], [-3.09, 1.65], [-3.23, 1.34], [-3.35, 1.02], [-3.43, 0.68], [-3.48, 0.34], [-3.5, 0], [-3.48, -0.34], [-3.43, -0.68], [-3.35, -1.02], [-3.23, -1.34], [-3.09, -1.65], [-2.91, -1.94], [-2.71, -2.22], [-2.47, -2.48], [-2.22, -2.71], [-1.94, -2.91], [-1.65, -3.09], [-1.34, -3.23], [-1.02, -3.35], [-0.68, -3.43], [-0.34, -3.48], [0, -3.5], [0.34, -3.48], [0.68, -3.43], [1.02, -3.35], [1.34, -3.23], [1.65, -3.09], [1.94, -2.91], [2.22, -2.71], [2.47, -2.48], [2.71, -2.22], [2.91, -1.94], [3.09, -1.65], [3.23, -1.34], [3.35, -1.02], [3.43, -0.68], [3.48, -0.34]] }, y: 0 }, // what is left of a floor, on its one pier
      { kind: 'ladder', at: [0, -3.8], face: 173, y0: 0, y1: 8.4 }, // a climbing rope knotted into a ladder (it faces the nearest wall, 2.7 m off: see the book)
      { kind: 'spiral', at: [0, 0], r0: 3.6, r1: 6.2, y0: -8.7, y1: 0, from: 70, sweep: 290, ramp: true }, // the ribbed ramp
    ],
    cache: [-1.8, 2.2], // an Echo casket, y 0: on the island of floor, where a pack slid off a shoulder
    set: [
      { id: 'rope_coil_a', at: [0.6, -5], y: 8.4 }, // made fast round a rib of the wall
    ],
  },
  {
    id: 'sketches',
    kind: 'hall',
    at: [13, -8.7, -15.2],
    shape: { kind: 'rect', wide: 6.1, long: 6.1 },
    high: 6.1,
    roof: { kind: 'flat' },
    skin,
    // the tome Danforth's Sketches at [1.6, -1.8], y -8.7: among the crumpled papers
    // the hoard (3800 echoes, 2 stones) at [-1.6, -2], y -8.7: under the snipped tent-cloth in the corner
    set: [
      { id: 'camp_litter_a', at: [-1, 0.2] }, // on the levelled debris
      { id: 'fuel_can_expedition', at: [-2.2, 2] }, // on its side, its cap beside it
      { id: 'camp_sketches_stone', at: [1.4, 1.2] }, // spread on a flat block, a stone on each corner
    ],
  },
  {
    id: 'frozen_lane',
    kind: 'passage',
    at: [-3, -8.7, -34],
    shape: { kind: 'poly', points: [[3.23, -2.79], [-0.94, 7.1], [-6.9, 7.1], [-6.9, 3.9], [-3.06, 3.9], [0.77, -5.21], [7.76, -8.27], [9.04, -5.33]] },
    high: 5.4,
    roof: { kind: 'cave', rise: 1.4 },
    skin,
    foes: [
      { id: 'elder_thing', at: [-0.2, 1.4] }, // lurks, half in the ice of a doorway, to its middle; it has been thawing for a week
    ],
    set: [
      { id: 'petrified_door_a', at: [0.6, 3.2] }, // a house door in the ice, tightly shuttered, as the town was left
    ],
  },
  {
    id: 'frieze',
    kind: 'hall',
    at: [-37, 1.2, -42],
    shape: { kind: 'poly', points: [[-3, -13.2], [-0.4, -12.8], [8.4, -4], [8.4, 0], [5.5, 12], [-11, 8]] },
    high: 6,
    roof: { kind: 'flat' },
    skin,
    foes: [
      { id: 'elder_thing', at: [-3, 5] }, // before the panel of the war with the shoggoths, its back to the door
    ],
    set: [
      { id: 'elder_relief_war', at: [2.4, 9.9] }, // the length of the north wall
      { id: 'niche_soapstone_a', at: [-5.6, -4.6] }, // in the western wall, broken
    ],
  },
  {
    id: 'deep_stair',
    kind: 'stair',
    at: [-19, -12, -46],
    shape: { kind: 'rect', wide: 16, long: 16 },
    high: 19.2,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      slab(-8, -8, -5, -5, 1.2), // the head
      flight([-6.5, -5], [-6.5, 5], 1.2, -2.1, 3, { under: 'open', ramp: true }),
      slab(-8, 5, -5, 8, -2.1),
      flight([-5, 6.5], [5, 6.5], -2.1, -5.4, 3, { under: 'open', ramp: true }),
      slab(5, 5, 8, 8, -5.4),
      flight([6.5, 5], [6.5, -5], -5.4, -8.7, 3, { under: 'open', ramp: true }),
      slab(5, -8, 8, -5, -8.7), // the frozen lane's landing
      flight([5, -6.5], [-5, -6.5], -8.7, -12, 3, { under: 'solid', ramp: true }),
    ],
    foes: [
      { id: 'albino_penguin', at: [0, 1] }, // at the bottom, lost, walking into the wall and turning
    ],
    set: [
      { id: 'elder_relief_band_b', at: [-0.4, 7.4] }, // along the foot
    ],
  },
  {
    id: 'span',
    kind: 'hall',
    at: [-63.5, -26, -34],
    shape: { kind: 'rect', wide: 61, long: 61 },
    high: 18.3,
    roof: { kind: 'slabs' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[30.6, 14], [30.6, 10], [3.9, 10.2], [3.9, 13.8]] }, y: -12 }, // the bridge, parapets knee high and broken
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[3.32, 14.41], [3.32, 9.59], [-1.27, 8.1], [-4.1, 12], [-1.27, 15.9]] }, y: -12 }, // the teacher's five-sided stand
      { kind: 'spiral', at: [0, 12], r0: 4, r1: 7.4, y0: -26, y1: -12, from: 250, sweep: 380, ramp: true }, // the ribbed ramp about the pier
    ],
    foes: [
      { id: 'elder_thing', at: [16, -7] }, // standing over the city's image with two arms spread, where the light falls
      { id: 'elder_thing', at: [-16.5, 24] }, // at the map on the north wall by the way out, going along the coast of a sea that is gone
    ],
    cache: [-27.5, -28.4], // an Echo casket, y -26: in the far corner, before the last map, where the drawn land is the stars
    set: [
      { id: 'city_model_block_a', at: [17.5, -19.4] }, // eleven of them turned and set close: the city in stone, waist high, x -58 to -36, z -32 to -8
      { id: 'city_model_tower', at: [21.5, -14] }, // the round tower, in the light
      { id: 'elder_map_panel', at: [0, -29.8] }, // nine of them, on three walls, each nine metres broad
      { id: 'elder_pier_five', at: [-12.5, -18] }, // eight along the walls, carrying the slabs
    ],
  },
  {
    id: 'gallery',
    kind: 'passage',
    at: [-18.8, -12, -59.7],
    shape: { kind: 'rect', wide: 3.2, long: 9.4 },
    high: 4.2,
    roof: { kind: 'barrel', rise: 1.2 },
    skin,
    set: [
      { id: 'elder_cartouche_a', at: [-1.4, 0.3] }, // the last carving before the ice took the floor
    ],
  },
  {
    id: 'plaza',
    kind: 'hall',
    at: [-16, -12, -96],
    shape: { kind: 'round', r: 30.5 },
    high: 22,
    roof: { kind: 'sky' },
    skin,
    decks: [
      { kind: 'spiral', at: [0, 0], r0: 25.4, r1: 30.2, y0: -12, y1: 6, from: 200, sweep: 280, ramp: true }, // the titanic ramp
    ],
    set: [
      { id: 'sledge_expedition_a', at: [-12.6, -17.4] }, // three, huddled in the angle of the ramp's foot, packed and strapped
      { id: 'sledge_bundle_long', at: [-10, -19.4] }, // on the last sledge's tail, under its tarpaulin: nobody need lift it
      { id: 'fuel_can_expedition', at: [-14.6, -15.4] }, // two, by the runners
      { id: 'elder_relief_heroic', at: [19, -22.6] }, // the spiral band, all round the wall over the ramp
      { id: 'elder_corbel_a', at: [-25, 0] }, // under the ramp, every six metres
      { id: 'rubble_ashlar_a', at: [18, 16] }, // before the choked arches; six heaps
    ],
  },
  {
    id: 'tunnels',
    kind: 'passage',
    at: [-62, -26, -135],
    shape: { kind: 'poly', points: [[3.16, 4.16], [-15.55, 15.95], [-17.25, 13.25], [0.84, 1.84], [16.75, -23.45], [19.45, -21.75]] },
    high: 16.8,
    roof: { kind: 'barrel', rise: 0.8 },
    skin,
    decks: [
      flight([16.4, -19.8], [3.4, 0.7], -12, -20, 3.3, { under: 'solid', ramp: true }),
      flight([-0.2, 4.4], [-15, 13.7], -20, -26, 3.3, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[19.45, -21.75], [17.7, -18.97], [15.01, -20.68], [16.75, -23.45]] }, y: -12, under: 'solid' }, // the head
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[0.84, 1.84], [2.08, -0.14], [4.78, 1.58], [3.16, 4.16], [0.65, 5.74], [-1.06, 3.04]] }, y: -20, under: 'solid' }, // the bend
    ],
    foes: [
      { id: 'albino_penguin', at: [9, -8.1], y: -16.6 }, // coming up toward the light it cannot see
      { id: 'albino_penguin', at: [-8, 9.3], y: -22.9 }, // behind it, squawking
    ],
    set: [
      { id: 'rubble_ashlar_a', at: [1.4, 2.4], y: -20 }, // pushed aside at the bend by something broad
    ],
  },
  {
    id: 'swept_way',
    kind: 'passage',
    at: [-86, -26, -100],
    shape: { kind: 'poly', points: [[5.17, 0.43], [-5.3, 34.25], [-9.5, 32.95], [0.83, -0.43], [3.81, -34.49], [8.19, -34.11]] },
    high: 2.6,
    roof: { kind: 'barrel', rise: 2 },
    skin,
  },
  {
    id: 'hatchery',
    kind: 'hall',
    at: [-96, -26, -150],
    shape: { kind: 'round', r: 15.25 },
    high: 0.5,
    roof: { kind: 'dome', rise: 14.75 },
    skin,
    foes: [
      { id: 'albino_penguin', at: [-5, -8] }, // walking about the wall, always the same way
      { id: 'albino_penguin', at: [7, 2] }, // standing with its beak against its breast
      { id: 'albino_penguin', at: [-3, 8] }, // the great one, six feet; it comes at whoever goes near the black arch
    ],
    set: [
      { id: 'penguin_nest_a', at: [-10, 4] }, // three along the wall, one with a cold egg
    ],
  },
  {
    id: 'descent',
    kind: 'passage',
    at: [-76, -40, -188],
    shape: { kind: 'poly', points: [[26.83, 18.6], [23.97, 22.2], [-5.89, -1.4], [-8.5, 6], [-14, 9], [-19, 4.5], [-17.5, -2], [-10.79, -6.86], [-16.35, -21.38], [-12.05, -23.02], [-6.08, -7.41]] },
    high: 17,
    roof: { kind: 'barrel', rise: 2 },
    skin,
    decks: [
      flight([-13.6, -20.6], [-9.2, -9.1], -26, -31, 4.7, { under: 'solid', ramp: true }),
      flight([-3.8, -2.7], [21.5, 17.3], -31, -40, 4.7, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-12.05, -23.02], [-11.44, -21.43], [-15.74, -19.78], [-16.35, -21.38]] }, y: -26, under: 'solid' }, // the mouth
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-7.11, -10.12], [-6.08, -7.41], [-2.66, -4.71], [-5.45, -1.05], [-5.89, -1.4], [-8.5, 6], [-14, 9], [-19, 4.5], [-17.5, -2], [-10.79, -6.86], [-11.43, -8.53]] }, y: -31, under: 'solid' }, // the bend and the side gallery
    ],
    foes: [
      { id: 'elder_thing', at: [-12.6, 2], y: -31 }, // in the side gallery, over the heap of furs, one wing torn: of those who went before, the one that lived
    ],
    box: [-15.8, 3.6], // a box of cartridges, y -31: in the heap of furs
    set: [
      { id: 'elder_cartouche_a', at: [-10.6, -17], y: -27.5 }, // sparse, on the first leg only
      { id: 'fur_heap_expedition', at: [-15, 2.4], y: -31 }, // dropped here because it was too warm
    ],
  },
  {
    id: 'warren',
    kind: 'cave',
    at: [-38, -40, -212],
    shape: { kind: 'oval', wide: 23, long: 15.2 },
    high: 5,
    roof: { kind: 'cave', rise: 5 },
    skin,
    foes: [
      { id: 'albino_penguin', at: [5, -4.4] }, // in a side-passage's mouth, looking back the way it came
      { id: 'elder_thing', at: [-4.5, 4.6] }, // lurks in the south-western side-passage, waiting for what swept the floor, and takes the comer for it
    ],
    set: [
      { id: 'stalactite_cluster_a', at: [2, 0] }, // hung from the roof, nine; none has a fellow under it, for the floor is swept
    ],
  },
  {
    id: 'bore',
    kind: 'passage',
    at: [-9.6, -40, -167],
    shape: { kind: 'poly', points: [[5.89, 38.99], [1.31, 39.41], [-5.89, -38.99], [-1.31, -39.41]] },
    high: 29.6,
    roof: { kind: 'barrel', rise: 2.2 },
    skin,
    decks: [
      flight([-3.4, -37], [3.2, 35], -12, -40, 4.7, { under: 'solid', ramp: true }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-5.89, -38.99], [-1.31, -39.41], [-1.11, -37.21], [-5.69, -36.79]] }, y: -12, under: 'solid' }, // behind the choked arch
    ],
  },
  {
    id: 'palimpsest',
    kind: 'passage',
    at: [-7.6, -40, -210],
    shape: { kind: 'poly', points: [[17.95, -4.29], [18.45, 0.29], [-17.45, 4.29], [-17.95, -0.29]] },
    high: 2.6,
    roof: { kind: 'barrel', rise: 2, across: true },
    skin,
    set: [
      { id: 'old_one_headless_a', at: [4.6, -0.4] }, // four of them within ten metres, not as they fell but as they were let go
      { id: 'palimpsest_panel_a', at: [-6.4, 2.6] }, // both walls, sunk deep
      { id: 'torch_electric_a', at: [2, 0.6] }, // on the floor, dead; its glass toward the bodies
    ],
  },
  {
    id: 'brink',
    kind: 'cave',
    at: [50, -58, -216],
    shape: { kind: 'poly', points: [[-38, -3.5], [-38, -13], [-30, -14], [-8, -15.7], [2, -15.7], [24, -17.5], [37, -17.5], [41, -4], [36, 12], [16, 22], [-10, 22], [-28, 14], [-36, 4]] },
    high: 34,
    roof: { kind: 'night' },
    skin,
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [[-38, -3.5], [-38, -13], [-30, -14], [-30, -6.5], [-35, -3]] }, y: -40, under: 'solid' }, // the brink
      flight([-30, -12.1], [-8, -13.8], -40, -49, 3.8, { under: 'solid', ramp: true }), // the first path
      slab(-8, -15.7, 2, -6, -49, { under: 'solid' }), // the look-out
      flight([2, -13.8], [24, -15.6], -49, -58, 3.8, { under: 'solid', ramp: true }), // the second path
    ],
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[-35.5, 1], [-10, -1], [12, -2], [30, -3], [41, -4], [36, 12], [16, 22], [-10, 22], [-28, 14]] } }, // the sea
    ],
    foes: [
      { id: 'albino_penguin', at: [-6, -3.6] }, // on the shore under the path, among the nests; it only fights for them
      { id: 'albino_penguin', at: [-14, -3.4] }, // another
    ],
    cache: [-30, -2.6], // an Echo casket, y -58: at the shore's western end, in the oldest nest
    set: [
      { id: 'penguin_nest_a', at: [-10, -2.6] }, // a rookery of nine along the water
      { id: 'drowned_tower_a', at: [10, -3.4] }, // five of them, standing in the sea off the shore, 25 to 60 m out (see 7)
    ],
  },
  {
    id: 'abyss',
    kind: 'cave',
    at: [80, -58, -152],
    shape: { kind: 'cave', points: [[-6, 43], [7, 43], [24, 34], [38, 14], [38, -14], [26, -36], [4, -46], [-18, -42], [-34, -26], [-38, -2], [-30, 22], [-18, 36]] },
    high: 30,
    roof: { kind: 'night' },
    skin,
    pits: [
      { kind: 'chasm', at: [0, 0], shape: { kind: 'poly', points: [[24, 34], [38, 14], [38, -14], [26, -36], [4, -46], [-12, -43.4], [-8, -31], [12, -26], [24, -14], [27, 0], [25, 20]] } }, // the sunless sea
    ],
    ring: { at: [0, 0], r: 21 },
    set: [
      { id: 'elder_pier_five', at: [-20, -28] }, // two stand, three lie, where the quay was
      { id: 'drowned_tower_a', at: [11, -24] }, // three, in the sea from (96, -118) outward, black against the vent; the nearest 20 m past the ring
      { id: 'old_one_headless_a', at: [-14, 28] }, // one, small beside the wall
      { id: 'rock_slate_ledge_a', at: [-30, -12] }, // the cliff's foot, and more of it
    ],
  },
];

export const ways: readonly WayDef[] = [
  way('gate', null, { at: [0, 0], y: 0, wide: 4.4, high: 6, head: 'trapezoid' }), // between two leaning walls, a lintel fallen across them
  way('gate', 'star_court', { at: [1.6, -35.6], y: 0, wide: 4, high: 5, head: 'broken' }),
  way('star_court', 'ramp', { at: [4, -59.6], y: 0, wide: 3.6, high: 5, head: 'broken' }),
  way('plaza', 'ramp', { at: [10.74, -79.93], y: 6, wide: 2.6, high: 3.7, head: 'round', kind: 'shortcut' }), // a twelve-foot door of wood gone to stone, a fallen block against it on the tower's side
  way('ramp', 'plaza', { at: [13.13, -84.82], y: 6.9, wide: 5, high: 2.4, head: 'broken', kind: 'balcony' }), // a breach, waist high: one looks down into the well
  way('gate', 'arcade', { at: [-5.4, -20], y: 1.2, wide: 1.8, high: 3, head: 'round' }), // "about six feet wide and ten feet high": the end of a bridge that fell
  way('arcade', 'murals', { at: [-34.8, -20], y: 1.2, wide: 2.6, high: 3.7, head: 'round' }),
  way('murals', 'terraces', { at: [-39.9, -12.4], y: 1.2, wide: 2.4, high: 3.7, head: 'round' }),
  way('terraces', 'observatory', { at: [-20, -11.9], y: 8.4, wide: 2.4, high: 3, head: 'round' }),
  way('observatory', 'gate', { at: [-6.1, -26], y: 8.4, wide: 2.4, high: 3, head: 'round' }), // the tube of the bridge
  way('gate', 'spire', { at: [5, -26], y: 8.4, wide: 2.4, high: 3, head: 'round' }), // the tube goes on
  way('spire', 'sketches', { at: [13, -19], y: -8.7, wide: 1.4, high: 2.3, head: 'broken' }), // hidden (insight 20, as today): a choked doorway that seems one more fall of blocks
  way('spire', 'frozen_lane', { at: [6, -27.1], y: -8.7, wide: 2.4, high: 3, head: 'round' }),
  way('frozen_lane', 'deep_stair', { at: [-10.4, -39.5], y: -8.7, wide: 2.4, high: 3, head: 'round' }),
  way('murals', 'frieze', { at: [-39.4, -27.6], y: 1.2, wide: 2.4, high: 3.7, head: 'round' }),
  way('frieze', 'deep_stair', { at: [-27.8, -39.6], y: 1.2, wide: 2.4, high: 3.7, head: 'round' }),
  way('deep_stair', 'span', { at: [-30, -46], y: -12, wide: 3, high: 3.7, head: 'round' }),
  way('deep_stair', 'gallery', { at: [-18.8, -54.5], y: -12, wide: 2.6, high: 3.4, head: 'round' }),
  way('gallery', 'plaza', { at: [-18.8, -65], y: -12, wide: 2.4, high: 2.2, head: 'round' }), // "a surprisingly low arch"
  way('plaza', 'tunnels', { at: [-43.02, -111.6], y: -12, wide: 2.8, high: 2.9, head: 'round' }), // an archway from which much debris has been cleared
  way('span', 'swept_way', { at: [-80, -65.1], y: -26, wide: 3.6, high: 3.7, head: 'round' }),
  way('swept_way', 'hatchery', { at: [-93.6, -134.3], y: -26, wide: 2.4, high: 2.4, head: 'round' }),
  way('tunnels', 'hatchery', { at: [-79.6, -150.4], y: -26, wide: 2.4, high: 2.4, head: 'round' }),
  way('hatchery', 'descent', { at: [-90.6, -165.2], y: -26, wide: 4.6, high: 4.4, head: 'round' }), // the one black arch, "nearly fifteen feet"
  way('descent', 'warren', { at: [-49.8, -209], y: -40, wide: 4.4, high: 4.4, head: 'round' }),
  way('warren', 'palimpsest', { at: [-26, -212], y: -40, wide: 4.4, high: 4.4, head: 'round' }),
  way('bore', 'plaza', { at: [-13.28, -127.08], y: -12, wide: 2.6, high: 3, head: 'round', kind: 'shortcut' }), // a choked archway: the wedge-stone is pushed out from behind and the fall runs down into the tower
  way('bore', 'palimpsest', { at: [-5.9, -206.9], y: -40, wide: 4, high: 4.2, head: 'round' }),
  way('palimpsest', 'brink', { at: [11.3, -208], y: -40, wide: 4.2, high: 4.2, head: 'round' }),
  way('brink', 'abyss', { at: [80.5, -196.7], y: -58, wide: 3.4, high: 4, head: 'round' }), // a bore through the headland; the mist stands in it
];
