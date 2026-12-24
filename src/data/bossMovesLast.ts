/**
 * The own blows of the last band's horrors (2026-11-24; data/bossMoveKit.ts), beyond the Gate and in the dimensions past it: Zkauba's
 * clock and the suns of Yaddith, the music beyond Zann's window, the Daemon Pipers' phrase and drone, Nyarlathotep's instruments and
 * the Crawling Chaos, the Other Gods' smiting on Hatheg-Kla, Yog-Sothoth's gates and spheres, 'Umr at-Tawil's staff and seals, the
 * Ancient Ones' regard from their pedestals, and Shub-Niggurath's young and her hoof. Azathoth's blows are the library's own, struck by
 * no other horror (data/attacks.ts).
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const LAST_MOVES = {
  // (2026-12-23, Phase 19a, with his two models: docs/creature_models/zkauba.md) the Silver Key turned as in a lock, his claws, the coffin-shaped
  // clock and Yaddith's suns. He answers someone at his feet (`zkauba_spell`, picked from nought, and the clock, as Hypnos and the High Priest
  // come to your side from any distance); his step is into his clock and out of it
  // beside you, and his claws come round out of its door, the half circle before it (they went all the way round him); the turning rays are
  // picked where they reach.
  zkauba: {
    zkauba_spell: own('projectile', { windup: 36, range: [0, 18], bolts: { count: 2, spread: 4, radius: 0.25 }, by: 'key', from: 'key' }, 'Two bolts, almost one. Step well off their line.'),
    zkauba_rays: own('beam', { windup: 46, recovery: 10, follow: 'zkauba_rays_2', by: 'key', from: 'key' }, 'Two rays of Yaddith, one after the other. Move, then move again.'),
    zkauba_rays_2: link('beam', { windup: 28, shot: 28, power: 0.8, by: 'key', from: 'key' }),
    zkauba_clock: own('teleport', { windup: 32, range: [0, 30], follow: 'zkauba_hands', by: 'clock', from: 'clock' }, 'The clock opens beside you, and his claws come round out of it. Roll through them.'),
    zkauba_hands: link('sweep', { windup: 16, active: 18, arc: [84, -72], reach: 1.6, power: 0.8, by: 'clawR', from: 'clawR' }),
    zkauba_prism: own('rebound', { bolts: { count: 4, spread: 72, bounces: 1 }, by: 'clawL', from: 'clawL' }, 'Four bolts fan out and glance once off the walls. Watch the walls.'),
    zkauba_fan: own('projectile_fan', { windup: 44, bolts: { count: 6, spread: 70, speed: 12 }, by: 'claws', from: 'key' }, 'Six bolts in a wide fan. Stand in a gap.'),
    zkauba_sweep: own('sweep_beam', { range: [0, 12.5], sweep: { arms: 2, arc: [60, -60], length: 14 }, by: 'key', from: 'key' }, 'Two rays sweep at once, back to back. Roll through the one that reaches you.'),
    zkauba_suns: own('starfall', { marks: { count: 5, ring: [0, 9], stagger: 11, radius: 1.8 }, by: 'claws', from: 'key' }, 'The five suns of Yaddith fall, slowly, one by one. Step off each mark.'),
  },
  // (2026-12-23, Phase 19b, with its model: docs/creature_models/zann_window_thing.md) the window's wind, its dark and its strings; after half
  // its strength, Erich Zann's viol and his bow. The wind is given a breath more warning and blown only at someone it will reach; the dark falls
  // on someone who stands off, whom its ring then finds; the shriek and the bow are picked where they are heard and where the bow reaches.
  zann_window_thing: {
    zann_gale: own('wind_push', { windup: 28, range: [0, 4.2], arc: [180, -180], reach: 3, push: 3, by: 'curtains', from: 'sill' }, 'The wind from the window blows out all round. Guard it.'),
    zann_blackout: own('darkness', { windup: 48, range: [4, 10.5], follow: 'zann_chord', by: 'fumes', from: 'dark' }, 'The light goes, and a chord rings out through the dark. Roll the ring as it reaches you.'),
    zann_chord: link('quake', { windup: 18, power: 0.9, wave: { speed: 7, width: 0.8, reach: 12 }, by: 'strings', from: 'sill' }),
    zann_shriek: own('roar', { windup: 16, active: 30, range: [0, 16.5], by: 'strings', from: 'strings' }, 'The viol shrieks, and the mind with it. Steady yourself.'),
    zann_notes: own('rebound', { windup: 40, bolts: { count: 5, spread: 90, speed: 8 }, by: 'strings', from: 'dark' }, 'Five notes off the walls. Watch where each glances.'),
    zann_music: own('projectile_fan', { bolts: { count: 9, spread: 140, speed: 9, radius: 0.25 }, by: 'viol', from: 'viol' }, 'The music goes out in a fan of nine. The gaps are narrow: find one.'),
    zann_frenzy: own('barrage', { barrage: { arms: 5, spin: 11 }, by: 'viol', from: 'viol' }, 'Zann plays wildly, and the notes turn about the window. Weave through them.'),
    zann_bow: own('sweep_beam', { windup: 40, active: 36, range: [3, 11], sweep: { arc: [100, -100], length: 14, width: 0.5 }, by: 'bow', from: 'bow' }, 'The bow sweeps fast across the room. Roll through it.'),
  },
  daemon_pipers: {
    pipers_drone: own('roar', { windup: 20, active: 40 }, 'The thin, monotonous piping takes the mind while it lasts. Steady yourself.'),
    pipers_phrase: own('projectile', { recovery: 10, bolts: { speed: 10, radius: 0.4 }, follow: 'pipers_phrase_2' }, 'A phrase of three notes, one after another. Step off each line.'),
    pipers_phrase_2: link('projectile', { windup: 14, recovery: 10, power: 0.6, bolts: { speed: 11, radius: 0.4 }, follow: 'pipers_phrase_3' }),
    pipers_phrase_3: link('projectile', { windup: 14, power: 0.6, bolts: { speed: 12, radius: 0.4 } }),
    pipers_whirl: own('barrage', { barrage: { every: 11, spin: 21, speed: 7 } }, 'The pipers whirl, and notes go out every way. Weave between them.'),
    pipers_chord: own('projectile_fan', { windup: 44, bolts: { count: 6, spread: 50, speed: 11 } }, 'A chord of six notes in a fan. Find the gap.'),
    pipers_hush: own('darkness', { windup: 18, follow: 'pipers_phrase' }, 'The dark comes, and a phrase of notes out of it. Step off each line.'),
    pipers_echo: own('rebound', { windup: 44, bolts: { count: 2, spread: 90, bounces: 4 } }, 'Two notes echo off the walls, four times. Watch where they glance.'),
  },
  nyarlathotep: {
    nyar_instruments: own('projectile', { windup: 38, bolts: { count: 2, spread: 10, speed: 12, radius: 0.36 } }, 'His instruments of glass and metal loose two bolts together. Step wide of both.'),
    nyar_vanish: own('teleport', { windup: 26, follow: 'nyar_glare' }, 'He is gone, and his glare finds you from somewhere new. Move as he vanishes.'),
    nyar_glare: own('beam', { windup: 40, shot: 18 }, 'A short glare, quick. Do not be where he looks.'),
    nyar_sparks: own('thunderfall', { marks: { ring: [0, 7], stagger: 5, radius: 1 } }, 'Sparks of his electricity fall quick about you. Leave each mark as it flares.'),
    nyar_pharaoh: own('great_mark', { windup: 34, marks: { delay: 40, radius: 1.7 } }, "The pharaoh's mark is laid under you, and it will break. Leave the circle."),
    nyar_fan: own('projectile_fan', { windup: 44, recovery: 10, bolts: { speed: 13, spread: 48 }, follow: 'nyar_fan_2' }, 'Two fans, the second between the first. Get outside them both.'),
    nyar_fan_2: link('projectile_fan', { windup: 18, power: 0.45, bolts: { count: 6, spread: 48, speed: 13 } }),
    nyar_eye: own('gaze', { windup: 26, active: 34 }, 'The Crawling Chaos looks at you, long. Break its sight.'),
    nyar_screen: own('sweep_beam', { windup: 48, sweep: { arms: 2, arc: [-60, 60], length: 16 } }, 'Two beams sweep from the screen, back to back. Roll the one that reaches you.'),
    nyar_dream: own('dream_cloud', { cloud: { count: 4, radius: 2, drift: 0.9 } }, 'Four small dreams drift after you. Keep out of them.'),
    nyar_chaos: own('tentacle_burst', { windup: 28, arc: [180, -180], reach: 2.8 }, 'The Crawling Chaos lashes all round. Be beyond it, or roll.'),
    nyar_grip: own('grab', { windup: 22, reach: 1.7 }, 'Its grip is quick and long. Roll the moment it reaches.'),
    nyar_howl: own('roar', { active: 36 }, 'It howls in the voice of a crowd. Steady yourself.'),
    nyar_maw: own('vortex', { windup: 22, active: 58, pull: { speed: 3.8 }, follow: 'nyar_maw_burst' }, 'The chaos opens and draws you in. Run hard, then roll as it breaks.'),
    nyar_maw_burst: link('vortex_burst', { windup: 26, radius: 4 }),
    nyar_stars: own('starfall', { marks: { count: 10, ring: [0, 11], stagger: 5, radius: 1.2 } }, 'Stars fall thick and quick. Keep moving between the marks.'),
    nyar_fist: own('crushing_blow', { windup: 48, reach: 2, radius: 1.1 }, 'Its one heavy blow, lifted a breath. Roll as it falls.'),
  },
  other_gods: {
    othergods_smite: own('slam', { windup: 26, recovery: 14, power: 0.8, follow: 'othergods_smite_2' }, 'They smite twice from above. Roll the first, then the second.'),
    othergods_smite_2: link('slam', { reach: 1.8, radius: 1.4 }),
    othergods_scream: own('roar', { windup: 32, active: 26, range: [0, 20] }, "Barzai's scream as he fell upward takes the mind. Steady yourself."),
    othergods_eclipse: own('aoe_ring', { windup: 54, radius: 3.4 }, 'The moon goes dark and a great ring bursts. Be beyond it, or roll as it breaks.'),
    othergods_tremor: own('quake', { windup: 30, wave: { width: 0.8 } }, 'A thin ring runs out over the summit. Roll it as it reaches you.'),
    othergods_fall: own('charge', { windup: 32, height: 0.8 }, 'They fall upon you across the summit. Step aside at the last.'),
    othergods_spokes: own('eruption', { windup: 34, marks: { pattern: 'spokes', spokes: 8, count: 8, ring: [3, 3], delay: 44 } }, 'The ground breaks in a ring of eight about them. Stand between the marks.'),
  },
  yog_sothoth: {
    yog_ray: own('beam', { windup: 44, shot: 30 }, 'A ray from one of the spheres, long. Do not be on its line.'),
    yog_gate: own('teleport', { windup: 24, follow: 'yog_iris' }, 'It opens a gate beside you, and the gate bursts. Roll as it opens.'),
    yog_iris: link('aoe_ring', { windup: 30, power: 1.1 }),
    yog_spheres: own('aoe_ring', { windup: 32, radius: 3.8 }, 'The spheres swell about it and burst. Be beyond them, or roll.'),
    yog_quarters: own('quartering', { marks: { spokes: 10, delay: 40 } }, 'The floor breaks in ten, half and then half. Step onto the broken pieces.'),
    yog_storm: own('thunderfall', { marks: { ring: [0, 10], stagger: 9, radius: 1.4 } }, 'Lightning falls on the marks about you. Leave each as it flares.'),
    yog_keeper: own('crushing_blow', { windup: 56, reach: 1.8, radius: 1.1 }, 'The Guardian of the Gate brings its weight down on any who stand at its edge. Roll as it falls.'),
    yog_volley: own('projectile_fan', { bolts: { count: 6, spread: 64 } }, 'Six bolts out of the spheres. Stand in a gap.'),
    yog_iris_sweep: own('sweep_beam', { windup: 50, sweep: { arms: 4, arc: [45, -45], length: 15 } }, 'Four rays sweep a short arc together. Roll through the one that reaches you.'),
    yog_globes: own('barrage', { barrage: { arms: 2, every: 6, spin: 9, speed: 9 } }, 'Globes stream out of it, turning. Weave between them.'),
    yog_starfall: own('starfall', { marks: { count: 10, ring: [0, 10], stagger: 6 } }, 'Stars fall from beyond, quick and many. Keep moving between the marks.'),
    yog_maw: own('vortex', { windup: 26, active: 60, pull: { speed: 3.6, range: 14 }, follow: 'yog_maw_burst' }, 'All draws toward the gate. Run, then roll as it breaks.'),
    yog_maw_burst: link('vortex_burst', { windup: 24, radius: 4.8 }),
  },
  umr_at_tawil: { // (2026-12-24, Phase 19c, docs/CREATURE_REVIEWS.md §75: "a large sphere or apparent sphere" he "put forward" in the staff's place, at its power and reaching as far; his light goes level out of it, and it is carried round in one fold)
    umr_veil: own('gaze', { windup: 44, active: 18, by: 'shroud', from: 'face' }, 'The veiled one regards you. Break its sight.'),
    umr_step: own('teleport', { windup: 28, follow: 'umr_sphere', by: 'shroud', from: 'breast' }, 'He is beside you, and the sphere is put forward, cold. Step aside as it comes.'),
    umr_sphere: link('sweep', { windup: 18, arc: [0, 0], reach: 1.5, lunge: 0.97, radius: 0.5, power: 1.3, by: 'sphere', from: 'sphere' }),
    umr_light: own('beam', { shot: 28, range: [5, 20], by: 'sphere', from: 'sphere' }, 'The sphere flares, and its cold light goes straight out at you. Leave the line.'),
    umr_arch: own('sweep_beam', { range: [0, 11], sweep: { arc: [120, -30], length: 16 }, by: 'folds', from: 'sphere' }, 'The beam sweeps from its right. Roll through it toward where it began.'),
    umr_seals: own('eruption', { windup: 34, marks: { count: 4, ring: [3.5, 3.5], delay: 46 }, by: 'sphere', from: 'sphere' }, 'The seals are marked about you, one under you. Leave the ring before it breaks.'),
    umr_yield: own('teleport', { windup: 36, by: 'folds', from: 'breast' }, 'It yields, and steps away. Let it go.'),
  },
  ancient_ones: {
    ancients_regard: own('gaze', { active: 30 }, 'They regard you long from their pedestals. Break their sight.'),
    ancients_chant: own('roar', { windup: 36, active: 14, sanity: 1.1 }, 'They chant, and the mind gives. Steady yourself.'),
    ancients_arc: own('sweep_beam', { sweep: { arc: [60, -120], length: 16 } }, 'A ray sweeps from their hands, far round to one side. Roll through it.'),
    ancients_pillar: own('beam', { windup: 50, shot: 30 }, 'A pillar of light comes down where you stand. Leave the line.'),
    ancients_pedestals: own('cave_in', { marks: { ring: [0, 10] } }, 'Stone falls about the pedestals nearest you. Step into the open.'),
  },
  shub_niggurath: {
    shub_ropes: own('tentacle_burst', { windup: 36, arc: [60, -180], reach: 2.6 }, 'Her ropes sweep from one side, far round. Go to the side they came from.'),
    shub_stampede: own('charge', { lunge: 6, radius: 1.4 }, 'She tramples forward. Step aside at the last.'),
    shub_birth: own('pool', { windup: 32, pool: { radius: 2.6, life: 270 } }, 'The ground births black spawn under you. Leave it.'),
    shub_roots: own('eruption', { windup: 32, marks: { look: 'tentacle', count: 6, ring: [2.5, 4.5], delay: 46 } }, 'Roots burst about you, one under your feet. Leave the marks.'),
    shub_musk: own('toxic_cloud', { windup: 40, cloud: { count: 3, radius: 2.2, drift: 0.8, life: 300 } }, 'Her musk rises in three banks. Walk out of them.'),
    shub_hoof: own('crushing_blow', { windup: 58, radius: 1.3 }, 'A hoof lifted a long breath. Roll as it falls, then strike.'),
    shub_bleat: own('roar', { windup: 22, active: 26 }, 'The Black Goat bleats, and the mind with it. Steady yourself.'),
    shub_young: own('tentacle_rise', { marks: { count: 4, seek: { speed: 3.6, lock: 24 } } }, 'Her young creep after your feet, four of them. Roll as they stop.'),
    shub_womb: own('vortex', { windup: 34, pull: { speed: 2.6, range: 13 }, follow: 'shub_womb_burst' }, 'The womb of the wood draws you in. Run, then roll as it breaks.'),
    shub_womb_burst: link('vortex_burst', { windup: 20 }),
  },
} as const satisfies OwnTable;
