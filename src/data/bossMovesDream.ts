/**
 * The own blows of the middle band's sea gods, dreamers and greater horrors (2026-11-24; data/bossMoveKit.ts): Father Dagon's monolith
 * weight and his tide, Mother Hydra's heads and the depths of Y'ha-nthlei (the two fight as one, and share no blow), Hypnos's crown of
 * stars and the hours, the Colossus's paw and its sands, the High Priest's flute, silk and lamp, the Elder Shoggoth's pseudopods and its
 * train down the tunnel, and the Polyp Swarm's wind.
 */

import { link, own, type OwnTable } from './bossMoveKit.ts';

export const DREAM_MOVES = {
  father_dagon: {
    dagon_monolith: own('slam', { power: 1.3, windup: 36, radius: 1, by: 'arms', from: 'palmR' }, 'He brings his whole weight down. The blow lands late: roll aside as it falls.'), // (2026-12-25, eased after it was played: power 1.6 to 1.3, what catches a dodge weighs less)
    dagon_arms: own('sweep', { windup: 26, arc: [110, -110], reach: 1.5, by: 'arms', from: 'palmR' }, 'He flings both scaled arms wide about him. Roll in toward him, through them.'), // "it flung its gigantic scaly arms" ("Dagon")
    dagon_wake: own('wind_push', { windup: 32, arc: [40, -40], reach: 3, push: 4, by: 'handR', from: 'webR' }, 'His webbed hand sweeps the flood at you, far out. Guard it, and come back in.'), // the hand's sweep is its cause: one webbed hand through the flood, far out
    dagon_tide: own('tidal_surge', { power: 0.6, windup: 56, wave: { speed: 6.5, width: 2.4, lane: { half: 7.5, push: 3.5 } }, by: 'chest', from: 'chest' }, 'He rears up and falls into the flood. Roll into the wave as it reaches you; no guard holds it.'), // the fall of his bulk is its cause (2026-12-25, eased after it was played: power 1.15 to 0.6, what catches a dodge weighs less)
    dagon_bellow: own('roar', { windup: 34, active: 16, range: [0, 14], by: 'jaw', from: 'mouth' }, 'He bows his head and gives out measured sounds that take the mind. Steady yourself.'), // "it bowed its hideous head and gave vent to certain measured sounds"
    dagon_wade: own('charge', { windup: 40, lunge: 6, radius: 1.2, by: 'arms', from: 'chest' }, 'He gathers low in the water, then darts at you, hard to stop. Guard, or roll through him as he comes.'), // "darted like a stupendous monster of nightmares to the monolith"
    dagon_breach: own('aoe_ring', { windup: 48, radius: 3.4, by: 'chest', from: 'chest' }, 'He heaves up out of the water in a ring of spray. Be beyond it, or roll as it breaks.'),
  },
  mother_hydra: { // (2026-12-07: a Deep One's body at her size, docs/CREATURE_REVIEWS.md §12; what the tale leaves unsaid may be invented where it fits, the author) (2026-12-20, her rework: a sea matron on eight tendrils, her blows and their numbers kept; docs/creature_models/mother_hydra.md)
    hydra_clasp: own('grab', { power: 1.7, windup: 34, reach: 1.5, radius: 0.7, by: 'hands' }, 'Her clasp is wide and slow. Roll away from it early.'), // "their long paws were webbed" (2026-12-25, eased after it was played: power 1.4 to 1.7, what a dodge leaves behind weighs more)
    hydra_hop: own('dive', { windup: 46, active: 8, reach: 0, radius: 1.1, arc: [180, -180], lunge: 2.2, power: 1.1, by: 'stalks' }, 'She leaps, and the ground shakes where she lands. Be clear of her landing, or roll as she comes down.'), // "They hopped irregularly"; "the ground almost shaking with their alien-rhythmed footfalls" (in the brine's place, no pool)
    hydra_paws: own('tentacle_burst', { recovery: 10, arc: [100, -100], radius: 0.58, power: 0.6, follow: 'hydra_paws_2', by: 'handR' }, 'Her long webbed arms sweep, one across and then the other back. Roll through the first sweep, and again.'), // "flailing arms" (they were her heads)
    hydra_paws_2: link('tentacle_burst', { windup: 16, arc: [-100, 100], radius: 0.58, power: 0.45, by: 'handL' }), // (2026-12-25, the rebalance: her arms 0.7 broad, and a sweep lay 31 to 34 frames on whoever stood before her, where a roll is safe for 22; now a roll into it passes) (2026-12-25, eased after it was played: power 0.6 to 0.45, what catches a dodge weighs less)
    hydra_spawn: own('tentacle_rise', { power: 0.35, marks: { look: 'arms', seek: { speed: 4, lock: 28 } }, by: 'jaw', from: 'mouth' }, 'Three of her spawn creep after your feet, then stop. Roll the moment they stop.'), // her call brings them: "bobbing heads and flailing arms" in the water, no bodies (2026-12-25, eased after it was played: power 0.7 to 0.35, what catches a dodge weighs less)
    hydra_spit: own('spit', { windup: 36, bolts: { count: 2, spread: 24 }, by: 'jaw', from: 'mouth' }, 'She spits two at once, high. Walk back once they are in the air, and keep off the pools.'), // sea-water from her wide mouth (invented, fitting: the tale gives her nothing)
    hydra_depths: own('vortex', { windup: 28, pull: { speed: 3, range: 11 }, follow: 'hydra_depths_burst', by: 'chest' }, "The depths of Y'ha-nthlei draw you in. Run from the pull, and roll as it breaks."), // she goes under and the water goes down after her
    hydra_depths_burst: link('vortex_burst', { windup: 16, radius: 3.8, by: 'hands' }), // her rising, the arms flung up and out
    hydra_eels: own('bite', { windup: 34, active: 6, recovery: 8, power: 0.7, reach: 1.15, radius: 0.5, lunge: 0, range: [0, 2.6], follow: 'hydra_eels_2', by: 'maw0' }, 'Her eels bite twice: out before her, then down at her feet. Guard them both, or roll for each.'), // (2026-12-20, her rework; the author: "do the eels attack at all ?", and yes to a blow of their own) the necks of her second phase bite: reared over her, then thrown down at the floor before her as she comes down on her claws
    hydra_eels_2: link('bite', { windup: 18, active: 6, recovery: 34, power: 0.35, reach: 0.65, radius: 0.62, lunge: 0, by: 'maw2' }), // the longer lower pair, as she heaves herself up: down at her feet to either side, on whoever rolled in under her (they cannot come forward past her own shoulders while she is bowed) (2026-12-25, eased after it was played: power 0.6 to 0.35, what catches a dodge weighs less)
  },
  // (2026-12-22, Phase 16c, recalibrated) His drift, his shaft, its turn and the abyss come at any distance under their longest: they began 3 to 6 m off, so one who stood against him met little but his eyes
  hypnos: {
    hypnos_eyes: own('gaze', { windup: 28, active: 22, by: 'head', from: 'eyes' }, 'The eyes of the sleeper hold yours. Break their sight.'),
    hypnos_drift: own('teleport', { windup: 26, range: [0, 30], follow: 'hypnos_poppy', by: 'body' }, 'He drifts to your side and the air blooms with sleep. Roll out as it blooms.'),
    hypnos_poppy: link('aoe_ring', { windup: 18, radius: 2.4, power: 0.8, by: 'crown', from: 'crown' }),
    hypnos_slumber: own('dream_cloud', { cloud: { radius: 2.6, life: 300, drift: 1.2 }, by: 'head', from: 'mouth' }, 'Two small sleeps drift after you, quick, and pass. Step out of them and steady yourself.'),
    hypnos_crown: own('starfall', { marks: { pattern: 'ring', count: 6, ring: [3, 3.4], delay: 52, stagger: 4 }, by: 'hands', from: 'crown' }, 'Corona Borealis: a crown of stars falls about you, one under your feet. Run out of the ring at once, not across it.'),
    hypnos_hours: own('quartering', { marks: { spokes: 12, stagger: 60 }, by: 'hands' }, 'The floor breaks in hours, every other one and then the rest. Step onto the burnt hours.'),
    hypnos_ray: own('beam', { windup: 44, recovery: 12, range: [0, 22], follow: 'hypnos_ray_2', by: 'head', from: 'brow' }, 'A shaft of red-gold light falls on him, then on you, and again a breath after. Guard both, or roll at each.'),
    hypnos_ray_2: link('beam', { windup: 32, shot: 26, power: 0.45, by: 'head', from: 'brow' }), // (2026-12-25, eased after it was played: power 0.7 to 0.45, what catches a dodge weighs less)
    hypnos_circle: own('sweep_beam', { power: 0.9, timed: 1.2, windup: 46, active: 56, range: [0, 15], sweep: { arc: [130, -130], length: 12 }, by: 'head', from: 'brow' }, 'The beam turns most of the way round. Roll through it as it reaches you; from afar, run out of its reach.'), // (2026-12-25, eased after it was played: power 1.2 to 0.9, what catches a dodge weighs less)
    hypnos_abyss: own('vortex', { windup: 22, range: [0, 11], pull: { speed: 3.2, range: 12 }, follow: 'hypnos_abyss_burst', by: 'head', from: 'eyes' }, 'The abyss of sleep draws you down. Run from it, and roll as it breaks.'),
    hypnos_abyss_burst: link('vortex_burst', { power: 1.1, windup: 14, by: 'head', from: 'eyes' }), // (2026-12-25, eased after it was played: power 1.5 to 1.1, what catches a dodge weighs less)
  },
  colossus_pyramids: {
    // §9 reshapes (2026-12-17, Phase 14b): `scale: 14` (`k = 7.368`) without `tight: true` blew `colossus_heave` out to r 28 m and left
    // 3.9–4.3 m dead zones before the hull on `colossus_grasp` and `colossus_jaws`; keep jobs & numbers, seat volumes at the Sphinx & 5-headed forepaws.
    colossus_paw: own('slam', { windup: 40, reach: 2.7, radius: 1.55, tight: true, by: 'pawR' }, 'The great paw comes down where you stand. Roll aside as it falls.'),
    colossus_grasp: own('grab', { windup: 36, reach: 2.5, radius: 1.1, tight: true, by: 'pawL' }, 'It reaches out to take you up. Roll away; nothing holds it back.'),
    colossus_lumber: own('charge', { windup: 44, active: 22, reach: 2.2, radius: 1.5, lunge: 5, tight: true, by: 'paws' }, 'It lumbers forward a short way, slowly. Roll aside as it comes.'),
    colossus_sands: own('quake', { windup: 36, wave: { speed: 5.5, width: 1.8, reach: 12 }, by: 'paws', from: 'palmR' }, 'The sand heaves out from it, slow and broad. Roll through it as it reaches you.'),
    colossus_hammer: own('delayed_slam', { windup: 66, reach: 2.8, radius: 1.75, tight: true, by: 'paws' }, 'It holds the blow a very long time. Do not roll early: roll as it falls.'),
    colossus_jaws: own('bite', { windup: 26, reach: 2.4, radius: 1.0, lunge: 1.2, tight: true, by: 'head' }, 'Its jaws close from above and ahead. Step back out of them.'),
    colossus_heave: own('aoe_ring', { windup: 46, radius: 3.8, tight: true, by: 'mass' }, 'It heaves the ground up all about it. Be beyond the ring, or roll as it breaks.'),
    colossus_dunes: own('eruption', { windup: 30, marks: { pattern: 'spokes', spokes: 5, count: 10, ring: [0, 9] }, by: 'paws', from: 'palmL' }, 'Sand bursts in five lines out from it. Stand in the dark between them.'),
    colossus_columns: own('cave_in', { marks: { count: 2, delay: 60 }, by: 'head', from: 'mouth' }, 'The pillars of the temple shed their stones about their feet. Step out into the open.'),
  },
  // (2026-12-22, Phase 16c, recalibrated) Its veil, lamp, sweep and pit come at arm's length too, and its notes from a metre and a half: they began 3 to 6 m off, and one who stood against it was only stared at
  high_priest: {
    priest_flute: own('projectile', { recovery: 12, power: 1, range: [1.5, 18], bolts: { radius: 0.34, at: [0, 1.11, 1.38] }, follow: 'priest_flute_2', by: 'flute', from: 'flute' }, 'A note from the flute, then two more. Guard each, or roll aside as it comes.'),
    priest_flute_2: link('projectile_fan', { windup: 18, power: 0.5, bolts: { count: 2, spread: 30, speed: 12, at: [0, 1.07, 1.36] }, by: 'flute', from: 'flute' }), // (2026-12-25, eased after it was played: power 0.8 to 0.5, what catches a dodge weighs less)
    priest_veil: own('teleport', { windup: 30, range: [0, 30], follow: 'priest_silk', by: 'robe', from: 'hem' }, 'He is beside you in a swirl of yellow silk, and it bursts. Roll out as he appears.'),
    priest_silk: link('aoe_ring', { windup: 16, radius: 2.2, power: 1, by: 'robe', from: 'hem' }),
    priest_mask: own('gaze', { windup: 32, active: 22, sanity: 0.7, by: 'mask', from: 'mask' }, 'What is under the mask looks out at you. Break its sight.'),
    priest_monastery: own('cave_in', { power: 1.25, marks: { count: 3, ring: [0, 9], radius: 1.4, delay: 38, look: 'stone' }, by: 'flute', from: 'flute' }, "The monastery's stones fall about the pillars nearest you. Step into the open."), // (Phase 16c: stones are what falls from the crypt's carved dome, with their dust, and nothing lit)
    priest_fan: own('projectile_fan', { windup: 48, power: 0.8, range: [1.5, 14], bolts: { count: 5, spread: 76, speed: 11, at: [0, 1.25, 1.1] }, by: 'flute', from: 'flute' }, 'Five notes of the flute, wide apart. Guard, or roll aside; from afar, stand in a gap.'),
    priest_incense: own('dream_cloud', { cloud: { count: 1, radius: 3.2, drift: 1.3, over: true, look: 'miasma' }, by: 'robe', from: 'hem' }, 'The stench from under his robe drifts after you, faster than it looks. Keep out of it.'),
    priest_lamp: own('beam', { power: 0.85, windup: 50, recovery: 14, range: [0, 22], follow: 'priest_lamp_2', by: 'paws', from: 'lamp' }, "The lamp's ray strikes, then strikes again where you went. Guard both, or roll at each."), // (2026-12-25, eased after it was played: power 1.4 to 0.85, what catches a dodge weighs less)
    priest_lamp_2: link('beam', { windup: 36, shot: 22, power: 1.1, by: 'paws', from: 'lamp' }),
    priest_sweep: own('sweep_beam', { power: 0.75, timed: 1.2, range: [0, 15], sweep: { arc: [-60, 100], length: 16 }, by: 'pawR', from: 'lamp' }, 'The beam sweeps from his left, far round. Roll through it toward where it began.'), // (2026-12-25, eased after it was played: power 1.2 to 0.75, what catches a dodge weighs less)
    priest_void: own('vortex', { windup: 26, range: [0, 11], pull: { speed: 4, range: 10 }, follow: 'priest_void_burst', by: 'mask', from: 'mask' }, 'He stoops over the pit, and the air pours down past him. Run, then roll as it breaks.'),
    priest_void_burst: link('vortex_burst', { windup: 10, radius: 3.2, by: 'mask', from: 'mask' }),
  },
  shoggoth: {
    shoggoth_pseudopods: own('tentacle_burst', { windup: 26, arc: [100, -100], reach: 2.8, radius: 1.15, tight: true, by: 'pods' }, 'Pseudopods shoot out of it all round. Be beyond them, or roll through.'),
    shoggoth_engulf: own('grab', { windup: 32, reach: 1.4, radius: 0.9, by: 'pods' }, 'It engulfs what it reaches. Roll away; there is nothing to guard against.'),
    shoggoth_crush: own('slam', { windup: 36, reach: 2.4, radius: 1.65, tight: true, by: 'mass' }, 'It rears and falls on you. Roll aside as it falls.'),
    shoggoth_eyes: own('aoe_ring', { windup: 30, radius: 3.4, tight: true, by: 'mass' }, 'Eyes and mouths bubble out of it all round. Be beyond them, or roll as they burst.'),
    shoggoth_maw: own('vortex', { windup: 30, active: 46, pull: { speed: 3, range: 10 }, follow: 'shoggoth_maw_burst', by: 'maw', from: 'gullet' }, 'It draws you toward a mouth it has made. Run, then roll as it closes.'),
    shoggoth_maw_burst: link('vortex_burst', { windup: 12, radius: 3.8, by: 'maw' }),
    shoggoth_train: own('charge', { windup: 40, active: 24, lunge: 12, radius: 1.2, by: 'mass', from: 'front' }, 'It comes down the tunnel like a train, filling it. Guard, or roll through it as it reaches you.'),
    shoggoth_tekeli: own('roar', { windup: 20, active: 20, by: 'maw', from: 'gullet' }, '"Tekeli-li!": the piping takes the mind. Put stone between you, and steady yourself after.'),
    shoggoth_ripple: own('quake', { windup: 34, wave: { speed: 9, width: 0.8, reach: 12 }, by: 'mass', from: 'skirt' }, 'A quick ripple runs out through its mass and the floor. Roll through it.'),
  },
  flying_polyp: {
    // §9 reshapes (2026-12-17, Phase 14b): close the 4.48 m / 3.60 m dead zones outside the 2.00 m boss hull on `polyp_wind` and
    // `polyp_lash` and pull `polyp_burst` (r 8.25 m -> ~4.81 m) inside the 6 m basalt vault via `tight: true`.
    polyp_wind: own('wind_push', { windup: 22, reach: 3.1, radius: 1.85, push: 5, tight: true, by: 'veils', from: 'throat' }, "The polyps' terrible wind drives you back. Guard, and come in when it drops."),
    polyp_grip: own('grab', { windup: 26, reach: 1.2, radius: 0.7, by: 'pods' }, 'Something unseen takes hold. Roll the moment the air moves near you.'),
    polyp_lash: own('tentacle_burst', { windup: 24, arc: [90, -90], reach: 2.7, radius: 1.45, tight: true, by: 'pods' }, 'Unseen tentacles lash before it. Roll through them, or be behind them.'),
    polyp_gale: own('vortex', { windup: 20, pull: { speed: 4.4, range: 11 }, follow: 'polyp_gale_burst', by: 'veils', from: 'throat' }, 'A whirlwind draws you in. Run hard out of it, and roll as it breaks.'),
    polyp_gale_burst: link('vortex_burst', { radius: 3.2, by: 'veils' }),
    polyp_burst: own('aoe_ring', { windup: 28, radius: 2.8, tight: true, by: 'mass' }, 'The air bursts outward about it. Be beyond it, or roll.'),
    polyp_whistle: own('procession', { marks: { rings: 5, count: 5, radius: 1.4 }, by: 'mass', from: 'throat' }, 'Rows of whistling air march out, each with a gap. Find it each time.'),
  },
} as const satisfies OwnTable;
