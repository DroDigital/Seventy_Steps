/**
 * The own blows of the horrors of the first hours (2026-11-24; data/bossMoveKit.ts): the university and Arkham, the thirteen of
 * data/bossPunish.ts's first band, the Voice in the Tomb, and the one ally whose blow is its own (the Brother of Light). Each is its tale's: Muñoz's cold hands and his rooms' cold, the Alchemist's vials
 * and torch, the Outsider's lurch, Brown Jenkin's gnawing, the knocking and clawing of Ephraim in Asenath's body, the Colour's shaft and its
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
    charles_curse: own('roar', { windup: 40, active: 24, range: [0, 12], from: 'mouth' }, "He speaks his father's curse, and it reaches the mind. Steady yourself as he begins, or put stone between you."), // "May ne'er a noble of thy murd'rous line / Survive to reach a greater age than thine!"
  },
  the_outsider: {
    outsider_rake: own('sweep', { windup: 20, arc: [40, -110], reach: 1.4 }, 'It rakes across from one side only, and far round. Step back out of it, or roll through.'),
    outsider_clutch: own('grab', { windup: 32, reach: 0.9, lunge: 1.5 }, 'It lurches as it grabs, and covers ground doing it. Roll away early, and further than you think.'),
    outsider_shriek: own('roar', { windup: 20, active: 24, range: [0, 9] }, "The revellers' shriek, as they saw it, takes the mind. Put stone between you, and steady yourself after."),
    outsider_topple: own('delayed_slam', { windup: 48, arc: [30, -30], reach: 1.7 }, 'It topples onto you after a long, swaying breath. Do not roll early: roll as it falls.'),
    outsider_maul: own('combo', { windup: 18, arc: [70, -50], follow: 'outsider_maul_2' }, 'It claws twice and lurches in. Guard the claws, and roll the lurch.'),
    outsider_maul_2: link('combo_2', { windup: 12, arc: [-60, 70], follow: 'outsider_lurch' }),
    outsider_lurch: link('lunge', { windup: 28, active: 8, lunge: 2.4 }),
    outsider_stumble: own('charge', { windup: 24, active: 28, lunge: 6, range: [4, 9] }, 'It stumbles across the hall at you, short and sudden. Step aside as it comes, not before.'), // (2026-12-04: 6 m over 28 frames, about 10 m/s; 14 was 18 m/s, past any body without wings)
  },
  brown_jenkin: { // (2026-12-05, decided: its tale's, at a good-sized rat's size, docs/CREATURE_REVIEWS.md §5; its heights are of a body 0.16 m tall)
    jenkin_nip: own('bite', { reach: 0.45, radius: 0.22, lunge: 1, by: 'jaw', from: 'mouth' }, 'Quick and low, it nips and darts back. Block it, or be a step further off than it likes.'), // "he felt something bite at his ankle"
    jenkin_gnaw: own('combo', { windup: 18, power: 0.7, arc: [15, -15], reach: 0.5, radius: 0.3, height: 1, lunge: 0.5, follow: 'jenkin_gnaw_2', by: 'jaw', from: 'mouth' }, 'It gnaws in three quick bites, then goes for the heart. Guard the bites; roll the last.'),
    jenkin_gnaw_2: link('combo_2', { windup: 12, power: 0.7, arc: [-15, 15], reach: 0.5, radius: 0.3, height: 1, follow: 'jenkin_gnaw_3', by: 'jaw', from: 'mouth' }),
    jenkin_gnaw_3: link('combo_2', { windup: 12, power: 0.7, arc: [10, -10], reach: 0.5, radius: 0.3, height: 1, follow: 'jenkin_heart', by: 'jaw', from: 'mouth' }),
    jenkin_heart: link('combo_3', { windup: 26, reach: 0.6, radius: 0.4, height: 7.2, lunge: 1.2, by: 'jaw', from: 'mouth' }), // (2026-12-05: at the heart's height, 1.15 m, not the ankle's: "something had eaten his heart out")
    jenkin_hands: own('grab', { windup: 22, reach: 0.6, radius: 0.4, height: 4, power: 1.2, by: 'fore', from: 'mouth' }, 'Its small hands are human, and quick. Roll the moment it reaches; a guard will not hold them.'), // it "ran up the dreamer's clothing ... biting him sharply in the wrist"
    jenkin_scurry: own('lunge', { windup: 20, active: 32, lunge: 5.5, reach: 0.4, radius: 0.3, height: 1, by: 'body', from: 'mouth' }, 'It scurries in along the floor from afar. Roll as it comes off the wall, and be behind it.'), // (2026-12-05: 5.5 m in 38 frames, under 9 m/s; it was 24, past any rat) "pop out of the rat-hole in the corner and patter toward him"
  },
  ephraim_waite: { // (2026-12-07, decided: Asenath's body, docs/CREATURE_REVIEWS.md §13: the two bolts, which the tale does not give, are the storm she
    // professed to raise, at the first's weight in both phases; the knock is knuckles and then nails, the tale's "knocking—clawing", not Edward's signal)
    ephraim_stare: own('gaze', { windup: 26, active: 30, sanity: 0.6, by: 'head' }, "Asenath's eyes look out of him, and they take hold of the mind. Break their sight, behind anything."),
    ephraim_storm: own('thunderfall', { windup: 38, marks: { count: 5, ring: [0, 7], stagger: 8 }, by: 'handR' }, 'She raises her right hand, and the storm comes in at the windows. Leave each mark on the floor as it flares.'), // "She professed to be able to raise thunderstorms"
    ephraim_hold: own('grab', { windup: 26, reach: 1.4, lunge: 1, by: 'handR' }, 'The hand on your shoulder is his, and it is not. Roll away the moment he reaches.'),
    ephraim_knock: own('combo', { windup: 18, power: 0.55, arc: [20, -20], follow: 'ephraim_knock_2', by: 'handR' }, 'Three knocks of her knuckles, a pause, then her nails twice. Guard the knocks; roll the claws that follow.'),
    ephraim_knock_2: link('combo_2', { windup: 23, power: 0.55, arc: [-20, 20], follow: 'ephraim_knock_3', by: 'handL' }),
    ephraim_knock_3: link('combo_2', { windup: 23, power: 0.55, arc: [20, -20], recovery: 24, follow: 'ephraim_knock_4', by: 'handR' }), // (2026-12-25, the rebalance: both windups 12, paced to 18, to 23. A knock came before a roll out of the last was over: nobody could roll them both)
    ephraim_knock_4: link('combo_2', { windup: 24, power: 0.55, arc: [0, 0], reach: 1.5, follow: 'ephraim_knock_5', by: 'handL' }), // the nails: "it's tugging—from beyond—knocking—clawing" (2026-12-25, eased after it was played: power 0.7 to 0.55, what catches a dodge weighs less)
    ephraim_knock_5: link('combo_3', { power: 0.55, timed: 1.5, windup: 32, radius: 0.9, lunge: 1, by: 'handR' }), // (2026-12-25, the rebalance: windup 14, paced to 26, to 32; radius 0.8 to 0.9, the hand spread) (2026-12-25, eased after it was played: power 1.5 to 0.55, what catches a dodge weighs less)
    ephraim_drawn: own('vortex', { windup: 28, active: 48, pull: { speed: 2.4, range: 10 }, follow: 'ephraim_drawn_out', by: 'handR' }, 'The soul is drawn out of the body toward him. Run out of the pull, then roll as it breaks.'), // "certain motions of her right hand"
    ephraim_drawn_out: link('vortex_burst', { windup: 10, radius: 3.4, by: 'chest' }), // "through the whole body there passed a shivering motion"
  },
  colour_out_of_space: { // (2026-12-06, decided: docs/CREATURE_REVIEWS.md §7: the shaft stands at the well and sweeps from there, and no longer falls on the investigator; the globules are cut, their weight to the column; it draws toward the well. `heart`: done from the fight's heart, the well's mouth)
    colour_shaft: own('sweep_beam', { windup: 48, active: 72, recovery: 12, power: 1.4, poise: 1, range: [5, 22], sweep: { arc: [180, -180], length: 14, heart: true }, follow: 'colour_shaft_2', by: 'column' }, 'The shaft of colour stands up out of the well and sweeps the yard round, then back. Roll aside a breath early.'), // "shoot up from the black pit like a softened ray from a searchlight"
    colour_shaft_2: link('sweep_beam', { windup: 30, active: 72, power: 0.7, poise: 1, sweep: { arc: [-180, 180], length: 14, heart: true }, by: 'column' }),
    colour_well: own('pool', { windup: 36, pool: { radius: 2.3, life: 360, power: 0.15 }, by: 'stream', from: 'wisp' }, // (2026-11-29: 0.25; with the bloom, half of what this early fight cost) "dull reflections in the little ground pools where the water had been emptied"
      'The ground under you goes grey and wrong. Step off it, and stay off it: it lingers.'),
    colour_bloom: own('aoe_ring', { windup: 42, radius: 3.6, power: 0.9, by: 'column', from: 'heart' }, // (2026-11-29: the library's 1.3) "the column of unknown colour flared suddenly stronger"
      'It blooms outward in a ring of colour. Be beyond it, or roll as it swells.'),
    colour_blight: own('toxic_cloud', { windup: 40, cloud: { count: 3, radius: 2.4, drift: 0.9, life: 240 }, by: 'stream', from: 'wisp' }, 'A piece of the colour comes away and drifts after you, cold and wet, and it burns. Keep ahead of it; it is slow.'), // "a detached piece of the phosphorescence appeared to stir furtively in the yard"; "cold an' wet, but it burns" (the dust does not drift: "which no wind seemed ever to blow about")
    colour_flicker: own('teleport', { windup: 22, follow: 'colour_flare' }, 'It flickers to your side and flares. Roll out of it as it brightens.'), // attic, kitchen, then "a sort of liquid splash" in the well: it is in one place and then another
    colour_flare: link('aoe_ring', { windup: 26, radius: 2.4, power: 1, by: 'column', from: 'heart' }),
    colour_column: own('sweep_beam', { windup: 50, active: 50, sweep: { arc: [90, -90], length: 14, arms: 2 }, by: 'arms', from: 'heart' }, 'Two arms of the column sweep at once, opposite. Roll through the near one as it passes.'), // "began to weave itself into fantastic suggestions of shape"; "feeling, lapping, reaching"
    colour_draw: own('vortex', { windup: 36, active: 60, range: [0, 16], pull: { speed: 2.75, range: 8, heart: true, rim: 3.75 }, follow: 'colour_shaft', by: 'column' }, 'It draws you toward the well, and the shaft comes up out of it after. Run against the pull, and be ready to roll.'), // "can't git away . . . draws ye"
  },
  keziah_mason: { // (2026-12-05, decided: her blows are her tale's acts, docs/CREATURE_REVIEWS.md §5: she throws nothing)
    keziah_step: own('teleport', { windup: 22, follow: 'keziah_knife' }, 'She steps out of an angle with the knife. Turn as she goes, and guard the cut.'), // "always appeared out of thin air near the corner where the downward slant met the inward slant"
    keziah_knife: own('sweep', { windup: 18, arc: [90, -30], reach: 1.2, by: 'handR', from: 'knife' }, 'The knife comes from the side she steps out on. Guard it, or roll toward the bowl in her other hand.'), // "a gleaming, grotesque-hafted knife in her right hand"
    keziah_rite: own('delayed_slam', { windup: 48, reach: 1, radius: 0.6, height: 0.7, power: 1.3, poise: 1.6, range: [0, 2], by: 'handR', from: 'knife' }, 'She raises the knife of the rite as high as her arm will reach. Roll as it comes down, not before.'), // "raised the huge, grotesque knife ... as high as her right hand could reach"
    keziah_throttle: own('grab', { windup: 36, reach: 0.9, height: 0.9, lunge: 1.2, power: 1, by: 'hands' }, "Her claws lock on your throat, and her strength is not an old woman's. A guard will not hold her: roll."), // "those murderous claws had locked themselves tightly around his own throat ... Her strength was altogether superhuman"
    keziah_arms: own('vortex', { windup: 30, active: 48, rest: 240, range: [3, 8], pull: { speed: 3, range: 8 }, follow: 'keziah_throttle', by: 'arms' }, 'She crosses her arms, and you are drawn along their angle to her. Fight the pull, and roll as she reaches.'), // "dragged himself forward along a course determined by the angle of the old woman's arms"
    keziah_yank: own('grab', { windup: 26, reach: 1, radius: 0.6, height: 0.85, arc: [40, -40], power: 0.4, poise: 2, push: 4.2, range: [0, 2], by: 'hands' }, 'She seizes you by the shoulders and flings you into empty space. Roll from her hands, or come back in when you land.'), // "seized Gilman by the shoulders, yanking him out of bed and into empty space"
    keziah_eye: own('gaze', { windup: 34, active: 16, sanity: 0.6, by: 'head', from: 'brow' }, "The witch's look is short and sharp. Break her sight before it takes hold."), // "the evil, sardonic, and seemingly unmotivated stare of the beldame"
    keziah_croak: own('roar', { windup: 46, active: 30, range: [0, 10], from: 'mouth' }, 'She croaks her ritual, and the words reach the mind. Steady yourself as she begins, or put a wall between you.'), // "a croaking voice that persuaded and threatened"; "intoning some croaking ritual"
  },
  the_hound: {
    hound_snap: own('bite', { windup: 20, power: 0.7, follow: 'hound_snap_2', by: 'jaw' }, 'It snaps twice, the second quicker than the first. Guard both, or step back from the first.'),
    hound_snap_2: link('bite', { windup: 12, power: 0.6, lunge: 1, by: 'jaw' }),
    hound_pounce: own('lunge', { windup: 24, lunge: 6, follow: 'hound_worry', by: 'fore' }, 'It pounces from far off and worries what it lands on. Roll as it leaves the ground, and keep rolling.'),
    hound_worry: link('bite', { windup: 14, active: 10, arc: [40, -40], power: 0.7, by: 'jaw' }),
    hound_wings: own('charge', { windup: 34, lunge: 10, radius: 0.9, height: 0.7, by: 'wings' }, 'It beats its wings and sweeps low and far. Roll aside at the very last.'),
    hound_dive: own('dive', { windup: 56, aloft: [6, 52], lunge: 7, power: 1.3, by: 'fore' }, "Its web-wings whir it up past any blade's reach, and it drops on you. A shot brings it down; else roll as it falls."), // (2026-12-04, asked: "shouldn't the hound ... have at least 1 flying attack": "the stealthy whirring and flapping of those accursed web-wings")
    hound_maul: own('combo', { arc: [60, -60], follow: 'hound_maul_2', by: 'foreR' }, 'Claw, claw, and the jaws. Guard the claws; roll the bite.'),
    hound_maul_2: link('combo_2', { arc: [-60, 60], follow: 'hound_maul_3', by: 'foreL' }),
    hound_maul_3: link('combo_3', { power: 0.9, timed: 1.5, windup: 28, reach: 1.3, radius: 0.6, lunge: 2, by: 'jaw' }), // (2026-12-25, eased after it was played: power 1.5 to 0.9, what catches a dodge weighs less)
    hound_bay: own('roar', { windup: 32, active: 18, range: [0, 18], sanity: 1.2, by: 'head', from: 'mouth' }, 'The baying of a great hound carries far, and takes the mind. Steady yourself; it cannot reach you through it.'),
  },
  the_unnamable: { // (2026-12-06, decided: docs/CREATURE_REVIEWS.md §8, "Decided" 6-7: no tentacles; the lash is the threshing, the boards are falling bricks and plaster, the maw ends in the horns. Every number is as it was: each blow is given the part that does it, and that part alone is seen, as it strikes)
    unnamable_engulf: own('grab', { windup: 30, reach: 1.3, radius: 0.8, by: 'mass' }, 'It has no shape, and its grasp is wide. Roll away early; the guard is nothing to it.'), // "gored or smothered"; "a gelatin—a slime"
    unnamable_lash: own('tentacle_burst', { windup: 26, arc: [180, 0], by: 'hoof' }, 'Its bulk threshes round, a split hoof and claws flung out of it. Roll toward the side they came from.'), // "the print of a split hoof ... the marks of ... apelike claws"; "ploughed and kicked by ... infuriated herds" (the library's name of the blow is kept: its numbers are)
    unnamable_shriek: own('roar', { windup: 18, active: 8, sanity: 1.1, by: 'bulk', from: 'core' }, 'A sudden shriek out of nothing takes the mind. Put a wall between you, and steady yourself after.'), // "a piercing shriek just beside me"
    unnamable_boards: own('eruption', { windup: 32, marks: { pattern: 'rain', count: 5, ring: [0, 4], delay: 46, radius: 1.4, look: 'rubble' }, by: 'bulk', from: 'core' }, 'Its threshing shakes loose bricks and plaster down about you, one after another. Keep moving between them.'), // "there came a hideous crash ... the fall of loose bricks and plaster"
    unnamable_rush: own('charge', { windup: 26, lunge: 9, radius: 1, by: 'mass' }, 'It rushes the length of the room, unseen. Roll aside when the air moves.'), // "a noxious rush of noisome, frigid air"; "a titanic buffet from an unseen entity of titanic size"
    unnamable_maw: own('vortex', { windup: 26, pull: { speed: 3.4, range: 9 }, follow: 'unnamable_maw_shut', by: 'bulk', from: 'core' }, 'It draws you into itself. Run out of the pull, then roll as its horns come.'), // "a vortex of withering, ice-cold wind"
    unnamable_maw_shut: link('vortex_burst', { windup: 6, reach: 2.1, radius: 1.5, height: 1, arc: [45, -45], by: 'horns' }), // (2026-12-06, reshaped, §9: the goring is the horns', before it and across, from its right to its left, as far as the burst reached; no longer all round it) // "the marks of horns on his chest"; "a beast with horns four inches long"
  },
  black_man: { // (2026-12-05, decided: he points, looks, waits and chokes, docs/CREATURE_REVIEWS.md §6: he throws nothing and holds nothing)
    blackman_regard: own('gaze', { windup: 40, active: 24, by: 'head', from: 'brow' }, 'He looks at you a long while, and the mind gives. Break his sight.'), // "bore no trace of expression on his small, regular features"
    blackman_draw: own('vortex', { active: 60, rest: 300, range: [3, 9], pull: { speed: 3, range: 9 }, follow: 'blackman_choke', by: 'armR', from: 'palmR' }, 'He points, and you go where he points. Fight the pull, and roll as his hands come up.'), // "He merely pointed"; "a dark open doorway on the right, to which the black man silently pointed"
    blackman_door: own('teleport', { windup: 26, ahead: true, follow: 'blackman_choke' }, 'He is waiting ahead of you, where you were going. Step back before his hands close.'), // "Ahead was the robed black man"
    blackman_choke: link('grab', { windup: 22, reach: 1.1, height: 0.67, lunge: 0.6, power: 1.3, by: 'hands' }), // "seized and choked by the waiting black man"
    blackman_seize: own('grab', { windup: 34, reach: 1.1, height: 0.67, lunge: 1.6, power: 1.2, range: [0, 2.8], by: 'hands' }, 'His long hands reach for your throat as he steps in. A guard will not hold them: roll.'),
    blackman_strike: own('sweep', { windup: 30, reach: 1.2, radius: 0.5, height: 0.67, arc: [80, -60], power: 1.1, range: [0, 2.4], by: 'handR' }, 'His long arm sweeps across. Guard it, or step back out of his reach.'), // (what a tall man's body plainly can, docs/CREATURE_MODELS.md §3)
    blackman_stride: own('charge', { windup: 30, active: 36, lunge: 6, power: 1.2, range: [4, 9], by: 'hands' }, 'He comes on in long strides, the clicks quickening. Roll aside as he arrives.'), // "there was a clicking whenever he changed position"
  },
  haunter_of_the_dark: {
    // (2026-12-07, decided: docs/CREATURE_REVIEWS.md §15: a blur of denser blackness, two black wings, one three-lobed eye; no talons, and
    // the storm is not its weapon: "Everything depends on lightning". The talons' blow is its blackness coming down over you, the storm's
    // its foetor, at the storm's weight)
    haunter_stoop: own('dive', { lunge: 7, by: 'mass' }, 'It stoops from the dark above. Watch its shadow, and roll as it falls.'), // "shot with meteor-like speed"
    haunter_talon: own('grab', { reach: 1.1, height: 0.9, by: 'mass' }, 'Its blackness comes down over you, its wings closing about you, hot. A guard will not hold it: roll.'), // "a hot, searing blast beat down against him"
    haunter_snuff: own('darkness', { windup: 30, follow: 'haunter_plunge', by: 'wingL' }, 'It puts out the light and drops out of the dark at once. Roll the moment the light dies.'), // "A rising wind blew out most of the candles"
    haunter_plunge: link('dive', { windup: 20, lunge: 3.5, radius: 0.8, power: 0.6, by: 'mass' }),
    haunter_foetor: own('toxic_cloud', { windup: 40, rest: 300, cloud: { count: 1, radius: 2.2, life: 240, drift: 0.5, power: 0.12, over: true, look: 'miasma' }, by: 'mass', from: 'mouth' }, 'Its foetor wells out of it and sinks over the floor. Walk out of it, and keep out until it thins.'), // "an utterly unbearable foetor welled forth from the unseen heights, choking and sickening the trembling watchers" (2026-12-25, eased after it was played: the cloud 0.125 to 0.12, so that all of it still weighs no more than one whole blow)
    haunter_wingbeat: own('wind_push', { windup: 28, arc: [70, -70], push: 4, power: 0.5, by: 'wings' }, 'Its wings drive you back into the dark. Guard, and keep to the light.'), // "the air trembled with a vibration as of flapping wings"
    haunter_eclipse: own('closing_walls', { marks: { radius: 1.6, stagger: 2 }, by: 'mass', from: 'core' }, "The dark runs round the steeple's walls, fast. Come in toward it until the fuse has passed."), // "a great spreading blur of denser blackness"
  },
  terrible_old_man: {
    oldman_tread: own('quake', { windup: 42, power: 0.9, range: [3, 11], wave: { speed: 6.5, width: 0.7, reach: 11 }, by: 'cane' }, 'The tread of many boot-heels runs along the floor at you, unseen. Roll through it as it reaches you.'), // (2026-12-07, Phase 10: the bottle he lobbed, at its weight; "the tread of many cruel boot-heels", a thin ring)
    oldman_cutlass: own('combo', { arc: [90, -90], follow: 'oldman_cutlass_2', by: 'cane' }, 'As if by many cutlasses: three wide cuts, the last the heaviest. Guard two; roll the third.'),
    oldman_cutlass_2: link('combo_2', { windup: 12, arc: [-90, 90], follow: 'oldman_cutlass_3', by: 'cane' }),
    oldman_cutlass_3: link('combo_3', { windup: 24, arc: [120, -120], reach: 1.4, radius: 0.6, lunge: 0.8, by: 'cane' }),
    oldman_pendulums: own('projectile_fan', { windup: 48, bolts: { count: 3, spread: 36, speed: 8, radius: 0.36 }, by: 'handL' }, 'The pendulums swing out of the bottles, three, slow and heavy. Guard them, or roll through as they come.'),
    oldman_fog: own('teleport', { windup: 30, follow: 'oldman_cutlass', by: 'cane' }, 'A soft tapping of the cane behind you, and he is there, and the cutlasses with him. Turn, and guard.'),
    oldman_shipmates: own('eruption', { windup: 34, marks: { count: 3, ring: [1.6, 2.6], delay: 50, radius: 1.6 }, by: 'cane' }, 'He strikes the floor with his cane, and boot-heels come down on the marks about you. Leave them before they fall.'),
  },
  medusa_gorgon: {
    gorgon_coil: own('grab', { windup: 30, reach: 2, arc: [30, -30], by: 'braids', from: 'knotR' }, 'Her hair coils out far to take hold. Roll back out of its reach, not aside.'),
    gorgon_glance: own('gaze', { windup: 22, active: 16, by: 'head', from: 'eyeR' }, 'A glance, quick, and the mind stiffens. Break her sight at once.'),
    gorgon_strike: own('lunge', { windup: 22, lunge: 4.8, follow: 'gorgon_strike_2', by: 'braids', from: 'knotR' }, 'The serpents strike twice, the second further. Roll the first, and keep rolling.'),
    gorgon_strike_2: link('lunge', { windup: 14, active: 8, lunge: 2.4, power: 1.3, by: 'hands', from: 'clawR' }),
    gorgon_dance: own('combo', { windup: 24, power: 1, arc: [180, -180], follow: 'gorgon_dance_2', by: 'tresses' }, 'She dances round once and lunges out of it. Guard the turn; roll the lunge.'),
    gorgon_dance_2: link('combo_3', { windup: 22, lunge: 2, by: 'hands', from: 'clawR' }),
    gorgon_tresses: own('tentacle_burst', { windup: 30, arc: [150, -150], reach: 2.6, by: 'tresses' }, 'The tresses sweep all about her, and far. Be beyond them, or roll through.'),
    gorgon_portrait: own('sweep_beam', { windup: 40, sweep: { arc: [50, -50], length: 12, width: 0.8 }, by: 'braidR', from: 'knotR' }, "Her great braid uncoils and sweeps a short arc. Get behind where it began, or roll through."), // re-staged 2026-12-11 (¶, docs/creature_models/medusa_gorgon.md): her great braid, not the portrait's gaze; numbers kept
  },
  voice_in_the_tomb: {
    tomb_voice: own('roar', { windup: 30, active: 20, range: [0, 10], sanity: 0.9, by: 'tomb', from: 'aperture' }, 'The voice from the tomb takes the mind. Put stone between you, and do not linger near it.'),
    // (2026-12-06, decided, docs/CREATURE_REVIEWS.md §9: nothing reaches up in the tale, and nothing is seen. The hand is replaced by the
    // "effluence of miasmal gases" that "rushed" from the "black aperture", at the hand's weight: the hand's wind-up; one bank, whose seven
    // ticks of 0.18 (35 at its damage) are the grab's 1.4 (36) to one who stands it out; struck from where it will cover, as the hand was from where it reached)
    tomb_gases: own('toxic_cloud', { windup: 40, range: [0, 4], cloud: { count: 1, radius: 2.4, life: 220, power: 0.18, drift: 0.6, over: true, look: 'miasma' }, by: 'gases', from: 'aperture' }, 'Miasmal gases rush up out of the open tomb. Start back from them, and keep out until they thin.'),
  },
  // The Brother of Light ("Beyond the Wall of Sleep"), an ally, never fought (2026-12-06, decided, docs/CREATURE_REVIEWS.md §10: nothing leaves it
  // in the tale, so its thrown bolt is cut and its share goes to the beam, "burning all that impeded his progress": struck from the bolt's nearer
  // bracket, and at the mean of the two blows' wind-up, rest and weight, so its harm beside the investigator is what the two together were)
  algol_light_being: {
    brother_burning: own('beam', { windup: 46, recovery: 39, power: 1.15, poise: 0.75, range: [4, 22], by: 'aura', from: 'heart' }, 'The Brother of Light burns what stands in its way. It is no foe of yours; keep out of the line of its light.'),
  },
} as const satisfies OwnTable;
