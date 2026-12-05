/**
 * The lesser tier's own blows (data/foeMoves.ts says what a standard enemy's own blows are and gathers this table). By roster id, each
 * creature's tale quoted above its blows; every blow's source, numbers and what performs it are in docs/creature_models/ (the ghoul's in
 * docs/CREATURE_MODELS.md, "Phase 2"; the rest in movesets_phase3.md). Pure data: no Three.js.
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const LESSER_FOE_MOVES = {
  // The ghoul ("Pickman's Model"; the ghouls of "The Dream-Quest of Unknown Kadath"): "a forward slumping, and a vaguely canine cast", "the
  // dog face with its pointed ears ... and drooling lips", "scaly claws", "half-hooved feet"; it gnaws what it finds in graveyards, and the
  // ghouls of the dream "meep" and "glibber". Its jaws snap (the old bite), both arms rake from its right round to its left (the old sweep),
  // it worries its prey with a rake, a backhand and a pounce that ends in the teeth (the old chain of three), it bounds in on all fours (the
  // old lunge's job); from afar it claws a bone or a shard of headstone out of the ground and hurls it, and it rears and glibbers, which
  // takes the mind and not the body.
  ghoul: {
    ghoul_snap: own('bite', { arc: [0, 0], by: 'jaw' }, 'The jaws come straight and quick, with no swing to warn of them. Guard, or keep a pace further off than it likes.'),
    ghoul_rake: own('sweep', { radius: 0.65, range: [0, 2.3], by: 'hands' }, 'Both arms rake from its right round to its left. Roll into them as they come, not away, and you are through.'),
    ghoul_worry: own('combo', { arc: [60, -45], reach: 1.2, radius: 0.45, lunge: 0.6, power: 0.75, follow: 'ghoul_worry_2', by: 'hands' }, 'It worries its prey: a rake, a backhand, then a pounce with the teeth. Guard the two claws, and roll the pounce.'),
    ghoul_worry_2: link('combo_2', { arc: [-60, 60], reach: 1.2, radius: 0.45, lunge: 0.4, power: 0.75, follow: 'ghoul_worry_3', by: 'hands' }),
    ghoul_worry_3: link('combo_3', { reach: 1.1, radius: 0.5, height: 0.5, lunge: 1.8, power: 1.35, poise: 1.4, by: 'jaw' }, 'The pounce that ends its worrying is the heavy one, a breath late. Roll it, then strike while it gathers itself.'),
    ghoul_bound: own('lunge', { arc: [0, 0], radius: 0.5, height: 0.45, lunge: 3.8, range: [2.3, 5.5], power: 1.15, poise: 1.1, by: 'jaw' }, 'It drops to all fours and bounds, the teeth last. Roll aside as its hands leave the ground, and it lands past you.'),
    ghoul_bone: own('projectile', { windup: 48, range: [4.5, 11], power: 0.4, poise: 0.4, bolts: { speed: 11, radius: 0.26 }, by: 'hands', from: 'palmR' }, 'It claws a bone from the ground and hurls it. You hear it dig: turn, and step off the line of the throw.'),
    // (its toll of the mind 0.35 of the roar's, 2026-12-02, Phase 3, the lead's call: at `RANK.afarGap`'s 10 s its packs of four and six take no
    // more than 3% more of the mind than their old blows did, tests/foeAfar.test.ts; at the roar's whole toll, 8% more)
    ghoul_glibber: own('roar', { windup: 40, active: 24, range: [2.4, 11], sanity: 0.35, by: 'head', from: 'mouth' }, 'Its meeping and glibbering take the mind, not the body. Put stone between you, or strike it while it cries.'),
  },
  // The reanimated corpse ("Herbert West—Reanimator"): "white and like a malformed ape or anthropomorphic fiend", "a watchman having been
  // clawed to death", "it beat its head against the walls of a padded cell", "the steady rattling at the back door", "seized on Herbert West
  // ... and tore him to pieces", "removing the stones quietly, one by one, from the centuried wall", "the most appalling and daemoniac
  // succession of cries". One hand claws (the old sweep's job), both seize and tear past any guard (the old grab), both fists hammer as on a
  // door and the head is beaten in after them; from afar it heaves a stone torn from a wall, and the scream of the dead takes the mind.
  reanimated_corpse: {
    corpse_claw: own('sweep', { windup: 20, active: 5, recovery: 22, power: 0.7, poise: 0.4, range: [0, 2.2], reach: 1.1, radius: 0.4, height: 0.65, arc: [55, -25], lunge: 0.3, by: 'handR' }, 'One hand claws down across you, quick and light: so it clawed the watchman. Guard it, or step back a pace.'),
    corpse_seize: own('grab', { windup: 34, recovery: 44, power: 1.4, range: [0, 1.8], reach: 1.05, radius: 0.55, arc: [40, -40], lunge: 0.5, by: 'hands' }, 'Both arms reach to seize and tear, and no guard holds them. Roll away as its hands open.'),
    corpse_batter: own('slam', { windup: 26, recovery: 8, power: 0.55, poise: 0.5, range: [0, 2.2], reach: 1, radius: 0.45, height: 0.55, lunge: 0.4, follow: 'corpse_batter_2', by: 'hands' }, 'It hammers both fists down as on a door, then beats its head into you. Guard the fists; roll the head.'),
    corpse_batter_2: link('bite', { windup: 16, recovery: 40, power: 0.65, poise: 0.45, reach: 0.95, radius: 0.42, height: 0.8, arc: [0, 0], lunge: 0.5, by: 'head' }),
    corpse_stone: own('projectile', { windup: 54, recovery: 40, power: 0.45, poise: 0.3, range: [2.2, 10], bolts: { speed: 8.5, radius: 0.34, lob: true }, by: 'hands', from: 'palmR' }, 'It wrenches a stone from the ground and heaves it high; it falls where you stood. Keep moving when you hear it.'),
    corpse_scream: own('roar', { windup: 44, active: 30, range: [2, 10], sanity: 0.6, by: 'head', from: 'mouth' }, 'The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.'),
  },
  // The cultist ("The Call of Cthulhu"; in the demo, of "A Tale of the Deep"), the swamp's worshipper as the tale has him (2026-12-03, the
  // author's rule: the tale's words, not the painted robe or the field note's hooded man): "Void of clothing", "braying, bellowing and writhing
  // about a monstrous ring-shaped bonfire"; they "leaped and twisted", "the ring of worshipers jumped and roared", their motion "from left to
  // right in endless bacchanals"; "Animal fury and orgiastic license here whipped themselves to demoniac heights by howls and squawking
  // ecstasies", then "a well-drilled chorus of hoarse voices would rise in singsong chant" the chant "Ph'nglui mglw'nafh Cthulhu R'lyeh
  // wgah'nagl fhtagn"; at the raid "Wild blows were struck"; "Besides nameless rites and human sacrifices", "the oddly marred bodies of the
  // helpless squatters". It holds nothing (2026-12-04, the author: "don't invent anything": the knife its sacrifices were thought to give it
  // is gone, and the reaches with it): its "Wild blows" are its fists. The right fist swung across (the old sweep's job), both raised and
  // clubbed down as at an altar, the rite's blows from left to right and back end in a leap and a fist driven down (the old chain), a wild
  // rush bowls the investigator off their feet (the old lunge's job); from afar its frenzy's howling, and the chant. (The blows keep their
  // names: a cut, a rite; the rush and the chant begin where its shorter blows leave off, 2.1 m.)
  cthulhu_cultist: {
    cultist_cut: own('sweep', { windup: 18, active: 5, recovery: 20, power: 0.9, poise: 0.5, range: [0, 2.1], reach: 0.95, radius: 0.38, height: 0.62, arc: [65, -35], lunge: 0.4, by: 'handR' }, 'Its fist comes across, wild and short. Guard it; there is little weight behind it.'),
    cultist_offering: own('slam', { windup: 36, recovery: 36, power: 1.5, poise: 1, range: [0, 1.75], reach: 0.85, radius: 0.5, height: 0.7, by: 'handR' }, 'It raises both fists over its head and clubs them down, late and straight. Step aside, then strike.'),
    cultist_rite: own('combo', { windup: 22, power: 0.8, poise: 0.6, range: [0, 2.2], reach: 1.05, radius: 0.45, arc: [-70, 50], lunge: 0.7, follow: 'cultist_rite_2', by: 'handR' }, 'Its rite turns left to right: a blow, a blow back, then a leap and a fist driven down. Guard the blows, roll the leap.'),
    cultist_rite_2: link('combo_2', { windup: 16, power: 0.8, poise: 0.6, reach: 1.05, radius: 0.45, arc: [60, -70], lunge: 0.5, follow: 'cultist_rite_3', by: 'handR' }),
    cultist_rite_3: link('combo_3', { windup: 30, recovery: 38, power: 1.5, poise: 1.3, reach: 1.1, radius: 0.6, height: 0.45, lunge: 1.6, by: 'handR' }, 'The rite ends in a leap and a fist driven down, a breath late. Roll as it leaves the ground, then strike as it lands.'),
    cultist_jostle: own('lunge', { windup: 30, power: 1, poise: 1, range: [2.1, 5.5], reach: 1, radius: 0.5, height: 0.6, arc: [0, 0], lunge: 3.4, push: 1.6, by: 'chest' }, 'It runs at you shoulder first, to jostle you off your feet. Roll aside as it starts its run.'),
    cultist_chant: own('roar', { windup: 46, active: 36, range: [2.1, 12], sanity: 0.75, by: 'head', from: 'mouth' }, 'The chant it cannot pronounce takes the mind. Put a wall between you, or cut it short.'),
    cultist_howl: own('roar', { windup: 42, active: 20, recovery: 30, range: [4, 12], sanity: 0.4, by: 'head', from: 'mouth' }, 'It howls in its frenzy, and the mind reels. You hear it bellow first: put stone between you, or strike it as it howls.'),
  },
  // The Exham troglodyte ("The Rats in the Walls"): "mostly lower than the Piltdown man in the scale of evolution, but in every case
  // definitely human", "primitive semi-apedom", "The quadruped things—with their occasional recruits from the biped class—had been kept in
  // stone pens", "All the bones were gnawed, mostly by rats, but somewhat by others of the half-human drove", the skeletons "in postures of
  // daemoniac frenzy"; and Delapore, gone down to what his line was, found "crouching in the blackness over the plump, half-eaten body of
  // Captain Norrys", babbling "Ungl . . . nngl . . . rrrlh . . . chchch". It gnaws from all fours (the old bite), seizes and drags its prey
  // down to feed (the old grab), flails in a frenzy and falls on its prey with its teeth (its chain); from afar it lobs a skull from the
  // bone-heaps, and gibbers in the speech its kind has lost.
  exham_troglodyte: {
    trog_gnaw: own('bite', { recovery: 24, power: 0.85, poise: 0.4, range: [0, 2], reach: 1, radius: 0.38, height: 0.35, arc: [25, -25], lunge: 0.5, by: 'jaw' }, 'It gnaws low and quick from all fours, as the drove gnawed the bones of its pens. Guard low, or step back a pace.'),
    trog_drag: own('grab', { windup: 32, recovery: 44, power: 1.4, poise: 0.55, range: [0, 1.8], reach: 1, radius: 0.5, height: 0.45, arc: [60, -20], lunge: 0.6, by: 'hands' }, 'It seizes and drags you down to feed, and no guard holds it. Roll away as its arms open.'),
    trog_frenzy: own('sweep', { recovery: 8, power: 0.55, poise: 0.4, range: [0, 2], reach: 1.1, radius: 0.45, height: 0.55, arc: [45, -70], follow: 'trog_frenzy_2', by: 'hands' }, 'In its frenzy it flails both arms down, then falls on you with its teeth. Guard the arms, and roll the fall.'),
    trog_frenzy_2: link('bite', { recovery: 36, power: 0.6, poise: 0.45, reach: 1, radius: 0.42, height: 0.4, arc: [0, 0], lunge: 0.9, by: 'jaw' }),
    trog_gibber: own('roar', { windup: 48, active: 18, recovery: 32, range: [2, 9], sanity: 0.5, by: 'head', from: 'mouth' }, 'It gibbers in the speech its kind has lost, and the mind goes with it. Put stone between you, or strike it quiet.'),
    trog_skull: own('projectile', { windup: 44, recovery: 42, power: 0.4, poise: 0.3, range: [2, 9], bolts: { speed: 8, radius: 0.3, lob: true }, by: 'handR', from: 'palmR' }, 'It lobs a gnawed skull from the heaps; it comes down where you stood. Keep moving and it falls behind you.'),
  },
  // The rat swarm ("The Rats in the Walls"): "the lean, filthy, ravenous army which had swept all before it and devoured fowl, cats, dogs,
  // hogs, sheep, and even two hapless human beings before its fury was spent"; "the verminous slithering of ravenous, gigantic rats",
  // "scampering and milling", "stampeding". A swarm: its jaws are one blow (the old bite), struck again and again as it floods over
  // its prey; nothing more is forced on it (tests/foeMovesets.test.ts, its exception).
  rat_swarm: {
    rats_devour: own('bite', { active: 8, recovery: 18, power: 0.85, poise: 0.5, range: [0, 1.7], reach: 0.8, radius: 0.6, arc: [40, -40], lunge: 0.8, by: 'jaw' }, 'Lean jaws gnaw as the swarm runs over your feet. Roll out of it, and strike while it mills.'),
  },
  // The moon-bog wraith ("The Moon-Bog"): "strange airy beings in white, half-indeterminate in nature", "Half gliding, half floating in the air,
  // the white-clad bog-wraiths were slowly retreating toward the still waters", "Their waving translucent arms, guided by the detestable
  // piping of those unseen flutes, beckoned in uncanny rhythm", and "a throng of lurching laborers who followed doglike with blind, brainless,
  // floundering steps"; "The flutes piped horribly"; the laborers "vanished amidst a tiny vortex of unwholesome bubbles" and "sank heavily out
  // of sight in that sullen pool". It works on the mind from where it is: its flutes pipe (the old roar), its arms beckon and the body follows
  // them, and it draws under only one who comes into its arms (the old grab); nothing more is forced on it (its exception).
  moon_bog_wraith: {
    wraith_pipes: own('roar', { windup: 40, active: 14, range: [3, 12], sanity: 1, by: 'veil', from: 'face' }, 'Its flutes pipe and the mind follows them. Put stone between you, or strike it while it pipes.'),
    wraith_beckon: own('roar', { windup: 44, active: 40, range: [3, 11], sanity: 0.9, pull: { speed: 2.4, range: 11 }, by: 'arms', from: 'face' }, 'Its arms beckon, and the body follows them to the water. Walk away against it: it cannot hold one who keeps walking.'),
    wraith_drown: own('grab', { windup: 38, active: 10, recovery: 44, power: 1.35, poise: 0.55, range: [0, 2], reach: 1, radius: 0.6, height: 0.45, arc: [60, -60], by: 'arms' }, 'Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.'),
  },
} as const satisfies OwnTable;
