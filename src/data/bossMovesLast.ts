/**
 * The own blows of the last band's horrors (2026-11-24; data/bossMoveKit.ts), beyond the Gate and in the dimensions past it: Zkauba's
 * clock and the suns of Yaddith, the music beyond Zann's window, the Daemon Pipers' phrase and drone, Nyarlathotep's instruments and
 * the Crawling Chaos, the Other Gods' smiting on Hatheg-Kla, Yog-Sothoth's gates and spheres, 'Umr at-Tawil's staff and seals, the
 * Ancient Ones' regard from their pedestals, and Shub-Niggurath's young and her hoof. Azathoth's blows are the library's own, struck by
 * no other horror (data/attacks.ts).
 */

import { link, own, type OwnTable } from './bossMoveKit.ts';

export const LAST_MOVES = {
  // (2026-12-23, Phase 19a, with his two models: docs/creature_models/zkauba.md) the Silver Key turned as in a lock, his claws, the coffin-shaped
  // clock and Yaddith's suns. He answers someone at his feet (`zkauba_spell`, picked from nought, and the clock, as Hypnos and the High Priest
  // come to your side from any distance); his step is into his clock and out of it
  // beside you, and his claws come round out of its door, the half circle before it (they went all the way round him); the turning rays are
  // picked where they reach.
  zkauba: {
    zkauba_spell: own('projectile', { windup: 36, range: [0, 18], bolts: { count: 2, spread: 4, radius: 0.25 }, by: 'key', from: 'key' }, 'Two bolts, almost one. Guard, or roll off their line.'),
    zkauba_rays: own('beam', { windup: 46, recovery: 10, follow: 'zkauba_rays_2', by: 'key', from: 'key' }, 'Two rays of Yaddith, one after the other. Guard both, or roll at each.'),
    zkauba_rays_2: link('beam', { windup: 28, shot: 28, power: 0.8, by: 'key', from: 'key' }),
    zkauba_clock: own('teleport', { windup: 32, faces: 3, range: [0, 30], follow: 'zkauba_hands', by: 'clock', from: 'clock' }, 'The clock opens beside you, and his claws come round out of it. Roll through them.'),
    zkauba_hands: link('sweep', { windup: 16, active: 18, arc: [84, -72], reach: 1.6, power: 0.8, by: 'clawR', from: 'clawR' }),
    zkauba_prism: own('rebound', { bolts: { count: 4, spread: 72, bounces: 1 }, by: 'clawL', from: 'clawL' }, 'Four bolts fan out and glance once off the walls. Guard, or roll as they come back.'),
    zkauba_fan: own('projectile_fan', { windup: 44, bolts: { count: 6, spread: 70, speed: 12 }, by: 'claws', from: 'key' }, 'Six bolts in a wide fan. Guard them, or roll through as they come.'),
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
    zann_shriek: own('roar', { windup: 16, active: 30, range: [0, 16.5], by: 'strings', from: 'strings' }, 'The viol shrieks, and the mind with it. Put a wall between you, and steady yourself after.'),
    zann_notes: own('rebound', { windup: 40, bolts: { count: 5, spread: 90, speed: 8 }, by: 'strings', from: 'dark' }, 'Five notes off the walls. Guard them, or roll as each comes.'),
    zann_music: own('projectile_fan', { bolts: { count: 9, spread: 140, speed: 9, radius: 0.25 }, by: 'viol', from: 'viol' }, 'The music goes out in a fan of nine. Guard up close; from afar, find a gap.'),
    zann_frenzy: own('barrage', { barrage: { arms: 5, spin: 11 }, by: 'viol', from: 'viol' }, 'Zann plays wildly, and the notes turn about the window. Guard them up close; from afar, roll aside as they come.'),
    zann_bow: own('sweep_beam', { windup: 40, active: 36, range: [3, 11], sweep: { arc: [100, -100], length: 14, width: 0.5 }, by: 'bow', from: 'bow' }, 'The bow sweeps fast across the room. Roll through it.'),
  },
  daemon_pipers: {
    // §79 reshapes (2026-12-24, Phase 20c; k = 1.326, s = 1.152, a body 2.52 m high and 0.62 m to its rim): two players, so the second has a part
    // of his own. The phrase goes from flute to flute and is heard at their feet too (0 to 23.87 m), and so is the chord (0 to 18.57 m), which the
    // second answers: five notes across 40 degrees, each in a gap of the six across 50
    pipers_drone: own('roar', { windup: 20, active: 40, by: 'flutes', from: 'flute_a' }, 'The thin, monotonous piping takes the mind while it lasts. Put stone between you, and steady yourself after.'),
    pipers_phrase: own('projectile', { recovery: 10, range: [0, 18], bolts: { speed: 10, radius: 0.4, at: [-0.44, 1.19, 1.62] }, follow: 'pipers_phrase_2', by: 'flute_a', from: 'flute_a' }, 'A phrase of three notes, one after another. Guard each, or roll aside of it.'),
    pipers_phrase_2: link('projectile', { windup: 14, recovery: 10, power: 0.35, bolts: { speed: 11, radius: 0.4, at: [0.38, 1.57, 1.24] }, follow: 'pipers_phrase_3', by: 'flute_b', from: 'flute_b' }), // (2026-12-25, eased after it was played: power 0.6 to 0.35, what catches a dodge weighs less)
    pipers_phrase_3: link('projectile', { windup: 14, power: 0.6, bolts: { speed: 12, radius: 0.4, at: [-0.43, 1.44, 1.42] }, by: 'flute_a', from: 'flute_a' }),
    pipers_whirl: own('barrage', { barrage: { every: 11, spin: 21, speed: 7 }, by: 'flutes', from: 'parting' }, 'The pipers whirl, and notes go out every way. Guard up close; from afar, roll aside as they reach you.'),
    pipers_chord: own('projectile_fan', { windup: 44, recovery: 10, range: [0, 14], bolts: { count: 6, spread: 50, speed: 11, at: [-0.04, 1.27, 1.38] }, follow: 'pipers_chord_2', by: 'flute_a', from: 'flute_a' }, 'A chord of six notes in a fan. Guard them, or roll through as they come.'),
    pipers_chord_2: link('projectile_fan', { windup: 22, power: 0.3, bolts: { count: 5, spread: 40, speed: 11, at: [-0.01, 1.62, 1.14] }, by: 'flute_b', from: 'flute_b' }, 'The second flute answers, and its notes come where the gaps were. Guard again, or roll again.'), // (2026-12-25, eased after it was played: power 0.5 to 0.3, what catches a dodge weighs less)
    pipers_hush: own('darkness', { windup: 18, follow: 'pipers_phrase', by: 'flutes' }, 'The dark comes, and a phrase of notes out of it. Step off each line.'),
    pipers_echo: own('rebound', { windup: 44, bolts: { count: 2, spread: 90, bounces: 4 }, by: 'flutes', from: 'parting' }, 'Two notes echo off the walls, four times. Guard, or step back from them.'),
  },
  nyarlathotep: {
    // §82 (2026-12-24, Phase 20e; k = 1.232, and 2.211 from 30%, in the body that comes out of him). Until 30% he shows things and touches nobody; then the hands come. What he takes from the horrors slain before him is told by what it is made of (data/borrowedBlows.ts).
    nyar_instruments: own('projectile', { windup: 38, bolts: { count: 2, spread: 10, speed: 12, radius: 0.36 }, by: 'instrument', from: 'instrument' }, 'His instruments of glass and metal loose two bolts together. Step wide of both.'),
    nyar_vanish: own('teleport', { windup: 26, follow: 'nyar_glare', by: 'robe' }, 'He is gone, and his glare finds you from somewhere new. Turn and guard, or roll as it comes.'),
    nyar_glare: own('beam', { windup: 40, range: [2, 16.2], shot: 18, by: 'head', from: 'eyes' }, 'A short glare, quick. Guard, or roll as he looks.'), // (it was picked from 6.2 m to 27, past where it goes)
    nyar_sparks: own('thunderfall', { marks: { ring: [0, 7], stagger: 5, radius: 1 }, by: 'instrument', from: 'instrument' }, 'Sparks of his electricity fall quick about you. Leave each mark as it flares.'),
    nyar_pharaoh: own('great_mark', { windup: 34, marks: { delay: 40, radius: 1.7 }, by: 'crown', from: 'crown' }, "The pharaoh's mark is laid under you, and it will break. Leave the circle."),
    nyar_fan: own('projectile_fan', { windup: 44, recovery: 10, bolts: { speed: 13, spread: 48 }, follow: 'nyar_fan_2', by: 'instrument', from: 'instrument' }, 'Two fans, the second between the first. Guard them both, or roll at each.'),
    nyar_fan_2: link('projectile_fan', { windup: 18, power: 0.45, bolts: { count: 6, spread: 48, speed: 13 }, by: 'handL', from: 'hand_l' }),
    nyar_eye: own('gaze', { windup: 26, active: 34, by: 'head', from: 'eyes' }, 'The Crawling Chaos looks at you, long. Break its sight.'),
    nyar_screen: own('sweep_beam', { windup: 48, range: [0, 14.4], sweep: { arms: 2, arc: [-60, 60], length: 16 }, by: 'robe', from: 'screen' }, 'Two beams sweep from the screen, back to back. Roll the one that reaches you.'),
    nyar_dream: own('dream_cloud', { cloud: { count: 4, radius: 2, drift: 0.9 }, by: 'robe', from: 'screen' }, 'Four small dreams drift after you. Run wide of them, and keep running.'),
    nyar_chaos: own('tentacle_burst', { windup: 36, active: 22, arc: [100, -100], reach: 2.1, by: 'hands', from: 'hands' }, 'Its hands go round before it, one after another. Get behind it, or roll.'),
    nyar_grip: own('grab', { windup: 36, reach: 1.7, by: 'hands', from: 'hands' }, 'Its grip is quick and long. Roll the moment it reaches.'),
    nyar_howl: own('roar', { active: 36, by: 'hood', from: 'hollow' }, 'It howls in the voice of a crowd. Steady yourself.'),
    nyar_maw: own('vortex', { windup: 22, active: 58, pull: { speed: 3.8 }, follow: 'nyar_maw_burst', by: 'hood', from: 'hollow' }, 'The chaos opens and draws you in. Run hard, then roll as it breaks.'),
    nyar_maw_burst: link('vortex_burst', { windup: 26, radius: 4, by: 'hands', from: 'hands' }),
    nyar_stars: own('starfall', { marks: { count: 10, ring: [0, 11], stagger: 5, radius: 1.2 }, by: 'hands', from: 'hollow' }, 'Stars fall thick and quick. Keep moving between the marks.'),
    nyar_fist: own('crushing_blow', { windup: 48, reach: 2, radius: 1.1, by: 'hands', from: 'fist' }, 'Its one heavy blow, lifted a breath. Roll as it falls.'),
  },
  other_gods: {
    // §76 reshapes (2026-12-23, Phase 20a; k = 2.842, s = 1.686, a body 5.4 m high and 1.32 m to its rim): every blow a step of the dance. No
    // blow of its own mass lands before 38 frames (docs/BOSS_WEIGHT.md); the second paw 4.55/2.53 m, a paw and not a wall; the scream Barzai's,
    // while the sky draws at 2.6 m/s as far as 23.9 m; two feet, two rings, the second faster (13.5 and 16.9 m/s); the fall the same 13.5 m at a
    // rolling body's 17.2 m/s, picked from where it can land; the symbol's marks 7.39 m out and 1.69 m wide, so that one may stand between them
    othergods_smite: own('slam', { windup: 38, recovery: 14, power: 1, follow: 'othergods_smite_2', by: 'pawR' }, 'They smite twice from above. Roll the first, then the second.'),
    othergods_smite_2: link('slam', { reach: 2.7, radius: 1.5, tight: true, by: 'pawL' }),
    othergods_scream: own('roar', { windup: 32, active: 40, range: [0, 20], pull: { speed: 2.6, range: 8.4 }, by: 'arms', from: 'crown' }, "A man's scream goes up past you, and the sky draws you after it. Walk against it, and steady yourself."),
    othergods_eclipse: own('aoe_ring', { power: 0.8, windup: 54, radius: 3.4, by: 'trunk' }, 'The moon goes dark and a great ring bursts. Be beyond it, or roll as it breaks.'), // (2026-12-25, eased after it was played: power 1.3 to 0.8, what catches a dodge weighs less)
    othergods_tremor: own('quake', { power: 1.25, windup: 38, recovery: 10, wave: { width: 0.8 }, follow: 'othergods_tremor_2', by: 'footR' }, 'One foot comes down, and then the other, and a ring runs out from each. Roll them both.'), // (2026-12-25, eased after it was played: power 1.1 to 1.25, so that it weighs on a guard what it did while their other blows came down: tests/bossStamina.test.ts)
    othergods_tremor_2: link('quake', { windup: 30, power: 1.02, wave: { speed: 10, width: 0.8 }, by: 'footL' }), // (2026-12-25, eased after it was played: power 0.9 to 1.02, for the same reason)
    othergods_fall: own('charge', { windup: 45, active: 41, range: [2, 6.75], height: 0.8, by: 'trunk' }, 'They fall upon you across the summit. Guard, or roll as they reach you.'),
    othergods_spokes: own('eruption', { windup: 34, range: [0, 3.35], marks: { pattern: 'spokes', spokes: 8, count: 8, ring: [3.6, 3.6], delay: 44, radius: 1 }, by: 'paws' }, 'The ground breaks in a ring of eight about them. Stand between the marks.'),
  },
  yog_sothoth: {
    // §80 (2026-12-24, Phase 20d; k = 10.526, s = 3.244, a body 20 m high and 7.6 m to its rim, that floats in one place): every blow is a globe that
    // swells, or falls, or is somewhere else. What he did only to one 20 m off begins near his rim (12 or 10 to 34.42 m), but the gate, which is for whoever
    // keeps away; the bursts leave room to be beyond them (14.92 and 16.87 m, where they were 31.58 and 40.00); the Guardian comes down slower, 12.00/5.52 m
    yog_ray: own('beam', { windup: 44, range: [1.14, 3.27], shot: 30, by: 'globes', from: 'globe_3' }, 'A ray from one of the spheres, long. Guard, or roll off its line.'),
    yog_gate: own('teleport', { windup: 24, follow: 'yog_iris', by: 'globes' }, 'It opens a gate beside you, and the gate bursts. Roll as it opens.'),
    yog_iris: link('aoe_ring', { windup: 30, power: 1.1, radius: 4.5987, tight: true, by: 'globes' }),
    yog_spheres: own('aoe_ring', { windup: 32, radius: 5.1998, range: [0, 1.64], tight: true, by: 'globes' }, 'The spheres swell about it and burst. Be beyond them, or roll.'),
    yog_quarters: own('quartering', { marks: { spokes: 10, delay: 40 }, by: 'globes' }, 'The floor breaks in ten, half and then half. Roll as the first half goes, and again as the next does.'),
    yog_storm: own('thunderfall', { marks: { ring: [0, 10], stagger: 9, radius: 1.4 }, by: 'globes' }, 'Lightning falls on the marks about you. Roll off each mark as it flares.'),
    yog_keeper: own('crushing_blow', { power: 1.6, timed: 2.4, windup: 72, range: [0, 1.7], reach: 3.6987, radius: 1.7014, tight: true, by: 'globe_0' }, 'The Guardian of the Gate brings its weight down on any who stand at its edge. Roll as it falls.'), // (2026-12-25, eased after it was played: power 2.4 to 1.6, what catches a dodge weighs less)
    yog_volley: own('projectile_fan', { range: [0.95, 3.27], bolts: { count: 6, spread: 64 }, by: 'small', from: 'middle' }, 'Six bolts out of the spheres. Guard them, or step back.'),
    yog_iris_sweep: own('sweep_beam', { power: 0.7, timed: 1.2, windup: 50, range: [0, 3.27], sweep: { arms: 4, arc: [45, -45], length: 15 }, by: 'globes', from: 'middle' }, 'Four rays sweep a short arc together. Roll through the one that reaches you.'), // (2026-12-25, eased after it was played: power 1.2 to 0.7, what catches a dodge weighs less)
    yog_globes: own('barrage', { barrage: { arms: 2, every: 6, spin: 9, speed: 9 }, by: 'small', from: 'middle' }, 'Globes stream out of it, turning. Guard them up close; from afar, roll aside as they come.'),
    yog_starfall: own('starfall', { marks: { count: 10, ring: [0, 10], stagger: 6 }, by: 'globes' }, 'Stars fall from beyond, quick and many. Roll off each mark as its star falls.'),
    yog_maw: own('vortex', { windup: 26, active: 60, range: [0.95, 3.27], pull: { speed: 3.6, range: 3.3 }, follow: 'yog_maw_burst', by: 'globes' }, 'All draws toward the gate. Run, then roll as it breaks.'),
    yog_maw_burst: link('vortex_burst', { windup: 24, radius: 4.8, by: 'globes' }),
  },
  umr_at_tawil: { // (2026-12-24, Phase 19c, docs/CREATURE_REVIEWS.md §75: "a large sphere or apparent sphere" he "put forward" in the staff's place, at its power and reaching as far; his light goes level out of it, and it is carried round in one fold)
    umr_veil: own('gaze', { windup: 44, active: 18, by: 'shroud', from: 'face' }, 'The veiled one regards you. Break its sight.'),
    umr_step: own('teleport', { windup: 28, follow: 'umr_sphere', by: 'shroud', from: 'breast' }, 'He is beside you, and the sphere is put forward, cold. Turn and guard, or step back as it comes.'),
    umr_sphere: link('sweep', { windup: 18, arc: [0, 0], reach: 1.5, lunge: 0.97, radius: 0.5, power: 1.3, by: 'sphere', from: 'sphere' }),
    umr_light: own('beam', { shot: 28, range: [5, 20], by: 'sphere', from: 'sphere' }, 'The sphere flares, and its cold light goes straight out at you. Guard, or roll off its line.'),
    umr_arch: own('sweep_beam', { range: [0, 11], sweep: { arc: [120, -30], length: 16 }, by: 'folds', from: 'sphere' }, 'The beam sweeps from its right. Roll through it toward where it began.'),
    umr_seals: own('eruption', { windup: 34, marks: { count: 4, ring: [3.5, 3.5], delay: 46 }, by: 'sphere', from: 'sphere' }, 'The seals are marked about you, one under you. Leave the ring before it breaks.'),
    umr_yield: own('teleport', { windup: 36, by: 'folds', from: 'breast' }, 'It yields, and steps away. Let it go.'),
  },
  ancient_ones: {
    // §78 (2026-12-24, Phase 20c; k = 1.516, s = 1.231, a body 2.88 m high and 0.64 m to its rim, that never leaves its stone): a rite, and whoever
    // stands in it is struck by it. The sceptre that no blow used is let down on whoever is at the pedestal's foot, 2.60/1.46 m (as far out as
    // the table's 2.95/1.11, and in to the stone: its rod comes down too, and one who stood against the stone was under it unhurt); the ray goes round
    // from its head and is met at the stone too (0 to 19.71 m); and what falls out of an open sky no longer falls: six-sided stones come up
    ancients_regard: own('gaze', { active: 30, by: 'hood', from: 'hood' }, 'They regard you long from their pedestals. Break their sight.'),
    ancients_chant: own('roar', { windup: 36, active: 14, sanity: 1.1, by: 'mitre', from: 'hood' }, 'They chant, and the mind gives. Steady yourself.'),
    ancients_arc: own('sweep_beam', { range: [0, 13], sweep: { arc: [60, -120], length: 16 }, by: 'sceptre', from: 'sceptre_head' }, 'A ray goes out from the sceptre and sweeps far round to one side. Roll through it.'),
    ancients_sceptre: own('slam', { windup: 33, active: 6, recovery: 36, power: 1.25, range: [0, 2.7], reach: 2.1121, radius: 1.186, tight: true, by: 'sceptre', from: 'sceptre_head' }, 'The sceptre is lowered on whoever stands at the foot of the pedestal. Roll aside as it falls.'),
    ancients_pillar: own('beam', { windup: 50, shot: 30, by: 'sceptre', from: 'sceptre_head' }, 'It sleeps, and the sceptre dips toward you. Its light comes straight. Guard, or roll off its line.'),
    ancients_pedestals: own('cave_in', { marks: { ring: [0, 10], look: 'pedestal' }, by: 'stone' }, 'Six-sided stones rise through the floor where you stand. Step into the open.'),
  },
  shub_niggurath: {
    // §77 reshapes (2026-12-24, Phase 20b; k = 9.474, s = 3.078, a body 18 m high and 9 m to its rim, in a ring of 32): five blows cut down to
    // what a mass like hers can do (docs/BOSS_WEIGHT.md: 68 frames from 18 m, about 32 m/s for the whole of it). The ropes go round in one bundle,
    // 14.00/3.51 m, and no farther; the trampling the same 18.5 m at 30.8 m/s, 8.93/5.23 m; the hoof 12.00/4.62 m; the black water 4.92 m; one of her
    // young, and not a house, in each mark, 2.77 m; and what she did only from 19 m out, in a ring where nobody stands so far, from 9.5 m
    shub_ropes: own('tentacle_burst', { windup: 68, active: 42, recovery: 35, range: [0, 1.89], arc: [90, -90], reach: 4.5486, radius: 1.1404, tight: true, by: 'ropes' }, 'Her ropes sweep from one side, far round. Guard, or step back from them.'),
    shub_stampede: own('charge', { windup: 68, active: 30, recovery: 37, range: [1.3, 3.44], lunge: 6, reach: 2.9013, radius: 1.6992, tight: true, by: 'cloud' }, 'She tramples forward. Guard, or roll in under her at the last.'),
    shub_birth: own('pool', { windup: 36, recovery: 33, range: [1, 3.4], pool: { radius: 1.6, life: 270 }, by: 'belly' }, 'The ground births black spawn under you. Leave it.'),
    shub_roots: own('eruption', { windup: 32, marks: { look: 'tentacle', count: 6, ring: [2.5, 4.5], delay: 46 }, by: 'cloud' }, 'Roots burst about you, one under your feet. Roll off the marks as they burst.'),
    shub_musk: own('toxic_cloud', { windup: 40, cloud: { count: 3, radius: 2.2, drift: 0.8, life: 300 }, by: 'mouths', from: 'mouth1' }, 'Her musk rises in three banks. Walk out of them.'),
    shub_hoof: own('crushing_blow', { windup: 72, recovery: 44, range: [0, 1.79], reach: 3.8988, radius: 1.501, tight: true, by: 'hoof_1' }, 'A hoof lifted a long breath. Roll as it falls, then strike.'),
    shub_bleat: own('roar', { windup: 22, active: 26, by: 'mouths', from: 'mouth1' }, 'The Black Goat bleats, and the mind with it. Put stone between you, and steady yourself after.'),
    shub_young: own('tentacle_rise', { marks: { count: 4, radius: 0.9, seek: { speed: 3.6, lock: 24 } }, by: 'belly' }, 'Her young creep after your feet, four of them. Roll as they stop.'),
    shub_womb: own('vortex', { windup: 34, range: [1, 3.4], pull: { speed: 2.6, range: 3.4 }, follow: 'shub_womb_burst', by: 'womb' }, 'The womb of the wood draws you in. Run, then roll as it breaks.'),
    shub_womb_burst: link('vortex_burst', { windup: 20, by: 'womb' }),
  },
} as const satisfies OwnTable;
