/**
 * Outer Gods (spec §4): the court of Azathoth and the powers beyond the Gate. Each fights by a phase
 * script (spec §3E); the region's four have signature mechanics (systems/signatures/): Shub-Niggurath's
 * spawning roots, Yog-Sothoth's sphere gates, Nyarlathotep's avatars and borrowed movesets, and
 * blind Azathoth, whose blows are rhythms over the court and who answers a noise. 'Umr at-Tawil yields, offering one of the endings.
 */

import { ph, phases, scripted, st, tier } from './kit';

/** Nyarlathotep's blows once he has put the lamps out and shown the pictures, and the Crawling Chaos's, his other body's. */
const PICTURES = { nyar_fan: 2, nyar_glare: 2, nyar_vanish: 1, nyar_eye: 1, nyar_screen: 1, nyar_dream: 1, nyar_pharaoh: 1 } as const;
const CHAOS = { nyar_chaos: 2, nyar_grip: 1, nyar_howl: 1, nyar_maw: 1, nyar_stars: 1, nyar_fist: 1 } as const;

export const OUTER_GODS = tier('outer_god', [
  {
    id: 'azathoth', name: 'Azathoth', source: 'The Dream-Quest of Unknown Kadath', regions: ['court_centre'], canonLooks: false, voice: 'pipes',
    assembly: { body: 'mound', palette: 'charcoal', scale: 30, tentacles: 12, eyes: 0, glow: 'purple' },
    model: { asset: 'azathoth', approved: true, over: 3.8 }, // black, sprawled over his own steps, all lobes and domes and mouths, a whirl in the middle of him (docs/creature_models/azathoth.md, 2026-12-24, Phase 20d)
    ...scripted('boss', phases(
      // Blind, it lays its rays, rifts and rhythms across the court rather than tracking the investigator. It answers loud sounds; the court deteriorates while the fight lasts.
      ph(1, { blind_rays: 3, rift_tentacles: 3, dirge: 2, dance: 1, drumbeat: 1 }),
      ph(0.72, { blind_rays: 2, rift_tentacles: 2, dance: 2, dirge: 1, seethe: 1, miasma: 1 }, { hooks: ['darkness'], settles: 150, breaksOff: true }), // (the lights go out one by one, and he lies nearer: docs/PHASE_CHANGES.md)
      ph(0.45, { chaos_rays: 3, rift_cascade: 2, dance: 2, seethe: 1, maelstrom: 2, miasma: 1 }, { hooks: ['darkness', 'camera_warp'], settles: 180, breaksOff: true }), // (every mouth opens, and then the whirl comes up)
      ph(0.2, { blind_rays: 1, chaos_rays: 3, rift_cascade: 3, dance: 2, maelstrom: 2, crescendo: 2, miasma: 1 }, { hooks: ['darkness', 'camera_warp', 'arena_reconnect'], settles: 168, breaksOff: true }), // (everything stops for a bar)
    ), { mobile: false, range: [0, 60], aggro: 0, fov: 0, cooldown: [60, 110] }),
    stats: st(13350, 190, 35, 0.5, 10, 5), drops: { echoes: 50000 }, insightOnSight: 5, // (2026-12-25, the rebalance: health 15075 to 13350, damage 26 to 39; eased after it was played to 13350 and 35) health increased 50% from 10050 (2026-11-29: damage 56, which cost the balance bot 5.7 lives over its 500 seconds; its health is as asked)
  },
  {
    id: 'daemon_pipers', name: 'The Daemon Pipers', source: 'The Dream-Quest of Unknown Kadath', regions: ['piping_dark'], canonLooks: false, voice: 'pipes',
    sprite: { silhouette: 'spectre', palette: 'charcoal', scale: 2.8, eyes: 0, glow: 'purple' },
    model: { asset: 'daemon_pipers', approved: true, over: 0.28 }, // two boneless players out of one mass, each with its cracked flute (docs/creature_models/daemon_pipers.md, 2026-12-24, Phase 20c)
    ...scripted('caster', phases(
      ph(1, { pipers_drone: 2, pipers_phrase: 1, pipers_whirl: 1 }),
      ph(0.5, { pipers_drone: 1, pipers_chord: 2, pipers_hush: 1, pipers_whirl: 1, pipers_echo: 1 }, { hooks: ['camera_warp'], settles: 144, breaksOff: true }), // (the second catches the first up: PHASE_CHANGES.md)
    )),
    stats: st(6400, 190, 130, 2, 6, 14), drops: { echoes: 4000 }, insightOnSight: 4, // (2026-12-25, the rebalance: health 3900 to 6400, damage 133 to 137; eased after it was played to 6400 and 130) (round 97: health 3200 to 3900, its highest in the tables) (2026-11-29 calibration: damage 89 to 133; its heaviest blow under 30% of a person there)
  },
  {
    id: 'other_gods', name: 'The Other Gods', source: 'The Other Gods', regions: ['cloud_summit'], canonLooks: false,
    model: { asset: 'other_gods', approved: true, over: 0.6 }, // a black eyeless slug that stands on two short legs and dances: four long arms, blunt paws, a crown of feelers (docs/creature_models/other_gods.md, 2026-12-23, Phase 20a)
    sprite: { silhouette: 'spectre', palette: 'pallid', scale: 6, eyes: 0, tentacles: 4, glow: 'magenta' },
    ...scripted('brute', phases(ph(1, { othergods_smite: 2, othergods_scream: 1, othergods_eclipse: 1, othergods_tremor: 1 }), ph(0.5, { othergods_smite: 2, othergods_fall: 1, othergods_eclipse: 1, othergods_scream: 1, othergods_tremor: 1, othergods_spokes: 1 }, { hooks: ['darkness'], settles: 156, breaksOff: true }))),
    stats: st(6150, 190, 53, 2.6, 7, 16), drops: { echoes: 6000 }, insightOnSight: 4, // (2026-12-25, the rebalance: health 4600 to 7750, damage 60 to 60; eased after it was played to 7500 and 53; 2027-01-02, for the blades' bleeding, its strengths and the holds: health 7500 to 6150) (2026-12-23, Phase 20a: health 3700 to 4600, recalibrated with its reshaped blows) (round 97: health 3250 to 3700, its highest in the tables) (2026-11-29 calibration: health 4600 to 3700; its blows are pinned by their guard costs: its fight shortened instead)
  },
  {
    id: 'yog_sothoth', name: 'Yog-Sothoth', source: 'The Dunwich Horror', regions: ['spheres'], canonLooks: true,
    assembly: {
      body: 'spheres', palette: 'pallid', scale: 20, spheres: 14, glow: 'green',
      hit: [[0.01, 0.718, 0.092], [-0.184, 0.544, 0.175], [0.199, 0.544, 0.165], [0.01, 0.398, 0.218], [-0.262, 0.223, 0.18], [0.248, 0.228, 0.184], [0, 0.107, 0.107]], // fitted to the front view's painted spheres: across from the picture's middle, up from the physical sphere cluster's foot, which the renderer grounds through REVIEWED_GROUND
    },
    model: { asset: 'yog_sothoth', approved: true }, // a congeries of iridescent globes and nothing else, each with this place in it a moment off (docs/creature_models/yog_sothoth.md, 2026-12-24, Phase 20d)
    ...scripted('boss', phases(
      ph(1, { yog_ray: 2, yog_gate: 1, yog_spheres: 1, yog_quarters: 1, yog_storm: 1, yog_keeper: 1 }, { hooks: ['arena_reconnect'], arena: 'spheres' }),
      ph(0.6, { yog_ray: 2, yog_volley: 1, yog_gate: 1, yog_iris_sweep: 1, yog_globes: 1, yog_keeper: 1 }, { summons: ['dhole'], hooks: ['arena_reconnect', 'camera_warp'], settles: 180, breaksOff: true }), // (the gate is opened, and the dhole comes out of it: docs/PHASE_CHANGES.md) (2026-11-29: and a summons among its blows, whose dholes dealt half of what the fight cost the balance bot; the phase's own dhole is called still)
      ph(0.25, { yog_ray: 3, yog_starfall: 1, yog_gate: 1, yog_iris_sweep: 2, yog_maw: 1, yog_keeper: 1 }, { hooks: ['arena_reconnect', 'camera_warp', 'time_skip'], settles: 132, breaksOff: true }), // (he is not one place any more)
    ), { mobile: false, range: [0, 40], cooldown: [120, 180] }),
    stats: st(6825, 190, 40, 1, 10, 25), drops: { echoes: 40000 }, insightOnSight: 5, // (2027-01-02, docs/BOSS_SOLID.md: what holds a man off is solid now, and his blade finds it: 96% of the swings, not 77%. Health 5250 to 6825: one who never dodges wins 8%, one who is learning 62%, as before (4% and 58%); without it 83% and all) (2026-12-25, the rebalance: health 6100 to 5250, damage 30 to 41; eased after it was played to 5250 and 40) (2026-12-24, Phase 20d: damage 25 to 30, recalibrated with its reshaped blows) (round 97: health 2700 to 6100, its highest in the tables) (round 25: damage was 120; the balance table had it at 7.6 lives) (round 60: health 6100 and damage 62, which cost the balance bot 2.56 lives where a person first meets it; then 4400 and 38, no blow over 15% of a person's health: a crushing blow on any who stand at its edge) (2026-11-29: damage 31, 1.5 lives with the mercy and the quicker draught) (2026-11-29 calibration: damage 26 to 22) (2026-12-21, Phase 16b: 22 to 25: its bholes' own blows are lighter than the shared ones they had, and the fight had sunk under its tier's floor)
  },
  {
    id: 'umr_at_tawil', name: "'Umr at-Tawil", source: 'Through the Gates of the Silver Key', regions: ['beyond'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'charcoal', scale: 4, eyes: 0, glow: 'purple', gear: ['cowl', 'staff'] }, model: { asset: 'umr_at_tawil', approved: true }, // the model: a tall thing under one grey cloth with no opening in it, a sphere of dark metal in its two long folds, that wakes at three fifths and is let go, lit and still, at a quarter (docs/creature_models/umr_at_tawil.md)
    ...scripted('boss', phases(
      ph(1, { umr_veil: 2, umr_step: 1, umr_light: 1, umr_arch: 1 }, { hooks: ['time_skip'] }),
      ph(0.6, { umr_veil: 2, umr_light: 2, umr_step: 1, summon: 1, umr_seals: 1 }, { summons: ['ancient_ones'], hooks: ['time_skip', 'hidden_platforms'] }),
      ph(0.25, { umr_yield: 1 }), // it yields
    ), { range: [4, 14] }),
    stats: st(10150, 190, 99, 3, 8, 18), drops: { echoes: 25000 }, insightOnSight: 5, // (2026-12-25, the rebalance: health 6350 to 10150, damage 86 to 94; 2027-01-02, for the blades' bleeding: 94 to 99) (round 97: health 3650 to 3800, its highest in the tables) (2026-11-29 calibration: health 5850 to 6350, damage 84 to 86; its heaviest blow under 30% of a person there)
  },
  {
    id: 'ancient_ones', name: 'The Ancient Ones', source: 'Through the Gates of the Silver Key', regions: ['pale_lattice'], canonLooks: true,
    sprite: { silhouette: 'robed', palette: 'pallid', scale: 3.2, eyes: 0, gear: ['cowl'] },
    model: { asset: 'ancient_ones', approved: true, over: 0.1 }, // a cloaked, mitred Shape on its own six-sided stone, a sceptre in a fold of it (docs/creature_models/ancient_ones.md, 2026-12-24, Phase 20c)
    ...scripted('stationary_horror', phases(
      ph(1, { ancients_regard: 2, ancients_chant: 1, ancients_arc: 1, ancients_sceptre: 2 }),
      ph(0.5, { ancients_regard: 2, ancients_chant: 1, ancients_pillar: 1, ancients_pedestals: 1, ancients_sceptre: 2 }, { hooks: ['time_skip'], settles: 144, breaksOff: true }), // (it goes to sleep: PHASE_CHANGES.md)
    )),
    stats: st(9450, 190, 69, 0, 6, 14), drops: { echoes: 5000 }, insightOnSight: 4, // (2026-12-25, the rebalance: health 5750 to 9450, damage 87 to 75; eased after it was played to 9450 and 69) (round 97: health 2850 to 4050, its highest in the tables) (2026-11-29 calibration: health 5550 to 5750, damage 84 to 86; its heaviest blow under 30% of a person there) (2026-12-24, Phase 20c: 86 to 87, its heaviest blow where it was with the sceptre new)
  },
  {
    id: 'shub_niggurath', name: 'Shub-Niggurath', source: 'The Whisperer in Darkness', regions: ['black_wood'], canonLooks: false,
    assembly: { body: 'mound', palette: 'rubber', scale: 18, tentacles: 12 }, // (no eyes since 2026-12-24: "an evil cloud-like entity" has none)
    model: { asset: 'shub_niggurath', approved: true, over: 1.6 }, // a storm cloud of matted hair on eight cloven legs, seven goats' mouths in it and no front (docs/creature_models/shub_niggurath.md, 2026-12-24, Phase 20b)
    ...scripted('boss', phases(
      ph(1, { shub_ropes: 2, shub_stampede: 1, shub_birth: 1, summon: 1, shub_roots: 1, shub_musk: 1, shub_hoof: 1 }, { summons: ['thousand_young'], arena: 'roots' }),
      ph(0.5, { shub_ropes: 2, shub_birth: 2, shub_stampede: 1, summon: 1, shub_bleat: 1, shub_young: 1, shub_musk: 1, shub_womb: 1, shub_hoof: 1 }, { summons: ['thousand_young'], hooks: ['darkness'], settles: 156, breaksOff: true }),
    )),
    stats: st(10500, 190, 37, 1.2, 9, 20), drops: { echoes: 30000 }, insightOnSight: 5, // (2026-12-25, the rebalance: health 7650 to 10500, damage 22 to 41; eased after it was played to 10500 and 37) (round 97: health 3600 to 5450, its highest in the tables) (round 83: health 3100 to 3600, which the longer pauses after her blows had left 0.36 lives and 0.33 at the cap; round 73: damage 36 to 41: she is met in the Black Wood, the last ring, so a person at the cap has outgrown her less and the bot lost 0.35 lives of her at it, under the 0.4 floor; round 60: health 5450 and damage 100, which cost the balance bot 4.13 lives where a person first meets it; then 3800 and 34, no blow over 17% of a person's health, and a crushing blow given it) (2026-11-29: damage 31, 1.4 lives with the mercy) (2026-11-29 calibration: damage 26 to 22)
  },
  {
    id: 'nyarlathotep', name: 'Nyarlathotep', source: 'Nyarlathotep', regions: ['court_centre'], canonLooks: true,
    sprite: { silhouette: 'humanoid', palette: 'sand', scale: 2.6, eyes: 2, glow: 'purple', gear: ['tall', 'coat', 'chain'] },
    // the Black Pharaoh, his instrument of glass and metal in his hand (docs/creature_models/nyarlathotep.md, 2026-12-24, Phase 20e); under three tenths of his health he takes off his face, and what he was keeps nothing
    model: { asset: 'nyarlathotep', approved: true, over: 0.24, husk: true },
    ...scripted('boss', phases(
      ph(1, { nyar_instruments: 2, nyar_vanish: 1, summon: 1, nyar_glare: 1, nyar_sparks: 1, nyar_pharaoh: 1 }, { summons: ['moon_beast'], hooks: ['decoys'] }), // (2026-12-24, Phase 20e: it is he "that the fungous moon-beasts serve"; the night-gaunts he called "own not Nyarlathotep but hoary Nodens as their lord")
      ph(0.6, PICTURES, { hooks: ['decoys', 'camera_warp'], settles: 250, breaksOff: true }), // (he shows the pictures: the lamps go out, his robe is a curtain, and what is on the screen in it is this hall, docs/PHASE_CHANGES.md)
      ph(0.3, PICTURES, { hooks: ['darkness', 'camera_warp'], eldritch: true }), // (his other body's from here: it strikes by the script of its own below)
    ), { range: [3, 10], strafe: 0.4 }),
    variantByPhase: true, // (2026-12-24: his true form is his fight's last body, and no failing mind alone sees it before)
    stats: st(6000, 190, 59, 3.4, 8, 20), drops: { echoes: 35000 }, insightOnSight: 5, // (2026-12-25, the rebalance: health 5150 to 6000, damage 22 to 63; eased after it was played to 6000 and 59) (round 97: health 4300 to 5150, its highest in the tables) (round 60: health 5150 and damage 100, which cost the balance bot 2.01 lives where a person first meets it; then damage 42, no blow over 18% of a person's health: a great mark from afar, a crushing blow in its last form) (2026-11-29: damage 37, 1.4 lives with the mercy) (2026-11-29 calibration: damage 31 to 22)
    // its true form is drawn a lanky figure five metres tall, not a mass: struck at its legs' stance, its body and upper arms (1.2 m either side; the long hands hang out of it), up to its shoulders and neck; the curl over them is out of reach
    eldritchVariant: {
      name: 'Nyarlathotep, the Crawling Chaos', sprite: { silhouette: 'blob', palette: 'ichor', scale: 6, tentacles: 10, eyes: 1, body: [0.7, 0.2] },
      model: { asset: 'nyarlathotep_eldritch', over: 2.6, husk: false }, // a robe gone grey with a hollow in it and too many hands, five metres to the rim (Phase 20e)
      ...scripted('boss', phases(
        ph(1, CHAOS, { eldritch: true }),
        ph(0.6, CHAOS, { eldritch: true }),
        ph(0.3, CHAOS, { hooks: ['darkness', 'camera_warp'], eldritch: true, opening: { move: 'nyar_unmask', frames: 210, untouched: 172 } }), // it borrows the slain bosses' attacks too
      ), { range: [3, 10], strafe: 0.4 }),
    },
  },
]);
