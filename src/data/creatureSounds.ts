/**
 * How each creature sounds (playtest round 20: "every enemy its own sound"). A creature's voice was
 * its tier's, so two dozen lesser horrors growled alike, every named one murmured and every great old
 * one sounded the abyss. Now each of the roster's voiced entries is its own mix of the recorded
 * families (data/samples.ts): the call it gives as it goes about, another as it turns on the
 * investigator, its cry when struck and its cry as it dies, all at its own pitch (lower for the bigger
 * and the older); and its blows may sound their own way (`attacks`) over the attack library's
 * (ATTACK_SOUNDS), a blow from afar announced as it begins (`tells`). Where a call is left out, the voice's synthesised recipe stays (the pipers' pipes,
 * the viol, the polyps' whistle). Creatures that are silent stay so: they give no cry, and only their blows may sound (the night-gaunt's, the gug's, the being of Ib's). No two enemies share all four cries.
 */

import type { SampleSetId } from './samples';
import type { AttackId } from './schema';

export interface CreatureSound {
  call?: SampleSetId; // its idle call (omitted: its voice's recipe)
  alert?: SampleSetId; // as it turns on the investigator (omitted: its call)
  hurt?: SampleSetId; // as it is struck
  die?: SampleSetId; // as it dies (omitted: its call, deeper)
  pitch: readonly [lo: number, hi: number]; // playback rate of them all: lower for the bigger and the older
  attacks?: Partial<Record<AttackId, SampleSetId>>; // its own sound for an attack, over the whoosh
  tells?: Partial<Record<AttackId, SampleSetId>>; // heard as an attack's wind-up begins (2026-12-02: a standard enemy's blow from afar is announced by its sound, data/foePace.ts)
}

/** How a blow of the attack library sounds, at its first frame (a spit, at its volley's; a roar, at its window's). */
export interface AttackSound {
  set: SampleSetId;
  gain: number;
  pitch?: number;
}

export const ATTACK_SOUNDS: Partial<Record<AttackId, AttackSound>> = {
  bite: { set: 'snap', gain: 0.9 },
  lunge: { set: 'rip', gain: 0.6 },
  grab: { set: 'rip', gain: 0.55 },
  combo: { set: 'rip', gain: 0.5 },
  combo_2: { set: 'rip', gain: 0.5 },
  combo_3: { set: 'boom', gain: 0.3 },
  slam: { set: 'boom', gain: 0.35 },
  delayed_slam: { set: 'boom', gain: 0.5 },
  crushing_blow: { set: 'boom', gain: 0.75 },
  great_mark: { set: 'boom', gain: 0.75 },
  charge: { set: 'gust', gain: 0.7 },
  dive: { set: 'gust', gain: 0.7 },
  wind_push: { set: 'gust', gain: 1 },
  tentacle_burst: { set: 'whip', gain: 0.75 },
  aoe_ring: { set: 'boom', gain: 0.6 },
  vortex_burst: { set: 'boom', gain: 0.7 },
  quake: { set: 'rumble', gain: 0.7, pitch: 0.8 },
  spit: { set: 'spit', gain: 1 },
  roar: { set: 'roar', gain: 0.8 },
};

const s = (call: SampleSetId | undefined, alert: SampleSetId | undefined, hurt: SampleSetId, die: SampleSetId, lo: number, hi: number, attacks?: CreatureSound['attacks'], tells?: CreatureSound['tells']): CreatureSound => ({ call, alert, hurt, die, pitch: [lo, hi], attacks, ...(tells && { tells }) });

export const CREATURE_SOUNDS: Readonly<Record<string, CreatureSound>> = {
  // Innsmouth and the sea
  // (2026-12-07, Phase 9, its own blows: the paw's swipe, the rip of the drag, the smack of the flailing arms and the wet slap of the fall, a
  // snap as it hops, the spit of the gout and the bay itself; the throat is heard filling before the gout, and the bay begins as a croak)
  deep_one: s('gargle', 'croak', 'frog', 'dieBreath', 0.78, 0.92,
    { deep_rake: 'swipe', deep_drag: 'rip', deep_flail: 'smack', deep_flail_2: 'splat', deep_hop: 'snap', deep_gout: 'spit', deep_bay: 'howl' },
    { deep_gout: 'gurgle', deep_bay: 'croak' }),
  // (2026-12-07, Phase 9, its own blows: the cuff's smack, the rip of the seize, the knocks' thuds and the crunch of the battering, the grunt
  // of the throw and its jabbering; the lantern is heard swung back on its bail, and the jabbering begins as a croak)
  innsmouth_hybrid: s('croak', 'gargle', 'yelp', 'dieMid', 0.95, 1.1,
    { hybrid_cuff: 'smack', hybrid_seize: 'rip', hybrid_knock: 'thud', hybrid_knock_2: 'thud', hybrid_batter: 'crunch', hybrid_lantern: 'grunt', hybrid_jabber: 'chatter' },
    { hybrid_lantern: 'creak', hybrid_jabber: 'croak' }),
  // (2026-12-07, Phase 9, its own blows: the paw's swipe, the hop's thud, the sleeves' gust and the crunch of the bow, the water where the
  // charm falls, the Order's choir and the sea's slap as it rises; the charm is heard on its chain, the howling as a chant, the rite whispered)
  dagon_priest: s('chant', 'gargle', 'hurtMan', 'dieBreath', 0.8, 0.92,
    { order_paw: 'swipe', order_hop: 'thud', order_sleeves: 'gust', order_bow: 'crunch', order_call: 'gurgle', order_chant: 'choral', order_rite: 'splat' },
    { order_call: 'chains', order_chant: 'chant', order_rite: 'whisper' }),
  // (2026-12-21, Phase 16b, its own blows: the fin's swipe, the boom of the block set, the surge's thud, the building's smack, chop and
  // crunch, the brine's spit and a grunt as the stone leaves its hands; the brine gurgles up first, the stone is heard drawn off the floor)
  gnorri: s('frog', 'croak', 'gargle', 'dieSlime', 0.65, 0.8,
    { gnorri_fin: 'swipe', gnorri_set: 'boom', gnorri_surge: 'thud', gnorri_build: 'smack', gnorri_build_2: 'chop', gnorri_build_3: 'crunch', gnorri_brine: 'spit', gnorri_stone: 'grunt' },
    { gnorri_brine: 'gurgle', gnorri_stone: 'stepStone' }),
  // (2026-12-21, Phase 16b: "without voice", so it has no cries; only its blows sound, by what they move: the lips' smack, the platter's
  // clang, the soft body's flesh and slime, the feet's splat, the flame's hiss and the mist's breath; the flame is heard to catch, the mist to well up)
  being_of_ib: { pitch: [0.75, 0.9],
    attacks: { ib_lips: 'smack', ib_platter: 'clang', ib_lurch: 'flesh', ib_dance: 'swipe', ib_dance_2: 'slime', ib_dance_3: 'splat', ib_flame: 'hiss', ib_mist: 'gust' },
    tells: { ib_flame: 'match', ib_mist: 'gurgle' } },
  // (2026-12-21, Phase 16a, its own blows: the fore paw's wet slap, the feelers' slime, the boom of the swell, the pole's stab, thud and
  // crunch, the javelin's swipe and the flute's wail; the javelin is heard lifted with a creak, the piping begins in a whisper)
  moon_beast: s('frog', 'troll', 'squeal', 'dieSlime', 0.5, 0.62,
    { moonbeast_cuff: 'splat', moonbeast_feelers: 'slime', moonbeast_swell: 'boom', moonbeast_pole: 'stab', moonbeast_pole_2: 'thud', moonbeast_pole_3: 'crunch', moonbeast_javelin: 'swipe', moonbeast_flute: 'wail' },
    { moonbeast_javelin: 'creak', moonbeast_flute: 'whisper' }),
  // The cults and the men
  // (2026-12-02, its own blows; since 2026-12-04 its fists', the knife gone: the fist's smack and the two fists' crunch, the rite's swipe, whip
  // and the fist's chop, the thud of the shoulder, the chant itself and, since 2026-12-03, the frenzy's shriek in place of a stone's throw;
  // the chant begins as a whisper, the howling as a bellow)
  cthulhu_cultist: s('growlMan', 'chant', 'hurtMan', 'dieMan', 1.05, 1.15,
    { cultist_cut: 'smack', cultist_offering: 'crunch', cultist_rite: 'swipe', cultist_rite_2: 'whip', cultist_rite_3: 'chop', cultist_jostle: 'thud', cultist_chant: 'chant', cultist_howl: 'shriek' },
    { cultist_chant: 'whisper', cultist_howl: 'bellow' }),
  // (2026-12-21, Phase 16a, its own blows: the spear's stab, the torch's gust, the horns' crunch, the clumping rush, the dance's swipe, slash
  // and stamp, the javelin's whip and the brand's thud where it lands; the javelin is drawn with a grunt, the new torch lit with a match)
  man_of_leng: s('whisper', 'laugh', 'hurtMan', 'dieMan', 1.15, 1.3,
    { leng_jab: 'stab', leng_torch: 'gust', leng_butt: 'crunch', leng_rush: 'stepStone', leng_dance: 'swipe', leng_dance_2: 'slash', leng_dance_3: 'boom', leng_javelin: 'whip', leng_brand: 'thud' },
    { leng_javelin: 'grunt', leng_brand: 'match' }),
  // (2026-12-02, its own blows: the nails' rip, the seized flesh, the fists' thud and the head's smack, the grunt of the heave and the
  // scream itself; the stone is heard grinding out of the wall, and the scream begins with a groan of the dead lungs)
  reanimated_corpse: s('zombie', 'growlMan', 'zombie', 'dieMan', 0.9, 1,
    { corpse_claw: 'rip', corpse_seize: 'flesh', corpse_batter: 'thud', corpse_batter_2: 'smack', corpse_stone: 'grunt', corpse_scream: 'shriek' },
    { corpse_stone: 'crunch', corpse_scream: 'groan' }),
  // (2026-12-17, Phase 14a, its own blows: the dry crocodile snap, heavy double slam, stiff grip, alternating fore-arm clubs, shattered
  // offering jar and hollow funeral groan; the clay jar rattles in hand first, the groan wells up from a dry throat gurgle)
  hybrid_mummy: s('zombie', 'groan', 'hurtMan', 'dieMan', 0.65, 0.75,
    { mummy_snap: 'snap', mummy_slam: 'boom', mummy_grab: 'flesh', mummy_swipe: 'swipe', mummy_swipe_2: 'smack', mummy_urn: 'splat', mummy_groan: 'groan' },
    { mummy_urn: 'rattle', mummy_groan: 'gurgle' }),
  // (2026-12-18, Phase 15a, its own blows: the scrape of the draw, the hilt's clang, the swish of the measuring point, the long cut's chop, the
  // hollow vanishing, the thought's whisper and the choral command; the thought rises on a bell, the command falls in a chant)
  kn_yan_dweller: s('choral', 'wail', 'hurtMan', 'dieMan', 0.8, 0.9,
    { tsathian_draw: 'slash', tsathian_hilt: 'clang', tsathian_measure: 'swingLight', tsathian_measure_2: 'chop', tsathian_fade: 'ghost', tsathian_thought: 'whisper', tsathian_command: 'choral' },
    { tsathian_thought: 'bell', tsathian_command: 'chant' }),
  // Things of the dark and the burrow
  // (2026-12-02, its own blows: the jaws' snap, the claws' rip, the three of its worrying, a snarl as it bounds, the grunt of the throw and
  // the glibber itself; the bone is heard dug out of the ground, and the cry begins with a meep, before either is seen)
  ghoul: s('chatter', 'goblin', 'squeal', 'dieMid', 0.8, 0.95,
    { ghoul_snap: 'snap', ghoul_rake: 'rip', ghoul_worry: 'whip', ghoul_worry_2: 'smack', ghoul_worry_3: 'crunch', ghoul_bound: 'snarl', ghoul_bone: 'grunt', ghoul_glibber: 'cackle' },
    { ghoul_bone: 'rattle', ghoul_glibber: 'squeak' }),
  // (2026-12-21, Phase 16a, its own blows: the muzzle's snap, the forehooves' boom, the leap's thud, the mauling's rip, slash and the crunch of
  // the stamp, the cough's grunt and the kicked shard's swipe; the cough begins in a growl, the hoof is heard scraping before the kick)
  ghast: s('goblin', 'beast', 'yelp', 'dieBreath', 0.75, 0.9,
    { ghast_nip: 'snap', ghast_hooves: 'boom', ghast_leap: 'thud', ghast_maul: 'rip', ghast_maul_2: 'slash', ghast_maul_3: 'crunch', ghast_cough: 'grunt', ghast_fling: 'swipe' },
    { ghast_cough: 'growl', ghast_fling: 'stepDirt' }),
  // (2026-12-21, Phase 16a, its own blows: the nibble's snap, the pounce's smack, the scratches' swipe and click and the bite's crunch, the dart
  // through the grass, the spring's thud, its fluttering speech and the eyes' whisper; the speech begins in a flutter of wings, the eyes in a squeak)
  zoog: s('chatter', 'squeak', 'squeal', 'dieMid', 1.35, 1.55,
    { zoog_nibble: 'snap', zoog_pounce: 'smack', zoog_worry: 'swipe', zoog_worry_2: 'click', zoog_worry_3: 'crunch', zoog_dart: 'stepDirt', zoog_spring: 'thud', zoog_flutter: 'chatter', zoog_eyes: 'whisper' },
    { zoog_flutter: 'wings', zoog_eyes: 'squeak' }),
  // (2026-12-21, Phase 16a: it is silent, so it has no cries; only its blows sound, by what they move: the paw's swipe, the tail's whip, the
  // clutch's rip and the knead's flesh, the swoop's gust, the stone's thud and the air the blank turns on; every tell is the rush of a wing beat)
  night_gaunt: { pitch: [0.9, 1.05],
    attacks: { gaunt_tickle: 'swipe', gaunt_lash: 'whip', gaunt_clutch: 'rip', gaunt_knead: 'flesh', gaunt_swoop: 'gust', gaunt_drop: 'thud', gaunt_blank: 'wings' },
    tells: { gaunt_drop: 'wings', gaunt_blank: 'gust' } },
  // (2026-12-08, Phase 11, its own blows; "They were so hideously silent; there was hardly a squeal", "a hellish panting and stifled
  // grunting": no call, a stifled grunt as it sees you, its hurt the squeal; the fangs' snap, the claw's swipe, the talons' rip and slash,
  // the teeth's crunch, the thud of the spring, the clod's chop of earth and a breath before the stare; the clod is heard dug, the stare
  // begins in a wet panting)
  martense_degenerate: s(undefined, 'grunt', 'squeal', 'dieMid', 1.1, 1.25,
    { martense_fang: 'snap', martense_claw: 'swipe', martense_tear: 'rip', martense_tear_2: 'slash', martense_tear_3: 'crunch', martense_drop: 'thud', martense_clod: 'chop', martense_stare: 'hiss' },
    { martense_clod: 'stepDirt', martense_stare: 'gurgle' }),
  // (2026-12-02, its own blows: the snap of the teeth, the rip as it drags, the frenzy's swipe and the crunch of the fall, its gibbering, the
  // grunt of the lob; the skull is heard wrenched from the heap, and the gibbering begins as a growl in the throat)
  exham_troglodyte: s('zombie', 'goblin', 'yelp', 'dieMid', 1.25, 1.4,
    { trog_gnaw: 'snap', trog_drag: 'rip', trog_frenzy: 'swipe', trog_frenzy_2: 'crunch', trog_gibber: 'gargle', trog_skull: 'grunt' },
    { trog_gibber: 'growl', trog_skull: 'rattle' }),
  rat_swarm: s('squeak', 'chatter', 'squeal', 'dieSlime', 1.3, 1.5, { rats_devour: 'crunch' }), // (2026-12-02, its own blow: lean jaws)
  // (2026-12-18, Phase 15b, its own blows: the jaw's snap, the rip of the elbow's hook, the flat hand's smack, the brushing swipe and the
  // shoulder's thud, the palms' boom and the broken human wail; the palms' steps are heard on the stone first, the cry begins in a groan)
  beast_in_the_cave: s('beast', 'snarl', 'yelp', 'dieBreath', 0.9, 1,
    { cave_chop: 'snap', cave_pin: 'rip', cave_stumble: 'smack', cave_stumble_2: 'swipe', cave_stumble_3: 'thud', cave_echo: 'boom', cave_voice: 'wail' },
    { cave_echo: 'stepStone', cave_voice: 'groan' }),
  // (2026-12-16, Phase 13a, its own blows: the horn's snap, the long arm's swipe, the three-beat maul's rip/slash/crunch, the six-limb
  // rush's thud, the ice heave's grunt and the mountain howl; the ice shard cracks out of the crust first, the howl begins in a low growl)
  gnoph_keh: s('beast', 'troll', 'growl', 'dieBig', 0.85, 0.95,
    { gnoph_gore: 'snap', gnoph_sweep: 'swipe', gnoph_maul: 'rip', gnoph_maul_2: 'slash', gnoph_maul_3: 'crunch', gnoph_rush: 'thud', gnoph_ice: 'grunt', gnoph_howl: 'howl' },
    { gnoph_ice: 'rattle', gnoph_howl: 'growl' }),
  // (2026-12-18, Phase 15a, its own blows: the arm's scrape, the tamping boom, the joints' crack as it takes hold, the flat slap after, the grunt
  // of the throw and the heel's thud; the paving scrapes as it is scooped, the tread rumbles before the knock)
  ym_bhi: s('zombie', 'troll', 'groan', 'dieBig', 0.7, 0.8,
    { bhi_check: 'swipe', bhi_tamp: 'boom', bhi_take: 'crunch', bhi_take_2: 'smack', bhi_cast: 'grunt', bhi_tread: 'thud' },
    { bhi_cast: 'stepStone', bhi_tread: 'rumble' }),
  // (2026-12-18, Phase 15b, its own blows: the bark's snap, the brow's grunt, the rolling thud of the run, the shoulder's scrape and the
  // shuffle of the hind end, the stamp's boom and the broken bellow; the stamp rumbles before it lands, the bellow begins in a growl)
  gyaa_yothn: s('beast', 'bellow', 'roar', 'dieBig', 0.6, 0.7,
    { gyaa_nip: 'snap', gyaa_brow: 'grunt', gyaa_bolt: 'thud', gyaa_lean: 'swipe', gyaa_lean_2: 'stepDirt', gyaa_stamp: 'boom', gyaa_alarm: 'bellow' },
    { gyaa_stamp: 'rumble', gyaa_alarm: 'growl' }),
  // (2026-12-17, Phase 14a, its own blows: the low jaw snap, tail whip, corridor rush, 3-beat human-hand rend, sandstone sling and rushing
  // desert hiss; the sandstone scrapes on floor grit first, the hiss begins in a dry reptilian rattle)
  nameless_city_reptile: s('rattle', 'hiss', 'squeal', 'dieBreath', 0.7, 0.8,
    { nameless_snap: 'snap', nameless_tail: 'whip', nameless_rush: 'thud', nameless_rend: 'rip', nameless_rend_2: 'slash', nameless_rend_3: 'crunch', nameless_shard: 'grunt', nameless_hiss: 'hiss' },
    { nameless_shard: 'stepDirt', nameless_hiss: 'rattle' }),
  // (2026-12-22, Phase 18a: "The sly devils hadn't made a sound", so it has no cries; only its blows sound, by what they move: the sword's
  // stab and swipe, the sucker's smack and the splat of its whole weight, the dart's puff, the wet slap of the tentacles laughing; the dart
  // is heard clicked into its tube, the laugh begins with a smack on its own breast)
  venusian_man_lizard: { pitch: [0.85, 0.95],
    attacks: { eryx_thrust: 'stab', eryx_cut: 'swipe', eryx_tread: 'smack', eryx_tread_2: 'splat', eryx_dart: 'spit', eryx_mirth: 'slime' },
    tells: { eryx_dart: 'click', eryx_mirth: 'smack' } },
  // (2026-12-18, Phase 15a, its own blows: the nip's snap, the brow's thud, the scale rasp of the weave and the teeth's click on its return, the
  // spat venom and the whispered fang; the venom is warned by a wet hiss, the fang by a gathering whine)
  serpent_man: s('rattle', 'hiss', 'hiss', 'dieBreath', 0.9, 1,
    { valusia_nip: 'snap', valusia_butt: 'thud', valusia_weave: 'swipe', valusia_weave_2: 'click', valusia_drop: 'spit', valusia_fix: 'whisper' },
    { valusia_drop: 'hiss', valusia_fix: 'buzz' }),
  child_of_yig: s('rattle', 'hiss', 'squeal', 'dieSlime', 1.1, 1.3, { brood_prick: 'snap' }), // (2026-12-18, Phase 15b: its one bite, after the rattle stops)
  albino_penguin: s('penguin', 'raven', 'squeal', 'dieMid', 0.9, 1.1),
  // The dream's beasts
  // (2026-12-21, Phase 16a, its own blows: the jaws' snap, the pin's smack, the spring's gust, the rakes' swipe and rip and the kick's thud, the
  // yowl and the stare's hiss; the yowl begins in a snarl, the stare in a growl)
  cat_from_saturn: s('yowl', 'snarl', 'yelp', 'dieMid', 1.1, 1.25,
    { saturn_bite: 'snap', saturn_pin: 'smack', saturn_spring: 'gust', saturn_rake: 'swipe', saturn_rake_2: 'rip', saturn_rake_3: 'thud', saturn_yowl: 'yowl', saturn_stare: 'hiss' },
    { saturn_yowl: 'snarl', saturn_stare: 'growl' }),
  // (2026-12-21, Phase 16b, its own blows: the jaws' snap, the web's splat, the hop's thud, the gnawing's rip, flesh and crunch, the swipe
  // that flings the muck and the croak itself, which is its call now; the muck is heard scooped up, the croak fills the throat first)
  wamp: s('croak', 'snarl', 'squeal', 'dieBreath', 0.95, 1.1,
    { wamp_snap: 'snap', wamp_slap: 'splat', wamp_hop: 'thud', wamp_gnaw: 'rip', wamp_gnaw_2: 'flesh', wamp_gnaw_3: 'crunch', wamp_muck: 'swipe', wamp_croak: 'croak' },
    { wamp_muck: 'stepDirt', wamp_croak: 'gurgle' }),
  // (2026-12-07, Phase 10, its own blows: the beak's snap, the beat of the wings as it flops down, the swipe of the webbed feet and the
  // whip of the wing come round, the thud of the swoop, the splat of the retch and the shriek itself; the retch is heard rising in the
  // gullet, the shriek begins as a crow's caw)
  winged_hybrid: s('raven', 'shriek', 'yelp', 'dieBreath', 0.8, 0.9,
    { festival_beak: 'snap', festival_flop: 'wings', festival_claw: 'swipe', festival_claw_2: 'whip', festival_swoop: 'thud', festival_retch: 'splat', festival_shriek: 'shriek' },
    { festival_retch: 'gurgle', festival_shriek: 'raven' }),
  // (2026-12-02, its own blows: the piping, a breath drawing the body in, the bubbles as one is drawn under; the piping begins as a chorus and
  // the beckoning as a whisper)
  moon_bog_wraith: s('wail', 'shriek', 'hiss', 'dieBreath', 0.85, 0.95,
    { wraith_pipes: 'ghost', wraith_beckon: 'gust', wraith_drown: 'gurgle' },
    { wraith_pipes: 'choral', wraith_beckon: 'whisper' }),
  // The greater
  // (2026-12-11, Phase 11, its own blows: the nipper's snap, the seize's click of horn locking, the clatter's rattle and the clap's chop, the
  // spore pod's puff and the buzz; the pod is heard as a wet hiss of the ridges first, the buzz as its drone rising)
  mi_go: s('buzz', 'click', 'bat', 'dieBreath', 0.85, 0.95,
    { migo_nipper: 'snap', migo_seize: 'click', migo_clatter: 'rattle', migo_clatter_2: 'chop', migo_spore: 'gust', migo_buzz: 'buzz' },
    { migo_spore: 'hiss', migo_buzz: 'buzz' }),
  // (2026-12-16, Phase 13a, its own blows: the crinoid whip, the radial wing flare, the gliding slash and lower-arm thud, the emitter's
  // zap and the musical piping; the emitter clicks metallic first, the piping begins in a rising note)
  elder_thing: s('penguin', 'click', 'bat', 'dieBreath', 0.55, 0.7,
    { elder_whip: 'whip', elder_radiate: 'wings', elder_stride: 'swipe', elder_stride_2: 'thud', elder_disturb: 'zap', elder_pipe: 'penguin' },
    { elder_disturb: 'click', elder_pipe: 'wail' }),
  // (2026-12-17, Phase 13b, its own blows alongside the Elder variant's old shared map: erupting pseudopods, return whip, twin engulf, heavy slam,
  // bursting eye-pustules, wet spit blister and "Tekeli-li!" piping; the spit gurgles in the temporary gullet first, the piping begins in a rising wail)
  shoggoth: s('penguin', 'slime', 'gargle', 'dieSlime', 0.95, 1.1,
    { tentacle_burst: 'slime', grab: 'slime', slam: 'slime', shog_lash: 'slime', shog_lash_2: 'whip', shog_engulf: 'gargle', shog_slam: 'thud', shog_pustules: 'splat', shog_slime: 'spit', shog_pipe: 'penguin' },
    { shog_slime: 'gurgle', shog_pipe: 'wail' }),
  // (2026-12-21, Phase 17a, decision 3: it gives no cry, for the tale gives the Great Old Ones "transmitted thought" for speech; only its
  // blows sound, by what they move: the great arm's whip, the mantle's boom on the stone, the arms' slap, the lesser arms' swipe and slime,
  // the arm gurgling down a joint of the paving and the thought's whisper; the arm is heard thinning, wet, and the thought begins in a pulse
  // so low that it is felt before it is heard)
  star_spawn: { pitch: [0.6, 0.75],
    attacks: { spawn_lash: 'whip', spawn_fall: 'boom', spawn_seize: 'splat', spawn_coil: 'swipe', spawn_coil_2: 'slime', spawn_reach: 'gurgle', spawn_dream: 'whisper' },
    tells: { spawn_reach: 'slime', spawn_dream: 'rumble' } },
  // (2026-12-17, Phase 14a, its own blows: projector lightning zap and heavy ray, twin pincer sweeps, scissor clamp, close overload arc and
  // three-eyed clicking study; the projector shutter clicks first, the mind-probe begins in rapid claw-chatter)
  yithian: s('click', 'whisper', 'bat', 'dieBreath', 0.7, 0.85,
    { yith_bolt: 'zap', yith_beam: 'boom', yith_nip: 'rip', yith_nip_2: 'slash', yith_clamp: 'snap', yith_arc: 'crunch', yith_probe: 'whisper' },
    { yith_bolt: 'click', yith_beam: 'click', yith_probe: 'chatter' }),
  // (2026-12-17, Phase 14b, standard & boss blows: whistling gale, unseen tentacle snare/lash, 5-pad stomp, whistling squall, alien pipe,
  // whirlwinds and marching whistle rows; siphon pipes/squalls begin in a rising wind-whine)
  flying_polyp: s(undefined, 'gust', 'slime', 'dieSlime', 0.7, 0.85,
    { polyp_gust: 'gust', polyp_snare: 'slime', polyp_flail: 'whip', polyp_flail_2: 'swipe', polyp_stamp: 'thud', polyp_squall: 'bellow', polyp_pipe: 'wail', polyp_wind: 'gust', polyp_grip: 'slime', polyp_lash: 'whip', polyp_gale: 'gust', polyp_gale_burst: 'boom', polyp_burst: 'splat', polyp_whistle: 'wail' },
    { polyp_gust: 'gust', polyp_squall: 'hiss', polyp_pipe: 'wail', polyp_gale: 'gust', polyp_whistle: 'wail' }),
  // (2026-12-21, Phase 16b: "gugs have no voice", so it has no cries; only its blows sound, by what they move: the talons' swipe, the pounding's
  // boom, the rip of the seizing and the crunch of the upright mouth, the stone's thud, the flesh of the working face; the stone is heard torn
  // out of the ground, the face begins with a creak)
  gug: { pitch: [0.55, 0.65],
    attacks: { gug_talons: 'swipe', gug_fists: 'boom', gug_seize: 'rip', gug_jaws: 'crunch', gug_stone: 'thud', gug_grimace: 'flesh' },
    tells: { gug_stone: 'rumble', gug_grimace: 'creak' } },
  // (2026-12-21, Phase 16b, its own blows; known "only by dim rumour, from the rustling they make amongst mountains of bones and the slimy
  // touch they have": it rattles through bones where it went about with a rumble and a dragon's roar, and its blows are slime, a boom, flesh, a
  // smack, a splat, the spat slime and the thud as it goes under; the slime gurgles up first, the ridge begins in the bones' rattle)
  dhole: s('rattle', 'rumble', 'slime', 'dieBig', 0.7, 0.85,
    { dhole_maw: 'slime', dhole_length: 'boom', dhole_writhe: 'flesh', dhole_writhe_2: 'smack', dhole_writhe_3: 'splat', dhole_slime: 'spit', dhole_tunnel: 'thud' },
    { dhole_slime: 'gurgle', dhole_tunnel: 'rattle' }),
  // (2026-12-21, Phase 16b, its own blows; "tittering hilariously", "fly screaming": it titters where it croaked as a raven, and its blows are the
  // teeth's snap, the wings' gust, the stoop's thud, the whip of the skim, the head's swipe, smack and crunch, the scream and the click of the
  // rime; the scream begins in a titter, the rime in a beat of the wings)
  shantak: s('cackle', 'shriek', 'bat', 'dieBig', 0.5, 0.6,
    { shantak_bite: 'snap', shantak_buffet: 'gust', shantak_stoop: 'thud', shantak_skim: 'whip', shantak_toss: 'swipe', shantak_toss_2: 'smack', shantak_toss_3: 'crunch', shantak_scream: 'shriek', shantak_nitre: 'click' },
    { shantak_scream: 'cackle', shantak_nitre: 'wings' }),
  // (2026-12-18, Phase 15b, its own blows: the flick's wet whip, the fold's sucking slime, the crest's rush and the far end's plop, the spat
  // bead and the tearing thread; the bead bubbles up first, the thread hisses as the lobe narrows)
  formless_spawn: s('slime', 'gargle', 'slime', 'dieSlime', 0.6, 0.75,
    { nkai_flick: 'whip', nkai_fold: 'slime', nkai_crest: 'splat', nkai_crest_2: 'smack', nkai_glob: 'spit', nkai_thread: 'rip' },
    { nkai_glob: 'gurgle', nkai_thread: 'hiss' }),
  // (2026-12-22, Phase 18a, its own voice and blows: "from the twistings of these came clicking, twanging sounds in measured, deliberate
  // rhythms": the red spikes click over, rattle as it sees you and chatter as it is struck; the claws' swipe, the clasp's snap, the raised
  // length's bodyfall and the fan's whip, the lightning's zap and the mirror's charge; the spark is told by the spikes, the mirror by a click)
  yekubian: s('click', 'rattle', 'chatter', 'dieSlime', 0.6, 0.7,
    { yekub_rake: 'swipe', yekub_clasp: 'snap', yekub_topple: 'bodyfall', yekub_topple_2: 'whip', yekub_spark: 'zap', yekub_mirror: 'charge' },
    { yekub_spark: 'rattle', yekub_mirror: 'click' }),
  being_from_beyond: s('wail', 'shriek', 'bat', 'dieSlime', 1.1, 1.3, { being_devour: 'slime', being_quiver: 'whip' }), // (2026-12-02, its own blows)
  // (2026-12-08, Phase 11, its own blows, all invented: the maw's snap, the tentacles' whip, the hoof's thud and the rearing crash's boom,
  // the charge, the retch's spit and the Goat's bray; the retch is heard as a wet heave in the throat, the bray as a growl drawn in first)
  thousand_young: s('beast', 'troll', 'squeal', 'dieSlime', 0.75, 0.85,
    { young_snap: 'snap', young_lash: 'whip', young_trample: 'thud', young_trample_2: 'boom', young_charge: 'charge', young_ichor: 'spit', young_bleat: 'bellow' },
    { young_ichor: 'gurgle', young_bleat: 'growl' }),
  // The named
  colour_out_of_space: s('choral', 'wail', 'bat', 'dieBreath', 1.4, 1.6),
  wilbur_whateley: s('troll', 'laugh', 'hurtMan', 'dieMan', 0.85, 0.95),
  dunwich_horror: s('rumble', 'dragon', 'roar', 'dieBig', 0.7, 0.8),
  keziah_mason: s('cackle', 'shriek', 'yelp', 'dieBreath', 1, 1.1),
  brown_jenkin: s('chatter', 'squeak', 'squeal', 'dieSlime', 1.2, 1.35),
  black_man: s('laugh', 'chant', 'hurtMan', 'dieMan', 0.55, 0.65),
  joseph_curwen: s('chant', 'laugh', 'hurtMan', 'dieMan', 0.88, 0.98),
  simon_orne: s('whisper', 'cackle', 'hurtMan', 'dieBreath', 0.9, 1),
  edward_hutchinson: s('chant', 'wail', 'hurtMan', 'dieMan', 0.7, 0.8),
  curwen_pit_thing: s('zombie', 'slime', 'squeal', 'dieSlime', 0.6, 0.7),
  ephraim_waite: s('chant', 'laugh', 'hurtMan', 'dieBreath', 0.82, 0.92),
  haunter_of_the_dark: s('bat', 'shriek', 'raven', 'dieBig', 0.6, 0.7, { dive: 'gust' }),
  whisperer: s('whisper', 'chant', 'hurtMan', 'dieMan', 0.65, 0.75),
  the_hound: s('howl', 'beast', 'yelp', 'dieBig', 0.7, 0.8),
  the_unnamable: s('wail', 'slime', 'shriek', 'dieSlime', 0.6, 0.7, { unnamable_lash: 'rip' }), // a hoof and claws, no lash: no whip (2026-12-06)
  shunned_house_entity: s('slime', 'rumble', 'gargle', 'dieBreath', 0.65, 0.75, { shunned_mould: 'gust', shunned_elbow: 'splat' }), // (2026-12-08: its vapour laps out, no tendril's whip; the elbow of jelly comes down wet)
  lilith: s('shriek', 'cackle', 'yelp', 'dieBreath', 1.05, 1.15),
  // (2026-12-23, Phase 19b: it squeaked as a bat does when it was struck, and died with a great beast's cry; now its glass is heard, and at the end the string)
  zann_window_thing: s(undefined, 'gust', 'zannGlass', 'zannSnap', 0.92, 1),
  voice_in_the_tomb: s('whisper', 'wail', 'shriek', 'dieBreath', 0.55, 0.65),
  // (2026-12-22, Phase 16c: "these toad-things had no voices", so where it called as a choir, chanted and cried out as a man it now pipes on its
  // carven flute, and only its wet flesh is heard when it is struck; its blows are the flute's note, the silk's gust, and the clay lamp's flame
  // spat out and swung round; the run of five is piped before it flies, a shrill note brings the stones down, the pit's air is heard before it pulls)
  high_priest: s('priestPiping', 'priestShrill', 'slime', 'dieSlime', 0.92, 1.02,
    { priest_flute: 'priestNote', priest_flute_2: 'priestNote', priest_fan: 'priestNote', priest_silk: 'gust', priest_lamp: 'priestLick', priest_lamp_2: 'priestLick', priest_sweep: 'priestBlaze', priest_void_burst: 'boom' },
    { priest_fan: 'priestPiping', priest_monastery: 'priestShrill', priest_incense: 'gurgle', priest_void: 'gust' }),
  colossus_pyramids: s('rumble', 'troll', 'dragon', 'dieBig', 0.5, 0.6,
    { colossus_paw: 'thud', colossus_grasp: 'crunch', colossus_lumber: 'boom', colossus_sands: 'rumble', colossus_hammer: 'boom', colossus_jaws: 'snap', colossus_heave: 'boom', colossus_dunes: 'rumble', colossus_columns: 'thud' }),
  martins_beach_horror: s('whale', 'gargle', 'frog', 'dieBig', 0.55, 0.65),
  dr_munoz: s('whisper', 'growlMan', 'hurtMan', 'dieMan', 1, 1.1),
  charles_le_sorcier: s('chant', 'cackle', 'hurtMan', 'dieBreath', 0.95, 1.05),
  medusa_gorgon: s('rattle', 'shriek', 'hiss', 'dieBreath', 0.78, 0.88),
  // (2026-12-22, Phase 16c, his blows: the poppies shed in a gust, the burst of what the abyss gives back; the sleeper's deep breath before the
  // vapours leave his lips, "a clock strike somewhere" before the hours close in, and the "low and damnably insistent whine from very far away"
  // before the red-gold shaft falls)
  hypnos: s('whisper', 'choral', 'wail', 'dieBreath', 0.72, 0.82,
    { hypnos_poppy: 'gust', hypnos_abyss_burst: 'boom' },
    { hypnos_slumber: 'hypnosBreath', hypnos_hours: 'hypnosClock', hypnos_ray: 'hypnosWhine', hypnos_circle: 'hypnosWhine' }),
  the_outsider: s('zombie', 'wail', 'shriek', 'dieMan', 0.7, 0.8),
  terrible_old_man: s('cackle', 'growlMan', 'hurtMan', 'dieBreath', 0.65, 0.75),
  // (2026-12-23, Phase 19a, his own voice, "queerly alien … as if it caused the vocal apparatus some difficulty", "a buzzing sound": no man's cry and no
  // roar. He buzzes under the muffler as he goes about, rattles hollow as he turns on you, and is struck and felled in the same shell; the key is heard
  // to turn as each thing leaves it, and his clock before he goes into it)
  zkauba: s('zkaubaBuzz', 'zkaubaRattle', 'zkaubaStruck', 'zkaubaRattle', 0.92, 1.04,
    { zkauba_spell: 'zkaubaKey', zkauba_rays: 'zkaubaKey', zkauba_rays_2: 'zkaubaKey', zkauba_fan: 'zkaubaKey', zkauba_sweep: 'zkaubaKey', zkauba_suns: 'zkaubaKey', zkauba_prism: 'zkaubaRattle' },
    { zkauba_clock: 'zkaubaClock', zkauba_suns: 'zkaubaRattle' }),
  // The great old ones
  cthulhu: s('whale', 'dragon', 'roar', 'dieBig', 0.4, 0.5, { tentacle_burst: 'slime' }),
  father_dagon: s('rumble', 'whale', 'gargle', 'dieBig', 0.62, 0.72),
  mother_hydra: s('whale', 'roar', 'frog', 'dieBig', 0.75, 0.85, { spit: 'spit', dive: 'croak' }), // (2026-12-07) her hop begins on her kind's croak ("croaking, baying"), not a wing's gust
  // (2026-12-23, Phase 18c: no throat at all, for there is nobody in the mantle: the whisper goes about with him as it did, a wind with water in it
  // rises as he turns on you, a stick into soaked cloth when he is struck, and the cloth falls in empty; his name is whispered, and the tatters crack)
  hastur: s('whisper', 'hasturMoan', 'hasturStruck', 'hasturFall', 0.5, 0.6, { hastur_name: 'whisper', hastur_tatters: 'hasturLash' }),
  tsathoggua: s('frog', 'rumble', 'squeal', 'dieSlime', 0.4, 0.5, { spit: 'spit' }),
  ghatanothoa: s('rumble', 'choral', 'shriek', 'dieBig', 0.5, 0.6),
  // (2026-12-22, Phase 18b, its own voice and blows: no troll and no bellow; it gurgles down its proboscis, bays through it like a cracked trumpet
  // as it turns on you, and barks when struck. The embrace closes with a hundred small mouths, a claw snaps, the proboscis darts with a whip's
  // crack; the charge and the trumpet are told by the breath it fills itself with)
  rhan_tegoth: s('rhanMoan', 'rhanTrumpet', 'rhanHurt', 'dieBig', 0.86, 0.94,
    { rhan_suckers: 'rhanDrink', rhan_proboscis: 'whip', rhan_claws: 'rhanSnap', rhan_feast: 'rhanSnap', rhan_feast_2: 'rhanSnap', rhan_feast_3: 'whip', rhan_throne: 'rumble', rhan_hum: 'rhanTrumpet', rhan_stomp: 'boom' },
    { rhan_throne: 'rhanFill', rhan_hum: 'rhanFill' }),
  yig: s('rattle', 'hiss', 'roar', 'dieBreath', 0.5, 0.6, { spit: 'spit', bite: 'snap' }),
  bokrug: s('croak', 'whale', 'frog', 'dieSlime', 0.4, 0.5),
  nug: s('beast', 'zombie', 'squeal', 'dieSlime', 0.45, 0.55),
  yeb: s('gargle', 'rumble', 'slime', 'dieBreath', 0.45, 0.55),
  great_ones: s('choral', 'chant', 'roar', 'dieBig', 0.85, 0.95),
  // The outer gods
  // (2026-12-24, Phase 19c: he has no throat to cry with or to breathe his last: the cloth is heard, cut and then come down over nothing; the chanting,
  // "no sound" of a voice, stays, and his own half-rhythm goes under it in his clips, data/creatureFoley.ts)
  umr_at_tawil: s('chant', 'choral', 'umrStruck', 'umrFall', 0.5, 0.6),
  azathoth: s(undefined, 'rumble', 'azathothTar', 'dieBig', 0.4, 0.5), // (2026-12-24, Phase 20d: the bat is gone; struck, he bubbles, and what else is heard of him is his clips' (creatureFoley.ts))
  daemon_pipers: s(undefined, 'piperBreath', 'piperBreath', 'dieBreath', 0.8, 0.9), // (2026-12-24, Phase 20c: the bat and the wind are gone; what is heard of them is breath in a cracked tube, and their flutes and the wet of them are their clips' (creatureFoley.ts))
  other_gods: s(undefined, undefined, 'slime', 'dieSlime', 0.5, 0.62, { othergods_scream: 'shriek' }), // (2026-12-23, Phase 20a: "voiceless": its feet, its paws and its breath are its clips' (creatureFoley.ts); the one shriek is a man's, Barzai's, going up)
  yog_sothoth: s('choral', 'rumble', 'yogKnock', 'dieBig', 0.42, 0.5), // (2026-12-24, Phase 20d: struck, there is glass, and the chant is gone; the choir and the rumble lower)
  ancient_ones: s('choral', 'chant', 'ancientsCloth', 'dieBreath', 0.48, 0.56), // (2026-12-24, Phase 20c: struck, there is cloth, and nobody cries out)
  shub_niggurath: s('whale', undefined, 'slime', 'dieSlime', 0.42, 0.5, { tentacle_burst: 'slime', shub_bleat: 'goatsWithin' }), // (2026-12-24, Phase 20b: the whale and the slime for the mass of her; the troll is gone, and her mouths' bleating, her hoofs and her young are her clips' (creatureFoley.ts))
  nyarlathotep: s('laugh', undefined, 'nyarLinen', 'nyarHowl', 0.5, 0.6, { nyar_howl: 'nyarHowl' }), // (2026-12-24, Phase 20e: the choir is gone, and the shriek: struck, there is linen; what is heard besides is his clips' (creatureFoley.ts), and his last form's cry is one howl with a hall full of people in it)
  // Allies that have a voice
  // (their own blows, 2026-12-24, Phase 21b: a tick of teeth, the claws' rip, soft feet and one long yowl; and the javelin's wood, its iron, his wet snap,
  // the whistle of the throw, which is heard as he sights, and the meep, which is heard as his head goes up)
  cats_of_ulthar: { ...s('yowl', undefined, 'yelp', 'dieMid', 1.05, 1.25),
    attacks: { ulthar_bite: 'click', ulthar_throat: 'snarl', ulthar_cuff: 'swipe', ulthar_cuff_2: 'rip', ulthar_cuff_3: 'flesh', ulthar_spring: 'smack', ulthar_leap: 'thud', ulthar_clan: 'yowl' },
    tells: { ulthar_cuff: 'hiss', ulthar_spring: 'growl', ulthar_leap: 'growl', ulthar_clan: 'yowl' } },
  pickman: { ...s('chatter', undefined, 'yelp', 'dieMid', 0.65, 0.75),
    attacks: { pickman_butt: 'chop', pickman_lever: 'clang', pickman_gnaw: 'stab', pickman_gnaw_2: 'rip', pickman_gnaw_3: 'snap', pickman_thrust: 'stab', pickman_javelin: 'whip', pickman_meep: 'chatter' },
    tells: { pickman_javelin: 'whisper', pickman_meep: 'chatter' } },
  // Allies that keep quiet (2026-12-24, Phase 21: their blows alone sound). Nodens: the hand's sweep, the palm's boom, the dolphins' smack, flesh and the
  // shell's fall, the light's hum, the bellow itself and the thunder; the light is heard to gather, the thunder to roll before it. The tritons: the
  // tail's slap, wet, wetter and wettest, the shell's stab, the dart's thud; the conch's two notes are heard before they strike, as the lines on them say.
  nodens: { pitch: [0.7, 0.8],
    attacks: { nodens_hand: 'swipe', nodens_palm: 'boom', nodens_dolphins: 'smack', nodens_dolphins_2: 'flesh', nodens_dolphins_3: 'crunch', nodens_ribbons: 'choral', nodens_bellow: 'bellow', nodens_thunder: 'thunder' },
    tells: { nodens_ribbons: 'charge', nodens_thunder: 'rumble' } },
  tritons: { pitch: [1.05, 1.2],
    attacks: { triton_fluke: 'swipe', triton_conch: 'stab', triton_sport: 'smack', triton_sport_2: 'splat', triton_sport_3: 'boom', triton_dart: 'thud', triton_blast: 'gust', triton_tune: 'wail' },
    tells: { triton_blast: 'whale', triton_tune: 'whale' } },
  // (the priests' own, 2026-12-24, Phase 21c: the flame catching as his hand opens, and its hiss; the pillar's roar out of the ground, sung up; low
  // fire all round; the air of four palms; and what carries them)
  nasht_kaman_thah: { pitch: [0.92, 1.02],
    attacks: { nasht_flame: 'hiss', nasht_pillar: 'rumble', nasht_ward: 'hiss', nasht_palms: 'gust', nasht_step: 'gust' },
    tells: { nasht_flame: 'match', nasht_pillar: 'choral', nasht_ward: 'match' } },
  // (the archivist's own, 2026-12-24, Phase 21d: "a kind of clicking and scraping", the race's speech: a click where a nipper raps, chatter before
  // the remark of three; the book case a thin clang, much too light for its size; the machine's wheels clicking round, and the glint)
  yithian_archivist: { pitch: [1.08, 1.22],
    attacks: { archive_nip: 'click', archive_case: 'clang', archive_clack: 'click', archive_clack_2: 'clang', archive_clack_3: 'clang', archive_reach: 'swipe', archive_thought: 'zap' },
    tells: { archive_clack: 'chatter', archive_reach: 'whisper', archive_thought: 'click' } },
};

/** A creature's sounds, or undefined for one that keeps to its tier's voice (or is silent). */
export const soundOf = (rosterId: string): CreatureSound | undefined => CREATURE_SOUNDS[rosterId];
