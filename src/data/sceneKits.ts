/**
 * The pieces built for the secrets' scenes (2026-12-25; docs/POI_SCENES.md; render/scenes/*.ts draws them): their sizes, so that the
 * simulation can give each its collider without a renderer. As data/setKits.ts: `w` and `d` half extents, `h` the height. Data only.
 */

import type { Solid } from './models/index';
import type { SetKit } from './setKits';

export const SCENE_KITS: Readonly<Record<string, SetKit>> = {
  // Graves (render/scenes/graves.ts)
  sc_light: { w: 0.05, d: 0.05, h: 0.1, walk: true }, // a light alone, hung wherever it is put
  sc_candles: { w: 0.3, d: 0.3, h: 0.34, walk: true },
  sc_shroud: { w: 0.98, d: 0.42, h: 0.42, walk: true, room: true },
  sc_vault_stair: { w: 2.1, d: 1.9, h: 1.3 },
  sc_burrow: { w: 2.6, d: 2.2, h: 2.2 },
  sc_mummy: { w: 0.42, d: 0.42, h: 1.25, round: true },
  sc_prints: { w: 1.2, d: 3, h: 0.08, walk: true },
  sc_hollow: { w: 1.6, d: 1.1, h: 0.9, walk: true },
  // Doors and walls (doors.ts)
  sc_door: { w: 1, d: 0.42, h: 3 },
  sc_wainscot: { w: 2.2, d: 0.18, h: 2.6 },
  sc_low_doors: { w: 3.2, d: 0.7, h: 3 },
  sc_frieze: { w: 3.2, d: 0.5, h: 4.4 },
  sc_trap: { w: 2.6, d: 2.6, h: 1.7 },
  sc_zann_stair: { w: 1.4, d: 3.4, h: 6.8 },
  sc_leng_hut: { w: 2.3, d: 2.1, h: 3 },
  sc_facet: { w: 1.5, d: 1.5, h: 6.5, round: true },
  // The country and the shore (country.ts)
  sc_hop_poles: { w: 4.6, d: 0.3, h: 4.8 },
  sc_bird_tree: { w: 0.55, d: 0.55, h: 8, round: true },
  sc_birds: { w: 1.4, d: 0.12, h: 0.3, walk: true },
  sc_reeds: { w: 0.62, d: 0.62, h: 1.9, walk: true },
  sc_net_rack: { w: 2.2, d: 0.7, h: 2.3 },
  sc_slipway: { w: 1.6, d: 5, h: 0.5, walk: true, room: true },
  sc_kennel: { w: 0.55, d: 0.95, h: 1.05 },
  sc_letter_box: { w: 0.2, d: 0.3, h: 1.45 },
  sc_easel: { w: 0.5, d: 0.5, h: 1.9 },
  sc_bill_board: { w: 1.1, d: 0.16, h: 2.5 },
  sc_strange_body: { w: 1.5, d: 0.95, h: 0.75, walk: true, room: true },
  sc_counter: { w: 1.3, d: 0.42, h: 1.75 },
  sc_gold_heap: { w: 1.2, d: 1, h: 0.85, round: true },
  sc_bone_drift: { w: 1, d: 0.8, h: 0.35, walk: true },
  sc_hooks: { w: 0.8, d: 0.1, h: 3, walk: true },
  // The ice, the elder cities, the black worlds (cold.ts)
  sc_flat_tent: { w: 2.1, d: 1.8, h: 0.72 },
  sc_sledge: { w: 0.52, d: 1.6, h: 0.86 },
  sc_star_mound: { w: 0.85, d: 0.85, h: 0.34, round: true, walk: true, room: true },
  sc_peak: { w: 5.5, d: 4.5, h: 18 },
  sc_bore: { w: 5.4, d: 3.2, h: 8 },
  sc_cylinder_shelf: { w: 2.4, d: 0.42, h: 3.8 },
  sc_brain: { w: 0.3, d: 0.3, h: 1.3, round: true },
  sc_black_stone: { w: 1.25, d: 0.9, h: 3.3 },
  sc_nest: { w: 2.2, d: 2.2, h: 0.95, round: true },
  sc_fused: { w: 0.7, d: 0.6, h: 0.28, walk: true },
  sc_field_glass: { w: 0.45, d: 0.45, h: 1.55, round: true },
  // Dream and the outer courts (dream.ts)
  sc_face: { w: 6, d: 3, h: 11 },
  sc_bokrug: { w: 0.9, d: 0.9, h: 2.7, round: true },
  sc_cat: { w: 0.16, d: 0.24, h: 0.55, walk: true },
  sc_robe: { w: 0.5, d: 0.5, h: 2.1, round: true },
  sc_tally_tree: { w: 1.05, d: 1.05, h: 13, round: true },
  sc_still_lamp: { w: 0.45, d: 0.45, h: 1.6, round: true },
  sc_flute_reeds: { w: 1.4, d: 1, h: 3, walk: true },
  sc_dancer: { w: 0.62, d: 0.62, h: 2, round: true, foot: 0.3 },
  sc_seats: { w: 2, d: 0.42, h: 1.05 },
  sc_throne: { w: 2.3, d: 2.1, h: 8.5 },
  sc_fungus_ring: { w: 2.2, d: 2.2, h: 0.7, round: true, walk: true, room: true },
  sc_council: { w: 1.5, d: 0.75, h: 1.05 },
  sc_dream_lamp: { w: 0.42, d: 0.42, h: 3.2, round: true },
  sc_rite_cloth: { w: 1, d: 0.75, h: 0.4, walk: true, room: true },
  sc_feelers: { w: 1, d: 1, h: 3, round: true, foot: 0.7 },
  sc_fangs: { w: 0.8, d: 0.8, h: 2.6, round: true },
  sc_ivy: { w: 1.8, d: 0.16, h: 3.2, walk: true },
  sc_weed: { w: 1.6, d: 0.14, h: 2.4, walk: true },
  sc_bank: { w: 2.6, d: 0.9, h: 0.8, walk: true },
  sc_bubbles: { w: 1.1, d: 1.1, h: 1.7, round: true },
  // Worked stone, and broken boards (stone.ts)
  sc_dais: { w: 2.2, d: 2.2, h: 0.42, walk: true },
  sc_monolith: { w: 0.85, d: 0.5, h: 6.2 },
  sc_slab: { w: 2.1, d: 0.7, h: 6 },
  sc_runnel: { w: 1.7, d: 0.42, h: 0.26, walk: true },
  sc_boards: { w: 0.9, d: 0.7, h: 0.2, walk: true },
  sc_lightless: { w: 4.2, d: 4.2, h: 23, round: true },
  // Father Iwanicki's (2026-12-29, render/scenes/masonry.ts): the wall he kneels at, and what it is to be built of
  sc_new_wall: { w: 1.44, d: 0.24, h: 0.58 },
  sc_brick_stack: { w: 0.88, d: 0.46, h: 0.38 },
};

/**
 * What a baked model is solid in where a scene stands it, read from its faces again: its own boxes shut a door that is drawn open (2026-12-25, the barn at
 * Bishop's, a room with no way out, and the arch of a garden: the lintel had been joined to the wall under it). In the model's own frame, as `MODEL_INFO`'s are.
 */
export const SCENE_SOLIDS: Readonly<Record<string, readonly Solid[]>> = {
  wf_barn: [
    [-3.8, 3.7, 1.4, 0.14, 0, 3], // its front, either side of the doorway, and over it
    [2.5, 3.7, 2.7, 0.14, 0, 3],
    [-1.3, 3.7, 1.1, 0.14, 1.78, 3],
    [0, -3.65, 5.2, 0.16, 0, 3],
    [-4.95, 0, 0.14, 3.7, 0, 3],
    [4.95, 0, 0.16, 3.7, 0, 3],
    [0, 0, 5.3, 3.9, 3, 6.05], // the roof
    [4, -2.95, 1, 0.65, 0, 1.9], // what has come down in its corner
    [4.3, -1.85, 0.6, 0.45, 0, 1.9],
    ...[-3.2, 3.2].flatMap((x) => [-1.4, 1.3, 3.1].map((z): Solid => [x, z, 0.16, 0.16, 0, 3])), // the posts of its bays
  ],
  tr_arch: [
    [-1, 0, 0.2, 0.144, 0, 2.4],
    [1, 0, 0.2, 0.144, 0, 2.4],
    [0, 0, 0.8, 0.144, 1.8, 2.4],
  ],
};
