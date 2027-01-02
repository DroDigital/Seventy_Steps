/**
 * What the demo is (docs/DEMO_BUILD.md): the ids of everything of the game that the demo build keeps, by kind. The demo's bundle
 * is the game with every other entry of every table cut out at build time (tools/demo/rules reads these lists), and its dist holds
 * only the files these ids need (tools/demo/assets.ts). The full game never reads this module; the demo's bundle never holds the
 * ids it leaves out. `tests/demoContent.test.ts` holds each list to the real data, from both sides: an id here that the data does
 * not have, and a thing the demo reaches that is not here, both fail it. No imports: the build's config reads this file before any
 * of the game is built.
 */

/** The realms of the demo (systems/demo.ts reads them too): the university, and Arkham with the Blasted Heath. */
const REGIONS = ['hub', 'arkham'] as const;

export const KEEP = {
  regions: REGIONS,
  signs: ['hub_quad', 'hub_dream', 'hub_archive', 'arkham_streets', 'arkham_heath', 'arkham_witch'],
  gates: ['hub_antarctic', 'hub_australia'],
  dungeons: ['library', 'munoz_rooms', 'alchemist_cellars', 'outsider_crypt', 'witch_house', 'hound_churchyard', 'deserted_house', 'swamp_tomb'],
  /** Dungeon rooms whose set of furniture the demo keeps ('dungeon/room'). */
  roomSets: ['library/foyer', 'library/reading', 'library/periodicals', 'library/restricted', 'library/bindery', 'hound_churchyard/charnel', 'munoz_rooms/coal_room'],
  /** The horrors of the open arenas, which have a court, a house, a gate and a discovery of their own. */
  arenas: ['colour_out_of_space', 'black_man'],
  /** Every dungeon kit a room of the demo stands in, with the one below and the default (data/kits.ts). */
  kits: ['masonry', 'library', 'timber', 'townhouse', 'cellar', 'crypt'],
  /** Every creature the demo can put on the ground, with the summons and the passers-by. */
  entities: [
    'rat_swarm', 'reanimated_corpse', 'exham_troglodyte', 'ghoul', 'moon_bog_wraith', 'cthulhu_cultist', // lesser
    'being_from_beyond', // greater
    'colour_out_of_space', 'keziah_mason', 'brown_jenkin', 'black_man', 'the_hound', 'the_unnamable', 'voice_in_the_tomb', 'dr_munoz', 'charles_le_sorcier', 'the_outsider', // named
    'algol_light_being', // ally
  ],
  /** The horrors that fall in the demo (the named tier of `entities`). */
  bosses: ['colour_out_of_space', 'keziah_mason', 'brown_jenkin', 'black_man', 'the_hound', 'the_unnamable', 'voice_in_the_tomb', 'dr_munoz', 'charles_le_sorcier', 'the_outsider'],
  /** The horrors with a set, a way and a discovery of their own in the demo's courts and halls (keys of the arena tables). */
  halls: ['keziah_mason', 'dr_munoz', 'charles_le_sorcier', 'the_outsider', 'the_hound', 'the_unnamable', 'voice_in_the_tomb'],
  npcs: ['peaslee', 'gilman', 'morgan'],
  /** Those shut in behind the lit doors of its two realms (data/shutIns.ts): people with no figure of their own, so not among `npcs`, each of whom has one. */
  shutIns: ['herrero', 'comte', 'assistant', 'operator', 'mazurewicz', 'ammi', 'robber', 'manton', 'elwood'],
  quests: [
    'borrowed_reins', 'sleepers', 'witch_house', // (and the two `discover_<horror>` the arenas' discoveries make)
    'cold_room', 'thirty_two', 'wests_six', 'light_on_the_board', 'loom_fixer', 'reservoir', 'jade_hound', 'ward_two', 'black_book', // the favours of those shut in (data/questsShutIns.ts): one chain, which ends in Arkham
  ],
  /** The things those favours send one to fetch (data/errands.ts), each at a point of interest kept below. */
  errands: ['ammonia', 'counts_paper', 'field_telephone', 'merwins_lantern', 'jade_amulet', 'signed_leaf'],
  /** Those who wait at a place of interest kept below (data/placePeople/): a person brings whoever is beside them, their quest, their things and their deeds along, so these are named here and cut nowhere else. Whoever comes to one of its two realms is added here (tests/demoContent.test.ts says what is wanting). */
  placePeople: ['clapham_lee', 'majors_man', 'alice', 'surveyor', 'ed', 'iwanicki'],
  placeQuests: ['both_hands_free', 'left_glove', 'one_more_reading', 'three_and_two', 'what_did_they_do'],
  placeThings: ['black_case', 'left_hand_glove', 'surveyors_muffler', 'field_book', 'last_letter', 'nickel_cross'],
  /** Whoever else can be spoken with (data/asks/): the tall man, whose courtesy, errands and first step the demo has. */
  strangers: ['tall_man', 'tall_man_here'],
  /** The deeds of the Tall Man's path that can be done in its two realms (data/deeds.ts), which is enough for the first of its three steps (systems/steps.ts). */
  deeds: [
    'nothing_seen', 'left_gilman', 'cold_doctor', 'kept_leaf', 'amulet_kept', 'a_rat', 'courtesy_hub', 'courtesy_arkham', 'at_rest',
    'chalk_comte', 'chalk_assistant', 'chalk_operator', 'chalk_robber', 'chalk_elwood', 'on_his_step', 'lost_surveyor',
  ],
  documents: [
    'Arkham Advertiser, October 2nd', "Frank's Letter Home", 'Necronomicon', 'Liber Ivonis', "Michel Mauvais's Notes", "Officer Riley's Report", "Ammi Pierce's Letter",
    "Gilman's Dream-Diary", "Keziah's Formulae", "St John's Diary", "The Surveyors' Report", "Goodwife's Deposition",
  ],
  pois: [
    'hub_potters_field', 'hub_laboratory', 'arkham_meadow_hill', 'arkham_blasted_well', 'arkham_ghoul_warren', 'arkham_brown_jenkin', 'arkham_doorstep',
    'hub_campanile', 'hub_rotunda', 'hub_theatre', 'arkham_hangmans_hill', 'arkham_illegible_tomb', 'arkham_roofless_nave', // the monuments of its two realms (docs/MONUMENTS.md)
  ],
  /** The blueprints of those monuments (world/monuments/index.ts): the rest are cut, and their models with them. */
  monumentForms: ['campanile', 'rotunda', 'theatre', 'gallows_hill', 'mausoleum', 'abbey'],
  wanderings: ['heath_procession', 'burden'],
  achievements: ['signs', 'witch', 'colour', 'growth', 'reader', 'hundred', 'stones', 'strength'],
  weapons: ['cane', 'razor'],
  /** The keepsakes that lie at the demo's secrets (data/keepsakes.ts; `keep` on a point of interest kept above). */
  keepsakes: ['sextonBelt'],
  /** The oils for the lantern that are to be had in its two realms, of a trader, of a creature or where one was left (data/lanternOils.ts, 2026-12-28). */
  lanternOils: ['olibanum', 'petrol', 'sanctuary', 'river', 'ghazi'],
  /** The field-guide hints of the horrors, and of the creatures that shun the light, that are not in the demo (the rest of the guide stays). */
  hintsLeftOut: ['ship', 'powder', 'cover', 'roots', 'spheres', 'blind', 'shy'],
  /** The realm music of each realm (data/realmMusic.ts) and the boss themes (data/bossMusic.ts) the demo plays. */
  realmTracks: ['silent_hours', 'heathwind'],
  bossTracks: [
    'alien_boss_battle', 'phrygian_waltz', 'moonlit_ravine', 'hounds_of_the_mist', 'the_formless_one', 'the_hollow_bell', 'sub_zero_protocol', 'the_alchemists_oath', 'the_last_confession',
  ],
  /** Every baked model a place of the demo stands (data/models: the four sets), by id. */
  models: [
    // boss pack
    'al_still', 'ca_column', 'fh_beam', 'fh_beam_drop', 'fh_beam_lean', 'fh_bed', 'fh_crate', 'fh_floor', 'fh_hearth', 'fh_post', 'fh_roof_c', 'fh_shelf', 'fh_stove', 'fh_table', 'fh_trunk', 'fh_wall',
    'fh_wall_door', 'fh_wall_thin', 'fh_wall_win', 'gt_dead_3', 'gt_dead_4', 'gt_dead_5', 'gt_dead_6', 'gt_dead_8', 'gt_dead_9', 'lb_florence', 'lb_retort', 'lb_round', 'lb_stand', 'nt_canoe', 'nt_lily',
    'nt_log', 'nt_menhir_a', 'nt_menhir_b', 'nt_menhir_c', 'nt_menhir_d', 'nt_reed', 'nt_stone_flat', 'nt_stump', 'pd_chandelier', 'pd_debris', 'pd_pillar_broken', 'pd_pillar_fallen', 'pd_spikes',
    'ph_compressor', 'ph_roots', 'px_brazier', 'px_chimney', 'px_well', 'rh_boarded_window', 'rh_door', 'rh_plank', 'rh_shutter', 'rn_barrel', 'rn_bricks', 'rn_cart', 'rn_wall_broken',
    'sw_rubble', 'tp_rubble_1', 'tp_rubble_2', // (2026-12-08: the tomb's own fallen stone, where the Voice is met)
    // Kenney's
    'altar_stone', 'barrel', 'bedroll', 'bench', 'bowl', 'candles', 'cart', 'chalice', 'chest', 'coffin', 'crate', 'cross', 'crypt_small', 'grave_broken', 'grave_cross', 'grave_wide', 'hay_bale', 'iron_gate',
    'lantern', 'signpost', 'tent', 'urn', 'wall_ruin',
    // the gates'
    'gate_boulder', 'gate_timber_l', 'gate_timber_r',
    // the web's
    'wk_crater', 'wk_keeper', 'wk_meteor', 'wk_tank', // (2026-12-08: the cold plant's tank, where Muñoz is met)
    // what the Gardner place and the island stand since they were laid again (2026-11-28)
    'px_brazier', 'wf_barn', 'ms_platform', 'ms_rail', 'bn_ribcage', 'gy_wall', 'ms_shack', 'ms_leanto', 'rowboat',
    // the headstones about the Outsider's crypt, the Holland churchyard and the swamp's tombs (2026-12-23: data/dungeonShells.ts BARROWS)
    'grave_round', 'gy_grave', 'gy_stone_1', 'gy_stone_4', 'gy_stone_7', 'px_obelisk_s',
    // what the secrets' scenes and the grounds of the monuments stand (2026-12-25: docs/POI_SCENES.md)
    'bn_leg', 'bn_pile_skull', 'bn_spine', 'cross_wood', 'fh_wall_winl', 'gy_coffin_lid', 'iron_fence', 'iron_fence_broken', 'lb_burner', 'lb_microscope', 'lb_reagent', 'lightpost', 'ms_barrel', 'ms_rail_post',
    'px_bollard', 'shovel_dirt', 'st_rock_1', 'st_rock_3', 'st_rock_5', 'statue_obelisk', 'tp_vase_3', 'wk_well',
  ],
  /** The pieces of a court or a hall that are built in code, not baked (data/setKits.ts, render/setShapes.ts). */
  setKits: ['pipes', 'skull_pole', 'meteor', 'bookcase', 'bookcase_low', 'bookshelf', 'bookpile'],
  /** The speakers the demo has recordings of (data/speechCast.ts keys). */
  voices: [
    'narrator:intro', 'npc:peaslee', 'npc:gilman', 'npc:morgan', 'boss:keziah_mason', 'boss:black_man', 'boss:voice_in_the_tomb', 'boss:dr_munoz', 'boss:charles_le_sorcier',
    'npc:herrero', 'npc:comte', 'npc:assistant', 'npc:operator', 'npc:mazurewicz', 'npc:ammi', 'npc:robber', 'npc:manton', 'npc:elwood', // those shut in, through their doors
  ],
} as const satisfies Record<string, readonly string[]>;

export type KeepKind = keyof typeof KEEP;

/** The ids of one kind, as a set to ask of. */
export const keepSet = (kind: KeepKind): ReadonlySet<string> => new Set<string>(KEEP[kind]);

/** The edition's name for the realms the demo stands on: `hub` and `arkham`, and nothing of the others. */
export const DEMO_REGIONS: readonly string[] = REGIONS;
