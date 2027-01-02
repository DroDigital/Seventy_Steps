/** Lesser tier (spec §4): the rank and file of the Mythos. Health and damage are this body in the mildest region it inhabits; a harder land presses it (data/regionPress). */

import { st, tier } from './kit';

export const LESSER = tier('lesser', [
  {
    id: 'deep_one', name: 'Deep One', source: 'The Shadow over Innsmouth', regions: ['innsmouth', 'rlyeh'], canonLooks: true, voice: 'croak',
    sprite: { silhouette: 'hunched', palette: 'sea', scale: 2.3, eyes: 2 }, model: { asset: 'deep_one', approved: true }, // the tale's body, its kin's hide, no fin (docs/creature_models/deep_one.md)
    behavior: { archetype: 'pack_hunter', attacks: ['deep_rake', 'deep_drag', 'deep_flail', 'deep_hop', 'deep_gout', 'deep_bay'] }, // its own blows (2026-12-07, Phase 9: data/foeMovesLesser.ts)
    stats: st(330, 44, 69, 3.2, 0.3, 2), drops: { echoes: 150 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 260 to 360, damage 28 to 57; eased after it was played to 330 and 46; 2026-12-29, damage by its tale: 69)
    eldritchVariant: { sprite: { eyes: 4, glow: 'green' }, model: { asset: 'deep_one_eldritch' } }, // the same body gone further from man, webbed and gilled (2026-12-24)
  },
  {
    id: 'innsmouth_hybrid', name: 'Innsmouth Hybrid', source: 'The Shadow over Innsmouth', regions: ['innsmouth', 'rlyeh'], canonLooks: true, voice: 'croak',
    sprite: { silhouette: 'humanoid', palette: 'sea', scale: 2.1, eyes: 2 }, model: { asset: 'innsmouth_hybrid', approved: true }, // Joe Sargent's look and clothes (docs/creature_models/innsmouth_hybrid.md)
    behavior: { archetype: 'skirmisher', attacks: ['hybrid_cuff', 'hybrid_seize', 'hybrid_knock', 'hybrid_lantern', 'hybrid_jabber'] }, // its own blows (2026-12-07, Phase 9)
    stats: st(215, 34, 39, 3.6, 0.1, 1), drops: { echoes: 60 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 170 to 240, damage 22 to 31; eased after it was played to 215 and 28; 2026-12-29, damage by its tale: 39)
    eldritchVariant: { sprite: { silhouette: 'hunched' }, stats: { damage: 52 }, model: { skin: 'eldritch' } }, // the far stage: "Can't shet his eyes no more, an' is all aout o' shape"
  },
  {
    id: 'dagon_priest', name: 'Esoteric Order of Dagon Priest', source: 'The Shadow over Innsmouth', regions: ['innsmouth', 'rlyeh'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'sea', scale: 2.3, eyes: 2 }, model: { asset: 'dagon_priest', approved: true }, // humped under the robes and the tiara (docs/creature_models/dagon_priest.md)
    behavior: { archetype: 'caster', attacks: ['order_paw', 'order_hop', 'order_sleeves', 'order_call', 'order_chant', 'order_rite'], summons: ['deep_one'] }, // its own blows (2026-12-07, Phase 9); its bolt replaced by the rite
    stats: st(240, 32, 65, 2.8, 0.4, 3), drops: { echoes: 180 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 190 to 265, damage 24 to 46; eased after it was played to 240 and 38; 2026-12-29, damage by its tale: 65)
    eldritchVariant: { sprite: { glow: 'magenta' } },
  },
  {
    id: 'cthulhu_cultist', name: __DEMO__ ? 'Cultist' : 'Cthulhu Cultist', source: __DEMO__ ? 'A Tale of the Deep' : 'The Call of Cthulhu', regions: ['rlyeh', 'providence'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'charcoal', scale: 2.1, eyes: 2 }, model: { asset: 'cthulhu_cultist', approved: true },
    behavior: { archetype: 'pack_hunter', attacks: ['cultist_cut', 'cultist_offering', 'cultist_rite', 'cultist_jostle', 'cultist_chant', 'cultist_howl'] }, // its own blows (2026-12-02, Phase 3: data/foeMovesLesser.ts; its tale's howling in place of the stone, 2026-12-03)
    stats: st(225, 34, 37, 3.4, 0.1, 1), drops: { echoes: 50 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 150 to 270, damage 20 to 25; eased after it was played to 225 and 22; 2026-12-29, damage by its tale: 37)
  },
  {
    id: 'ghoul', name: 'Ghoul', source: __DEMO__ ? 'An Arkham Tale' : "Pickman's Model", regions: ['providence', 'dreamlands', 'slumber_stairs', 'arkham'], canonLooks: true, voice: 'meep',
    sprite: { silhouette: 'hunched', palette: 'mold', scale: 2.2, eyes: 2 }, model: { asset: 'ghoul', approved: true },
    behavior: { archetype: 'pack_hunter', attacks: ['ghoul_snap', 'ghoul_rake', 'ghoul_worry', 'ghoul_bound', 'ghoul_bone', 'ghoul_glibber'] }, // its own blows (2026-12-02: data/foeMoves.ts)
    stats: st(260, 42, 31, 3.8, 0.3, 2), drops: { echoes: 120 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 220 to 310, damage 26 to 26; eased after it was played to 260 and 23; 2026-12-29, damage by its tale: 31)
    eldritchVariant: { sprite: { eyes: 3 }, model: { skin: 'eldritch' } }, // its eyes stand plain, no glow (round 46: it looked silly)
  },
  {
    id: 'ghast', name: 'Ghast', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs'], canonLooks: true, voice: 'cough',
    sprite: { silhouette: 'quadruped', palette: 'pallid', scale: 2.2, eyes: 0 }, model: { asset: 'ghast', approved: true }, // the kangaroo's hind legs on hooves, the noseless face (docs/creature_models/ghast.md)
    behavior: { archetype: 'pack_hunter', attacks: ['ghast_nip', 'ghast_hooves', 'ghast_leap', 'ghast_maul', 'ghast_cough', 'ghast_fling'] }, // its own blows (2026-12-21, Phase 16a: data/foeMovesLesser.ts)
    stats: st(320, 46, 92, 4.6, 0.4, 2), shunsLight: true, drops: { echoes: 110 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 250 to 350, damage 28 to 64; eased after it was played to 320 and 54; 2026-12-29, damage by its tale: 92)
  },
  {
    id: 'zoog', name: 'Zoog', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs'], canonLooks: true, voice: 'flutter',
    sprite: { silhouette: 'quadruped', palette: 'rust', scale: 0.9, eyes: 2 }, model: { asset: 'zoog', approved: true }, // crouched, big-eyed and crested, its tail cut (docs/creature_models/zoog.md, 2026-12-21, Phase 16a)
    behavior: { archetype: 'skirmisher', attacks: ['zoog_nibble', 'zoog_pounce', 'zoog_worry', 'zoog_dart', 'zoog_spring', 'zoog_flutter', 'zoog_eyes'] }, // its own blows, a full set at its old power (2026-12-21, Phase 16a)
    stats: st(55, 12, 75, 4.2, 0.1, 1), drops: { echoes: 20 }, insightOnSight: 0, // (2026-12-29, damage by its tale: 10 to 75)
  },
  {
    id: 'night_gaunt', name: 'Night-gaunt', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs', 'cloud_summit', 'piping_dark', 'court_centre'], canonLooks: true, voice: 'silent',
    sprite: { silhouette: 'winged', palette: 'rubber', scale: 2.8, eyes: 0, wings: 2 }, model: { asset: 'night_gaunt', approved: true }, // faceless, horned and membrane-winged, hung under its beat (docs/creature_models/night_gaunt.md, 2026-12-21, Phase 16a)
    behavior: { archetype: 'flyer_swoop', attacks: ['gaunt_tickle', 'gaunt_lash', 'gaunt_clutch', 'gaunt_swoop', 'gaunt_drop', 'gaunt_blank'] }, // its own blows (2026-12-21, Phase 16a)
    stats: st(275, 40, 63, 5, 0.5, 3), drops: { echoes: 140 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 200 to 300, damage 16 to 43; eased after it was played to 275 and 35; 2026-12-29, damage by its tale: 63)
  },
  {
    id: 'moon_beast', name: 'Moon-beast', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs', 'cloud_summit'], canonLooks: true,
    sprite: { silhouette: 'toad', palette: 'pallid', scale: 2.6, eyes: 0, tentacles: 6 }, model: { asset: 'moon_beast', approved: true }, // a blind toad sat up, the snout's feelers a Tripo part (docs/creature_models/moon_beast.md, 2026-12-21, Phase 16a)
    behavior: { archetype: 'brute', attacks: ['moonbeast_cuff', 'moonbeast_feelers', 'moonbeast_swell', 'moonbeast_pole', 'moonbeast_javelin', 'moonbeast_flute'] }, // its own blows (2026-12-21, Phase 16a)
    stats: st(495, 46, 155, 2.4, 0.6, 3), drops: { echoes: 200 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 380 to 530, damage 34 to 109; eased after it was played to 495 and 86; 2026-12-29, damage by its tale: 155)
  },
  {
    id: 'man_of_leng', name: 'Man of Leng', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'rust', scale: 2.2, eyes: 2 }, model: { asset: 'man_of_leng', approved: true }, // tall and grey in the humped turban and dark robe, the torch up in the left fist and the iron spear in the right (docs/creature_models/man_of_leng.md, 2026-12-21, Phase 16a)
    behavior: { archetype: 'skirmisher', attacks: ['leng_jab', 'leng_torch', 'leng_butt', 'leng_rush', 'leng_dance', 'leng_javelin', 'leng_brand'] }, // its own blows (2026-12-21, Phase 16a)
    stats: st(235, 40, 71, 3.8, 0.3, 2), drops: { echoes: 90 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 180 to 250, damage 24 to 62; eased after it was played to 235 and 51; 2026-12-29, damage by its tale: 71)
  },
  {
    id: 'cat_from_saturn', name: 'Cat from Saturn', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'beyond', 'spheres'], canonLooks: false, voice: 'meow',
    sprite: { silhouette: 'quadruped', palette: 'charcoal', scale: 1.2, eyes: 2, glow: 'purple' }, model: { asset: 'cat_from_saturn', approved: true }, // a large black cat long in the leg, violet-eyed, the tail alive (docs/creature_models/cat_from_saturn.md, 2026-12-21, Phase 16a)
    behavior: { archetype: 'pack_hunter', attacks: ['saturn_bite', 'saturn_pin', 'saturn_spring', 'saturn_rake', 'saturn_yowl', 'saturn_stare'] }, // its own blows (2026-12-21, Phase 16a)
    stats: st(90, 12, 48, 5, 0.3, 2), drops: { echoes: 60 }, insightOnSight: 0, // (2026-12-29, damage by its tale: 12 to 48)
  },
  {
    id: 'wamp', name: 'Wamp', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands', 'slumber_stairs'], canonLooks: false,
    sprite: { silhouette: 'quadruped', palette: 'rust', scale: 1.3, eyes: 2, limbs: 8 }, model: { asset: 'wamp', approved: true }, // a toad's low trunk slung between eight arched legs, each on its web (docs/creature_models/wamp.md, 2026-12-21, Phase 16b)
    behavior: { archetype: 'pack_hunter', attacks: ['wamp_snap', 'wamp_slap', 'wamp_hop', 'wamp_gnaw', 'wamp_muck', 'wamp_croak'] }, // its own blows (2026-12-21, Phase 16b)
    stats: st(100, 12, 100, 4, 0.2, 1), drops: { echoes: 50 }, insightOnSight: 0, // (2026-12-29, damage by its tale: 12 to 100)
  },
  {
    id: 'gnorri', name: 'Gnorri', source: 'Through the Gates of the Silver Key', regions: ['dreamlands'], canonLooks: false,
    sprite: { silhouette: 'hunched', palette: 'sea', scale: 2, eyes: 2, tentacles: 3 },
    model: { asset: 'gnorri', approved: true }, // the bearded and finny builder, its blows laid as courses of masonry (docs/creature_models/gnorri.md, 2026-12-21, Phase 16b)
    behavior: { archetype: 'skirmisher', attacks: ['gnorri_fin', 'gnorri_set', 'gnorri_surge', 'gnorri_build', 'gnorri_brine', 'gnorri_stone'] }, // its own blows (2026-12-21, Phase 16b)
    stats: st(195, 30, 79, 3.4, 0.2, 1), drops: { echoes: 60 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 140 to 210, damage 18 to 97; eased after it was played to 195 and 69; 2026-12-29, damage by its tale: 79)
  },
  {
    id: 'serpent_man', name: 'Serpent Man of Valusia', source: 'The Haunter of the Dark', regions: ['kn_yan'], canonLooks: false,
    sprite: { silhouette: 'humanoid', palette: 'mold', scale: 2.2, eyes: 2, body: [0.9, 0.12] }, // a slighter man than a humanoid's 0.4 m: 0.26 (round 56)
    model: { asset: 'serpent_man', approved: true }, // the lean upright serpent-man in its dark hip wrap (docs/creature_models/serpent_man.md, 2026-12-18, Phase 15a)
    behavior: { archetype: 'mind_thief', attacks: ['valusia_nip', 'valusia_butt', 'valusia_weave', 'valusia_drop', 'valusia_fix'] }, // its own blows (2026-12-18, Phase 15a: data/foeMovesLesser.ts)
    stats: st(275, 32, 151, 3.6, 0.4, 3), drops: { echoes: 120 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 200 to 300, damage 26 to 112; eased after it was played to 275 and 84; 2026-12-29, damage by its tale: 151)
    eldritchVariant: { sprite: { silhouette: 'serpent', body: [0.75, 0.25] }, model: { asset: 'serpent_man_eldritch', over: 0.12 } }, // its own serpent body, not the redrawn man's (round 57); its model a scaled man to the waist and one great serpent's tail below, the same blows keyed on it (2026-12-24: the hooded coil of Phase 15a looked crude)
  },
  {
    id: 'kn_yan_dweller', name: "K'n-yan Dweller", source: 'The Mound', regions: ['kn_yan'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'sand', scale: 2.1, eyes: 2 },
    model: { asset: 'kn_yan_dweller', approved: true }, // tall and lean in the blue-black patterned robe and gold fillet, the short sword low in the right hand (docs/creature_models/kn_yan_dweller.md, 2026-12-18, Phase 15a)
    behavior: { archetype: 'skirmisher', attacks: ['tsathian_draw', 'tsathian_hilt', 'tsathian_measure', 'tsathian_thought', 'tsathian_command'] }, // its own blows, the old teleport a link after the long cut (2026-12-18, Phase 15a: data/foeMovesLesser.ts)
    stats: st(220, 34, 81, 3.6, 0.2, 2), drops: { echoes: 80 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 160 to 255, damage 22 to 88; eased after it was played to 220 and 58; 2026-12-29, damage by its tale: 81)
  },
  {
    id: 'ym_bhi', name: "Y'm-bhi", source: 'The Mound', regions: ['kn_yan'], canonLooks: true,
    sprite: { silhouette: 'hunched', palette: 'pallid', scale: 2.1, eyes: 2, body: [0.85, 0.18] }, // 0.38, as it stands drawn (round 56)
    model: { asset: 'ym_bhi', approved: true }, // the stooped dead labourer, bald and grey-pink, a dark rag at its waist and a graft seam round one forearm (docs/creature_models/ym_bhi.md, 2026-12-18, Phase 15a)
    behavior: { archetype: 'brute', attacks: ['bhi_check', 'bhi_tamp', 'bhi_take', 'bhi_cast', 'bhi_tread'] }, // its own blows (2026-12-18, Phase 15a: data/foeMovesLesser.ts)
    stats: st(315, 46, 122, 2.2, 0.3, 2), drops: { echoes: 70 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 240 to 340, damage 24 to 94; eased after it was played to 315 and 72; 2026-12-29, damage by its tale: 122)
  },
  {
    id: 'gyaa_yothn', name: 'Gyaa-yothn', source: 'The Mound', regions: ['kn_yan'], canonLooks: true,
    sprite: { silhouette: 'quadruped', palette: 'pallid', scale: 3, eyes: 2 },
    model: { asset: 'gyaa_yothn', approved: true }, // the low white beast of burden, a black pelt down the spine and one stub of horn (docs/creature_models/gyaa_yothn.md, 2026-12-18, Phase 15b)
    behavior: { archetype: 'brute', attacks: ['gyaa_nip', 'gyaa_brow', 'gyaa_bolt', 'gyaa_lean', 'gyaa_stamp', 'gyaa_alarm'] }, // its own blows (2026-12-18, Phase 15b: data/foeMovesLesser.ts)
    stats: st(600, 48, 105, 3.8, 0.5, 3), drops: { echoes: 180 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 460 to 640, damage 36 to 90; eased after it was played to 600 and 75; 2026-12-29, damage by its tale: 105)
  },
  {
    id: 'reanimated_corpse', name: 'Reanimated Corpse', source: 'Herbert West—Reanimator', regions: ['arkham', 'hub'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'flesh', scale: 2.1, eyes: 2 }, model: { asset: 'reanimated_corpse', approved: true },
    behavior: { archetype: 'brute', attacks: ['corpse_claw', 'corpse_seize', 'corpse_batter', 'corpse_stone', 'corpse_scream'] }, // its own blows (2026-12-02, Phase 3: data/foeMovesLesser.ts)
    stats: st(200, 46, 23, 3, 0.3, 2), drops: { echoes: 70 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 180 to 250, damage 14 to 30; eased after it was played to 200 and 18; 2026-12-29, damage by its tale: 23)
  },
  {
    id: 'martense_degenerate', name: 'Martense Degenerate', source: 'The Lurking Fear', regions: ['vermont', 'dunwich'], canonLooks: true,
    sprite: { silhouette: 'hunched', palette: 'charcoal', scale: 1.7, eyes: 2 }, model: { asset: 'martense_degenerate', approved: true }, // the tale's filthy whitish gorilla thing, one eye blue, one brown (docs/creature_models/martense_degenerate.md)
    behavior: { archetype: 'pack_hunter', attacks: ['martense_fang', 'martense_claw', 'martense_tear', 'martense_drop', 'martense_clod', 'martense_stare'] }, // its own blows (2026-12-08, Phase 11: data/foeMovesLesser.ts)
    stats: st(210, 34, 80, 4.4, 0.3, 2), drops: { echoes: 70 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 150 to 255, damage 22 to 79; eased after it was played to 210 and 50; 2026-12-29, damage by its tale: 80)
  },
  {
    id: 'exham_troglodyte', name: 'Exham Priory Troglodyte', source: 'The Rats in the Walls', regions: ['hub'], canonLooks: true,
    sprite: { silhouette: 'hunched', palette: 'pallid', scale: 1.8, eyes: 2 }, model: { asset: 'exham_troglodyte', approved: true },
    behavior: { archetype: 'pack_hunter', attacks: ['trog_gnaw', 'trog_drag', 'trog_frenzy', 'trog_gibber', 'trog_skull'] }, // its own blows (2026-12-02, Phase 3: data/foeMovesLesser.ts)
    stats: st(160, 34, 27, 3.8, 0.3, 2), drops: { echoes: 50 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 130 to 235, damage 14 to 29; eased after it was played to 160 and 18; 2026-12-29, damage by its tale: 27)
  },
  {
    id: 'rat_swarm', name: 'Rat Swarm', source: 'The Rats in the Walls', regions: ['hub', 'arkham', 'dunwich', 'vermont', 'black_wood'], canonLooks: true, voice: 'scurry',
    sprite: { silhouette: 'swarm', palette: 'charcoal', scale: 1.4, eyes: 2 },
    model: { asset: 'rat_swarm', approved: true }, // ten rats of one small model, filling the swarm's capsule (2026-12-03, docs/creature_models/rat_swarm.md)
    behavior: { archetype: 'swarm', attacks: ['rats_devour'] }, // its own blow (2026-12-02, Phase 3: data/foeMovesLesser.ts)
    stats: st(75, 10, 11, 4.5, 0.4, 1), drops: { echoes: 30 }, insightOnSight: 0, // (2026-12-29: left at 11; what there is of them to fear is their number, and the blood they draw: a dozen bites still do not kill who walks a gate)
  },
  {
    id: 'winged_hybrid', name: 'Winged Hybrid', source: 'The Festival', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'winged', palette: 'rubber', scale: 2.4, eyes: 2, wings: 2 }, model: { asset: 'winged_hybrid', approved: true, over: 0.12 }, // a mount of six kinds on membranous wings and webbed feet (docs/creature_models/winged_hybrid.md)
    behavior: { archetype: 'flyer_swoop', attacks: ['festival_beak', 'festival_flop', 'festival_claw', 'festival_swoop', 'festival_retch', 'festival_shriek'] }, fliesIn: [], // its own blows (2026-12-07, Phase 10: data/foeMovesLesser.ts); on the ground, "they flopped limply along, half with their webbed feet and half with their membraneous wings", aloft only in its swoop
    stats: st(225, 40, 52, 5, 0.5, 3), drops: { echoes: 90 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 180 to 250, damage 22 to 45; eased after it was played to 225 and 35; 2026-12-29, damage by its tale: 52)
  },
  {
    id: 'moon_bog_wraith', name: 'Moon-Bog Wraith', source: 'The Moon-Bog', regions: ['arkham', 'vermont'], canonLooks: true,
    sprite: { silhouette: 'spectre', palette: 'pallid', scale: 2.2, eyes: 0, glow: 'green' }, model: { asset: 'moon_bog_wraith', approved: true }, // the bodiless plan: ribbons, light and mist (docs/creature_models/moon_bog_wraith.md)
    behavior: { archetype: 'mind_thief', attacks: ['wraith_pipes', 'wraith_beckon', 'wraith_drown'] }, // its own blows (2026-12-02, Phase 3: data/foeMovesLesser.ts)
    stats: st(155, 30, 50, 3.2, 0.8, 5), drops: { echoes: 80 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 120 to 205, damage 14 to 56; eased after it was played to 155 and 28; 2026-12-29, damage by its tale: 50)
  },
  {
    id: 'being_of_ib', name: 'Being of Ib', source: 'The Doom that Came to Sarnath', regions: ['dreamlands', 'slumber_stairs'], canonLooks: true, voice: 'silent', // ("without voice": 2026-12-21, Phase 16b)
    sprite: { silhouette: 'hunched', palette: 'mold', scale: 2, eyes: 2 }, model: { asset: 'being_of_ib', approved: true }, // lake-green, soft as jelly, a golden platter of uncouth flame borne on its paws (docs/creature_models/being_of_ib.md, 2026-12-21, Phase 16b)
    behavior: { archetype: 'skirmisher', attacks: ['ib_lips', 'ib_platter', 'ib_lurch', 'ib_dance', 'ib_flame', 'ib_mist'] }, // its own blows (2026-12-21, Phase 16b)
    stats: st(190, 30, 91, 3.6, 0.3, 2), drops: { echoes: 60 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 130 to 210, damage 18 to 90; eased after it was played to 190 and 65; 2026-12-29, damage by its tale: 91)
  },
  {
    id: 'nameless_city_reptile', name: 'Nameless City Reptile', source: 'The Nameless City', regions: ['pnakotus'], canonLooks: true,
    sprite: { silhouette: 'quadruped', palette: 'sand', scale: 1.8, eyes: 2 },
    model: { asset: 'nameless_city_reptile', approved: true },
    behavior: { archetype: 'ambusher', attacks: ['nameless_snap', 'nameless_tail', 'nameless_rush', 'nameless_rend', 'nameless_shard', 'nameless_hiss'] }, // its own blows (2026-12-17, Phase 14a: data/foeMovesLesser.ts)
    stats: st(280, 42, 90, 3.6, 0.4, 3), drops: { echoes: 90 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 200 to 320, damage 26 to 94; eased after it was played to 280 and 64; 2026-12-29, damage by its tale: 90)
  },
  {
    id: 'hybrid_mummy', name: 'Hybrid Mummy', source: 'Under the Pyramids', regions: ['pnakotus'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'sand', scale: 2.2, eyes: 2 },
    model: { asset: 'hybrid_mummy', approved: true },
    behavior: { archetype: 'brute', attacks: ['mummy_snap', 'mummy_slam', 'mummy_grab', 'mummy_swipe', 'mummy_urn', 'mummy_groan'] }, // its own blows (2026-12-17, Phase 14a: data/foeMovesLesser.ts)
    stats: st(330, 46, 78, 2.6, 0.4, 2), drops: { echoes: 100 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 260 to 360, damage 26 to 73; eased after it was played to 330 and 56; 2026-12-29, damage by its tale: 78)
  },
  {
    id: 'venusian_man_lizard', name: 'Venusian Man-Lizard', source: 'In the Walls of Eryx', regions: ['yuggoth'], canonLooks: true, voice: 'silent',
    sprite: { silhouette: 'humanoid', palette: 'mold', scale: 2.3, eyes: 2, tentacles: 4 },
    model: { asset: 'venusian_man_lizard', approved: true }, // a frog-green giant on two sucker stumps, four talking tentacles, a sword and a dart tube (docs/creature_models/venusian_man_lizard.md, 2026-12-22, Phase 18a)
    behavior: { archetype: 'caster', attacks: ['eryx_thrust', 'eryx_cut', 'eryx_tread', 'eryx_dart', 'eryx_mirth'] }, // its own blows (2026-12-22, Phase 18a: data/foeMovesLesser.ts)
    stats: st(235, 34, 150, 3.4, 0.2, 2), drops: { echoes: 80 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 170 to 255, damage 24 to 132; eased after it was played to 235 and 94; 2026-12-29, damage by its tale: 150)
  },
  {
    id: 'beast_in_the_cave', name: 'The Beast in the Cave', source: 'The Beast in the Cave', regions: ['kn_yan'], canonLooks: true,
    sprite: { silhouette: 'hunched', palette: 'pallid', scale: 2, eyes: 2 },
    model: { asset: 'beast_in_the_cave', approved: true }, // the lost man, snow-white, long white hair, open hands that cannot grasp (docs/creature_models/beast_in_the_cave.md, 2026-12-18, Phase 15b)
    behavior: { archetype: 'ambusher', attacks: ['cave_chop', 'cave_pin', 'cave_stumble', 'cave_echo', 'cave_voice'] }, // its own blows (2026-12-18, Phase 15b: data/foeMovesLesser.ts)
    stats: st(220, 34, 107, 3.8, 0.2, 2), shunsLight: true, drops: { echoes: 60 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 160 to 240, damage 22 to 88; eased after it was played to 220 and 67; 2026-12-29, damage by its tale: 107)
  },
  {
    id: 'child_of_yig', name: 'Child of Yig', source: 'The Curse of Yig', regions: ['kn_yan'], canonLooks: true, voice: 'hiss',
    sprite: { silhouette: 'swarm', palette: 'sand', scale: 1.4, eyes: 1 },
    model: { asset: 'child_of_yig', approved: true }, // four brown-speckled rattlers of one small model, the lead head raised (docs/creature_models/child_of_yig.md, 2026-12-18, Phase 15b)
    behavior: { archetype: 'swarm', attacks: ['brood_prick'] }, // its own blow (2026-12-18, Phase 15b: data/foeMovesLesser.ts; the second swarm)
    stats: st(80, 10, 33, 4, 0.4, 2), drops: { echoes: 40 }, insightOnSight: 0, // (2026-12-29, damage by its tale: 11 to 33)
  },
  {
    id: 'albino_penguin', name: 'Blind Albino Penguin', source: 'At the Mountains of Madness', regions: ['mountains'], canonLooks: true, voice: 'squawk',
    sprite: { silhouette: 'cone', palette: 'pallid', scale: 1.9, eyes: 0, limbs: 0 }, model: { asset: 'albino_penguin', approved: true }, // six-foot blind albino penguin with atrophied eye-slits (docs/creature_models/albino_penguin.md)
    behavior: { archetype: 'skirmisher', params: { flee: 1, range: [4, 8], aggro: 8 }, attacks: [] },
    stats: st(60, 10, 0, 1.6, 0, 0), drops: { echoes: 5 }, insightOnSight: 0,
  },
  {
    id: 'gnoph_keh', name: 'Gnoph-keh', source: 'Polaris', regions: ['mountains'], canonLooks: true,
    sprite: { silhouette: 'hunched', palette: 'charcoal', scale: 2.3, eyes: 2 }, model: { asset: 'gnoph_keh', approved: true, over: 0.15 }, // six-limbed horned polar beast in weathered hoar-grey fur (docs/creature_models/gnoph_keh.md)
    behavior: { archetype: 'pack_hunter', attacks: ['gnoph_gore', 'gnoph_sweep', 'gnoph_maul', 'gnoph_rush', 'gnoph_ice', 'gnoph_howl'] }, // its own blows (2026-12-16, Phase 13a: data/foeMovesLesser.ts)
    stats: st(380, 48, 82, 3.8, 0.2, 1), drops: { echoes: 100 }, insightOnSight: 0, // (2026-12-25, the rebalance: health 300 to 420, damage 32 to 70; eased after it was played to 380 and 55; 2026-12-29, damage by its tale: 82)
  },
]);
