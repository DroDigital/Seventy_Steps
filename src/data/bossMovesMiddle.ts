/**
 * The own blows of the waking world's middle horrors (2026-11-24; data/bossMoveKit.ts): Providence, Dunwich, Vermont and the shore,
 * of data/bossPunish.ts's middle band, and the Things in Curwen's Pits. Hutchinson's castle and his step out of the dark, Orne's sword and his
 * conjuring circle, Lilith's embrace and the water under Red Hook, the Shunned House's mould and nitre, Curwen's Formula and salts,
 * Wilbur's feelers, the Dunwich Horror's tread and its cry, the Whisperer's machines, and the eye and rope of Martin's Beach.
 */

import { link, own, type OwnTable } from './bossMoveKit.ts';

export const MIDDLE_MOVES = {
  edward_hutchinson: {
    hutchinson_bolt: own('projectile', { windup: 34, recovery: 12, follow: 'hutchinson_bolt_2', by: 'handR', from: 'palmR' }, 'Two bolts, one on the heels of the other. Step off the line, and stay off it.'),
    hutchinson_bolt_2: link('projectile', { windup: 14, power: 0.6, by: 'handL', from: 'palmL' }),
    hutchinson_bat: own('teleport', { windup: 26, follow: 'hutchinson_fangs', by: 'cloak' }, 'He steps out of the dark beside you, his hand at your throat. Turn and guard, or roll as he comes.'), // re-staged 2026-12-07 (docs/CREATURE_REVIEWS.md §18): no bat, no teeth
    hutchinson_fangs: link('bite', { windup: 16, reach: 1.2, lunge: 1, power: 1.1, by: 'handR', from: 'nailsR' }),
    hutchinson_castle: own('eruption', { windup: 30, marks: { pattern: 'rain', look: 'flame', count: 6, ring: [0, 6], delay: 44 }, by: 'handR' }, 'His castle falls about you in fire and stone. Keep moving between the marks.'),
    hutchinson_fan: own('projectile_fan', { windup: 42, bolts: { count: 4, spread: 30, speed: 12 }, by: 'handR', from: 'palmR' }, 'Four bolts, close together. Guard them, or roll aside.'),
    hutchinson_ray: own('beam', { windup: 60, shot: 26, by: 'handR', from: 'palmR' }, 'He takes long aim. When the line is drawn, roll off it, or guard.'),
    hutchinson_arc: own('sweep_beam', { windup: 44, sweep: { arc: [110, -40], length: 18, width: 0.6 }, by: 'handR', from: 'palmR' }, 'The beam sweeps from his right, far past you. Roll through it toward where it began.'),
  },
  simon_orne: {
    orne_salts: own('projectile', { power: 0.7, bolts: { count: 2, spread: 6, speed: 12, radius: 0.35 }, by: 'handL', from: 'palmL' }, 'Two jars of salts, thrown close together. Step well off their line.'), // (2026-12-25, eased after it was played: power 0.9 to 0.7, what catches a dodge weighs less)
    orne_thrust: own('sweep', { windup: 18, arc: [10, -10], reach: 1.8, radius: 0.55, lunge: 0.8, by: 'sword', from: 'swordTip' }, "A duellist's thrust, straight and far. Guard, or roll in past the point."),
    orne_riposte: own('combo', { windup: 26, arc: [40, -40], follow: 'orne_riposte_2', by: 'sword', from: 'swordTip' }, 'He parries the air, ripostes, and cuts. Guard the riposte; roll the cut.'),
    orne_riposte_2: link('combo_2', { power: 0.5, windup: 12, arc: [0, 0], reach: 1.7, lunge: 1, follow: 'orne_riposte_3', by: 'sword', from: 'swordTip' }), // (2026-12-25, eased after it was played: power 0.8 to 0.5, what catches a dodge weighs less)
    orne_riposte_3: link('combo_3', { windup: 26, arc: [90, -90], reach: 1.4, radius: 0.6, lunge: 0.6, by: 'sword', from: 'swordTip' }),
    orne_fan: own('projectile_fan', { windup: 44, bolts: { count: 5, spread: 36, speed: 12 }, by: 'handL', from: 'palmL' }, 'A handful of his salts flung in a narrow fan, burning as they fly. Guard, or roll through it.'), // re-staged 2026-12-07 (docs/CREATURE_REVIEWS.md §17): salts, not bolts
    orne_vanish: own('teleport', { windup: 28, follow: 'orne_thrust' }, "He steps out of Salem's past at your side and thrusts. Turn and guard, or step back as he lands."),
    orne_circle: own('eruption', { windup: 30, marks: { count: 6, ring: [2.8, 3.2], delay: 44, radius: 1.2 }, by: 'sword', from: 'swordTip' }, 'A conjuring circle is drawn about you, and you are in it. Get out before it burns.'),
    orne_flasks: own('mortar', { bolts: { count: 3, spread: 40 }, pool: { radius: 1.3 }, by: 'handL', from: 'palmL' }, 'Flasks thrown high over any cover. Walk back from where they fall, and keep off the fire after.'),
  },
  lilith: {
    lilith_embrace: own('grab', { windup: 26, reach: 1.6, arc: [60, -60], by: 'hands', from: 'clawR' }, 'Her embrace is wide. Roll back out of it as soon as she opens her arms.'),
    lilith_curse: own('projectile', { windup: 34, power: 0.6, bolts: { speed: 11, radius: 0.5 }, by: 'handR', from: 'palmR' }, 'Her curse comes slow and large. Get well off its line.'), // (2026-12-25, eased after it was played: power 1 to 0.6, what catches a dodge weighs less)
    lilith_talons: own('combo', { power: 0.9, arc: [-80, 60], follow: 'lilith_talons_2', by: 'handL', from: 'clawL' }, 'Talons from one side, then the other, then she tears in. Guard two; roll the third.'),
    lilith_talons_2: link('combo_2', { power: 0.6, arc: [80, -60], follow: 'lilith_tear', by: 'handR', from: 'clawR' }), // (2026-12-25, eased after it was played: power 0.9 to 0.6, what catches a dodge weighs less)
    lilith_tear: link('combo_3', { power: 0.95, timed: 1.5, windup: 30, reach: 1.3, lunge: 2.2, by: 'hands', from: 'clawR' }), // (2026-12-25, eased after it was played: power 1.5 to 0.95, what catches a dodge weighs less)
    lilith_hymn: own('projectile_fan', { windup: 48, power: 0.8, bolts: { count: 7, spread: 100, speed: 10 }, by: 'hands', from: 'palmR' }, '"Gorgo, Mormo, thousand-faced moon": the hymn to her goes out in a fan of seven. Guard them, or roll aside.'), // re-staged 2026-12-08 (docs/CREATURE_REVIEWS.md §19): the hymn sung to her
    lilith_rite: own('procession', { power: 0.95, marks: { rings: 3, count: 8 }, by: 'feet' }, "The rite's rows come out three deep, a gap in each. Find it, and find it again."),
    lilith_waters: own('vortex', { windup: 30, pull: { speed: 3.2, range: 10 }, follow: 'lilith_waters_burst', by: 'hands' }, 'The black water under Red Hook draws you in. Run from it, and roll as it closes.'),
    lilith_waters_burst: link('vortex_burst', { windup: 10, radius: 4, by: 'hands' }),
    lilith_step: own('teleport', { windup: 24, follow: 'lilith_embrace' }, 'She is at your back with her arms open. Roll away the moment she appears.'),
  },
  shunned_house_entity: {
    shunned_mould: own('tentacle_burst', { windup: 34, reach: 2.6, by: 'creep' }, 'The vapour laps out round it, low and far over the floor. Be beyond its reach, or roll through.'), // re-staged 2026-12-07 (docs/CREATURE_REVIEWS.md §20): its vapour, not a mould's tendrils
    shunned_nitre: own('pool', { windup: 34, pool: { radius: 2, life: 360, tick: 36 }, by: 'nitre', from: 'figure' }, 'The nitre spreads under you and burns. Leave it, and keep off it.'),
    shunned_elbow: own('grab', { windup: 32, reach: 1.5, radius: 0.6, by: 'elbow', from: 'knee' }, 'A titan elbow of jelly heaves up through the floor beside it and folds down on you. Roll away as it rises.'), // re-staged 2026-12-07 (docs/CREATURE_REVIEWS.md §20): "the titan elbow", no kneeling shape
    shunned_vapour: own('toxic_cloud', { windup: 48, cloud: { count: 1, radius: 3.6, drift: 0.6, life: 330 }, by: 'vapour', from: 'figure' }, 'One great slow vapour rises from the cellar floor. Walk out of it, and stay ahead of it.'),
    shunned_fungus: own('eruption', { windup: 32, marks: { count: 6, ring: [2, 5], delay: 46 }, by: 'fungi' }, 'The fungus bursts in a ring about you. Leave each mark before it lights.'),
    shunned_tremor: own('quake', { windup: 34, wave: { speed: 6, width: 1.6, reach: 12 }, by: 'elbow' }, 'The cellar floor heaves out from it. Roll through the ripple as it reaches you.'),
  },
  joseph_curwen: {
    curwen_formula: own('projectile', { windup: 44, bolts: { count: 2, spread: 30, radius: 0.26 }, by: 'hands', from: 'fingerR' }, 'Two bolts of the Formula, spread apart. Guard them near him; further off they pass on either side.'),
    curwen_salts: own('mortar', { bolts: { count: 5, spread: 80 }, by: 'handR', from: 'palmR' }, 'Five flasks of acid are thrown high and wide. Walk back while they are in the air, and keep off the burning after.'), // re-staged 2026-12-08 (docs/CREATURE_REVIEWS.md §22): "Acids loth to burne", not his salts
    curwen_pyre: own('conflagration', { windup: 40, marks: { spokes: 4, count: 8, ring: [2.2, 10] }, by: 'feet' }, 'Fire runs out of him in a cross. Stand in a dark quarter until it dies.'),
    curwen_rise: own('teleport', { windup: 28, follow: 'curwen_dust' }, 'He rises from the salts beside you, and they blast out. Roll as he stands.'),
    curwen_dust: link('aoe_ring', { windup: 34, radius: 3.4, power: 0.7 }),
    curwen_fan: own('projectile_fan', { recovery: 10, bolts: { count: 5, spread: 64, speed: 11 }, follow: 'curwen_fan_2', by: 'handR', from: 'fingerR' }, 'Two fans, the second filling the gaps of the first. Guard them both, or roll at each.'),
    curwen_fan_2: link('projectile_fan', { windup: 16, power: 0.35, bolts: { count: 4, spread: 64, speed: 11 }, by: 'handL', from: 'fingerL' }),
    curwen_lance: own('beam', { windup: 48, shot: 22, by: 'handR', from: 'fingerR' }, 'The lance of the Formula strikes where you stood. Guard, or roll as it is spoken.'),
    curwen_vaults: own('cave_in', { marks: { count: 4, radius: 1.2 }, by: 'feet' }, 'The vaults come down about the pillars nearest you. Step out into the open.'),
    curwen_echo: own('rebound', { windup: 40, bolts: { count: 2, speed: 11 }, by: 'handR', from: 'fingerR' }, 'Two bolts off the catacomb walls. Guard, or roll as they come back.'),
    curwen_invocation: own('roar', { windup: 30, active: 16, range: [0, 14], by: 'head', from: 'mouth' }, "\"Y'AI 'NG'NGAH\": the invocation takes the mind. Put stone between you, and strike when it ends."),
    curwen_scythe: own('sweep_beam', { windup: 50, sweep: { arc: [70, -70], arms: 2 }, by: 'hands', from: 'palmR' }, 'Two beams sweep at once, back to back. Roll through the near one.'),
  },
  curwen_pit_thing: {
    pit_reach: own('grab', { windup: 36, reach: 1.8, by: 'limbLong', from: 'tipLong' }, 'Something in the pit reaches up a long way. Stand back from the rim.'),
    pit_thrash: own('tentacle_burst', { windup: 28, arc: [100, -100], reach: 2.4, by: 'limbHand' }, "It thrashes about the pit's mouth. Be beyond its reach."),
    pit_leap: own('aoe_ring', { windup: 46, active: 5, recovery: 46, power: 1.1, radius: 2.9, by: 'trunk' }, 'It leaps up its well and falls back across the brick with all its weight. Roll as it comes down, then strike.'), // (2027-01-02: "leaping clumsily and frantically up and down", "slippery thumping"; its reach had been its only other blow, and that is rare now)
  },
  wilbur_whateley: {
    wilbur_words: own('projectile', { windup: 42, bolts: { count: 2, spread: 20, speed: 11 }, by: 'handL', from: 'book' }, 'Two words of the book, spread apart. Guard them near him; further off they pass on either side.'),
    wilbur_hands: own('grab', { arc: [45, -75], reach: 1.3, by: 'hands', from: 'clawR' }, 'His long hands reach from under the coat. Roll away; no guard holds them.'),
    wilbur_sabbat: own('thunderfall', { marks: { count: 4, ring: [0, 6], stagger: 12 }, by: 'hands' }, 'Thunder falls on Sentinel Hill, slow and heavy. Leave each mark as it flares.'),
    wilbur_feelers: own('tentacle_burst', { windup: 22, recovery: 10, arc: [90, -90], reach: 2, power: 0.8, follow: 'wilbur_feelers_2', by: 'feelers', from: 'tip4' }, 'The feelers under his clothes lash out, and back. Roll through the first, and again.'),
    wilbur_feelers_2: link('tentacle_burst', { windup: 12, arc: [-90, 90], reach: 2, power: 0.8, by: 'feelers', from: 'tip4' }),
    wilbur_bleat: own('roar', { windup: 20, active: 14, by: 'head', from: 'mouth' }, 'A resonant roar out of organs not wholly human takes the mind. Put stone between you, and steady yourself after.'), // re-staged 2026-12-12 (¶, docs/creature_models/wilbur_whateley.md): the tale's inhuman sound organs, not a goat's cry; numbers kept
    wilbur_draw: own('vortex', { active: 50, pull: { speed: 3.2, range: 11 }, follow: 'wilbur_draw_burst', by: 'feelers', from: 'tip4' }, 'He draws you in toward the feelers. Run from the pull, then roll as it breaks.'),
    wilbur_draw_burst: link('vortex_burst', { radius: 3.8, by: 'feelers' }),
  },
  dunwich_horror: {
    // (2026-12-12, Phase 11b, its model, docs/creature_models/dunwich_horror.md: each blow's performer and origin named; ¶ marks a change)
    dunwich_ropes: own('tentacle_burst', { windup: 28, arc: [120, -90], reach: 2.4, by: 'trunks' }, 'Ropy tentacles sweep from one side, far round. Guard, or roll as they reach you.'), // ¶ re-staged: the trunks along its flanks lash out one after another round it, drawn out as jelly; numbers kept
    dunwich_tread: own('slam', { windup: 34, recovery: 14, power: 0.6, radius: 1, follow: 'dunwich_tread_2', by: 'legs' }, 'It treads twice where you stand, prints as big as barrels. Roll the first, then the second.'),
    dunwich_tread_2: link('slam', { windup: 24, reach: 1.8, power: 0.5, timed: 1.2, by: 'legs' }), // (2026-12-25, eased after it was played: power 1.2 to 0.5, what catches a dodge weighs less)
    dunwich_crash: own('charge', { windup: 36, lunge: 7, radius: 1, by: 'body' }, 'It crashes through the trees at you. Guard, or roll through it as it reaches you.'),
    dunwich_furrow: own('quake', { wave: { speed: 7, width: 1, reach: 13 }, by: 'legs' }, 'The ground ploughs up in a ring from it. Roll through it as it reaches you.'),
    dunwich_cry: own('roar', { windup: 26, active: 14, range: [0, 14], by: 'face', from: 'mouth' }, '"Father! Father! Yog-Sothoth!": the cry takes the mind. Put stone between you, and steady yourself after.'),
    dunwich_rush: own('wind_push', { arc: [40, -40], push: 4, by: 'trunks' }, 'A rush of air from something unseen shoves you back. Guard it.'), // ¶ re-staged: not the tidal wave of its unmaking, but its bulk heaved at you, the maws blowing ("a sort of muffled swishing or lapping sound"); numbers kept
    dunwich_foetor: own('toxic_cloud', { windup: 40, cloud: { count: 3, radius: 2.4, drift: 0.6, look: 'miasma' }, by: 'trunks', from: 'mawL0' }, 'An indescribable, choking stench rolls off the hill from it. Keep out of the banks until they thin.'), // ¶ replaces dunwich_thunder (the bolt from the zenith was what unmade it, not its weapon): the kit's toxic_cloud at the thunder's weight, in three smaller banks that roll slowly (the kit's two, by the shape test: no library blow renamed; their ground the two's)
    dunwich_suck: own('grab', { power: 0.7, pull: { speed: 2.5, range: 4 }, by: 'trunks' }, 'A round mouth on its flank fastens on you to suck. No guard holds it: roll clear.'), // ¶ replaces dunwich_tendrils (invented: nothing of it rises from the ground in the tale): "sucked most dry o' blood, with sores on 'em", the kit's grab at the tendrils' power, the mouth drawing you in as it fastens (its pull: no library blow renamed)
  },
  whisperer: {
    whisperer_buzz: own('gaze', { windup: 26, active: 28, sanity: 0.55, range: [0, 26], by: 'head', from: 'mouth' }, 'The buzzing voice holds the mind while it speaks. Get behind stone until it falls silent.'),
    whisperer_needle: own('projectile', { windup: 46, bolts: { radius: 0.22, at: [-0.19, 0.93, -0.11], reach: [0.02, -0.13, 0.62] }, by: 'hands', from: 'fingerR' }, 'A pulse of its humming runs out where its hand points. Step off the line.'), // ¶ re-staged (2026-12-14, Phase 12): the right hand rises from the lap and points, the tale's one gesture; numbers kept
    whisperer_scan: own('sweep_beam', { windup: 44, active: 54, sweep: { arc: [90, -90], length: 16, width: 0.5 }, by: 'table', from: 'lens' }, 'The machine with the two glass lenses turns to one side, then sweeps the whole room. Roll through it as it passes.'), // ¶ re-staged, overturned (2026-12-14, Phase 12): the lens machine on the side table, not its head; numbers kept
    whisperer_cylinders: own('projectile_fan', { windup: 50, bolts: { count: 3, spread: 24, speed: 9, radius: 0.4, at: [-0.71, 0.75, 0.11] }, by: 'table', from: 'speech' }, 'The machine on the table speaks three slow words, loud and lifeless, across the room. Guard them, or roll aside.'), // ¶ re-staged (2026-12-14, Phase 12): the speech machine's voice, "loud, metallic, lifeless"; numbers kept
    whisperer_odour: own('toxic_cloud', { windup: 40, rest: 300, cloud: { count: 1, radius: 2.6, life: 240, drift: 0.35, power: 0.125, over: true, look: 'miasma' }, by: 'body', from: 'seat' }, 'Its queer odour hangs low about the chair, strongest where it sits, and creeps after you. Walk out of it; it is slow.'), // ¶ replaces whisperer_wires (Phase 12, decided 10: the tale's instruments have cords but strike nothing; its odour is "strongest where he sat"): the kit's toxic_cloud at the wires' weight, one faint bank rising about the chair and creeping slowly, near the Haunter's foetor (its numbers set by the balance audit: docs/DECISIONS.md, 2026-12-14); it thins when its horror falls (systems/clouds.ts)
    // (2026-12-19, the rework) the Mi-Go's own, struck from the air once it has left the chair: it hangs low and brings its nippers down
    whisperer_shear: own('sweep', { windup: 28, recovery: 30, arc: [75, -45], reach: 1.9, radius: 0.6, height: 0.9, lunge: 1.4, by: 'nipperR', from: 'nipperR' }, 'It cocks one great nipper wide and swings low to shear it across you. Guard it, or roll in under the wing.'), // "a pair of saw-toothed nippers"
    whisperer_seize: own('grab', { windup: 38, recovery: 46, reach: 1.5, radius: 0.7, height: 0.9, lunge: 1.8, by: 'nippers', from: 'nipperL' }, 'Both nippers spread wide and it drops on you to bear you off, as it bore off Akeley. No guard holds them: roll.'), // "carried off"
    whisperer_stoop: own('dive', { windup: 44, lunge: 6.5, radius: 1.2, height: 0.5, by: 'nippers', from: 'nipperL' }, 'It climbs on its wings, hangs a breath and falls on you, nippers first. Watch it gather, and roll as it comes down.'), // "their wings ... clumsy, powerful"
  },
  martins_beach_horror: {
    // (2026-12-07, decided: the young's kind grown, a gilled fish seen from its forelegs up, docs/CREATURE_REVIEWS.md §14: it has no coils, so their
    // sweep is its head and fore-body swung round through the shallows, at the same numbers)
    martin_eye: own('gaze', { windup: 36, active: 36, sanity: 0.45, by: 'head', from: 'eye' }, 'The great eye holds you, long. Break its sight before your mind is its.'),
    martin_rope: own('grab', { windup: 32, reach: 2.6, arc: [15, -15], by: 'rope', from: 'mouth' }, 'The rope that would not be let go reaches very far, straight at you. No guard holds it: roll as it comes.'),
    martin_sweep: own('tentacle_burst', { windup: 32, arc: [160, -40], by: 'head' }, 'Its head and fore-body swing round through the shallows from one side. Guard, or step back out of it.'),
    martin_undertow: own('vortex', { windup: 30, active: 60, pull: { speed: 3.6, range: 14 }, follow: 'martin_undertow_burst', by: 'trunk' }, 'The undertow draws you to it. Run against it, and roll as it breaks.'),
    martin_undertow_burst: link('vortex_burst', { windup: 20, radius: 4.8, by: 'trunk' }),
    martin_spray: own('wind_push', { windup: 32, arc: [80, -80], reach: 3, push: 3, by: 'head' }, 'Storm spray drives you back. Guard, and wait it out.'), // the squall of "a cloudburst whose drenching violence", driven before it
    martin_breaker: own('tidal_surge', { wave: { speed: 8, width: 1.8, lane: { half: 5.5, push: 3.5 } }, by: 'head' }, 'A breaker runs down the lane at you. Roll into it as it comes; no guard holds it.'),
  },
} as const satisfies OwnTable;
