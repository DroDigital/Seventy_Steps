/** Greater tier (spec §4): servitor races and elder species. First sight of one costs sanity (Phase 3). */

import { ph, phases, scripted, st, tier } from './kit';

export const GREATER = tier('greater', [
  {
    id: 'mi_go', name: 'Mi-Go', source: 'The Whisperer in Darkness', regions: ['vermont', 'yuggoth', 'dunwich', 'black_wood'], canonLooks: true, voice: 'buzz',
    sprite: { silhouette: 'crustacean', palette: 'fungus', scale: 2.6, eyes: 0, wings: 2, limbs: 6 }, model: { asset: 'mi_go', approved: true, over: 0.25 }, // the tale's pinkish winged crab-fungus, its head an eyeless ellipsoid of feelered rings (docs/creature_models/mi_go.md)
    behavior: { archetype: 'hover_ranged', params: { hover: 1.2 }, attacks: ['migo_nipper', 'migo_seize', 'migo_clatter', 'migo_spore', 'migo_buzz'] }, fliesIn: ['yuggoth'], // (2026-12-04) it flies on Yuggoth; on Earth it walks, with a clumsy hop: its wings are "too poor at steering to be of much use in helping them about on earth"; no higher than the cane reaches (2026-12-25: at the archetype's two metres one took fifty seconds to fell, and two together could not be beaten); its own blows (2026-12-11, Phase 11: data/foeMovesGreater.ts)
    stats: st(550, 60, 64, 4, 1, 5), shunsLight: true, drops: { echoes: 450 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 420 to 710, damage 24 to 101; eased after it was played to 550 and 49; 2026-12-29, damage by its tale: 64)
    eldritchVariant: { sprite: { glow: 'purple' }, model: { skin: 'eldritch' } }, // its head's rings lit violet, never eyes: it has none (its sheet)
  },
  {
    id: 'elder_thing', name: 'Elder Thing', source: 'At the Mountains of Madness', regions: ['mountains'], canonLooks: true, voice: 'piping',
    sprite: { silhouette: 'barrel', palette: 'sea', scale: 2.8, eyes: 5, tentacles: 5, wings: 2 }, model: { asset: 'elder_thing', approved: true, over: 0.25 }, // eight-foot pentaradial barrel-bodied alien with five folding serrated wings and five-sided emitter (docs/creature_models/elder_thing.md)
    behavior: { archetype: 'skirmisher', params: { cooldown: [70, 120] }, attacks: ['elder_whip', 'elder_radiate', 'elder_stride', 'elder_disturb', 'elder_pipe'] }, // round 45: it swung and shot as fast as a deep one (35-70 frames), with five times the health; its own blows (2026-12-16, Phase 13a: data/foeMovesGreater.ts)
    stats: st(640, 80, 60, 3.4, 1.2, 5), drops: { echoes: 500 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 520 to 730, damage 22 to 88; eased after it was played to 640 and 50; 2026-12-29, damage by its tale: 60)
  },
  {
    id: 'shoggoth', name: 'Shoggoth', source: 'At the Mountains of Madness', regions: ['mountains'], canonLooks: true, voice: 'tekeli',
    sprite: { silhouette: 'blob', palette: 'ichor', scale: 4.2, eyes: 12, glow: 'green', amorphous: true }, model: { asset: 'shoggoth', approved: true }, // shapeless tar-black bubble mound with stowed pseudopods and faint green eye-pustules (docs/creature_models/shoggoth.md)
    behavior: { archetype: 'brute', attacks: ['shog_lash', 'shog_engulf', 'shog_slam', 'shog_pustules', 'shog_slime', 'shog_pipe'] }, // its own blows (2026-12-17, Phase 13b: data/foeMovesGreater.ts)
    stats: st(1050, 160, 62, 3.6, 2, 8), drops: { echoes: 900 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 900 to 1120, damage 36 to 54; eased after it was played to 1050 and 48; 2026-12-29, damage by its tale: 62)
    bossVariant: {
      name: 'Elder Shoggoth', sprite: { scale: 9, eyes: 16 }, model: { asset: 'shoggoth_boss' }, stats: { hp: 5200, poise: 150, damage: 58 }, // (2026-12-25, the rebalance: health 2000 to 6000, damage 60 to 65; eased after it was played to 6000 and 58; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 6000 to 5200) its own colossal 12-pod model & §9 reshapes (docs/creature_models/shoggoth.md)
      drops: { echoes: 8000 }, insightOnSight: 2, // its own blows (2026-11-24: data/bossMovesDream.ts), not the shoggoth's
      ...scripted('boss', phases(ph(1, { shoggoth_pseudopods: 2, shoggoth_engulf: 1, shoggoth_crush: 1, shoggoth_eyes: 1, shoggoth_maw: 1 }, { hooks: ['darkness'] }), ph(0.5, { shoggoth_pseudopods: 2, shoggoth_train: 2, shoggoth_eyes: 1, shoggoth_tekeli: 1, shoggoth_ripple: 1 }, { hooks: ['darkness'] }))),
    },
  },
  {
    id: 'star_spawn', name: 'Star-spawn of Cthulhu', source: 'At the Mountains of Madness', regions: ['rlyeh'], canonLooks: true, voice: 'silent',
    sprite: { silhouette: 'cephalopod', palette: 'sea', scale: 4.4, eyes: 2, tentacles: 6, wings: 2 },
    model: { asset: 'star_spawn', approved: true },
    squeeze: { radius: 0.75, height: 2.3, ahead: ['armL', 'armR'], behind: [['sideL', 'sideR'], ['hindL', 'hindR'], ['tailL', 'tailR']], bulk: ['body', 'head', 'mantle'], crowns: ['crown', 'brow', 'mantle'] },
    behavior: { archetype: 'brute', params: { rears: 84 }, attacks: ['spawn_lash', 'spawn_fall', 'spawn_seize', 'spawn_coil', 'spawn_reach', 'spawn_dream'] }, // its own blows (2026-12-21, Phase 17a: data/foeMovesGreater.ts)
    stats: st(1180, 150, 91, 3, 2.5, 8), drops: { echoes: 1000 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 1000 to 1250, damage 40 to 84; eased after it was played to 1180 and 70; 2026-12-29, damage by its tale: 91)
  },
  {
    id: 'yithian', name: 'Yithian', source: 'The Shadow out of Time', regions: ['pnakotus', 'pale_lattice'], canonLooks: true,
    sprite: { silhouette: 'cone', palette: 'bone', scale: 3.4, eyes: 3 },
    model: { asset: 'yithian', approved: true },
    behavior: { archetype: 'caster', attacks: ['yith_bolt', 'yith_beam', 'yith_nip', 'yith_clamp', 'yith_arc', 'yith_probe'] }, // its own blows (2026-12-17, Phase 14a: data/foeMovesGreater.ts)
    stats: st(765, 90, 70, 2.6, 1, 4), drops: { echoes: 600 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 600 to 900, damage 28 to 73; eased after it was played to 765 and 50; 2026-12-29, damage by its tale: 70)
  },
  {
    id: 'flying_polyp', name: 'Flying Polyp', source: 'The Shadow out of Time', regions: ['pnakotus', 'beyond', 'piping_dark', 'spheres'], canonLooks: true, voice: 'whistle',
    sprite: { silhouette: 'blob', palette: 'ichor', scale: 3.6, eyes: 0, tentacles: 8, body: [0.7, 0.22] }, model: { asset: 'flying_polyp', approved: true }, // eyeless half-polypous whistling vortex-sac with 5 circular basal toe-pads and formveil wind ribbons (2026-12-17, Phase 14b: docs/creature_models/flying_polyp.md)
    behavior: { archetype: 'invisible_stalker', attacks: ['polyp_gust', 'polyp_snare', 'polyp_flail', 'polyp_stamp', 'polyp_squall', 'polyp_pipe'] }, // its own blows (2026-12-17, Phase 14b: data/foeMovesGreater.ts)
    stats: st(1010, 120, 51, 5, 2, 6), drops: { echoes: 800 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 800 to 1120, damage 32 to 54; eased after it was played to 1010 and 46; 2026-12-29, damage by its tale: 51)
    bossVariant: {
      name: 'Polyp Swarm', sprite: { scale: 8, tentacles: 14, body: [0.73, 0.25] }, model: { asset: 'flying_polyp_boss' }, stats: { hp: 4350, poise: 150, damage: 75 }, // (2026-12-25, the rebalance: health 1900 to 5150, damage 55 to 72; eased after it was played to 5150 and 66; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 5150 to 4350, damage 66 to 75) its own 5.84 m Elder asset & §9 reshapes under the 6 m vault ceiling (docs/creature_models/flying_polyp.md)
      drops: { echoes: 8000 }, insightOnSight: 2, // its own blows (2026-11-24), not the polyp's
      ...scripted('boss', phases(ph(1, { polyp_wind: 2, polyp_grip: 1, polyp_lash: 1, polyp_gale: 1 }, { hooks: ['decoys'] }), ph(0.5, { polyp_wind: 2, polyp_burst: 1, polyp_lash: 1, polyp_grip: 1, polyp_whistle: 1 }, { hooks: ['decoys', 'control_swap'] }))),
    },
  },
  {
    id: 'gug', name: 'Gug', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands'], canonLooks: true, voice: 'silent', // ("gugs have no voice, but talk by means of facial expression": 2026-12-21, Phase 16b)
    sprite: { silhouette: 'giant', palette: 'charcoal', scale: 6, eyes: 2, limbs: 4 },
    model: { asset: 'gug', approved: true }, // black-furred, two paws to an arm, the mouth from crown to chin (docs/creature_models/gug.md, 2026-12-21, Phase 16b)
    behavior: { archetype: 'brute', attacks: ['gug_talons', 'gug_fists', 'gug_seize', 'gug_stone', 'gug_grimace'] }, // its own blows (2026-12-21, Phase 16b); round 46: a grab it can be guarded against, and less damage (34, was 44) and health (900, was 1100): it was the strongest brute of its tier
    stats: st(1050, 200, 85, 3, 1.5, 5), drops: { echoes: 900 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 900 to 1120, damage 34 to 71; eased after it was played to 1050 and 57; 2026-12-29, damage by its tale: 85)
  },
  {
    id: 'dhole', name: 'Bhole', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'beyond', 'piping_dark', 'spheres'], canonLooks: true,
    sprite: { silhouette: 'serpent', palette: 'pallid', scale: 6, eyes: 0, body: [0.65625, 0.25] }, // 3.9375 m painted idle height, with its established 1.5 m radius
    model: { asset: 'dhole', approved: true }, // one bleached length out of its own coil, swelling and pinching all along (docs/creature_models/dhole.md, 2026-12-21, Phase 16b)
    behavior: { archetype: 'burrower', attacks: ['dhole_maw', 'dhole_length', 'dhole_writhe', 'dhole_slime', 'dhole_tunnel'] }, // its own blows (2026-12-21, Phase 16b)
    stats: st(1400, 220, 70, 3.4, 2, 6), shunsLight: true, drops: { echoes: 1000 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 1200 to 1500, damage 46 to 64; eased after it was played to 1400 and 58; 2026-12-29, damage by its tale: 70)
  },
  {
    id: 'shantak', name: 'Shantak', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'cloud_summit'], canonLooks: true,
    sprite: { silhouette: 'winged', palette: 'stone', scale: 4.6, eyes: 2, wings: 2 }, model: { asset: 'shantak', approved: true }, // horse-headed and scaled, the rime on its wings, hung under a heavy beat (docs/creature_models/shantak.md, 2026-12-21, Phase 16b)
    behavior: { archetype: 'flyer_swoop', attacks: ['shantak_bite', 'shantak_buffet', 'shantak_stoop', 'shantak_skim', 'shantak_toss', 'shantak_scream', 'shantak_nitre'] }, // its own blows (2026-12-21, Phase 16b)
    stats: st(800, 90, 126, 6, 1, 4), drops: { echoes: 500 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 500 to 900, damage 26 to 135; eased after it was played to 800 and 97; 2026-12-29, damage by its tale: 126)
  },
  {
    id: 'formless_spawn', name: 'Formless Spawn of Tsathoggua', source: 'The Mound', regions: ['kn_yan'], canonLooks: true,
    sprite: { silhouette: 'blob', palette: 'ichor', scale: 3, eyes: 0, tentacles: 4 },
    model: { asset: 'formless_spawn', approved: true }, // one soft black surface, four working lobes, violet at the folds (docs/creature_models/formless_spawn.md, 2026-12-18, Phase 15b)
    behavior: { archetype: 'ambusher', attacks: ['nkai_flick', 'nkai_fold', 'nkai_crest', 'nkai_glob', 'nkai_thread'] }, // its own blows (2026-12-18, Phase 15b: data/foeMovesGreater.ts)
    stats: st(865, 100, 98, 3, 2, 6), drops: { echoes: 700 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 700 to 950, damage 30 to 111; eased after it was played to 865 and 75; 2026-12-29, damage by its tale: 98)
  },
  {
    id: 'yekubian', name: 'Yekubian', source: 'The Challenge from Beyond', regions: ['beyond', 'yuggoth', 'pale_lattice', 'court_centre'], canonLooks: true,
    sprite: { silhouette: 'serpent', palette: 'pallid', scale: 3.6, eyes: 1, limbs: 10, glow: 'purple' },
    model: { asset: 'yekubian', approved: true, over: 0.1 }, // a pale grey worm of the tale's own size, reared at a man's height (the feelers of its disc a hand above it), its red spikes about its neck (docs/creature_models/yekubian.md, 2026-12-22, Phase 18a)
    behavior: { archetype: 'mind_thief', attacks: ['yekub_rake', 'yekub_clasp', 'yekub_topple', 'yekub_spark', 'yekub_mirror'] }, // its own blows (2026-12-22, Phase 18a: data/foeMovesGreater.ts)
    stats: st(830, 80, 91, 3, 2, 8), drops: { echoes: 650 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 650 to 980, damage 26 to 156; eased after it was played to 830 and 76; 2026-12-29, damage by its tale: 91)
  },
  {
    id: 'being_from_beyond', name: 'Being from Beyond', source: 'From Beyond', regions: ['providence', 'hub', 'yuggoth', 'beyond', 'cloud_summit', 'black_wood', 'pale_lattice', 'spheres', 'court_centre'], canonLooks: true,
    sprite: { silhouette: 'orb', palette: 'pallid', scale: 2.8, eyes: 0, tentacles: 6, glow: 'purple' },
    model: { asset: 'being_from_beyond', approved: true }, // a soft body: its mass's morphs and six threads (2026-12-03, docs/creature_models/being_from_beyond.md)
    behavior: { archetype: 'invisible_stalker', attacks: ['being_devour', 'being_quiver', 'being_drift'] }, // its own blows (2026-12-02, Phase 3; 2027-01-02, the third: data/foeMovesGreater.ts)
    stats: st(420, 40, 14, 4, 3, 8), drops: { echoes: 400 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 400 to 520, damage 22 to 16; eased after it was played to 420 and 14)
    hidden: { maxSanity: 15 },
  },
  {
    id: 'thousand_young', name: 'Thousand Young of Shub-Niggurath', source: 'The Whisperer in Darkness', regions: ['dunwich', 'black_wood'], canonLooks: false,
    sprite: { silhouette: 'quadruped', palette: 'rubber', scale: 3.2, eyes: 6, limbs: 8, tentacles: 4 }, model: { asset: 'thousand_young', approved: true }, // the game's own low black brood, the tale giving nothing (docs/creature_models/thousand_young.md)
    behavior: { archetype: 'pack_hunter', attacks: ['young_snap', 'young_lash', 'young_trample', 'young_charge', 'young_ichor', 'young_bleat'] }, // its own blows (2026-12-08, Phase 11: data/foeMovesGreater.ts)
    stats: st(720, 90, 49, 4.4, 1.5, 5), drops: { echoes: 550 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 600 to 810, damage 28 to 53; eased after it was played to 720 and 41; 2026-12-29, damage by its tale: 49)
  },
]);
