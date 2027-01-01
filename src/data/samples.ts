/**
 * Recorded sounds (playtest round 6): public-domain recordings (public/audio, credited in its
 * CREDITS.md), cut and treated for the game. A set is a few takes of one sound; the engine picks one
 * (never the last twice running) at a pitch within the set's range (render/audio/sampler.ts). They
 * answer game events in place of, or over, a stinger's synthesized recipe (data/sounds.ts), speak for
 * creatures in place of their voice's recipe (voices.ts), and make each region's ambience: recorded
 * beds, with spot sounds now and then, over its drone. Until a file has loaded (or without it) the
 * recipes play as before.
 */

import { CREATURE_SETS, type CreatureSet, type CreatureSetId } from './creatureSets';
import { IMPACT_SETS } from './impactSamples';
import { PLACE_SETS, type PlaceSet, type PlaceSoundId } from './placeSets';
import { PLANNED, type PlannedId } from './plannedSounds';
import type { RoomSoundId } from './roomSounds';
import type { StingerId } from './sounds';
import type { VoiceId } from './voices';

export interface SampleSet {
  files: readonly string[]; // under audio/sfx/, without the extension (a creature's own, under audio/: `foes/<creature>/<sound><take>`)
  gain: number;
  pitch?: readonly [lo: number, hi: number]; // playback rate (default: SAMPLE_PITCH)
  planned?: boolean; // not yet recorded (data/plannedSounds.ts): its files are played only once they are there
}

export const SAMPLE_PITCH = [0.94, 1.06] as const;

const takes = (name: string, n: number): string[] => Array.from({ length: n }, (_, k) => `${name}${k + 1}`);
const set = (files: readonly string[], gain: number, pitch?: readonly [number, number]): SampleSet => ({ files, gain, pitch });

export const SAMPLE_SETS = {
  ...IMPACT_SETS, // hits and blows, falls, breakages and the revolver (2026-12-28)
  // the investigator's arm, and what it meets
  swingLight: set(takes('swish', 4), 0.32, [0.92, 1.12]),
  swingHeavy: set(takes('swing', 4), 0.4, [0.82, 0.98]),
  stab: set(takes('stab', 4), 0.6),
  slash: set(takes('slash', 3), 0.8),
  clang: set([...takes('clang', 4), ...takes('clank', 2)], 0.45, [0.9, 1.1]),
  parry: set(['parry'], 0.7, [0.97, 1.04]),
  thud: set(takes('thud', 3), 0.75),
  bodyfall: set(takes('bodyfall', 2), 0.7, [0.85, 1]),
  roll: set(takes('roll', 2), 0.32),
  hurt: set(takes('hurt', 4), 0.4, [0.96, 1.04]),
  dying: set(['dying'], 0.8, [0.97, 1]),
  // finding (round 20): a great bell tolled, a gong from far off
  bell: set(takes('bell', 2), 0.85, [0.92, 1]),
  ghost: set(['ghost1'], 0.7, [0.92, 1]),
  // a blow landing (round 20): flesh, a smack, bone, a wet burst, a low boom, an axe's bite
  flesh: set(takes('flesh', 5), 0.6, [0.82, 1.08]),
  smack: set(takes('smack', 3), 0.5, [0.85, 1.1]),
  crunch: set(takes('crunch', 4), 0.5, [0.85, 1.05]),
  splat: set(takes('splat', 3), 0.42, [0.85, 1.05]),
  boom: set(takes('boom', 2), 0.7, [0.85, 1]),
  chop: set(takes('chop', 2), 0.6, [0.9, 1.1]),
  // a boss's change of phase, its own (2026-12-19: the author's "specialized sound design"; data/creatureFoley.ts CLIP_SOUNDS, on the frames its clip marks):
  // Wilbur Whateley's coat straining and bursting, the feelers spilling out of his belly, his legs cracking as they swell, the hip eyes unsealing (ElevenLabs sound effects)
  coatStrain: set(takes('coat_strain', 2), 0.55, [0.95, 1.03]),
  coatBurst: set(takes('coat_burst', 2), 0.85, [0.95, 1.05]),
  tentacleSpill: set(takes('tentacle_spill', 2), 0.85, [0.92, 1.02]),
  boneSwell: set(takes('bone_swell', 2), 0.8, [0.9, 1.05]),
  eyelidPeel: set(takes('eyelid_peel', 2), 0.6, [0.95, 1.05]),
  // Charles le Sorcier's elixir failing in him: the blood retched up, his skin withering on the bone, the phial drawn from his tunic, his bent spine cracking straight, the serpent's hiss ("The Alchemist") (ElevenLabs sound effects)
  bloodRetch: set(takes('blood_retch', 2), 0.7, [0.94, 1.03]),
  skinWither: set(takes('skin_wither', 2), 0.6, [0.95, 1.04]),
  phialDraw: set(takes('phial_draw', 2), 0.5, [0.96, 1.05]),
  spineCrack: set(takes('spine_crack', 2), 0.85, [0.92, 1.04]),
  serpentHiss: set(takes('serpent_hiss', 2), 0.8, [0.95, 1.03]),
  // the Whisperer's gown straining over what swells in it and torn open with the waxen face, the jointed limbs cracking out, the wings' membranes snapping taut and filling, its buzzing cry ("The Whisperer in Darkness") (ElevenLabs sound effects)
  gownStrain: set(takes('gown_strain', 2), 0.6, [0.95, 1.03]),
  gownTear: set(takes('gown_tear', 2), 0.85, [0.95, 1.05]),
  chitinUnfold: set(takes('chitin_unfold', 2), 0.8, [0.92, 1.04]),
  membraneSnap: set(takes('membrane_snap', 2), 0.85, [0.94, 1.04]),
  wingThump: set(takes('wing_thump', 2), 0.8, [0.94, 1.04]),
  buzzCry: set(takes('buzz_cry', 2), 0.8, [0.96, 1.03]),
  // the Polyp Swarm's two new throats at half health: the air drawn in, each throat torn open, the black blood, the lids peeled back, the throats whistling together ("The Shadow out of Time")
  polypDraw: set(takes('polyp_draw', 2), 0.6, [0.94, 1.04]),
  polypSplit: set(takes('polyp_split', 2), 0.8, [0.94, 1.05]),
  polypTear: set(takes('polyp_tear', 2), 0.85, [0.92, 1.04]),
  polypGush: set(takes('polyp_gush', 2), 0.7, [0.92, 1.05]),
  polypLids: set(takes('polyp_lids', 2), 0.5, [0.95, 1.05]),
  polypChorus: set(takes('polyp_chorus', 2), 0.85, [0.96, 1.03]),
  // a scaled sea-giant's change as he rises: the hide's scales splitting along the flanks, the ichor gushing, the deep surge of his heaving up out of the flood and the water falling from him, the sail's spines snapping erect, the gill covers ripped open, and one measured booming call ("Dagon") (ElevenLabs sound effects)
  scaleSplit: set(takes('scale_split', 2), 0.85, [0.94, 1.04]),
  ichorGush: set(takes('ichor_gush', 2), 0.7, [0.92, 1.05]),
  deepHeave: set(takes('deep_heave', 2), 0.9, [0.95, 1.03]),
  waterCascade: set(takes('water_cascade', 2), 0.7, [0.95, 1.04]),
  finSpines: set(takes('fin_spines', 2), 0.85, [0.94, 1.05]),
  gillFlare: set(takes('gill_flare', 2), 0.8, [0.94, 1.04]),
  measuredCall: set(takes('measured_call', 2), 0.9, [0.97, 1.02]),
  // a buried god's change as it rears out of the sand: the stone under it grinding, its feeding hooks clicking out of their mouths, its throat's bellow (played low: the takes came back bright), the sand pouring off its fur
  sandstrain: set(takes('sandstrain', 2), 0.8, [0.94, 1.03]),
  hookclack: set(takes('hookclack', 2), 0.6, [0.92, 1.08]),
  pitbellow: set(takes('pitbellow', 2), 0.9, [0.8, 0.88]),
  sandshed: set(takes('sandshed', 2), 0.7, [0.95, 1.05]),
  // Mother Hydra's necks coming out of her: the hide of her back straining over them, each tearing out through it in ichor, its lash as it comes whole, and the four hissing together as she rises (her rework, 2026-12-20; her name asks for the heads) (ElevenLabs sound effects)
  fleshStrain: set(takes('flesh_strain', 2), 0.65, [0.92, 1.03]),
  fleshTear: set(takes('flesh_tear', 2), 0.85, [0.9, 1.06]),
  neckLash: set(takes('neck_lash', 2), 0.7, [0.92, 1.08]),
  eelHiss: set(takes('eel_hiss', 2), 0.8, [0.94, 1.03]),
  // the Terrible Old Man drawing himself up (the boss rework programme, 2026-12-21): his weight bearing down on the cane, the stoop's vertebrae cracking straight, the long breath he takes at his height, the cane set down, and his chuckle (ElevenLabs sound effects, one take of two each)
  caneStrain: set(takes('cane_strain', 1), 0.7, [0.94, 1.04]),
  oldSpineCrack: set(takes('old_spine_crack', 1), 0.8, [0.92, 1.06]),
  oldBreath: set(takes('old_breath', 1), 0.65, [0.96, 1.03]),
  caneKnock: set(takes('cane_knock', 1), 0.75, [0.95, 1.05]),
  oldChuckle: set(takes('old_chuckle', 1), 0.8, [0.96, 1.02]),
  // Lilith unveiled (the boss rework programme, 2026-12-21): her wings drawn tight about her, their joints creaking open one after another, the membrane unfurling, snapped taut, and her long titter (ElevenLabs sound effects, one take of two each)
  lilithWingRustle: set(takes('lilith_wing_rustle', 1), 0.6, [0.95, 1.05]),
  lilithWingCreak: set(takes('lilith_wing_creak', 1), 0.65, [0.94, 1.06]),
  lilithUnfurl: set(takes('lilith_unfurl', 1), 0.75, [0.95, 1.04]),
  lilithWingSnap: set(takes('lilith_wing_snap', 1), 0.8, [0.94, 1.05]),
  lilithTitter: set(takes('lilith_titter', 1), 0.8, [0.97, 1.03]),
  shoggothGather: set(takes('shoggoth_gather', 1), 0.75, [0.94, 1.04]),
  shoggothTekeli: set(takes('shoggoth_tekeli', 1), 0.85, [0.97, 1.03]),
  shoggothErupt: set(takes('shoggoth_erupt', 1), 0.65, [0.92, 1.08]),
  shoggothTear: set(takes('shoggoth_tear', 1), 0.7, [0.9, 1.1]),
  shoggothSettle: set(takes('shoggoth_settle', 1), 0.75, [0.95, 1.04]),
  ephraimGasp: set(takes('ephraim_gasp', 1), 0.7, [0.97, 1.03]),
  ephraimExchange: set(takes('ephraim_exchange', 1), 0.85, [0.98, 1.02]),
  ephraimCreak: set(takes('ephraim_creak', 1), 0.6, [0.94, 1.06]),
  ephraimKnuckle: set(takes('ephraim_knuckle', 1), 0.6, [0.92, 1.08]),
  ephraimRasp: set(takes('ephraim_rasp', 1), 0.7, [0.96, 1.03]),
  munozPump: set(takes('munoz_pump', 1), 0.75, [0.98, 1.02]),
  munozCry: set(takes('munoz_cry', 1), 0.85, [0.97, 1.03]),
  munozSlacken: set(takes('munoz_slacken', 1), 0.7, [0.94, 1.06]),
  munozSeep: set(takes('munoz_seep', 1), 0.6, [0.94, 1.06]),
  munozRattle: set(takes('munoz_rattle', 1), 0.7, [0.96, 1.03]),
  // Hypnos's own sounds (2026-12-22, Phase 16c; ElevenLabs sound effects, one take of two each): the sleeper's breath and the gasp he starts awake with, his hair withering, the clock that was not theirs, the whine from the north-east
  hypnosBreath: set(takes('hypnos_breath', 1), 0.65, [0.95, 1.02]),
  hypnosGasp: set(takes('hypnos_gasp', 1), 0.8, [0.97, 1.03]),
  hypnosWither: set(takes('hypnos_wither', 1), 0.7, [0.95, 1.05]),
  hypnosClock: set(takes('hypnos_clock', 1), 0.95, [0.98, 1.01]),
  hypnosWhine: set(takes('hypnos_whine', 1), 0.34, [0.94, 1.03]),
  // The High Priest Not to Be Described's (Phase 16c, the same): its ivory flute (a note, a slow piping, a shrill one held), the silk strained, bared and slid down, the bulk heaving up, two paws set down, their groping for the merchant's lamp, its flame caught, spat and swung round
  priestNote: set(takes('priest_note', 1), 0.36, [0.92, 1.06]),
  priestPiping: set(takes('priest_piping', 2), 0.42, [0.94, 1.04]),
  priestShrill: set(takes('priest_shrill', 1), 0.36, [0.95, 1.03]),
  priestStrain: set(takes('priest_strain', 1), 0.8, [0.94, 1.04]),
  priestBare: set(takes('priest_bare', 1), 0.75, [0.94, 1.05]),
  priestSlide: set(takes('priest_slide', 1), 0.85, [0.94, 1.03]),
  priestHeave: set(takes('priest_heave', 1), 0.85, [0.92, 1.02]),
  priestPaws: set(takes('priest_paws', 1), 1, [0.9, 1.02]),
  priestGrope: set(takes('priest_grope', 1), 0.85, [0.94, 1.04]),
  priestLamp: set(takes('priest_lamp', 1), 0.6, [0.96, 1.04]),
  priestLick: set(takes('priest_lick', 2), 0.7, [0.94, 1.06]),
  priestBlaze: set(takes('priest_blaze', 1), 0.55, [0.96, 1.04]),
  // a mountain of flesh on stone: the whole heap of it let down, its hide dragged over the paving, the wet click of a lid as wide as a man is tall, the breath drawn up a trunk as long as a tree and its bellow ("Out of the Aeons"; 2026-12-22, ElevenLabs sound effects, played low: the takes came back bright)
  moundCrush: set(takes('mound_crush', 3), 0.95, [0.56, 0.66]),
  moundGrind: set(takes('mound_grind', 2), 0.7, [0.62, 0.74]),
  moundLid: set(takes('mound_lid', 2), 0.7, [0.5, 0.6]),
  trunkBreath: set(takes('trunk_breath', 2), 0.7, [0.72, 0.82]),
  trunkRoar: set(takes('trunk_roar', 2), 0.95, [0.7, 0.78]),
  // Cthulhu's (2026-12-23; the same): his wet palm on the stones and the flesh of it settling, the slobbering haul of him through his door, his wings coming unstuck, "a bursting as of an exploding bladder" and the "venomous seething" of what draws together again ("The Call of Cthulhu"; played low, the most of them came back bright)
  cthulhuPaw: set(takes('cthulhu_paw', 3), 0.8, [0.44, 0.52]),
  cthulhuSlop: set(takes('cthulhu_slop', 2), 0.85, [0.8, 0.92]),
  cthulhuPeel: set(takes('cthulhu_peel', 2), 0.75, [0.5, 0.58]),
  cthulhuBurst: set(takes('cthulhu_burst', 2), 1, [0.5, 0.56]),
  cthulhuSeethe: set(takes('cthulhu_seethe', 2), 0.7, [0.55, 0.62]),
  // Shub-Niggurath's (2026-12-24, Phase 20b; ElevenLabs sound effects): one goat, near and quite ordinary; others further in, and not in time with it; a cloven hoof on wet leaf; her young turned over under the hide
  goatBleat: set(takes('goat_bleat', 3), 0.5, [0.84, 0.98]),
  goatsWithin: set(takes('goats_within', 2), 0.7, [0.88, 1.02]),
  hoofLeaf: set(takes('hoof_leaf', 3), 0.85, [0.62, 0.78]),
  youngRoll: set(takes('young_roll', 1), 0.6, [0.85, 1.05]),
  // the Daemon Pipers' and the Ancient Ones' (2026-12-24, Phase 20c; ElevenLabs sound effects): a cracked flute's one long note, and the other's, higher and a little out with it; the note that is swallowed; breath in a split tube; the heap of them shifting; the string of them snapped, and a flute fallen. Then much cloth, moved once, and stone turned on stone
  piperLow: set(takes('piper_low', 2), 0.42, [0.985, 1.005]),
  piperHigh: set(takes('piper_high', 2), 0.36, [0.985, 1.02]),
  piperSwallow: set(takes('piper_swallow', 1), 0.5, [0.98, 1.02]),
  piperBreath: set(takes('piper_breath', 2), 0.55, [0.9, 1.06]),
  piperWet: set(takes('piper_wet', 2), 0.6, [0.82, 1]),
  piperSnap: set(takes('piper_snap', 1), 0.9, [0.8, 0.88]),
  piperDrop: set(takes('piper_drop', 2), 0.7, [0.9, 1.04]),
  ancientsCloth: set(takes('ancients_cloth', 2), 0.6, [0.82, 0.96]),
  ancientsStone: set(takes('ancients_stone', 2), 0.75, [0.72, 0.84]),
  // Yog-Sothoth's and Azathoth's (2026-12-24, Phase 20d; ElevenLabs sound effects): one globe's note, glass rubbed wet; a globe set down on stone; the whippoorwills, all in time; the light swelling in a globe and gone. Then tar bubbling, gnawing, much muttering, a slack drum, a breath drawn by many mouths and shut; and the Pipers' flute again, much larger
  yogGlass: set(takes('yog_glass', 3), 0.4, [0.8, 1.06]),
  // 2026-12-31, the Dreamlands' medusae (render/wonders/medusaRing.ts): one take of a rubbed glass, one of a struck bowl and the lowest of the glasses, each at the very pitch it was recorded in, so that it can be tuned
  medusaGlass: set(['yog_glass2'], 0.4, [1, 1]),
  medusaBowl: set(['made/far/temple_bell1'], 0.4, [1, 1]),
  medusaDeep: set(['yog_glass1'], 0.4, [1, 1]),
  yogKnock: set(takes('yog_knock', 2), 0.6, [0.86, 1.04]),
  yogBirds: set(takes('yog_birds', 2), 0.32, [0.97, 1.03]),
  // the weight pass (2026-12-24, docs/BOSS_WEIGHT.md; ElevenLabs sound effects, public/audio/CREDITS.md): what every great body shares, tons coming down, a
  // limb as thick as a tree swung, a breath as large as a house...
  greatThump: set(takes('great_thump', 4), 1, [0.94, 1.04]),
  greatSwing: set(takes('great_swing', 4), 0.75, [0.88, 1]),
  greatBreath: set(takes('great_breath', 4), 0.45, [0.94, 1.04]),
  // ...and each one's own: the Dunwich Horror's many feet, its squirming ropes and its lapping
  dunwichFeet: set(takes('dunwich_feet', 2), 0.8, [0.9, 1.02]),
  dunwichRopes: set(takes('dunwich_ropes', 2), 0.55, [0.9, 1.04]),
  dunwichLap: set(takes('dunwich_lap', 2), 0.65, [0.92, 1.02]),
  // the hawser that holds the Horror at Martin's Beach, its back breaking the water, the undertow
  martinHawser: set(takes('martin_hawser', 2), 0.6, [0.94, 1.03]),
  martinBreach: set(takes('martin_breach', 2), 0.85, [0.92, 1.02]),
  martinUndertow: set(takes('martin_undertow', 2), 0.8, [0.95, 1.03]),
  // Tsathoggua's sleepy bulk, his padded paw, and the formless spawn come pouring out of the basin
  toadShift: set(takes('toad_shift', 2), 0.5, [0.92, 1.02]),
  toadPaw: set(takes('toad_paw', 2), 0.75, [0.8, 0.92]),
  spawnTar: set(takes('spawn_tar', 2), 0.75, [0.92, 1.02]),
  // Yig's coils over dry ground, his strike, his coils drawn tight
  yigSlither: set(takes('yig_slither', 4), 0.45, [0.92, 1.05]),
  yigStrike: set(takes('yig_strike', 2), 0.85, [0.9, 1.02]),
  yigCoil: set(takes('yig_coil', 2), 0.6, [0.92, 1.03]),
  // the dhole boring through bones and earth, its round mouth, its slimy length dragged
  dholeBore: set(takes('dhole_bore', 2), 0.8, [0.88, 1]),
  dholeMaw: set(takes('dhole_maw', 2), 0.75, [0.9, 1.03]),
  dholeDrag: set(takes('dhole_drag', 2), 0.5, [0.92, 1.03]),
  // the gug's talons over stone, its sideways jaws meeting, a gravestone wrenched out of the ground
  gugClaws: set(takes('gug_claws', 2), 0.7, [0.92, 1.04]),
  gugJaws: set(takes('gug_jaws', 2), 0.8, [0.88, 1]),
  stoneWrench: set(takes('stone_wrench', 2), 0.8, [0.94, 1.03]),
  // the shantak's wings, and its titter of ground glass
  shantakWing: set(takes('shantak_wing', 2), 0.7, [0.92, 1.06]),
  shantakGlass: set(takes('shantak_glass', 2), 0.4, [0.9, 1.04]),
  // the Great Race's speech of claws, and the cone's base going over the stone
  yithClaws: set(takes('yith_claws', 2), 0.55, [0.9, 1.1]),
  yithGlide: set(takes('yith_glide', 2), 0.4, [0.92, 1.05]),
  // Dagon and Hydra wading, their hands flung down on drowned rock, her tentacles tearing loose of the mud
  seaStride: set(takes('sea_stride', 2), 0.65, [0.9, 1.02]),
  seaHands: set(takes('sea_hands', 2), 0.8, [0.78, 0.9]),
  seaLeap: set(takes('sea_leap', 2), 0.8, [0.92, 1.02]),
  // the colossus under the pyramids: its paw in the sand, the joints of its stone; and the shoggoth coming on like the subway's train
  sandPaw: set(takes('sand_paw', 2), 0.9, [0.9, 1]),
  stoneJoint: set(takes('stone_joint', 2), 0.75, [0.9, 1.02]),
  shoggothRush: set(takes('shoggoth_rush', 2), 0.85, [0.94, 1.03]),
  yogFill: set(takes('yog_fill', 1), 0.4, [0.92, 1.08]),
  azathothTar: set(takes('azathoth_tar', 3), 0.7, [0.86, 1.06]),
  azathothGnaw: set(takes('azathoth_gnaw', 2), 0.5, [0.88, 1.02]),
  azathothMutter: set(takes('azathoth_mutter', 2), 0.5, [0.9, 1.04]),
  azathothDrum: set(takes('azathoth_drum', 2), 0.85, [0.94, 1.03]),
  azathothDraw: set(takes('azathoth_draw', 2), 0.7, [0.94, 1.02]),
  azathothFlute: set(takes('piper_low', 2), 0.5, [0.5, 0.54]),
  // Nyarlathotep's (2026-12-24, Phase 20e; the same): his pleated linen; his instruments of glass and metal, spun; their sparks; the lamps of his hall put out all
  // at once; a crowd in the dark, behind something; and the Crawling Chaos's many bare hands going over the floor, brought down together, and its howl, with a hall full of people in it.
  nyarLinen: set(takes('nyar_linen', 3), 0.4, [0.88, 1.08]),
  nyarGlass: set(takes('nyar_glass', 3), 0.34, [0.9, 1.06]),
  nyarSpark: set(takes('nyar_spark', 3), 0.42, [0.88, 1.08]),
  nyarOut: set(takes('nyar_out', 2), 0.6, [0.92, 1.04]),
  nyarCrowd: set(takes('nyar_crowd', 2), 0.4, [0.92, 1.03]),
  nyarHands: set(takes('nyar_hands', 3), 0.5, [0.8, 1.04]),
  nyarSlap: set(takes('nyar_slap', 2), 0.85, [0.88, 1.04]),
  nyarHowl: set(takes('nyar_howl', 2), 0.75, [0.95, 1.03]),
  // The Alert's (2026-12-23; the same): her whistle out of the fog, the brass gun in her bows, her side stove in.
  alertWhistle: set(takes('alert_whistle', 2), 0.7, [0.96, 1.02]),
  alertGun: set(takes('alert_gun', 2), 1, [0.92, 1.02]),
  alertStove: set(takes('alert_stove', 2), 0.9, [0.8, 0.95]),
  // Bokrug's waking and the Great Ones' change (2026-12-22, Phase 16d; the same): the stone of him straining and cracking across, the bellow he wakes on, his fin going up web by web; the wind of the sky under the dancer's gown, and its howl
  bokrugStrain: set(takes('bokrug_strain', 1), 0.85, [0.93, 1.02]),
  bokrugCrack: set(takes('bokrug_crack', 1), 1, [0.94, 1.03]),
  bokrugBellow: set(takes('bokrug_bellow', 1), 0.85, [0.95, 1.02]),
  bokrugFin: set(takes('bokrug_fin', 1), 0.8, [0.97, 1.03]),
  greatGust: set(takes('great_gust', 1), 0.6, [0.96, 1.04]),
  greatHowl: set(takes('great_howl', 1), 0.6, [0.98, 1.03]),
  // Rhan-Tegoth's (2026-12-22, Phase 18b; ElevenLabs sound effects): the low cracked baying down his proboscis, the gurgle he idles with and the bark he
  // gives when struck; many small mouths feeding, one of them alone, the dry hide wrung, cracking, flung down and falling to flakes; the breath he fills
  // himself with, a sniff at the air, and a claw snapping shut
  rhanTrumpet: set(takes('rhan_trumpet', 2), 0.62, [0.8, 0.88]),
  rhanMoan: set(takes('rhan_moan', 2), 0.5, [0.85, 0.98]),
  rhanHurt: set(takes('rhan_hurt', 2), 0.45, [0.72, 0.86]),
  rhanDrink: set(takes('rhan_drink', 1), 0.6, [0.92, 1.08]),
  rhanSuck: set(takes('rhan_suck', 2), 0.6, [0.85, 1.1]),
  rhanWring: set(takes('rhan_wring', 2), 0.75, [0.9, 1.05]),
  rhanCrack: set(takes('rhan_crack', 1), 0.75, [0.88, 1.08]),
  rhanFlop: set(takes('rhan_flop', 1), 0.8, [0.86, 1]),
  rhanCrumble: set(takes('rhan_crumble', 1), 0.7, [0.92, 1.05]),
  rhanFill: set(takes('rhan_fill', 1), 0.7, [0.88, 0.98]),
  rhanSniff: set(takes('rhan_sniff', 2), 0.4, [0.78, 0.95]),
  rhanSnap: set(takes('rhan_snap', 2), 0.6, [0.8, 0.95]),
  // Hastur's (2026-12-23, Phase 18c; the same): the wet wind off the lake of Hali, a tatter's crack, the hem dragged, the dark in the hood stirring like
  // water, the small dry sound of the pale face drawn straight, the mantle parted, let fall empty and lifted up full; and, for his cries (whose own
  // pitch is about half), the wind, the blow into soaked cloth and the fall of it once more
  hasturWind: set(takes('hastur_wind', 2), 0.6, [0.88, 1.04]),
  hasturLash: set(takes('hastur_lash', 3), 0.6, [0.82, 1.12]),
  hasturDrag: set(takes('hastur_drag', 2), 0.4, [0.8, 0.98]),
  hasturStir: set(takes('hastur_stir', 1), 0.6, [0.84, 0.98]),
  hasturDry: set(takes('hastur_dry', 1), 0.6, [0.94, 1.04]),
  hasturPart: set(takes('hastur_part', 1), 0.75, [0.88, 0.98]),
  hasturSink: set(takes('hastur_sink', 2), 0.75, [0.84, 0.96]),
  hasturRise: set(takes('hastur_rise', 1), 0.55, [0.84, 0.96]),
  hasturMoan: set(takes('hastur_wind', 2), 0.6, [1.38, 1.58]),
  hasturStruck: set(takes('hastur_struck', 2), 0.6, [1.4, 1.58]),
  hasturFall: set(takes('hastur_sink', 2), 0.75, [1.42, 1.58]),
  // Zkauba's (2026-12-23, Phase 19a; the same): the buzz under the muffler and the hollow rattle under it, the hurt broken off, the clock that keeps no
  // time (its ticks laid so that no two are as far apart), and of his change the coat's seams, the waxen mask on the stone, the key turned and the
  // clock's door
  zkaubaBuzz: set(takes('zkauba_buzz', 2), 0.42, [0.9, 1.08]),
  zkaubaRattle: set(takes('zkauba_rattle', 2), 0.55, [0.88, 1.06]),
  zkaubaStruck: set(takes('zkauba_struck', 2), 0.42, [0.9, 1.06]),
  zkaubaClock: set(takes('zkauba_clock', 2), 0.6, [0.86, 1.02]),
  zkaubaSeams: set(takes('zkauba_seams', 2), 0.75, [0.88, 1.02]),
  zkaubaKey: set(takes('zkauba_key', 2), 0.62, [0.9, 1.06]),
  zkaubaMask: set(takes('zkauba_mask', 1), 0.6, [0.94, 1.04]),
  zkaubaDoor: set(takes('zkauba_door', 2), 0.62, [0.86, 0.98]),
  // The window's (2026-12-23, Phase 19b; the same): the shutter banging, the casement thrown and its glass, the sheets caught up, the air of the room
  // going out, and "a calm, deliberate, purposeful, mocking note from far away in the west"; Erich Zann's chair set down on the sill, his viol, and
  // the string that goes at last
  zannShutter: set(takes('zann_shutter', 2), 0.55, [0.9, 1.06]),
  zannGlass: set(takes('zann_glass', 2), 0.5, [0.9, 1.06]),
  zannPaper: set(takes('zann_paper', 2), 0.45, [0.92, 1.08]),
  zannDraw: set(takes('zann_draw', 2), 0.75, [0.88, 1]),
  zannWest: set(takes('zann_west', 2), 0.16, [0.96, 1.02]),
  zannChair: set(takes('zann_chair', 1), 0.7, [0.94, 1.02]),
  zannViol: set(takes('zann_viol', 2), 0.45, [0.94, 1.04]),
  zannSnap: set(takes('zann_snap', 2), 0.8, [0.94, 1.02]),
  // 'Umr at-Tawil's (2026-12-24, Phase 19c; the same): "the utterances" heard under everything, "rhythmic even though" they "followed no rhythm of
  // earth" (one take is the other's swells laid in another order and further apart), the sphere's cold hum and its waking, the cloth thrown, struck and
  // come down over nothing (these two pitched to be heard as deep as his voice is, data/creatureSounds.ts)
  umrPulse: set(takes('umr_pulse', 2), 0.3, [0.9, 1.02]),
  umrHum: set(takes('umr_hum', 2), 0.32, [0.94, 1.02]),
  umrSwing: set(takes('umr_swing', 2), 0.42, [0.84, 1.04]),
  umrWake: set(takes('umr_wake', 2), 0.55, [0.92, 1.04]),
  umrStruck: set(takes('umr_struck', 2), 0.6, [1.4, 1.58]),
  umrFall: set(takes('umr_fall', 2), 0.75, [1.42, 1.58]),
  // creatures, a family to a set (round 20: data/creatureSounds.ts says whose is whose): calls, cries when struck, and dying
  troll: set(takes('troll', 3), 0.4, [0.85, 1.1]),
  beast: set(takes('beast', 4), 0.55, [0.85, 1.1]),
  dragon: set(takes('dragon', 4), 0.68, [0.8, 1]),
  roar: set(takes('roar', 3), 0.54, [0.85, 1.05]),
  zombie: set(takes('zombie', 4), 0.47, [0.85, 1.1]),
  goblin: set(takes('goblin', 3), 0.4, [0.9, 1.15]),
  chatter: set(takes('chatter', 3), 0.57, [0.9, 1.15]),
  chant: set(takes('chant', 4), 0.28, [0.9, 1.05]),
  cackle: set(takes('cackle', 3), 0.58, [0.9, 1.1]),
  laugh: set(takes('laugh', 3), 0.56, [0.9, 1.05]),
  gargle: set(takes('gargle', 3), 0.4, [0.85, 1.1]),
  frog: set(takes('frog', 3), 0.45, [0.85, 1.1]),
  penguin: set(takes('penguin', 3), 0.41, [0.85, 1.15]),
  raven: set(takes('raven', 3), 0.57, [0.85, 1.15]),
  bat: set(takes('bat', 3), 0.33, [0.9, 1.2]),
  slime: set(takes('slime', 3), 0.89, [0.85, 1.1]),
  rumble: set(takes('rumble', 3), 0.39, [0.85, 1]),
  rattle: set(takes('rattle', 3), 0.55, [0.9, 1.1]),
  wail: set(takes('wail', 3), 0.22, [0.85, 1.05]),
  shriek: set(takes('shriek', 3), 0.4, [0.85, 1.05]),
  choral: set(takes('choral', 3), 0.28, [0.85, 1]),
  growlMan: set(takes('growlMan', 3), 0.22, [0.9, 1.05]),
  squeal: set(takes('squeal', 3), 0.6, [0.9, 1.2]),
  yelp: set(takes('yelp', 3), 0.38, [0.9, 1.2]),
  hurtMan: set(takes('hurtMan', 3), 0.35, [0.85, 1.1]),
  dieBig: set(takes('dieBig', 3), 0.6, [0.85, 1]),
  dieMid: set(takes('dieMid', 4), 0.57, [0.88, 1.08]),
  dieBreath: set(takes('dieBreath', 3), 0.47, [0.88, 1.05]),
  dieSlime: set(['dieSlime1'], 0.65, [0.85, 1.1]),
  dieMan: set(takes('dieMan', 3), 0.25, [0.9, 1.05]),
  // what creatures' blows sound like, over the whoosh
  snap: set(takes('snap', 4), 1, [0.9, 1.1]),
  rip: set(takes('rip', 3), 0.87, [0.9, 1.1]),
  whip: set(takes('whip', 2), 0.6, [0.9, 1.1]),
  click: set(takes('click', 3), 0.34, [0.9, 1.15]),
  spit: set(takes('spit', 3), 1, [0.9, 1.1]),
  gust: set(takes('gust', 2), 0.48, [0.85, 1.1]),
  swipe: set(takes('swipe', 4), 0.42, [0.85, 1.12]), // a creature's limb, claw or bulk swung through the air (round 59: they swung with the investigator's own heavy whoosh)
  // 2026-12-30: a journey's own (docs/VEIL.md, "What is heard"; data/journeySounds.ts says which is heard when; tools/journey_sounds.mjs: ElevenLabs sound effects): the world drawn
  // away into the sky, the water closing over, the air through a gate, ash settling, the breath out of the dream's stair, the rush of a fall, the sign's stone, the water running off, and what turns over far below
  journeyDraw: set(takes('journey_draw', 3), 0.4, [0.94, 1.04]),
  journeyUnder: set(takes('journey_under', 4), 0.4, [0.93, 1.05]),
  journeyGate: set(takes('journey_gate', 3), 0.34, [0.94, 1.04]),
  journeyAsh: set(takes('journey_ash', 2), 0.4, [0.95, 1.05]),
  journeyBreath: set(takes('journey_breath', 2), 0.34, [0.95, 1.03]),
  journeyFall: set(takes('journey_fall', 3), 0.55, [0.95, 1.05]),
  journeyStone: set(takes('journey_stone', 3), 0.3, [0.97, 1.03]),
  journeyRise: set(takes('journey_rise', 3), 0.32, [0.94, 1.05]),
  journeyEye: set(takes('journey_eye', 3), 0.16, [0.86, 1]),
  // footsteps
  stepDirt: set(takes('step_dirt', 4), 0.26, [0.9, 1.08]),
  stepRoad: set(takes('step_road', 4), 0.38, [0.92, 1.08]),
  stepStone: set(takes('step_stone', 4), 0.19, [0.92, 1.08]),
  stepWater: set(takes('step_water', 3), 0.15, [0.9, 1.1]),
  // 2026-12-12: the grounds that had the dirt's (or the stone's) recording under a recipe made in code, each its own (tools/step_sounds.py; the gains put each at the dirt's A-weighted loudness, snow and sand 3 dB under, leaves 1.5, mud 2, gravel 1; boards 1 dB under the stone's)
  stepLeaves: set(takes('step_leaves', 4), 0.24, [0.92, 1.08]),
  stepSnow: set(takes('step_snow', 4), 0.084, [0.92, 1.08]),
  stepSand: set(takes('step_sand', 4), 0.081, [0.92, 1.08]),
  stepGravel: set(takes('step_gravel', 4), 0.18, [0.92, 1.08]),
  stepMud: set(takes('step_mud', 4), 0.15, [0.92, 1.08]),
  stepBoards: set(takes('step_boards', 4), 0.24, [0.92, 1.08]),
  // 2026-12-23: a shod horse's hooves on each ground (tools/mount_sounds.py; which is heard where: data/rideTuning.ts HOOF_FALLS)
  hoofHard: set(takes('hoof_hard', 6), 0.5, [0.95, 1.05]),
  hoofRoad: set(takes('hoof_road', 8), 0.6, [0.95, 1.05]),
  hoofSoft: set(takes('hoof_soft', 7), 0.6, [0.94, 1.06]),
  hoofMud: set(takes('hoof_mud', 7), 0.5, [0.94, 1.06]),
  hoofGravel: set(takes('hoof_gravel', 6), 0.55, [0.94, 1.06]),
  // creatures
  growl: set(takes('growl', 3), 0.32, [0.85, 1.1]),
  snarl: set(takes('snarl', 3), 0.53),
  bellow: set(takes('bellow', 3), 0.51, [0.8, 1]),
  groan: set(takes('groan', 3), 0.15, [0.85, 1.05]),
  hiss: set(takes('hiss', 2), 0.23),
  grunt: set(takes('grunt', 4), 0.2, [0.95, 1.2]),
  whale: set(takes('whale', 3), 0.9, [0.8, 1]),
  croak: set(takes('croak', 4), 0.25, [0.85, 1.05]),
  buzz: set(takes('buzz', 2), 0.23, [0.9, 1.15]),
  howl: set(takes('howl', 3), 0.27, [0.85, 1]),
  yowl: set(takes('yowl', 3), 0.19, [0.95, 1.15]),
  squeak: set(['squeak'], 0.19, [0.9, 1.2]),
  whisper: set(takes('whisper', 3), 0.18, [0.85, 1]),
  wings: set(['wings'], 0.14, [0.9, 1.2]),
  // things handled
  cork: set(['cork'], 0.23),
  page: set(takes('page', 2), 0.2),
  match: set(['match'], 0.32),
  // the lantern and its oils (2026-12-28: data/lanternSounds.ts, cut by tools/lantern_sounds.py): a flask opened, poured and dripping; the flame taking an oil, softly or at a rush; its flutter and its end; the shutter
  oilCork: set(takes('oil_cork', 5), 0.17, [0.95, 1.06]),
  oilCap: set(takes('oil_cap', 2), 0.24, [0.95, 1.04]),
  oilLid: set(['oil_lid1'], 0.26, [0.96, 1.05]),
  oilPour: set(takes('oil_pour', 3), 0.3, [0.94, 1.06]),
  oilDrop: set(takes('oil_drop', 6), 0.085, [0.92, 1.12]),
  lanternCatch: set(takes('lantern_catch', 3), 0.2, [0.96, 1.05]),
  lanternBurst: set(takes('lantern_burst', 2), 0.42, [0.97, 1.04]),
  lanternFlutter: set(takes('lantern_flutter', 3), 0.15, [0.9, 1.12]),
  lanternSigh: set(['lantern_sigh1'], 0.22, [0.94, 1.03]),
  lanternShutter: set(takes('lantern_shutter', 3), 0.2, [0.94, 1.03]),
  lanternSear: set(takes('lantern_sear', 3), 0.2, [0.86, 1.08]), // the skin of a foe in the light of petrol
  // the world, now and then
  owl: set(['spot_owl1', 'spot_owl2'], 0.25, [0.95, 1.02]),
  whippoorwill: set(['spot_whippoorwill'], 0.22, [0.97, 1.03]),
  farHowl: set(['spot_howl'], 0.2, [0.9, 1]),
  hull: set(['spot_boat'], 0.3),
  creak: set(['spot_creak1', 'spot_creak2'], 0.22, [0.8, 1]),
  treeCreak: set(takes('tree_creak', 5), 0.3, [0.85, 1.05]), // round 126: a trunk groaning in a gust (render/audio/leafBed.ts), placed where it stands
  thunder: set([...takes('storm_thunder', 3), 'spot_thunder'], 0.35, [0.85, 1]), // round 68: three takes of a rolling clap beside the one (the procedural roll beneath it is a bed now: STORM_MIX)
  strike: set(takes('strike', 4), 1, [0.9, 1.04]), // a bolt on the ground close by (round 59: the recipe's crack was a blip): the crack, the tearing and the crash
  zap: set(takes('storm_zap', 3), 0.6, [0.92, 1.06]), // round 68: the electric snap of a bolt on the ground, over the strike's crash
  charge: set(takes('storm_charge', 3), 0.5, [0.95, 1.05]), // round 68: the ring of light before it, a charging hum (the whine of its recipe plays only until it has loaded)
  gurgle: set(['spot_gurgle'], 0.3, [0.8, 1]),
  chains: set(['spot_chains'], 0.22, [0.85, 1]),
  timber: set(['spot_groan'], 0.25, [0.7, 0.95]),
} satisfies Record<string, SampleSet>;

export type SampleSetId = keyof typeof SAMPLE_SETS;

/** The recordings the game is ready for and does not yet have (data/plannedSounds.ts), as sets. */
export const PLANNED_SETS: Readonly<Record<PlannedId, SampleSet>> = Object.fromEntries(
  PLANNED.map((p) => [p.id, { files: takes(p.file, p.takes), gain: p.gain, pitch: p.fit ? ([1, 1] as const) : ([0.96, 1.04] as const), planned: true }]),
);

/** A set by its id: a recorded one's, a planned one's, a creature's own (`deep_one.call`) or a place's (`dr_munoz/wake`). */
export const setOf = (id: SampleSetId | PlannedId | CreatureSetId | PlaceSoundId): SampleSet => SAMPLE_SETS[id as SampleSetId] ?? PLANNED_SETS[id] ?? (id.includes('/') ? placeSet(id as PlaceSoundId) : creatureSet(id as CreatureSetId));

const creatures = new Map<CreatureSetId, SampleSet>(); // (each made once: the sampler remembers what it last played of a set)
/** A creature's own recording (2026-12-25: data/creatureSets.ts), as a set. Its files are fetched only while such a creature is about (render/audio/creatureVoices.ts). */
export function creatureSet(id: CreatureSetId): SampleSet {
  let made = creatures.get(id);
  if (!made) {
    const [who, what] = id.split('.');
    const { takes: n, gain } = (CREATURE_SETS as Readonly<Record<string, Readonly<Record<string, CreatureSet>>>>)[who][what];
    creatures.set(id, (made = set(takes(`foes/${who}/${what}`, n), gain)));
  }
  return made;
}

const places = new Map<PlaceSoundId, SampleSet>();
const placed = (id: PlaceSoundId): PlaceSet => {
  const [who, what] = id.split('/');
  return (PLACE_SETS as Readonly<Record<string, Readonly<Record<string, PlaceSet>>>>)[who!]![what!]!;
};
/** A place's own recording (2026-12-28: data/placeSets.ts), as a set. Its files are fetched only while the investigator is there (render/audio/atm/places.ts). */
export function placeSet(id: PlaceSoundId): SampleSet {
  let made = places.get(id);
  if (!made) places.set(id, (made = set(takes(`places/${id}`, placed(id).takes), placed(id).gain)));
  return made;
}
/** A place's held recording: its file under audio/, its level, and the seconds between which it turns. */
export function placeLoop(id: PlaceSoundId): { file: string; gain: number; loop: readonly [number, number] | null } {
  const { gain, loop } = placed(id);
  return { file: `places/${id}1`, gain, loop: loop ?? null };
}

/** Where a set's file is, under audio/. */
export const fileOf = (file: string): string => (file.includes('/') ? file : `sfx/${file}`);

/** The share of its recipe that stays beneath a planned recording, by the set's id (a third unless the set says: data/plannedSounds.ts `under`). */
export const UNDER_RECORDING: Readonly<Record<PlannedId, number>> = Object.fromEntries(PLANNED.map((p) => [p.id, p.under ?? 0.33]));

/** How much of a recipe plays with its recording: all of it where no recording was heard, else what the set leaves beneath it. */
export const recipeShare = (set: PlannedId | undefined, took: boolean): number => (took && set ? UNDER_RECORDING[set] ?? 0.33 : 1);

/** The planned set that stands in front of a recipe (by its key), if there is one. */
export const RECORDED_FOR: Readonly<Record<string, PlannedId>> = Object.fromEntries(PLANNED.flatMap((p) => p.for.map((k) => [k, p.id])));

/** Stingers that are recorded: the set, and the share of the stinger's recipe kept beneath it (0: none). */
export const STINGER_SAMPLES: Partial<Record<StingerId, readonly [SampleSetId, number]>> = {
  hit: ['stab', 0.45], // the recipe's low thump gives the cut its weight
  blocked: ['clang', 0.25],
  parried: ['parry', 0.5],
  guardBreak: ['thud', 0.5],
  riposte: ['slash', 0.6],
  kill: ['bodyfall', 0.6],
  death: ['dying', 1], // the doom chord stays
  page: ['page', 0],
  lampLit: ['match', 0.4],
  found: ['bell', 0.5], // a sign found: the bell, the recipe's own low swell and breath beneath, and no other recording over it (the author's word, 2027-01-01)
  place: ['ghost', 0.5],
  release: ['whisper', 0.5], // a body giving up its Echoes: the dead's breath
};

/** Voices that are recorded (the rest keep their recipes: the pipers, the viol, the choirs, the Tekeli-li). */
export const VOICE_SAMPLES: Partial<Record<VoiceId, SampleSetId>> = {
  growl: 'growl',
  bellow: 'bellow',
  murmur: 'groan',
  abyss: 'whale',
  croak: 'croak',
  meep: 'grunt',
  buzz: 'buzz',
  bay: 'howl',
  meow: 'yowl',
  scurry: 'squeak',
  whisper: 'whisper',
  flutter: 'wings',
  hiss: 'hiss',
};

/** Voices that snarl as they turn on the investigator, rather than call as they do the rest of the time. */
export const VOICE_ALERTS: Partial<Record<VoiceId, SampleSetId>> = { growl: 'snarl' };

/** Spot sounds over a bed: one of the set (or, round 124, a recipe of data/roomSounds.ts), far off (panned anywhere, dulled), every so often. */
export interface Spot {
  set?: SampleSetId; // a recording, or...
  recipe?: RoomSoundId; // ...a recipe (round 124): one or the other
  every: readonly [min: number, max: number]; // seconds between
  gain?: number; // round 124: its own level, against SPOT_TRIM (1 if not said)
  pitch?: readonly [lo: number, hi: number]; // round 124: the rate it is played at, drawn (a recording's own range if not said)
  lowpass?: number; // round 124: Hz, the top shut off it (through a wall, a floor); if not said, dulled at random as anything far off
  run?: { count: readonly [number, number]; gap: readonly [number, number] }; // round 124: a seep: it comes again from the same place at the same pitch, `count` times `gap` seconds apart, and is then still
}

/** The beds that no recording was found for, and that were made in code until each was recorded (2026-12-31: public/audio/made/bed). */
export const EFFECT_BEDS = { gen_still: 'bed/still', gen_trickle: 'bed/trickle', gen_embers: 'bed/embers', gen_hum: 'bed/hum', gen_abyss: 'bed/abyss' } as const;
export const effectBedOf = (bed: string): (typeof EFFECT_BEDS)[keyof typeof EFFECT_BEDS] | null => (bed in EFFECT_BEDS ? EFFECT_BEDS[bed as keyof typeof EFFECT_BEDS] : null);

/** A region's recorded ambience: looped beds (audio/amb/, at a level; `gen_` ones the held effects of `EFFECT_BEDS`) and spot sounds. */
export interface Ambience {
  beds: readonly (readonly [file: string, gain: number])[];
  spots: readonly Spot[];
  roofed?: boolean; // round 124: a dungeon's room, under a roof: the hour does not reach it (render/audio/ambience.ts)
}

const owls: Spot = { set: 'owl', every: [25, 60] };
const dogs: Spot = { set: 'farHowl', every: [40, 90] };
const creaks: Spot = { set: 'creak', every: [18, 45] };

/**
 * How a bed is played (round 30: crickets droned at one bright level, minute after minute, and wore
 * on the ear): a tonal bed has its top end softened (`lowpass`, Hz) and breathes (`breath`, 0..1: how
 * far it falls and rises, over its `every` seconds, each of its two readers on a period of its own),
 * so it swells and all but fades again instead of holding still. The rest play as recorded.
 */
export const BED_MANNER: Readonly<Record<string, { lowpass?: number; breath?: number; every?: [number, number] }>> = {
  crickets: { lowpass: 3600, breath: 0.75, every: [38, 85] },
  frogs: { lowpass: 3200, breath: 0.7, every: [30, 70] },
  murmur: { breath: 0.35, every: [50, 100] },
  // Round 31 (the rest were too loud): the winds, the sea and the cave soften and breathe too (round 126: the leaves are the trees' own now, render/audio/leafBed.ts).
  wind: { lowpass: 2600, breath: 0.45, every: [30, 70] },
  wind_cold: { lowpass: 2400, breath: 0.4, every: [30, 70] },
  wind_ghost: { lowpass: 2800, breath: 0.5, every: [35, 80] },
  surf: { lowpass: 2800, breath: 0.3, every: [24, 50] },
  waves: { lowpass: 2800, breath: 0.3, every: [24, 50] },
  cave: { lowpass: 2400, breath: 0.25, every: [40, 90] },
  drips: { lowpass: 3600, breath: 0.6, every: [35, 80] }, // round 124: the grotto's drops come and go, and duller (they were the brightest, sharpest thing in every vault, held at one level)
  // Round 124, the beds of `EFFECT_BEDS`: each breathes on its own slow round.
  gen_still: { breath: 0.3, every: [45, 90] },
  gen_trickle: { lowpass: 4200, breath: 0.35, every: [30, 70] },
  gen_embers: { lowpass: 3000, breath: 0.3, every: [24, 50] },
  gen_hum: { lowpass: 1800, breath: 0.4, every: [40, 80] },
  gen_abyss: { breath: 0.35, every: [50, 100] },
};

/** The share of a bed's listed level it is played at: the tonal beds above were already eased (round 30), the rest were not (round 31). */
export const BED_TRIM = { eased: 0.85, rest: 0.5 } as const;
/** The same for spot sounds (owls, dogs, creaks, chains), far off and rare, but sharp when they come. */
export const SPOT_TRIM = 0.6;

export const AMBIENCE: Record<string, Ambience> = {
  title: { beds: [], spots: [] }, // the theme plays
  arena: { beds: [['wind', 0.6]], spots: [] },
  hub: { beds: [['wind', 0.8], ['crickets', 0.1]], spots: [owls, dogs] },
  arkham: { beds: [['wind', 0.7], ['crickets', 0.11]], spots: [owls, dogs, creaks] },
  dunwich: { beds: [['crickets', 0.22], ['wind', 0.5]], spots: [{ set: 'whippoorwill', every: [14, 35] }, owls] }, // its thunder follows the lightning (round 18: render/lightning.ts)
  innsmouth: { beds: [['surf', 0.9], ['frogs', 0.14]], spots: [{ set: 'hull', every: [15, 40] }, { set: 'gurgle', every: [30, 70] }] },
  providence: { beds: [['wind', 0.72]], spots: [creaks, dogs, owls] },
  vermont: { beds: [['wind', 0.4], ['crickets', 0.12]], spots: [owls, { set: 'farHowl', every: [60, 120] }] },
  mountains: { beds: [['wind_cold', 0.75]], spots: [] },
  pnakotus: { beds: [['wind', 0.8], ['wind_ghost', 0.2]], spots: [{ set: 'timber', every: [45, 100] }] },
  kn_yan: { beds: [['cave', 0.8], ['drips', 0.5]], spots: [{ set: 'chains', every: [50, 110] }, { recipe: 'pebbles', every: [40, 90], gain: 0.6 }, { recipe: 'settle', every: [60, 130], gain: 0.7 }] }, // (round 124: its drips breathe and are fewer; grit and stone among them)
  serpent_temple: { beds: [['wind', 0.45], ['wind_ghost', 0.2]], spots: [] }, // the dry temple and Yig's approach, rather than the dripping cavern
  dreamlands: { beds: [['murmur', 0.65], ['wind', 0.4]], spots: [owls] },
  rlyeh: { beds: [['waves', 1], ['wind_ghost', 0.3]], spots: [{ set: 'gurgle', every: [25, 60] }] },
  yuggoth: { beds: [['wind_cold', 0.5], ['wind_ghost', 0.34]], spots: [{ set: 'timber', every: [40, 90] }] }, // round 68: it was the recording of a high-pitched buzz, which wore on the ear; now the cold wind of a world at the system's edge
  beyond: { beds: [['wind_ghost', 0.72], ['cave', 0.36]], spots: [] },
  // The Outer Dark (round 73)
  cloud_summit: { beds: [['wind_cold', 0.8], ['wind_ghost', 0.22]], spots: [] },
  black_wood: { beds: [['wind_ghost', 0.15], ['murmur', 0.4]], spots: [creaks, { set: 'gurgle', every: [40, 90] }] },
  pale_lattice: { beds: [['wind_ghost', 0.3]], spots: [] }, // near silence: time does not stir the air
  piping_dark: { beds: [['wind_ghost', 0.5], ['cave', 0.3]], spots: [] },
  spheres: { beds: [['murmur', 0.5], ['wind_ghost', 0.3]], spots: [] },
  court_centre: { beds: [['cave', 0.5], ['wind_ghost', 0.62]], spots: [] },
  slumber_stairs: { beds: [['cave', 0.55], ['wind_ghost', 0.34]], spots: [{ set: 'gurgle', every: [50, 110] }] }, // round 123: a shaft's breath, and far below, now and then, something that drips
};

/**
 * Inside a legacy dungeon, by its kit's sound (data/kits.ts; round 13: every dungeon dripped, the roofless ruins and the upstairs of houses
 * too): what a room sounds like when its kit has no soundscape of its own. Round 124: every roofed kit has one (data/dungeonAmbience.ts:
 * the cave and its grotto of drips had been the whole of every vault, crypt, cellar, mine and stair of the dream), so these are the
 * fallback for a kit not yet given its own. Ruins under the sky ('open') keep the region's own.
 */
export const DUNGEON_AMBIENCE: Record<'cave' | 'house' | 'drowned', Ambience> = {
  cave: { beds: [['gen_still', 0.5], ['cave', 0.35]], spots: [{ recipe: 'drop', every: [45, 100], gain: 0.6, pitch: [0.75, 1.3], run: { count: [3, 7], gap: [1.6, 3.4] } }, { recipe: 'settle', every: [40, 90], gain: 0.75 }, { recipe: 'dust', every: [35, 80], gain: 0.5 }, { set: 'chains', every: [60, 130] }], roofed: true },
  house: { beds: [['wind', 0.3]], spots: [creaks, { set: 'timber', every: [30, 70] }], roofed: true },
  drowned: { beds: [['cave', 0.45], ['drips', 0.42]], spots: [{ set: 'gurgle', every: [20, 45] }, { set: 'chains', every: [60, 120] }], roofed: true },
};
