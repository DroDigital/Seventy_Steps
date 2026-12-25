/**
 * The new pictures of the store's page (2026-12-25): a horror in its ring (BOSSES), a place in each of the realms (PLACES), and what else the
 * game is (MORE). Each is a shot of shoot.mjs: bossShot's, placeShot's or, with `pos`, exactShot's; what their names mean is told there.
 * The live page's own pictures, taken again from the same spots, are live.mjs; the moving ones gifs.mjs.
 */
const calm = { low: 0.6, bank: 0.3 };

export const BOSSES = [
  // (he comes up out of the sea in six seconds from the moment that he is roused: the first is of the fifth of them)
  { name: 'cthulhu_rises', boss: 'cthulhu', rises: true, intro: 3.2, settle: 1.7, at: [6, -1], turn: -0.15, eye: [43, 9.5, 1.1], aim: [33, 9.5, 4.4], man: [37.6, 11.2], fov: 62, bright: 1.45, mist: { low: 0.6, haze: 0.8 } },
  { name: 'cthulhu', boss: 'cthulhu', rises: true, intro: 8, at: [-8, 0], eye: [43, 9.5, 1], aim: [33, 9.5, 3.4], man: [37, 11.4], fov: 66, bright: 1.45, mist: { low: 0.5, haze: 0.8 } },
  { name: 'azathoth', boss: 'azathoth', bright: 1.3 },
  { name: 'nyarlathotep', boss: 'nyarlathotep', far: 7, bright: 1.25 },
  { name: 'yog_sothoth', boss: 'yog_sothoth', bright: 1.35 },
  { name: 'shub_niggurath', boss: 'shub_niggurath', bright: 1.6, mist: calm },
  { name: 'hastur', boss: 'hastur', bright: 1.35 },
  { name: 'shoggoth', boss: 'shoggoth', bright: 1.35 },
  { name: 'great_ones', boss: 'great_ones', bright: 1.35, side: -1, mist: calm },
  { name: 'the_other_gods', boss: 'other_gods', bright: 1.35, mist: calm },
  { name: 'colour_out_of_space', boss: 'colour_out_of_space', bright: 1.3, far: 11, side: -1, mist: { low: 0.8 } },
  { name: 'mother_hydra', boss: 'mother_hydra', bright: 1.6 },
  { name: 'martins_beach_horror', boss: 'martins_beach_horror', bright: 1.4, side: -1 },
  { name: 'colossus_of_the_pyramids', boss: 'colossus_pyramids', bright: 1.5, far: 27 },
  { name: 'yig', boss: 'yig', bright: 1.6, side: -1, mist: calm },
  { name: 'nug', boss: 'nug', bright: 1.45, mist: calm },
  { name: 'yeb', boss: 'yeb', bright: 1.5, side: -1, mist: calm },
  { name: 'tsathoggua', boss: 'tsathoggua', bright: 1.5, far: 7.5 },
  { name: 'bokrug', boss: 'bokrug', bright: 1.45, side: -1, mist: calm },
  { name: 'zkauba', boss: 'zkauba', bright: 1.45, far: 6.5 },
  { name: 'hypnos', boss: 'hypnos', bright: 1.6, far: 6.5, side: -1 },
  { name: 'ancient_ones', boss: 'ancient_ones', bright: 1.2, far: 6.5, mist: calm },
  { name: 'flying_polyp', boss: 'flying_polyp', bright: 1.9 },
  { name: 'rhan_tegoth', boss: 'rhan_tegoth', bright: 1.7, far: 7, side: -1, mist: calm },
  { name: 'medusa', boss: 'medusa_gorgon', bright: 1.4, far: 5.6, ahead: 3.4, mist: { low: 0.4, bank: 0 } },
  { name: 'keziah_mason', boss: 'keziah_mason', bright: 1.9, far: 6, side: -1 },
  { name: 'daemon_pipers', boss: 'daemon_pipers', bright: 1.5, far: 7 },
];

export const PLACES = [
  { name: 'hub_rotunda', monument: 'hub_rotunda', phase: 0.9, side: 1, bright: 1.45, ahead: 6.5, mist: calm },
  { name: 'arkham_tomb', monument: 'arkham_illegible_tomb', phase: 0.3, side: -1, bright: 1.35, ahead: 6, mist: calm },
  { name: 'arkham_gallows', monument: 'arkham_hangmans_hill', phase: 0.05, side: 1, bright: 1.5, mist: calm },
  { name: 'dunwich_mill', monument: 'dunwich_mill', phase: 0.3, side: -1, bright: 1.3, ahead: 6.5, mist: calm },
  { name: 'innsmouth_wreck', monument: 'innsmouth_sumatra_queen', phase: 0.3, side: -1, bright: 1.5, ahead: 6.5, up: 2.2, mist: { low: 0.7, bank: 0.3 } },
  { name: 'innsmouth_light', monument: 'innsmouth_bygone_light', phase: 0.9, side: 1, bright: 1.35, mist: { low: 0.4, bank: 0.2, haze: 0.7 } },
  { name: 'providence_observatory', monument: 'providence_observatory', phase: 0.3, side: -1, bright: 1.3, ahead: 6.5, mist: calm },
  { name: 'kingsport_mill', monument: 'providence_kingsport_mill', phase: 0.9, side: -1, bright: 1.35, ahead: 6, mist: calm },
  { name: 'vermont_mine', monument: 'vermont_mine', phase: 0.3, side: -1, bright: 1.4, ahead: 6, mist: calm },
  { name: 'vermont_stone_chamber', monument: 'vermont_stone_chamber', phase: 0.9, side: 1, bright: 1.45, ahead: 6, mist: calm },
  { name: 'antarctic_waste', pos: [-1878, 1.8, 2094], yaw: 0.36, up: 2.4, fov: 58, man: [0.645, 0.895, 0], tall: 0.3, phase: 0.05, bright: 1.4, settle: 7, mist: { low: 0.6, bank: 0, haze: 0.5 } },
  { name: 'antarctic_needles', monument: 'mountains_needles', phase: 0.9, side: -1, bright: 1.45, ahead: 6, mist: { low: 0.7, bank: 0.3 } },
  { name: 'pnakotus_vaulted_hall', monument: 'pnakotus_vaulted_hall', phase: 0.9, side: 1, bright: 1.4, ahead: 6.5, mist: calm },
  { name: 'pnakotus_platform', monument: 'pnakotus_platform', phase: 0.3, side: -1, bright: 1.3, ahead: 7, mist: calm },
  { name: 'knyan_sealed_gate', monument: 'knyan_sealed_gate', phase: 0.3, side: -1, bright: 1.45, ahead: 7, mist: calm },
  { name: 'knyan_temple_of_tulu', monument: 'knyan_temple_tulu', phase: 0.3, side: 1, bright: 1.45, ahead: 6.5, mist: calm },
  { name: 'dream_moon_temple', monument: 'dream_sixteen_sided', phase: 0.9, side: -1, fx: 0.55, bright: 1.1, ahead: 6, mist: { low: 0.35, bank: 0.1 } },
  { name: 'dream_thon_and_thal', monument: 'dream_thon_and_thal', phase: 0.3, side: -1, bright: 1.3, ahead: 6.5 },
  { name: 'dream_rose_palace', monument: 'dream_rose_palace', phase: 0.05, side: 1, bright: 1.45, ahead: 7, mist: calm },
  { name: 'rlyeh_hundred_pillars', monument: 'rlyeh_hundred_pillars', phase: 0.9, side: -1, bright: 1.5, ahead: 7, far: 26, mist: { low: 0.7, bank: 0.3 } },
  { name: 'yuggoth_pitch_bridge', monument: 'yuggoth_pitch_bridge', phase: 0.05, side: -1, bright: 1.65, ahead: 7, mist: { low: 0.8, bank: 0.4 } },
  { name: 'yuggoth_cylinder_works', monument: 'yuggoth_cylinder_works', phase: 0.3, side: -1, bright: 1.4, ahead: 7 },
  { name: 'beyond_titan_arch', monument: 'beyond_titan_arch', phase: 0.3, side: -1, bright: 1.35, ahead: 7, mist: calm },
  { name: 'beyond_coffin_clock', monument: 'beyond_coffin_clock', phase: 0.3, side: 1, bright: 1.5, ahead: 6, bear: 0.5, mist: calm },
  { name: 'cloud_bell', monument: 'cloud_bell', phase: 0.3, side: -1, bright: 1.15, ahead: 7, mist: { low: 0.15, bank: 0, haze: 0.6 } },
  { name: 'cloud_hermitage', monument: 'cloud_hermitage', phase: 0.9, side: 1, bright: 1.3, ahead: 7, mist: { low: 0.4, bank: 0 } },
  { name: 'black_wood_effigy', monument: 'wood_goat_effigy', phase: 0.3, side: -1, bright: 1.7, ahead: 6, mist: calm },
  { name: 'black_wood_ribs', monument: 'wood_rib_vault', phase: 0.3, side: 1, bright: 1.6, ahead: 6.5, mist: { low: 0.4, bank: 0 } },
  { name: 'pale_lattice_gnomon', monument: 'lattice_gnomon', phase: 0.9, side: 1, bright: 1.3, ahead: 7, mist: calm },
  { name: 'pale_lattice_cage', monument: 'lattice_cage', phase: 0.3, side: -1, bright: 1.2, ahead: 7, mist: { low: 0.4, bank: 0 } },
  { name: 'piping_dark_horn', monument: 'flute_listening_horn', phase: 0.3, side: -1, bright: 1.4, ahead: 6.5, mist: calm },
  { name: 'piping_dark_harp', monument: 'flute_great_harp', phase: 0.9, side: 1, bright: 1.4, ahead: 6, mist: calm },
  { name: 'spheres_mirror_court', monument: 'spheres_mirror_court', phase: 0.3, side: -1, bright: 1.35, ahead: 7, mist: calm },
  { name: 'spheres_great_key', monument: 'spheres_great_key', phase: 0.3, side: -1, bright: 1.35, ahead: 7, bear: 0.3, mist: calm },
  { name: 'court_unlighted_chambers', monument: 'court_unlighted_chambers', phase: 0.3, side: -1, bright: 1.35, ahead: 7, mist: calm },
  { name: 'court_spiral', monument: 'court_spiral', phase: 0.9, side: 1, bright: 1.5, ahead: 6.5, mist: calm },
  { name: 'cavern_of_flame', sign: 'dream_cavern', phase: 0.4, side: 1, bright: 1.5, far: 14, top: 8, ahead: 6, mist: calm },
];

/** `pack`: who stands before him, [who, metres ahead, metres to his right, turned from facing him, its kind]. */
export const MORE = [
  { name: 'deep_ones_at_the_wreck', monument: 'innsmouth_sumatra_queen', phase: 0.3, side: -1, bright: 1.45, mist: { low: 0.35, bank: 0.2 }, weather: 'storm', pack: [['deep_one', 5, -3.4], ['deep_one', 7.5, -5.6, 0.3], ['dagon_priest', 9, -2.6], ['deep_one', 6.5, 0.6, -0.2], ['deep_one', 10, -7.5]] },
  { name: 'ghouls_at_the_tomb', monument: 'arkham_illegible_tomb', phase: 0.3, side: -1, bright: 1.5, mist: { low: 0.4, bank: 0.2 }, pack: [['ghoul', 4.5, -3], ['ghoul', 6.5, -5, 0.3], ['ghoul', 7, -1.2, -0.2], ['ghoul', 9.5, -3.6]] },
  { name: 'mi_go_on_yuggoth', monument: 'yuggoth_pitch_bridge', phase: 0.3, side: -1, bright: 1.6, ahead: 5.5, mist: { low: 0.4, bank: 0.2 }, pack: [['mi_go', 5, -3], ['mi_go', 7.5, -5.4, 0.3], ['mi_go', 8, -0.6, -0.3]] },
  { name: 'star_spawn_of_rlyeh', monument: 'rlyeh_hundred_pillars', phase: 0.3, side: -1, bright: 1.45, ahead: 5.5, mist: { low: 0.6, bank: 0.3 }, pack: [['star_spawn', 9, -4]] },
  { name: 'elder_things_in_the_ice', monument: 'mountains_needles', phase: 0.9, side: -1, bright: 1.45, ahead: 5.5, mist: { low: 0.4, bank: 0 }, pack: [['elder_thing', 3.4, 2.4, 0.2], ['elder_thing', 2.2, -4.2], ['elder_thing', 4.5, -6.4, 0.3]] },
  { name: 'gug_in_the_dreamlands', monument: 'dream_thon_and_thal', phase: 0.3, side: -1, bright: 1.4, ahead: 5.5, mist: { low: 0.5, bank: 0.2 }, pack: [['gug', 8, -4]] },
  { name: 'innsmouth_in_the_storm', monument: 'innsmouth_bygone_light', phase: 0.5, side: 1, bright: 1.5, weather: 'storm', ahead: 6, mist: { low: 0.3, bank: 0, haze: 0.6 } },
];
