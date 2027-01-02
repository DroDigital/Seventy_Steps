/**
 * How each creature sounds (playtest round 20: "every enemy its own sound"). A creature's voice was
 * its tier's, so two dozen lesser horrors growled alike, every named one murmured and every great old
 * one sounded the abyss. Now each of the roster's voiced entries is its own mix: the call it gives as it
 * goes about, another as it turns on the investigator, its cry when struck and its cry as it dies; and its
 * blows may sound their own way (`attacks`) over the attack library's (ATTACK_SOUNDS), a blow from afar
 * announced as it begins (`tells`). The horrors (`s`) mix the shared recordings (data/samples.ts), all at
 * their own pitch (lower for the bigger and the older).
 *
 * 2026-12-25: every standard creature and ally (`own`) has recordings of its own (data/creatureSets.ts: a name that begins with a
 * dot, `.call`), made for what it is in its tale, a few takes of each, at their own pitch; a shared recording that already suited it
 * stays beside them, so that a cry or a blow is drawn from both (render/audio/soundPick.ts), and the rest are gone. It also cries out
 * with its blows now and then (`effort`), and its body is heard while it is near (`loop`): its breath, its slime, its wings
 * (render/audio/creatureVoices.ts).
 *
 * Where a call is left out, the voice's recipe stays (the pipers' pipes, the viol). Creatures that are silent in their tales stay so:
 * they give no cry, and only their blows and their bodies may sound (the night-gaunt's, the gug's, the being of Ib's). No two enemies
 * share all four cries.
 */

import { CREATURE_SETS, type CreatureSetId, type CreatureWithSets } from './creatureSets';
import type { SampleSetId } from './samples';
import type { AttackId } from './schema';

export type SoundId = SampleSetId | CreatureSetId;
/** One sound, or several it is drawn from. */
export type SoundPick = SoundId | readonly SoundId[];

export interface CreatureSound {
  call?: SoundPick; // its idle call (omitted: its voice's recipe)
  alert?: SoundPick; // as it turns on the investigator (omitted: its call)
  hurt?: SoundPick; // as it is struck
  die?: SoundPick; // as it dies (omitted: its call, deeper)
  effort?: CreatureSetId; // with a blow, now and then
  loop?: CreatureSetId; // its body, held while it is near
  mute?: boolean; // it goes about without a call: neither its own nor its voice's
  pitch: readonly [lo: number, hi: number]; // playback rate of the shared recordings among them: lower for the bigger and the older (its own are made at its pitch)
  attacks?: Partial<Record<AttackId, SoundPick>>; // its own sound for an attack, over the whoosh
  tells?: Partial<Record<AttackId, SoundPick>>; // heard as an attack's wind-up begins (2026-12-02: a standard enemy's blow from afar is announced by its sound, data/foePace.ts)
}

/** How a blow of the attack library sounds, at its first frame (a spit, at its volley's; a roar, at its window's). */
export interface AttackSound {
  set: SoundPick;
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

/** A creature's own recording by its name (`.call`), or a shared one. */
type Named<C extends CreatureWithSets> = SampleSetId | `.${keyof (typeof CREATURE_SETS)[C] & string}`;
type Draw<C extends CreatureWithSets> = Named<C> | readonly Named<C>[];
interface Cries<C extends CreatureWithSets> {
  call?: Draw<C>;
  alert?: Draw<C>;
  hurt?: Draw<C>;
  die?: Draw<C>;
  mute?: boolean;
  loop?: CreatureSetId; // another's body, where it is of the same kind
}

/** A creature with recordings of its own: its cries, the pitch its shared ones are played at, its blows and what tells them. Its `effort` and its `loop` are its own if it has them. */
function own<C extends CreatureWithSets>(id: C, { mute, loop: like, ...cries }: Cries<C>, lo: number, hi: number, attacks?: Partial<Record<AttackId, Draw<C>>>, tells?: Partial<Record<AttackId, Draw<C>>>): CreatureSound {
  const named = (name: string): SoundId => (name.startsWith('.') ? id + name : name) as SoundId;
  const pick = (d: Draw<C>): SoundPick => (typeof d === 'string' ? named(d) : (d as readonly string[]).map(named));
  const all = (of: Readonly<Record<string, Draw<C> | undefined>>): Record<string, SoundPick> => Object.fromEntries(Object.entries(of).flatMap(([k, d]) => (d ? [[k, pick(d)]] : [])));
  const has = (name: string): CreatureSetId | undefined => (name in CREATURE_SETS[id] ? (`${id}.${name}` as CreatureSetId) : undefined);
  const [effort, loop] = [has('effort'), like ?? has('loop')];
  return { ...all(cries as Record<string, Draw<C>>), ...(effort && { effort }), ...(loop && { loop }), ...(mute && { mute }), pitch: [lo, hi], ...(attacks && { attacks: all(attacks) }), ...(tells && { tells: all(tells) }) };
}

export const CREATURE_SOUNDS: Readonly<Record<string, CreatureSound>> = {
  // Innsmouth and the sea
  // "their croaking, baying voices": the gullet fills before the gout, a croak goes before the bay
  deep_one: own('deep_one', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.78, 0.92,
    { deep_rake: '.slap', deep_drag: '.drag', deep_flail: ['.slap', 'smack'], deep_flail_2: '.slap', deep_hop: '.land', deep_gout: '.gout', deep_bay: '.bay' },
    { deep_gout: 'gurgle', deep_bay: 'croak' }),
  // a man whose throat is going: the lantern creaks as it is swung back
  innsmouth_hybrid: own('innsmouth_hybrid', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.95, 1.1,
    { hybrid_cuff: '.fist', hybrid_seize: '.seize', hybrid_knock: ['.fist', 'thud'], hybrid_knock_2: '.fist', hybrid_batter: ['.fist', 'crunch'], hybrid_lantern: '.lantern', hybrid_jabber: '.jabber' },
    { hybrid_lantern: 'creak', hybrid_jabber: '.alert' }),
  // robes over what hops: chains before the call, a chant before the howl; a man still when he is hurt
  dagon_priest: own('dagon_priest', { call: '.call', alert: '.alert', hurt: ['.hurt', 'hurtMan'], die: '.die' }, 0.8, 0.92,
    { order_paw: ['.sleeve', 'swipe'], order_hop: '.hop', order_sleeves: '.sleeve', order_bow: ['.hop', 'crunch'], order_call: ['.sea', 'gurgle'], order_chant: '.howl', order_rite: '.sea' },
    { order_call: 'chains', order_chant: 'chant', order_rite: 'whisper' }),
  // bearded and finned, builders in brine: water gathers before the brine, stone scrapes before the throw
  gnorri: own('gnorri', { call: '.call', alert: '.alert', hurt: ['.hurt', 'gargle'], die: '.die' }, 0.65, 0.8,
    { gnorri_fin: '.fin', gnorri_set: '.block', gnorri_surge: ['.fin', 'thud'], gnorri_build: ['.fin', 'smack'], gnorri_brine: '.brine', gnorri_stone: '.effort', gnorri_build_2: ['.block', 'chop'], gnorri_build_3: '.block' },
    { gnorri_brine: 'gurgle', gnorri_stone: 'stepStone' }),
  // "pouting, flabby lips, and curious ears, and were without voice": no cries; only their wet dance, the platter, the flame and the mist
  being_of_ib: own('being_of_ib', {}, 0.75, 0.9,
    { ib_lips: '.lips', ib_platter: ['.platter', 'clang'], ib_lurch: '.body', ib_dance: ['.body', 'swipe'], ib_flame: '.flame', ib_mist: '.mist', ib_dance_2: ['.body', 'slime'], ib_dance_3: ['.body', 'splat'] },
    { ib_flame: 'match', ib_mist: 'gurgle' }),
  // a toad's bulk and a flute: the javelin creaks in the hand, the flute begins in a breath
  moon_beast: own('moon_beast', { call: ['.call', 'frog'], alert: ['.alert', 'troll'], hurt: '.hurt', die: '.die' }, 0.5, 0.62,
    { moonbeast_cuff: '.slap', moonbeast_feelers: '.feelers', moonbeast_swell: ['.slap', 'boom'], moonbeast_pole: '.pole', moonbeast_javelin: '.effort', moonbeast_flute: '.flute', moonbeast_pole_2: '.pole', moonbeast_pole_3: ['.pole', 'crunch'] },
    { moonbeast_javelin: 'creak', moonbeast_flute: 'whisper' }),
  // The cults and the men
  // "mongrel celebrants": men, so a man's cries stay among theirs; the chant is whispered in
  cthulhu_cultist: own('cthulhu_cultist', { call: '.call', alert: '.alert', hurt: ['.hurt', 'hurtMan'], die: ['.die', 'dieMan'] }, 1.05, 1.15,
    { cultist_cut: ['.fist', 'smack'], cultist_offering: ['.offering', 'crunch'], cultist_rite: '.fist', cultist_rite_2: ['.fist', 'whip'], cultist_rite_3: ['.fist', 'chop'], cultist_jostle: ['.fist', 'thud'], cultist_chant: '.chant', cultist_howl: '.howl' },
    { cultist_chant: 'whisper', cultist_howl: '.alert' }),
  // hooves in boots, a fire kept close: the brand is heard struck
  man_of_leng: own('man_of_leng', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 1.15, 1.3,
    { leng_jab: '.spear', leng_torch: '.torch', leng_butt: '.butt', leng_rush: ['.hooves', 'stepStone'], leng_dance: ['.spear', 'swipe'], leng_javelin: ['.effort', 'whip'], leng_brand: ['.torch', 'thud'], leng_dance_2: ['.spear', 'slash'], leng_dance_3: '.hooves' },
    { leng_brand: 'match', leng_javelin: 'grunt' }),
  // the dead made to move: the stone is heard prised up, the scream begins in a groan
  reanimated_corpse: own('reanimated_corpse', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.9, 1,
    { corpse_claw: '.nails', corpse_seize: '.seize', corpse_batter: '.fists', corpse_stone: '.effort', corpse_scream: '.scream', corpse_batter_2: ['.fists', 'smack'] },
    { corpse_stone: '.stone', corpse_scream: 'groan' }),
  // bandage and dry bone, a crocodile's jaw: the urn rattles before it is thrown
  hybrid_mummy: own('hybrid_mummy', { call: ['.call', 'zombie'], alert: '.alert', hurt: '.hurt', die: '.die' }, 0.65, 0.75,
    { mummy_snap: '.bite', mummy_slam: '.slam', mummy_grab: ['.arm', 'flesh'], mummy_swipe: '.arm', mummy_urn: '.urn', mummy_groan: '.groan', mummy_swipe_2: '.arm' },
    { mummy_urn: 'rattle', mummy_groan: 'gurgle' }),
  // they speak by thought, and shimmer: a bell before the thought, a chant before the command
  kn_yan_dweller: own('kn_yan_dweller', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.8, 0.9,
    { tsathian_draw: '.blade', tsathian_hilt: ['.hilt', 'clang'], tsathian_measure: ['.blade', 'slash'], tsathian_thought: ['.thought', 'whisper'], tsathian_command: ['.command', 'choral'], tsathian_measure_2: '.blade', tsathian_fade: '.fade' },
    { tsathian_thought: 'bell', tsathian_command: 'chant' }),
  // Things of the dark and the burrow
  // meeping and glibbering: the bone is heard dug out before it is thrown
  ghoul: own('ghoul', { call: '.call', alert: '.alert', hurt: '.hurt', die: ['.die', 'dieMid'] }, 0.8, 0.95,
    { ghoul_snap: '.bite', ghoul_rake: ['.claw', 'rip'], ghoul_worry: '.claw', ghoul_worry_2: '.claw', ghoul_worry_3: ['.bite', 'crunch'], ghoul_bound: ['.bound', 'snarl'], ghoul_bone: '.effort', ghoul_glibber: '.glibber' },
    { ghoul_bone: '.dig', ghoul_glibber: '.call' }),
  // hooves, and a speech that is coughing: a growl before the cough, the hoof scraping before the kick
  ghast: own('ghast', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.75, 0.9,
    { ghast_nip: '.bite', ghast_hooves: '.hooves', ghast_leap: ['.hooves', 'thud'], ghast_maul: ['.bite', 'rip'], ghast_maul_2: 'slash', ghast_maul_3: '.hooves', ghast_cough: '.cough', ghast_fling: '.effort' },
    { ghast_cough: 'growl', ghast_fling: 'stepDirt' }),
  // small and quick: fluttering speech, begun in a flutter of wings, and the eyes in a squeak
  zoog: own('zoog', { call: '.call', alert: ['.alert', 'squeak'], hurt: '.hurt', die: '.die' }, 1.35, 1.55,
    { zoog_nibble: '.bite', zoog_pounce: '.scratch', zoog_worry: ['.scratch', 'swipe'], zoog_worry_2: '.scratch', zoog_worry_3: '.bite', zoog_dart: '.dart', zoog_spring: ['.scratch', 'thud'], zoog_flutter: '.flutter', zoog_eyes: 'whisper' },
    { zoog_flutter: 'wings', zoog_eyes: 'squeak' }),
  // silent, so no cries and nothing of it heard about: only its blows, by what they move, each told by the rush of a wing beat
  night_gaunt: own('night_gaunt', {}, 0.9, 1.05,
    { gaunt_tickle: 'swipe', gaunt_lash: ['.lash', 'whip'], gaunt_clutch: '.clutch', gaunt_swoop: '.swoop', gaunt_drop: 'thud', gaunt_blank: '.blank', gaunt_knead: '.clutch' },
    { gaunt_drop: '.swoop', gaunt_blank: '.swoop' }),
  // "They were so hideously silent; there was hardly a squeal", "a hellish panting and stifled grunting": no call; the panting is its body's; the clod is heard dug
  martense_degenerate: own('martense_degenerate', { mute: true, alert: '.alert', hurt: ['.hurt', 'squeal'], die: '.die' }, 1.1, 1.25,
    { martense_fang: '.bite', martense_claw: '.claw', martense_tear: ['.claw', 'rip'], martense_drop: '.drop', martense_clod: '.effort', martense_stare: '.stare', martense_tear_2: '.claw', martense_tear_3: ['.bite', 'crunch'] },
    { martense_clod: 'stepDirt', martense_stare: 'gurgle' }),
  // flabby and gibbering in the dark: the skull is heard wrenched from the heap
  exham_troglodyte: own('exham_troglodyte', { call: '.call', alert: '.alert', hurt: '.hurt', die: ['.die', 'dieMid'] }, 1.25, 1.4,
    { trog_gnaw: '.bite', trog_drag: ['.drag', 'rip'], trog_frenzy: '.slap', trog_gibber: '.gibber', trog_skull: ['.effort', 'grunt'], trog_frenzy_2: '.bite' },
    { trog_gibber: 'growl', trog_skull: 'rattle' }),
  // a hundred at once: one blow, lean jaws
  rat_swarm: own('rat_swarm', { call: ['.call', 'squeak'], alert: '.alert', hurt: '.hurt', die: '.die' }, 1.3, 1.5,
    { rats_devour: '.devour' }),
  // hands and feet on the stone in the dark: the palms are heard first, the broken voice begins in a groan
  beast_in_the_cave: own('beast_in_the_cave', { call: '.call', alert: ['.alert', 'snarl'], hurt: '.hurt', die: ['.die', 'dieBreath'] }, 0.9, 1,
    { cave_chop: ['.bite', 'snap'], cave_pin: ['.hands', 'rip'], cave_stumble: '.hands', cave_echo: '.palms', cave_voice: '.voice', cave_stumble_2: '.hands', cave_stumble_3: ['.palms', 'thud'] },
    { cave_echo: 'stepStone', cave_voice: 'groan' }),
  // horned, hairy, six-limbed: the ice cracks out of the crust first, the howl begins in a low growl
  gnoph_keh: own('gnoph_keh', { call: '.call', alert: '.alert', hurt: ['.hurt', 'growl'], die: '.die' }, 0.85, 0.95,
    { gnoph_gore: '.horn', gnoph_sweep: '.claw', gnoph_maul: ['.claw', 'rip'], gnoph_rush: '.feet', gnoph_ice: '.effort', gnoph_howl: ['.howl', 'howl'], gnoph_maul_2: '.claw', gnoph_maul_3: ['.feet', 'crunch'] },
    { gnoph_ice: '.ice', gnoph_howl: 'growl' }),
  // dead flesh walked by thought: the paving scrapes as it is scooped, the tread rumbles before the knock
  ym_bhi: own('ym_bhi', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.7, 0.8,
    { bhi_check: '.arm', bhi_tamp: '.tamp', bhi_take: '.grip', bhi_cast: '.effort', bhi_tread: ['.tamp', 'thud'], bhi_take_2: '.arm' },
    { bhi_cast: 'stepStone', bhi_tread: 'rumble' }),
  // a great beast with something of a man: the stamp rumbles before it lands
  gyaa_yothn: own('gyaa_yothn', { call: ['.call', 'beast'], alert: ['.alert', 'bellow'], hurt: ['.hurt', 'roar'], die: '.die' }, 0.6, 0.7,
    { gyaa_nip: '.bite', gyaa_brow: '.ram', gyaa_bolt: ['.ram', 'thud'], gyaa_lean: ['.ram', 'swipe'], gyaa_stamp: '.stamp', gyaa_alarm: ['.alarm', 'bellow'], gyaa_lean_2: ['.stamp', 'stepDirt'] },
    { gyaa_stamp: 'rumble', gyaa_alarm: 'growl' }),
  // dry and crawling, with the desert's wind in it: sandstone scrapes on the grit first, the gale begins in a rattle
  nameless_city_reptile: own('nameless_city_reptile', { call: ['.call', 'rattle'], alert: ['.alert', 'hiss'], hurt: ['.hurt', 'squeal'], die: '.die' }, 0.7, 0.8,
    { nameless_snap: '.bite', nameless_tail: '.tail', nameless_rush: ['.claw', 'thud'], nameless_rend: '.claw', nameless_shard: ['.effort', 'grunt'], nameless_hiss: ['.gale', 'hiss'], nameless_rend_2: '.claw', nameless_rend_3: ['.bite', 'crunch'] },
    { nameless_shard: 'stepDirt', nameless_hiss: 'rattle' }),
  // "The sly devils hadn't made a sound": no cries; the suckers and tentacles are heard, and the dart clicked into its tube
  venusian_man_lizard: own('venusian_man_lizard', {}, 0.85, 0.95,
    { eryx_thrust: '.sword', eryx_cut: ['.sword', 'swipe'], eryx_tread: '.tread', eryx_dart: '.dart', eryx_mirth: ['.mirth', 'slime'], eryx_tread_2: ['.tread', 'splat'] },
    { eryx_dart: 'click', eryx_mirth: '.tread' }),
  // a whisper in a coil of scales: a hiss before the venom and before the fang
  serpent_man: own('serpent_man', { call: '.call', alert: '.alert', hurt: '.hurt', die: ['.die', 'dieBreath'] }, 0.9, 1,
    { valusia_nip: '.bite', valusia_butt: '.coil', valusia_weave: ['.coil', 'swipe'], valusia_drop: '.venom', valusia_fix: '.whisper', valusia_weave_2: '.bite' },
    { valusia_drop: 'hiss', valusia_fix: 'hiss' }),
  // one bite, after the rattle stops
  child_of_yig: own('child_of_yig', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 1.1, 1.3,
    { brood_prick: '.bite' }),
  // huge, blind and squawking
  albino_penguin: own('albino_penguin', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.9, 1.1),
  // The dream's beasts
  // "the large and peculiar cats from Saturn": glass and claws in a cat's shape; a snarl before the yowl, a growl before the stare
  cat_from_saturn: own('cat_from_saturn', { call: '.call', alert: '.alert', hurt: '.hurt', die: ['.die', 'dieMid'] }, 1.1, 1.25,
    { saturn_bite: '.bite', saturn_pin: '.pounce', saturn_spring: ['.pounce', 'gust'], saturn_rake: '.claw', saturn_yowl: ['.yowl', 'yowl'], saturn_stare: '.stare', saturn_rake_2: '.claw', saturn_rake_3: '.pounce' },
    { saturn_yowl: 'snarl', saturn_stare: 'growl' }),
  // red-footed, webbed, among the dead: the muck is heard scooped up, the croak fills the throat first
  wamp: own('wamp', { call: '.call', alert: ['.alert', 'snarl'], hurt: '.hurt', die: '.die' }, 0.95, 1.1,
    { wamp_snap: '.bite', wamp_slap: '.slap', wamp_hop: ['.slap', 'thud'], wamp_gnaw: ['.bite', 'rip'], wamp_muck: '.muck', wamp_croak: '.croak', wamp_gnaw_2: '.bite', wamp_gnaw_3: ['.bite', 'crunch'] },
    { wamp_muck: 'stepDirt', wamp_croak: 'gurgle' }),
  // "not altogether crows, nor moles, nor buzzards": the retch is heard rising, the shriek begins as a crow's
  winged_hybrid: own('winged_hybrid', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.8, 0.9,
    { festival_beak: '.beak', festival_flop: '.wing', festival_claw: '.talon', festival_swoop: ['.wing', 'thud'], festival_retch: '.retch', festival_shriek: '.shriek', festival_claw_2: ['.talon', '.wing'] },
    { festival_retch: 'gurgle', festival_shriek: 'raven' }),
  // pipes over the bog: they begin as a chorus, the beckoning as a whisper
  moon_bog_wraith: own('moon_bog_wraith', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.85, 0.95,
    { wraith_pipes: '.pipes', wraith_beckon: '.beckon', wraith_drown: ['.drown', 'gurgle'] },
    { wraith_pipes: 'choral', wraith_beckon: 'whisper' }),
  // The greater
  // the buzzing that apes speech, and horn on horn: the ridges hiss wet before the spores, the buzz rises first
  mi_go: own('mi_go', { call: ['.call', 'buzz'], alert: '.alert', hurt: '.hurt', die: '.die' }, 0.85, 0.95,
    { migo_nipper: '.nipper', migo_seize: ['.nipper', 'click'], migo_clatter: '.clatter', migo_spore: '.spore', migo_buzz: '.buzz', migo_clatter_2: '.clatter' },
    { migo_spore: 'hiss', migo_buzz: 'buzz' }),
  // a musical piping over a wide range: the emitter clicks before it burns
  elder_thing: own('elder_thing', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.55, 0.7,
    { elder_whip: ['.whip', 'whip'], elder_radiate: ['.wings', 'wings'], elder_stride: '.whip', elder_disturb: '.spark', elder_pipe: ['.pipe', 'penguin'], elder_stride_2: ['.whip', 'thud'] },
    { elder_disturb: 'click', elder_pipe: '.effort' }),
  // "Tekeli-li!" out of a mass that bubbles: the slime gurgles in its throat first, the piping begins as a wail
  shoggoth: own('shoggoth', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.95, 1.1,
    { shog_lash: '.lash', shog_engulf: '.engulf', shog_slam: ['.slam', 'thud'], shog_pustules: '.pustules', shog_slime: ['.pustules', 'spit'], shog_pipe: '.pipe', shog_lash_2: ['.lash', 'whip'], tentacle_burst: 'slime', grab: 'slime', slam: 'slime' },
    { shog_slime: 'gurgle', shog_pipe: 'wail' }),
  // "transmitted thought" for speech, so no cries: its bulk and its arms alone, the thought a pulse felt before it is heard
  star_spawn: own('star_spawn', {}, 0.6, 0.75,
    { spawn_lash: ['.arm', 'whip'], spawn_fall: '.fall', spawn_seize: ['.clasp', 'splat'], spawn_coil: '.arm', spawn_reach: ['.reach', 'gurgle'], spawn_dream: ['.dream', 'whisper'], spawn_coil_2: ['.clasp', 'slime'] },
    { spawn_reach: '.clasp', spawn_dream: 'rumble' }),
  // claws clicked and scraped for speech: the projector's shutter clicks first
  yithian: own('yithian', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.7, 0.85,
    { yith_bolt: '.bolt', yith_beam: '.beam', yith_nip: '.nip', yith_clamp: '.clamp', yith_arc: ['.bolt', 'zap'], yith_probe: 'whisper', yith_nip_2: '.nip' },
    { yith_bolt: 'click', yith_beam: 'click', yith_probe: '.call' }),
  // the whistling and the wind it makes: each blow is told by the air moving
  flying_polyp: own('flying_polyp', { call: '.call', alert: ['.alert', 'gust'], hurt: '.hurt', die: '.die' }, 0.7, 0.85,
    { polyp_gust: '.gust', polyp_snare: ['.snare', 'slime'], polyp_flail: ['.lash', 'whip'], polyp_stamp: '.stamp', polyp_squall: '.squall', polyp_pipe: '.pipe', polyp_flail_2: '.lash', polyp_wind: 'gust', polyp_grip: 'slime', polyp_lash: 'whip', polyp_gale: 'gust', polyp_gale_burst: 'boom', polyp_burst: 'splat', polyp_whistle: 'wail' },
    { polyp_gust: 'gust', polyp_squall: 'hiss', polyp_pipe: 'wail', polyp_gale: 'gust', polyp_whistle: 'wail' }),
  // "gugs have no voice": no cries; the hands, the upright mouth and the weight alone; the stone is heard torn out, the working face begins in a creak
  gug: own('gug', {}, 0.55, 0.65,
    { gug_talons: '.talons', gug_fists: '.fists', gug_seize: ['.grip', 'rip'], gug_stone: 'thud', gug_grimace: ['.jaws', 'flesh'], gug_jaws: ['.jaws', 'crunch'] },
    { gug_stone: '.rock', gug_grimace: '.creak' }),
  // "the rustling they make amongst mountains of bones and the slimy touch they have"; slime gurgles up first, the ridge begins in the bones' rattle
  dhole: own('dhole', { call: '.call', alert: ['.alert', 'rumble'], hurt: '.hurt', die: '.die' }, 0.7, 0.85,
    { dhole_maw: '.maw', dhole_length: '.fall', dhole_writhe: '.slap', dhole_slime: '.slime', dhole_tunnel: ['.fall', 'thud'], dhole_writhe_2: '.slap', dhole_writhe_3: ['.slap', 'splat'] },
    { dhole_slime: 'gurgle', dhole_tunnel: 'rattle' }),
  // horse-headed, scaled, tittering: the scream begins in the titter, the nitre in a beat of the wings
  shantak: own('shantak', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.5, 0.6,
    { shantak_bite: '.bite', shantak_buffet: '.wings', shantak_stoop: '.stoop', shantak_skim: ['.wings', 'whip'], shantak_toss: '.neck', shantak_scream: '.scream', shantak_nitre: '.nitre', shantak_toss_2: '.neck', shantak_toss_3: ['.neck', 'crunch'] },
    { shantak_scream: 'cackle', shantak_nitre: 'wings' }),
  // black and viscous: the bead bubbles up first, the thread hisses as the lobe narrows
  formless_spawn: own('formless_spawn', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.6, 0.75,
    { nkai_flick: ['.flick', 'whip'], nkai_fold: '.fold', nkai_crest: ['.fold', 'splat'], nkai_glob: '.glob', nkai_thread: '.thread', nkai_crest_2: ['.fold', 'smack'] },
    { nkai_glob: 'gurgle', nkai_thread: 'hiss' }),
  // "clicking, twanging sounds in measured, deliberate rhythms": the spark is told by the spikes, the mirror by a click
  yekubian: own('yekubian', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.6, 0.7,
    { yekub_rake: '.claws', yekub_clasp: ['.claws', 'snap'], yekub_topple: ['.fall', 'bodyfall'], yekub_spark: '.spark', yekub_mirror: '.mirror', yekub_topple_2: ['.fall', 'whip'] },
    { yekub_spark: 'rattle', yekub_mirror: 'click' }),
  // jellies out of another plane
  being_from_beyond: own('being_from_beyond', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 1.1, 1.3,
    { being_devour: '.devour', being_quiver: ['.quiver', 'whip'], being_drift: '.drift' }),
  // hooves, ropes and mouths, and the Goat's bleat: a wet heave before the ichor, a growl drawn in before the bleat
  thousand_young: own('thousand_young', { call: '.call', alert: '.alert', hurt: ['.hurt', 'squeal'], die: '.die' }, 0.75, 0.85,
    { young_snap: '.bite', young_lash: ['.lash', 'whip'], young_trample: ['.hoof', 'thud'], young_charge: ['.hoof', 'charge'], young_ichor: '.ichor', young_bleat: '.bleat', young_trample_2: ['.hoof', 'boom'] },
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
  // Allies
  // cats, and the clan of them: a hiss or a growl before each spring
  cats_of_ulthar: own('cats_of_ulthar', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 1.05, 1.25,
    { ulthar_bite: '.bite', ulthar_throat: ['.bite', 'snarl'], ulthar_cuff: '.claw', ulthar_spring: '.pounce', ulthar_leap: ['.pounce', 'thud'], ulthar_clan: ['.clan', 'yowl'], ulthar_cuff_2: '.claw', ulthar_cuff_3: ['.claw', 'flesh'] },
    { ulthar_cuff: 'hiss', ulthar_spring: 'growl', ulthar_leap: 'growl', ulthar_clan: '.call' }),
  // a ghoul who was a man: he whispers before the javelin and meeps before he calls them
  pickman: own('pickman', { call: '.call', alert: '.alert', hurt: '.hurt', die: '.die' }, 0.65, 0.75,
    { pickman_butt: 'chop', pickman_lever: 'clang', pickman_gnaw: '.gnaw', pickman_thrust: '.javelin', pickman_javelin: ['.effort', 'whip'], pickman_meep: '.meep', pickman_gnaw_2: '.gnaw', pickman_gnaw_3: '.gnaw' },
    { pickman_javelin: 'whisper', pickman_meep: '.call' }),
  // silent for himself: the shell, the dolphins and the light are what is heard, each gathering first
  nodens: own('nodens', {}, 0.7, 0.8,
    { nodens_hand: '.hand', nodens_palm: ['.hand', 'boom'], nodens_dolphins: '.dolphins', nodens_ribbons: '.light', nodens_bellow: '.bellow', nodens_thunder: 'thunder', nodens_dolphins_2: '.dolphins', nodens_dolphins_3: '.dolphins' },
    { nodens_ribbons: 'charge', nodens_thunder: 'rumble' }),
  // silent but for their conchs, which are blown before each blast
  tritons: own('tritons', {}, 1.05, 1.2,
    { triton_fluke: '.fluke', triton_conch: 'stab', triton_sport: ['.fluke', 'smack'], triton_dart: ['.fluke', 'thud'], triton_blast: 'gust', triton_tune: ['.conch', 'wail'], triton_sport_2: ['.fluke', 'splat'], triton_sport_3: '.fluke' },
    { triton_blast: '.conch', triton_tune: '.conch' }),
  // silent: the flame is heard taking before it is thrown
  nasht_kaman_thah: own('nasht_kaman_thah', {}, 0.92, 1.02,
    { nasht_flame: '.flame', nasht_pillar: '.pillar', nasht_ward: ['.flame', 'hiss'], nasht_palms: 'gust', nasht_step: 'gust' },
    { nasht_flame: 'match', nasht_pillar: 'choral', nasht_ward: 'match' }),
  // silent: claws and metal cases among the stacks
  yithian_archivist: own('yithian_archivist', { loop: 'yithian.loop' }, 1.08, 1.22,
    { archive_nip: '.clack', archive_case: ['.case', 'clang'], archive_clack: ['.clack', 'click'], archive_reach: 'swipe', archive_thought: 'zap', archive_clack_2: '.clack', archive_clack_3: '.clack' },
    { archive_clack: 'chatter', archive_reach: 'whisper', archive_thought: 'click' }),
  // a light and no voice: its burning alone
  algol_light_being: own('algol_light_being', {}, 1, 1,
    { brother_burning: '.beam' }),
};

/** A creature's sounds, or undefined for one that keeps to its tier's voice (or is silent). */
export const soundOf = (rosterId: string): CreatureSound | undefined => CREATURE_SOUNDS[rosterId];
