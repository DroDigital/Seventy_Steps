/**
 * The sets of the boss halls of the lairs (round 62; data/hallSetsEarth.ts says how they are read): the thirteen rooms where a single
 * horror of the tales is met, each furnished as its tale has it. Data only.
 */

import { at, put, ring, scatter, wall, type ArenaSet } from './arenaSets';

export const LAIR_HALLS: Readonly<Record<string, ArenaSet>> = {
  // Dr Munoz's cold room: the pipes of his cooling machinery, crates and drums, a bench and jars on shelves.
  // 2026-12-12 (lairsA): the gasoline engine and its ammonia absorber at the far wall, the rimed coil banks beside it, the bath he lay
  // in heaped with ice, his desk where the last note was written, the trail from one to the other (render/lore/lairsAMunoz.ts).
  dr_munoz: {
    puts: [
      put('mun_engine', at(0.954, 223.2, { face: 'in' }), { heart: true }), // (the far wall's middle is the gate's: the great pieces stand in the far corners and along the sides)
      put('mun_coil', at(0.954, 136.8, { face: 'in' }), { heart: true }),
      put('mun_bath', at(0.86, 265, { face: 'in' }), { heart: true }),
      put('mun_desk', at(0.858, 98.7, { face: 'in' }), { heart: true }),
      put('rh_door', wall(0.972, 16, { walls: [90], face: 'wall' }), { hung: true, join: true, size: 1.1 }), // a lodging room's door (round 79)
      put('mun_pipes', ring(0.95, 6, { arc: [60, 300] }), { size: [1, 1.15] }), // the cold plant's standpipes, rimed (2026-12-22: Poly Haven's kit of pipes, which stood here since round 79, is a sheet of loose parts: they hung in the air)
      put('ph_compressor', at(0.86, 40, { mirror: true, face: 'in' }), { size: 1.3, tint: [0.55, 0.64, 0.7], keep: 0.35 }), // the cold plant's compressors (round 79: Poly Haven's old military compressor, CC0)
      put('wk_tank', scatter(6, [0.85, 0.89], { arc: [55, 85], face: 'free' }), { size: 0.5, tint: [0.55, 0.64, 0.7], keep: 0.3 }), // the cold plant's own tank (web part, docs/WEB_PARTS.md; 2026-12-08: the first hall a web part stands in)
      put('crate', scatter(3, [0.82, 0.97], { arc: [50, 310], face: 'free' }), { size: [1, 1.4] }),
      put('barrel', scatter(3, [0.84, 0.97], { arc: [80, 280] }), { size: 1.2 }),
      put('urn', scatter(4, [0.8, 0.96], { face: 'free' }), { size: 1.2, tint: [0.62, 0.7, 0.74] }),
    ],
  },
  // Charles Le Sorcier's laboratory: alchemist's vessels everywhere, a chalice and a bowl, a coffin and a skeleton.
  // 2026-12-12 (lairsA): the athanor whose fire never went out at the far wall, the table of the work heaped with gold beside it, gold
  // spilt on the flags (render/lore/lairsAAlchemist.ts).
  charles_le_sorcier: {
    puts: [
      put('alc_athanor', at(0.82, 212, { face: 'in' }), { heart: true }), // (the far wall's middle is the gate's: the athanor and the still flank it)
      put('alc_table', at(1.0, 235.6, { face: 'in' }), { heart: true }),
      put('alc_gold', scatter(4, [0.62, 0.85], { arc: [200, 250], face: 'free' })),
      put('al_still', at(0.95, 150, { face: 'in' }), { size: 2, keep: 0.8 }), // the great still (round 79: FlukierJupiter's, CC BY)
      put('lb_retort', scatter(3, [0.8, 0.95], { face: 'free' }), { size: 2, keep: 0.7 }),
      put('lb_round', scatter(3, [0.8, 0.95], { face: 'free' }), { size: 2, keep: 0.7 }),
      put('lb_florence', scatter(2, [0.8, 0.95], { face: 'free' }), { size: 2, keep: 0.7 }),
      put('lb_stand', at(0.9, 130, { face: 'free' }), { size: 2, keep: 0.5 }),
      put('urn', scatter(6, [0.82, 0.97], { face: 'free' }), { size: [1, 1.6] }),
      put('altar_stone', at(0.92, 50, { face: 'in' }), { size: 1 }),
      put('altar_stone', at(0.92, 310, { face: 'in' }), { size: 1 }),
      put('barrel', scatter(3, [0.86, 0.97], { arc: [90, 270] }), { size: 1.2 }),
      put('coffin', at(0.93, 270, { face: 90 }), { size: 1.2 }),
      put('bones_laid', at(0.9, 300, { face: 'free' }), {}),
      put('chalice', scatter(3, [0.8, 0.94], { face: 'free' }), { walk: true, size: 1.6 }),
      put('bowl', scatter(3, [0.8, 0.94], { face: 'free' }), { walk: true, size: 1.5 }),
    ],
  },
  // The Outsider's mirror room: a ruin of a castle's hall, broken columns, a statue's head, a coffin, a gate hanging, a skeleton.
  // 2026-12-12 (lairsA): the "cold and unyielding surface of polished glass" in its gilded arch on the far wall, candelabra either side,
  // the revellers' two tables of feast thrown down as they fled (render/lore/lairsAOutsider.ts).
  the_outsider: {
    puts: [
      put('out_arch', at(1.0, 270, { face: 'in' }), { heart: true, hung: true }), // (on the left wall's middle: the far wall's is the gate's)
      put('out_candelabrum', at(0.887, 252.9, { face: 'in' }), { heart: true }),
      put('out_candelabrum', at(0.887, 287.1, { face: 'in' }), { heart: true }),
      put('out_feast', at(0.77, 106.4, { face: 'in' }), { heart: true }),
      put('out_feast', at(0.77, 73.6, { face: 'in' }), { heart: true }),
      put('ca_column', ring(0.97, 6, { arc: [50, 310] }), { size: 0.9, tint: [0.62, 0.58, 0.46], keep: 0.1 }), // the ballroom's columns
      put('pd_chandelier', scatter(2, [0.86, 0.97], { face: 'free' }), { size: 1.4, lift: 3, tint: [0.7, 0.58, 0.32], keep: 0.3 }), // fallen from its chain, hung on none
      put(__DEMO__ ? 'altar_stone' : 'statue_head', at(0.93, 135, { face: 'in' }), { size: 0.9, tint: [0.58, 0.6, 0.66] }),
      put('coffin', at(0.93, 40, { mirror: true, face: 'free' }), { size: 1.2 }),
      put('iron_gate', at(0.95, 230, { face: 90 })),
      put('grave_broken', at(0.88, 20, { face: 'free' })), put('grave_broken', at(0.88, 340, { face: 'free' })), // (2026-12-14, the merge: a scatter of three found no room among the hall's new pieces; two set either side of the way in)
      put('bones_laid', at(0.88, 110, { face: 'free' }), {}),
    ],
  },
  // The Hound's ossuary: coffins in their rows, bones, vessels, crosses, a chest with a jade amulet in it, benches.
  // 2026-12-12 (lairsA): St John's grave dug open, the coffin's lid thrown up and the jade amulet on the crushed bones, under the great
  // slate with its winged hound (render/lore/lairsAHound.ts).
  the_hound: {
    puts: [
      put('hnd_stone', at(1.09, 222.6, { face: 'in' }), { heart: true }), // (in the far corner: the far wall's middle is the gate's)
      put('hnd_grave', at(0.862, 236.3, { face: 'in' }), { heart: true }),
      put('pd_pillar_broken', scatter(3, [0.84, 0.97], { face: 'free' }), { size: 1.2 }), // the violated tombs (round 79: Goblinatron's PSX Dungeon, CC BY)
      put('pd_pillar_fallen', at(0.954, 136.8, { face: 'free' }), { size: 1.1 }),
      put('pd_debris', scatter(4, [0.8, 0.96], { face: 'free' }), { walk: true, size: 1.5 }),
      put('pd_spikes', scatter(2, [0.86, 0.97], { arc: [90, 270], face: 'free' }), { walk: true, size: 1.2 }),
      put('coffin', ring(0.92, 6, { arc: [60, 300], face: 'out' }), { size: 1.2 }),
      put('bones_laid', scatter(4, [0.82, 0.97], { face: 'free' }), {}),
      put('urn', scatter(5, [0.82, 0.97], { face: 'free' }), { size: 1.2 }),
      put('cross', at(0.95, 260, { face: 'in' }), { size: 1.2 }),
      put('grave_cross', scatter(3, [0.86, 0.97], { arc: [70, 290], face: 'free' })),
      put('chest', at(0.94, 140, { face: 'in' }), { size: 1.2 }),
      put('bench', at(0.93, 40, { face: 'in' }), { size: 1.2 }),
    ],
  },
  // The attic in Boston where the Unnamable is met: hay and old chests, crates and a slate tomb's tablets.
  // 2026-12-12 (lairsA): the attic window in the gable, its shutter swinging where the thing went out; the horned bones; furniture under
  // its dust sheets (render/lore/lairsAUnnamable.ts).
  the_unnamable: {
    puts: [
      put('unn_window', at(1.0, 90, { face: 'in' }), { heart: true, hung: true }), // (a dormer in the right wall's middle: the far wall's is the gate's)
      put('unn_horned', at(0.784, 199.4, { face: 'free' })),
      put('unn_sheeted', scatter(3, [0.84, 0.95], { arc: [100, 260], face: 'in' })),
      put('rh_boarded_window', wall(0.972, 14, { walls: [90, 270], face: 'wall' }), { hung: true, join: true, size: 1.2 }), // the house's boards
      put('rh_plank', scatter(6, [0.8, 0.96], { face: 'free' }), { walk: true, size: 1.4 }),
      put('ph_roots', scatter(4, [0.8, 0.96], { face: 'free' }), { walk: true, size: 1.6 }), // the willow's roots through the sprung boards (round 79)
      put('chest', ring(0.93, 4, { arc: [60, 300], face: 'out', jitter: 12 }), { size: [1.1, 1.5] }),
      put('crate', scatter(3, [0.82, 0.97], { arc: [50, 310], face: 'free' }), { size: [1, 1.4] }),
      put('hay_bale', scatter(3, [0.86, 0.97], { arc: [90, 270], face: 'free' }), { size: 1.2 }),
      put('barrel', scatter(3, [0.86, 0.97], { arc: [90, 270] }), { size: 1.2 }),
      put('grave_wide', at(0.95, 330, { face: 'in' }), { size: 1.3 }), // (round 127: the attic moved a cell; its room is at 330 now)
    ],
  },
  // The vault in the tomb: niches cut in its walls with the dead in them, urns and a telephone wire's end where it comes down.
  voice_in_the_tomb: {
    puts: [
      put('ph_roots', scatter(5, [0.8, 0.97], { face: 'free' }), { walk: true, size: 1.8 }), // roots through the vault
      put('sw_rubble', scatter(2, [0.82, 0.97], { face: 'free' }), { walk: true, size: 1.4 }),
      put('tp_rubble_1', scatter(2, [0.82, 0.97], { face: 'free' }), { walk: true, size: 1.4 }), // the tomb's own fallen stone (docs/HALL_MIXES.md's best mix; 2026-12-08: all of it was a sewer's concrete)
      put('tp_rubble_2', scatter(2, [0.82, 0.97], { face: 'free' }), { walk: true, size: 1.4 }),
      put('swp_breach', at(0.835, 270, { face: 'in' }), { heart: true }), // 2026-12-12 (lairsA): the slab lifted and the steps going down into the black, the wire over its lip (render/lore/lairsASwamp.ts)
      put('swp_slab', at(0.924, 243.4, { face: 'in' }), { heart: true }),
      put('swp_telephone', at(0.924, 296.6, { face: 'in' }), { heart: true }),
      put('swp_lantern', at(0.658, 277.6, { face: 'free' })),
      put('crypt_small', ring(0.93, 4, { arc: [80, 280], face: 'in' }), { size: 0.85 }),
      put('coffin', scatter(3, [0.84, 0.97], { arc: [70, 290], face: 'free' }), { size: 1.2 }),
      put('urn', scatter(5, [0.82, 0.97], { face: 'free' }), { size: 1.2 }),
      put('wall_ruin', at(0.83, 130, { mirror: true, face: 'in' }), { size: 0.8 }),
      put('grave_cross', scatter(3, [0.86, 0.97], { arc: [70, 290], face: 'free' })),
    ],
  },
  // The cellar of the Shunned House: casks and crates, nitre fungus risen from the floor, the spade of the men who dug, the stain on the earth.
  // 2026-12-12 (lairsA): the doubled-up form in nitre before the great hearth and the pit dug through it to the titan's elbow, the vigil's
  // camp with its Crookes tube and flame-throwers, the carboys of acid, the white fungi (render/lore/lairsAShunned.ts).
  shunned_house_entity: {
    puts: [
      put('shn_form', at(0.718, 215.1, { face: 'in' })),
      put('shn_pit', at(0.924, 221.2, { face: 'in' }), { heart: true }),
      put('shn_vigil', at(0.954, 43.2, { face: 'in' }), { heart: true }),
      put('shn_carboys', at(0.966, 238.8, { face: 'in' }), { heart: true }),
      put('shn_fungi', scatter(6, [0.55, 0.95], { arc: [120, 300], face: 'free' })),
      put('rh_stair', at(0.95, 150, { face: 'wall' }), { heart: true, size: 1.2 }), // the cellar stair
      put('ph_roots', scatter(6, [0.8, 0.97], { face: 'free' }), { walk: true, size: 1.8 }), // roots in the raw cellar
      put('lb_reagent', scatter(4, [0.8, 0.95], { face: 'free' }), { size: [2, 2.4], keep: 0.7 }), // the acid carboys
      put('lb_stand', at(0.9, 215, { face: 'free' }), { size: 2, keep: 0.5 }),
      put('lb_microscope', at(0.9, 140, { face: 'free' }), { size: 2.2, keep: 0.5 }), // the vigil's instruments
      put('barrel', ring(0.93, 6, { arc: [60, 300], jitter: 10 }), { size: 1.3 }),
      put('crate', scatter(4, [0.82, 0.97], { arc: [50, 310], face: 'free' }), { size: [1, 1.3] }),
      put('mu_bracket', wall(0.93, 22, { walls: [90, 180, 270], face: 'wall' }), { hung: true, size: 2, tint: [0.78, 0.8, 0.7] }), // pale shelf fungus on the brick, and at the wall's foot (docs/HALL_MIXES.md's best mix; 2026-12-08: a tall mushroom stood on the floor)
      put('mu_oyster', scatter(4, [0.85, 0.95], { face: 'free' }), { size: 1.6, tint: [0.78, 0.8, 0.7] }),
      put('shovel_dirt', at(0.9, 130, { face: 'free' }), { size: 1.3 }),
      put('wall_ruin', at(0.95, 240, { face: 'in' }), { size: 0.9 }),
      put('log', at(0.9, 324, { face: 'wall' }), { size: 0.9 }), // (2026-12-22: by the way in, where nothing else lies; it lay in the fungus of the side wall)
    ],
  },
  // Suydam's shrine behind the onyx quay ("The Horror at Red Hook"): the carven golden pedestal before the great arch where the avenues of night
  // radiate (render/lore/roomsRedHook.ts), the bridal drapery and the dark mirrors down its sides, lilies of the wedding, the basin of the black water.
  lilith: {
    puts: [
      put('lb_gold_pedestal', at(0.848, 180, { face: 'in', side: 10 }), { heart: true, size: 1.15 }), // the carven golden pedestal and its phosphorescence (2026-12-12)
      put('cu_curtains', wall(0.972, 5.4, { walls: [90, 270], face: 'wall' }), { hung: true, join: true, size: 1.2, tint: [0.88, 0.84, 0.9], keep: 0.4 }), // the bridal canopy's drapery (round 79: Heliona's, CC BY; 2026-12-12: down the sides, the far wall is the arches')
      put('ph_mirror', at(0.95, 115, { face: 'wall' }), { heart: true, size: 1.4, keep: 0.5 }),
      put('ph_mirror', at(0.95, 245, { face: 'wall' }), { heart: true, size: 1.4, keep: 0.5 }), // the dark mirrors by the water
      put('fountain', at(0.826, 180, { face: 'in', side: -14 }), { size: 0.5, tint: [0.34, 0.4, 0.46] }),
      put('lily', scatter(7, [0.82, 0.97], { arc: [40, 320], face: 'free' }), { walk: true, size: 1.6 }),
      put(__DEMO__ ? 'altar_stone' : 'statue_head', ring(0.95, 2, { arc: [130, 230], face: 'in' }), { size: 0.7 }),
      put('column', ring(0.97, 4, { arc: [60, 300] }), { size: 0.75 }),
      put('urn', scatter(5, [0.82, 0.96], { face: 'free' }), { size: 1.2 }),
    ],
  },
  // The Terrible Old Man's room: his table of peculiar bottles, each with its lead on a string, before a dresser of hundreds more along the far
  // wall; his Spanish gold in an open chest; the shutters, his chests, a cannon and an anchor from his clipper days (2026-12-12).
  terrible_old_man: {
    puts: [
      put('lb_bottle_table', at(0.717, 180, { side: -5.5, face: 'in' }), { heart: true, size: 1.2 }), // Jack, Scar-Face, Long Tom, Spanish Joe, Peters and Mate Ellis
      put('lb_gold_chest', at(0.78, 180, { side: 8.5, face: 'in' }), { size: 1.2 }),
      put('rh_shutter', wall(0.972, 14, { walls: [90, 270], face: 'wall' }), { hung: true, join: true }), // the captain's shutters (round 79)
      put('kf_barrels', scatter(3, [0.84, 0.97], { arc: [70, 140], face: 'free' }), { size: 1.4 }),
      put('ph_bottle', scatter(16, [0.78, 0.97], { face: 'free' }), { size: [1.4, 2], keep: 0.8 }), // the bottle gallery
      put('urn', scatter(6, [0.8, 0.97], { face: 'free' }), { size: [0.9, 1.4], tint: [0.5, 0.62, 0.58] }),
      put('chest', ring(0.93, 2, { arc: [110, 250], face: 'in' }), { size: 1.3 }),
      put('cannon', at(-0.848, 180, { side: -14, face: 'in' }), { size: 0.9 }),
      put('px_anchor', at(0.92, 300, { face: 'in' }), { size: 1.1 }),
      put('barrel', scatter(4, [0.84, 0.97], { arc: [220, 300] }), { size: 1.2 }),
      put('flag_pirate', at(0.826, 180, { face: 'in', side: 16 }), { size: 0.8 }),
    ],
  },
  // The Whateleys' upper storey, gutted to the ridge where the twin grew: the barn's timbers, the boarded stalls, Old Whateley's crumbling
  // folios before the far wall, the black ooze the thing left across the boards, the cattle's bones (2026-12-12).
  wilbur_whateley: {
    puts: [
      put('rh_boarded_door', wall(0.972, 14, { walls: [90, 270], face: 'wall' }), { hung: true, join: true, size: 1.5 }), // the boarded stalls (round 79)
      put('kf_pulley', scatter(2, [0.84, 0.96], { face: 'free' }), { walk: true, size: 1.6 }), // the hay pulley
      put('kf_barrels', scatter(3, [0.84, 0.97], { arc: [80, 280], face: 'free' }), { size: 1.4 }),
      put('lb_pen', at(0.82, 150, { face: 'in' }), { heart: true }), // the pen the twin was kept in, burst (2026-12-22: a whole small barn had stood here since round 79)
      put('lb_ooze', scatter(9, [0.25, 0.95], { face: 'free' }), { heart: true, walk: true, size: [0.8, 1.6] }), // where the twin went
      put('lb_folios', scatter(7, [0.82, 0.96], { arc: [130, 230], face: 'free' }), { walk: true, size: [1, 1.4] }), // Old Whateley's books
      put('lb_splinters', at(0.92, 180, { side: 4.2, mirror: true, face: 'free' }), { heart: true }), // the boards it burst out through, and the storm's light through the hole
      put('hay_bale', ring(0.93, 5, { arc: [60, 300], face: 'free', jitter: 12 }), { size: [1, 1.4] }),
      put('crate', scatter(4, [0.82, 0.97], { arc: [50, 310], face: 'free' }), { size: [1, 1.4] }),
      put('bn_ribcage', scatter(2, [0.8, 0.95], { arc: [60, 300], face: 'free' }), { size: 1.6 }), // the cattle's
      put('barrel', scatter(3, [0.86, 0.97], { arc: [90, 270] }), { size: 1.2 }),
      put('bedroll', at(-0.13, 180, { side: -21, face: 270 }), { size: 1.4 }),
      put('cart', at(0.9, 285, { face: 'in' }), { size: 0.9 }),
    ],
  },
  // Old Ephraim Waite's study in Innsmouth: his locked cases of the forbidden books down both sides under the portraits, the window on the sea
  // and Devil Reef (render/lore/roomsWaite.ts), the twin mirror, benches and chests (2026-12-12).
  ephraim_waite: {
    puts: [
      put('lb_telescope', at(0.935, 180, { side: 5.5, face: 'in' }), { heart: true }), // his glass on the reef, and the moon off the sea at his window
      put('ph_mirror', at(0.94, 150, { mirror: true, side: 3, face: 'in' }), { heart: true, size: 1.3, keep: 0.5 }), // the study's twin
      put('bench', ring(0.9, 4, { arc: [70, 290], face: 'in' }), { size: 1.2 }),
      put('chest', scatter(3, [0.82, 0.94], { arc: [70, 290], face: 'free' }), { size: 1.2 }),
      put(__DEMO__ ? 'altar_stone' : 'statue_head', at(0.9, 125, { face: 'in' }), { size: 0.55 }),
      put('lb_folios', scatter(4, [0.8, 0.92], { face: 'free' }), { walk: true, size: 1.2 }),
      put('urn', scatter(5, [0.82, 0.94], { face: 'free' }), { size: 1.2 }),
      put('cross_wood', at(0.826, 180, { face: 'in', side: 20.5 }), { size: 1.4 }),
    ],
  },
  // The studio at the tower's top ("Hypnos"): the marble head, poppy-crowned, ΥΠΝΟΣ on its pedestal, black against the Northern Crown in
  // the great north window (render/lore/roomsHypnos.ts); the dreamer's face in unfinished marble, blocks from the quarry, the couches where
  // they lay with their drugs, the hourglass, poppies on the floor (2026-12-12).
  hypnos: {
    puts: [
      put('lb_hypnos_head', at(0.687, 180, { side: -4.5, face: 'in' }), { heart: true }), // (beside the axis: the way on stands before the window)
      put('lb_sculpt_stand', at(0.935, 180, { side: 5, face: 'in' }), { heart: true }), // the dreamer's modelling stand, in the Northern Crown's light at the north window
      put('ba_bust', scatter(4, [0.84, 0.96], { arc: [70, 140], face: 'in' }), { size: [1.6, 2], tint: [0.82, 0.82, 0.86], keep: 0.2 }), // the dreamer's face in the unfinished marble (round 79: davdadams', CC BY)
      put('uv_hourglass', at(0.848, 180, { face: 'in', side: -10.5 }), { size: 2.2 }), // the hourglass of the dreamer
      put('lb_marble_block', scatter(5, [0.84, 0.95], { arc: [220, 300], face: 'free' }), { size: [0.9, 1.3] }),
      put('lb_couch', at(0.130, 180, { side: -20.5, face: 270 }), { size: 1.1 }),
      put('lb_couch', at(0.130, 180, { side: 20.5, face: 90 }), { size: 1.1 }),
      put('column', ring(0.96, 4, { arc: [60, 300] }), { size: 0.75 }),
      put('lily', scatter(9, [0.6, 0.95], { face: 'free' }), { walk: true, heart: true, size: 1.4, tint: [0.78, 0.3, 0.3] }), // poppies
      put('chalice', scatter(3, [0.8, 0.94], { face: 'free' }), { walk: true, size: 1.6 }),
    ],
  },
  // Erich Zann's garret ("The Music of Erich Zann"): bare boards, the tiny iron bedstead, the dingy washstand, the music-rack with the viol on
  // its chair by the gable window that looks on the void (render/lore/roomsZann.ts), his sheets of music strewn and blown, the iron rail of
  // the stairhead, his trunks (2026-12-12).
  zann_window_thing: {
    puts: [
      put('lb_viol_rack', at(0.8, 160, { face: 'in' }), { heart: true, size: 1.2 }),
      put('lb_sheets_sill', at(0.957, 180, { side: 3.8, mirror: true, face: 'free' }), { heart: true }), // the music fallen under the window, in the light of what is beyond it
      put('lb_iron_bed', at(0.9, 105, { face: 'in' }), { size: 1.1 }),
      put('lb_washstand', at(0.95, 250, { face: 'in' }), { size: 1.1 }),
      put('bookcase', at(0.130, 180, { side: 20.5, face: 90 })),
      put('lb_sheets', scatter(12, [0.3, 0.95], { face: 'free' }), { walk: true, heart: true, size: [0.9, 1.3] }), // his sheets of music, blown about
      put('bookpile', scatter(8, [0.8, 0.96], { face: 'free' }), { walk: true }),
      put('chest', ring(0.93, 2, { arc: [110, 230], face: 'out' }), { size: [1.1, 1.4] }),
      put('crate', scatter(3, [0.82, 0.97], { arc: [50, 310], face: 'free' }), { size: [1, 1.3] }),
      put('iron_fence_broken', at(0.904, 325, { face: 'in' })), // the stairhead's rail, broken
      put('bones_laid', at(0.86, 200, { face: 'free' }), {}),
      put('bowl', scatter(2, [0.8, 0.94], { face: 'free' }), { walk: true, size: 1.5 }),
    ],
  },
};
