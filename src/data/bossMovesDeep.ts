/**
 * The own blows of the deep band's Great Old Ones (2026-11-24; data/bossMoveKit.ts): Yeb's tendrils and the dark it gropes in, Yig's
 * coiled strike, Tsathoggua's tongue and his slumber, Nug's pounding, Bokrug's lunge out of the lake, the Great Ones' descent from the
 * clouds, Rhan-Tegoth's suckers and proboscis, Cthulhu's claw and his call, Ghatanothoa's lava, and Hastur's tatters and the Sign.
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const DEEP_MOVES = {
  yeb: {
    // §49 reshapes (2026-12-21, Phase 15d; k = 2.579): the sweep one contact of `lashR` round the whole body 4.00/0.85 m and picked
    // within 4.85 m, the veil picked from 3 to 5.80 m so its groping follow-up (`lashL` fanned across the front, 4.80/1.00 m) reaches
    // where it was chosen, the bog picked no further than 14 m; the gouts and the embers leave the `lip` inside the cleft
    yeb_tendrils: own('tentacle_burst', { windup: 34, arc: [180, -180], reach: 1.551, radius: 0.33, range: [0, 1.881], by: 'lashR' }, 'Its tendrils sweep all the way round. Be beyond them, or roll through.'),
    yeb_ichor: own('spit', { windup: 34, bolts: { count: 2, spread: 16, at: [0, 3.13, 0.97] }, pool: { radius: 1.1 }, by: 'cleft', from: 'lip' }, 'Two gouts of ichor, high. Walk back as they rise, and keep off the pools.'),
    yeb_veil: own('darkness', { windup: 30, follow: 'yeb_grope', range: [1.163, 2.249], by: 'plates' }, 'It puts out the light and gropes for you in the dark. Roll as the light dies.'),
    yeb_grope: link('tentacle_burst', { windup: 18, arc: [90, -90], reach: 1.861, radius: 0.388, power: 0.9, by: 'lashL' }),
    yeb_flames: own('conflagration', { windup: 40, marks: { spokes: 5, count: 10, delay: 32 }, by: 'supports' }, 'Fire runs out of it along five lines. Stand in the dark between them.'),
    yeb_bog: own('pool', { fire: true, windup: 28, pool: { radius: 2.4, life: 240, power: 0.35 }, range: [2, 5.429], by: 'lashR' }, 'The ground under you turns to burning bog. Get out of it.'),
    yeb_embers: own('mortar', { fire: true, bolts: { count: 6, spread: 100, at: [0, 3.42, 0.79] }, by: 'cleft', from: 'lip' }, 'Six embers thrown high and wide. Walk straight back while they are in the air.'),
  },
  yig: {
    yig_fangs: own('bite', { windup: 20, reach: 1.4, lunge: 1, by: 'head' }, 'The Father of Serpents bites quick and far. Guard it, or stand off.'),
    yig_strike: own('lunge', { windup: 34, active: 8, lunge: 5, by: 'jaw' }, 'He coils and holds, then strikes. Do not roll at the coil: roll at the strike.'),
    yig_venom: own('spit', { windup: 30, bolts: { speed: 11 }, pool: { radius: 1.5 }, by: 'jaw', from: 'mouth' }, 'Venom, fast and low. Step off its line, and off the pool it leaves.'),
    yig_coils: own('combo', { windup: 22, arc: [120, -60], follow: 'yig_coils_2', by: 'coil' }, 'His coils sweep round, his tail sweeps back, and he bites. Roll the bite.'),
    yig_coils_2: link('combo_2', { arc: [-120, 60], follow: 'yig_coils_3', by: 'tail' }),
    yig_coils_3: link('combo_3', { windup: 26, reach: 1.6, radius: 0.5, lunge: 2.2, by: 'head' }),
    yig_slither: own('charge', { lunge: 9, height: 0.3, by: 'coil' }, 'He slithers at you, low and fast. Step aside at the last.'),
    yig_rattle: own('toxic_cloud', { windup: 42, cloud: { radius: 2.6, drift: 1.2 }, by: 'jaw', from: 'mouth' }, 'Poisoned air rolls after you, a little quicker than most. Keep ahead of it.'),
  },
  tsathoggua: {
    tsath_tongue: own('bite', { windup: 22, power: 1, reach: 2.2, radius: 0.35, lunge: 0, range: [0, 2.45], by: 'tongue' }, 'His tongue reaches far and narrow. Guard it, or roll aside.'),
    tsath_belly: own('slam', { windup: 40, radius: 0.92, range: [0, 2.32], by: 'belly' }, 'He flops his whole bulk down, slowly. Roll aside as he falls.'),
    tsath_slime: own('spit', { windup: 34, pool: { radius: 1.6, life: 300 }, by: 'jaw', from: 'mouth' }, 'Black slime, thrown high. It leaves a wide pool: keep off it.'),
    tsath_miasma: own('toxic_cloud', { windup: 46, cloud: { count: 3, radius: 2.4, drift: 0.7 }, by: 'jaw', from: 'mouth' }, 'His miasma rises in three slow banks. Walk out of them.'),
    tsath_slumber: own('crushing_blow', { power: 1.8, timed: 2.4, windup: 70, radius: 1.2, by: 'jaw' }, 'The sleepy god lifts himself for a long, long time. Roll as he falls, then strike.'), // (2026-12-25, eased after it was played: power 2.4 to 1.8, what catches a dodge weighs less)
    tsath_ooze: own('pool', { pool: { radius: 2, life: 300, tick: 24 }, range: [2, 7.39], by: 'belly' }, 'Ooze spreads under you. Leave it, at once.'),
    tsath_yawn: own('roar', { windup: 40, active: 20, by: 'jaw', from: 'throat' }, 'A vast yawn, and the mind goes heavy. Steady yourself.'),
    tsath_wave: own('quake', { windup: 36, wave: { speed: 6, width: 1.2, reach: 14 }, by: 'forefoot' }, 'The cavern floor ripples out from him. Roll through it.'),
    tsath_gulp: own('vortex', { windup: 26, pull: { speed: 3.4, range: 10 }, range: [3, 10], follow: 'tsath_gulp_burst', by: 'jaw' }, 'He draws you toward his mouth. Run, then roll as it shuts.'),
    tsath_gulp_burst: link('vortex_burst', { windup: 16, radius: 4, by: 'jaw' }),
  },
  nug: {
    // §48 reshapes (2026-12-21, Phase 15d; k = 2.579, s = 1.606): the maw pitched forward 2.85/1.15 m, the short pound before the left
    // foot 2.80/1.10, the long one rolled through behind the right fist 3.65/1.30, the roll led by the right shoulder 2.60/1.65 and picked
    // from 8 to 15.4 m, the burst `tight` to 5.14 m, the rumble picked no further than its ring runs (22.48 m)
    nug_maw: own('bite', { windup: 24, reach: 1.105, radius: 0.446, range: [0, 1.784], by: 'maw' }, 'Its maw is wide and slow to close. Step back out of it.'),
    nug_pound: own('slam', { windup: 28, recovery: 18, power: 0.8, reach: 1.086, radius: 0.427, range: [0, 1.648], follow: 'nug_pound_2', by: 'fistL' }, 'It pounds twice, the second harder and further. Roll the first, and roll again.'),
    nug_pound_2: link('slam', { windup: 26, reach: 1.415, radius: 0.504, by: 'fistR' }),
    nug_drone: own('roar', { windup: 30, active: 30, sanity: 0.8, by: 'maw', from: 'throat' }, 'A long drone takes the mind slowly. Steady yourself before it ends.'),
    nug_rumble: own('quake', { windup: 30, wave: { speed: 8.5, width: 0.9, reach: 14 }, range: [0, 8.717], by: 'rump' }, 'A quick, thin ring runs out through the ground. Roll it as it reaches you.'),
    nug_roll: own('charge', { active: 20, lunge: 7, reach: 1.008, radius: 0.64, range: [3.102, 5.971], by: 'shoulderR' }, 'It rolls its bulk at you. Roll aside at the last.'),
    nug_burst: own('aoe_ring', { windup: 38, radius: 3.2, tight: true, range: [0, 1.993], by: 'folds' }, 'It bursts outward all about. Be beyond it, or roll as it breaks.'),
    nug_boils: own('eruption', { windup: 32, marks: { pattern: 'rain', count: 7, ring: [0, 6], delay: 44, radius: 1.4 }, by: 'back' }, 'Boils burst on the ground about you, one after another. Keep moving between them.'),
  },
  bokrug: {
    // §64 as staged (2026-12-22, Phase 16d): no number changed, each blow given to the part of him that does it
    bokrug_jaws: own('bite', { windup: 22, reach: 1.6, arc: [30, -30], by: 'jaws' }, "The water-lizard's jaws snap wide. Guard, or stand off."),
    bokrug_lunge: own('charge', { windup: 28, active: 16, recovery: 10, follow: 'bokrug_thrash', by: 'belly' }, 'It lunges the length of the shore and thrashes where it stops. Guard, or roll aside as it comes.'),
    bokrug_thrash: link('sweep', { windup: 14, arc: [140, -140], reach: 1.6, by: 'tail' }),
    bokrug_mire: own('pool', { pool: { radius: 2.2 }, by: 'forefootR' }, "The lake's mire spreads under you. Leave it."),
    bokrug_flood: own('tidal_surge', { windup: 50, wave: { speed: 7.5, width: 2, lane: { half: 6, push: 4 } }, by: 'belly' }, 'The lake comes down the lane at you. Roll into it as it comes; no guard holds it.'),
    bokrug_doom: own('vortex', { windup: 30, active: 58, pull: { range: 13 }, follow: 'bokrug_doom_burst', by: 'fin' }, 'The doom of Sarnath draws you to the water. Run, then roll as it breaks.'),
    bokrug_doom_burst: link('vortex_burst', { windup: 18, radius: 4.6, by: 'head' }),
  },
  great_ones: {
    // §65 reshapes (2026-12-22, Phase 16d; k = 2.50, s = 1.58): the stamp and the reap brought to a dancer's limbs, 2.40/1.60 m with 1.6 m
    // of travel (picked as far as before, 6 m) and 2.40/1.25 m with 1.0 m of travel (picked within 4.5 m)
    greatones_stamp: own('slam', { windup: 32, reach: 0.96, radius: 0.64, lunge: 1.01, range: [0, 2.4], by: 'footR' }, 'A god of earth stamps where you stand. Roll aside as the foot falls.'),
    greatones_reap: own('sweep', { windup: 28, arc: [120, -120], reach: 0.96, radius: 0.5, lunge: 0.63, range: [0, 1.8], by: 'handR' }, 'A long reaping sweep all about it. Roll in toward it, through the sweep.'),
    greatones_cloud: own('teleport', { windup: 30, follow: 'greatones_descent', by: 'hem', from: 'hem' }, 'It comes down out of a cloud onto you. Roll as it falls.'),
    greatones_descent: link('dive', { windup: 20, lunge: 3, power: 1.2, by: 'footL' }),
    greatones_dance: own('procession', { marks: { rings: 4, count: 6, radius: 1.1 }, by: 'hands' }, 'The gods dance on the peak in rows, a gap in each. Find the gap each time.'),
    greatones_stars: own('starfall', { marks: { count: 6, ring: [0, 8], stagger: 12 }, by: 'hands', from: 'crown' }, 'Stars fall slowly, one at a time. Step off each mark before it falls.'),
    greatones_glance: own('sweep_beam', { windup: 48, sweep: { arc: [60, -60], length: 20, width: 0.9 }, by: 'head', from: 'eyes' }, 'Its gaze sweeps a narrow arc, very far. Roll through it as it reaches you.'),
  },
  rhan_tegoth: {
    // §71 reshapes (2026-12-22, Phase 18b; k = 1.579): the embrace held open 10 frames, so its claws go at 20 m/s; the proboscis no longer
    // than it is, the head thrown behind it; the claws' sweeps over 14, 10 and 10 frames; the charge over 30, picked where it can touch;
    // the pounding wound up 40, so that both paws are seen to go up, and picked no further than its ring runs
    rhan_suckers: own('grab', { windup: 26, active: 10, reach: 1.5, arc: [40, -40], by: 'limbs' }, 'Its claws open to press you to its million mouths. Roll away the moment they open.'),
    rhan_proboscis: own('bite', { windup: 20, reach: 1.35, radius: 0.3, lunge: 1.2, by: 'proboscis' }, 'The proboscis darts out far and narrow. Guard it, or roll aside.'),
    rhan_claws: own('sweep', { windup: 24, active: 14, range: [0, 2], arc: [80, -80], by: 'foreclaws' }, 'Its claws sweep before it. Roll through, toward it.'),
    rhan_feast: own('combo', { windup: 22, active: 10, arc: [60, -45], follow: 'rhan_feast_2', by: 'foreclawR' }, 'Claw, claw, and the proboscis. Guard the claws; roll the last.'),
    rhan_feast_2: link('combo_2', { windup: 16, active: 10, arc: [-45, 60], follow: 'rhan_feast_3', by: 'foreclawL' }),
    rhan_feast_3: link('combo_3', { windup: 30, reach: 1.35, radius: 0.4, lunge: 1, by: 'proboscis' }),
    rhan_throne: own('charge', { windup: 38, active: 30, lunge: 7, range: [4, 7.5], by: 'body' }, 'It starts forward and comes at you on all six. Step aside at the last.'),
    rhan_hum: own('roar', { windup: 28, active: 18, by: 'head', from: 'proboscis' }, 'It bays like a trumpet, and the mind goes with it. Put stone between you, and steady yourself after.'),
    rhan_stomp: own('quake', { windup: 40, range: [0, 9.5], wave: { speed: 7.5, width: 1.2, reach: 11 }, by: 'forepaws' }, 'A ring runs out from where it stamps. Roll through it.'),
  },
  cthulhu: {
    // §68 reshapes (2026-12-23, Phase 17c; k = 21.05, s = 4.588, his court's ring 48 m): each direct blow brought to the limb that strikes it,
    // warned of for as long as a body of 40 m takes (docs/BOSS_WEIGHT.md) and picked no further than it reaches. The feelers lash one after
    // another across his front 16.98/6.88 m; the left paw comes down 19.04/4.59 and the right rakes across before it in half a second; both
    // close 16.52/4.59; the fall 14.68/11.93; the gust of the wings 23.86/12.39
    cthulhu_feelers: own('tentacle_burst', { windup: 102, arc: [85, -85], reach: 3.7, radius: 1.5, power: 0.6, range: [0, 1.15], tight: true, by: 'feelers' }, 'His face-feelers lash across before him, one after another. Be beyond them, or roll through.'), // (2026-12-25, eased after it was played: power 1.1 to 0.6, what catches a dodge weighs less)
    cthulhu_claw: own('slam', { windup: 102, recovery: 12, power: 2, reach: 4.15, radius: 1, range: [0, 1.12], tight: true, follow: 'cthulhu_claw_2', by: 'pawL' }, 'The claw comes down, then the other sweeps across. Roll the fall, then the sweep.'), // (2026-12-25, eased after it was played: power 1.9 to 2, what a dodge leaves behind weighs more)
    cthulhu_claw_2: link('sweep', { windup: 14, active: 30, power: 0.35, arc: [35, -35], reach: 4.15, radius: 1, tight: true, by: 'pawR' }), // (2026-12-25, the rebalance: power 1 to 0.7: it caught whoever dodged the first more often than whoever stood under it) (2026-12-25, eased after it was played: power 0.7 to 0.35, what catches a dodge weighs less)
    cthulhu_seize: own('grab', { windup: 102, active: 15, power: 1.8, reach: 3.6, radius: 1, arc: [20, -20], range: [0, 1], tight: true, by: 'paws' }, 'Both his claws close on you. Roll away; no guard holds them.'), // (2026-12-25, the rebalance: power 1.4 to 1.8, the claw's 1.6 to 1.9, the fall's 2.4 to 2.2: what a dodge leaves behind weighs more, what catches a dodge less)
    cthulhu_call: own('roar', { windup: 36, active: 24, range: [7, 24], by: 'head', from: 'mouth' }, 'The call that drove the sensitive mad. Steady yourself.'), // (2026-12-25, the rebalance: 0 to 18 m before. Two of his acts in five were calls, at whoever hacked at his feet: there he strikes)
    cthulhu_surge: own('tidal_surge', { windup: 48, wave: { speed: 6, width: 2.6, lane: { half: 7, push: 3.5 } }, by: 'paws' }, 'The sea comes down the lane. Run back, and roll into it as it reaches you; no guard holds it.'),
    cthulhu_fall: own('crushing_blow', { windup: 120, power: 2.2, reach: 3.2, radius: 2.6, range: [0, 1.28], tight: true, by: 'breast' }, 'His whole weight, lifted a long breath. Roll as it falls, then strike while he rises.'),
    cthulhu_wings: own('wind_push', { windup: 102, arc: [80, -80], reach: 5.2, radius: 2.7, push: 3.5, range: [0, 1.7], tight: true, by: 'wings' }, 'His wings beat and throw you back. No guard stands against it: roll as they beat.'),
    cthulhu_rise: own('tentacle_rise', { marks: { seek: { speed: 4.2, lock: 26 } }, by: 'paws' }, 'Three tentacles creep after your feet, then hold. Roll the moment they hold.'),
    cthulhu_drown: own('vortex', { windup: 30, pull: { speed: 3.2 }, follow: 'cthulhu_drown_burst', by: 'paws' }, 'The sunken city draws you down. Run, then roll as it breaks.'),
    cthulhu_drown_burst: link('vortex_burst', { windup: 22, radius: 4.4, by: 'breast' }),
  },
  ghatanothoa: {
    // §67 reshapes (2026-12-22, Phase 17b; k = 10.526, s = 3.244, its hall's ring 23 m): the lash a wave run round the sixteen tentacles of its
    // skirt, each its own share, 10.38/4.22 m; the crush the front of its mass heaved up and let down 7.79/6.16 m, both warned of for as long as a
    // body of 20 m takes (docs/BOSS_WEIGHT.md) and picked no further than they reach; the lava's two rings 11.19 and 17.36 m out, so that all
    // twelve marks land inside the hall; the vents within 11.68 m of you. What it looses leaves an eye, the trunk's mouth or its foot
    ghatan_stare: own('gaze', { windup: 40, active: 30, by: 'eyes', from: 'gaze' }, "The god's own look, long and heavy. Break its sight behind a monolith."),
    ghatan_tentacles: own('tentacle_burst', { windup: 72, active: 24, recovery: 40, arc: [180, -180], reach: 3.2, radius: 1.3, range: [0, 1.4], tight: true, by: 'skirt' }, 'Its tentacles sweep all the way round, slowly. Be beyond them, or roll.'),
    ghatan_crush: own('slam', { windup: 84, active: 5, recovery: 44, reach: 2.4, radius: 1.9, range: [0, 1.35], tight: true, by: 'mass' }, 'It brings down its whole mass. Roll aside as it falls.'),
    ghatan_tremor: own('quake', { windup: 38, wave: { speed: 5, width: 2, reach: 12 }, by: 'mass' }, 'A broad, slow ring runs out of the mountain. Roll through it.'),
    ghatan_lava: own('conflagration', { windup: 46, marks: { spokes: 6, ring: [1.6, 3.5], leaves: { radius: 1.35, life: 180, tick: 24, power: 0.16 } }, by: 'mass' }, 'Lava runs out of Yaddith-Gho along six lines. Roll aside as the lines show, and keep to the dark.'),
    ghatan_rise: own('tentacle_rise', { marks: { count: 2, seek: { speed: 3.8, lock: 30 } }, by: 'roots' }, 'Two tentacles creep after you, slowly, then hold. Roll as they hold.'),
    ghatan_roar: own('roar', { windup: 22, active: 28, by: 'trunk', from: 'mouth' }, 'Its roar shakes the mountain and the mind. Steady yourself.'),
    ghatan_vents: own('eruption', { windup: 30, marks: { pattern: 'rain', look: 'flame', count: 6, radius: 1.35, ring: [0, 3.6], delay: 44, leaves: { radius: 1, life: 150, tick: 30, power: 0.12 } }, by: 'mass' }, 'Vents burst about you and burn on. Roll back from each mark as it bursts, and keep off the fire after.'),
  },
  hastur: {
    // §72 reshapes (2026-12-23, Phase 18c; k = 3.789): the tatters are the mantle's own strips, thrown out one after another in a wave that
    // runs round him, 6.23 m and as fast as so much cloth can go; the light of Hali is picked from his feet to where it ends, the King's
    // tatters by someone away from him (no mark falls within 20.7 m of the middle), and the star's light comes level out of the open mantle
    hastur_name: own('roar', { windup: 28, active: 18, range: [0, 16], by: 'hood', from: 'hood' }, 'His name, spoken, takes the mind. Steady yourself.'),
    hastur_tatters: own('tentacle_burst', { windup: 48, active: 30, arc: [150, -150], reach: 1.644, radius: 0.462, range: [0, 2.201], power: 1.3, by: 'mantle' }, 'The tatters sweep wide and slow, all about him. Roll through them as they pass.'),
    hastur_sign: own('gaze', { windup: 36, active: 26, by: 'sign', from: 'sign' }, 'The Yellow Sign is shown you. Break its sight.'),
    hastur_hali: own('sweep_beam', { range: [0, 9], sweep: { arc: [-90, 90], length: 18, width: 0.6 }, by: 'hands', from: 'hands' }, "The light of the Lake of Hali sweeps from his left. Roll through it as it passes."),
    hastur_mask: own('darkness', { windup: 40, follow: 'hastur_sign', by: 'hood', from: 'hood' }, 'The light dies, and the Sign is shown you in the dark. Break its sight at once.'),
    hastur_carcosa: own('dream_cloud', { cloud: { radius: 2.8, drift: 1, life: 360 }, by: 'hem', from: 'hem' }, 'Carcosa drifts after you in two banks. Keep out of them.'),
    hastur_king: own('closing_walls', { windup: 36, range: [3, 20], marks: { radius: 1.2, stagger: 4 }, by: 'sleeves' }, "The King's tatters run round the walls, slow to gather. Come in toward him until they pass."),
    hastur_star: own('beam', { windup: 56, shot: 26, range: [1.5, 13], by: 'breast', from: 'breast' }, "The mantle opens, and Aldebaran's light pours straight out of it at you. Guard, or roll off its line."),
    hastur_stride: own('teleport', { windup: 34, follow: 'hastur_name', by: 'hem', from: 'hem' }, 'He is upon you, and his name is spoken. Steady yourself, and strike.'),
  },
} as const satisfies OwnTable;
