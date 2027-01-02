/**
 * Which blow carries which affliction (2026-12-29; docs/AFFLICTIONS.md §2), each from what the blow is in its tale: teeth, talons, nippers and
 * blades bleed; venom, spores, ichor and grave-dust poison; torches, lightning, lava and the Colour burn; ice, rime, the deep and the polyps'
 * wind freeze; songs, stares, flutes and thoughts bring delirium. Fists, hooves, paws and falling bodies are not here: they only hurt.
 *
 * The number is the load one touch of it leaves (100 takes hold, data/afflictions.ts): about 25 to 35 for a light cut, 40 to 50 for what is made
 * to do it, and more where the tale leaves no doubt. For what lies or hangs in the air (a pool, a cloud) and for what works on the mind (a cry,
 * a stare) it is the load of a second in it, or of the whole of it heard. A blow carries one affliction, never two.
 *
 * `compileAttack` (data/attacks.ts) lays them on the moves. Data only.
 */

import type { AfflictionId, Carried } from './afflictions';
import type { AttackId } from './schema';

type Loads = Readonly<Partial<Record<AttackId, number>>>;

const BLEEDS: Loads = {
  // The land's.
  ghoul_rake: 30, ghoul_worry: 24, ghoul_worry_2: 24, ghoul_worry_3: 40, ghoul_snap: 24, ghoul_bound: 36, // gnawers, with claws made for graves
  corpse_claw: 30, corpse_seize: 26, // the risen dead: nails and teeth, and nothing in them that stops at the skin
  bhi_take: 16, bhi_take_2: 16, // the dead men of K'n-yan, whose fingers are bone
  trog_gnaw: 30, trog_frenzy: 22, trog_frenzy_2: 34, trog_drag: 24, // the drove that "gnawed" in its pens, and feeds on what it drags down
  deep_rake: 28, deep_drag: 22, // long webbed paws, clawed
  festival_beak: 26, festival_claw: 24, festival_claw_2: 30, festival_swoop: 30,
  martense_fang: 30, martense_claw: 34, martense_tear: 28, martense_tear_2: 28, martense_tear_3: 44, martense_drop: 38, // "yellow fangs", "sharpened" talons, and a taste for it
  gnoph_gore: 40, gnoph_sweep: 28, gnoph_maul: 22, gnoph_maul_2: 22, // a sharp horn
  rats_devour: 14, // each bite is little; the swarm is not
  nameless_snap: 30, nameless_rend: 24, nameless_rend_2: 24, nameless_rend_3: 34, nameless_rush: 34, // it comes jaws first
  mummy_snap: 20,
  tsathian_draw: 38, tsathian_measure: 30, tsathian_measure_2: 42, // a K'n-yan sword
  cave_chop: 26,
  ghast_nip: 30, ghast_maul: 34, ghast_maul_2: 34,
  zoog_nibble: 12, zoog_worry: 10, zoog_worry_2: 10, zoog_worry_3: 16,
  moonbeast_pole: 26, moonbeast_pole_2: 26, moonbeast_pole_3: 34, moonbeast_javelin: 34, // a spear's point, and its aim is to hurt
  leng_jab: 30, leng_rush: 38, leng_dance_2: 28, leng_javelin: 34,
  saturn_bite: 14, saturn_rake: 14, saturn_rake_2: 14, saturn_rake_3: 24,
  eryx_thrust: 38, eryx_cut: 42,
  gaunt_lash: 38, // the barbed tail
  wamp_snap: 14,
  gyaa_nip: 24,
  gnorri_fin: 26, // the fin of its forearm cuts as a scythe does
  young_snap: 28,
  // The greater ones.
  migo_nipper: 34, migo_clatter: 24, migo_clatter_2: 38, migo_seize: 18, // "saw-toothed" nippers
  yith_nip: 26, yith_nip_2: 26, yith_clamp: 26,
  gug_talons: 32, gug_seize: 20, gug_jaws: 40, // the upright mouth
  dhole_maw: 28,
  shantak_bite: 30, shantak_toss_3: 34,
  yekub_rake: 24, yekub_clasp: 20,
  // The horrors.
  outsider_rake: 26, outsider_maul: 22, outsider_maul_2: 22,
  jenkin_nip: 20, jenkin_gnaw: 18, jenkin_gnaw_2: 18, jenkin_gnaw_3: 18, jenkin_hands: 16, jenkin_heart: 50, // "biting him sharply in the wrist"; "something had eaten his heart out"
  ephraim_knock_4: 24, ephraim_knock_5: 28,
  keziah_knife: 36, keziah_rite: 55, keziah_throttle: 18, // the knife of the rite, and "those murderous claws" at his throat
  wilbur_feelers: 20, wilbur_feelers_2: 20, wilbur_draw_burst: 28, // the feelers of his belly, "with red sucking mouths"
  hound_snap: 24, hound_snap_2: 24, hound_worry: 34, hound_maul: 26, hound_maul_2: 26, hound_maul_3: 38, hound_pounce: 24,
  unnamable_lash: 28, unnamable_maw_shut: 38, // "four claws" on the scar
  oldman_cutlass: 30, oldman_cutlass_2: 30, oldman_cutlass_3: 42,
  orne_thrust: 34, orne_riposte: 26, orne_riposte_2: 26, orne_riposte_3: 38,
  hutchinson_fangs: 34,
  pit_reach: 18, pit_thrash: 26, // the long limb draws him onto the teeth about its mouth; the others end in half-made claws
  lilith_talons: 28, lilith_talons_2: 28, lilith_tear: 24, lilith_embrace: 18, // she is fed on blood
  whisperer_shear: 34, whisperer_stoop: 32,
  dunwich_suck: 30, // it sucks blood
  bokrug_jaws: 32,
  nug_maw: 30, // the upright maw down the front of it
  rhan_suckers: 34, rhan_proboscis: 38, rhan_claws: 26, rhan_feast: 26, rhan_feast_2: 26, rhan_feast_3: 40, // every offering was found drained
  cthulhu_claw: 34, cthulhu_claw_2: 30, cthulhu_seize: 16, // "prodigious claws"
  hydra_eels: 26, hydra_eels_2: 26,
  colossus_jaws: 32, colossus_paw: 30, colossus_grasp: 18, // five shaggy heads are its forepaw, and each has "rigid tentacles" to seize its food
  shoggoth_engulf: 18, shoggoth_maw_burst: 32, // the Old Ones it killed were "sucked to a ghastly headlessness"
  shub_roots: 24,
  zkauba_hands: 28, // the clawed Yaddithian
  // Those who fight beside him.
  ulthar_bite: 24, ulthar_throat: 34, ulthar_cuff: 18, ulthar_cuff_2: 18, ulthar_cuff_3: 24, ulthar_spring: 26, ulthar_leap: 30, ulthar_clan: 14,
  pickman_gnaw: 22, pickman_gnaw_2: 26, pickman_gnaw_3: 34, pickman_thrust: 36, pickman_javelin: 32,
};

const POISONS: Loads = {
  festival_retch: 40, // what it throws up
  mummy_urn: 42, mummy_grab: 18, // the dust of a tomb long shut
  valusia_nip: 34, valusia_weave_2: 34, valusia_drop: 55, // venom, on the fang and on the floor
  eryx_dart: 60, // the man-lizards' poisoned darts
  brood_prick: 38, // a child of Yig
  wamp_muck: 34, wamp_gnaw: 12, wamp_gnaw_2: 12, wamp_gnaw_3: 18, // it is born of dead cities' rot
  young_ichor: 40,
  migo_spore: 45,
  shog_slime: 34, shog_pustules: 26,
  nkai_glob: 40, nkai_thread: 30,
  dhole_slime: 36,
  // The horrors.
  munoz_ammonia: 34,
  charles_vial: 42, charles_splash: 45, charles_poison: 100, charles_vials: 38, // the poison his father died of
  haunter_foetor: 30,
  gorgon_strike: 32, gorgon_strike_2: 32, gorgon_coil: 22, gorgon_tresses: 24, // the serpents of her hair
  tomb_gases: 36,
  shunned_mould: 26, shunned_vapour: 36, shunned_fungus: 26, // the vapours that wasted a family
  dunwich_foetor: 34,
  whisperer_odour: 30,
  yeb_ichor: 34,
  yig_fangs: 36, yig_strike: 38, yig_venom: 48, yig_coils_3: 34, yig_rattle: 36,
  tsath_slime: 34, tsath_miasma: 34, tsath_ooze: 34,
  hydra_spit: 34,
  shub_birth: 34, shub_musk: 32,
  shoggoth_eyes: 32, // the pustules of its own green light, as they burst
  curwen_dust: 34, orne_salts: 28, // the "essential Saltes" of the dead, breathed in
  nug_boils: 30, nug_burst: 30,
  colossus_heave: 32, // what lies under that temple, and its reek with it
};

const BURNS: Loads = {
  hybrid_lantern: 45,
  leng_torch: 34, leng_dance: 26, leng_brand: 45,
  ib_platter: 34, ib_flame: 45, // the flame on the golden platter
  yith_bolt: 34, yith_beam: 45, yith_arc: 34, // the lightning gun
  yekub_spark: 40,
  // The horrors.
  haunter_talon: 34, haunter_stoop: 28, // it left its dead charred
  colour_shaft: 28, colour_shaft_2: 28, colour_well: 34, colour_bloom: 30, colour_blight: 34, colour_flare: 30, colour_column: 28, // "cold an' wet, but it burns"
  brother_burning: 60,
  hutchinson_castle: 34, hutchinson_ray: 34, hutchinson_arc: 28,
  orne_fan: 28, orne_circle: 32, orne_flasks: 30,
  shunned_nitre: 32,
  curwen_pyre: 34, curwen_salts: 32, curwen_lance: 28, // vitriol burns as fire does
  wilbur_sabbat: 28,
  yeb_flames: 34, yeb_bog: 34, yeb_embers: 34,
  ghatan_lava: 38, ghatan_vents: 34,
  hastur_star: 34,
  ephraim_storm: 28,
  zkauba_rays: 24, zkauba_rays_2: 24, zkauba_suns: 28,
  nyar_sparks: 32, nyar_glare: 24, nyar_instruments: 26, // "instruments of glass and metal", and "much of the sciences": electricity
  yog_storm: 28, yog_ray: 30, yog_iris_sweep: 26, yog_volley: 18, // the waves of it "beat and hammered and burned"
  blind_rays: 30, chaos_rays: 30, // the "nuclear chaos"
  greatones_stars: 28,
  // Those who fight beside him.
  nasht_flame: 45, nasht_pillar: 60, nasht_ward: 45, // the pillar of flame
};

const FREEZES: Loads = {
  gnoph_ice: 48, gnoph_maul_3: 28, gnoph_rush: 26, // it is of Greenland's ice
  wraith_drown: 40, // the bog's water
  polyp_gust: 34, polyp_squall: 38, // the wind that outlasted a race
  gnorri_brine: 30, gnorri_surge: 22,
  deep_gout: 24, // sea-water out of the deep
  shantak_nitre: 34, shantak_buffet: 22, // rime and nitre shaken off its wings
  // The horrors.
  munoz_touch: 34, munoz_clasp: 40, munoz_thaw: 38, // his ice-cold hand
  martin_spray: 22, martin_breaker: 34, martin_undertow_burst: 30,
  bokrug_flood: 30, bokrug_mire: 26, bokrug_doom_burst: 28,
  cthulhu_surge: 30, cthulhu_drown_burst: 28,
  dagon_wake: 24, dagon_tide: 32, dagon_breach: 24,
  hydra_depths_burst: 28,
  polyp_wind: 30, polyp_gale_burst: 34, polyp_whistle: 28, polyp_burst: 28,
  unnamable_rush: 28, // "a noxious rush of noisome, frigid air"
  lilith_waters_burst: 30, // the black water under Red Hook
  hastur_hali: 28, // the lake under the black stars
  greatones_descent: 28, // out of the cloud about a mountain's top
  zann_gale: 28, // the wind out of the black window
  umr_sphere: 34, umr_light: 34, // the sphere, "cold"
  othergods_eclipse: 28, othergods_spokes: 26, // the ice of Hatheg-Kla's summit
};

const MADDENS: Loads = {
  ghoul_glibber: 34, corpse_scream: 38, cultist_chant: 36, cultist_howl: 30, trog_gibber: 26, deep_bay: 34, hybrid_jabber: 26,
  order_chant: 38, festival_shriek: 20, martense_stare: 40, gnoph_howl: 32, wraith_pipes: 45, wraith_beckon: 30, nameless_hiss: 28, mummy_groan: 32,
  valusia_fix: 34, tsathian_thought: 48, tsathian_command: 45, gyaa_alarm: 26, cave_voice: 34, ghast_cough: 30, zoog_flutter: 18, zoog_eyes: 20,
  gaunt_tickle: 34, gaunt_clutch: 30, gaunt_knead: 45, gaunt_blank: 45, // they tickle, and it is worse than any wound
  moonbeast_flute: 50, moonbeast_feelers: 24, saturn_yowl: 20, saturn_stare: 28, wamp_croak: 20, ib_mist: 40, eryx_mirth: 34, young_bleat: 36,
  being_drift: 42, // it goes through him, and he feels it go: "drifting through my supposedly solid body"
  migo_buzz: 38, elder_pipe: 32, shog_pipe: 40, spawn_dream: 60, yith_probe: 45, polyp_pipe: 36, gug_grimace: 36, shantak_scream: 34, yekub_mirror: 45,
  // The horrors.
  charles_curse: 34, outsider_shriek: 38, ephraim_stare: 45, ephraim_drawn_out: 34, keziah_eye: 34, keziah_croak: 34, hound_bay: 40, unnamable_shriek: 38,
  blackman_regard: 45, blackman_seize: 18, blackman_choke: 18, // he holds them at his arm's length, and looks at them
  pit_leap: 34, // the whole of it seen at once: of one glance down that shaft Willett "was undoubtedly as stark mad as any inmate"
  gorgon_glance: 45, tomb_voice: 48, curwen_invocation: 38, curwen_formula: 24, wilbur_bleat: 34, wilbur_words: 24, // (the Formula, and the words of the book)
  dunwich_cry: 36, whisperer_buzz: 40, whisperer_cylinders: 28, whisperer_needle: 26,
  lilith_hymn: 26, lilith_curse: 34, martin_eye: 55, martin_rope: 18, // (no hand could let go of that rope: it held the mind)
  tsath_yawn: 30, nug_drone: 34, greatones_glance: 28, rhan_hum: 34, cthulhu_call: 60, ghatan_stare: 60, ghatan_roar: 30,
  hastur_name: 48, hastur_sign: 60, hastur_carcosa: 38, dagon_bellow: 36, hypnos_eyes: 48, hypnos_poppy: 34, hypnos_slumber: 38, hypnos_abyss_burst: 34,
  priest_flute: 26, priest_flute_2: 26, priest_mask: 50, priest_fan: 24, priest_incense: 34, shoggoth_tekeli: 40, zann_shriek: 40, zann_music: 22, zann_chord: 24, zann_notes: 24, zann_bow: 24,
  pipers_drone: 42, pipers_phrase: 20, pipers_phrase_2: 20, pipers_phrase_3: 20, pipers_chord: 22, pipers_chord_2: 22, pipers_echo: 22,
  nyar_eye: 48, nyar_dream: 34, nyar_howl: 40, nyar_screen: 26, haunter_eclipse: 22, oldman_pendulums: 22,
  yog_spheres: 34, yog_iris: 28, yog_maw_burst: 34, // "only a congeries of iridescent globes, yet stupendous in its malign suggestiveness"
  greatones_dance: 24, ancients_pillar: 28,
  othergods_scream: 36, umr_veil: 40, ancients_regard: 42, ancients_chant: 38, shub_bleat: 40,
  dirge: 24, dirge_2: 24, dirge_3: 24, miasma: 34, // the piping about Azathoth's throne
};

const BY_KIND: Readonly<Record<AfflictionId, Loads>> = { bleed: BLEEDS, poison: POISONS, burn: BURNS, frost: FREEZES, delirium: MADDENS };

/** What each blow carries, by its id. */
export const BLOW_AFFLICTIONS: ReadonlyMap<string, Carried> = new Map(
  (Object.entries(BY_KIND) as [AfflictionId, Loads][]).flatMap(([kind, loads]) =>
    Object.entries(loads).map(([id, load]) => [id, { kind, load: load! }] as const)),
);

/** Every line of the tables, for the test that no blow stands in two of them. */
export const BLOW_LINES: readonly (readonly [id: string, kind: AfflictionId, load: number])[] =
  (Object.entries(BY_KIND) as [AfflictionId, Loads][]).flatMap(([kind, loads]) => Object.entries(loads).map(([id, load]) => [id, kind, load!] as const));
