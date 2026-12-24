/**
 * What each caster's shot is (round 69: asked, "many boss and creature attacks exhibit repetitive designs and basic geometry, such
 * as conical projectiles, but should feature visually distinct aesthetics that align with each boss's thematic identity and lore").
 * Every bolt, fan and barrage was one of five solids (an octahedron, a tetrahedron, a sphere, a cone) picked from the caster's name;
 * now each creature that shoots throws a thing from its own tale, built in render/shotShapes*.ts, and the colours, the trail and the
 * burst stay the horror's (attackLook, attackSignatures). Data only: no Three.js.
 */

export const SHOT_FORMS = [
  // the fallbacks: a creature with no shot of its own
  'shard', 'glob',
  // the sea
  'fish', 'blast', 'bubbles', 'gout',
  // flesh, ichor, slime
  'ooze', 'eyeglob', 'viper', 'fang', 'venom', 'hand', 'pod', 'bone',
  // eyes and faces
  'eyeball', 'trilobe',
  // the cast and the conjured
  'globes', 'pentastar', 'helix', 'flare', 'crag',
  // things a sorcerer made or kept
  'page', 'flask', 'phial', 'urn', 'salts', 'chainlink', 'coin', 'cipherhook', 'cipherfork', 'ciphereye', 'brand',
  // what a standard enemy throws (2026-12-02, Phase 3: its own blows, data/foeMovesLesser.ts)
  'masonry', 'cranium', 'lantern', 'carrion', 'loam', 'ichor', 'ice', 'blister', 'sandstone', 'canopic', 'squall', 'lozenge', 'paving', 'splinter', 'fieldstone', 'javelin', 'muck', 'meander', 'flame', 'menhir', 'slime', 'nitre', 'blowdart', 'spark', 'glint',
  // shapes of the night
  'crescent', 'note', 'ripple', 'skirl', 'tone', 'ankh', 'poppy', 'sign', 'tablet',
] as const;
export type ShotForm = (typeof SHOT_FORMS)[number];

export interface ShotChoice {
  bolt?: ShotForm; // a bolt, a fan or a barrage
  lob?: ShotForm; // spit, which falls in an arc and spreads where it lands
  among?: readonly ShotForm[]; // its bolts are of several shapes, taken in turn as they are loosed (2026-12-23)
  moves?: Readonly<Record<string, ShotForm>>; // a blow that throws something else: by the move it was loosed in (2026-12-07)
  hues?: Readonly<Record<string, readonly [number, number, number]>>; // a blow whose light is its own colour, by move (display sRGB, 0..1; 2026-12-07); a beam's too (render/attackLook.ts `beamLook`, 2026-12-22)
}

const one = (f: ShotForm): ShotChoice => ({ bolt: f, lob: f });

/**
 * By roster id, with the tale it comes from.
 * A creature not named here throws a `shard`, or a `glob` if it spits (render/shotLook.ts).
 */
export const SHOTS: Readonly<Record<string, ShotChoice>> = {
  // the sea (Innsmouth, the Dream-Quest)
  deep_one: one('gout'), // sea-water from the wide mouth, as its Mother's (2026-12-07, Phase 9: invented, kin to hers)
  tritons: { ...one('blast'), hues: { triton_blast: [0.36, 0.46, 0.5] } }, // "the conches of the tritons gave weird blasts": a knot of blown air and spray, in the spray's own dull grey: in its caster's light it blazed (2026-12-24, Phase 21; it was the shell itself, flung)
  nodens: { hues: { nodens_ribbons: [1, 0.78, 0.36] } }, // his "ribbons of light", in the gold of the "tongues of dim gold flame" in his beard (2026-12-24, Phase 21; it was his faction's blue)
  gnorri: { bolt: 'meander', lob: 'bubbles', hues: { gnorri_stone: [0.38, 0.49, 0.41], gnorri_brine: [0.4, 0.55, 0.44] } }, // a block of its "singular labyrinths", a meander cut round it (2026-12-21, Phase 16b; the throw invented, fitting), and brine and froth, three bubbles of it that cling: stone and sea-water in their own dull colours, since in their caster's light they flew as lamps (as the bhole's slime and the gug's stone)
  mother_hydra: one('gout'), // sea-water from her wide mouth: a gout of it, foam at its head and drops strung out behind (2026-12-07: it was a tangle of kelp and tendrils, which the tale has not)
  // the slime and the flesh
  being_of_ib: { ...one('flame'), hues: { ib_flame: [0.98, 0.7, 0.32] } }, // "golden platters set with rubies and diamonds containing uncouth flames": a tongue of the platter's flame, tipped out (2026-12-21, Phase 16b: it was a clot of spawn, which the tale has not)
  formless_spawn: one('ooze'), // Tsathoggua's spawn: a black blob that puts out and draws in its stubs
  shoggoth: one('blister'), // "slime-spewing protoplasm" ("At the Mountains of Madness"): a glistening black slime-blister veined with green eye-pustules (2026-12-17, Phase 13b)
  tsathoggua: one('eyeglob'), // the toad-god: a fat black glob with two eyes on its brow
  dhole: { ...one('slime'), hues: { dhole_slime: [0.68, 0.68, 0.6] } }, // "bleached, viscous": a rope of its slime, slung off the blunt end (2026-12-21, Phase 16b: it was a ringed grub, which the tale has not)
  wamp: one('muck'), // a clod of the graveyard it feeds in, a finger bone in it, flung off a web (2026-12-21, Phase 16b; invented, fitting)
  gug: { ...one('menhir'), hues: { gug_stone: [0.52, 0.49, 0.43] } }, // they "once reared stone circles": one of the stones, earth on its foot (2026-12-21, Phase 16b; the throw invented, fitting)
  shantak: { ...one('nitre'), hues: { shantak_nitre: [0.22, 0.32, 0.46] } }, // "the rime and nitre of the nether pits" on its wings: a flake of it, needled with crystals; a dull frost-blue, since the grade turns what is bright and pale to cream and it glared like a lamp (2026-12-21, Phase 16b; the throw invented, fitting)
  yig: one('viper'), // father of serpents: a diamond-backed snake, loosed head first
  serpent_man: { bolt: 'fang', lob: 'venom' }, // Valusia's serpent-men: a curved fang with its bead of venom, and the venom spat
  kn_yan_dweller: one('lozenge'), // "unvocal radiations of thought" ("The Mound"): a narrow gold lozenge cut as the robe's trim, the thought made visible (2026-12-18, Phase 15a; invented, fitting)
  ym_bhi: one('paving'), // a chipped piece of Tsath's paving scooped up and thrown flat, work continued past its purpose (2026-12-18, Phase 15a; invented, fitting)
  yeb: one('hand'), // the black hands that grope from Yeb
  mi_go: one('pod'), // the Fungi from Yuggoth: a puffball of pink spores (2026-12-11, Phase 11: plucked from its back's fungoid ridges by a nipper and flung, its own blow; invented, fitting)
  ghast: one('splinter'), // what lies in the vaults of Zin: a jagged splinter of old bone kicked back by a hind hoof, grit on it (2026-12-21, Phase 16a; invented, fitting)
  night_gaunt: one('fieldstone'), // a stone let fall from the paw as it climbs: a rough grey fieldstone, lichen on its crown (2026-12-21, Phase 16a; invented, fitting)
  moon_beast: one('javelin'), // the moon-beasts' slaves bear spears; the beast throws one of their javelins, an iron head on a shaft (2026-12-21, Phase 16a; invented, fitting)
  man_of_leng: { bolt: 'javelin', lob: 'brand' }, // the Men of Leng's iron javelin, and the torch it lobs, which burns where it lands (2026-12-21, Phase 16a: "torches", The Dream-Quest)
  pickman: { ...one('javelin'), hues: { pickman_javelin: [0.4, 0.41, 0.44] } }, // "the scattered spears and javelins he had observed" (The Dream-Quest): one of the moon-beasts' iron javelins, thrown, in its own dull iron (2026-12-24, Phase 21b)
  ghoul: one('bone'), // what a ghoul's larder leaves: a thigh bone clawed from the grave's dirt, a clod still on it (2026-12-02, its own blows: data/foeMoves.ts)
  thousand_young: one('ichor'), // the Goat's brood retches a black gout of its ichor, strung out behind (2026-12-08, Phase 11; the retch invented, fitting)
  martense_degenerate: one('loam'), // "the narrow burrow", "Molehills": a clod of its burrow's loam, stones bedded in it (2026-12-08, Phase 11; the throw invented, fitting)
  gnoph_keh: one('ice'), // a jagged shard of glacial ice ripped from the snow-crust and heaved (2026-12-16, Phase 13a; invented, fitting)
  nameless_city_reptile: one('sandstone'), // a weathered chunk of Nameless City sandstone chipped off a low passage, ochre grit breaking off (2026-12-17, Phase 14a; invented, fitting)
  hybrid_mummy: one('canopic'), // an ancient clay offering jar from Under the Pyramids ("unmentionable offerings"), bursting into spice-dust (2026-12-17, Phase 14a)
  winged_hybrid: one('carrion'), // the buzzard's retch: carrion thrown up, a black feather stuck in it (2026-12-07, Phase 10; the retch invented, fitting)
  innsmouth_hybrid: one('lantern'), // "lanterns bobbing in the darkness": a ship's lantern, its glass lit, flung (2026-12-07, Phase 9; the throw invented)
  exham_troglodyte: one('cranium'), // the grotto's heaps: a skull "lower than the Piltdown man", jawless, gnawed (2026-12-02)
  reanimated_corpse: one('masonry'), // "removing the stones quietly, one by one, from the centuried wall": a dressed block, mortar on its faces (2026-12-02)
  // eyes, faces, skulls
  ephraim_waite: one('eyeball'), // the eyes that stared out of Asenath's face
  haunter_of_the_dark: one('trilobe'), // the three-lobed burning eye
  yekubian: { ...one('spark'), hues: { yekub_spark: [0.42, 0.62, 0.98] } }, // the cubes' "threads of sapphire lightnings", out of its metal box: one jagged thread of it (2026-12-22, Phase 18a: it was a lens, which the tale has not)
  // the cast and the conjured
  yog_sothoth: one('globes'), // "a congeries of iridescent globes"
  elder_thing: one('pentastar'), // the five-pointed head
  yithian: one('helix'), // the Great Race's tubular weapons: a coil of lightning
  yithian_archivist: { ...one('glint'), hues: { archive_thought: [0.9, 0.82, 0.56] } }, // "The central mirror was circular and convex": one hard round glint off it, in the yellow of a reading lamp (2026-12-24, Phase 21d; it was his soldiers' coil of lightning, and no weapon of theirs is his)
  flying_polyp: one('squall'), // compressed twisting air-shear loosed from its whistling siphon ("control and military use of great winds"; 2026-12-17, Phase 14b)
  venusian_man_lizard: { ...one('blowdart'), hues: { eryx_dart: [0.46, 0.52, 0.3] } }, // "swords and poison darts": a thin sliver of wood, its head wet and green, a tuft of down behind (2026-12-22, Phase 18a: it was a shard of the crystal they pray to and never use)
  great_ones: { ...one('crag'), hues: { greatones_glance: [1, 0.5, 0.22] } }, // gods of the earth throw its stone; their look is the sunset's fire on Ngranek (2026-12-22, Phase 16d)
  // what a sorcerer made or kept
  wilbur_whateley: one('page'), // a leaf torn from the Necronomicon
  joseph_curwen: one('flask'), // an alembic of the Essential Saltes
  charles_le_sorcier: one('phial'), // "a phial of colourless liquid", drawn from his tunic (2026-12-04: it was a skull aflame, which the tale never gives him)
  simon_orne: { ...one('urn'), moves: { orne_fan: 'salts' } }, // the urn his dust was raised from; his fan a handful of his salts, burning as they fly (2026-12-07, Phase 10: re-staged, docs/CREATURE_REVIEWS.md §17)
  edward_hutchinson: { ...one('chainlink'), hues: { hutchinson_bolt: [0.98, 0.7, 0.32], hutchinson_bolt_2: [0.5, 0.72, 1], hutchinson_fan: [0.95, 0.34, 0.26] } }, // linked iron, rimed; "the lights seen from his windows were not always of the same colour": each blow's light its own (2026-12-07, Phase 10)
  whisperer: one('ripple'), // a voice's ripple: the pulse its hand points, the speech machine's three words (2026-12-14, Phase 12: it was Akeley's wax cylinder)
  terrible_old_man: one('coin'), // the old Spanish gold he sold for the things that he feared
  zkauba: { ...one('cipherhook'), among: ['cipherhook', 'cipherfork', 'ciphereye'] }, // the Silver Key is "covered from end to end with hieroglyphs of the most bizarre description": its signs, cut out of light, no two in a row the same (2026-12-23, Phase 19a: it was a small key each, and he has the one and never lets it go)
  nasht_kaman_thah: { ...one('flame'), hues: { nasht_flame: [1, 0.72, 0.34] } }, // "whose cavern-temple with its pillar of flame lies not far from the gates of the waking world": a tongue of that pillar (2026-12-24, Phase 21c; it was a torch, and the tale gives them none)
  // the night
  lilith: one('crescent'), // the Black Moon
  zann_window_thing: one('note'), // a note of the viol that held it back
  daemon_pipers: one('tone'), // "the thin, monotonous whine of accursed flutes": a small pale ring of breath (2026-12-24, Phase 20c: it was a raft of reeds, which the tale has not)
  high_priest: { ...one('skirl'), hues: { priest_lamp: [1, 0.78, 0.42], priest_lamp_2: [1, 0.78, 0.42], priest_sweep: [1, 0.78, 0.42] } }, // "certain loathsome sounds from beneath its flowing yellow mask": a note of the ivory flute, writhing; its beams a lamp's flame (2026-12-22, Phase 16c: it was the mask, which it is never without)
  nyarlathotep: one('ankh'), // the Black Pharaoh's crux ansata
  hypnos: { ...one('poppy'), hues: { hypnos_ray: [0.93, 0.42, 0.16], hypnos_ray_2: [0.93, 0.42, 0.16], hypnos_circle: [0.93, 0.42, 0.16] } }, // sleep's flower; his beams the "shaft of horrible red-gold light" (2026-12-22, Phase 16c)
  hastur: one('sign'), // the Yellow Sign, a triskele turning
  ancient_ones: one('tablet'), // a slab of the Ancients' cyclopean masonry, a seal burning on it
};
