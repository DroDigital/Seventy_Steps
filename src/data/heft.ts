/**
 * What a great body's mass asks of its blows (2026-12-24, the weight pass; docs/BOSS_WEIGHT.md: "a large boss must carry a real sense of
 * weight and impact"). A body k times taller moves naturally at the root of k times the speed and takes the root of k times as long. So a
 * body of `GREAT` metres or more gathers itself, falls, travels, comes to rest and turns by its size: `HEFT` names, for each blow whose own
 * numbers are quicker than that, the frames its mass needs, laid over the blow as it is made (data/attacks.ts). The rows are measured from
 * the models by tools/creatures/weigh.py, which also lays the clips out on them; tests/bossWeight.test.ts holds every great body to the
 * rules below. Pure data and small maths: no Three.js.
 */

export const WEIGHT = {
  great: 3, // metres: a body this tall or taller is held to its weight
  half: 2.4, // the fastest half of its mass may go as a blow is delivered, by √(gH): a little under what three in four of a man's blows keep to (2.56)
  quarter: 3.1, // the fastest a quarter of it may (its heavy limbs), by the same
  drive: 2.25, // g: no mass is thrown or let fall harder than this (a fall takes at most a third less time than a body let go)
  brake: 3, // g: nor stopped harder, but by what it strikes
  windup: 0.36, // seconds a man takes to gather a blow (the lower quartile): a great body as much longer as the root of its size is greater
  man: 1.8, // metres: the man it is measured by
} as const;

/** A blow's frames as its mass needs them; what is left out stands as the blow has it. */
export interface Heft {
  windup?: number;
  active?: number;
  recovery?: number;
  travel?: Travel;
}

/** How a body is carried through its blow's lunge: from `lead` frames before it lands to `trail` after its active frames, over the first share of them (`rise`) getting up its speed and over the last (`brake`) losing it. */
export interface Travel { lead: number; trail: number; rise: number; brake: number }

/** The share of its way a body has gone at `t` (0..1) of its travel: gathering speed, steady, then losing it. */
export function travelled(t: number, rise = 0, brake = 0): number {
  const u = Math.min(1, Math.max(0, t));
  const whole = 1 - rise / 2 - brake / 2;
  if (rise > 0 && u < rise) return (u * u) / (2 * rise) / whole;
  if (brake > 0 && u > 1 - brake) return 1 - ((1 - u) * (1 - u)) / (2 * brake) / whole;
  return (u - rise / 2) / whole;
}

/** The share of a turning rate a body of this height keeps: all of it under `WEIGHT.great`, less by the root of its size above (a colossus comes round slowly). */
export const turnShare = (height: number): number => Math.min(1, Math.sqrt(WEIGHT.great / height));

/** The least frames a body of this height may take to gather a blow that opens. */
export const leastGather = (height: number): number => (height >= WEIGHT.great ? Math.round(WEIGHT.windup * Math.sqrt(height / WEIGHT.man) * 60) : 0);

/** The frames a great body takes to reel, and to come down dead, where the common ones (34, 80) would let it fall faster than its weight does: by creature, or a form of one. */
export const REEL: Readonly<Record<string, { stagger?: number; death?: number }>> = {
  bokrug: { death: 88 },
  cthulhu: { stagger: 67, death: 95 },
  dhole: { stagger: 35, death: 90 },
  father_dagon: { death: 100 },
  gug: { death: 103 },
  hastur: { stagger: 54 },
  martins_beach_horror: { death: 87 },
  mother_hydra: { stagger: 53, death: 105 },
  'nyarlathotep#eldritch': { stagger: 38 },
  other_gods: { death: 138 },
  shantak: { stagger: 42, death: 81 },
  shub_niggurath: { death: 92 },
  star_spawn: { stagger: 39 },
  umr_at_tawil: { death: 84 },
  wilbur_whateley: { death: 90 },
  yithian: { stagger: 37 },
  yithian_archivist: { stagger: 41 },
};

/** By creature, or a form of one (`id#eldritch`, `id#boss`), and its blow (tools/creatures/weigh.py --need --write lays both tables). */
export const HEFT: Readonly<Record<string, Readonly<Record<string, Heft>>>> = {
  bokrug: {
    bokrug_jaws: { windup: 61, recovery: 40, travel: { lead: 35, trail: 9, rise: 0.25, brake: 0.05 } },
    bokrug_lunge: { windup: 86, active: 35, recovery: 28, travel: { lead: 26, trail: 12, rise: 0.2, brake: 0.1 } },
    bokrug_thrash: { windup: 41, active: 40, recovery: 76 },
    bokrug_flood: { windup: 97 },
    bokrug_mire: { windup: 45 },
    bokrug_doom: { windup: 32 },
    bokrug_doom_burst: { windup: 28, recovery: 55 },
  },
  colossus_pyramids: {
    colossus_paw: { windup: 60 },
    colossus_grasp: { windup: 60, active: 24 },
    colossus_lumber: { windup: 62, active: 38, recovery: 51, travel: { lead: 19, trail: 12, rise: 0.15, brake: 0.15 } },
    colossus_sands: { windup: 60 },
    colossus_hammer: { windup: 84 },
    colossus_jaws: { windup: 60, recovery: 43, travel: { lead: 13, trail: 10, rise: 0.05, brake: 0.2 } },
    colossus_heave: { windup: 60 },
    colossus_dunes: { windup: 60 },
    colossus_columns: { windup: 60 },
  },
  cthulhu: {
    cthulhu_feelers: { windup: 141, active: 23, recovery: 72 },
    cthulhu_claw: { windup: 135 },
    cthulhu_claw_2: { windup: 21, active: 51, recovery: 79 },
    cthulhu_seize: { windup: 143, recovery: 89 },
    cthulhu_call: { windup: 57, active: 28 },
    cthulhu_surge: { windup: 105, recovery: 85 },
    cthulhu_fall: { windup: 200, recovery: 115 },
    cthulhu_wings: { windup: 114, active: 11, recovery: 82 },
    cthulhu_rise: { windup: 102, recovery: 86 },
    cthulhu_drown: { windup: 44, active: 73 },
    cthulhu_drown_burst: { windup: 94, recovery: 62 },
  },
  dhole: {
    dhole_maw: { windup: 39, recovery: 29, travel: { lead: 18, trail: 5, rise: 0.15, brake: 0.05 } },
    dhole_length: { windup: 80 },
    dhole_writhe: { windup: 48, recovery: 31, travel: { lead: 17, trail: 11, rise: 0.1, brake: 0.1 } },
    dhole_writhe_2: { windup: 61, recovery: 36, travel: { lead: 26, trail: 15, rise: 0.1, brake: 0.05 } },
    dhole_writhe_3: { windup: 59, recovery: 46, travel: { lead: 27, trail: 1, rise: 0.15, brake: 0.05 } },
    dhole_slime: { windup: 59 },
    dhole_tunnel: { windup: 62 },
  },
  dunwich_horror: {
    dunwich_ropes: { windup: 48 },
    dunwich_tread: { windup: 48 },
    dunwich_tread_2: { windup: 31 },
    dunwich_crash: { windup: 63, active: 39, recovery: 44, travel: { lead: 23, trail: 13, rise: 0.15, brake: 0.15 } },
    dunwich_furrow: { windup: 48 },
    dunwich_rush: { windup: 48, active: 9 },
    dunwich_suck: { windup: 48 },
  },
  father_dagon: {
    dagon_monolith: { windup: 123, recovery: 68 },
    dagon_arms: { windup: 92, active: 38, recovery: 89 },
    dagon_tide: { windup: 104, recovery: 59 },
    dagon_wake: { windup: 68, active: 29, recovery: 70 },
    dagon_bellow: { windup: 46, active: 26 },
    dagon_wade: { windup: 105, active: 37, recovery: 78, travel: { lead: 32, trail: 12, rise: 0.35, brake: 0.1 } },
    dagon_breach: { windup: 113, recovery: 102 },
  },
  'flying_polyp#boss': {
    polyp_wind: { windup: 39 },
    polyp_lash: { windup: 39, active: 16 },
    polyp_gale_burst: { windup: 12 },
    polyp_burst: { windup: 39 },
  },
  ghatanothoa: {
    ghatan_tentacles: { windup: 91 },
    ghatan_crush: { windup: 100, recovery: 49 },
    ghatan_lava: { windup: 72 },
    ghatan_tremor: { windup: 72, recovery: 45 },
    ghatan_rise: { windup: 72 },
    ghatan_roar: { windup: 26, active: 38 },
    ghatan_vents: { windup: 72 },
  },
  great_ones: {
    greatones_stamp: { windup: 66, recovery: 42, travel: { lead: 31, trail: 1, rise: 0.05, brake: 0.05 } },
    greatones_reap: { windup: 45, recovery: 55, travel: { lead: 17, trail: 16, rise: 0.05, brake: 0.15 } },
    greatones_cloud: { windup: 46 },
    greatones_descent: { windup: 51, active: 26, recovery: 49, travel: { lead: 21, trail: 8, rise: 0.05, brake: 0.05 } },
    greatones_dance: { windup: 83 },
  },
  gug: {
    gug_talons: { windup: 40, active: 10, recovery: 27 },
    gug_fists: { windup: 63 },
    gug_seize: { windup: 38 },
    gug_jaws: { windup: 38, recovery: 44, travel: { lead: 20, trail: 2, rise: 0.65, brake: 0.05 } },
    gug_stone: { windup: 101 },
  },
  hastur: {
    hastur_name: { windup: 32, active: 19, recovery: 50 },
    hastur_sign: { windup: 38, recovery: 48 },
    hastur_hali: { active: 48, recovery: 53 },
    hastur_star: { recovery: 63 },
    hastur_tatters: { active: 33, recovery: 54 },
    hastur_carcosa: { windup: 71, recovery: 58 },
    hastur_king: { windup: 43, recovery: 67 },
    hastur_stride: { windup: 75, recovery: 38 },
  },
  martins_beach_horror: {
    martin_rope: { windup: 37 },
    martin_sweep: { windup: 51, active: 21 },
    martin_undertow: { active: 63 },
    martin_undertow_burst: { windup: 39 },
    martin_spray: { windup: 45, active: 18 },
    martin_breaker: { windup: 65 },
  },
  mother_hydra: {
    hydra_clasp: { windup: 100, active: 10, recovery: 54 },
    hydra_hop: { windup: 135, recovery: 75, travel: { lead: 78, trail: 1, rise: 0.05, brake: 0.2 } },
    hydra_paws: { windup: 90, active: 42, recovery: 11 },
    hydra_paws_2: { windup: 67, active: 45, recovery: 49 },
    hydra_spawn: { windup: 71, recovery: 55 },
    hydra_spit: { windup: 79, recovery: 37 },
    hydra_depths: { windup: 58, active: 87, recovery: 2 },
    hydra_depths_burst: { windup: 71 },
    hydra_eels: { windup: 70 },
    hydra_eels_2: { windup: 41 },
  },
  nug: {
    nug_maw: { windup: 45, recovery: 38, travel: { lead: 14, trail: 6, rise: 0.05, brake: 0.05 } },
    nug_pound: { windup: 45, recovery: 23 },
    nug_pound_2: { windup: 35 },
    nug_rumble: { windup: 39 },
    nug_roll: { windup: 62, active: 34, recovery: 51, travel: { lead: 28, trail: 11, rise: 0.45, brake: 0.15 } },
    nug_burst: { windup: 39 },
    nug_boils: { windup: 39 },
  },
  'nyarlathotep#eldritch': {
    nyar_chaos: { active: 24 },
    nyar_grip: { windup: 40 },
    nyar_howl: { windup: 30 },
    nyar_maw_burst: { windup: 43 },
    nyar_stars: { windup: 45 },
    nyar_fist: { windup: 64 },
  },
  other_gods: {
    othergods_smite: { windup: 45 },
    othergods_smite_2: { windup: 37, recovery: 40 },
    othergods_scream: { recovery: 34 },
    othergods_eclipse: { windup: 57 },
    othergods_tremor: { windup: 51 },
    othergods_tremor_2: { windup: 41, recovery: 43 },
    othergods_fall: { windup: 79, active: 70, recovery: 65, travel: { lead: 21, trail: 24, rise: 0.05, brake: 0.15 } },
    othergods_spokes: { windup: 45 },
  },
  rhan_tegoth: {
    rhan_suckers: { active: 13 },
    rhan_proboscis: { windup: 41, recovery: 41, travel: { lead: 17, trail: 6, rise: 0.15, brake: 0.05 } },
    rhan_claws: { active: 16 },
    rhan_feast: { recovery: 10, travel: { lead: 11, trail: 4, rise: 0.15, brake: 0.05 } },
    rhan_feast_2: { windup: 22, recovery: 11, travel: { lead: 10, trail: 3, rise: 0.15, brake: 0.05 } },
    rhan_feast_3: { windup: 37, recovery: 45, travel: { lead: 15, trail: 5, rise: 0.15, brake: 0.05 } },
    rhan_throne: { windup: 53, active: 40, recovery: 43, travel: { lead: 20, trail: 12, rise: 0.3, brake: 0.15 } },
    rhan_hum: { active: 20 },
    rhan_stomp: { windup: 53 },
  },
  shantak: {
    shantak_bite: { windup: 46, recovery: 48, travel: { lead: 23, trail: 9, rise: 0.1, brake: 0.05 } },
    shantak_buffet: { windup: 71, recovery: 59 },
    shantak_stoop: { windup: 80, active: 25, recovery: 79, travel: { lead: 27, trail: 8, rise: 0.15, brake: 0.05 } },
    shantak_skim: { windup: 86, active: 46, recovery: 80, travel: { lead: 24, trail: 13, rise: 0.05, brake: 0.05 } },
    shantak_toss: { windup: 44, recovery: 31, travel: { lead: 17, trail: 12, rise: 0.05, brake: 0.1 } },
    shantak_toss_2: { windup: 36, recovery: 34, travel: { lead: 18, trail: 12, rise: 0.05, brake: 0.1 } },
    shantak_toss_3: { windup: 67, recovery: 66, travel: { lead: 23, trail: 10, rise: 0.2, brake: 0.05 } },
    shantak_scream: { windup: 64, active: 61, recovery: 43 },
    shantak_nitre: { windup: 103, recovery: 63 },
  },
  'shoggoth#boss': {
    shoggoth_pseudopods: { windup: 40 },
    shoggoth_crush: { windup: 56 },
    shoggoth_eyes: { windup: 40 },
    shoggoth_maw_burst: { windup: 22 },
    shoggoth_train: { windup: 66, active: 55, recovery: 45, travel: { lead: 28, trail: 18, rise: 0.2, brake: 0.15 } },
    shoggoth_ripple: { windup: 40 },
  },
  shub_niggurath: {
    shub_ropes: { windup: 69, active: 58, recovery: 49 },
    shub_stampede: { windup: 85, active: 56, recovery: 69, travel: { lead: 18, trail: 18, rise: 0.1, brake: 0.15 } },
    shub_birth: { windup: 58 },
    shub_musk: { windup: 46 },
    shub_hoof: { windup: 76, recovery: 45 },
    shub_roots: { windup: 68 },
    shub_bleat: { windup: 23, active: 33 },
    shub_young: { windup: 68 },
    shub_womb_burst: { windup: 37, recovery: 46 },
  },
  star_spawn: {
    spawn_lash: { active: 7 },
    spawn_fall: { windup: 91, recovery: 50, travel: { lead: 49, trail: 2, rise: 0.5, brake: 0.05 } },
    spawn_seize: { windup: 39, active: 8 },
    spawn_coil: { active: 12 },
    spawn_coil_2: { active: 13 },
    spawn_dream: { active: 25 },
  },
  tsathoggua: {
    tsath_ooze: { windup: 36 },
  },
  umr_at_tawil: {
    umr_step: { recovery: 25 },
    umr_sphere: { windup: 43, recovery: 40, travel: { lead: 18, trail: 5, rise: 0.3, brake: 0.05 } },
    umr_yield: { recovery: 45 },
  },
  wilbur_whateley: {
    wilbur_hands: { active: 11 },
    wilbur_sabbat: { windup: 45 },
  },
  yeb: {
    yeb_tendrils: { windup: 38 },
    yeb_veil: { windup: 31 },
    yeb_grope: { active: 15 },
    yeb_flames: { windup: 45 },
  },
  yig: {
    yig_fangs: { windup: 34 },
    yig_venom: { windup: 38 },
    yig_coils: { windup: 34, recovery: 31, travel: { lead: 10, trail: 12, rise: 0.05, brake: 0.4 } },
    yig_coils_2: { windup: 19, recovery: 30, travel: { lead: 9, trail: 17, rise: 0.1, brake: 0.75 } },
    yig_coils_3: { windup: 55, active: 10, recovery: 47, travel: { lead: 29, trail: 4, rise: 0.35, brake: 0.05 } },
    yig_slither: { windup: 56, active: 34, recovery: 51, travel: { lead: 24, trail: 12, rise: 0.25, brake: 0.15 } },
  },
  yithian: {
    yith_nip: { windup: 29, active: 7 },
    yith_nip_2: { windup: 17, recovery: 28, travel: { lead: 8, trail: 2, rise: 0.05, brake: 0.05 } },
    yith_clamp: { windup: 29, active: 7 },
  },
  yithian_archivist: {
    archive_nip: { windup: 29, active: 7 },
    archive_clack: { windup: 29, active: 7 },
    archive_clack_2: { active: 7 },
    archive_clack_3: { recovery: 42, travel: { lead: 8, trail: 4, rise: 0.05, brake: 0.1 } },
  },
};
