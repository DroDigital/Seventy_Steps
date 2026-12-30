/**
 * How each creature comes apart under a blade, and what it bleeds (round 113; render only, read by
 * render/gore*.ts and render/blood*.ts). Asked by XDro: "dismemberment ... visually pleasing and logical
 * for every enemy", "and blood too". Nothing of the drawn art changes: a killing cut parts the creature's
 * own picture along the blow's line, and the part beyond it flies.
 *
 *   break  sever  a limbed body: a clean cut, the head, the upper body or the legs thrown off
 *          split  a soft, shapeless one: a ragged tear, the lumps slide apart and slump
 *          chip   a dry, hard or ancient one: a broken edge, a chunk drops off in dust
 *          none   what has no body to cut (a spectre, a light, an avatar, a god outside): it goes as before
 *   blood  the matter it spills: on a blow, at the cut, and in a pool under it as it dies
 */

import { assetOwner } from './modelAssets';

type Rgb = readonly [number, number, number];

export type GoreBreak = 'sever' | 'split' | 'chip' | 'none';
export type BloodKind = 'red' | 'dark' | 'ichor' | 'black' | 'pale' | 'yellow' | 'tar' | 'green' | 'dust' | 'none';

/** Each blood's colour: lit as the ground is, dark, never an anomaly hue (the red sits well off the Eldritch Magenta). */
export const BLOOD: Readonly<Record<Exclude<BloodKind, 'none'>, Rgb>> = {
  red: [0.36, 0.062, 0.025], // a man's, a beast's (2026-12-28: a truer red; it was a rust, and in the lantern's yellow light an orange)
  dark: [0.21, 0.05, 0.028], // old, thick, near black: ghouls, the dead, the degenerate
  ichor: [0.1, 0.135, 0.11], // the sea's: the Deep Ones' green-black
  black: [0.045, 0.045, 0.06], // an oil: night-gaunts, shoggoths, what is made of the dark
  pale: [0.42, 0.4, 0.3], // a sap: the fungi of Yuggoth
  yellow: [0.34, 0.33, 0.1], // the Whateleys' "greenish-yellow ichor"
  tar: [0.07, 0.055, 0.035], // the Dunwich Horror's: "a kind o' tar-like stuff that smells awful" (2026-12-12; Wilbur's yellow until then)
  green: [0.11, 0.19, 0.05], // the Great Race's: "deep-greenish ichor" (2026-12-24; the pale sap until then; the sea's ichor lies black on the ground, so not that)
  dust: [0.46, 0.42, 0.36], // what has long been dry: a mummy, a sorcerer older than his years, stone
};

/** Whether a blood is wet (it pools, drips and shines) or dry (it puffs and settles as dust). */
export const isWet = (b: BloodKind): boolean => b !== 'dust' && b !== 'none';

type Gore = readonly [GoreBreak, BloodKind];
const S = (blood: BloodKind): Gore => ['sever', blood];
const P = (blood: BloodKind): Gore => ['split', blood];
const C = (blood: BloodKind): Gore => ['chip', blood];
const NONE: Gore = ['none', 'none'];

/** Every roster id (tests/gore.test.ts holds the roster to it), by what the tales make of it. */
export const GORE: Readonly<Record<string, Gore>> = {
  // the lesser
  deep_one: S('ichor'), innsmouth_hybrid: S('ichor'), dagon_priest: S('ichor'), cthulhu_cultist: S('red'),
  ghoul: S('dark'), ghast: S('dark'), zoog: S('red'), night_gaunt: S('black'), moon_beast: S('ichor'), // (2026-12-21, Phase 16 decision 4: "stinking green ichor", not pale sap)
  man_of_leng: S('red'), cat_from_saturn: S('black'), wamp: S('red'), gnorri: S('ichor'), serpent_man: S('red'),
  kn_yan_dweller: S('red'), ym_bhi: S('dark'), gyaa_yothn: S('red'), reanimated_corpse: S('dark'),
  martense_degenerate: S('red'), exham_troglodyte: S('red'), rat_swarm: ['none', 'red'], winged_hybrid: S('black'),
  moon_bog_wraith: NONE, being_of_ib: S('ichor'), nameless_city_reptile: S('red'), hybrid_mummy: C('dust'),
  venusian_man_lizard: S('red'), beast_in_the_cave: S('red'), child_of_yig: ['none', 'red'], albino_penguin: S('red'),
  gnoph_keh: S('red'),
  // the greater
  mi_go: S('pale'), elder_thing: S('ichor'), shoggoth: P('black'), star_spawn: S('ichor'), yithian: S('green'),
  flying_polyp: P('black'), gug: S('red'), dhole: P('pale'), shantak: S('dark'), formless_spawn: P('black'),
  yekubian: S('ichor'), being_from_beyond: P('pale'), thousand_young: P('black'),
  // the named
  colour_out_of_space: NONE, wilbur_whateley: S('yellow'), dunwich_horror: P('tar'), keziah_mason: S('red'),
  brown_jenkin: S('red'), black_man: NONE, joseph_curwen: C('dust'), simon_orne: S('red'), edward_hutchinson: S('red'),
  curwen_pit_thing: P('dark'), ephraim_waite: S('red'), haunter_of_the_dark: NONE, whisperer: S('pale'),
  the_hound: S('dark'), the_unnamable: P('black'), shunned_house_entity: P('pale'), lilith: S('dark'),
  zann_window_thing: NONE, voice_in_the_tomb: NONE, high_priest: S('pale'), colossus_pyramids: S('dark'),
  martins_beach_horror: S('ichor'), dr_munoz: P('dark'), charles_le_sorcier: S('red'), medusa_gorgon: S('dark'),
  hypnos: C('dust'), the_outsider: S('dark'), terrible_old_man: S('red'), zkauba: S('pale'),
  // the great old ones
  cthulhu: P('ichor'), father_dagon: S('ichor'), mother_hydra: S('ichor'), hastur: P('black'), tsathoggua: P('black'),
  ghatanothoa: S('dark'), rhan_tegoth: S('dark'), yig: S('red'), bokrug: S('ichor'), nug: P('black'), yeb: P('black'),
  great_ones: C('dust'),
  // the outer gods: what is not of matter does not bleed; the Black Goat is all flesh
  azathoth: NONE, daemon_pipers: NONE, other_gods: NONE, yog_sothoth: NONE, umr_at_tawil: NONE, ancient_ones: NONE,
  shub_niggurath: P('black'), nyarlathotep: NONE,
  // allies, should a blow ever take one
  nodens: NONE, tritons: S('ichor'), cats_of_ulthar: S('red'), pickman: S('dark'), nasht_kaman_thah: NONE,
  algol_light_being: NONE, yithian_archivist: S('green'),
};

/** What is cut from these is not done with: it falls limp, draws itself back over the ground to them, so many metres a second, and goes only
 * once it is wound up where they lie (render/models/modelLimp.ts; At the Mountains of Madness: "able to undergo transformations and
 * reintegrations"; 2026-12-22, Phase 17a). The picture alone. */
export const CREEPS: Readonly<Record<string, number>> = { star_spawn: 1.5 };

/** A creature's gore by its sprite key (`id` or `id#variant`): a variant comes apart as its kind does. */
export function goreOf(key: string): Gore {
  return GORE[assetOwner(key.split('#')[0])] ?? NONE;
}

/** Whether a blade takes anything off it. */
export function comesApart(key: string): boolean {
  const [breaks] = goreOf(key);
  return breaks === 'sever' || breaks === 'split' || breaks === 'chip';
}

/** How a wound bleeds after the blow (docs/IMPACT.md §3; render/models/modelBleed.ts): it follows the body, and grows weaker. */
export const BLEED = {
  runs: 7, // seconds in which its blood runs down the skin to its longest thread
  beat: 1.45, // of the heart a second: what is cut deep spurts by it
  pumps: 3.2, // seconds the heart still pumps after the killing blow...
  spurt: [1.0, 2.9] as const, // m/s it is driven out at, at the last and at the first
  pulse: 0.42, // the share of a beat for which it is
  jet: 0.026, // seconds from one rope of that jet to the next
  drips: 11, // seconds a wound drips for
  every: [0.12, 1.1] as const, // seconds between its drops, at first and at the last
  deep: 0.62, // how bad a wound (0..1, by the blow) spurts on the living; a mortal one always does
  exit: 1.9, // the hole a round leaves by, times the one it went in by
  through: 1.4, // metres across a body's part beyond which a round stays in it
} as const;

/** What a blow throws out of a body (docs/IMPACT.md §3; render/woundBurst.ts): `n` strands and drops at least and at most, by its weight; `speed` m/s; how much of that goes `along` the blow and
 * how much `out` of the wound; `fan` radians it is spread in the plane those two make, and `wide` out of it; `up` m/s more; the share drawn out in `ropes`; the length of the wound it leaves `from`, metres; the
 * seconds it `lasts`; its breath of `mist`; the torn `bits` to its matter's own (1: as many); and what it is in the first moment, before it is strands: `torn`, a 'sheet' that goes one way or a 'burst' that goes every way
 * (render/bloodSheets.ts), so many (`of`) and so large (`size`, metres) by its weight, which itself goes on at `goes` m/s. */
export const BURST = {
  cut: { n: [34, 84], speed: [1.3, 6.6], along: 0.85, out: 0.4, fan: 0.55, wide: 0.2, up: [0.2, 1.7], ropes: 0.42, from: 0.24, lasts: 0.09, mist: 3, bits: 0.7, torn: { as: 'sheet', of: [1, 2.4], size: [0.4, 0.85], goes: 1.2 } }, // a sheet flung on along the blade's path
  crush: { n: [20, 52], speed: [0.8, 4.8], along: 0.3, out: 0.55, fan: 1.15, wide: 0.9, up: [0.4, 2], ropes: 0.25, from: 0.1, lasts: 0.04, mist: 4, bits: 1, torn: { as: 'burst', of: [1, 1.6], size: [0.34, 0.75], goes: 0.6 } }, // it bursts, all about
  stab: { n: [14, 32], speed: [0.7, 3.8], along: -0.3, out: 1, fan: 0.3, wide: 0.3, up: [0.1, 1], ropes: 0.5, from: 0.03, lasts: 0.16, mist: 2, bits: 0.3, torn: { as: 'sheet', of: [1, 1.4], size: [0.24, 0.45], goes: 0.8 } }, // drawn back after the point
  shot: { n: [10, 20], speed: [1, 4.2], along: -0.6, out: 0.9, fan: 0.45, wide: 0.45, up: [0, 0.9], ropes: 0.1, from: 0.02, lasts: 0.02, mist: 3, bits: 0.3, torn: { as: 'burst', of: [1, 1], size: [0.16, 0.3], goes: 0.5 } }, // the little a round spits back
  exit: { n: [40, 72], speed: [2.4, 9], along: 1, out: 0.1, fan: 0.34, wide: 0.34, up: [0, 1.2], ropes: 0.3, from: 0.04, lasts: 0.05, mist: 5, bits: 1.4, torn: { as: 'sheet', of: [2, 2.6], size: [0.5, 0.95], goes: 1.8 } }, // and what it drives out before it
  stump: { n: [14, 34], speed: [0.7, 3.4], along: 0.45, out: 0.8, fan: 0.5, wide: 0.45, up: [0, 0.8], ropes: 0.6, from: 0.04, lasts: 0.24, mist: 2, bits: 0.4, torn: { as: 'burst', of: [1, 1], size: [0.16, 0.34], goes: 0.7 } }, // the first gush of a limb cut through, out of the cut itself
} as const;
export type BurstHow = keyof typeof BURST;
export const BURSTS = {
  kill: 1.5, // so many times as much with the blow that kills
  spent: 0.45, // and of a body that has long been dead
  tall: [0.45, 5] as const, // times a man's height between which a body's own tells
  rope: { size: [0.02, 0.038], stretch: [0.8, 1.5] } as const, // metres across its head; how far its speed draws it out (render/particles.ts `stretch`)
  drop: { size: [0.012, 0.028], stretch: [0.35, 0.7] } as const,
  torn: { life: [0.27, 0.4], long: 0.32, drag: 1.6, falls: 2.6, opens: [0.14, 0.7] } as const, // seconds of the first splash of it; a sheet's length, so many times its breadth more than one; what the air takes of its speed a second, and m/s² it sinks; how far into its pictures it is when it is first seen, and how it goes on through them: it is torn open at once, and hangs in drops the longest
  bright: 1.15, // blood in the air is thinner than what lies in a pool, and the light goes through it: so much brighter
  holds: 0.8, // and how far a strong light is held back on it: blood stays dark by a full moon, where all about it is pale (light / (1 + this x light))
  wet: 0.16, // and what its wet gives back of the light where it is dark (the sea's ichor, a night-gaunt's oil): without that it is a hole in the picture
  mist: { size: [0.06, 0.11], grow: 2.2, life: [0.1, 0.2], alpha: 0.36, dark: 0.7, speed: 0.4 } as const, // (a breath of it, darker than the drops: a pale one is smoke)
  through: 0.5, // of a blow that takes a limb off so much flies on along the blade: the rest comes out of the stump
  marks: { rope: [0.1, 0.28], drop: [0.03, 0.08], every: 0.8, main: [0.45, 1.4] } as const, // metres across what each leaves where it falls, the share of the small ones that leave any, and the one splash of it all
  water: { life: 5, wider: 1.8 } as const, // on water it spreads, and is gone in so many seconds
  bits: { // what is torn off with it: how many, how large (metres), how much of the blood's colour is on them
    flesh: { n: [2, 6], size: [0.02, 0.045], wet: 0.6 },
    hide: { n: [3, 8], size: [0.022, 0.05], wet: 0.3 },
    wet: { n: [3, 8], size: [0.02, 0.045], wet: 0.4 },
    bone: { n: [5, 13], size: [0.016, 0.042], wet: 0.12 },
    chitin: { n: [6, 15], size: [0.02, 0.055], wet: 0.15 },
    dry: { n: [7, 18], size: [0.016, 0.05], wet: 0 },
    slime: { n: [3, 7], size: [0.035, 0.08], wet: 0.8 },
  } as const,
  dust: { share: 0.6, size: [0.05, 0.15], grow: 2.7, life: [0.4, 1], alpha: 0.24, dark: 0.6 } as const, // what is dry gives so many puffs of itself to a drop: small, thin and no paler than it is (a few large pale ones are balls of wool)
} as const;

/** What a heavy kill tears out (docs/IMPACT.md §3; render/physics/gobbets.ts): lumps of flesh and splinters of bone, which fall, lie and are kicked about. */
export const GOBBETS = {
  most: 120, // lying at once; the oldest go first
  count: { heavy: 11, light: 4, shot: 6 }, // for a man-sized body, the most a killing blow tears out
  bone: 0.2, // the share of them that is bone
  size: [0.011, 0.032] as const, // metres (half), a lump
  splinter: [0.8, 1.5] as const, // a splinter's half-length, so many times its size
  shot: 0.6, // ...and so many times that where a round tore it out
  bloody: { meat: 0.5, pale: 0.4, bone: 0.35 }, // how far the blood it lies in has dyed the meat of it, its paler strings and its bone (data/stumpTuning.ts CUTAWAY)
  holds: 0.45, // how far a strong light is held back on it, as on the blood about it
  speed: [0.9, 2.6] as const, // m/s they leave at, the way the blow went
  up: [0.4, 1.7] as const,
  lie: 38, // seconds
  going: 3, // ...and these in which they shrink away
  smear: 0.17, // metres across what one leaves where it lands
} as const;

export const GORE_FX = {
  hold: 0.06, // the share of the death move before the cut parts (the blow's own beat)
  land: 0.62, // the share by which the piece has come to rest
  dissolveFrom: 0.72, // and from which what is left goes as its matter does (crumble, melt...)
  pad: 1.7, // the piece's billboard is this much larger than the body's, so it turns without its corners cut
  speed: [2.2, 3.6], // m/s the severed piece is thrown at, away from the blade, for a man's size
  lift: [2.2, 3.4], // m/s up
  splitSlide: 0.55, // a torn lump slides, it is not thrown: this share of the speed, little lift
  chipDrop: 0.3, // a broken chunk drops off: this share
  turns: [0.22, 0.32], // turns a severed piece spins through before it lies
  jag: { sever: 0.012, split: 0.09, chip: 0.06 }, // how ragged the line is, a share of the frame
  rim: 1.6, // texels of the wet (or dusty) edge along the cut
  pools: 4096, // the most pools and spatters lying at once (the oldest go first; 2026-12-28: 640, and now every drop leaves its own)
  grain: 0.0125, // metres to a texel of blood on the ground or a wall
  poolLife: 75, // seconds a pool lies before it has dried away
  poolGrow: 2.2, // seconds a body's pool takes to spread
  poolSize: [0.8, 1.7], // metres across a man's pool, the least and the most (a body's size scales it)
  spatterLife: 40,
  walls: 2.6, // metres past the wound at which a wall still takes what flew
  wallSize: [0.55, 1.35], // metres across what it leaves there
  cast: [6, 11], // drops a blade throws off its end as it leaves the wound, for a light blow and a heavy one
  gush: 0.7, // seconds the cut spurts from the stump
  gushes: 3, // strands of it at a time
} as const;

/** Blood he has stood in, carried on under his boots (2026-12-28; render/bloodSteps.ts). */
export const BLOOD_STEPS = {
  least: 0.35, // metres across: what is smaller does not wet a sole
  wet: 0.6, // the share of its life in which a pool is wet enough to be carried on
  keeps: 0.78, // of what a sole took up it keeps so much from one print to the next
  gone: 0.12, // and with less than this it leaves nothing
  dries: 25, // seconds in which it dries on the sole
  size: 0.4, // metres from heel to toe (as his print in the snow is: data/bodyTuning.ts STEPS.length)
  life: 60, // seconds a print lies there
} as const;
