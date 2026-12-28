/**
 * How a drawn creature comes and goes and wears its wounds (round 83; render/creatureFx.ts,
 * shaders/spriteFx.ts). Nothing in the recorded art is changed: its own texels are taken away, in an
 * order and a style, and a wound is a dark wet patch laid over the pixels it falls on. Data only.
 */

import type { EntityDef } from './schema';

/** The styles the sprite shader knows, by the number it is told (shaders/spriteFx.ts reads them as `style`). */
export const FX_STYLE = { none: 0, crumble: 1, burn: 2, melt: 3, shatter: 4, rise: 5 } as const;
export type FxStyle = keyof typeof FX_STYLE;

/** What a death is by the matter of the body: the sea's and the flesh's melt into ichor, bone, stone and sand fall as dust, soot and rust burn away, and what is not of this world goes into the starlight. */
const BY_PALETTE: Readonly<Record<string, FxStyle>> = {
  sea: 'melt', ichor: 'melt', rubber: 'melt', flesh: 'melt', fungus: 'melt', mold: 'melt',
  bone: 'crumble', pallid: 'crumble', sand: 'crumble', stone: 'crumble',
  charcoal: 'burn', rust: 'burn',
};

/** Whose going is the tale's and not their matter's: the pillar of flame takes its two priests, white wool and all (2026-12-24, Phase 21c). None in the demo, which has neither. */
const BY_ID: Readonly<Record<string, FxStyle>> = __DEMO__ ? {} : { nasht_kaman_thah: 'burn' };

export function deathStyle(def: Pick<EntityDef, 'tier' | 'sprite' | 'assembly'> & { id?: string }): FxStyle {
  if (def.id && BY_ID[def.id]) return BY_ID[def.id];
  if (def.tier === 'great_old_one' || def.tier === 'outer_god') return 'shatter';
  if (def.sprite?.silhouette === 'spectre' || def.sprite?.outside) return 'shatter';
  return BY_PALETTE[def.sprite?.palette ?? def.assembly?.palette ?? 'flesh'] ?? 'crumble';
}

export const CREATURE_FX = {
  deathHold: 0.08, // the share of the death move the body keeps whole (the blow's last frame) before it begins to go
  emerge: 0.9, // seconds an ambusher or a burrower takes to rise out of the ground it lay hidden under
  swap: 0.75, // seconds a creature takes to form again as its other self (the eldritch variant of a failing mind)
  woundMetres: 0.55, // how far about the wound the flash of a blow reaches
  woundSeconds: 0.35, // how long a blow's local flash is held (the whole body takes a fifth of it besides: FEEDBACK.flashLevel)
  stains: 5, // the most dark patches a body shows of its wounds, all at no health: they come as it is hurt
  stainFrom: 0.12, // the share of health lost before the first shows
} as const;

/** How much of a dying body has gone, `t` (0..1) through its death move: what the shader eats it by, and what a fire on it comes down with (render/bodyFire.ts). */
export function dissolved(t: number): number {
  const k = Math.min(1, Math.max(0, (t - CREATURE_FX.deathHold) / (0.97 - CREATURE_FX.deathHold)));
  return k * k * (3 - 2 * k);
}

/**
 * A failing mind's small slips of a real creature (round 83: shaders/sprite.ts `mindSlip`; 2026-12-02, a body drawn as its model too:
 * shaders/skin.ts), by the mind's hold on what it sees (render/fx.ts `mind`): bands of its height slide aside a texel or two of the art it
 * was drawn in now and then, whole texels, never more, each body to its own beat. What was never there slips otherwise (the phantom's).
 */
export const MIND_SLIP = {
  bands: 8, // across its height
  beat: [1.2, 2.4] as readonly [number, number], // beats a second: this, and this much more at the mind's last
  chance: 0.14, // the share of its bands that slip on a beat, at the mind's last
  spread: [2, 3] as readonly [number, number], // texels a slip is drawn over, either way: this, and this much more at the mind's last...
  most: 2, // ...and never more than this
  cell: 64, // texels across a drawn creature's square picture (public/creatures/reviewed: a standard enemy's 64 x 64), whose texel a model's slip steps by
} as const;

/** A soft body's own quiver (shaders/skin.ts `skinMorph`): its first morph run on by a ripple that never stops, so it is never still ("flabbily quivered"), over whatever its clip weighs. */
/** A morph that darkens the skin it moves (a model's morph with a `shade`: render/models/modelMorphs.ts morphShades, shaders/skin.ts
 * SKIN_SHADE): what its colour is taken toward at its fullest, a share of each channel. A dull dark brown, a dead skin going dark,
 * never an anomaly hue. */
export const MORPH_SHADE = { to: [0.34, 0.3, 0.27] as const };

export const SOFT_QUIVER = {
  size: 0.45, // of the quiver morph at its crest (its 4 cm), laid over the clip's weight
  rate: 4.4, // radians a second: about two-thirds of a quiver a second
  wave: 6.0, // radians a metre across it: the ripple runs over its skin, not all of it at once
} as const;

/**
 * How a model the night would swallow far off still reads (2026-12-04, the author on Phase 3's proof: the rats "a low dark patch past
 * about 8 m" under the moon, the Being "can't be seen at 25 m, where the sprite's glow still shows"), by its asset (the roster id): from
 * `from` to `to` metres the eye takes what a body gives at a distance rather than close. Close, nothing changes. Picture only
 * (shaders/skin.ts `uFarRead`, render/models/modelViews.ts `eyes`).
 */
export interface FarRead {
  from: number; to: number; // metres over which it takes hold
  sheen: number; // the light on it caught along its back and its edges, as a coat's pale tips catch the moon: a share of that light laid over
  glow: number; // its lit points' light blurred over the body they lie in, as the eye blurs points of light far off: a share of `halos.rgb`
  marks: number; // metres out to which its lit texels and the halos at its lights keep their light (in place of LIGHT.eyes' 22; 0: those)
  halos?: { prefix: string; rgb: readonly [number, number, number]; size: number }; // the anchors that wear a halo (`eye` for eyes), its colour, metres across: as wide and as bright as the anchor's bone stands (a flame not lit has none)
}
export const FAR_READ: Readonly<Record<string, FarRead>> = {
  rat_swarm: { from: 4, to: 12, sheen: 1.15, glow: 0, marks: 0 }, // the grey-tipped backs (2026-12-04: the frames' red eyes are gone, lit of nothing in the tale)
  being_from_beyond: { from: 7, to: 20, sheen: 0.6, glow: 0, marks: 0 }, // its wet skin catching the light (2026-12-04: its lit motes and the drops at its threads' ends are gone: the tale gives it no light)
  high_priest_eldritch: { from: 10, to: 22, sheen: 0, glow: 0, marks: 40, halos: { prefix: 'flame', rgb: [1, 0.62, 0.24], size: 0.16 } }, // the merchant's "small clay lamp", lit in its last phase: the flame's own light about it, and none until it burns (2026-12-22, Phase 16c)
  great_ones: { from: 10, to: 22, sheen: 0, glow: 0, marks: 40, halos: { prefix: 'glow', rgb: [1, 0.5, 0.22], size: 0.2 } }, // "that face that the sunset lit with fire": its eyes, alight for its glance alone (2026-12-22, Phase 16d)
  umr_at_tawil: { from: 12, to: 26, sheen: 0, glow: 0, marks: 48, halos: { prefix: 'gleam', rgb: [0.8, 0.875, 0.965], size: 0.8 } }, // the light in his sphere, of the colour and the brightness it has that moment (render/models/modelGleam.ts), and none until it wakes or strikes (2026-12-24, Phase 19c)
};

/**
 * How many times over a model takes the night's own sky and moon in the deepest of the open world's night, less as it is less deep
 * (render/nightRead.ts), for a body no lantern reaches (2026-12-23, Cthulhu; the author had said of Azathoth, thirty metres high and
 * beyond the lantern: "barely visible and just grey/shaded"). The open world's night is dark by the author's wish (tuning.ts NIGHT_DARK)
 * and stays so, his court with it: only his wet hide takes more of the light there is, so the moon still shapes him and the realm still
 * colours him. He has no light of his own: his tale gives him none.
 */
export const NIGHT_READ: Readonly<Record<string, readonly [sky: number, moon: number]>> = __DEMO__ ? {} : { cthulhu: [8, 4.5], star_spawn: [4, 2.5], shub_niggurath: [6, 3.5], azathoth: [4, 2.5], nyarlathotep_eldritch: [8, 4.5] }; // (his spawn, of his own hide, beside him: black lumps at his feet else; the last two in their own dark colours, 2026-12-24; none in the demo, which has none of them)

/**
 * By model: the share of its realm's colour its model takes, against what any other body takes (render/models/modelViews.ts; the
 * tone itself is render/spriteTone.ts toneOf). A grey body otherwise takes half the realm's colour as its own. The Dunwich Horror
 * (2026-12-13): "all grey, with kinder blue or purple rings", where by moon the night's blue filled its grey and it read blue.
 * A body in its generator's own pictures (2026-12-27; render/models/modelSheet.ts) keeps those colours by any realm's moon, `PICTURE_TONE_SHARE`, unless it is named here.
 */
export const PICTURE_TONE_SHARE = 0.2;

/**
 * And how such a body takes the light (2026-12-27). The baked pages had been held dark, and what FX.spriteVivid adds on the way to the screen (more
 * colour, and more light again in the high lights) was set for them; the generator's pictures come as bright as they were made, highlights and all, and by a
 * full moon a pale head burnt out to white. So they are given less colour, and from `shoulder` (of white) up their light comes on ever more softly, as the
 * investigator's does (PLAYER_SHOULDER): the brightest side keeps its shape and its colour. (2026-12-28: the light in their high lights had been left out
 * altogether and the shoulder begun at 0.55, and by lantern a pale thing's face was a tenth to a fifth duller than its old one's.) `lift`: the most their
 * colour is raised where a realm's tone is laid on them (render/spriteTone.ts BOOST_MOST: 2.5 for the dull forms of the older art, the more the greyer
 * they are): not at all, for a faint tint the generator put into a grey fur came out cobalt.
 */
export const PICTURE_LIGHT = { vivid: [1.1, 0.24] as readonly [colour: number, light: number], shoulder: 0.66, lift: 1 };
export const MODEL_TONE_SHARE: Readonly<Record<string, number>> = __DEMO__ ? {} : {
  dunwich_horror: 0.1, // (none in the demo, which has no Horror; 0.3 until 2026-12-24: so near a pure grey, the lift a dull body is given made its faint rings and its half face vivid)
  albino_penguin: 0.22, // bone-white albino plumage: stays pale grey-white under the moon instead of turning bright blue (2026-12-16, Phase 13a)
  gnoph_keh: 0.24, // weathered hoar-grey / dirty off-white polar fur: reads hoar-grey rather than bright blue under the moon (2026-12-16, Phase 13a)
  shoggoth: 0.16, // wet obsidian-black iridescent protoplasm & greenish eye-pustules: keeps dark oil sheen by moon without washing purple (2026-12-17, Phase 13b)
  nameless_city_reptile: 0.26, // ochre-sand scales and decayed cream-and-plum priestly linen: stays warm sand by moon without turning slate-blue (2026-12-17, Phase 14a)
  hybrid_mummy: 0.25, // tea-stained dirty linen bandages & charcoal crocodile hide: keeps dry desert ochre under moonlight (2026-12-17, Phase 14a)
  yithian: 0.24, // iridescent cream-olive ribbed cone, crimson trumpets, matte yellow globe: keeps warm organic tones under moonlight (2026-12-17, Phase 14a)
  flying_polyp: 0.22, // smoked charcoal-violet half-polypous flesh & pale suction rims: keeps bruised indigo under moonlight without washing bright blue (2026-12-17, Phase 14b)
  colossus_pyramids: 0.25, // weathered desert sandstone and filthy yellow-tan Sphinx hair: keeps warm tomb ochre under moonlight (2026-12-17, Phase 14b)
  serpent_man: 0.14, // old olive scales and a pale belly: stays olive by moon rather than washing lavender-grey (2026-12-18, Phase 15a; 0.24 until the same day: still greyed by moon)
  deep_one_eldritch: 0.2, // "their predominant colour was a greyish-green ... though they had white bellies": stays so by moon rather than going slate and lavender (2026-12-24)
  serpent_man_eldritch: 0.14, // the standing body's own scales and share, so that the two are one kind by any moon (2026-12-24)
  beast_in_the_cave: 0.2, // snow-white skin and colder white hair: stays a dead white by moon rather than glowing blue (2026-12-18, Phase 15b)
  child_of_yig: 0.24, // tan and brown blotched scales, the pale belly: stays a warm snake brown by moon rather than grey-purple (2026-12-18, Phase 15b)
  ghast: 0.2, // pale dead-grey hide on dark hooves: stays a dead grey by moon rather than glowing blue-white (2026-12-21, Phase 16a)
  moon_beast: 0.2, // greyish-white slippery hide, pink feelers: stays the tale's greyish white by moon rather than powder blue (2026-12-22, Phase 16b)
  shantak: 0.2, // slate-black scales and near-black webs under white rime: by moon it washed to violet all over (2026-12-21, Phase 16b)
  dhole: 0.2, // bleached grey-white, wet: a dead white by moon rather than glowing blue (2026-12-21, Phase 16b)
  being_of_ib: 0.2, // lake-green flesh, red lips and a gold platter: stays green by moon rather than greying to lilac (2026-12-21, Phase 16b)
  gnorri: 0.2, // sea-green hide and a bone-pale face: stays green by moon rather than greying to lilac (2026-12-22, Phase 16b)
  gug: 0.2, // coarse black-brown fur, yellow fangs and pink eyes: stays a dark fur by moon rather than washing violet (2026-12-22, Phase 16b)
  wamp: 0.2, // earth-brown hide and orange-brown webs: stays brown by moon, as the zoog (2026-12-21, Phase 16b)
  venusian_man_lizard: 0.08, // frog-green hide and a yellow-green belly: by moon it washed to a grey white (2026-12-22, Phase 18a)
  yekubian: 0.2, // pale grey rings, a purple-rimmed disc and crimson spikes: the share of most pale bodies (three were tried by moon and differed little; 2026-12-22, Phase 18a)
  rhan_tegoth: 0.2, // a dark wet brown hide, black claws and striped locks: stays brown-black by moon rather than greying to lavender (2026-12-22, Phase 18b)
  hastur: 0.2, // a dull old yellow going brown and black: stays yellow by moon rather than greying (2026-12-23, Phase 18c)
  zkauba: 0.2, // near-black cloth, candle-yellow wax and off-white mittens: each keeps its own colour by moon (2026-12-23, Phase 19a)
  zkauba_eldritch: 0.2, // a grey wrinkled hide and black claws: stays grey by moon rather than turning blue (2026-12-23, Phase 19a)
  zann_window_thing: 0.2, // weathered oak, violet-grey rags, yellowed sheets and a red-brown viol: each keeps its own colour by moon (2026-12-24, Phase 19b)
  umr_at_tawil: 0.2, // "some neutral-coloured fabric": a grey that is no colour, whatever the realm is (2026-12-24, Phase 19c)
  hypnos: 0.2, // a pale face and paler hands on black: by moon the realm's colour turned them turquoise (2026-12-22, Phase 16c)
  bokrug: 0.2, // sea-green stone, then a wet green hide: by moon the idol of Ib greyed to a pale lilac (2026-12-22, Phase 16d)
  great_ones: 0.2, // a warm pale stone skin, an ochre sash, old gold and a dusk-violet hem: each keeps its own colour by moon (2026-12-22, Phase 16d)
  pickman: 0.1, // olive going to grey-green, with the mould on it: at 0.2 the moon still made him a grey-white thing (2026-12-24, Phase 21b)
  cats_of_ulthar: 0.2, // a brown tabby with a pale chin: brown by moon, not violet (2026-12-24, Phase 21b)
  tritons: 0.2, // warm brown skin, a blue tail pearl down its front, a cream and rose shell: each keeps its own colour by moon (2026-12-24, Phase 21a)
  nodens: 0.2, // grey sea-worn flesh, a bone beard, a pearl shell and slate dolphins: grey by moon rather than violet (2026-12-24, Phase 21a)
  nasht_kaman_thah: 0.2, // undyed cream wool, walnut wool, brown skin and brick-red leather: each keeps its own colour by moon (2026-12-24, Phase 21c)
  yithian_archivist: 0.24, // the Yithian's own hide and globe, brown bags and a grey case: read as his race's by moon, and the bags stay brown (2026-12-24, Phase 21d)
  zoog: 0.2, // slick dark brown hide and amber eyes: stays brown by moon rather than sinking to black-violet beside its rust sprite (2026-12-21, Phase 16a)
  star_spawn: 0.24, // grey-green octopus skin, cream undersides: stays a wet green by moon rather than washing blue (2026-12-22, Phase 17a)
  ghatanothoa: 0.2, // slate-grey wrinkled hide, plum in the folds, mauve at the tentacles' ends: stays a dead slate and plum by moon rather than washing violet all over (2026-12-22, Phase 17b)
  cthulhu: 0.2, // a grey-green wet hide, bone-pale barnacles, olive weed: stays green by moon rather than washing violet (2026-12-23, Phase 17c)
  ancient_ones: 0.2, // old bone-grey cloth on a green-black stone: by a lantern its cloth burnt out white, and by moon it washed blue (2026-12-24, Phase 20c)
  daemon_pipers: 0.2, // grey-rose flesh, never of one colour for long: keeps its own by moon (2026-12-24, Phase 20c)
  shub_niggurath: 0.2, // black-brown matted hair and grey hide: it went slate by moon (2026-12-24, in its own colours)
  other_gods: 0.2, // a wet near-black: it went teal by moon and violet by a lantern (2026-12-24, in its own colours)
  azathoth: 0.2, // a black that is no colour, whatever stands behind it (2026-12-24, Phase 20d)
  nyarlathotep: 0.2, // near-white linen, swart skin and old gold: each keeps its own by moon (2026-12-24, Phase 20e)
  nyarlathotep_eldritch: 0.2, // the same linen gone grey and wet, and dark hands (2026-12-24, Phase 20e)
};

/**
 * By creature drawn as its model: the arm of its own that comes up out of its marked ground (a mark with the look `tentacle`, data/moves.ts:
 * render/models/modelRisen.ts), in place of the deep's dark tentacle (render/strikeTentacles.ts). The star-spawn (2026-12-22): one arm
 * thins and pours down between the stones, so what comes up under you is that arm, thinned; it is gone again before the arm is drawn out
 * of the paving at its body (`spawn_reach`, tools/creatures/creatures/star_spawn_blows.py). Ghatanothoa (2026-12-22): from half its life it
 * carries the front four of its tentacles down through the floor, and `ghatan_rise` rams them deeper: two of them come up, one to a mark.
 * Cthulhu (2026-12-23): he rams both claws down through the court, and it is "his hordes, hidden in green slimy vaults" under it that answer: a star-spawn's
 * arms break the stones all round each mark, and close on whoever stands there.
 */
export interface RisenArm {
  parts: readonly string[]; // the model's parts that come up, each while the ones before it are up; the tip of each the anchor `<part>_tip`
  tall: number; // metres of it above the stones at its height
  thin: number; // its thickness and its length against its own
  life: readonly [up: number, held: number, down: number]; // seconds
  beside: number; // metres from the spot's middle that it breaks the stones, and that its coil closes to
  open: number; // metres its curve is wide of, as it comes up
  of?: string; // the creature whose arms they are, if not its own: in that one's skin, at that one's size
  many?: number; // how many come up to one mark, evenly round it (1)...
  after?: number; // ...each so many seconds after the one before it
}
export const RISEN_ARMS: Readonly<Record<string, RisenArm>> = __DEMO__ ? {} : {
  star_spawn: { parts: ['armL'], tall: 2.4, thin: 0.72, life: [0.09, 0.31, 0.13], beside: 0.62, open: 2.4 },
  ghatanothoa: { parts: ['rootL2', 'rootR2'], tall: 6.6, thin: 0.92, life: [0.26, 0.5, 0.35], beside: 1.6, open: 6 }, // (its right one is 7.64 m long: thinned, 7.03, so that its root stays under the stones)
  cthulhu: { parts: ['armL', 'armR'], tall: 3.3, thin: 0.98, life: [0.2, 0.55, 0.35], beside: 2.7, open: 4.6, of: 'star_spawn', many: 6, after: 0.035 }, // (the mark is a little wider than one star-spawn with its arms spread)
};

/**
 * By model: how much of an eldritch form's cold rim lies on it (shaders/skin.ts `uModelRim`; 1 where it is not named). The High Priest's
 * second body (2026-12-22): its hide is the tale's "greyish-white", which the rim's violet turned to lavender, and it comes out of the
 * first one's silk in mid-fight, so what both of them wear and bare must not change colour on that frame.
 */
export const MODEL_RIM: Readonly<Record<string, number>> = __DEMO__ ? {} : { high_priest_eldritch: 0, zkauba_eldritch: 0, nyarlathotep_eldritch: 0 }; // (none in the demo, which has no such priest; Zkauba comes out of his coat, and the Crawling Chaos out of the Pharaoh's linen, in mid-fight in the same way: 2026-12-23, 2026-12-24)

/**
 * By model: how far a body's edge goes to smoke (shaders/skin.ts `uSmoke`): where its skin turns from the eye it is torn away in
 * streaming tatters, the more in the lantern's light. The Haunter (2026-12-07): "a great spreading blur of denser blackness ...
 * something like a formless cloud of smoke", and light is what it cannot bear. The shader (shaders/skin.ts, `uSmoke`) tears a texel away the more
 * the body turns from the eye there and the further its mean colour is past 0.06 to 0.10 (his body is painted near black, and only the smoke at its rim
 * lighter), but never one that is a tenth or more lit of itself. So what is pale on him and must stay whole has to be marked lit a little more than that by
 * his painter: `HELD`, 0.135 (tools/creatures/creatures/haunter_of_the_dark_paint.py).
 */
export const SMOKE_EDGE: Readonly<Record<string, number>> = __DEMO__ ? {} : { haunter_of_the_dark: 0.55 }; // (none in the demo, which has no Haunter)

/**
 * By form: the colour (0..1) of a model's eyes in the dark, where its tale gives them a colour its painted frames do not (2026-12-04, the
 * author: "don't invent anything"), in place of REVIEWED_GLINTS' (measured off the frames); `null`: none. The glint itself is the game's.
 */
export const MODEL_EYES: Readonly<Record<string, readonly [r: number, g: number, b: number] | null>> = {
  ghoul: [0.72, 0.15, 0.09], // "glaring red eyes", "bloodshot eyes" ("Pickman's Model"), where its frames have small pale ones
  'ghoul#eldritch': [0.72, 0.15, 0.09], // its own two are a ghoul's still; the green is in the third and in its growths (2026-12-28)
  charles_le_sorcier: null, // "twin caves of abysmal blackness" ("The Alchemist"): no light in them, where his frames have magenta ones in a hood
  black_man: null, // "no trace of expression on his small, regular features" ("The Dreams in the Witch House"): nothing lit in them, where his frames have violet eyes in a hood (2026-12-05)
  ...(__DEMO__ ? {} : {
    albino_penguin: null, // "atrophied their eyes to mere useless slits" ("At the Mountains of Madness"): no eyeballs and no glow (2026-12-16, Phase 13a)
    martense_degenerate: [0.42, 0.42, 0.39], // "one eye was blue, the other brown" ("The Lurking Fear"): a pale catch of the light that lets each be its colour, where its frames' amber hid both (2026-12-28)
    medusa_gorgon: null, // "large and very dark" ("Medusa's Coil"): nothing lit in them, where her frames have a pale rose light (2026-12-28)
    gnoph_keh: null, // deep-set animal eyes under matted polar fur, no eye glow ("Polaris" / "The Horror in the Museum"; 2026-12-16, Phase 13a)
    nameless_city_reptile: null, // small slit-pupil amber reptile eyes under the horned brow, specular glint only, zero glow ("The Nameless City"; 2026-12-17, Phase 14a)
    hybrid_mummy: null, // sunken empty pitch-crusted mummy crocodile sockets, zero glow ("Under the Pyramids"; 2026-12-17, Phase 14a)
    yithian: null, // "three great dark eyes" — glossy obsidian-black irises without emissive glow ("The Shadow out of Time"; 2026-12-17, Phase 14a)
    flying_polyp: null, // "their senses did not include that of sight" — strictly eyeless half-polypous entity, zero glow (2026-12-17, Phase 14b)
    colossus_pyramids: null, // deep-set archaic subterranean Sphinx eyes with zero glow and zero halo ring ("Under the Pyramids"; 2026-12-17, Phase 14b)
    star_spawn: null, // octopus eyes, amber with a black bar: the tale gives them no light ("At the Mountains of Madness"; 2026-12-22, Phase 17a)
    ghatanothoa: null, // "octopus-eyed": three, dull yellow with a black bar; the tale gives them no light ("Out of the Aeons"; 2026-12-22, Phase 17b)
    'deep_one#eldritch': [0.76, 0.88, 0.64], // "prodigious bulging eyes that never closed" ("The Shadow over Innsmouth"): the tale gives them no colour, so the pale catch of a fish's eye, not its frames' green (2026-12-24)
    'serpent_man#eldritch': [1.0, 0.58, 0.12], // the amber its model's eyes are painted: the tale gives no colour, and its frames had no light in them (2026-12-24)
    cthulhu: null, // six, small and amber with a black bar; "shining eyes" are a swamp legend's, and where he is seen no light is told of ("The Call of Cthulhu"; 2026-12-23, Phase 17c)
  }),
};

/**
 * A body never seen whole (2026-12-06, the Unnamable: docs/CREATURE_REVIEWS.md "Decided (2026-12-06)" 7; render/models/modelShows.ts):
 * all of it that no clip shows is never more opaque than `shimmer` (the invisible stalker's shimmer in the air, as its picture has
 * it: render/creatureLook.ts), and a part comes and goes by no more than `ease` of the whole way a second.
 */
export const UNSEEN = { shimmer: 0.2, ease: 9 } as const;

/**
 * By model: the colour its parts change as it breathes (shaders/skin.ts `uBreath`). Wilbur Whateley (2026-12-13), from the tale:
 * "When the thing breathed, its tail and tentacles rhythmically changed color, as if from some circulatory cause normal to the
 * non-human side of its ancestry. In the tentacles this was observable as a deepening of the greenish tinge, whilst in the tail it
 * was manifest as a yellowish appearance which alternated with a sickly greyish-white in the spaces between the purple rings."
 */
export interface Breath {
  tinge: readonly string[]; // the parts whose greenish tinge deepens with each breath
  rings: readonly string[]; // the parts whose spaces between purple rings go yellowish, then greyish-white
  hertz: number; // breaths a second: his idle's (three in its 300 frames)
}
export const BREATH: Readonly<Record<string, Breath>> = __DEMO__ ? {} : { wilbur_whateley: { tinge: ['feelers'], rings: ['trunk'], hertz: 0.6 } }; // (none in the demo, which has no Wilbur)

/**
 * By model: parts of it whose colour is not certain (shaders/skin.ts `SKIN_SIGHT`): one of three as the eye goes round them, met in
 * patches and along no line. The Ancient Ones (2026-12-24, Phase 20c): "tall, uncertainly coloured mitres". Dull colours, each a tint
 * the part's own is multiplied by: none is an anomaly's hue, and none is lit.
 */
export interface Sight {
  parts: readonly string[];
  tints: readonly [Tint, Tint, Tint];
  patch: number; // patches to the metre
}
type Tint = readonly [r: number, g: number, b: number];
export const SIGHT: Readonly<Record<string, Sight>> = __DEMO__ ? {} : { // (none in the demo, which has none of them)
  ancient_ones: { parts: ['mitre'], tints: [[1.16, 0.96, 0.72], [0.74, 1.0, 0.94], [1.1, 0.8, 0.82]], patch: 3.2 }, // an old gold, a grey-green, a dead rose
};

/**
 * By model: parts of it of a cloth that splits the light that falls on it (shaders/prism.ts `SKIN_PRISM`), and how strongly. Nyarlathotep
 * (2026-12-24, Phase 20e): "gay with prismatic robes"; in his last form the same linen is grey and wet, and little of it is left.
 */
export const PRISM: Readonly<Record<string, { parts: readonly string[]; share: number }>> = __DEMO__ ? {} : { // (none in the demo, which has no Nyarlathotep)
  nyarlathotep: { parts: ['robe', 'skirt', 'curtain', 'sleeves'], share: 0.85 },
  nyarlathotep_eldritch: { parts: ['robe', 'skirt', 'cape', 'hood'], share: 0.1 },
};
