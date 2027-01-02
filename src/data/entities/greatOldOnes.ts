/**
 * Great Old Ones (spec §4): region bosses; colossi are primitive assemblies. Each fights by a phase
 * script (spec §3E) of its own blows (data/bossMovesDeep.ts and its kin, built on the shared attack library) and reality hooks. Cthulhu cannot be
 * killed and Hastur must be called by name (signature mechanics, systems/signatures/); Ghatanothoa's
 * petrifying gaze drives the investigator behind its arena's monoliths.
 */

import { ph, phases, scripted, st, tier } from './kit';

export const GREAT_OLD_ONES = tier('great_old_one', [
  {
    id: 'cthulhu', name: 'Cthulhu', source: 'The Call of Cthulhu', regions: ['rlyeh'], canonLooks: true,
    assembly: { body: 'lathe', palette: 'sea', scale: 40, tentacles: 8, wings: 2, eyes: 2, visualBoost: [1.14, 1.12] },
    model: { asset: 'cthulhu', approved: true }, // a stooped colossus with no neck: a bald octopus' head hung low before humped, barnacled shoulders, six small amber eyes, twelve feelers to his ankles, weed hanging from him in curtains, prodigious claws, torn wings folded down his back (docs/creature_models/cthulhu.md, 2026-12-23, Phase 17c)
    ...scripted('boss', phases(
      ph(1, { cthulhu_feelers: 3, cthulhu_claw: 2, cthulhu_seize: 1, cthulhu_call: 1, cthulhu_surge: 1, cthulhu_fall: 1 }, { hooks: ['camera_warp'] }),
      ph(0.66, { cthulhu_feelers: 2, cthulhu_claw: 2, cthulhu_wings: 2, cthulhu_call: 1, cthulhu_surge: 1, cthulhu_rise: 2, cthulhu_fall: 1 }, { summons: ['star_spawn', 'star_spawn'], hooks: ['camera_warp', 'flood'], settles: 230, calls: 176, breaksOff: true }), // (his wings open and he rises; as he leans forward again the two come out from between his feet)
      ph(0.33, { cthulhu_claw: 1, cthulhu_feelers: 2, cthulhu_seize: 1, cthulhu_wings: 1, cthulhu_call: 2, cthulhu_rise: 1, cthulhu_drown: 1, cthulhu_surge: 1, cthulhu_fall: 1 }, { hooks: ['flood', 'camera_warp'], arena: 'ship', settles: 200, breaksOff: true }), // (he slides into the water to the breast)
    )),
    stats: st(8340, 170, 49, 2, 10, 20), drops: { echoes: 30000 }, insightOnSight: 4, // (2027-01-02, docs/AFFLICTIONS.md: for the gauges his blows fill: damage 52 to 49) (2027-01-02, docs/BOSS_SOLID.md: his body is solid now, so that a blade finds what it stands at: one who never dodges won 42% of the fights where he had won 12%; health 6950 to 8340, and it is 21%) (2026-12-25, the rebalance: health 2800 to 6950, damage 47 to 56; eased after it was played to 6950 and 52) (2026-12-23, his model: health 6050 to 2800. A blade finds him only where his body is, on one swing in three, and his two star-spawn are fought beside him: at 6050 he cost the bot 276 s and 1.7 lives; now 117 s and 0.63) (round 97: health 4650 to 5350, its highest in the tables) (round 25: health 6700 and damage 120; the balance table had it at 188 s and 9.3 lives) (round 60: health 4300 and damage 35, no blow over 16% of a person's health where they meet it; a crushing blow restored, held a second) (2026-11-29 calibration: damage 31 to 42) (2026-11-29, ten doses of Reagent: damage 42 to 47, or it fell under the great fights' floor, 0.38 lives; its fall at its standing's weight is 29%, under the 30% a heaviest blow may take)
  },
  {
    id: 'father_dagon', name: 'Father Dagon', source: 'Dagon', regions: ['innsmouth'], canonLooks: true,
    assembly: { body: 'lathe', palette: 'sea', scale: 11, eyes: 2, tentacles: 0 }, model: { asset: 'father_dagon', approved: true },
    // Both sea gods share the temple: keep the flood and their own attacks, with no darkness
    // hiding Hydra's ground cues and no extra servants crowding the two-boss fight.
    ...scripted('boss', phases(ph(1, { dagon_monolith: 2, dagon_arms: 2, dagon_wake: 1, dagon_tide: 1 }, { hooks: ['flood'] }), ph(0.5, { dagon_monolith: 2, dagon_arms: 1, dagon_bellow: 1, dagon_wade: 1, dagon_breach: 1, dagon_tide: 1 }, { hooks: ['flood'] }))),
    stats: st(2040, 150, 72, 2.6, 6, 12), drops: { echoes: 12000 }, insightOnSight: 3, // (2027-01-02, docs/AFFLICTIONS.md: their grabs rare: damage 66 to 72) (2027-01-02, docs/BOSS_SOLID.md: his body is solid now, so that a blade finds what it stands at: 88% of the swings, not 75%. Health 1700 to 2040, and Hydra's 3000 to 3600: the pair is won by one who never dodges in 25% of the fights, as before in 29%; without it in 75%) (2026-12-25, the rebalance: health 1200 to 1700, damage 32 to 66) (2026-12-20, his new body: health 1500 to 1200. He now steps and shifts his weight, and a blade finds him on 43% of its swings, not 50%; the pair cost the bot 0.88 lives in 152 s over eighteen fights, six out of band; now 0.69 in 118 s, as before the new body: 0.75 in 122 s. docs/DECISIONS.md) balanced with Hydra as one encounter, rather than two full solo god fights (2026-11-29: damage 35, and the pair cost the balance bot 1.6 lives together; with the breathers and the mercy, 0.6) (2026-12-07: health 2550 to 1500; struck only at his body, the bot stands among his legs and the fight ran long enough to unmoor the mind: the pair cost 1.6 to 3.1 lives in 250 to 500 s, now 0.7 to 0.8 in 105 to 150 s)
  },
  {
    id: 'mother_hydra', name: 'Mother Hydra', source: 'The Shadow over Innsmouth', regions: ['innsmouth'], canonLooks: false,
    assembly: { body: 'lathe', palette: 'sea', scale: 10.5, eyes: 4, tentacles: 6 }, model: { asset: 'mother_hydra', approved: true }, // (2026-12-20, her rework) a sea matron: a finned and frilled trunk with two long arms on eight arched tendrils, and in her second phase four eel necks out of her back (docs/creature_models/mother_hydra.md); the assembly is her old picture, and her hurt zones' bands
    ...scripted('boss', phases(ph(1, { hydra_clasp: 2, hydra_hop: 1, hydra_paws: 2, hydra_spawn: 1 }, { hooks: ['flood'] }), ph(0.5, { hydra_paws: 1, hydra_spawn: 1, hydra_hop: 2, hydra_clasp: 1, hydra_spit: 1, hydra_depths: 1, hydra_eels: 2 }, { hooks: ['flood'] }))),
    stats: st(3600, 150, 74, 2.6, 6, 12), drops: { echoes: 12000 }, insightOnSight: 3, // (2027-01-02, docs/AFFLICTIONS.md: their grabs rare: damage 68 to 74) (2027-01-02: health 3000 to 3600, with Dagon's, for a body that is solid) (2026-12-25, the rebalance: health 2100 to 3000, damage 33 to 68) the pair keeps its separate tides and tentacles (2026-11-29: damage 38, the heavier of the two) (2026-12-07: health 2450 to 1550, with Dagon's: struck only at their bodies, the pair's 5000 became 3050) (2026-12-20, her new body: health 1550 to 2100. Standing on eight tendrils all round her she is reached at once from any side, and the bot felled her in 32 s, under her tier's 35; at 2100 her fight is as before the new body, 49 s and 0.30 lives, was 47 s and 0.30. docs/DECISIONS.md)
  },
  {
    id: 'hastur', name: 'Hastur', source: 'The Whisperer in Darkness', regions: ['yuggoth'], canonLooks: false, voice: 'whisper',
    sprite: { silhouette: 'spectre', palette: 'sand', scale: 8, eyes: 0, tentacles: 6 },
    model: { asset: 'hastur', approved: true, over: 0.4 }, // the King in Yellow: a mantle of yellow tatters seven metres high with nobody in it, a dark in its hood where a pale face rises at half his strength, and at a fifth the mantle parted on what is within (docs/creature_models/hastur.md, 2026-12-23, Phase 18c)
    ...scripted('boss', { ...phases(
      ph(1, { hastur_name: 2, hastur_tatters: 1, hastur_sign: 2, hastur_hali: 1 }, { hooks: ['camera_warp'] }),
      ph(0.5, { hastur_mask: 1, hastur_tatters: 2, hastur_sign: 2, hastur_carcosa: 1, hastur_king: 1 }, { hooks: ['camera_warp', 'darkness'], settles: 150 }), // (a face rises in the hood and is drawn straight on its 140th frame)
      ph(0.2, { hastur_name: 2, hastur_sign: 2, hastur_tatters: 1, hastur_star: 1, hastur_stride: 1, hastur_carcosa: 1, hastur_hali: 1 }, { hooks: ['camera_warp', 'darkness', 'time_skip'], settles: 150 }), // (the mantle is parted, wide on its 128th)
    ), called: true }),
    stats: st(8200, 170, 92, 3, 8, 16), drops: { echoes: 20000 }, insightOnSight: 4, // (2026-12-25, the rebalance: health 7700 to 8200, damage 81 to 109; eased after it was played to 8200 and 92) (round 60: damage 90, which cost the balance bot 1.19 lives where a person first meets it) (2026-11-29 calibration: health 7200 to 7700, damage 78 to 81; its heaviest blow under 30% of a person there)
  },
  {
    id: 'tsathoggua', name: 'Tsathoggua', source: 'The Mound', regions: ['kn_yan'], canonLooks: true,
    sprite: { silhouette: 'toad', palette: 'charcoal', scale: 6, eyes: 2 }, model: { asset: 'tsathoggua', approved: true, over: 0.4 }, // the squat pot-bellied toad-god seated on its haunches in shaggy black fur, bat ears raised, sloth claws planted, lids heavy, the tongue coiled in the mouth (docs/creature_models/tsathoggua.md, 2026-12-18, Phase 15c)
    ...scripted('boss', phases(
      ph(1, { tsath_tongue: 2, tsath_belly: 1, tsath_slime: 1, tsath_miasma: 1, tsath_slumber: 1 }),
      ph(0.5, { tsath_slime: 2, tsath_ooze: 2, tsath_tongue: 1, tsath_miasma: 1, tsath_slumber: 1 }, { summons: ['formless_spawn', 'formless_spawn'], hooks: ['darkness'] }),
      ph(0.2, { tsath_belly: 2, tsath_tongue: 2, tsath_yawn: 1, tsath_wave: 1, tsath_gulp: 1, tsath_slumber: 1 }, { hooks: ['darkness'] }),
    )),
    stats: st(5450, 170, 40, 1.8, 6, 12), drops: { echoes: 12000 }, insightOnSight: 3, // (2026-12-25, the rebalance: health 4350 to 5450, damage 24 to 47; eased after it was played to 5450 and 43; 2027-01-02, for the gauges its blows fill: damage 43 to 40) (round 25: damage was 70; the balance table had it at 3.3 lives) (round 60: damage 52, which cost the balance bot 1.36 lives where a person first meets it; then health 3250 and damage 30, no blow over 14% of a person's health, and a crushing blow given it) (2026-11-29 calibration: damage 36 to 24)
  },
  {
    id: 'ghatanothoa', name: 'Ghatanothoa', source: 'Out of the Aeons', regions: ['rlyeh'], canonLooks: true,
    assembly: { body: 'lathe', palette: 'charcoal', scale: 20, tentacles: 8, eyes: 4 },
    model: { asset: 'ghatanothoa', approved: true }, // a mountain of grey wrinkled flesh with no head to it, on a skirt of scaled tentacles and no feet: three low octopus' eyes under heavy lids, and one long ringed trunk with its mouth at the end (docs/creature_models/ghatanothoa.md, 2026-12-22, Phase 17b)
    ...scripted('boss', phases(
      ph(1, { ghatan_stare: 2, ghatan_tentacles: 2, ghatan_crush: 1, ghatan_tremor: 1, ghatan_lava: 1 }, { hooks: ['petrify_buildup'], arena: 'monoliths' }),
      ph(0.5, { ghatan_stare: 2, ghatan_tentacles: 1, ghatan_rise: 1, ghatan_crush: 1, ghatan_roar: 1, ghatan_lava: 1, ghatan_vents: 1 }, { hooks: ['petrify_buildup', 'camera_warp'], settles: 170, breaksOff: true }), // (its four front arms are through the floor and its trunk is up before it strikes again, and a blow begun with the trunk coiled is not struck with it reared: docs/PHASE_CHANGES.md 6)
    )),
    stats: st(7850, 170, 79, 1.5, 9, 18), drops: { echoes: 20000 }, insightOnSight: 4, // (2026-12-25, the rebalance: health 5800 to 9800, damage 56 to 95; eased after it was played to 9800 and 79; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 9800 to 7850) (2026-12-22, Phase 17b: health 6050 to 5800, since its reshaped blows and its baked shape had made it a longer and a dearer fight than it was) (round 97: health 3600 to 4850, its highest in the tables) (round 60: damage 90, which cost the balance bot 1.29 lives where a person first meets it) (2026-11-29 calibration: damage 52 to 56)
  },
  {
    id: 'rhan_tegoth', name: 'Rhan-Tegoth', source: 'The Horror in the Museum', regions: ['yuggoth'], canonLooks: true,
    sprite: { silhouette: 'toad', palette: 'bone', scale: 5, eyes: 3, limbs: 6, body: [0.6, 0.3] }, model: { asset: 'rhan_tegoth', approved: true, over: 0.4 }, // as wide as its crouch is drawn, not a toad's 1.8 m (round 56). Its model: a globe of a head with three fishy eyes on a black-furred trunk of six limbs alike, still at its meal in the first half (2026-12-22, Phase 18b)
    ...scripted('boss', phases(ph(1, { rhan_suckers: 2, rhan_proboscis: 2, rhan_claws: 1, rhan_feast: 1 }), ph(0.5, { rhan_suckers: 2, rhan_proboscis: 1, rhan_throne: 1, rhan_hum: 1, rhan_stomp: 1 }, { hooks: ['camera_warp'], settles: 130 }))), // (its hide is wrung out, flung away and gone to flakes before it comes on)
    stats: st(6400, 170, 57, 3, 5, 12), drops: { echoes: 9000 }, insightOnSight: 3, // (2026-12-25, the rebalance: health 5100 to 6400, damage 54 to 63; eased after it was played to 6400 and 57) (2026-11-29 calibration: damage 73 to 54)
  },
  {
    id: 'yig', name: 'Yig', source: 'The Curse of Yig', regions: ['kn_yan'], canonLooks: false,
    sprite: { silhouette: 'serpent', palette: 'sand', scale: 6, eyes: 2, body: [0.75, 0.25] }, // 4.5 m painted idle height, with its established 1.5 m radius
    model: { asset: 'yig', approved: true, over: 0.35 }, // the father of serpents: a hooded, horned serpent-man's torso and long clawed arms reared from a coil, bat wings spread from behind the hood, the rattle raised (docs/creature_models/yig.md, 2026-12-18, Phase 15c)
    ...scripted('boss', phases(ph(1, { yig_fangs: 2, yig_strike: 2, yig_venom: 1, yig_coils: 1 }), ph(0.5, { yig_fangs: 2, yig_strike: 1, summon: 1, yig_venom: 1, yig_slither: 1, yig_rattle: 1 }, { summons: ['child_of_yig'] }))),
    stats: st(6725, 170, 53, 4, 5, 12), drops: { echoes: 10000 }, insightOnSight: 3, // (2027-01-02: health 6350 to 6725, damage 51 to 53, a dose of Reagent ends his venom now) (2026-12-25, the rebalance: health 2900 to 6350, damage 50 to 54; eased after it was played to 6350 and 51) (round 60: damage 70, which cost the balance bot 1.12 lives where a person first meets it) (2026-11-29 calibration: damage 63 to 50) (2026-12-19: health 4300 to 2900, his model struck where it stands, docs/DECISIONS.md)
  },
  {
    id: 'bokrug', name: 'Bokrug', source: 'The Doom that Came to Sarnath', regions: ['dreamlands'], canonLooks: false,
    sprite: { silhouette: 'quadruped', palette: 'sea', scale: 9, eyes: 2 },
    model: { asset: 'bokrug', approved: true, over: 0.32 }, // the sea-green idol of Ib, walking: a great water-lizard hung with lake-weed, whose stone goes out of it at half its life and whose fin stands up (docs/creature_models/bokrug.md, 2026-12-22, Phase 16d)
    // round 46: too hard in almost every way. Its first phase has no flood (the drag on the feet); its second keeps the flood alone, with no
    // summoning and no camera warp (the view swaying over its charges). Health, damage and the sanity it drains come down into the band of
    // Rhan-Tegoth and Nug.
    ...scripted('boss', phases(ph(1, { bokrug_jaws: 2, bokrug_lunge: 1, bokrug_mire: 1, bokrug_flood: 1 }), ph(0.5, { bokrug_lunge: 1, bokrug_jaws: 2, bokrug_flood: 1, bokrug_doom: 1 }, { hooks: ['flood'], settles: 120 }))),
    stats: st(6450, 170, 54, 3, 5, 8), drops: { echoes: 12000 }, insightOnSight: 3, // (2026-12-25, the rebalance: health 4550 to 7600, damage 56 to 57; eased after it was played to 7600 and 51; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 7600 to 6450, damage 51 to 54) (2026-11-29 calibration: damage 73 to 56)
  },
  {
    id: 'nug', name: 'Nug', source: 'The Mound', regions: ['kn_yan'], canonLooks: false,
    sprite: { silhouette: 'blob', palette: 'pallid', scale: 7, eyes: 3, body: [0.83, 0.28] }, // drawn again in round 92: a hulking form 5.8 m high and 4 m across (the heap it was stood 3.3 m), struck as high as its crown and 2.0 m either side of its middle (a blob's capsule is 4.9 m by 2.5), its blows still scaled by a blob's 4.9 m
    model: { asset: 'nug', approved: true, over: 1.17 }, // the pale twin: a hunched ivory-pink mass on two clawed forelimbs and folded hind legs, a vertical maw down its front, feelers on its crown, hung tentacles and eye stalks (docs/creature_models/nug.md, 2026-12-21, Phase 15d)
    ...scripted('boss', phases(ph(1, { nug_maw: 2, nug_pound: 2, nug_drone: 1, nug_rumble: 1 }), ph(0.5, { nug_pound: 2, nug_roll: 1, nug_drone: 1, nug_burst: 1, nug_boils: 1 }, { hooks: ['darkness'] }))),
    stats: st(7150, 170, 48, 2.4, 5, 12), drops: { echoes: 9000 }, insightOnSight: 3, // (2026-12-25, the rebalance: health 4500 to 7150, damage 49 to 52; eased after it was played to 7150 and 48) (2026-11-29 calibration: damage 65 to 49)
  },
  {
    id: 'yeb', name: 'Yeb', source: 'The Mound', regions: ['kn_yan'], canonLooks: false,
    sprite: { silhouette: 'blob', palette: 'charcoal', scale: 7, eyes: 1, tentacles: 6, body: [0.78, 0.24] }, // drawn again in round 92: a narrow form on long legs, 5.5 m high and 3.4 m across, struck as high as its crest and 1.7 m either side of its middle (a blob's capsule is 4.9 m by 2.5), its blows still scaled by a blob's 4.9 m
    model: { asset: 'yeb', approved: true, over: 0.3 }, // the black twin: a tall ridged pod of two plates over a red cleft with one eye, afloat on four thorned supports, two lashes and a skirt of whips below (docs/creature_models/yeb.md, 2026-12-21, Phase 15d)
    ...scripted('boss', phases(ph(1, { yeb_tendrils: 2, yeb_ichor: 2, yeb_veil: 1, yeb_flames: 1 }), ph(0.5, { yeb_tendrils: 2, yeb_bog: 1, yeb_flames: 1, yeb_ichor: 1, yeb_embers: 1 }, { hooks: ['darkness'] }))),
    stats: st(7400, 170, 59, 2.4, 5, 12), drops: { echoes: 9000 }, insightOnSight: 3, // (2026-12-25, the rebalance: health 4200 to 7400, damage 69 to 63; eased after it was played to 7400 and 59) (2026-11-29 calibration: damage 84 to 69)
  },
  {
    id: 'great_ones', name: 'The Great Ones', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands'], canonLooks: true,
    sprite: { silhouette: 'giant', palette: 'stone', scale: 5, eyes: 2, limbs: 2, body: [0.84375, 0.12] }, // a tall slim figure, 0.6 across, not a giant's 1.0 (round 56), struck no higher than the crown is drawn: 4.2 m (round 57)
    model: { asset: 'great_ones', approved: true, over: 0.57 }, // a tall thin dancer with the face carved on Ngranek, crowned and haloed; at half its life the sky takes hold of it (docs/creature_models/great_ones.md, 2026-12-22, Phase 16d)
    ...scripted('boss', phases(ph(1, { greatones_stamp: 2, greatones_reap: 2, greatones_cloud: 1, greatones_dance: 1 }), ph(0.5, { greatones_stamp: 2, greatones_reap: 1, greatones_cloud: 1, greatones_stars: 1, greatones_glance: 1 }, { hooks: ['hidden_platforms'], settles: 120 }))),
    stats: st(7700, 170, 63, 3.4, 4, 10), drops: { echoes: 10000 }, insightOnSight: 3, // (2026-12-25, the rebalance: health 4650 to 7700, damage 56 to 63) (round 60: damage 70, which cost the balance bot 1.00 lives where a person first meets it) (2026-11-29 calibration: damage 68 to 56)
  },
]);
