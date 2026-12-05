/**
 * The own blows of the horrors of the first hours (2026-11-24; data/bossMoveKit.ts): the university and Arkham, the thirteen of
 * data/bossPunish.ts's first band, and the Voice in the Tomb. Each is its tale's: Muñoz's cold hands and his rooms' cold, the Alchemist's vials
 * and torch, the Outsider's lurch, Brown Jenkin's gnawing, the knock of three and two at Ephraim's door, the Colour's shaft and its
 * grey, Keziah's angles, the Hound's pounce and its wings, the Unnamable's shapelessness, the Black Man's book, the Haunter's stoop
 * from the dark, the Terrible Old Man's cutlasses and pendulums, the Gorgon's coils and dance.
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const FIRST_MOVES = {
  dr_munoz: {
    // (2026-12-04, the author: "don't invent anything": the tale gives him no scalpel and no device, so the chill he shot from a nozzle is
    // cut and his blows are his "ice-coldness ... of his bloodless-looking hands", the sweep and the palm at the chest ("sounded my chest")
    // in the old cut and thrust's place; the ammonia and the cold are his rooms', "an absorption system of ammonia cooling")
    munoz_touch: own('combo', { windup: 18, power: 1, arc: [50, -50], reach: 1, radius: 0.35, lunge: 0.8, range: [0, 2.1], follow: 'munoz_chest', by: 'handR' }, 'His ice-cold hand sweeps across, then the other comes flat at your chest. Guard the sweep; roll the hand that follows.'),
    munoz_chest: link('combo_3', { windup: 24, arc: [0, 0], reach: 1.3, radius: 0.35, lunge: 1.6, thrust: true, by: 'handL' }),
    munoz_clasp: own('grab', { windup: 30, reach: 1, radius: 0.4, lunge: 0.4, arc: [50, -50], by: 'handL' }, 'His hand is cold and slow, and it does not let go. It reaches wide: roll back from it, not aside.'),
    munoz_ammonia: own('toxic_cloud', { windup: 40, cloud: { count: 3, radius: 2.2, drift: 0.8, life: 240, power: 0.18 } }, 'The ammonia hangs low and spreads slowly. Walk out of it; it cannot keep pace with you.'),
    munoz_thaw: own('closing_walls', { windup: 40, power: 1, marks: { rings: 2, stagger: 4, radius: 1.2 } }, 'The cold runs round the walls, then round again within. Stand in toward the middle of the room until it has passed.'),
  },
  charles_le_sorcier: { // (2026-12-04, the author: "don't invent anything": his blows are the tale's, docs/CREATURE_REVIEWS.md §3)
    charles_vial: own('projectile', { windup: 42, bolts: { speed: 10, radius: 0.32, lob: true }, pool: { radius: 1, life: 150, tick: 30, power: 0.12 } }, 'He throws a vial high, to break where you stood. Move once it leaves his hand, and keep off what it spills.'), // "a phial of colourless liquid which he threw"
    charles_splash: own('bite', { windup: 30, height: 0.8, reach: 1.1, radius: 0.45, arc: [10, -10], lunge: 0, leap: 3.5, power: 1, range: [0, 3], by: 'handR', from: 'phial' }, 'He dashes a phial in your face and leaps back into the dark. Guard it, or be out of his reach.'), // the phial "in the face of his father's slayer", then he "leapt backward into the black wood"
    charles_poison: own('grab', { windup: 30, reach: 1, height: 0.63, lunge: 0.8, power: 1.4, by: 'hands', from: 'phial' }, 'He seizes you by the throat to force his poison down it. A guard will not hold him: roll.'), // "seized him ... and forced poison down his throat" (Robert, by his own account)
    charles_vials: own('projectile_fan', { windup: 48, bolts: { count: 3, spread: 36, speed: 9, radius: 0.32, lob: true }, pool: { radius: 0.9, life: 150, tick: 30, power: 0.1 } }, 'Three vials, thrown in a spread. They break where you are going: step back through a gap, not on.'),
    charles_curse: own('roar', { windup: 40, active: 24, range: [0, 12], from: 'mouth' }, 'He speaks his father\'s curse, and it reaches the mind. Keep far from him while he speaks.'), // "May ne'er a noble of thy murd'rous line / Survive to reach a greater age than thine!"
  },
  the_outsider: {
    outsider_rake: own('sweep', { windup: 20, arc: [40, -110], reach: 1.4 }, 'It rakes across from one side only, and far round. Go to the side it came from.'),
    outsider_clutch: own('grab', { windup: 32, reach: 0.9, lunge: 1.5 }, 'It lurches as it grabs, and covers ground doing it. Roll away early, and further than you think.'),
    outsider_shriek: own('roar', { windup: 20, active: 24, range: [0, 9] }, "The revellers' shriek, as they saw it, takes the mind. Steady yourself, and keep your distance from it."),
    outsider_topple: own('delayed_slam', { windup: 48, arc: [30, -30], reach: 1.7 }, 'It topples onto you after a long, swaying breath. Do not roll early: roll as it falls.'),
    outsider_maul: own('combo', { windup: 18, arc: [70, -50], follow: 'outsider_maul_2' }, 'It claws twice and lurches in. Guard the claws, and roll the lurch.'),
    outsider_maul_2: link('combo_2', { windup: 12, arc: [-60, 70], follow: 'outsider_lurch' }),
    outsider_lurch: link('lunge', { windup: 28, active: 8, lunge: 2.4 }),
    outsider_stumble: own('charge', { windup: 24, active: 28, lunge: 6, range: [4, 9] }, 'It stumbles across the hall at you, short and sudden. Step aside as it comes, not before.'), // (2026-12-04: 6 m over 28 frames, about 10 m/s; 14 was 18 m/s, past any body without wings)
  },
  brown_jenkin: {
    jenkin_nip: own('bite', { reach: 1, radius: 0.35, lunge: 1 }, 'Quick and low, it nips and darts back. Block it, or be a step further off than it likes.'),
    jenkin_gnaw: own('combo', { windup: 18, power: 0.7, arc: [15, -15], reach: 1, lunge: 0.5, follow: 'jenkin_gnaw_2' }, 'It gnaws in three quick bites, then goes for the heart. Guard the bites; roll the last.'),
    jenkin_gnaw_2: link('combo_2', { windup: 12, power: 0.7, arc: [-15, 15], reach: 1, follow: 'jenkin_gnaw_3' }),
    jenkin_gnaw_3: link('combo_2', { windup: 12, power: 0.7, arc: [10, -10], reach: 1, height: 0.4, follow: 'jenkin_heart' }),
    jenkin_heart: link('combo_3', { windup: 26, reach: 1.1, radius: 0.5, lunge: 1.2 }),
    jenkin_hands: own('grab', { windup: 22, reach: 0.8, power: 1.2 }, 'Its small hands are human, and quick. Roll the moment it reaches; a guard will not hold them.'),
    jenkin_scurry: own('lunge', { windup: 20, active: 8, lunge: 5.5, height: 0.3 }, 'It scurries in along the floor from afar. Roll as it comes off the wall, and be behind it.'),
  },
  ephraim_waite: {
    ephraim_stare: own('gaze', { windup: 26, active: 30, sanity: 0.6 }, "Asenath's eyes look out of him, and they take hold of the mind. Break their sight, behind anything."),
    ephraim_bolt: own('projectile', { windup: 38, bolts: { speed: 12, radius: 0.4 } }, 'One slow, heavy bolt. Step off its line and it is nothing.'),
    ephraim_hold: own('grab', { windup: 26, reach: 1.4, lunge: 1 }, 'The hand on your shoulder is his, and it is not. Roll away the moment he reaches.'),
    ephraim_knock: own('combo', { windup: 18, power: 0.55, arc: [20, -20], follow: 'ephraim_knock_2' }, 'Three knocks and then two: the signal at the door. Guard the three; roll the two that come after the pause.'),
    ephraim_knock_2: link('combo_2', { windup: 12, power: 0.55, arc: [-20, 20], follow: 'ephraim_knock_3' }),
    ephraim_knock_3: link('combo_2', { windup: 12, power: 0.55, arc: [20, -20], recovery: 24, follow: 'ephraim_knock_4' }),
    ephraim_knock_4: link('combo_2', { windup: 24, power: 0.7, arc: [0, 0], reach: 1.5, follow: 'ephraim_knock_5' }),
    ephraim_knock_5: link('combo_3', { windup: 14, lunge: 1 }),
    ephraim_glare: own('projectile_fan', { windup: 44, bolts: { count: 3, spread: 70, speed: 11 } }, 'Three bolts, far apart. Stand in either gap, and do not move until they pass.'),
    ephraim_drawn: own('vortex', { windup: 28, active: 48, pull: { speed: 2.4, range: 10 }, follow: 'ephraim_drawn_out' }, 'The soul is drawn out of the body toward him. Run out of the pull, then roll as it breaks.'),
    ephraim_drawn_out: link('vortex_burst', { windup: 10, radius: 3.4 }),
  },
  colour_out_of_space: {
    colour_shaft: own('beam', { windup: 48, recovery: 12, shot: 20, follow: 'colour_shaft_2' }, 'The shaft of colour strikes twice where you stand, the second a breath after the first. Move, and move again.'),
    colour_shaft_2: link('beam', { windup: 30, shot: 20, power: 0.7 }),
    colour_well: own('pool', { windup: 36, pool: { radius: 2.3, life: 360, power: 0.15 } }, // (2026-11-29: 0.25; with the bloom, half of what this early fight cost)
      'The ground under you goes grey and wrong. Step off it, and stay off it: it lingers.'),
    colour_bloom: own('aoe_ring', { windup: 42, radius: 3.6, power: 0.9 }, // (2026-11-29: the library's 1.3)
      'It blooms outward in a ring of colour. Be beyond it, or roll as it swells.'),
    colour_blight: own('toxic_cloud', { windup: 40, cloud: { count: 3, radius: 2.4, drift: 0.9, life: 240 } }, 'The grey dust drifts after you and eats at the body. Keep ahead of it; it is slow.'),
    colour_globules: own('projectile_fan', { windup: 50, bolts: { count: 7, spread: 90, speed: 8, radius: 0.28 } }, 'Globules of the colour drift out wide and slow. The gaps are narrow: weave, do not run.'),
    colour_flicker: own('teleport', { windup: 22, follow: 'colour_flare' }, 'It flickers to your side and flares. Roll out of it as it brightens.'),
    colour_flare: link('aoe_ring', { windup: 26, radius: 2.4, power: 1 }),
    colour_column: own('sweep_beam', { windup: 50, active: 50, sweep: { arc: [90, -90], length: 14, arms: 2 } }, 'Two arms of the column sweep at once, opposite. Roll through the near one as it passes.'),
  },
  keziah_mason: {
    keziah_hex: own('projectile', { bolts: { count: 2, spread: 14, speed: 12 } }, 'Two hexes, side by side. Step wide of both; between them is no place to stand.'),
    keziah_angles: own('rebound', { windup: 44, bolts: { count: 2, spread: 24, bounces: 3 } }, 'Her bolts follow the angles of the room, three times. Watch where each glances, not where she threw it.'),
    keziah_gust: own('wind_push', { windup: 26, arc: [100, -100], push: 4.2 }, 'The witch-wind shoves you off her. Hold your guard, and come back in when it drops.'),
    keziah_step: own('teleport', { windup: 22, follow: 'keziah_knife' }, 'She steps out of an angle with the knife. Turn as she goes, and guard the cut.'),
    keziah_knife: own('sweep', { windup: 18, arc: [90, -30], reach: 1.2 }, 'The knife comes from the side she steps out on. Guard it, or roll toward her empty hand.'),
    keziah_fan: own('projectile_fan', { bolts: { count: 6, spread: 80, speed: 11 } }, 'Six bolts in a wide fan. Find the gap and keep still in it.'),
    keziah_eye: own('gaze', { windup: 34, active: 16, sanity: 0.6 }, "The witch's look is short and sharp. Break her sight before it takes hold."),
    keziah_corners: own('quartering', { marks: { spokes: 6 } }, 'The floor breaks along the angles, every other one and then the rest. Step onto broken ground once it has burst.'),
    keziah_daggers: own('barrage', { barrage: { arms: 3, every: 10, spin: 24 } }, 'Her daggers turn about her as they fly. Weave between them; there is always a gap.'),
    keziah_sabbath: own('eruption', { windup: 30, marks: { count: 6, ring: [2, 3], delay: 44, radius: 1.5 } }, 'The sabbath ring is marked about you, one under your feet. Leave the circle before it lights.'),
  },
  the_hound: {
    hound_snap: own('bite', { windup: 20, power: 0.7, follow: 'hound_snap_2', by: 'jaw' }, 'It snaps twice, the second quicker than the first. Guard both, or step back from the first.'),
    hound_snap_2: link('bite', { windup: 12, power: 0.6, lunge: 1, by: 'jaw' }),
    hound_pounce: own('lunge', { windup: 24, lunge: 6, follow: 'hound_worry', by: 'fore' }, 'It pounces from far off and worries what it lands on. Roll as it leaves the ground, and keep rolling.'),
    hound_worry: link('bite', { windup: 14, active: 10, arc: [40, -40], power: 0.7, by: 'jaw' }),
    hound_wings: own('charge', { windup: 34, lunge: 10, radius: 0.9, height: 0.7, by: 'wings' }, 'It beats its wings and sweeps low and far. Step aside at the very last.'),
    hound_dive: own('dive', { windup: 56, aloft: [6, 52], lunge: 7, power: 1.3, by: 'fore' }, "Its web-wings whir it up past any blade's reach, and it drops on you. A shot brings it down; else roll as it falls."), // (2026-12-04, asked: "shouldn't the hound ... have at least 1 flying attack": "the stealthy whirring and flapping of those accursed web-wings")
    hound_maul: own('combo', { arc: [60, -60], follow: 'hound_maul_2', by: 'foreR' }, 'Claw, claw, and the jaws. Guard the claws; roll the bite.'),
    hound_maul_2: link('combo_2', { arc: [-60, 60], follow: 'hound_maul_3', by: 'foreL' }),
    hound_maul_3: link('combo_3', { windup: 28, reach: 1.3, radius: 0.6, lunge: 2, by: 'jaw' }),
    hound_bay: own('roar', { windup: 32, active: 18, range: [0, 18], sanity: 1.2, by: 'head', from: 'mouth' }, 'The baying of a great hound carries far, and takes the mind. Steady yourself; it cannot reach you through it.'),
  },
  the_unnamable: {
    unnamable_engulf: own('grab', { windup: 30, reach: 1.3, radius: 0.8 }, 'It has no shape, and its grasp is wide. Roll away early; the guard is nothing to it.'),
    unnamable_lash: own('tentacle_burst', { windup: 26, arc: [180, 0] }, 'It lashes round from one side of you to the other. Roll toward the side it came from.'),
    unnamable_shriek: own('roar', { windup: 18, active: 8, sanity: 1.1 }, 'A sudden shriek out of nothing takes the mind. Steady yourself.'),
    unnamable_boards: own('eruption', { windup: 32, marks: { pattern: 'rain', count: 5, ring: [0, 4], delay: 46, radius: 1.4 } }, 'The old boards burst up about you, one after another. Keep moving between them.'),
    unnamable_rush: own('charge', { windup: 26, lunge: 9, radius: 1 }, 'It rushes the length of the room, unseen. Step aside when the air moves.'),
    unnamable_maw: own('vortex', { windup: 26, pull: { speed: 3.4, range: 9 }, follow: 'unnamable_maw_shut' }, 'It draws you into itself. Run out of the pull, then roll as it closes.'),
    unnamable_maw_shut: link('vortex_burst', { windup: 6, radius: 3.6 }),
  },
  black_man: {
    blackman_ink: own('projectile', { windup: 36, bolts: { speed: 11, radius: 0.42 } }, 'The ink of the book flies slow and wide. Step off its line in good time.'),
    blackman_ricochet: own('rebound', { windup: 40, power: 0.85, bolts: { count: 4, spread: 50, bounces: 1 } }, 'Four bolts, glancing once off the walls. Watch the walls, not his hand.'),
    blackman_regard: own('gaze', { windup: 40, active: 24 }, 'He looks at you a long while, and the mind gives. Break his sight.'),
    blackman_door: own('teleport', { windup: 26, follow: 'blackman_signature' }, 'He is beside you, and the ground under you is marked for the signing. Leave it.'),
    blackman_signature: link('great_mark', { windup: 12, power: 1, poise: 1.2, marks: { delay: 36, radius: 1.6 } }),
    blackman_sweep: own('sweep_beam', { windup: 48, sweep: { arc: [-75, 75], length: 15, width: 0.6 } }, 'The beam sweeps from his left. Go the way it came from, or roll through it.'),
    blackman_files: own('procession', { marks: { rings: 5 } }, 'Rows of the coven march out at you, each with one gap. The gap moves with every row.'),
    blackman_fan: own('projectile_fan', { windup: 44, bolts: { count: 4, spread: 40, speed: 12 } }, 'Four bolts in a close fan. Step outside it, not into it.'),
    blackman_sabbath: own('dream_cloud', { cloud: { count: 3, radius: 2.6 } }, "The sabbath's dream drifts after you and takes the mind. Step out of it and steady yourself."),
    blackman_crosses: own('quartering', { marks: { spokes: 8, delay: 50 } }, 'The floor breaks in eight, every other piece and then the rest. Step onto what has burst.'),
    blackman_draw: own('vortex', { active: 60, pull: { speed: 2.6, range: 13 }, follow: 'blackman_draw_burst' }, 'He draws you toward the book. Run from the pull, then roll as it breaks.'),
    blackman_draw_burst: link('vortex_burst', { windup: 12, radius: 4.6 }),
  },
  haunter_of_the_dark: {
    haunter_stoop: own('dive', { lunge: 7 }, 'It stoops from the dark above. Watch its shadow, and roll as it falls.'),
    haunter_talon: own('grab', { reach: 1.1, height: 0.9 }, 'Its talons reach down from above. A guard will not hold them: roll.'),
    haunter_snuff: own('darkness', { windup: 30, follow: 'haunter_plunge' }, 'It puts out the light and drops out of the dark at once. Roll the moment the light dies.'),
    haunter_plunge: link('dive', { windup: 20, lunge: 3.5, radius: 0.8, power: 0.6 }),
    haunter_storm: own('thunderfall', { marks: { count: 5, ring: [0, 7], stagger: 10 } }, 'The storm over the hill strikes one mark after another. Leave each as it flares.'),
    haunter_wingbeat: own('wind_push', { windup: 28, arc: [70, -70], push: 4, power: 0.5 }, 'Its wings drive you back into the dark. Guard, and keep to the light.'),
    haunter_eclipse: own('closing_walls', { marks: { radius: 1.6, stagger: 2 } }, "The dark runs round the steeple's walls, fast. Come in toward it until the fuse has passed."),
  },
  terrible_old_man: {
    oldman_bottle: own('projectile', { windup: 42, bolts: { speed: 10, lob: true } }, 'He lobs a bottle at where you stand. Move as it leaves his hand.'),
    oldman_cutlass: own('combo', { arc: [90, -90], follow: 'oldman_cutlass_2' }, 'As if by many cutlasses: three wide cuts, the last the heaviest. Guard two; roll the third.'),
    oldman_cutlass_2: link('combo_2', { windup: 12, arc: [-90, 90], follow: 'oldman_cutlass_3' }),
    oldman_cutlass_3: link('combo_3', { windup: 24, arc: [120, -120], reach: 1.4, radius: 0.6, lunge: 0.8 }),
    oldman_pendulums: own('projectile_fan', { windup: 48, bolts: { count: 3, spread: 36, speed: 8, radius: 0.36 } }, 'The pendulums swing out of the bottles, three, slow and heavy. Step between them.'),
    oldman_fog: own('teleport', { windup: 30, follow: 'oldman_cutlass' }, 'He is out of the fog behind you, and the cutlasses with him. Turn, and guard.'),
    oldman_shipmates: own('eruption', { windup: 34, marks: { count: 3, ring: [1.6, 2.6], delay: 50, radius: 1.6 } }, 'His shipmates rise where they are marked about you. Leave the marks before they stand.'),
  },
  medusa_gorgon: {
    gorgon_coil: own('grab', { windup: 30, reach: 2, arc: [30, -30] }, 'Her hair coils out far to take hold. Roll back out of its reach, not aside.'),
    gorgon_glance: own('gaze', { windup: 22, active: 16 }, 'A glance, quick, and the mind stiffens. Break her sight at once.'),
    gorgon_strike: own('lunge', { windup: 22, lunge: 4.8, follow: 'gorgon_strike_2' }, 'The serpents strike twice, the second further. Roll the first, and keep rolling.'),
    gorgon_strike_2: link('lunge', { windup: 14, active: 8, lunge: 2.4, power: 1.3 }),
    gorgon_dance: own('combo', { windup: 24, power: 1, arc: [180, -180], follow: 'gorgon_dance_2' }, 'She dances round once and lunges out of it. Guard the turn; roll the lunge.'),
    gorgon_dance_2: link('combo_3', { windup: 22, lunge: 2 }),
    gorgon_tresses: own('tentacle_burst', { windup: 30, arc: [150, -150], reach: 2.6 }, 'The tresses sweep all about her, and far. Be beyond them, or roll through.'),
    gorgon_portrait: own('sweep_beam', { windup: 40, sweep: { arc: [50, -50], length: 12, width: 0.8 } }, "The portrait's gaze sweeps a short arc. Get behind where it began, or roll through."),
  },
  voice_in_the_tomb: {
    tomb_voice: own('roar', { windup: 30, active: 20, range: [0, 10], sanity: 0.9 }, 'The voice from the tomb takes the mind. Steady yourself, and do not linger near it.'),
    tomb_hand: own('grab', { windup: 40, reach: 1.6 }, 'Something reaches up out of the tomb, slowly. Roll back from it; no guard holds it.'),
  },
} as const satisfies OwnTable;
