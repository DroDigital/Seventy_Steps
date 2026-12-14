/**
 * The sets of the boss halls of the waking world's great dungeons (round 62; data/arenaSets.ts' pieces, placed by world/hallSet.ts): what
 * each horror's room holds, drawn from its own story, in the hall's frame (0° the way in, 180° the far wall, the share a part of the
 * hall's half breadth). The middle of a hall stays clear for the fight; a piece is kept off what the room has (its walls, pillars,
 * doorways, its Elder Sign and gate) and under its roof. Data only.
 */

import { at, put, ring, scatter, wall, type ArenaSet } from './arenaSets';

export const EARTH_HALLS: Readonly<Record<string, ArenaSet>> = {
  // The Witch House's garret (2026-12-13, the tale's): Gilman's room under the roof, its north wall leaning in to the low ceiling's fall
  // (render/lore/wakingAWitch.ts builds the slant, the violet seam, the bones and the dream's shapes adrift); along its other walls the
  // hag's litter, trunks and boxes kept clear of the slant, his iron cot and his table with the spiky image on it.
  keziah_mason: {
    puts: [
      put('rh_plank', scatter(8, [0.8, 0.96], { face: 'free' }), { walk: true, size: 1.4 }), // boards off the walls (round 79: Elegant Crow's Retro Modular House, CC0)
      put('rh_boarded_window', wall(0.972, 14, { walls: [90, 270], face: 'wall' }), { hung: true, join: true, size: 1.2 }),
      put('rh_shutter', wall(0.972, 14, { walls: [0], face: 'wall' }), { hung: true, join: true }), // (the far wall is the slant's: nothing hangs on it)
      put('wa_kez_cot', at(0.9, 262, { face: 90 }), { size: 1.2 }),
      put('wa_kez_table', at(0.88, 100, { face: 270 }), { size: 1.25 }),
      put('wa_kez_seep', at(0.981, 209.2), { walk: true, lift: 2.9 }), // the violet light where the slant's boards are pried apart (render/lore/wakingAWitch.ts draws the seam)
      put('wa_kez_seep', at(0.88, 193.1), { walk: true, lift: 2.9 }),
      put('wa_kez_seep', at(0.88, 166.9), { walk: true, lift: 2.9 }),
      put('wa_kez_seep', at(0.942, 155.5), { walk: true, lift: 2.9 }),
      put('chest', ring(0.93, 3, { arc: [45, 135], face: 'out', jitter: 12 }), { size: [1.1, 1.5] }),
      put('chest', ring(0.93, 2, { arc: [225, 300], face: 'out', jitter: 12 }), { size: [1.1, 1.5] }),
      put('crate', scatter(3, [0.82, 0.97], { arc: [40, 140], face: 'free' }), { size: [1, 1.4] }),
      put('crate', scatter(2, [0.82, 0.97], { arc: [220, 320], face: 'free' }), { size: [1, 1.4] }),
      put('barrel', scatter(2, [0.84, 0.97], { arc: [60, 140] }), { size: 1.2 }),
      put('barrel', scatter(2, [0.84, 0.97], { arc: [220, 300] }), { size: 1.2 }),
      put('bench', at(0.93, 125, { face: 'in' }), { size: 1.2 }),
      put('skeleton', at(0.84, 205, { face: 'free' }), { size: 0.9 }),
      put('bowl', scatter(3, [0.8, 0.95], { face: 'free' }), { walk: true, size: 1.5 }),
    ],
  },
  // Sentinel Hill's summit (2026-12-13, the tale's: "the tall stone pillars" in their rough ring about "the great table-like rock"): the
  // ring of rough-hewn pillars of the hill's own grey stone (render/lore/wakingASentinel.ts), the table-stone larger, the May-Eve bonfire
  // built up beside it, a few of the older stones, rocks left where they fell. The Horror's swath, the old fires and the bones are the
  // room's own (the same file).
  dunwich_horror: {
    puts: [
      put('sh_altar', at(0.95, 150, { face: 'in' }), { heart: true, size: 1.3, tint: [0.62, 0.6, 0.56], keep: 0.3 }), // the table-stone, rough and old (round 79: Theo Clarke's, CC BY)
      put('wa_sen_pyre', at(0.904, 229.2, { face: 'in' }), { size: 1.1 }), // built up in the old fire-ring there (the far end is kept clear: world/hallSet.ts)
      put('wa_sen_embers', at(0.904, 32.4), { walk: true }), // the rim fires that still burn, each in the ring of stones render/lore/wakingASentinel.ts lays there
      put('wa_sen_embers', at(0.904, 130.8), { walk: true }),
      put('wa_sen_embers', at(0.904, 327.6), { walk: true }),
      put('nt_menhir_a', ring(0.87, 3, { arc: [70, 290], add: 20, jitter: 6 }), { size: 0.7 }), // older, lesser stones within the ring (docs/HALL_MIXES.md's best mix)
      put('wa_sen_pillar', ring(0.93, 11, { jitter: 4, face: 'in' }), { size: [0.9, 1.08] }),
      put('rocks_tall', scatter(3, [0.9, 1.2], { arc: [70, 290] }), { size: 0.7 }),
    ],
  },
  // The reef temple under the water: the hulls of what the Deep Ones took, rubble and kelp, heads of the idol fallen from its walls, the bones of fish.
  father_dagon: {
    puts: [
      put('rowboat', at(0.85, 280, { face: 'free' }), { size: 0.4 }), // a wreck washed in (round 79: it stands where the hall has room for it; round 127: its room is at 280 now, and it and the rocks are laid before the coral, which would take their places)
      put('rocks_sand_a', at(0.9, 100), { size: [0.5, 0.7] }),
      put('yh_coral_a', scatter(3, [0.84, 0.97], { face: 'free' }), { size: [1.5, 2], keep: 0.7 }), // coral grown over the sunken stone (round 79; round 127: laid after the wreck and the rocks, as the temple turned to face its causeway)
      put('yh_coral_b', scatter(3, [0.84, 0.97], { face: 'free' }), { size: [1.5, 2.1], keep: 0.7 }),
      put('yh_coral_c', scatter(2, [0.84, 0.97], { face: 'free' }), { size: [1.3, 1.7], keep: 0.7 }),
      put('sw_pipe_big', ring(0.96, 5, { arc: [60, 300] }), { size: 1.2, tint: [0.3, 0.38, 0.36] }), // the drowned city's drains and tidal grilles
      put('sw_grille', at(0.95, 210, { face: 'wall' }), { heart: true, size: 1.05, tint: [0.34, 0.4, 0.38] }),
      put('sw_bars', at(0.95, 150, { face: 'wall' }), { heart: true, size: 1, tint: [0.34, 0.4, 0.38] }),
      put('sw_support', scatter(4, [0.88, 0.98], { arc: [60, 300], face: 'free' }), { size: 1.1, tint: [0.36, 0.42, 0.4] }),
      put('statue_head', ring(0.93, 4, { arc: [100, 260], face: 'in' }), { size: [0.8, 1.1], tint: [0.45, 0.55, 0.5] }),
      put('fish', scatter(7, [0.8, 0.97], { face: 'free' }), { walk: true, size: 1.6 }),
      put('lily', scatter(6, [0.8, 0.98], { face: 'free' }), { walk: true, size: 1.6 }),
      put('barrel', scatter(3, [0.86, 0.97], { arc: [90, 270] }), { size: 1.2 }),
      put('column', ring(0.97, 4, { arc: [60, 300] }), { size: 0.8 }),
      put('wa_yh_efflor', scatter(7, [0.82, 0.95], { arc: [40, 320], face: 'free' }), { size: [0.8, 1.3] }), // the brachiate efflorescences of its gardens (2026-12-13: render/lore/wakingAYhanthlei.ts, with the palace over the far wall)
    ],
  },
  // Curwen's laboratory: the tables of his work, vessels and a chalice, sealed coffins, a spade and a skeleton on a slab.
  joseph_curwen: {
    puts: [
      put('wa_cur_altar', at(0.88, 90, { face: 'in', side: 5.5 }), { size: 1.1 }), // the altar on its dais under the Dragon's Head, the kylix of saltes on it (2026-12-13: render/lore/wakingACurwen.ts; on the side wall in the bay between its middle pillars, the far wall's middle being kept clear), stood first
      put('wa_cur_brazier', at(0.93, 90, { side: 2.9 }), { walk: true }), // a bronze brazier burning either side of it
      put('wa_cur_brazier', at(0.93, 90, { side: 8.1 }), { walk: true }),
      put('kc_gate_bars', at(0.95, 150, { face: 'wall' }), { heart: true, size: 1, tint: [0.34, 0.34, 0.36], keep: 0 }), // the barred pens (round 79: Kenney's Modular Cave Kit, CC0)
      put('lb_retort', scatter(2, [0.8, 0.94], { face: 'free', arc: [130, 400] }), { size: 2, keep: 0.7 }), // his glass, stoppered and grey with dust (round 79; 2026-12-13: kept off the altar's side)
      put('lb_florence', scatter(3, [0.8, 0.94], { face: 'free', arc: [130, 400] }), { size: [1.8, 2.3], keep: 0.7 }),
      put('lb_round', scatter(2, [0.8, 0.94], { face: 'free', arc: [130, 400] }), { size: 2, keep: 0.7 }),
      put('lb_reagent', scatter(3, [0.8, 0.94], { face: 'free', arc: [130, 400] }), { size: [1.9, 2.4], keep: 0.7 }),
      put('lb_stand', at(0.9, 150, { face: 'free' }), { size: 2, keep: 0.5 }),
      put('lb_burner', scatter(1, [0.84, 0.93], { face: 'free', arc: [130, 400] }), { size: 2.2, keep: 0.5 }),
      put('sw_grille', at(0.95, 210, { face: 'wall' }), { heart: true, size: 1.1, tint: [0.34, 0.34, 0.36] }), // the barred pens
      put('pd_chain', scatter(6, [0.86, 0.97], { face: 'free' }), { size: 0.5, lift: 4.3 }), // chains from the vault
      put('altar_stone', at(0.9, 265, { face: 'in' }), { size: 1.1 }),
      put('urn', scatter(8, [0.82, 0.97], { face: 'free' }), { size: [1, 1.5] }),
      put('coffin', at(0.93, 270, { face: 90 }), { size: 1.2 }),
      put('coffin', at(0.93, 90, { face: 270 }), { size: 1.2 }),
      put('barrel', scatter(3, [0.86, 0.97], { arc: [110, 250] }), { size: 1.2 }),
      put('skeleton', at(0.86, 180, { face: 'free' }), { size: 0.9 }),
      put('shovel_dirt', at(0.9, 145, { face: 'free' }), { size: 1.2 }),
      put('chalice', scatter(3, [0.8, 0.94], { face: 'free' }), { walk: true, size: 1.6 }),
    ],
  },
  // The abandoned church's steeple room: pews in their rows gone to rot, a cross taken down, a statue, no light at all (it lives in the dark).
  haunter_of_the_dark: {
    puts: [
      put('cb_bell', at(0.45, 150, { face: 'in' }), { size: 1.5, lift: 3.3, tint: [0.5, 0.4, 0.26], keep: 0.35 }), // the bell hung in the dark steeple, its rope gone (round 79: vertexgrocer's, CC BY)
      put('ca_column_small', ring(0.96, 6, { arc: [50, 310] }), { size: 1, tint: [0.4, 0.4, 0.44] }), // the nave's last columns (round 79)
      put('ca_railing', ring(0.97, 6, { arc: [110, 250], face: 'in' }), { size: 1.4, join: true, tint: [0.36, 0.36, 0.4] }),
      put('bench', ring(0.92, 6, { arc: [60, 120], face: 'in' }), { size: 1.3 }),
      put('bench', ring(0.92, 6, { arc: [240, 300], face: 'in' }), { size: 1.3 }),
      put('cross', at(0.925, 90, { face: 'in' }), { size: 1.5 }),
      put('statue_column', ring(0.94, 4, { arc: [70, 290] }), { size: 0.9 }),
      put('urn', scatter(4, [0.82, 0.96], { face: 'free' }), { size: 1.2 }),
      put('grave_broken', at(0.815, 60, { mirror: true, face: 'free' })),
    ],
  },
  // Akeley's study in the farmhouse: the cylinders the Mi-Go carry brains in, crates and a chest.
  whisperer: {
    puts: [
      put('og_gramophone', at(0.9, 120, { face: 'in' }), { size: 1.5 }), // the sound apparatus of the study (round 79: KIFIR's, CC BY)
      put('rh_window', wall(0.972, 16, { walls: [90], face: 'wall' }), { hung: true, join: true, size: 1.2 }), // the farmhouse's windows and shutters (round 79)
      put('rh_shutter', wall(0.972, 14, { walls: [270], face: 'wall' }), { hung: true, join: true }),
      put('rh_plank', scatter(4, [0.8, 0.96], { face: 'free' }), { walk: true, size: 1.4 }),
      put('mg_jar', ring(0.9, 6, { arc: [60, 300], face: 'in' }), { size: 1.8, keep: 0.1, tint: [0.42, 0.46, 0.5] }), // the brain cylinders (round 79: Mad_Lobster_Workshop's, CC BY)
      put('mg_jar', scatter(3, [0.8, 0.94], { face: 'free' }), { size: 1.5, keep: 0.1, tint: [0.42, 0.46, 0.5] }),
      put('pipes', ring(0.92, 7, { arc: [70, 290] }), { size: 0.33, glow: 'green' }),
      put('crate', scatter(5, [0.82, 0.97], { arc: [50, 310], face: 'free' }), { size: [1, 1.4] }),
      put('chest', at(0.94, 130, { face: 'in' }), { size: 1.3 }),
      put('barrel', scatter(3, [0.86, 0.97], { arc: [90, 270] }), { size: 1.2 }),
      put('bench', at(0.93, 235, { face: 'in' }), { size: 1.2 }),
    ],
  },
  // The Old Ones' city under the ice: columns of a cut that is no one's, obelisks, ring-statues, hexagonal pedestals with a pale glow.
  shoggoth: {
    puts: [
      put('kc_gate_rock', at(0.57, 90, { face: 'wall' }), { heart: true, size: 0.95, tint: [0.14, 0.14, 0.18], keep: 0 }), // the black tunnel mouth (round 79: Kenney's Modular Cave Kit, CC0)
      put('yh_coral_c', at(0.89, 60, { mirror: true, face: 'free' }), { size: 2.3, tint: [0.18, 0.18, 0.22], keep: 0.1 }), // black growths of the city's cold (round 79)
      put('yh_coral_a', scatter(2, [0.86, 1], { arc: [60, 300], face: 'free' }), { size: [2, 2.5], tint: [0.18, 0.18, 0.22], keep: 0.1 }),
      put('column', ring(0.95, 6, { arc: [50, 310] }), { size: 0.8 }),
      put('statue_obelisk', at(0.95, 130, { face: 'front' }), { size: 0.8 }),
      put('statue_ring', ring(0.9, 4, { arc: [80, 280], face: 'in' }), { size: 1.3 }),
      put('hexped', scatter(5, [0.82, 0.96], { face: 'free' }), { size: 1.3, glow: 'purple' }),
      put('rocks_tall', scatter(3, [0.9, 1.15], { arc: [70, 290] }), { size: 0.6 }),
    ],
  },
  // The Elder Things' vault: fallen fragments of a star's stone, pedestals, ring-statues and columns broken before their time.
  flying_polyp: {
    puts: [
      put('uv_armillary', at(0.95, 150, { face: 'in' }), { heart: true, size: 1.4, tint: [0.6, 0.45, 0.28], keep: 0.3 }), // a resonator of the Great Race's bronze (round 79: KRei's, CC BY)
      put('bookcase', ring(0.97, 5, { arc: [60, 300], face: 'in' }), { size: 1.4, tint: [0.34, 0.36, 0.42] }), // their record cases, remade from shelves (built: render/setShapesBooks.ts)
      put('meteor', ring(0.9, 4, { arc: [70, 290], jitter: 10 }), { size: [0.8, 1.2], glow: 'purple' }),
      put('hexped', ring(0.95, 5, { arc: [50, 310] }), { size: 1.2, glow: 'purple' }),
      put('statue_ring', at(0.94, 180, { face: 'in' }), { size: 1.3 }),
      put('column', scatter(4, [0.88, 0.99], { arc: [60, 300] }), { size: [0.6, 0.85] }),
    ],
  },
};
