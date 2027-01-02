/**
 * The greater tier's own blows (data/foeMoves.ts says what a standard enemy's own blows are and gathers this table). By roster id, each
 * creature's tale quoted above its blows; their sources, numbers and parts are in docs/creature_models/movesets_phase3.md. Pure data: no
 * Three.js.
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const GREATER_FOE_MOVES = {
  // The Being from Beyond ("From Beyond"): "Foremost among the living objects were inky, jellyish monstrosities which flabbily quivered in
  // harmony with the vibrations from the machine", "semi-fluid and capable of passing through one another and through what we knew as
  // solids", "never still, but seemed ever floating about with some malignant purpose", "Sometimes they appeared to devour one another, the
  // attacker launching itself at its victim and instantaneously obliterating the latter from sight"; and Tillinghast, of his servants: "They
  // didn't hurt the servants - it was the seeing that made the poor devils scream so." It works on the mind (its dread, to a mind sunk far
  // enough to see it at all); to that mind it launches itself and closes over (the old grab), and its filaments quiver out all round it (the
  // old burst of tentacles). (2027-01-02) And it goes through him, once its grab was no longer to be struck again and again: "occasionally walking or
  // drifting through my supposedly solid body" (tests/foeMovesets.test.ts, its exception).
  being_from_beyond: {
    being_devour: own('grab', { windup: 36, active: 8, recovery: 44, power: 1.4, poise: 0.6, range: [0, 2.8], reach: 1, radius: 0.65, height: 0.5, arc: [25, -25], lunge: 1.4, by: 'mass' }, 'It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.'),
    being_quiver: own('tentacle_burst', { windup: 40, active: 18, recovery: 32, power: 1.2, poise: 1, range: [0, 2], reach: 0.9, radius: 0.85, arc: [180, -180], by: 'mass' }, 'Its whole mass quivers out all round it at once. Step back past its reach, or roll through it.'), // "flabbily quivered" (2026-12-04: it was its filaments, which the tale never gives it; the reach is the jelly's own)
    being_drift: own('charge', { windup: 42, active: 30, recovery: 36, power: 1, poise: 0.5, range: [1.6, 7], reach: 0.05, radius: 0.72, height: 0.5, arc: [0, 0], lunge: 6.4, passes: true, by: 'mass' }, 'It drifts straight through you, as its kind go through one another and through walls. Step out of its line; a guard takes the worst of it.'),
  },
  // The Thousand Young of Shub-Niggurath ("The Whisperer in Darkness"; docs/creature_models/thousand_young.md, decided 2026-12-08, Phase
  // 11): the tale names them only in the May-Eve chant, "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!", and gives
  // nothing of their body or harm (`canonLooks: false`), so every blow is invented, fitting the game's own low black quadruped: the hidden
  // maw snaps (the old bite), the four tentacles of its back whip wide across its front (the old burst), a cloven forefoot slams and it
  // rears and crashes down on both (a chain of two), it charges with its brow low (the old charge); from afar it retches a black gout of
  // ichor that lies a while, and it brays out of the dark woods, the Goat's own call.
  thousand_young: {
    young_snap: own('bite', { windup: 18, active: 5, recovery: 20, power: 0.65, poise: 0.5, range: [0, 2], reach: 1.3, radius: 0.42, height: 0.42, arc: [10, -10], lunge: 0.6, by: 'jaw' }, 'Its blunt front darts at you and the hidden maw snaps shut. Guard it; it is quick, not heavy.'),
    young_lash: own('tentacle_burst', { windup: 32, active: 12, recovery: 32, power: 1.1, poise: 0.9, range: [0, 3.2], reach: 1.5, radius: 0.8, height: 0.8, arc: [100, -100], by: 'tentacles' }, 'It braces on all four legs and the tentacles on its back whip wide across its front. Step back, or roll under.'),
    young_trample: own('combo', { windup: 24, recovery: 8, power: 0.55, poise: 0.5, range: [0, 2.4], reach: 1.0, radius: 0.5, height: 0.2, arc: [0, 0], lunge: 0.5, follow: 'young_trample_2', by: 'foreR' }, 'A cloven forefoot slams down, then it rears and crashes down on both. Guard the first; roll the second.'),
    young_trample_2: link('combo_3', { windup: 30, recovery: 38, power: 0.85, poise: 0.9, reach: 1.25, radius: 0.75, height: 0.2, arc: [0, 0], lunge: 0.9, by: 'fores' }, 'It rears after the first hoof and comes down on both, a breath late. Roll it, then strike its flank.'),
    young_charge: own('charge', { windup: 34, active: 18, recovery: 38, power: 1.1, poise: 1.6, range: [3.4, 9], reach: 1.2, radius: 0.75, height: 0.65, arc: [0, 0], lunge: 7, by: 'head' }, 'Its brow drops, the tentacles lie back, and it charges on its hooves. Roll aside late, and it thunders past.'),
    young_ichor: own('spit', { windup: 44, recovery: 38, power: 0.45, poise: 0.3, range: [2.4, 9], bolts: { speed: 7, radius: 0.32 }, pool: { radius: 1.3, life: 180, power: 0.15 }, by: 'jaw', from: 'mouth' }, 'It hunkers low and retches black ichor at you, which lies a while where it falls. Keep moving, and keep out of it.'),
    young_bleat: own('roar', { windup: 52, active: 22, recovery: 30, range: [2.4, 9], sanity: 0.35, by: 'head', from: 'mouth' }, 'It lifts its front, gapes and brays, the call of the Black Goat of the Woods. Get behind stone until it is done.'),
  },
  // The Mi-Go ("The Whisperer in Darkness"; docs/creature_models/mi_go.md, decided 2026-12-08, Phase 11; built 2026-12-11): "pinkish things
  // about five feet long; with crustaceous bodies bearing vast pairs of dorsal fins or membraneous wings and several sets of articulated
  // limbs"; "From a central pad, pairs of saw-toothed nippers projected in opposite directions"; "They sometimes walked on all their legs,
  // and sometimes on the hindmost pair only, using the others to convey large objects"; "the sound of their footfalls having something about
  // it like a loose, hard-surfaced clattering"; "they want to take me off alive"; "They talked with their heads, which changed colour"; "a
  // frightful buzzing which I'll never forget". The tale stages no fight, so each blow is its body's: one saw-toothed nipper shears across (the
  // old sweep's job, on a new blow), it rears on its hindmost legs and locks both nippers on the prey to bear it off alive (the old grab), its
  // upper limbs clatter out and then both nippers clap in (a chain of two); from afar a nipper flings a pod of pink spores from its back (the old
  // bolt, its `'pod'`; invented, fitting its "somewhat fungoid structure") and its head flashes and buzzes (the roar, in place of the beam the
  // tale never gives it). No flying dive on Earth: "their wings are not much use for short flights on earth". Its close blows strike at
  // 0.5 to 0.6 of its height, where its nipper-limbs reach from the under-body, and its spore pod is plucked from its back and flung by a
  // nipper, where the game looses a bolt; its seize heaves it 0.8 m onto the prey as it rears (0.5 was the Innsmouth hybrid's seize in shape) (the
  // model: 2026-12-11; blow changes for the author).
  mi_go: {
    migo_nipper: own('sweep', { windup: 20, active: 5, recovery: 22, power: 0.65, poise: 0.5, range: [0, 3], reach: 1.25, radius: 0.42, height: 0.5, arc: [70, -40], lunge: 0.7, by: 'nipperR' }, 'It cocks one forelimb aside and its saw-toothed nipper shears across. Guard it; it is quick, not heavy.'),
    migo_seize: own('grab', { windup: 32, active: 6, recovery: 44, power: 1.25, poise: 0.6, range: [0, 1.8], reach: 1.05, radius: 0.55, height: 0.6, arc: [30, -30], lunge: 0.8, by: 'nippers' }, 'It rears on its hindmost legs and spreads both nippers wide to bear you off alive. No guard holds it; roll.'),
    migo_clatter: own('combo', { windup: 22, power: 0.55, poise: 0.5, range: [0, 3], reach: 1.2, radius: 0.45, height: 0.5, arc: [60, -60], lunge: 0.6, follow: 'migo_clatter_2', by: 'limbs' }, 'Its upper limbs clatter out like horn, then both nippers clap in. Guard the clatter; roll the clap.'),
    migo_clatter_2: link('combo_3', { windup: 30, recovery: 38, power: 0.85, poise: 0.9, reach: 1.15, radius: 0.6, height: 0.55, arc: [0, 0], lunge: 0.6, by: 'nippers' }, 'After the clatter both nippers clap in on you, a breath late. Roll it, then strike its soft back.'),
    migo_spore: own('projectile', { windup: 44, recovery: 40, power: 0.7, poise: 0.4, range: [3, 12], bolts: { speed: 9, radius: 0.3 }, by: 'nipperR', from: 'nipperR' }, 'Its fungoid back heaves with a wet hiss; a nipper plucks a pod of pink spores from it and flings it. Step aside.'),
    migo_buzz: own('roar', { windup: 48, active: 24, recovery: 30, range: [3, 12], sanity: 0.35, by: 'head', from: 'vocal' }, 'Its head flashes colour on colour and it buzzes like some vast insect. Put stone between you; from afar, run from it.'),
  },
  // The Elder Thing ("At the Mountains of Madness"; docs/creature_models/elder_thing.md, decided 2026-12-16, Phase 13a): "Objects are eight
  // feet long all over. Six-foot five-ridged barrel torso", "five systems of light grey flexible arms ... Like arms of primitive crinoid",
  // "Seven-foot membraneous wings ... spread out of furrows between ridges", "greenish five-pointed starfish-arrangement" of "Tough, muscular
  // arms 4 feet long", "musical piping notes covering a wide range", "curious weapons of molecular disturbance". Two front crinoid arms whip
  // across (the old sweep), all five lash radially as the five wings half-fan (the old tentacle_burst), it glides swiftly forward in a
  // crinoid slash and lower-arm thrust (a chain of two); from afar two crinoid arms raise its five-sided molecular-disturbance emitter
  // (`pentastar`, the old projectile), and its crown lifts to pipe across the ice.
  elder_thing: {
    elder_whip: own('sweep', { windup: 20, active: 6, recovery: 24, power: 0.75, poise: 0.55, range: [0, 3], reach: 1.35, radius: 0.48, height: 0.6, arc: [70, -50], lunge: 0.8, by: 'arm0' }, 'Two branching crinoid arms uncoil and whip sideways across you. Guard them; they are quick, not heavy.'),
    elder_radiate: own('tentacle_burst', { windup: 30, active: 12, recovery: 34, power: 1.05, poise: 0.9, range: [0, 3.2], reach: 1.45, radius: 0.7, height: 0.58, arc: [110, -110], by: 'torso' }, 'Its five serrated wings flare from their furrows and all five crinoid arms whip wide. Step back, or roll through.'),
    elder_stride: own('combo', { windup: 22, active: 6, recovery: 8, power: 0.6, poise: 0.5, range: [0, 3], reach: 1.3, radius: 0.48, height: 0.52, arc: [-55, 45], lunge: 0.9, follow: 'elder_stride_2', by: 'arm1' }, 'It glides in with a low crinoid slash, then thrusts a lower arm straight through. Guard the slash; roll the thrust.'),
    elder_stride_2: link('combo_3', { windup: 28, active: 6, recovery: 36, power: 0.95, poise: 0.95, reach: 1.25, radius: 0.56, height: 0.34, arc: [0, 0], lunge: 1.2, by: 'foot0' }, 'A muscular lower arm thrusts straight out after its slash, a breath late. Roll aside, then strike its barrel.'),
    elder_disturb: own('projectile', { windup: 44, recovery: 40, power: 0.75, poise: 0.5, range: [3, 14], bolts: { speed: 11.4, radius: 0.3 }, by: 'emitter', from: 'emitter' }, 'Two crinoid arms lift a five-sided metallic device with a cold click and loose a pulse. Step off its line.'),
    elder_pipe: own('roar', { windup: 46, active: 26, recovery: 32, range: [3, 14], sanity: 0.4, by: 'head', from: 'breathe' }, 'Its starfish crown tilts up, its wings spread, and eerie piping fills the air. Get behind stone until it is done.'),
  },
  // The Shoggoth ("At the Mountains of Madness"; docs/creature_models/shoggoth.md, decided 2026-12-16, Phase 13b): "shapeless congeries
  // of protoplasmic bubbles", "faintly self-luminous, and with myriads of temporary eyes forming and unforming as pustules of greenish light",
  // "temporary organs", "extruding protoplasmic", "slime-spewing protoplasm", and "those mocking 'Tekeli-li! Tekeli-li!' notes". Pseudopods
  // erupt from its stowed rest mound in a two-beat lash (split tentacle_burst -> sweep, 1.40) and a twin-tendril engulf (grab, 1.20), its
  // whole bubbling bulk rears and crashes down (slam, 1.25), greenish eye-pustules swell and burst all round (aoe_ring, 1.00); from afar
  // a temporary gullet lobs a blister of lingering black slime (spit, 0.60) and vocal blisters pipe "Tekeli-li!" (roar, sanity 0.45).
  shoggoth: {
    shog_lash: own('tentacle_burst', { windup: 22, active: 8, recovery: 8, power: 0.65, poise: 0.5, range: [0, 3], reach: 1.6, radius: 0.65, height: 0.45, arc: [90, -70], lunge: 0.4, follow: 'shog_lash_2', by: 'pods' }, 'Pseudopods erupt from its bubbling flanks and lash wide, then back again. Guard the first; roll the return.'),
    shog_lash_2: link('sweep', { windup: 18, active: 6, recovery: 32, power: 0.75, poise: 0.65, reach: 1.55, radius: 0.62, height: 0.45, arc: [-75, 85], lunge: 0.5, by: 'pods' }, 'The trailing pseudopods whip back across its front a breath late. Roll through them, then strike the mass.'),
    shog_engulf: own('grab', { windup: 28, active: 6, recovery: 42, power: 1.2, poise: 0.6, range: [0, 2], reach: 1.25, radius: 0.5, height: 0.48, arc: [45, -45], lunge: 0.5, by: 'pods' }, 'Twin oozing tendrils shoot forward to draw you into its jelly. No guard holds it; roll away.'),
    shog_slam: own('slam', { windup: 34, active: 5, recovery: 34, power: 1.25, poise: 1.2, range: [0, 2.6], reach: 1.35, radius: 0.72, height: 0.36, arc: [0, 0], lunge: 0.6, by: 'mass' }, 'Its whole bubbling bulk rears high and crashes forward. Roll aside as it drops, then strike.'),
    shog_pustules: own('aoe_ring', { windup: 36, active: 6, recovery: 36, power: 1, poise: 1, range: [0, 2.8], reach: 0, radius: 2.3, height: 0.4, arc: [180, -180], tight: true, by: 'mass' }, 'Greenish eye-pustules swell across its flanks and burst all round it. Step back, or roll as they pop.'),
    shog_slime: own('spit', { windup: 44, active: 1, recovery: 36, power: 0.6, poise: 0.3, range: [2.4, 9.5], bolts: { speed: 9.2, radius: 0.32, lob: true }, pool: { radius: 1.35, life: 220, tick: 30, power: 0.18 }, by: 'maw', from: 'gullet' }, 'A temporary gullet gapes with a wet heave and lobs black slime that lingers where it lands. Keep moving.'),
    shog_pipe: own('roar', { windup: 46, active: 24, recovery: 32, range: [2.4, 9.5], sanity: 0.45, by: 'maw', from: 'gullet' }, 'Vocal blisters swell and pipe "Tekeli-li!" in a mocking musical cry. Put stone between you until it falls silent.'),
  },
  // The star-spawn of Cthulhu ("At the Mountains of Madness"; docs/creature_models/star_spawn.md, decided 2026-12-21, Phase 17a): "a land
  // race of beings shaped like octopi and probably corresponding to the fabulous pre-human spawn of Cthulhu", "composed of matter more
  // widely different from that which we know than was the substance of the Old Ones", "able to undergo transformations and reintegrations
  // impossible for their adversaries". So an octopus that walks: the right of its two great arms whips across (`spawn_lash`), it rears on
  // the coil behind it and lets the whole mantle fall (`spawn_fall`, the old slam's job), both great arms gather you to the beak
  // (`spawn_seize`, the old grab's), and its lesser arms uncoil round it and come back wider (`spawn_coil`..`_2`, the old burst's). From
  // afar one arm thins into the joints of the paving and comes up under your feet (`spawn_reach`, one of its transformations), and it
  // strikes the mind, for of the Great Old Ones it is said that "Their mode of speech was transmitted thought" ("The Call of Cthulhu":
  // `spawn_dream`). It gives no cry. Every opening wind-up is at least the 33 frames a body of 4.18 m asks (docs/BOSS_WEIGHT.md).
  star_spawn: {
    spawn_lash: own('sweep', { windup: 34, active: 6, recovery: 26, power: 0.6, poise: 0.5, range: [0, 2], reach: 1.5, radius: 0.42, height: 0.4, arc: [85, -45], by: 'armR' }, 'The great arm on its right draws wide, then whips across at the waist. Guard it, or roll in under it.'),
    spawn_fall: own('slam', { windup: 44, active: 6, recovery: 40, power: 1.25, poise: 1.3, range: [0, 2.2], reach: 1.1, radius: 0.95, height: 0.25, arc: [0, 0], lunge: 0.6, by: 'mantle' }, 'It rears on its coil to its full height and lets its whole mantle fall on you. Roll aside as it tips.'),
    spawn_seize: own('grab', { windup: 38, active: 6, recovery: 42, power: 0.95, poise: 0.6, range: [0, 1.8], reach: 1.15, radius: 0.5, height: 0.35, arc: [40, -40], by: 'arms' }, 'Both great arms open wide to gather you to its beak. No guard holds them; be gone as they open.'),
    spawn_coil: own('tentacle_burst', { windup: 36, active: 10, recovery: 10, power: 0.5, poise: 0.5, range: [0, 2.25], reach: 1.55, radius: 0.55, height: 0.3, arc: [-130, 130], follow: 'spawn_coil_2', by: 'arms' }, 'Its lesser arms uncoil round it in turn, then all sweep back further out. Roll the first; be clear of the second.'),
    spawn_coil_2: link('tentacle_burst', { windup: 20, active: 12, recovery: 34, power: 0.55, poise: 0.6, reach: 1.75, radius: 0.6, height: 0.3, arc: [150, -150], by: 'arms' }),
    spawn_reach: own('tentacle_rise', { windup: 46, recovery: 118, power: 0.35, poise: 0.6, range: [2, 9], marks: { count: 1, ring: [0, 0], delay: 70, radius: 1.1, seek: { speed: 3.4, lock: 30 } }, by: 'armL' }, 'One arm thins and pours down between the stones, to come up under your feet. Roll as the mark holds, then go in.'),
    spawn_dream: own('roar', { windup: 54, active: 24, recovery: 34, range: [2, 9], sanity: 0.45, by: 'head', from: 'brow' }, 'It goes still, dark bands crawl over its skin, and a thought strikes your mind. Put stone between you, and wait it out.'),
  },
  // The Yithian ("The Shadow out of Time"; docs/creature_models/yithian.md, decided 2026-12-17, Phase 14a): "enormous, iridescent cones",
  // "four flexible, cylindrical members", "two of them were enormous claws or nippers", "camera-like weapons which produced tremendous
  // electrical effects", "irregular yellowish globe... three great dark eyes... four slender grey stalks... eight greenish antennae or
  // tentacles", "curious clicking sound with their claws". At range `clawR` levels its camera-projector for `'helix'` electrical coils
  // (`yith_bolt`), heavy rays (`yith_beam`), and the yellowish 3-eyed head-globe's clicking study (`yith_probe`); up close its giant claws
  // whip twice (`yith_nip`..`_2`), clamp shut (`yith_clamp`), or overload the projector in a tight close arc (`yith_arc`).
  yithian: {
    yith_bolt: own('projectile', { windup: 42, active: 1, recovery: 38, power: 0.65, poise: 0.45, range: [3.2, 18], bolts: { speed: 12, radius: 0.28 }, by: 'weapon', from: 'muzzle' }, 'Its right pincer levels a lens box and fires a whistling lightning coil. Hear the shutter click and step off line.'),
    yith_beam: own('beam', { windup: 54, active: 1, recovery: 40, power: 0.95, poise: 0.85, range: [3.2, 18], shot: 22, by: 'weapon', from: 'muzzle' }, 'Both claws steady the copper projector and loose a blinding electrical ray. Guard, or roll as it flashes.'),
    yith_nip: own('sweep', { windup: 22, active: 6, recovery: 8, power: 0.55, poise: 0.5, range: [0, 3.6], reach: 1.25, radius: 0.45, height: 0.55, arc: [75, -45], lunge: 0.4, follow: 'yith_nip_2', by: 'clawR' }, 'Its right pincer sweeps wide, then its left snaps across after it. Guard the first sweep, and watch the follow-up.'),
    yith_nip_2: link('sweep', { windup: 16, active: 6, recovery: 26, power: 0.55, poise: 0.55, reach: 1.3, radius: 0.5, height: 0.55, arc: [-70, 60], lunge: 0.4, by: 'clawL' }),
    yith_clamp: own('seize', { windup: 24, active: 6, recovery: 34, power: 0.65, poise: 0.55, range: [0, 3.5], reach: 1.15, radius: 0.52, height: 0.55, arc: [35, -35], lunge: 0.4, by: 'claws' }, 'Both foot-thick pincer stalks lunge together to scissor your ribs; a firm guard turns them aside.'),
    yith_arc: own('aoe_ring', { windup: 36, active: 6, recovery: 32, power: 0.75, poise: 0.85, range: [0, 2], reach: 0, radius: 1.95, height: 0.35, arc: [180, -180], tight: true, by: 'weapon' }, 'It hunkers down onto its viscous base and discharges a crackling ring from the projector. Step back past its cone.'),
    yith_probe: own('gaze', { windup: 42, active: 22, recovery: 32, range: [3.2, 18], sanity: 0.5, by: 'head', from: 'eye' }, 'Its three-eyed yellow globe cranes forward while its claws click at your thoughts. Get behind stone, out of its sight.'),
  },
  // The Flying Polyp ("The Shadow out of Time"; docs/creature_models/flying_polyp.md, decided 2026-12-17, Phase 14b):
  // "horrible elder race of half-polypous, utterly alien entities", "only partly material", "monstrous plasticity, and of temporary
  // lapses of visibility", "control and military use of great winds", "singular whistling noises, and colossal footprints made up of
  // five circular toe marks", strictly eyeless. Five physical blows + whistling mind blow totaling 3.70 power (was 3.0 shared).
  flying_polyp: {
    polyp_gust: own('wind_push', { windup: 40, active: 8, recovery: 30, power: 0.4, poise: 1.8, range: [3.0, 4.5], reach: 2.6, radius: 1.3, height: 0.48, arc: [55, -55], push: 3.5, by: 'veils' }, 'Its whistling wind-ribbons flare forward in a sudden gale that throws you back. Guard and close as it drops.'),
    polyp_snare: own('grab', { windup: 36, active: 6, recovery: 40, power: 1.2, poise: 0.6, range: [0, 2.4], reach: 1.45, radius: 0.85, height: 0.5, arc: [45, -45], lunge: 0.4, by: 'pods' }, 'Half-seen tentacles condense out of the air to seize you. No guard holds them; roll as the shimmer tightens.'),
    polyp_flail: own('tentacle_burst', { windup: 26, active: 8, recovery: 8, power: 0.55, poise: 0.5, range: [0, 3.4], reach: 1.75, radius: 0.62, height: 0.48, arc: [110, -80], lunge: 0.3, follow: 'polyp_flail_2', by: 'pods' }, 'Eight half-material tentacles whip around its whistling sac, then back across. Guard the first; roll the return.'),
    polyp_flail_2: link('sweep', { windup: 16, active: 6, recovery: 30, power: 0.55, poise: 0.5, reach: 1.75, radius: 0.62, height: 0.48, arc: [-90, 100], lunge: 0.4, by: 'pods' }),
    polyp_stamp: own('slam', { windup: 22, active: 5, recovery: 32, power: 0.6, poise: 1.2, range: [0, 3.1], reach: 1.05, radius: 0.58, height: 0.3, arc: [0, 0], lunge: 0.4, by: 'mass' }, 'Its five circular toe-pads drop hard onto the stone with a hollow thud. Roll aside as it settles, then strike.'),
    polyp_squall: own('projectile', { windup: 40, active: 1, recovery: 36, power: 0.4, poise: 0.35, range: [3.0, 16], bolts: { speed: 12.2, radius: 0.25 }, by: 'mass', from: 'throat' }, 'Its siphon tightens with a sharp whistle and fires a slicing shear of wind. Step off the line as it sings.'),
    polyp_pipe: own('roar', { windup: 46, active: 22, recovery: 32, range: [3.0, 16], sanity: 0.5, by: 'mass', from: 'throat' }, 'A freezing alien whistle swells from its eyeless sac, fraying your nerve. Put stone between you, for it carries far.'),
  },
  // The Formless Spawn of Tsathoggua ("The Mound": "amorphous lumps of viscous black slime that took temporary shapes for various purposes",
  // that "oozed along stone channels"; docs/creature_models/formless_spawn.md, decided 2026-12-18, Phase 15b). Each blow is a shape taken and
  // let go: an end thins and flicks (`nkai_flick`), a lobe curls under to fold over its prey (`nkai_fold`), a crest rolls across and the far
  // end swells and falls (`nkai_crest`..`_2`); from afar a lobe bells and drops a high bead (`nkai_glob`), or narrows and looses a flat
  // thread of the same slime (`nkai_thread`).
  formless_spawn: {
    nkai_flick: own('tentacle_burst', { windup: 20, active: 7, recovery: 24, power: 0.45, poise: 0.5, range: [0, 2.45], reach: 1.72, radius: 0.38, height: 0.42, arc: [105, -20], by: 'tipR' }, 'One end thins and flicks out with a wet slap. Block on the narrow side.'),
    nkai_fold: own('grab', { windup: 37, active: 8, recovery: 42, power: 0.95, poise: 0.6, range: [0, 2.55], reach: 1.53, radius: 0.7, height: 0.48, arc: [-44, 8], lunge: 0.18, by: 'lobeL' }, 'A lobe curls under with a sucking sound, to fold over you; no guard holds it. Roll out.'),
    nkai_crest: own('combo', { windup: 25, active: 6, recovery: 8, power: 0.5, poise: 0.5, range: [0, 2.4], reach: 1.46, radius: 0.56, height: 0.33, arc: [82, -55], lunge: 0.12, follow: 'nkai_crest_2', by: 'lobeR' }, 'A crest rolls across in a liquid rush, then the far end swells and falls. Step back from both, or guard them.'),
    nkai_crest_2: link('slam', { windup: 21, active: 6, recovery: 36, power: 0.75, poise: 0.9, reach: 1.55, radius: 0.64, height: 0.4, arc: [-15, 0], by: 'tipL' }),
    nkai_glob: own('spit', { windup: 50, active: 1, recovery: 44, power: 0.3, poise: 0.2, range: [2, 10], bolts: { speed: 8, radius: 0.41, lob: true }, pool: { radius: 1.15, life: 150, tick: 30, power: 0.12 }, by: 'lobeL', from: 'lipL' }, 'A lobe bells upward with a bubbling note and a bead flies high. Step aside as it flies, and keep off the pool.'),
    nkai_thread: own('projectile', { windup: 43, active: 1, recovery: 40, power: 0.35, poise: 0.3, range: [2, 10], bolts: { speed: 11, radius: 0.21 }, by: 'lobeR', from: 'lipR' }, 'A lobe narrows toward you with a tearing sound, and a thread of slime flies flat. Sidestep.'),
  },
  // The gug ("The Dream-Quest of Unknown Kadath": "It was a paw, fully two feet and a half across, and equipped with formidable talons.
  // After it came another paw, and after that a great black-furred arm to which both of the paws were attached by short forearms"; the mouth
  // "had great yellow fangs and ran from the top to the bottom of the head, opening vertically instead of horizontally"; "gugs have no
  // voice, but talk by means of facial expression"; they "once reared stone circles"; docs/creature_models/gug.md, decided 2026-12-21,
  // Phase 16b). Two paws on one arm rake (`gug_talons`), the other two pound the ground (`gug_fists`), two seize you and the upright mouth
  // bites (`gug_seize`, `gug_jaws`; the grab a guard can stop, round 46); from afar it throws a standing stone (`gug_stone`) and the face
  // speaks without a sound (`gug_grimace`), which takes the mind.
  gug: {
    gug_talons: own('sweep', { windup: 26, active: 7, recovery: 26, power: 0.8, poise: 0.7, range: [0, 2.5], reach: 1.4, radius: 0.5, height: 0.35, arc: [90, -30], lunge: 0, by: 'pawR' }, 'Two paws on one great arm rake across low from its right. Guard, or roll inside them.'),
    gug_fists: own('slam', { windup: 38, active: 6, recovery: 36, power: 1.3, poise: 1.6, range: [0, 2.4], reach: 1.3, radius: 0.75, height: 0.15, arc: [0, 0], lunge: 0, by: 'pawL' }, 'Its left arm lifts both paws and pounds the ground with them. Roll aside as they lift.'),
    gug_seize: own('seize', { windup: 32, active: 6, recovery: 10, power: 0.7, poise: 0.5, range: [0, 1.8], reach: 1.1, radius: 0.55, height: 0.3, arc: [30, -30], lunge: 0, follow: 'gug_jaws', by: 'pawR' }, 'Two paws close on you, and then the upright mouth bites. Guard the grab, or roll before they close.'),
    gug_jaws: link('bite', { windup: 22, active: 6, recovery: 38, power: 0.6, poise: 0.6, reach: 0.7, radius: 0.5, height: 0.55, arc: [0, 0], lunge: 0.2, by: 'jaws' }, 'What the paws hold the long mouth bites, side to side. Roll free before it closes.'),
    gug_stone: own('projectile', { windup: 56, active: 1, recovery: 44, power: 0.6, poise: 0.5, range: [2.2, 10], bolts: { speed: 9, radius: 0.6, at: [0.94, 2.91, 2.99] }, by: 'pawL', from: 'palmL' }, 'Two paws tear up a standing stone and throw it flat. Step aside on the lift.'),
    gug_grimace: own('gaze', { windup: 46, active: 24, recovery: 34, range: [2.2, 10], sanity: 0.45, by: 'head', from: 'mouth' }, 'It has no voice; its face speaks, brow and eye and mouth, and takes the mind. Break the sight.'),
  },
  // The bhole (id `dhole`; "The Dream-Quest of Unknown Kadath": known "only by dim rumour, from the rustling they make amongst mountains of
  // bones and the slimy touch they have when they wriggle past", "a great slippery length which grew alternately convex and concave with
  // wriggling", "the unendurable nuzzling of that loathsome and overfed bhole"; "Through the Gates of the Silver Key": "bleached, viscous",
  // one "levelled a bleached, viscous end at him"; docs/creature_models/dhole.md, decided 2026-12-21, Phase 16b). The blunt end closes on
  // you (`dhole_maw`), the length falls (`dhole_length`), it wriggles convex, concave, and nuzzles (`dhole_writhe`..`_3`); from afar the end
  // slings slime (`dhole_slime`) and it sinks and sends a ridge of earth down a line (`dhole_tunnel`: a wave in a lane, drawn as earth).
  dhole: {
    dhole_maw: own('bite', { windup: 20, active: 5, recovery: 22, power: 0.6, poise: 0.5, range: [0, 1.8], reach: 1.4, radius: 0.4, height: 0.6, arc: [0, 0], lunge: 0.6, by: 'maw' }, 'The blunt end darts out and closes with a wet suck. Guard, or stand a pace off.'),
    dhole_length: own('slam', { windup: 42, active: 6, recovery: 36, power: 1.1, poise: 1.5, range: [0, 2.4], reach: 1.3, radius: 0.75, height: 0.2, arc: [0, 0], lunge: 0, by: 'body' }, 'The whole slippery length rears, then falls along the ground on you. Roll aside as it rears.'),
    dhole_writhe: own('combo', { windup: 24, active: 8, recovery: 8, power: 0.3, poise: 0.5, range: [0, 2.4], reach: 1.2, radius: 0.5, height: 0.3, arc: [90, -20], lunge: 0.4, follow: 'dhole_writhe_2', by: 'body' }, 'The length wriggles one way, then the other, then nuzzles down at you. Guard twice, and roll the last.'),
    dhole_writhe_2: link('combo_2', { windup: 18, active: 8, recovery: 10, power: 0.3, poise: 0.5, reach: 1.2, radius: 0.5, height: 0.3, arc: [-90, 20], lunge: 0.3, follow: 'dhole_writhe_3', by: 'body' }),
    dhole_writhe_3: link('combo_3', { windup: 34, active: 6, recovery: 40, power: 0.5, poise: 1.2, reach: 1.1, radius: 0.85, height: 0.25, arc: [0, 0], lunge: 1, by: 'maw' }, 'The nuzzle that ends its wriggling comes down soft and heavy. Roll it, then strike.'),
    dhole_slime: own('spit', { windup: 44, active: 1, recovery: 38, power: 0.25, poise: 0.2, range: [2, 10], bolts: { speed: 8, lob: true, at: [0, 2.36, 1.6] }, pool: { radius: 1.5, life: 270, tick: 30, power: 0.08 }, by: 'maw', from: 'mouth' }, 'The raised end levels at you and slings slime that lies in a pool. Step aside once it flies, and keep off the pool.'),
    dhole_tunnel: own('quake', { windup: 48, active: 1, recovery: 44, power: 0.15, poise: 0.6, range: [2, 10], wave: { speed: 6, width: 0.9, reach: 12, lane: { half: 0.55, push: 1, look: 'earth' } }, by: 'tail' }, 'It sinks, and a ridge of earth runs out from it along the ground. Step off the ridge\'s line.'),
  },
  // The shantak ("The Dream-Quest of Unknown Kadath": "Winged and whirring", "larger than elephants and had heads like a horse's", "a noxious
  // horde of leering shantaks to whose wings still clung the rime and nitre of the nether pits", "titan gargoyles", "the scaly horror",
  // "tittering hilariously", they "fly screaming from the black burrows"; docs/creature_models/shantak.md, decided 2026-12-21, Phase 16b).
  // The horse's jaws snap (`shantak_bite`), the wings beat down (`shantak_buffet`), it stoops feet first (`shantak_stoop`) and skims in low
  // (`shantak_skim`), the head tosses, tosses and bites (`shantak_toss`..`_3`); from afar it screams (`shantak_scream`) and shakes the rime
  // and nitre off its wings (`shantak_nitre`).
  shantak: {
    shantak_bite: own('bite', { windup: 20, active: 5, recovery: 22, power: 0.55, poise: 0.5, range: [0, 1.8], reach: 1.2, radius: 0.4, height: 0.55, arc: [30, -10], lunge: 0.5, by: 'jaws' }, 'The horse\'s jaws snap down at you, the teeth bared. Guard.'),
    shantak_buffet: own('slam', { windup: 36, active: 6, recovery: 34, power: 0.85, poise: 1.2, range: [0, 2.2], reach: 1.2, radius: 0.85, height: 0.5, arc: [0, 0], lunge: 0, by: 'wings' }, 'It rears and both wings beat down on you in a gust. Roll aside as they lift.'),
    shantak_stoop: own('dive', { windup: 34, active: 10, recovery: 42, power: 1, poise: 1.6, range: [2, 9], reach: 1, radius: 0.9, height: 0.4, arc: [0, 0], lunge: 6.5, by: 'feet' }, 'From its hover it stoops onto you feet first. Roll out from under its shadow.'),
    shantak_skim: own('charge', { windup: 32, active: 16, recovery: 38, power: 0.8, poise: 1.6, range: [2.3, 10], reach: 1.2, radius: 0.7, height: 0.5, arc: [0, 0], lunge: 8.5, by: 'chest' }, 'It drops its head and skims in low, wings whirring, chest first. Roll aside as the head drops.'),
    shantak_toss: own('combo', { windup: 22, active: 6, recovery: 8, power: 0.2, poise: 0.3, range: [0, 2.4], reach: 1.3, radius: 0.45, height: 0.6, arc: [50, -20], lunge: 0.6, follow: 'shantak_toss_2', by: 'head' }, 'The long head tosses one way and back, then the jaws bite. Guard twice, and roll the bite.'),
    shantak_toss_2: link('combo_2', { windup: 16, active: 6, recovery: 10, power: 0.2, poise: 0.3, reach: 1.3, radius: 0.45, height: 0.6, arc: [-20, 50], lunge: 0.4, follow: 'shantak_toss_3', by: 'head' }),
    shantak_toss_3: link('combo_3', { windup: 32, active: 6, recovery: 40, power: 0.3, poise: 0.8, reach: 1.4, radius: 0.7, height: 0.45, arc: [0, 0], lunge: 1.2, by: 'jaws' }, 'The bite after the tossing comes late and long. Roll it, then strike.'),
    shantak_scream: own('roar', { windup: 50, active: 40, recovery: 34, range: [3, 10], sanity: 0.6, by: 'head', from: 'mouth' }, 'Its head lifts in a scream that takes the mind. Get stone between you; from afar, run from it.'),
    shantak_nitre: own('projectile_fan', { windup: 48, active: 1, recovery: 42, power: 0.1, poise: 0.1, range: [3, 10], bolts: { count: 3, spread: 40, speed: 9, radius: 0.24, at: [0, 2.8, 2.44] }, by: 'wings', from: 'wingtips' }, 'Its wings snap and shake off three shards of rime and nitre. Step between them.'),
  },
  // The Yekubian ("The Challenge from Beyond", Lovecraft's part: "a gigantic, pale-grey worm or centipede, as large around as a man and twice
  // as long, with a disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice", "the legs, or at least two pairs of
  // them, serving as arms", "a fan-shaped tail of some grey membrane", "a metal box of bizarre proportions and glassy, mirror-like surfaces";
  // Howard's: one "reared and toppled"; docs/creature_models/yekubian.md, decided 2026-12-22, Phase 18a). A fore leg rakes (`yekub_rake`),
  // the front pair clasps (`yekub_clasp`), the raised half falls and the tail comes round after it (`yekub_topple`, `_2`); from afar a thread
  // of lightning leaves its box (`yekub_spark`: the cubes' "threads of sapphire lightnings"), and it turns the box's mirror on you
  // (`yekub_mirror`), which takes the mind. It has no eye and no throat: nothing looks at you, and nothing cries.
  yekubian: {
    yekub_rake: own('sweep', { windup: 22, active: 6, recovery: 22, power: 0.3, poise: 0.4, range: [0, 3], reach: 1.35, radius: 0.42, height: 0.6, arc: [60, -30], lunge: 0.9, by: 'armR' }, 'One fore leg rakes across, quick and light. Guard it.'),
    yekub_clasp: own('grab', { windup: 38, active: 6, recovery: 42, power: 0.7, poise: 0.6, range: [0, 1.9], reach: 1.15, radius: 0.55, height: 0.6, arc: [35, -35], lunge: 0.3, by: 'arms' }, 'Its fore legs open to clasp you to it, and no guard holds them. Roll away as they open.'),
    yekub_topple: own('slam', { windup: 34, active: 6, recovery: 10, power: 0.3, poise: 0.8, range: [0, 3], reach: 1.45, radius: 0.6, height: 0.25, arc: [0, 0], lunge: 0.8, follow: 'yekub_topple_2', by: 'forebody' }, 'It rears and lets its raised length fall on you, and its tail comes round after. Roll aside, then roll the tail.'),
    yekub_topple_2: link('sweep', { windup: 26, active: 14, recovery: 38, power: 0.4, poise: 0.7, reach: 1.55, radius: 0.5, height: 0.25, arc: [-110, 40], lunge: 0, by: 'tail' }),
    yekub_spark: own('projectile', { windup: 48, active: 1, recovery: 40, power: 0.6, poise: 0.3, range: [3, 18], bolts: { speed: 12, radius: 0.22, at: [0, 1.1, 1.2] }, by: 'box', from: 'face' }, 'Harp strings, plucked, and a thread of blue lightning out of its metal box. Step off the line.'),
    yekub_mirror: own('gaze', { windup: 50, active: 26, recovery: 32, range: [3, 18], sanity: 0.5, by: 'box', from: 'face' }, 'It turns the mirror of its box on you, and what you see there is not yourself. Break the sight of it.'),
  },
} as const satisfies OwnTable;
