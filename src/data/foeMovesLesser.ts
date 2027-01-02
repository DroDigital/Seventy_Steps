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
    ghoul_glibber: own('roar', { windup: 40, active: 24, range: [2.4, 11], sanity: 0.35, by: 'head', from: 'mouth' }, 'Its meeping and glibbering take the mind, not the body. Put stone between you, and let it cry.'),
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
    corpse_scream: own('roar', { windup: 44, active: 30, range: [2, 10], sanity: 0.6, by: 'head', from: 'mouth' }, 'The scream of the dead takes the mind, not the body. Put a wall between you; from afar, run out of its hearing.'),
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
    cultist_offering: own('slam', { windup: 36, recovery: 36, power: 1.5, poise: 1, range: [0, 1.75], reach: 0.85, radius: 0.5, height: 0.7, by: 'handR' }, 'It raises both fists over its head and clubs them down, late and straight. Step back from them, then strike.'),
    cultist_rite: own('combo', { windup: 22, power: 0.8, poise: 0.6, range: [0, 2.2], reach: 1.05, radius: 0.45, arc: [-70, 50], lunge: 0.7, follow: 'cultist_rite_2', by: 'handR' }, 'Its rite turns left to right: a blow, a blow back, then a leap and a fist driven down. Guard the blows, roll the leap.'),
    cultist_rite_2: link('combo_2', { windup: 16, power: 0.8, poise: 0.6, reach: 1.05, radius: 0.45, arc: [60, -70], lunge: 0.5, follow: 'cultist_rite_3', by: 'handR' }),
    cultist_rite_3: link('combo_3', { windup: 30, recovery: 38, power: 1.5, poise: 1.3, reach: 1.1, radius: 0.6, height: 0.45, lunge: 1.6, by: 'handR' }, 'The rite ends in a leap and a fist driven down, a breath late. Roll as it leaves the ground, then strike as it lands.'),
    cultist_jostle: own('lunge', { windup: 30, power: 1, poise: 1, range: [2.1, 5.5], reach: 1, radius: 0.5, height: 0.6, arc: [0, 0], lunge: 3.4, push: 1.6, by: 'chest' }, 'It runs at you shoulder first, to jostle you off your feet. Roll aside as it starts its run.'),
    cultist_chant: own('roar', { windup: 46, active: 36, range: [2.1, 12], sanity: 0.75, by: 'head', from: 'mouth' }, 'The chant it cannot pronounce takes the mind. Put a wall between you, and let it chant.'),
    cultist_howl: own('roar', { windup: 42, active: 20, recovery: 30, range: [4, 12], sanity: 0.4, by: 'head', from: 'mouth' }, 'It howls in its frenzy, and the mind reels. You hear it bellow first: put stone between you then.'),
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
    trog_gibber: own('roar', { windup: 48, active: 18, recovery: 32, range: [2, 9], sanity: 0.5, by: 'head', from: 'mouth' }, 'It gibbers in the speech its kind has lost, and the mind goes with it. Put stone between you; from afar, run from it.'),
    trog_skull: own('projectile', { windup: 44, recovery: 42, power: 0.4, poise: 0.3, range: [2, 9], bolts: { speed: 8, radius: 0.3, lob: true }, by: 'handR', from: 'palmR' }, 'It lobs a gnawed skull from the heaps; it comes down where you stood. Keep moving and it falls behind you.'),
  },
  // The Deep One ("The Shadow over Innsmouth"; docs/creature_models/deep_one.md, decided 2026-12-07, Phase 9): "their long paws were webbed",
  // "They hopped irregularly, sometimes on two legs and sometimes on four", "the bobbing heads and flailing arms", "Them things liked human
  // sacrifices", "croaking, baying voices". One long paw rakes across (the old sweep's job), both seize and it hops back toward the water
  // with what they hold, both arms flail down and it comes down on all four onto its prey, it hops in on all four to close (the old lunge's
  // job); from afar a gout of sea-water from the wide mouth (invented, kin to Mother Hydra's), and it bays.
  deep_one: {
    deep_rake: own('sweep', { windup: 18, active: 5, recovery: 22, power: 0.6, poise: 0.4, range: [0, 2.3], reach: 1.3, radius: 0.4, height: 0.55, arc: [55, -30], lunge: 0.3, by: 'handR' }, 'One long webbed paw rakes across from its crouch, the claws first. Guard it, or step back a pace.'),
    deep_drag: own('grab', { windup: 32, active: 6, recovery: 44, power: 1.2, poise: 0.55, range: [0, 1.8], reach: 1, radius: 0.5, height: 0.5, arc: [40, -40], leap: 0.9, by: 'hands' }, 'Both paws seize, and it hops back toward the water with what they hold. No guard holds it: roll as the paws go wide.'),
    deep_flail: own('combo', { windup: 22, recovery: 8, power: 0.4, poise: 0.4, range: [0, 2.2], reach: 1.05, radius: 0.45, height: 0.6, arc: [45, -45], lunge: 0.4, follow: 'deep_flail_2', by: 'hands' }, 'Both arms flail down at you, then it hops in and comes down on all four. Guard the arms, and roll the fall.'),
    deep_flail_2: link('combo_3', { windup: 24, recovery: 36, power: 0.6, poise: 0.6, reach: 1, radius: 0.55, height: 0.35, arc: [0, 0], lunge: 1.3, by: 'hands' }),
    deep_hop: own('lunge', { windup: 30, active: 10, recovery: 34, power: 0.9, poise: 0.9, range: [2.1, 5.2], reach: 1, radius: 0.5, height: 0.45, arc: [0, 0], lunge: 3.4, by: 'hands' }, 'It drops to all four and hops at you, the paws first. Roll aside as it gathers itself.'),
    deep_gout: own('projectile', { windup: 40, recovery: 40, power: 0.3, poise: 0.3, range: [2, 9], bolts: { speed: 9, radius: 0.28, lob: true }, by: 'jaw', from: 'mouth' }, 'Its throat swells and the gills stand out: a gout of sea-water follows. Keep moving and it falls behind you.'),
    deep_bay: own('roar', { windup: 44, active: 22, recovery: 30, range: [2, 9], sanity: 0.45, by: 'head', from: 'mouth' }, 'It throws its head back and bays, and the mind reels. Put stone between you; from afar, run out of its hearing.'),
  },
  // The Innsmouth hybrid ("The Shadow over Innsmouth": Joe Sargent, and the town's hunt; docs/creature_models/innsmouth_hybrid.md): hands
  // "large and heavily veined", the fingers "curl closely into the huge palm"; "lanterns bobbing in the darkness"; at the door "a firm knock",
  // "with growing insistence", then "a violent battering"; "croaking and jabbering in some hateful guttural patois". The curled hand swung
  // across (the old sweep's job), both large hands close on the prey (the old grab), two knocks of the fist and its weight thrown in at the
  // shoulder (the old chain); from afar a lantern flung (the throw invented), and its jabbering.
  innsmouth_hybrid: {
    hybrid_cuff: own('sweep', { windup: 18, active: 5, recovery: 22, power: 0.9, poise: 0.6, range: [0, 3], reach: 1.15, radius: 0.42, height: 0.62, arc: [60, -35], lunge: 0.8, by: 'handR' }, 'The huge hand swings across, the short fingers curled into the palm. Guard it; it is quick, not heavy.'),
    hybrid_seize: own('grab', { windup: 32, active: 6, recovery: 44, power: 1.4, poise: 0.6, range: [0, 1.8], reach: 1, radius: 0.55, height: 0.6, arc: [35, -35], lunge: 0.4, by: 'hands' }, 'Both large hands close on you, and no guard holds them. Roll away as they rise.'),
    hybrid_knock: own('combo', { windup: 22, recovery: 6, power: 0.7, poise: 0.6, range: [0, 3], reach: 1.1, radius: 0.42, height: 0.65, arc: [10, -10], lunge: 1, follow: 'hybrid_knock_2', by: 'handR' }, 'Two firm knocks of the fist, then its whole weight at the shoulder. Guard the knocks, and roll the battering.'),
    hybrid_knock_2: link('combo_2', { windup: 16, recovery: 8, power: 0.7, poise: 0.6, reach: 1.1, radius: 0.42, height: 0.65, arc: [10, -10], lunge: 0.4, follow: 'hybrid_batter', by: 'handR' }),
    hybrid_batter: link('combo_3', { windup: 30, recovery: 38, power: 1.4, poise: 1.4, reach: 1, radius: 0.6, height: 0.6, arc: [0, 0], lunge: 1.2, push: 1.2, by: 'chest' }, 'The knocking turns to a battering: its whole weight comes in at the shoulder, a breath late. Roll it, then strike.'),
    hybrid_lantern: own('projectile', { windup: 48, recovery: 40, power: 0.4, poise: 0.3, range: [3, 9], bolts: { speed: 8.5, radius: 0.28, lob: true }, by: 'handL', from: 'palmL' }, 'It swings a lantern back and flings it underhand; it comes down where you stood. Keep moving and it falls behind you.'),
    hybrid_jabber: own('roar', { windup: 44, active: 20, recovery: 30, range: [3, 9], sanity: 0.4, by: 'head', from: 'mouth' }, 'It croaks and jabbers in its guttural patois, and the mind goes with it. Put stone between you, and let it jabber.'),
  },
  // The priest of the Esoteric Order of Dagon ("The Shadow over Innsmouth"; docs/creature_models/dagon_priest.md): "robed, shambling form",
  // "humped, tiaraed", "almost hopping"; "the haowlin' night arter night from the churches an' Order o' Dagon Hall"; Obed's "thingumajig made
  // aout o' lead" that "ud bring up the fish things", dropped "with the right kind o' prayers an' sech". The tale gives it no blow of the
  // body: its close blows are invented and light (a paw out of the sleeve, a humped hop, the sleeves and a bow of the tiara's peak). From
  // afar the lead charm dropped with prayers brings up a Deep One and takes a little of the mind (decided 2026-12-07, Phase 9, §15), the
  // Order's howling, and the rite, the sea rising under the feet, in place of the old bolt the tale does not give. (`order_*`: `priest_*` is
  // the Leng high priest's.)
  dagon_priest: {
    order_paw: own('sweep', { windup: 18, active: 5, recovery: 22, power: 0.5, poise: 0.4, range: [0, 2.2], reach: 1.1, radius: 0.38, height: 0.6, arc: [50, -30], lunge: 0.3, by: 'handR' }, 'A webbed paw sweeps out of the wide sleeve. It is light: guard it, or step back.'),
    order_hop: own('slam', { windup: 30, active: 5, recovery: 34, power: 0.9, poise: 0.9, range: [0, 3], reach: 1.1, radius: 0.6, height: 0.4, arc: [0, 0], lunge: 1, by: 'robe' }, 'It crouches and hops onto you, the robes flung out. Roll aside as it comes down, then strike.'),
    order_sleeves: own('combo', { windup: 22, recovery: 8, power: 0.45, poise: 0.4, range: [0, 3], reach: 1.05, radius: 0.48, height: 0.6, arc: [40, -40], lunge: 0.9, follow: 'order_bow', by: 'hands' }, 'Both robed arms come down over you, then it bows and drives the tiara\'s peak in. Guard the arms, and roll the bow.'),
    order_bow: link('combo_3', { windup: 26, recovery: 36, power: 0.65, poise: 0.6, reach: 1, radius: 0.5, height: 0.55, arc: [0, 0], lunge: 0.6, by: 'tiara' }, 'Its bow ends its blows: the tiara\'s peak driven down, a breath late. Roll it, then strike its back.'),
    order_call: own('summon', { windup: 48, active: 1, recovery: 34, range: [3, 10], sanity: 0.3, by: 'handR', from: 'palmR' }, 'It drops its lead charm and prays; a Deep One comes up where it falls. Strike while it prays, or make ready for two.'),
    order_chant: own('roar', { windup: 46, active: 30, recovery: 30, range: [3, 10], sanity: 0.6, by: 'head', from: 'mouth' }, "The Order's howling takes the mind. Put a wall between you; from afar, run out of its hearing."),
    order_rite: own('great_mark', { windup: 44, recovery: 40, power: 0.6, poise: 0.6, range: [3, 10], marks: { delay: 50, radius: 1.4 }, by: 'handR' }, 'It points, and the sea rises under your feet a moment later. When the ground darkens, leave it.'),
  },
  // The winged hybrid ("The Festival"; docs/creature_models/winged_hybrid.md, decided 2026-12-07, Phase 10): "hybrid winged things ... not
  // altogether crows, nor moles, nor buzzards, nor ants, nor vampire bats, nor decomposed human beings"; "They flopped limply along, half with
  // their webbed feet and half with their membraneous wings"; "noxious muffled flutterings in the foetid darkness". They are tame mounts: the
  // tale gives them no harm, and every blow is invented, fitting. The buzzard's beak tears once; it heaves up on its wings and flops its weight
  // down (the old grab's job: nothing in the tale seizes); the webbed feet rake in a hop and a wing's wrist-claw hooks; it beats up and comes
  // down feet first (the old dive); from afar the buzzard's retch, and a shriek no sound brain will remember.
  winged_hybrid: {
    festival_beak: own('bite', { windup: 18, active: 5, recovery: 22, power: 0.6, poise: 0.4, range: [0, 2], reach: 1.2, radius: 0.4, height: 0.95, arc: [10, -10], lunge: 0.5, by: 'beak' }, 'The long bare neck darts and the hooked beak tears once. Guard it; it is quick, not heavy.'),
    festival_flop: own('lunge', { windup: 34, active: 6, recovery: 40, power: 1.2, poise: 1.1, range: [0, 3], reach: 1.1, radius: 0.75, height: 0.45, arc: [0, 0], lunge: 1, by: 'wings' }, 'It heaves up on both wings and flops its whole weight down on you. Roll out from under as the wings go up.'),
    festival_claw: own('combo', { windup: 20, recovery: 6, power: 0.45, poise: 0.4, range: [0, 3], reach: 1.1, radius: 0.45, height: 0.35, arc: [20, -20], lunge: 0.8, follow: 'festival_claw_2', by: 'feet' }, 'It hops and the webbed feet rake at you, then a wing comes round, the claw at its wrist. Guard the feet; roll the wing.'),
    festival_claw_2: link('combo_3', { windup: 22, recovery: 34, power: 0.65, poise: 0.6, reach: 1.2, radius: 0.5, height: 0.55, arc: [60, 10], lunge: 0.4, by: 'wings' }, 'The wing comes round after the feet, the hooked claw at its wrist, a breath late. Roll it, then strike.'),
    festival_swoop: own('dive', { windup: 46, active: 10, recovery: 40, power: 1.3, poise: 1.75, range: [3, 7], reach: 1, radius: 0.9, height: 0.4, arc: [0, 0], lunge: 5.5, aloft: [8, 44], by: 'feet' }, 'It beats up heavily and comes down on you feet first. A shot brings it down; else roll as it drops.'), // (2026-12-25, eased after it was played: poise 1.6 to 1.75. At the lighter damage it no longer staggered at one blow, and a pack that never staggers whom it strikes lands more blows: four of them took more than before)
    festival_retch: own('spit', { windup: 44, recovery: 38, power: 0.35, poise: 0.3, range: [3, 9], bolts: { speed: 8, radius: 0.32 }, pool: { radius: 1.1, life: 180, power: 0.15 }, by: 'beak', from: 'mouth' }, 'Its neck pumps and it throws up a foul mess at you, which lies a while where it falls. Keep moving, and keep out of it.'),
    festival_shriek: own('roar', { windup: 46, active: 24, recovery: 30, range: [3, 9], sanity: 0.15, by: 'beak', from: 'mouth' }, 'It spreads its wings and shrieks, a sound no sound brain will remember. Put stone between you, and wait it out.'),
  },
  // The Martense degenerate ("The Lurking Fear"; docs/creature_models/martense_degenerate.md, decided 2026-12-08, Phase 11): "a filthy
  // whitish gorilla thing with sharp yellow fangs and matted fur", "only a claw. But what a claw!", "a heavy arm or fore leg", "the ravages
  // of daemon teeth and talons", "horribly mangled, chewed, and clawed", "rat-like scurrying", "dropped from an overhanging tree", "those
  // eyes still stared with vacuous viciousness", and "They were so hideously silent". The fangs snap (the old bite), one heavy forelimb rakes
  // across (the old sweep), the talons tear left and right and the teeth worry after (the old chain), it springs in on all fours; from afar
  // it heaves a clod of its burrow's loam (invented, fitting), and it stares, silent (the gaze, never a howl).
  martense_degenerate: {
    martense_fang: own('bite', { active: 5, recovery: 20, power: 0.65, poise: 0.5, range: [0, 1.8], reach: 1.05, radius: 0.4, height: 0.9, arc: [0, 0], lunge: 0.6, by: 'jaw' }, 'Its snout drops forward and the yellow fangs snap at your face. Guard it; it is quick, not heavy.'),
    martense_claw: own('sweep', { windup: 24, active: 6, recovery: 24, power: 1, poise: 0.8, range: [0, 2.2], reach: 1.2, radius: 0.5, height: 0.6, arc: [70, -50], lunge: 0.4, by: 'handR' }, 'It rears and rakes one heavy clawed arm wide across you. Roll in under the arm as it comes.'),
    martense_tear: own('combo', { windup: 20, power: 0.6, poise: 0.5, range: [0, 2.2], reach: 1.1, radius: 0.45, height: 0.55, arc: [-60, 40], lunge: 0.6, follow: 'martense_tear_2', by: 'handL' }, 'Its talons tear from the left, then the right, then it comes in with the teeth. Guard the claws; roll the teeth.'),
    martense_tear_2: link('combo_2', { power: 0.6, poise: 0.5, reach: 1.1, radius: 0.45, height: 0.55, arc: [60, -40], lunge: 0.5, follow: 'martense_tear_3', by: 'handR' }),
    martense_tear_3: link('combo_3', { windup: 36, power: 1.1, poise: 1.2, reach: 1.05, radius: 0.5, height: 0.45, lunge: 1.4, by: 'jaw' }, 'It ends its tearing teeth first, to worry and chew, a breath late. Roll it, then strike while it chews.'),
    martense_drop: own('lunge', { windup: 28, power: 1, poise: 1, range: [2.2, 5.5], reach: 1, radius: 0.5, height: 0.3, arc: [0, 0], lunge: 3.6, by: 'hands' }, 'It drops flat on all fours and springs in low, talons first. Roll aside as it flattens, and it lands past you.'),
    martense_clod: own('projectile', { windup: 50, recovery: 40, power: 0.45, poise: 0.3, range: [2.2, 12], bolts: { speed: 7.5, radius: 0.3, lob: true }, by: 'handR', from: 'palmR' }, 'It rakes up a clod of its burrow and heaves it high; it falls where you stood. You hear it dig: keep moving.'),
    martense_stare: own('gaze', { windup: 40, active: 24, recovery: 30, range: [2.2, 12], sanity: 0.4, by: 'head', from: 'eyeL' }, 'It freezes and stares, one eye blue, one brown, and makes no sound. Get behind stone, out of its sight.'),
  },
  // The Gnoph-keh ("Polaris"; "The Horror in the Museum"; docs/creature_models/gnoph_keh.md, decided 2026-12-16, Phase 13a): "the hairy,
  // long-armed, cannibal Gnophkehs"; "the sharp horn of Gnoph-keh, the hairy myth-thing of the Greenland ice, that walked sometimes on two
  // legs, sometimes on four, and sometimes on six." Its horn and cannibal jaws gore quick (the old bite), it rears onto two legs to rake
  // one long upper arm wide (the old sweep), a three-beat maul strikes with upper-left, middle-right and both long arms crashing down (the
  // old chain), it drops onto all six limbs to rush horn-first; from afar it rips up a jagged chunk of glacier ice and heaves it, and rears
  // upright to howl across the ice.
  gnoph_keh: {
    gnoph_gore: own('bite', { windup: 18, active: 5, recovery: 22, power: 0.75, poise: 0.5, range: [0, 2.2], reach: 1.15, radius: 0.42, height: 0.72, arc: [0, 0], lunge: 0.9, by: 'horn' }, 'Its snout drops low and the sharp horn lunges forward with the jaws. Guard it; it is quick, not heavy.'),
    gnoph_sweep: own('sweep', { windup: 26, active: 7, recovery: 26, power: 0.95, poise: 0.8, range: [0, 2.4], reach: 1.35, radius: 0.55, height: 0.65, arc: [75, -60], lunge: 0.5, by: 'armR' }, 'It rears onto its hind legs and rakes one long arm wide across you. Roll in under the arm as it comes.'),
    gnoph_maul: own('combo', { windup: 20, active: 6, recovery: 8, power: 0.6, poise: 0.5, range: [0, 2.3], reach: 1.25, radius: 0.45, height: 0.62, arc: [-65, 40], lunge: 0.6, follow: 'gnoph_maul_2', by: 'armL' }, 'Upper claw, middle rib-claw, then both long arms crashing down together. Guard the first two; roll the crash.'),
    gnoph_maul_2: link('combo_2', { windup: 16, active: 6, recovery: 8, power: 0.6, poise: 0.5, reach: 1.15, radius: 0.44, height: 0.52, arc: [55, -45], lunge: 0.5, follow: 'gnoph_maul_3', by: 'midArmR' }),
    gnoph_maul_3: link('combo_3', { windup: 32, active: 6, recovery: 38, power: 1.1, poise: 1.2, reach: 1.25, radius: 0.58, height: 0.48, arc: [0, 0], lunge: 1.3, by: 'arms' }, 'Both long arms crash down together to end its maul, a breath late. Roll aside, then strike its back.'),
    gnoph_rush: own('lunge', { windup: 30, active: 10, recovery: 34, power: 0.9, poise: 1, range: [2.2, 5.5], reach: 1.15, radius: 0.52, height: 0.46, arc: [0, 0], lunge: 3.2, by: 'horn' }, 'It drops onto all six limbs and rushes low, its sharp horn ahead. Roll aside as its shoulders coil.'),
    gnoph_ice: own('projectile', { windup: 48, recovery: 40, power: 0.45, poise: 0.35, range: [2.2, 11], bolts: { speed: 10.5, radius: 0.3 }, by: 'armR', from: 'clawR' }, 'It rips a jagged shard of glacier ice from the crust and heaves it straight. You hear the ice crack: step off its line.'),
    gnoph_howl: own('roar', { windup: 44, active: 24, recovery: 32, range: [2.2, 11], sanity: 0.4, by: 'head', from: 'mouth' }, 'It rears upright, spreads all four upper limbs and howls across the ice. Put stone between you, and wait it out.'),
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
      wraith_pipes: own('roar', { windup: 40, active: 14, range: [3, 12], sanity: 1, by: 'veil', from: 'face' }, 'Its flutes pipe and the mind follows them. Put stone between you until they fall silent.'),
      wraith_beckon: own('roar', { windup: 44, active: 40, range: [3, 11], sanity: 0.9, pull: { speed: 2.4, range: 11 }, by: 'arms', from: 'face' }, 'Its arms beckon, and the body follows them to the water. Put stone between you; from afar, run from it.'),
      wraith_drown: own('grab', { windup: 38, active: 10, recovery: 44, power: 1.35, poise: 0.55, range: [0, 2], reach: 1, radius: 0.6, height: 0.45, arc: [60, -60], by: 'arms' }, 'Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.'),
    },
  // The Nameless City Reptile ("The Nameless City"; docs/creature_models/nameless_city_reptile.md, decided 2026-12-17, Phase 14a): "body lines
  // suggesting sometimes the crocodile, sometimes the seal", "fore legs bore delicate and evidently flexible feet curiously like human hands
  // and fingers", "colossal and protuberant a forehead, yet the horns and the noselessness and the alligator-like jaw", "a nightmare horde
  // of rushing devils". Alligator jaws snap quick (`nameless_snap`), its sinuous tail whips broad and heavy (`nameless_tail`), a low rushing
  // corridor bound (`nameless_rush`), delicate human-like forehands rake twice before leaping in with the jaws (`nameless_rend`..`_3`); from
  // afar it hurls a weathered sandstone block fragment (`nameless_shard`) and lifts its horned skull in a dry wind-hiss (`nameless_hiss`).
  nameless_city_reptile: {
    nameless_snap: own('bite', { windup: 18, active: 5, recovery: 22, power: 0.85, poise: 0.55, range: [0, 2.5], reach: 1.1, radius: 0.42, height: 0.45, arc: [10, -10], lunge: 0.2, by: 'jaw' }, 'Long alligator jaws whip straight along the flagstones and snap. Guard, or roll; it is too quick to walk from.'),
    nameless_tail: own('sweep', { windup: 28, active: 6, recovery: 24, power: 0.95, poise: 0.75, range: [0, 2.6], reach: 1.05, radius: 0.62, height: 0.4, arc: [-85, 75], by: 'tail' }, 'It plants its fore-hands low and sweeps its heavy scaly tail round in a wide arc. Step back, or roll through.'),
    nameless_rush: own('lunge', { windup: 28, active: 10, recovery: 34, power: 1.15, poise: 1, range: [2.2, 5.5], reach: 1.1, radius: 0.5, height: 0.5, arc: [15, -15], lunge: 3.6, by: 'head' }, 'It flattens low along the stone and darts straight down the passage with jaws open. Roll aside as it springs.'),
    nameless_rend: own('combo', { windup: 20, active: 6, recovery: 6, power: 0.6, poise: 0.5, range: [0, 2.5], reach: 1.0, radius: 0.48, height: 0.38, arc: [-55, 35], lunge: 0.5, follow: 'nameless_rend_2', by: 'armL' }, 'Human-like fore-fingers rake left, then right, before its jaws plunge in. Guard the hands; roll the lunge.'),
    nameless_rend_2: link('combo_2', { windup: 14, active: 6, recovery: 8, power: 0.6, poise: 0.5, reach: 1.0, radius: 0.48, height: 0.38, arc: [55, -35], lunge: 0.4, follow: 'nameless_rend_3', by: 'armR' }),
    nameless_rend_3: link('combo_3', { windup: 22, active: 5, recovery: 36, power: 0.85, poise: 0.9, reach: 1.3, radius: 0.6, height: 0.45, arc: [0, 0], lunge: 1.2, by: 'arms' }, 'Both delicate fore-hands and alligator jaws pounce together a breath late. Roll aside, then strike its flanked ribs.'),
    nameless_shard: own('projectile', { windup: 44, active: 1, recovery: 38, power: 0.35, poise: 0.35, range: [2.2, 13], bolts: { speed: 9.8, radius: 0.26 }, by: 'armR', from: 'handR' }, 'A slender hand snatches weathered sandstone off the floor and slings it flat. Hear the grit scrape and step off line.'),
    nameless_hiss: own('roar', { windup: 42, active: 22, recovery: 34, range: [2.2, 13], sanity: 0.45, by: 'head', from: 'mouth' }, 'Its horned brow lifts and a dry subterranean hiss rushes through the air. Put stone between you until it is spent.'),
  },
  // The Hybrid Mummy ("Imprisoned with the Pharaohs" / "Under the Pyramids"; docs/creature_models/hybrid_mummy.md, decided 2026-12-17, Phase 14a):
  // "composite mummies made by the artificial union of human trunks and limbs with the heads of animals in imitation of the elder gods"
  // ("crocodiles"). Crocodile jaws snap quickly (`mummy_snap`), rigid arms swipe left then right (`mummy_swipe`..`_2`), both fists crush
  // overhead (`mummy_slam`), stiff arms seize past a guard (`mummy_grab`); from afar it heaves an offering jar that bursts in choking tomb dust
  // (`mummy_urn`) and lets out a dry cavernous groan (`mummy_groan`).
  hybrid_mummy: {
    mummy_snap: own('bite', { windup: 18, active: 5, recovery: 22, power: 0.65, poise: 0.45, range: [0, 2.4], reach: 1.05, radius: 0.42, height: 0.72, arc: [12, -12], lunge: 0.4, by: 'jaw' }, 'The pitch-stitched crocodile snout darts forward in a dry snap. Guard quick, or step a pace back.'),
    mummy_slam: own('slam', { windup: 32, active: 5, recovery: 32, power: 1.15, poise: 1.3, range: [0, 2.5], reach: 1.3, radius: 0.75, height: 0.45, arc: [0, 0], push: 0.6, by: 'arms' }, 'Both bandaged arms lock overhead and crash down before it. Roll aside as they fall, then strike while it rights itself.'),
    mummy_grab: own('grab', { windup: 32, active: 6, recovery: 42, power: 0.95, poise: 0.55, range: [0, 2.3], reach: 1.05, radius: 0.5, height: 0.6, arc: [35, -35], lunge: 0.2, by: 'arms' }, 'Wide rigid elbows draw back to lock you in a dead priest-grip; no guard holds it. Roll out as its fingers spread.'),
    mummy_swipe: own('combo', { windup: 24, active: 6, recovery: 8, power: 0.45, poise: 0.45, range: [0, 2.4], reach: 1.15, radius: 0.52, height: 0.65, arc: [65, -55], lunge: 0.3, follow: 'mummy_swipe_2', by: 'armR' }, 'Rigid wrapped arms club across right then left in wooden cadence. Guard the first, and brace or roll the return.'),
    mummy_swipe_2: link('sweep', { windup: 18, active: 6, recovery: 28, power: 0.5, poise: 0.5, reach: 1.2, radius: 0.55, height: 0.62, arc: [-60, 60], lunge: 0.3, by: 'armL' }),
    mummy_urn: own('spit', { windup: 44, active: 1, recovery: 34, power: 0.4, poise: 0.25, range: [2.2, 10], bolts: { speed: 7.8, radius: 0.32, lob: true }, pool: { radius: 1.25, life: 170, tick: 30, power: 0.16 }, by: 'armR', from: 'handR' }, 'It heaves an ancient clay offering jar that shatters into lingering tomb-dust. Keep moving away from where it falls.'),
    mummy_groan: own('roar', { windup: 42, active: 24, recovery: 34, range: [2.2, 10], sanity: 0.35, by: 'head', from: 'mouth' }, 'Old bitumen-cracked crocodile jaws crane open in a hollow funeral groan. Put stone between you until the jaws close.'),
  },
  // The Serpent Man of Valusia ("The Haunter of the Dark": the Shining Trapezohedron "salvaged from their ruins by the serpent-men of
  // Valusia"; the bodies are the game's, docs/creature_models/serpent_man.md, decided 2026-12-18, Phase 15a). One move list for the lean
  // biped and the hooded coil a failing mind sees, each body keyed apart: the jaw nips (`valusia_nip`), the brow butts (`valusia_butt`), the
  // neck weaves across and the jaw snaps back (`valusia_weave`..`_2`); from afar the jaw drops a bead of venom (`valusia_drop`) and the
  // levelled brow looses its mind's bolt drawn as a fang (`valusia_fix`).
  serpent_man: {
    valusia_nip: own('bite', { windup: 18, active: 4, recovery: 21, power: 0.4, poise: 0.3, range: [0, 2], reach: 0.95, radius: 0.32, height: 0.56, arc: [15, -8], lunge: 0.45, by: 'jaw' }, 'The jaw tips and nips, short and quick, with a click. Guard the nip.'),
    valusia_butt: own('slam', { windup: 33, active: 6, recovery: 32, power: 0.7, poise: 0.8, range: [0, 3], reach: 1.12, radius: 0.62, height: 0.58, arc: [-8, 8], lunge: 0.95, by: 'head' }, 'The brow draws back above the spine and drives down. Guard, or roll out from under the chin.'),
    valusia_weave: own('combo', { windup: 24, active: 5, recovery: 7, power: 0.3, poise: 0.3, range: [0, 3], reach: 1.15, radius: 0.48, height: 0.53, arc: [78, -25], lunge: 1.05, follow: 'valusia_weave_2', by: 'neck' }, 'The neck cuts across from its right, and the jaw snaps back up the other side. Wait for the return, then roll.'),
    valusia_weave_2: link('sweep', { windup: 17, active: 5, recovery: 29, power: 0.35, poise: 0.35, reach: 1.08, radius: 0.38, height: 0.48, arc: [-30, 42], lunge: 0.35, by: 'jaw' }),
    valusia_drop: own('spit', { windup: 46, active: 1, recovery: 39, power: 0.35, poise: 0.2, range: [3, 14], bolts: { speed: 8, radius: 0.26, lob: true }, pool: { radius: 0.85, life: 120, tick: 30, power: 0.12 }, by: 'jaw', from: 'mouth' }, 'A wet hiss, and the jaw opens on a falling bead of venom. Step off its line, and keep off the pool it leaves.'),
    valusia_fix: own('projectile', { windup: 43, active: 1, recovery: 43, power: 0.4, poise: 0.3, range: [3, 14], bolts: { speed: 12, radius: 0.18 }, by: 'head', from: 'eyes' }, 'The brow levels and a whine gathers at the eyes before the fang flies straight. Step off its line.'),
  },
  // The K’n-yan Dweller ("The Mound": the sentinel's "short sword or kindred weapon at his side"; the spokesman "pointed first to his own
  // eyes, then to his forehead, and then to his eyes again"; their "unvocal radiations of thought" and partial dematerialisation;
  // docs/creature_models/kn_yan_dweller.md, decided 2026-12-18, Phase 15a). The short sword draws from the hip (`tsathian_draw`), the hilt
  // falls in both hands (`tsathian_hilt`), the point measures and the long diagonal follows, and the body turns edge-on and fades to a new
  // place (`tsathian_measure`, `_2`, then `tsathian_fade`: the old teleport, a link that deals nothing); from afar the bare hand points eyes to brow and a thought
  // flies (`tsathian_thought`), or holds at the eyes and presses on the mind (`tsathian_command`).
  kn_yan_dweller: {
    tsathian_draw: own('sweep', { windup: 19, active: 4, recovery: 22, power: 0.7, poise: 0.55, range: [0, 2.2], reach: 1.35, radius: 0.32, height: 0.58, arc: [72, -48], lunge: 0.3, by: 'sword' }, 'A short gold line leaves the right hip with a scrape. Guard the point across the waist.'),
    tsathian_hilt: own('slam', { windup: 36, active: 6, recovery: 33, power: 1.25, poise: 1.3, range: [0, 3], reach: 1.1, radius: 0.6, height: 0.62, arc: [0, 0], lunge: 0.95, by: 'handR' }, 'Both sleeves rise and the hilt comes down in the right hand. Step back from it, then strike.'),
    tsathian_measure: own('combo', { windup: 23, active: 6, recovery: 6, power: 0.65, poise: 0.55, range: [0, 3], reach: 1.55, radius: 0.34, height: 0.65, arc: [-18, 12], lunge: 0.85, follow: 'tsathian_measure_2', by: 'sword' }, 'The point tests your left shoulder with a glint. Hold for the reverse, then the long cut. Roll to the empty hand.'),
    tsathian_measure_2: link('combo_3', { windup: 26, active: 5, recovery: 14, power: 1, poise: 1.1, reach: 1.38, radius: 0.42, height: 0.49, arc: [62, -75], lunge: 0.65, follow: 'tsathian_fade', by: 'sword' }),
    tsathian_fade: link('teleport', { windup: 25, active: 1, recovery: 32, by: 'chest' }, 'It turns edge-on with a hollow chime and is gone, all but an outline. Find where it stands again before you close.'),
    tsathian_thought: own('projectile', { windup: 48, active: 1, recovery: 42, power: 0.5, poise: 0.3, range: [3, 12], bolts: { speed: 10, radius: 0.24 }, by: 'handL', from: 'brow' }, 'Its hand points from its eyes to its brow; a rising chord, and the thought flies straight. Move across it.'),
    tsathian_command: own('roar', { windup: 54, active: 16, recovery: 37, range: [3, 12], sanity: 0.45, by: 'handL', from: 'brow' }, 'The hand returns to the eyes and holds, and a falling call presses on the mind. Withdraw out of its sight.'),
  },
  // The Y’m-bhi ("The Mound": dead workers "mechanically reanimated for industrial purposes by means of atomic energy and thought-power";
  // docs/creature_models/ym_bhi.md, decided 2026-12-18, Phase 15a). Work continued past its purpose: the left arm bars the way
  // (`bhi_check`), both fists tamp the ground (`bhi_tamp`), a hand takes hold and the other pounds the place (`bhi_take`..`_2`); from afar it
  // scoops rubble and throws it flat (`bhi_cast`) and treads a heel that sends a narrow wave through the floor (`bhi_tread`).
  ym_bhi: {
    bhi_check: own('sweep', { windup: 21, active: 5, recovery: 27, power: 0.4, poise: 0.35, range: [0, 2], reach: 1.12, radius: 0.32, height: 0.52, arc: [-52, 30], lunge: 0.25, by: 'armL' }, 'Its left arm bars the way with a scrape. Block it low.'),
    bhi_tamp: own('slam', { windup: 40, active: 7, recovery: 38, power: 0.9, poise: 1, range: [0, 2.25], reach: 1.05, radius: 0.7, height: 0.38, arc: [0, 0], lunge: 0.35, by: 'hands' }, 'Both fists stack and tamp the ground before it. Guard, or step back from it.'),
    bhi_take: own('grab', { windup: 32, active: 5, recovery: 10, power: 0.55, poise: 0.3, range: [0, 2], reach: 1.18, radius: 0.44, height: 0.6, arc: [20, -8], lunge: 0.32, follow: 'bhi_take_2', by: 'handR' }, 'The fingers open round an empty ring, joints cracking; no guard holds them. Roll, and roll again as the other pounds.'),
    bhi_take_2: link('slam', { windup: 24, active: 5, recovery: 35, power: 0.5, poise: 0.5, reach: 1.13, radius: 0.53, height: 0.42, arc: [-15, 0], lunge: 0, by: 'handL' }),
    bhi_cast: own('projectile', { windup: 51, active: 1, recovery: 46, power: 0.35, poise: 0.3, range: [2, 9], bolts: { speed: 9, radius: 0.33 }, by: 'handR', from: 'palmR' }, 'Its hand scoops a piece of the paving with a scrape, and throws it flat. Step aside.'),
    bhi_tread: own('quake', { windup: 55, active: 1, recovery: 49, power: 0.3, poise: 0.4, range: [2, 9], wave: { speed: 6.5, width: 0.45, reach: 9 }, by: 'footL' }, 'A foot hangs over a pale circle, then the heel knocks, and a narrow wave runs through the floor. Roll through it.'),
  },
  // The Gyaa-yothn ("The Mound": "great floundering white things, with black fur on their backs, a rudimentary horn in the centre of their
  // foreheads", and the loaded beast that bolted home to Tsath; docs/creature_models/gyaa_yothn.md, decided 2026-12-18, Phase 15b). A beast
  // of burden in panic: the heavy lips nip (`gyaa_nip`), the horned brow comes down (`gyaa_brow`), it bolts in a straight run (`gyaa_bolt`),
  // the shoulder heaves and the hind end swings after it (`gyaa_lean`..`_2`); from afar both forepads stamp a slow wave (`gyaa_stamp`) and it
  // bellows the alarm (`gyaa_alarm`).
  gyaa_yothn: {
    gyaa_nip: own('bite', { windup: 20, active: 4, recovery: 24, power: 0.35, poise: 0.3, range: [0, 2], reach: 1.18, radius: 0.34, height: 0.48, arc: [18, -6], lunge: 0.25, by: 'jaw' }, 'The heavy lip curls and a short bark comes before the bite. Guard it.'),
    gyaa_brow: own('slam', { windup: 38, active: 6, recovery: 37, power: 0.6, poise: 0.9, range: [0, 2.3], reach: 1.25, radius: 0.65, height: 0.6, arc: [-8, 8], lunge: 0.32, by: 'brow' }, 'Both front pads brace with a grunt and the horned brow comes down. Guard, or step back.'),
    gyaa_bolt: own('charge', { windup: 39, active: 15, recovery: 42, power: 0.55, poise: 1, range: [3, 8], reach: 1.3, radius: 0.71, height: 0.46, arc: [0, 0], lunge: 5.75, by: 'chest' }, 'Its chest dips between the pads and the footfalls start to roll. It runs straight: roll aside as it comes.'),
    gyaa_lean: own('combo', { windup: 26, active: 6, recovery: 9, power: 0.3, poise: 0.4, range: [0, 2.15], reach: 1.07, radius: 0.54, height: 0.56, arc: [-80, 5], lunge: 0.22, follow: 'gyaa_lean_2', by: 'shoulderL' }, 'The left shoulder heaves out with a low scrape. Expect the hind end to swing after it, and roll past the flank.'),
    gyaa_lean_2: link('sweep', { windup: 21, active: 7, recovery: 36, power: 0.35, poise: 0.5, reach: 1.04, radius: 0.59, height: 0.48, arc: [108, 32], lunge: 0.16, by: 'hipR' }),
    gyaa_stamp: own('quake', { windup: 48, active: 1, recovery: 43, power: 0.25, poise: 0.4, range: [2, 10], wave: { speed: 5, width: 0.9, reach: 10 }, by: 'chest' }, 'Both forepads lift, and a double thump sends a slow wave over the floor. Roll across it.'),
    gyaa_alarm: own('roar', { windup: 57, active: 21, recovery: 39, range: [2, 10], sanity: 0.35, by: 'jaw', from: 'mouth' }, 'The jaw drops and the black ridge rises in a broken bellow. Put stone between you; from afar, run out of its hearing.'),
  },
  // The Beast in the Cave ("The Beast in the Cave": snow-white skin and hair, "The hands or feet were not prehensile", on "sometimes all
  // four, and on other occasions but two"; docs/creature_models/beast_in_the_cave.md, decided 2026-12-18, Phase 15b). Open hands only: the
  // head tilts and the jaw snaps (`cave_chop`), the crook of the left arm pins against the chest (`cave_pin`), it stumbles in on a flat hand,
  // the other arm and the falling shoulder (`cave_stumble`..`_3`); from afar it rises for two steps and lands on both palms in a ring of dust
  // (`cave_echo`), and its throat tries a human sound (`cave_voice`).
  beast_in_the_cave: {
    cave_chop: own('bite', { windup: 19, active: 5, recovery: 22, power: 0.8, poise: 0.5, range: [0, 2], reach: 1.02, radius: 0.36, height: 0.45, arc: [-42, 5], lunge: 0.32, by: 'jaw' }, 'The head tilts sharp to the left and the jaw snaps shut. Guard.'),
    cave_pin: own('grab', { windup: 35, active: 6, recovery: 39, power: 1.25, poise: 0.6, range: [0, 2.2], reach: 1.08, radius: 0.51, height: 0.55, arc: [-55, 10], lunge: 0.37, by: 'armL' }, 'The left arm opens from the ribs on a breath, to pin you with the elbow; no guard holds it. Step back, or roll.'),
    cave_stumble: own('combo', { windup: 22, active: 5, recovery: 7, power: 0.65, poise: 0.6, range: [0, 2.3], reach: 1.12, radius: 0.4, height: 0.3, arc: [55, -32], lunge: 0.48, follow: 'cave_stumble_2', by: 'handR' }, 'A flat hand slaps low through the dust, the other brushes back, then the shoulder falls. Roll across the fall.'),
    cave_stumble_2: link('combo_2', { windup: 16, active: 5, recovery: 8, power: 0.7, poise: 0.6, reach: 1.06, radius: 0.36, height: 0.58, arc: [-70, 45], lunge: 0.3, follow: 'cave_stumble_3', by: 'armL' }),
    cave_stumble_3: link('combo_3', { windup: 32, active: 6, recovery: 38, power: 1.4, poise: 1.4, reach: 1.14, radius: 0.66, height: 0.46, arc: [10, -10], lunge: 0.8, by: 'armR' }), // (the sheet's shoulderR: the upper arm's part, the shoulder dropped through it)
    cave_echo: own('quake', { windup: 49, active: 1, recovery: 42, power: 0.6, poise: 0.8, range: [2, 8], wave: { speed: 8, width: 0.6, reach: 8 }, by: 'hands' }, 'It rises for two steps and lands on both palms with a hollow crack; a thin ring runs out. Roll into it.'),
    cave_voice: own('roar', { windup: 58, active: 18, recovery: 39, range: [2, 8], sanity: 0.5, by: 'jaw', from: 'mouth' }, 'A drawn breath, the lips working, then a broken human note. Run back, out of the cry.'),
  },
  // The Child of Yig ("The Curse of Yig": "one convoluted expanse", a "seething, brown-speckled mass of wriggling rattlesnakes";
  // docs/creature_models/child_of_yig.md, decided 2026-12-18, Phase 15b). Four snakes of one small model; the lead head rises over the knot
  // and darts low (`brood_prick`), one bite, struck again and again (the second swarm, tests/foeMovesets.test.ts).
  child_of_yig: {
    brood_prick: own('bite', { windup: 20, active: 6, recovery: 20, power: 0.9, poise: 0.5, range: [0, 1.65], reach: 0.84, radius: 0.46, height: 0.6, arc: [-12, 46], lunge: 0.5, by: 'jaw' }, 'The lead head rises over the knot and the rattle stops, then it darts low. Roll out and strike the knot.'),
  },
  // The ghast ("The Dream-Quest of Unknown Kadath": "that scabrous and unwholesome beast, whose face is so curiously human despite the absence
  // of a nose, a forehead, and other important particulars"; ghasts "leap on long hind legs like kangaroos" and fight "nipping and tearing
  // with their muzzles, and mauling murderously with their hard pointed hooves", and "die in the light"; docs/creature_models/ghast.md,
  // decided 2026-12-21, Phase 16a). The muzzle nips low (`ghast_nip`), it rears and drives both forehooves down (`ghast_hooves`), the hind
  // legs coil and it clears the ground (`ghast_leap`), it tears right, left, then hops onto both hind hooves (`ghast_maul`..`_3`); from afar it
  // coughs its gutturals (`ghast_cough`) and kicks back a shard of bone (`ghast_fling`).
  ghast: {
    ghast_nip: own('bite', { windup: 18, active: 4, recovery: 20, power: 0.65, poise: 0.4, range: [0, 1.8], reach: 1, radius: 0.4, height: 0.55, arc: [12, -6], lunge: 0.5, by: 'muzzle' }, 'The muzzle darts in low with a short pale snap. Guard, or stand a pace off.'),
    ghast_hooves: own('slam', { windup: 34, active: 5, recovery: 32, power: 1.25, poise: 1.2, range: [0, 2.3], reach: 1.2, radius: 0.7, height: 0.35, arc: [0, 0], lunge: 0.4, by: 'forehooves' }, 'It rears on its hind legs and drives both forehooves down with a dull crack. Roll aside as it rises.'),
    ghast_leap: own('lunge', { windup: 30, active: 10, recovery: 34, power: 1.15, poise: 1.1, range: [2.2, 6], reach: 1, radius: 0.5, height: 0.5, arc: [0, 0], lunge: 4.8, by: 'muzzle' }, 'The hind legs coil, then it clears the ground muzzle first. Roll aside as its feet leave the ground; it lands past you.'),
    ghast_maul: own('combo', { windup: 22, active: 6, recovery: 6, power: 0.5, poise: 0.5, range: [0, 2.6], reach: 1.15, radius: 0.45, height: 0.6, arc: [60, -40], lunge: 0.6, follow: 'ghast_maul_2', by: 'muzzle' }, 'The muzzle tears from its right, then its left, then it hops onto both hind hooves. Guard both tears; roll the stamp.'),
    ghast_maul_2: link('combo_2', { windup: 16, active: 6, recovery: 8, power: 0.5, poise: 0.5, reach: 1.15, radius: 0.45, height: 0.55, arc: [-50, 60], lunge: 0.5, follow: 'ghast_maul_3', by: 'muzzle' }),
    ghast_maul_3: link('combo_3', { windup: 36, active: 5, recovery: 36, power: 0.85, poise: 1.2, reach: 1.3, radius: 0.7, height: 0.35, arc: [0, 0], lunge: 1.2, by: 'hindhooves' }, 'The hop that ends its mauling lands on both hard hooves. Roll it, then strike as it lands.'),
    ghast_cough: own('roar', { windup: 40, active: 40, recovery: 30, range: [2.4, 10], sanity: 0.4, by: 'throat', from: 'mouth' }, 'Its throat heaves a run of coughing gutturals that take the mind. Put stone between you until the fit is past.'),
    ghast_fling: own('projectile', { windup: 46, active: 1, recovery: 40, power: 0.4, poise: 0.3, range: [2.4, 10], bolts: { speed: 10, radius: 0.22, at: [0.21, 0.27, 0.6] }, by: 'hindR', from: 'hoofR' }, 'It turns its rump and a hind hoof scrapes, then kicks back a shard of bone. Turn to the scrape, and step off the line.'),
  },
  // The zoog ("The Dream-Quest of Unknown Kadath": "one sees their weird eyes long before one can discern their small, slippery brown
  // outlines"; the "furtive and secretive zoogs" talk in a "fluttering language" and plan "a series of surprise attacks";
  // docs/creature_models/zoog.md, decided 2026-12-21, Phase 16a: a full set at its old power). It snaps at the ankle (`zoog_nibble`), rises
  // and drops both hands (`zoog_pounce`), scratches, scratches and bites (`zoog_worry`..`_3`), darts out of the grass (`zoog_dart`) and springs
  // high onto its prey (`zoog_spring`); from afar it flutters in its speech (`zoog_flutter`) and only its eyes show (`zoog_eyes`).
  zoog: {
    zoog_nibble: own('bite', { windup: 18, active: 4, recovery: 18, power: 0.1, poise: 0.1, range: [0, 1.6], reach: 0.8, radius: 0.3, height: 0.4, arc: [6, -6], lunge: 0.4, by: 'mouth' }, 'It snaps at the ankle, quick and low, with a wet tick. Guard low.'),
    zoog_pounce: own('slam', { windup: 32, active: 5, recovery: 28, power: 0.18, poise: 0.2, range: [0, 1.8], reach: 0.9, radius: 0.5, height: 0.8, arc: [0, 0], lunge: 0.7, by: 'hands' }, 'It rises on its hind legs and drops both splayed hands on you. Step back as it rises.'),
    zoog_worry: own('combo', { windup: 20, active: 5, recovery: 6, power: 0.09, poise: 0.1, range: [0, 2.2], reach: 0.85, radius: 0.35, height: 0.45, arc: [50, -50], lunge: 0.6, follow: 'zoog_worry_2', by: 'handR' }, 'One hand scratches, then the other, then it lunges with the mouth. Guard the scratches, and roll the bite.'),
    zoog_worry_2: link('combo_2', { windup: 14, active: 5, recovery: 8, power: 0.09, poise: 0.1, reach: 0.85, radius: 0.35, height: 0.45, arc: [-50, 50], lunge: 0.4, follow: 'zoog_worry_3', by: 'handL' }),
    zoog_worry_3: link('combo_3', { windup: 24, active: 5, recovery: 30, power: 0.16, poise: 0.2, reach: 0.85, radius: 0.4, height: 0.35, arc: [0, 0], lunge: 0.9, by: 'mouth' }, 'The bite after the scratches comes low and a breath late. Roll it.'),
    zoog_dart: own('lunge', { windup: 26, active: 8, recovery: 30, power: 0.14, poise: 0.2, range: [1.6, 5], reach: 0.8, radius: 0.35, height: 0.4, arc: [0, 0], lunge: 3.8, by: 'mouth' }, 'It darts out of the grass, low and mouth first. Roll aside when its crest drops.'),
    zoog_spring: own('dive', { windup: 30, active: 8, recovery: 36, power: 0.14, poise: 0.2, range: [2.1, 5], reach: 0.6, radius: 0.55, height: 0.5, arc: [0, 0], lunge: 4.2, by: 'hands' }, 'It springs high onto you, both hands spread. Roll from under it.'),
    zoog_flutter: own('roar', { windup: 46, active: 34, recovery: 30, range: [3, 9], sanity: 0.5, by: 'throat', from: 'mouth' }, 'Its throat and crest flutter in the speech of the zoogs, which takes the mind. Break its sight, and wait it out.'),
    zoog_eyes: own('gaze', { windup: 44, active: 20, recovery: 30, range: [3, 9], sanity: 0.3, by: 'head', from: 'eyes' }, 'Only its eyes show in the dark, unblinking, and they take the mind. Get behind stone, out of their sight.'),
  },
  // The night-gaunt ("The Dream-Quest of Unknown Kadath": "shocking and uncouth black beings with smooth, oily, whale-like surfaces, unpleasant
  // horns that curved inward toward each other, bat-wings whose beating made no sound, ugly prehensile paws, and barbed tails that lashed
  // needlessly and disquietingly ... only a suggestive blankness where a face ought to be. All they ever did was clutch and fly and tickle";
  // docs/creature_models/night_gaunt.md, decided 2026-12-21, Phase 16a). A paw rakes (`gaunt_tickle`), the barbed tail swings about it
  // (`gaunt_lash`), both paws close and knead (`gaunt_clutch`, `gaunt_knead`), it stoops horns first (`gaunt_swoop`); from afar it lets a
  // stone fall (`gaunt_drop`, the tale's dropped prisoner) and turns its blank on you (`gaunt_blank`). It makes no sound but the air.
  night_gaunt: {
    gaunt_tickle: own('sweep', { windup: 22, active: 6, recovery: 22, power: 0.35, poise: 0.3, range: [0, 2], reach: 1.1, radius: 0.4, height: 0.55, arc: [70, -30], lunge: 0, by: 'pawR' }, 'A paw rakes across from its right, the fingers trailing. Guard, or step back from it.'),
    gaunt_lash: own('tentacle_burst', { windup: 34, active: 10, recovery: 32, power: 0.6, poise: 0.5, range: [0, 3], reach: 2, radius: 0.45, height: 0.4, arc: [100, -100], by: 'tail' }, 'The barbed tail swings a wide half-circle about it. Roll in under it, or step back out of the circle.'),
    gaunt_clutch: own('grab', { windup: 30, active: 6, recovery: 12, power: 0.7, poise: 0.4, range: [0, 1.8], reach: 1.05, radius: 0.5, height: 0.6, arc: [25, -25], follow: 'gaunt_knead', by: 'paws' }, 'Both paws open and close on you, and no guard holds them. Dodge them.'),
    gaunt_knead: link('combo_3', { windup: 18, active: 12, recovery: 34, power: 0.3, poise: 0.3, reach: 0.9, radius: 0.5, height: 0.6, arc: [20, -20], lunge: 0, by: 'paws' }, 'What the paws catch they knead, cold and slow. Roll free as soon as they let go.'),
    gaunt_swoop: own('dive', { windup: 32, active: 10, recovery: 40, power: 0.9, poise: 1, range: [2, 9], reach: 1, radius: 0.8, height: 0.6, arc: [0, 0], lunge: 6, by: 'horns' }, 'It rises, then stoops horns first without a sound but the air. Roll as its wings fold.'),
    gaunt_drop: own('projectile', { windup: 48, active: 1, recovery: 40, power: 0.15, poise: 0.1, range: [3, 10], bolts: { speed: 7, radius: 0.36, lob: true, at: [0.15, 2.43, 0.44] }, by: 'pawL', from: 'palmL' }, 'It climbs, and a stone falls from its opening paw. Watch the paw, and step aside as it opens.'),
    gaunt_blank: own('gaze', { windup: 40, active: 22, recovery: 30, range: [3, 10], sanity: 0.4, by: 'head', from: 'face' }, 'It turns the blank where a face ought to be on you, and the blank takes the mind. Break the sight.'),
  },
  // The moon-beast ("The Dream-Quest of Unknown Kadath": "great greyish-white slippery things which could expand and contract at will, and
  // whose principal shape ... was that of a sort of toad without any eyes, but with a curious vibrating mass of short pink tentacles on the end
  // of its blunt, vague snout"; they row galleys, pole rafts, bear "spears and javelins", and pipe "on carven ivory flutes";
  // docs/creature_models/moon_beast.md, decided 2026-12-21, Phase 16a). A fore paw cuffs (`moonbeast_cuff`), the snout's feelers whip out
  // (`moonbeast_feelers`), it swells and falls forward (`moonbeast_swell`), its pole thrusts twice and heaves (`moonbeast_pole`..`_3`); from
  // afar it throws a javelin (`moonbeast_javelin`) and pipes on its flute (`moonbeast_flute`). It makes no sound of its own.
  moon_beast: {
    moonbeast_cuff: own('sweep', { windup: 22, active: 6, recovery: 24, power: 0.3, poise: 0.3, range: [0, 2], reach: 1.2, radius: 0.4, height: 0.45, arc: [60, -50], lunge: 0, by: 'forepawR' }, 'A fore paw cuffs from its right with a wet slap. Guard it.'),
    moonbeast_feelers: own('tentacle_burst', { windup: 30, active: 12, recovery: 30, power: 0.55, poise: 0.5, range: [0, 2.6], reach: 1.4, radius: 0.55, height: 0.55, arc: [60, -60], by: 'feelers' }, 'The pink feelers on its snout whip out in a quivering fan. Back off out of their reach, or roll through.'),
    moonbeast_swell: own('slam', { windup: 40, active: 6, recovery: 36, power: 0.85, poise: 1, range: [0, 2.2], reach: 1, radius: 0.85, height: 0.3, arc: [0, 0], lunge: 0.5, by: 'body' }, 'Its body swells, then falls forward on you. Roll aside while it swells.'),
    moonbeast_pole: own('combo', { windup: 24, active: 6, recovery: 8, power: 0.25, poise: 0.3, range: [0, 2.8], reach: 1.9, radius: 0.35, height: 0.5, arc: [10, -10], lunge: 0.4, follow: 'moonbeast_pole_2', by: 'pole' }, 'Its pole thrusts, thrusts again, then heaves with all its weight. Guard, or roll aside at each thrust.'),
    moonbeast_pole_2: link('combo_2', { windup: 16, active: 6, recovery: 10, power: 0.25, poise: 0.3, reach: 1.9, radius: 0.35, height: 0.5, arc: [-10, 10], lunge: 0.3, follow: 'moonbeast_pole_3', by: 'pole' }),
    moonbeast_pole_3: link('combo_3', { windup: 34, active: 8, recovery: 38, power: 0.4, poise: 0.8, reach: 1.7, radius: 0.6, height: 0.45, arc: [0, 0], lunge: 1.1, push: 2, by: 'pole' }, 'The last thrust of the pole has all its weight behind it and shoves you back. Guard it, or roll as it comes.'),
    moonbeast_javelin: own('projectile', { windup: 52, active: 1, recovery: 42, power: 0.2, poise: 0.2, range: [2.4, 10], bolts: { speed: 10, radius: 0.25 }, by: 'forepawR', from: 'pawR' }, 'A fore paw lifts a javelin over its head, then throws it flat. Step aside on the lift.'),
    moonbeast_flute: own('roar', { windup: 44, active: 36, recovery: 30, range: [2.4, 10], sanity: 0.5, by: 'forepaws', from: 'flute' }, 'Its fore paws raise a carven ivory flute, and the piping takes the mind. Put stone between you until it is done.'),
  },
  // The man of Leng ("The Dream-Quest of Unknown Kadath": "The mouths of the men who came from it to trade were too wide, and the way their
  // turbans were humped up in two points above their foreheads was in especially bad taste. And their shoes were the shortest and queerest
  // ever seen"; under them "the horned and hooved almost-humans" that "danced evilly" in the frescoes; on the moon they carry spears and
  // torches; docs/creature_models/man_of_leng.md, decided 2026-12-21, Phase 16a). The spear jabs (`leng_jab`), the torch swings
  // (`leng_torch`), the horns under the turban butt (`leng_butt`), it rushes spear first (`leng_rush`), it dances its evil dance
  // (`leng_dance`..`_3`); from afar it throws a javelin (`leng_javelin`) and lobs its torch (`leng_brand`), and lights another.
  man_of_leng: {
    leng_jab: own('bite', { windup: 18, active: 4, recovery: 22, power: 0.55, poise: 0.4, range: [0, 1.9], reach: 1.5, radius: 0.3, height: 0.6, arc: [4, -4], lunge: 0.5, by: 'spear' }, 'The spear point darts straight out, a thin white streak. Guard, or roll aside.'),
    leng_torch: own('sweep', { fire: true, windup: 22, active: 6, recovery: 24, power: 0.7, poise: 0.6, range: [0, 2.2], reach: 1.25, radius: 0.45, height: 0.65, arc: [-70, 50], lunge: 0, by: 'torch' }, 'The torch swings from its left in a trail of sparks. Guard, or roll in past it.'),
    leng_butt: own('slam', { windup: 38, active: 5, recovery: 32, power: 1, poise: 1.2, range: [0, 1.9], reach: 0.9, radius: 0.6, height: 0.85, arc: [0, 0], lunge: 0.6, by: 'head' }, 'It ducks and drives the horns under its turban into you. Roll aside when the head drops.'),
    leng_rush: own('lunge', { windup: 28, active: 10, recovery: 36, power: 0.95, poise: 1, range: [2, 5.5], reach: 1.4, radius: 0.4, height: 0.6, arc: [6, -6], lunge: 4, by: 'spear' }, 'It rushes in clumping, spear first. Roll aside as the hooves start.'),
    leng_dance: own('combo', { fire: true, windup: 22, active: 6, recovery: 6, power: 0.45, poise: 0.5, range: [0, 3], reach: 1.25, radius: 0.45, height: 0.65, arc: [-80, 50], lunge: 1.6, follow: 'leng_dance_2', by: 'torch' }, 'Its evil dance: the torch sweeps, the spear comes back, then it leaps and stamps. Guard twice, and roll the stamp.'),
    leng_dance_2: link('combo_2', { windup: 16, active: 6, recovery: 10, power: 0.45, poise: 0.5, reach: 1.45, radius: 0.35, height: 0.6, arc: [60, -60], lunge: 0.6, follow: 'leng_dance_3', by: 'spear' }),
    leng_dance_3: link('combo_3', { windup: 32, active: 5, recovery: 38, power: 0.75, poise: 1.2, reach: 1.1, radius: 0.75, height: 0.25, arc: [0, 0], lunge: 1, by: 'feet' }, 'The dance ends in a leap and both hooves stamp down. Roll the stamp, then strike.'),
    leng_javelin: own('projectile', { windup: 50, active: 1, recovery: 40, power: 0.3, poise: 0.3, range: [3, 10], bolts: { speed: 11, radius: 0.18 }, by: 'armR', from: 'handR' }, 'Its arm draws back and throws an iron javelin flat. Turn to the draw, and step aside.'),
    leng_brand: own('spit', { fire: true, windup: 48, active: 1, recovery: 40, power: 0.25, poise: 0.2, range: [3, 10], bolts: { speed: 8, radius: 0.3, lob: true }, pool: { radius: 1.1, life: 180, tick: 30, power: 0.12 }, by: 'armL', from: 'handL' }, 'It lobs its torch, which burns where it lands, and lights another. Step off its line, and keep off the fire.'),
  },
  // The cat from Saturn ("The Dream-Quest of Unknown Kadath": "the very large and peculiar cats from Saturn ... leagued by treaty with the evil
  // toad-things, and ... notoriously hostile to our earthly cats"; docs/creature_models/cat_from_saturn.md, decided 2026-12-21, Phase 16a: a
  // cat's blows only, the sprite's black and violet). The jaws snap (`saturn_bite`), it rears and pins (`saturn_pin`), springs low
  // (`saturn_spring`), rakes, rakes and kicks with its hind paws (`saturn_rake`..`_3`); from afar it yowls (`saturn_yowl`) and stares
  // (`saturn_stare`).
  cat_from_saturn: {
    saturn_bite: own('bite', { windup: 18, active: 4, recovery: 20, power: 0.35, poise: 0.3, range: [0, 1.8], reach: 0.9, radius: 0.35, height: 0.6, arc: [24, -24], lunge: 0.7, by: 'jaws' }, 'The jaws snap at your leg. Guard.'),
    saturn_pin: own('slam', { windup: 34, active: 5, recovery: 30, power: 0.6, poise: 0.6, range: [0, 2], reach: 1, radius: 0.6, height: 0.45, arc: [10, -10], lunge: 0.8, by: 'forepaws' }, 'It rears and brings both fore paws down to pin you. Step back as it rears.'),
    saturn_spring: own('lunge', { windup: 28, active: 10, recovery: 34, power: 0.55, poise: 0.5, range: [1.9, 5.5], reach: 0.9, radius: 0.45, height: 0.5, arc: [10, -10], lunge: 4.4, by: 'forepaws' }, 'It springs low, fore paws first. Roll aside as the haunches tense.'),
    saturn_rake: own('combo', { windup: 20, active: 5, recovery: 6, power: 0.2, poise: 0.3, range: [0, 2.4], reach: 1, radius: 0.4, height: 0.55, arc: [70, -40], lunge: 0.7, follow: 'saturn_rake_2', by: 'forepawR' }, 'A fore paw rakes, then the other, then it clutches and kicks with both hind paws. Guard the rakes, and roll the kick.'),
    saturn_rake_2: link('combo_2', { windup: 14, active: 5, recovery: 8, power: 0.2, poise: 0.3, reach: 1, radius: 0.4, height: 0.55, arc: [-60, 70], lunge: 0.5, follow: 'saturn_rake_3', by: 'forepawL' }),
    saturn_rake_3: link('combo_3', { windup: 28, active: 6, recovery: 34, power: 0.3, poise: 0.5, reach: 1.1, radius: 0.55, height: 0.35, arc: [0, 0], lunge: 1.3, by: 'hindpaws' }, 'Holding on, it kicks with both hind paws. Roll it.'),
    saturn_yowl: own('roar', { windup: 52, active: 30, recovery: 30, range: [2.4, 10], sanity: 0.5, by: 'head', from: 'mouth' }, 'Its head lifts in a long yowl that takes the mind. Put stone between you; from afar, run out of its hearing.'),
    saturn_stare: own('gaze', { windup: 46, active: 20, recovery: 30, range: [2.4, 10], sanity: 0.35, by: 'head', from: 'eyes' }, 'Its violet eyes fix on you, and they take the mind. Break the sight.'),
  },
  // The wamp ("The Dream-Quest of Unknown Kadath": the ghouls of the waking world "do no business in the graveyards of upper dreamland
  // (leaving that to the web-footed wamps that are spawned in dead cities)", and that is all the tale has; docs/creature_models/wamp.md,
  // decided 2026-12-21, Phase 16b: a small carrion-biter's blows, light, made to come in a pack). The wide jaws snap (`wamp_snap`), a web
  // slaps (`wamp_slap`), it hops in with every web spread (`wamp_hop`), it gnaws one way, the other, then tears (`wamp_gnaw`..`_3`); from
  // afar a web flings a clod of grave-muck (`wamp_muck`) and the throat swells in a croak (`wamp_croak`).
  wamp: {
    wamp_snap: own('bite', { windup: 18, active: 5, recovery: 18, power: 0.15, poise: 0.15, range: [0, 1.7], reach: 0.95, radius: 0.35, height: 0.5, arc: [30, -10], lunge: 0.5, by: 'jaws' }, 'Its wide jaws snap low and to one side with a wet click. Guard.'),
    wamp_slap: own('slam', { windup: 30, active: 5, recovery: 28, power: 0.2, poise: 0.25, range: [0, 1.9], reach: 1.05, radius: 0.55, height: 0.25, arc: [0, 0], lunge: 0.6, by: 'webR' }, 'It rears and slaps one wide web flat on you with a wet print. Step back as it rears.'),
    wamp_hop: own('lunge', { windup: 26, active: 10, recovery: 32, power: 0.17, poise: 0.25, range: [1.8, 5], reach: 0.8, radius: 0.5, height: 0.45, arc: [0, 0], lunge: 3.6, by: 'webs' }, 'It crouches, then comes in one long frog-hop with every web spread. Roll aside as it crouches.'),
    wamp_gnaw: own('combo', { windup: 20, active: 6, recovery: 6, power: 0.08, poise: 0.1, range: [0, 2.5], reach: 0.95, radius: 0.4, height: 0.5, arc: [40, -40], lunge: 0.5, follow: 'wamp_gnaw_2', by: 'jaws' }, 'The jaws worry one way, then the other, then tear forward. Guard twice, and roll the tear.'),
    wamp_gnaw_2: link('combo_2', { windup: 14, active: 6, recovery: 10, power: 0.08, poise: 0.1, reach: 0.95, radius: 0.4, height: 0.5, arc: [-40, 40], lunge: 0.3, follow: 'wamp_gnaw_3', by: 'jaws' }),
    wamp_gnaw_3: link('combo_3', { windup: 26, active: 8, recovery: 32, power: 0.12, poise: 0.2, reach: 1, radius: 0.45, height: 0.4, arc: [0, 0], lunge: 1, by: 'jaws' }, 'The tear that ends its gnawing comes a breath late. Roll it, then strike.'),
    wamp_muck: own('spit', { windup: 44, active: 1, recovery: 38, power: 0.1, poise: 0.1, range: [2.4, 10], bolts: { speed: 8, radius: 0.3, lob: true, at: [0.34, 0.67, 0.63] }, pool: { radius: 1.2, life: 210, tick: 30, power: 0.05 }, by: 'webL', from: 'palmL' }, 'A web scoops up grave-muck and flings it; it lies where it lands. Leave the muck.'),
    wamp_croak: own('roar', { windup: 40, active: 20, recovery: 34, range: [2.4, 10], sanity: 0.3, by: 'throat', from: 'mouth' }, 'Its pale throat swells in a croak that takes the mind. Put stone between you, and let it croak.'),
  },
  // The gnorri ("Through the Gates of the Silver Key", in one phrase: Ilek-Vad stands "atop the hollow cliffs of glass overlooking the
  // twilight sea wherein the bearded and finny Gnorri build their singular labyrinths"; docs/creature_models/gnorri.md, decided 2026-12-21,
  // Phase 16b: a builder's and a sea-thing's blows). The fin of the forearm cuts (`gnorri_fin`), both palms set a block (`gnorri_set`), it
  // surges in shoulders low (`gnorri_surge`), it builds, a hand, a hand and both palms (`gnorri_build`..`_3`); from afar it spews brine
  // (`gnorri_brine`) and throws a stone of its labyrinth (`gnorri_stone`).
  gnorri: {
    gnorri_fin: own('sweep', { windup: 22, active: 6, recovery: 22, power: 0.75, poise: 0.6, range: [0, 2.2], reach: 1.35, radius: 0.45, height: 0.6, arc: [80, -40], lunge: 0, by: 'forearmR' }, 'The fin of its forearm cuts across from its right. Guard it, or step back a pace.'),
    gnorri_set: own('slam', { windup: 40, active: 5, recovery: 34, power: 1.1, poise: 1.3, range: [0, 2], reach: 1.4, radius: 0.75, height: 0.35, arc: [0, 0], lunge: 0.4, by: 'hands' }, 'Both palms lift together, then come down as if setting a block of stone. Roll aside while they rise.'),
    gnorri_surge: own('lunge', { windup: 34, active: 14, recovery: 34, power: 0.6, poise: 1, range: [2, 5.5], reach: 1.2, radius: 0.55, height: 0.6, arc: [30, -30], lunge: 3.3, by: 'chest' }, 'It leans, then drives at you shoulders low with the weight of a sea. Roll aside on the lean.'),
    gnorri_build: own('combo', { windup: 24, active: 6, recovery: 8, power: 0.5, poise: 0.5, range: [0, 3], reach: 1.2, radius: 0.5, height: 0.5, arc: [30, -30], lunge: 1.6, follow: 'gnorri_build_2', by: 'handR' }, 'One hand slaps a stone in place, the other another, then both palms drive it home. Guard twice, roll the last.'),
    gnorri_build_2: link('combo_2', { windup: 18, active: 6, recovery: 10, power: 0.5, poise: 0.5, reach: 1.2, radius: 0.5, height: 0.5, arc: [-30, 30], lunge: 0.4, follow: 'gnorri_build_3', by: 'handL' }),
    gnorri_build_3: link('combo_3', { windup: 40, active: 6, recovery: 38, power: 0.9, poise: 1.4, reach: 1.25, radius: 0.85, height: 0.3, arc: [0, 0], lunge: 0.8, by: 'hands' }, 'Both palms drive the last stone home, a breath late. Roll them, then strike.'),
    gnorri_brine: own('spit', { windup: 44, active: 1, recovery: 36, power: 0.25, poise: 0.2, range: [3, 10], bolts: { speed: 9, at: [0, 0.78, 0.86] }, pool: { radius: 1.4, life: 240, tick: 30, power: 0.08 }, by: 'head', from: 'mouth' }, 'Its head throws back, then it spews brine that lies in a slick. Step off its line, and keep off the slick.'),
    gnorri_stone: own('projectile', { windup: 50, active: 1, recovery: 40, power: 0.2, poise: 0.3, range: [3, 10], bolts: { speed: 9, radius: 0.34, at: [-0.34, 1.12, 1.16] }, by: 'hands', from: 'palmR' }, 'Its arms heave up a stone of its labyrinth and throw it flat. Step aside on the heave.'),
  },
  // The being of Ib ("The Doom that Came to Sarnath": "in hue as green as the lake and the mists that rise above it", "they had bulging
  // eyes, pouting, flabby lips, and curious ears, and were without voice", "they danced horribly", "soft as jelly", "bearing in their paws
  // golden platters set with rubies and diamonds containing uncouth flames", "they descended one night from the moon in a mist";
  // docs/creature_models/being_of_ib.md, decided 2026-12-21, Phase 16b). The flabby lips close on you (`ib_lips`), the platter comes down
  // flat (`ib_platter`), the soft body lurches and falls (`ib_lurch`), it dances its horrible dance (`ib_dance`..`_3`); from afar the
  // platter tips its flame (`ib_flame`) and it breathes the mist it came in (`ib_mist`), which takes the mind.
  being_of_ib: {
    ib_lips: own('bite', { windup: 24, active: 6, recovery: 22, power: 0.6, poise: 0.4, range: [0, 1.8], reach: 0.8, radius: 0.4, height: 0.9, arc: [0, 0], lunge: 0.7, by: 'lips' }, 'The flabby lips push out and close on you with a soft wet smack. Guard.'),
    ib_platter: own('slam', { fire: true, windup: 34, active: 5, recovery: 34, power: 1.1, poise: 1.2, range: [0, 2.1], reach: 1.2, radius: 0.65, height: 0.4, arc: [0, 0], lunge: 0.3, by: 'platter' }, 'The golden platter lifts, flame and all, and comes down flat. Roll aside as it lifts.'),
    ib_lurch: own('lunge', { windup: 30, active: 12, recovery: 36, power: 0.75, poise: 0.9, range: [2, 5.5], reach: 1, radius: 0.6, height: 0.55, arc: [10, -10], lunge: 3, by: 'body' }, 'It sags back, then its whole soft body lurches and falls on you. Roll aside as it sags.'),
    ib_dance: own('combo', { windup: 24, active: 6, recovery: 8, power: 0.5, poise: 0.4, range: [0, 3], reach: 1.2, radius: 0.45, height: 0.6, arc: [70, -70], lunge: 1.5, follow: 'ib_dance_2', by: 'pawR' }, 'Its horrible dance: a paw swings, a paw swings back, then both feet stamp. Guard twice, and roll the stamp.'),
    ib_dance_2: link('combo_2', { windup: 18, active: 6, recovery: 10, power: 0.5, poise: 0.4, reach: 1.2, radius: 0.45, height: 0.6, arc: [-70, 70], lunge: 0.5, follow: 'ib_dance_3', by: 'pawL' }),
    ib_dance_3: link('combo_3', { windup: 44, active: 6, recovery: 38, power: 0.85, poise: 1.2, reach: 1.3, radius: 0.6, height: 0.2, arc: [0, 0], lunge: 1, by: 'feet' }, 'The dance ends as both soft feet stamp down. Roll the stamp, then strike.'),
    ib_flame: own('spit', { fire: true, windup: 46, active: 1, recovery: 38, power: 0.4, poise: 0.2, range: [3, 10], bolts: { speed: 8, radius: 0.3, lob: true, at: [0, 1.03, 0.97] }, pool: { radius: 1.2, life: 200, tick: 30, power: 0.12 }, by: 'platter', from: 'flame' }, 'The platter tips its uncouth flame at you, and it burns where it lands. Step off its line, and keep off the fire.'),
    ib_mist: own('dream_cloud', { windup: 50, active: 1, recovery: 46, range: [3, 10], cloud: { count: 1, radius: 2.4, life: 300, mind: 0.25, look: 'mist' }, by: 'head', from: 'mouth' }, 'A green mist breathes from its lips and drifts after you, and it takes the mind. Walk out of it.'),
  },
  // The man-lizard of Venus ("In the Walls of Eryx": "only the flat head and the green, slimy, frog-like skin carrying out the idea. They
  // walked erect on their odd, thick stumps, and their suction-discs made curious noises in the mud", "four long, ropy pectoral tentacles";
  // no "skill except building—and using swords and poison darts"; "gesturing, leaping, and laughing with their tentacles";
  // docs/creature_models/venusian_man_lizard.md, decided 2026-12-22, Phase 18a). The sword goes straight in (`eryx_thrust`) and all the way
  // across (`eryx_cut`), and it treads on you, one sucker foot and then the other (`eryx_tread`, `_2`); from afar it blows a dart without a
  // cry (`eryx_dart`), and its tentacles laugh at you, which takes the mind (`eryx_mirth`). The tentacles strike nobody.
  venusian_man_lizard: {
    eryx_thrust: own('bite', { windup: 24, active: 5, recovery: 24, power: 0.25, poise: 0.3, range: [1.4, 3], reach: 1.5, radius: 0.32, height: 0.6, arc: [0, 0], lunge: 0.9, by: 'sword' }, 'The sword comes straight from the hip. Guard it, or roll to one side.'),
    eryx_cut: own('sweep', { windup: 34, active: 8, recovery: 34, power: 0.5, poise: 0.8, range: [0, 3], reach: 1.35, radius: 0.5, height: 0.55, arc: [95, -40], lunge: 1, by: 'sword' }, 'The sword goes back past its right shoulder, then all the way across. Roll through it as it comes.'),
    eryx_tread: own('slam', { windup: 24, active: 5, recovery: 8, power: 0.15, poise: 0.4, range: [0, 2], reach: 0.75, radius: 0.42, height: 0.12, arc: [0, 0], lunge: 0.5, follow: 'eryx_tread_2', by: 'footR' }, 'It treads on you as on a weed, one sucker foot and then the other. Guard the first; roll the second.'),
    eryx_tread_2: link('slam', { windup: 28, active: 5, recovery: 36, power: 0.25, poise: 0.7, reach: 0.85, radius: 0.5, height: 0.12, arc: [0, 0], lunge: 0.6, by: 'footL' }),
    eryx_dart: own('projectile', { windup: 46, active: 1, recovery: 40, power: 0.75, poise: 0.3, range: [3, 18], bolts: { speed: 13, radius: 0.15, at: [0, 1.75, 1.3] }, by: 'tube', from: 'muzzle' }, 'It makes no cry. When the tube comes up to its mouth, step off the line of it.'),
    eryx_mirth: own('gaze', { windup: 48, active: 28, recovery: 30, range: [3, 18], sanity: 0.5, by: 'tentacles', from: 'breast' }, 'The tentacles on its breast sway: it is laughing at you, and it takes the mind. Break the sight of it.'),
  },
} as const satisfies OwnTable;
