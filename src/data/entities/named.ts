/**
 * Named tier (spec §4): individual horrors, sorcerers and avatars. Region bosses use the boss
 * archetype; the rest are optional bosses with their own temperament. All but the two stationary
 * horrors fight by phase scripts (spec §3E) of their own blows (data/bossMoves*.ts, each built on the
 * shared attack library; 2026-11-24) and reality hooks; the Colour, the Dunwich Horror and the Haunter also have signature mechanics (systems/).
 */

import { ph, phases, scripted, st, tier } from './kit';

/** The Whisperer's second body, the Mi-Go on its wings (2026-12-19): what it strikes with, in either of its script's phases. */
const MI_GO = { whisperer_buzz: 2, whisperer_shear: 2, whisperer_seize: 1, whisperer_stoop: 1, summon: 1 } as const;

/** The High Priest's blows (2026-12-22): robed, his flute under the mask; the silk slipped, on his paws; and with the merchant's lamp in the dark. */
const ROBED = { priest_flute: 2, priest_veil: 1, summon: 1, priest_mask: 1, priest_monastery: 1 } as const;
const SLIPPED = { priest_mask: 1, priest_fan: 2, priest_veil: 2, summon: 1, priest_incense: 1 } as const;
const LAMPLIT = { priest_lamp: 2, priest_mask: 1, priest_veil: 1, priest_sweep: 2, priest_void: 1 } as const;

/** Zkauba's blows (2026-12-23): in the waxen mask and the loose costume; and out of them, with all four claws. */
const DISGUISED = { zkauba_spell: 2, zkauba_rays: 1, zkauba_clock: 1, zkauba_prism: 1 } as const;
const UNMASKED = { zkauba_rays: 2, zkauba_fan: 1, zkauba_clock: 1, zkauba_sweep: 2, zkauba_suns: 2 } as const; // (the turning rays and the five suns twice as often as the rest: 2026-12-23, his floor)

export const NAMED = tier('named', [
  {
    id: 'colour_out_of_space', name: 'The Colour Out of Space', source: 'The Colour Out of Space', regions: ['arkham'], canonLooks: false,
    sprite: { silhouette: 'orb', palette: 'pallid', scale: 5, eyes: 0, glow: 'magenta', outside: true }, model: { asset: 'colour_out_of_space', approved: true }, // no orb: a shapeless luminous vapour, the bodiless plan (docs/creature_models/colour_out_of_space.md)
    ...scripted('boss', phases(ph(1, { colour_shaft: 2, colour_well: 2, colour_bloom: 1, colour_blight: 1 }, { hooks: ['camera_warp'] }), ph(0.5, { colour_shaft: 2, colour_well: 1, colour_bloom: 2, colour_flicker: 1, colour_column: 4, colour_blight: 1, colour_draw: 1 }, { hooks: ['camera_warp'] }))), // (2026-12-06, decided: the globules cut, their weight to the column; the drawing added, docs/CREATURE_REVIEWS.md §7)
    stats: st(1050, 130, 29, 3, 4, 10), drops: { echoes: 3000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 1300 to 1300, damage 22 to 33; eased after it was played to 1300 and 29; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 1300 to 1050) (round 97, asked back: health 1150 to 2400, its pre-history value; round 12 had it at 2400 before the 0.9 × hp^0.9 compression to 1000)
  },
  {
    id: 'wilbur_whateley', name: 'Wilbur Whateley', source: 'The Dunwich Horror', regions: ['dunwich'], canonLooks: true,
    sprite: { silhouette: 'giant', palette: 'rust', scale: 3.2, eyes: 2, tentacles: 8, limbs: 2 }, model: { asset: 'wilbur_whateley', approved: true }, // the model: a bent, goatish nine-foot giant in a buttoned rust-brown coat; in his second phase the coat burst and the thing under it, ten red-mouthed feelers and the purple-ringed trunk (docs/creature_models/wilbur_whateley.md)
    ...scripted('caster', phases(ph(1, { wilbur_words: 2, wilbur_hands: 1, summon: 1, wilbur_sabbat: 1 }, { summons: ['thousand_young'] }), ph(0.4, { wilbur_hands: 2, wilbur_feelers: 2, wilbur_bleat: 1, wilbur_draw: 1 }))),
    stats: st(3400, 150, 76, 3.4, 2, 6), drops: { echoes: 1800 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 2400 to 3150, damage 61 to 66; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 3150 to 3400, damage 66 to 76) (round 97: damage 54 to 52, so his vortex takes at most 30% of a person's health where he is met: his new place in the first band, after the Terrible Old Man's health moved him earlier, has him met at a standing where the blow was 30.2%) (2026-11-29 calibration: damage 59 to 61)
  },
  {
    id: 'dunwich_horror', name: 'The Dunwich Horror', source: 'The Dunwich Horror', regions: ['dunwich'], canonLooks: true,
    assembly: { body: 'lathe', palette: 'rubber', scale: 9, tentacles: 10, eyes: 12 }, model: { asset: 'dunwich_horror', approved: true }, // the model (2026-12-12): a 9 m grey egg of packed wriggling ropes ringed blue and purple, studded with bulging eyes, the half face on top with its red eyes, on two dozen hogshead legs whose fan soles half shut as they lift, twelve stovepipe trunks along its flanks opening and shutting (docs/creature_models/dunwich_horror.md)
    ...scripted('boss', { ...phases(ph(1, { dunwich_ropes: 2, dunwich_tread: 2, dunwich_crash: 1, dunwich_furrow: 1 }), ph(0.55, { dunwich_tread: 2, dunwich_crash: 2, dunwich_cry: 1, dunwich_rush: 1, dunwich_furrow: 1, dunwich_foetor: 1, dunwich_suck: 1 }), ph(0.12, { dunwich_tread: 1, dunwich_ropes: 1, dunwich_cry: 2, dunwich_furrow: 1 }, { hooks: ['camera_warp'] })), unseen: true }),
    stats: st(5925, 150, 62, 3, 4, 10), drops: { echoes: 6000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 2950 to 5700, damage 54 to 59; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 5700 to 5925, damage 59 to 62) (2026-11-29 calibration: damage 58 to 54)
  },
  {
    id: 'keziah_mason', name: 'Keziah Mason', source: 'The Dreams in the Witch House', regions: ['arkham'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'charcoal', scale: 1.6, eyes: 2, gear: ['witch'] }, model: { asset: 'keziah_mason', approved: true, over: 0.09 }, // her rags, her knife and her bowl (docs/creature_models/keziah_mason.md) (2026-12-05: 1.44 m, "a rather undersized, bent female"; the generated sprite's look, the model is the tale's, docs/CREATURE_REVIEWS.md §5)
    ...scripted('boss', phases(ph(1, { keziah_arms: 2, keziah_yank: 2, keziah_step: 1, summon: 1, keziah_throttle: 2 }, { summons: ['rat_swarm'] }), ph(0.5, { keziah_arms: 2, keziah_step: 3, keziah_eye: 1, summon: 1, keziah_croak: 1, keziah_rite: 1, keziah_yank: 1, keziah_knife: 1 }, { summons: ['rat_swarm'], hooks: ['arena_reconnect', 'camera_warp'] })), { range: [1.5, 6], strafe: 0.3 }), // (2026-12-05, decided: her tale's acts; she throws nothing, so she keeps no distance. The rats are the house's, "the real tenants of the partitions", out of the rat-holes of themselves)
    stats: st(1650, 130, 75, 3.4, 2, 8), drops: { echoes: 2500 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1600 to 1650, damage 58 to 77; eased after it was played to 1650 and 70; 2027-01-02, for the blades' bleeding: damage 70 to 75) (2026-12-05, recalibrated as modelled: damage 38 to 44, 0.37 to 0.42 lives at her standing, docs/BALANCE.md; 2026-12-07: struck only where her body is, by the whole blade, she fell in 38 seconds and cost 0.32 lives, under her floor of 0.38; damage 44 to 58, 0.42 lives: her health is held at 75 of the bare cane's blows, tests/reinforce.test.ts, and 1650, the most it may have, would have cost about 0.33) (round 97, asked back: health 1100 to 1600, its pre-history value; round 12 had it at 1600 before the compression to 700) (round 107: health 1350 to 1600: her first barrage gone, the bot took 0.11 lives of her) (2026-11-29 calibration: damage 28 to 38)
  },
  {
    id: 'brown_jenkin', name: 'Brown Jenkin', source: 'The Dreams in the Witch House', regions: ['arkham'], canonLooks: true,
    sprite: { silhouette: 'quadruped', palette: 'rust', scale: 0.3, eyes: 2, body: [0.55, 0.9] }, model: { asset: 'brown_jenkin', approved: true }, // its face and its tiny hands (docs/creature_models/brown_jenkin.md) (2026-12-05: "no larger than a good-sized rat", 0.165 m; docs/CREATURE_REVIEWS.md §5; its capsule 0.27 m wide, nose to tail, so the cane's arc still finds it, tests/reach.test.ts)
    ...scripted('skirmisher', { ...phases(ph(1, { jenkin_nip: 2, jenkin_hands: 1, jenkin_gnaw: 1 }), ph(0.4, { jenkin_nip: 3, jenkin_scurry: 1, jenkin_gnaw: 2 })), joins: { with: 'keziah_mason', below: 0.5 } }), // in the walls until she is half spent
    stats: st(780, 130, 35, 5.5, 1.5, 5), drops: { echoes: 800 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 600 to 780, damage 27 to 38; eased after it was played to 780 and 35) (2026-12-05, recalibrated as modelled: damage 24 to 27, 0.36 to 0.42 lives) (round 97: health 650 to 700, a buff: the bot took 0.39 lives of him, under the early horrors' 0.4) (2026-11-29 calibration: health 450 to 600, damage 19 to 24)
  },
  {
    id: 'black_man', name: 'The Black Man', source: 'The Dreams in the Witch House', regions: ['arkham'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'charcoal', scale: 2.17, eyes: 2, glow: 'purple', gear: ['tall', 'coat'] }, model: { asset: 'black_man', approved: true, still: true }, // dead black, his face still to his words (docs/creature_models/black_man.md) (2026-12-05: 1.95 m, "a tall, lean man"; the generated sprite's look, the model is the tale's, docs/CREATURE_REVIEWS.md §6)
    ...scripted('mind_thief', phases(ph(1, { blackman_regard: 1, blackman_door: 1, blackman_draw: 1, blackman_seize: 1, blackman_strike: 1, blackman_stride: 1 }), ph(0.5, { blackman_regard: 2, blackman_draw: 2, blackman_door: 1, blackman_seize: 1, blackman_strike: 2, blackman_stride: 1 }, { hooks: ['decoys'] })), { range: [1.5, 6], strafe: 0.3 }), // (2026-12-05, decided: a silent pursuer whose chains end at the throat, docs/CREATURE_REVIEWS.md §6)
    stats: st(3600, 130, 68, 3.8, 3, 10), drops: { echoes: 2500 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 2500 to 3600, damage 58 to 77; eased after it was played to 3600 and 70; 2027-01-02, for the blades' bleeding, its strengths and the holds: damage 70 to 68) (2026-12-05, recalibrated as modelled: damage 54 to 58, 0.40 to 0.43 lives) (round 107: health 3100 to 2500: with the barrage gone his court patterns are dodged slowly and the bot's fight ran 122 s) (round 97: health 1500 to 2700, a buff: the bot took 0.28 lives of him, under the early horrors' 0.4) (round 83: health 1150 to 1500: the longer pauses after his blows left the bot 0.12 lives of him, under the 0.2 floor, and his vortex is already the 30% a heaviest blow may take) (2026-11-29 calibration: health 2500 to 2900, damage 45 to 54) (2026-12-04: health 2900 to 2500 again: a caster's breath is time spent crossing to him, and the bot's fight ran 98 s over ten starts, 81 s before the breath)
  },
  {
    id: 'joseph_curwen', name: 'Joseph Curwen', source: 'The Case of Charles Dexter Ward', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'sand', scale: 2.1, eyes: 2, gear: ['tricorn', 'coat'] }, model: { asset: 'joseph_curwen', approved: true }, // the portrait's man: the dark-blue coat, the Albemarle wig, the pit above the right eye; no tricorn (2026-12-08, docs/creature_models/joseph_curwen.md)
    ...scripted('boss', phases(
      ph(1, { curwen_formula: 1, curwen_salts: 1, summon: 1, curwen_rise: 1, curwen_pyre: 3 }, { summons: ['reanimated_corpse'] }),
      ph(0.5, { curwen_fan: 2, curwen_lance: 1, summon: 1, curwen_rise: 1, curwen_vaults: 2, curwen_salts: 1, curwen_echo: 2 }, { summons: ['reanimated_corpse'] }),
      ph(0.2, { curwen_lance: 2, curwen_fan: 1, curwen_invocation: 1, curwen_scythe: 2, curwen_pyre: 2 }, { hooks: ['camera_warp'] }),
    ), { range: [5, 11], strafe: 0.4 }),
    stats: st(7250, 150, 82, 3.4, 2, 8), drops: { echoes: 4000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 2200 to 7250, damage 70 to 100; eased after it was played to 7250 and 82) (2026-11-29 calibration: damage 68 to 70)
  },
  {
    id: 'simon_orne', name: 'Simon Orne', source: 'The Case of Charles Dexter Ward', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'charcoal', scale: 2.1, eyes: 2, gear: ['brim', 'coat'] }, model: { asset: 'simon_orne', approved: true }, // pale and shaven under the low brim, the long black coat, the drawn smallsword and the satchel of salts (2026-12-07, docs/creature_models/simon_orne.md)
    ...scripted('caster', phases(ph(1, { orne_salts: 2, orne_thrust: 1, summon: 1, orne_riposte: 1 }, { summons: ['reanimated_corpse'] }), ph(0.4, { orne_fan: 2, orne_thrust: 1, orne_vanish: 1, orne_circle: 1, orne_flasks: 1 }))),
    stats: st(3100, 150, 62, 3.4, 1.5, 6), drops: { echoes: 1600 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1700 to 3100, damage 48 to 57; 2027-01-02, for the blades' bleeding: damage 57 to 62) (2026-11-29 calibration: damage 33 to 48)
  },
  {
    id: 'edward_hutchinson', name: 'Edward Hutchinson', source: 'The Case of Charles Dexter Ward', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'charcoal', scale: 2.2, eyes: 2, gear: ['cowl'] }, model: { asset: 'edward_hutchinson', approved: true }, // the long black hooded cloak to the ground, the gaunt pale face in its shadow, the long pale hands (2026-12-07, docs/creature_models/edward_hutchinson.md)
    ...scripted('caster', phases(ph(1, { hutchinson_bolt: 2, hutchinson_bat: 1, summon: 1, hutchinson_castle: 1 }, { summons: ['reanimated_corpse'] }), ph(0.4, { hutchinson_fan: 1, hutchinson_ray: 1, hutchinson_bat: 2, hutchinson_arc: 1 }))),
    stats: st(4300, 150, 68, 3.4, 1.5, 6), drops: { echoes: 1600 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1750 to 4300, damage 51 to 68) (2026-11-29 calibration: health 1700 to 1750, damage 50 to 51)
  },
  {
    id: 'curwen_pit_thing', name: "Thing in Curwen's Pits", source: 'The Case of Charles Dexter Ward', regions: ['providence'], canonLooks: false,
    sprite: { silhouette: 'blob', palette: 'flesh', scale: 2.4, eyes: 3, tentacles: 3 }, model: { asset: 'curwen_pit_thing', approved: true, over: 0.53 }, // crouched in its well's brick lip, three limbs never finished, its mouth gaping up (docs/creature_models/curwen_pit_thing.md)
    behavior: { archetype: 'stationary_horror', attacks: ['pit_reach', 'pit_thrash', 'pit_leap'] },
    stats: st(900, 120, 30, 0, 2.5, 8), drops: { echoes: 900 }, insightOnSight: 1,
  },
  {
    id: 'ephraim_waite', name: 'Ephraim Waite', source: 'The Thing on the Doorstep', regions: ['innsmouth', 'arkham'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'sea', scale: 2, eyes: 2, gear: ['coat'] }, model: { asset: 'ephraim_waite', approved: true }, // Asenath's body, his eyes in it: her dress and Edward's long overcoat (docs/creature_models/ephraim_waite.md)
    ...scripted('mind_thief', phases(ph(1, { ephraim_stare: 1, ephraim_storm: 1, ephraim_hold: 1, ephraim_knock: 2 }, { hooks: ['control_swap'] }), ph(0.5, { ephraim_stare: 1, ephraim_hold: 2, ephraim_storm: 1, ephraim_drawn: 1, ephraim_knock: 1 }, { hooks: ['control_swap', 'camera_warp'] }))),
    stats: st(3250, 130, 28, 3.6, 2.5, 9), drops: { echoes: 1800 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1050 to 2800, damage 30 to 28; eased after it was played to 2950 and 28, the nails lighter by half: data/bossMovesFirst.ts; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 2950 to 3250) (2026-11-29 calibration: health 800 to 1050, damage 31 to 30)
    eldritchVariant: { sprite: { palette: 'mold' }, model: { skin: 'eldritch' } }, // her body as it truly is: "Asenath's rotting carcass"
  },
  {
    id: 'haunter_of_the_dark', name: 'The Haunter of the Dark', source: 'The Haunter of the Dark', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'winged', palette: 'rubber', scale: 4, eyes: 3, wings: 2, glow: 'magenta' }, model: { asset: 'haunter_of_the_dark', approved: true, over: 1 }, // a blur of denser blackness smoking at its edges, two black wings, one three-lobed eye shut until it strikes (2026-12-07, docs/creature_models/haunter_of_the_dark.md)
    ...scripted('boss', phases(ph(1, { haunter_stoop: 2, haunter_wingbeat: 2, haunter_talon: 1, haunter_snuff: 1, haunter_foetor: 1 }, { hooks: ['light_dependency'], arena: 'lamps' }), ph(0.5, { haunter_stoop: 2, haunter_wingbeat: 3, haunter_talon: 1, haunter_snuff: 2, haunter_eclipse: 1 }, { hooks: ['light_dependency'] })), { hover: 2 }),
    stats: st(3900, 130, 58, 4.6, 4, 10), drops: { echoes: 4000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 1550 to 4450, damage 40 to 75; eased after it was played to 3900 and 68; 2027-01-02, for the blades' bleeding, its strengths and the holds: the one that was most of what it did to whoever stood beside it comes seldom now, and its wings beat in its place, nearly twice as heavy and from the first; damage 68 to 58) (2026-12-19: health 1050 to 1550, with lamplight no longer doubling the cane, data/bossTuning.ts REALITY; under Medusa's 1600, so it is still the first horror met in Providence, tests/journey.test.ts)
  },
  {
    id: 'whisperer', name: "The Whisperer in Akeley's Chair", source: 'The Whisperer in Darkness', regions: ['vermont'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'pallid', scale: 2, eyes: 2, body: [0.7, 0.25] }, // (Phase 12, decided 1: the capsule fitted to the man in his chair, 1.4 m by 0.5)
    model: { asset: 'whisperer', approved: true, still: true, posted: true, husk: true, keeps: ['chair', 'body', 'head', 'face', 'handL', 'handR', 'feet', 'table', 'shed'] }, // the man bolt upright in Akeley's great chair, his head in the yellow scarf, the gown, the bandaged feet, the table at its side with the cylinder and its instruments; held at its post, only its head comes round; at its fall all of it stays, the gown sagged empty (docs/creature_models/whisperer.md)
    // (2026-12-19, the rework: docs/creature_models/whisperer.md, "Rework 3") the man in the chair is his first phase alone, with every blow of the chair and its table; under half his health the gown and the face are torn off and the Mi-Go that wore them unfolds out of the chair and flies (his eldritch variant, shown by that phase and never by a failing mind alone); from the change the fight follows the variant's own script below, so the blows written for the second phase here are never fought (they keep the first body's list whole)
    ...scripted('boss', phases(ph(1, { whisperer_buzz: 2, whisperer_needle: 1, whisperer_scan: 1, whisperer_cylinders: 1, whisperer_odour: 1, summon: 1 }, { summons: ['mi_go'] }), ph(0.5, { whisperer_buzz: 2, whisperer_needle: 1, whisperer_scan: 1, whisperer_cylinders: 1, whisperer_odour: 1, summon: 1 }, { summons: ['mi_go'], hooks: ['darkness'], eldritch: true })), { mobile: false, range: [0, 30] }),
    stats: st(5600, 150, 92, 1.5, 3, 10), drops: { echoes: 3500 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 3150 to 5600, damage 88 to 125; eased after it was played to 5600 and 104; 2027-01-02, for the blades' bleeding, its strengths and the holds: damage 104 to 92) (2026-11-29 calibration: health 2950 to 3150, damage 79 to 88)
    variantByPhase: true,
    eldritchVariant: {
      sprite: { silhouette: 'crustacean', palette: 'fungus', scale: 2.1, wings: 2, body: [1, 0.6 / 2.1] }, // (its capsule: 2.1 m by 0.6)
      model: { asset: 'whisperer_eldritch', still: false, posted: false, keeps: [], over: 0.7 }, // the Mi-Go whole, hung on its wings 0.4 m over the floor: its abdomen and its hanging limbs within a blade's reach, its nippers brought down to strike
      ...scripted('boss', phases(ph(1, MI_GO, { summons: ['mi_go'], eldritch: true }), ph(0.5, MI_GO, { summons: ['mi_go'], hooks: ['darkness'], eldritch: true, opening: { move: 'whisperer_unfold', frames: 200, untouched: 150, advance: { window: [128, 178], distance: 1.8 } } })), { hover: 0.4 }),
      stats: { speed: 3.2 },
    },
  },
  {
    id: 'the_hound', name: 'The Hound', source: 'The Hound', regions: ['arkham'], canonLooks: false, voice: 'bay',
    sprite: { silhouette: 'quadruped', palette: 'bone', scale: 2.4, eyes: 2, wings: 2, glow: 'green' }, model: { asset: 'the_hound', approved: true, over: 0.3 }, // its bones, its web-wings (raised to 1.6 m as its frames raise them) and its jade (2026-12-04, docs/creature_models/the_hound.md)
    ...scripted('pack_hunter', phases(ph(1, { hound_snap: 2, hound_pounce: 1, hound_wings: 1, hound_dive: 1, hound_maul: 1 }), ph(0.4, { hound_snap: 2, hound_pounce: 2, hound_wings: 1, hound_dive: 1, hound_bay: 1, hound_maul: 2 }))),
    stats: st(1970, 130, 57, 5.4, 2, 8), drops: { echoes: 1500 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1450 to 1970, damage 46 to 60; eased after it was played to 1970 and 57) (2026-11-29 calibration: damage 33 to 42) (2026-12-05, the soulslike's contract: no pause to heal in; damage 42 to 46, 0.43 lives)
  },
  {
    id: 'the_unnamable', name: 'The Unnamable', source: 'The Unnamable', regions: ['arkham'], canonLooks: false,
    sprite: { silhouette: 'blob', palette: 'rubber', scale: 3.2, eyes: 6, tentacles: 5 }, model: { asset: 'the_unnamable', approved: true }, // a soft body never seen whole: a shimmer, and the part that strikes (2026-12-06, docs/creature_models/the_unnamable.md); its model has no tentacles
    ...scripted('invisible_stalker', phases(ph(1, { unnamable_engulf: 2, unnamable_lash: 1, unnamable_shriek: 1, unnamable_boards: 1 }), ph(0.5, { unnamable_engulf: 1, unnamable_lash: 2, unnamable_shriek: 1, unnamable_rush: 1, unnamable_maw: 1 }, { hooks: ['camera_warp'] }))),
    stats: st(3750, 130, 53, 4, 4, 12), drops: { echoes: 1800 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 2000 to 3750, damage 39 to 71; eased after it was played to 3750 and 56; 2027-01-02, for the blades' bleeding, its strengths and the holds: damage 56 to 53)
  },
  {
    id: 'shunned_house_entity', name: 'The Shunned House Entity', source: 'The Shunned House', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'blob', palette: 'fungus', scale: 3, eyes: 1, glow: 'green', body: [0.5625, 0.28] }, model: { asset: 'shunned_house_entity', approved: true, over: 1.3 }, // its vapour over the elbow of jelly, the head going to mist (docs/creature_models/shunned_house_entity.md); 1.6875 m at its tallest idle breath; keep the established 0.84 m radius (round 56)
    ...scripted('stationary_horror', phases(ph(1, { shunned_mould: 2, shunned_nitre: 1, shunned_elbow: 1, shunned_vapour: 1 }), ph(0.5, { shunned_nitre: 2, shunned_mould: 2, shunned_elbow: 1, shunned_vapour: 1, shunned_fungus: 1, shunned_tremor: 1 }, { hooks: ['darkness'] }))),
    stats: st(5050, 150, 57, 0, 3, 8), drops: { echoes: 1600 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1950 to 5050, damage 53 to 62; eased after it was played to 5050 and 57) (2026-11-29 calibration: damage 50 to 53)
  },
  {
    id: 'lilith', name: 'Lilith', source: 'The Horror at Red Hook', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'bone', scale: 2.1, eyes: 2, glow: 'magenta', gear: ['horns'], body: [0.9, 0.14] }, model: { asset: 'lilith', approved: true, over: 0.2 }, // 0.29, a slender woman (round 56); the model: a gaunt leprous thing drawn without sex, phosphorescent, the feet red (2026-12-08); horned, with a bat's wings that rise 0.2 m over her capsule (2026-12-19, docs/creature_models/lilith.md)
    ...scripted('caster', phases(ph(1, { lilith_embrace: 1, lilith_curse: 2, summon: 1, lilith_talons: 1 }, { summons: ['cthulhu_cultist'] }), ph(0.5, { lilith_hymn: 2, lilith_embrace: 1, summon: 1, lilith_step: 1, lilith_rite: 1, lilith_waters: 1 }, { summons: ['cthulhu_cultist'] }))),
    stats: st(3400, 150, 73, 3.8, 3, 9), drops: { echoes: 2200 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 1900 to 3000, damage 50 to 64; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 3000 to 3400, damage 64 to 73) (2026-11-29 calibration: damage 42 to 50)
  },
  {
    id: 'zann_window_thing', name: "The Thing Beyond Erich Zann's Window", source: 'The Music of Erich Zann', regions: ['beyond'], canonLooks: false, voice: 'viol',
    sprite: { silhouette: 'orb', palette: 'charcoal', scale: 4, eyes: 0, tentacles: 4, glow: 'purple' }, model: { asset: 'zann_window_thing', approved: true }, // the model: the gable window itself, open on the dark, its curtains blown in and the pages going out; from half its strength Erich Zann at the sill, dead, and still playing (docs/creature_models/zann_window_thing.md)
    ...scripted('stationary_horror', phases(ph(1, { zann_gale: 2, zann_blackout: 1, zann_shriek: 1, zann_notes: 2 }, { hooks: ['darkness'] }), ph(0.5, { zann_gale: 2, zann_shriek: 2, zann_music: 1, zann_frenzy: 1, zann_notes: 1, zann_bow: 1 }, { hooks: ['darkness', 'camera_warp'] }))),
    stats: st(5950, 190, 82, 0, 4, 12), drops: { echoes: 2000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 5000 to 7450, damage 112 to 95; eased after it was played to 7450 and 82; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 7450 to 5950) (round 83: damage 64 to 69: the last band's blows are as they were, and its pauses cost him 0.02 lives under the 0.2 floor) (2026-11-29 calibration: health 4750 to 5500, damage 97 to 112) (2026-12-24: health 5500 to 5000: with no pauses to heal in, and struck where its frame is, it took 102 seconds, not 88)
  },
  {
    id: 'voice_in_the_tomb', name: 'The Voice in the Tomb', source: __DEMO__ ? 'A Statement from Arkham' : 'The Statement of Randolph Carter', regions: ['arkham'], canonLooks: false, voice: 'whisper',
    sprite: { silhouette: 'spectre', palette: 'charcoal', scale: 2.6, eyes: 0 }, model: { asset: 'voice_in_the_tomb', approved: true, rooted: true }, // no figure: the open slab, the wire, the gases at the aperture (docs/creature_models/voice_in_the_tomb.md)
    behavior: { archetype: 'stationary_horror', attacks: ['tomb_voice', 'tomb_gases'] }, // (2026-12-06: the hand that reached up is the tale's gases, data/bossMovesFirst.ts)
    stats: st(1000, 1000, 26, 0, 3, 10), drops: { echoes: 1000 }, insightOnSight: 1,
  },
  {
    id: 'high_priest', name: 'High Priest Not to Be Described', source: 'The Dream-Quest of Unknown Kadath', regions: ['dreamlands'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'sand', scale: 2.4, eyes: 0, gear: ['mask'], body: [0.9, 0.25] }, // (Phase 16c: 0.6 m round, the lump of silk; 0.48 before)
    model: { asset: 'high_priest', approved: true, husk: true, keeps: ['robe', 'cape', 'sleeveL', 'sleeveR', 'mask', 'flute'] }, // the lump under the yellow silk figured with red, the mask flowing to its belly, the carven ivory flute in its covered paws; at the change its cape and its sleeves are what stays on the floor (docs/creature_models/high_priest.md)
    // (2026-12-22, Phase 16c) robed is its first phase alone; under half its health the silk slips from the paws and the moon-beast under it comes out, the mask kept on (its eldritch variant, shown by that phase and never by a failing mind alone); from the change the fight follows the variant's own script below, so the later phases written here are never fought (they keep the first body's list whole)
    ...scripted('boss', phases(ph(1, ROBED, { summons: ['man_of_leng'] }), ph(0.5, ROBED, { summons: ['man_of_leng'], hooks: ['camera_warp'], eldritch: true }), ph(0.2, ROBED, { hooks: ['darkness'], eldritch: true })), { range: [5, 12], strafe: 0.3 }),
    stats: st(8250, 150, 81, 3, 3, 10), drops: { echoes: 3500 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 4300 to 6600, damage 88 to 90; eased after it was played to 6600 and 81; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 6600 to 8250) (2026-11-29 calibration: health 4700 to 5000, damage 73 to 83; a fight past its 90 seconds shortened) (2026-12-22, recalibrated: health 5000 to 4300, damage 83 to 88, its blows struck at arm's length too and its stare half as often: 0.18 lives to 0.53, in 75 seconds)
    variantByPhase: true,
    eldritchVariant: {
      sprite: { silhouette: 'blob', tentacles: 6, body: [0.95, 0.285] }, // (Phase 16c: its capsule, 2.28 m by 0.68, a great pale bulk come up out of the robe; its blows keep a blob's reach, 1.68 m)
      model: { asset: 'high_priest_eldritch', husk: false, keeps: ['robe', 'mask', 'flute', 'lamp'] }, // greyish-white, slick, of the moon-beasts' kind, the silk heaped round its haunches; at its fall the silk and the mask are left empty, and the flute
      ...scripted('boss', phases(
        ph(1, SLIPPED, { summons: ['man_of_leng'], eldritch: true }),
        ph(0.5, SLIPPED, { summons: ['man_of_leng'], hooks: ['camera_warp'], eldritch: true, opening: { move: 'priest_slip', frames: 190, untouched: 150, advance: { window: [132, 176], distance: 1.4 } } }),
        ph(0.2, LAMPLIT, { hooks: ['darkness'], eldritch: true, settles: 80 }),
      ), { range: [5, 12], strafe: 0.3 }),
    },
  },
  {
    id: 'colossus_pyramids', name: 'The Colossus Beneath the Pyramids', source: 'Under the Pyramids', regions: ['pnakotus'], canonLooks: true,
    assembly: { body: 'lathe', palette: 'sand', scale: 14, tentacles: 5, eyes: 10 }, model: { asset: 'colossus_pyramids', approved: true }, // 14 m crouching Sphinx-Colossus with twin 5-headed forepaws and darting rigid tentacles (2026-12-17, Phase 14b: docs/creature_models/colossus_pyramids.md)
    ...scripted('boss', phases(ph(1, { colossus_paw: 2, colossus_grasp: 1, colossus_lumber: 1, colossus_sands: 1, colossus_hammer: 1 }), ph(0.5, { colossus_paw: 2, colossus_jaws: 2, colossus_lumber: 1, colossus_heave: 1, colossus_sands: 2, colossus_dunes: 1, colossus_columns: 1 }, { hooks: ['darkness'] }))),
    stats: st(4725, 150, 49, 2.4, 4, 10), drops: { echoes: 5000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 3950 to 5900, damage 54 to 52; eased after it was played to 5900 and 47; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 5900 to 4725, damage 47 to 49) (round 97: health 3300 to 3950, its highest in the tables) (2026-11-29 calibration: damage 51 to 54)
  },
  {
    id: 'martins_beach_horror', name: "The Horror at Martin's Beach", source: "The Horror at Martin's Beach", regions: ['innsmouth'], canonLooks: true,
    sprite: { silhouette: 'serpent', palette: 'sea', scale: 7, eyes: 2, body: [0.734375, 0.25] }, model: { asset: 'martins_beach_horror', approved: true }, // its fore-part reared out of the flood on its forelegs, the one eye in its brow (docs/creature_models/martins_beach_horror.md); the head and neck rise 5.1 m out of the coils, not a serpent's 3.5 m (round 57)
    ...scripted('mind_thief', phases(ph(1, { martin_eye: 2, martin_rope: 1, martin_sweep: 1, martin_undertow: 1 }, { hooks: ['flood'] }), ph(0.5, { martin_eye: 2, martin_rope: 1, martin_spray: 1, martin_breaker: 1, martin_undertow: 1 }, { hooks: ['flood', 'camera_warp'] }))),
    stats: st(7250, 150, 88, 2, 3, 10), drops: { echoes: 3000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 3700 to 7250, damage 71 to 102; eased after it was played to 7250 and 84; 2027-01-02, for the blades' bleeding: damage 84 to 88) (round 83: health 1450 to 1850, for the same reason as the Black Man's) (2026-11-29 calibration: health 3400 to 3700, damage 63 to 71; a fight past its 90 seconds shortened)
  },
  {
    id: 'dr_munoz', name: 'Dr. Muñoz', source: 'Cool Air', regions: ['hub'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'pallid', scale: 2, eyes: 2, gear: ['coat'] }, model: { asset: 'dr_munoz', approved: true }, // his suit (2026-12-04, docs/creature_models/dr_munoz.md: the canister and its lines are gone, as the tale gives none)
    ...scripted('brute', phases(ph(1, { munoz_touch: 2, munoz_clasp: 1, munoz_ammonia: 1 }), ph(0.5, { munoz_clasp: 2, munoz_touch: 1, munoz_ammonia: 1, munoz_thaw: 1 }))), // (2026-12-04: a brute, not a caster: he looses nothing)
    stats: st(1100, 130, 22, 2.6, 2, 6), drops: { echoes: 800 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 900 to 1190, damage 13 to 24; eased after it was played to 1100 and 22) (round 97: health 550 to 600, a buff: the bot took 0.36 lives of him, under the early horrors' 0.4) (2026-11-29 calibration: health 500 to 750, damage 15 to 13) (2026-12-04: health 750 to 650: the first horror, and the frailest in his tale, whose danger is the cold, not his hand; after his blows' reshapes and the new rules he cost 0.36 lives, more than the first band's 0.3) (2026-12-05, the soulslike's contract: no pause to heal in; health 650 to 680, 0.40 lives (2026-12-07: struck only where his body is, by the whole blade, he fell in 40 seconds and cost 0.30 lives, under his floor of 0.35; health 680 to 900, 0.40 lives)
  },
  {
    id: 'charles_le_sorcier', name: 'Charles le Sorcier', source: 'The Alchemist', regions: ['hub'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'charcoal', scale: 2.1, eyes: 2, glow: 'magenta', gear: ['cowl', 'staff'] }, model: { asset: 'charles_le_sorcier', approved: true }, // (the generated sprite's look; the model is the tale's: skull-cap, dark tunic, black hair and beard, white hands, docs/creature_models/charles_le_sorcier.md)
    ...scripted('caster', phases(ph(1, { charles_vial: 2, charles_splash: 1, charles_poison: 1 }), ph(0.5, { charles_vials: 2, charles_vial: 1, charles_splash: 1, charles_poison: 1, charles_curse: 1 }))), // (2026-12-04: the tale's blows only, docs/CREATURE_REVIEWS.md §3)
    stats: st(1800, 130, 27, 3.4, 2, 7), drops: { echoes: 1400 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 950 to 2000, damage 32 to 32; eased after it was played to 1800 and 28; 2027-01-02, for the blades' bleeding, its strengths and the holds: damage 28 to 27) 690 to 699 keeps the ten-second cap fight after the progression rebalance, below Brown Jenkin in meet order (2026-11-29 calibration: health 550 to 800, damage 21 to 17) (2026-12-05, the author: "make him harder"; health 800 to 950, damage 17 to 32, and no pause to heal in: 0.17 lives to 0.44)
  },
  {
    id: 'medusa_gorgon', name: "The Gorgon of Medusa's Coil", source: "Medusa's Coil", regions: ['dunwich'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'charcoal', scale: 2.1, eyes: 2, tentacles: 10 }, model: { asset: 'medusa_gorgon', approved: true }, // the model: a slim, pale, dark-eyed woman in a dark 1916 gown, ten living ropes of black hair to below her knees, the braids knotted like heads (docs/creature_models/medusa_gorgon.md)
    ...scripted('mind_thief', phases(ph(1, { gorgon_coil: 1, gorgon_glance: 1, gorgon_strike: 2, gorgon_dance: 1 }), ph(0.5, { gorgon_glance: 1, gorgon_coil: 2, gorgon_tresses: 1, gorgon_portrait: 1, gorgon_dance: 1 }))),
    stats: st(4525, 130, 55, 4, 3, 10), drops: { echoes: 2400 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 1600 to 3350, damage 50 to 71; eased after it was played to 3350 and 52; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 3350 to 4525, damage 52 to 55) (round 97: health 1200 to 1600, a buff: the bot took 0.38 lives of her, under the early horrors' 0.4) (2026-11-29 calibration: damage 53 to 50)
  },
  {
    id: 'hypnos', name: 'Hypnos', source: 'Hypnos', regions: ['dreamlands'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'bone', scale: 2.3, eyes: 2, glow: 'purple', gear: ['halo'] },
    model: { asset: 'hypnos', approved: true, keeps: ['head', 'crown'] }, // the tale's friend: slight, black-clad, bearded, marble-browed, black-eyed, poppies in his hair; at half his health his hair whitens; the head is the bust that is left (docs/creature_models/hypnos.md)
    ...scripted('mind_thief', phases(ph(1, { hypnos_eyes: 1, hypnos_drift: 2, hypnos_slumber: 1, hypnos_crown: 1, hypnos_hours: 1 }, { hooks: ['time_skip'] }), ph(0.5, { hypnos_eyes: 1, hypnos_ray: 2, hypnos_drift: 1, hypnos_circle: 1, hypnos_abyss: 2 }, { hooks: ['time_skip', 'camera_warp'], settles: 120 }))),
    stats: st(6050, 150, 81, 3.4, 3, 10), drops: { echoes: 2000 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 3400 to 6050, damage 98 to 90; eased after it was played to 6050 and 86; 2027-01-02, for the gauges his blows fill: damage 86 to 81) (round 83: health 1300 to 1900 and damage 48 to 60, as far as his vortex may go: with his skips no longer taking the time from a person he fell in 23 seconds and cost 0.13 lives, where he had cost 0.30) (2026-11-29 calibration: health 3450 to 2900, damage 68 to 74) (2026-12-22, recalibrated: health 2900 to 3400, damage 74 to 98, his blows struck at arm's length too: 0.26 lives to 0.69, in 86 seconds)
  },
  {
    id: 'the_outsider', name: 'The Outsider', source: 'The Outsider', regions: ['hub'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'mold', scale: 2, eyes: 2, gear: ['tatters'] }, model: { asset: 'the_outsider', approved: true }, // its eaten frame in its rotted jacket (docs/creature_models/the_outsider.md)
    ...scripted('brute', phases(ph(1, { outsider_clutch: 1, outsider_rake: 2, outsider_shriek: 1, outsider_topple: 1, outsider_maul: 1 }), ph(0.4, { outsider_clutch: 2, outsider_rake: 1, outsider_stumble: 1, outsider_shriek: 1, outsider_maul: 1, outsider_topple: 1 }))),
    stats: st(2050, 130, 30, 3, 3, 10), drops: { echoes: 1200 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1150 to 2150, damage 26 to 32; eased after it was played to 1950 and 28; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 1950 to 2050, damage 28 to 30) (2026-11-29 calibration: health 950 to 1150, damage 31 to 26) (2026-12-05, the soulslike's contract: no pause to heal in, 0.38 lives to 0.46)
  },
  {
    id: 'terrible_old_man', name: 'The Terrible Old Man', source: 'The Terrible Old Man', regions: ['providence'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'bone', scale: 1.8, eyes: 2, gear: ['brim', 'beard', 'cane'] }, model: { asset: 'terrible_old_man', approved: true, over: 0.18 }, // tall and lean, stooped on his knotted cane (docs/creature_models/terrible_old_man.md)
    ...scripted('caster', phases(ph(1, { summon: 2, oldman_tread: 1, oldman_cutlass: 1 }, { summons: ['moon_bog_wraith'] }), ph(0.5, { summon: 1, oldman_pendulums: 1, oldman_fog: 1, oldman_shipmates: 1 }, { summons: ['moon_bog_wraith'] }))),
    stats: st(2900, 130, 59, 2.4, 1.5, 6), drops: { echoes: 1500 }, insightOnSight: 1, // (2026-12-25, the rebalance: health 1650 to 2900, damage 43 to 69; eased after it was played to 2900 and 59) (round 97: health 1150 to 1850, a buff: the bot took 0.25 lives of him, the least of any early horror) (2026-11-29 calibration: health 1500 to 1650, damage 45 to 43; kept before Simon Orne in the order a person meets them)
  },
  {
    id: 'zkauba', name: 'Zkauba the Wizard', source: 'Through the Gates of the Silver Key', regions: ['beyond'], canonLooks: true,
    sprite: { silhouette: 'hunched', palette: 'stone', scale: 2.6, eyes: 2, glow: 'purple', body: [0.703125, 0.22] }, // 1.83 m to the crown, not a hunched figure's 2.2 (round 57); no staff (Phase 19a: the tale gives him none, only the Silver Key)
    model: { asset: 'zkauba', approved: true, still: true, husk: true, keeps: ['coat', 'legL', 'legR', 'sleeveL', 'sleeveR', 'mittenL', 'mittenR', 'hat', 'mask', 'muffler', 'clock'] }, // "a waxen mask and loose costume enabling him to pass among men as a human being of a sort", white mittens, the Silver Key; at the change it falls empty and stays (docs/creature_models/zkauba.md)
    // (2026-12-23, Phase 19a) disguised is his first phase alone; under half his health the wax comes loose, the seams go, and the wizard of Yaddith stands up out of the clothes (his eldritch variant, shown by that phase and never by a failing mind alone); from the change the fight follows the variant's own script below, so the later phase written here is never fought (it keeps the first body's list whole)
    ...scripted('caster', phases(ph(1, DISGUISED), ph(0.5, DISGUISED, { hooks: ['arena_reconnect'], eldritch: true }))),
    stats: st(6475, 190, 57, 3.4, 2.5, 9), drops: { echoes: 2200 }, insightOnSight: 2, // (2026-12-25, the rebalance: health 4150 to 7700, damage 64 to 63; eased after it was played to 7700 and 57; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 7700 to 6475) (round 97: health 2250 to 2850, its highest in the tables) (2026-11-29 calibration: damage 84 to 64)
    variantByPhase: true,
    eldritchVariant: {
      model: { asset: 'zkauba_eldritch', husk: false, keeps: ['key', 'clock'] }, // "rugose, partly squamous, and curiously articulated in a fashion mainly insect-like": four thin arms, a tapir's snout, the key in his right upper claw; he dies into his clock
      ...scripted('caster', phases(
        ph(1, UNMASKED, { eldritch: true }),
        ph(0.5, UNMASKED, { hooks: ['arena_reconnect'], eldritch: true, opening: { move: 'zkauba_unmask', frames: 190, untouched: 150, advance: { window: [150, 176], distance: 0.6 } } }),
      )),
    },
  },
]);
