/**
 * What an ordinary creature's blow looks like (round 90; asked: "many of the lower-tier creatures' attack animations and telegraphs appear
 * acceptable but overly elaborate; in high-density combat scenarios, this detracts from the intended eerie atmosphere ... each creature should
 * instead feature a distinct, high-fidelity, subtle animation with optional graphic accents ... reevaluate overused color palettes and consider
 * blending or animating varied hues"). The horrors keep their own look (`bossAttackTheme`, `attackSignatures`); every other creature
 * (lesser, greater, ally and the plain named) has one entry here (and, once its blows are its own, a line for each: `OWN_BLOWS`): a graphic `mark` it leaves where its blow falls, the `tempo` that
 * mark moves in, the few specks of `matter` it sheds, an optional second `accent` (drawn at the wound and in the tell) and three `hues` the mark
 * drifts through as it fades. Drawn by `render/foeFx.ts` with the vocabulary of `render/blowKit.ts`. Data only: no Three.js.
 */

/** The graphic a blow leaves. Drawn in particles (render/blowKit.ts); a ripple is the one that lies on the ground. */
export const MARKS = [
  'rake', // three curved scratches, drawn in one after another along the swing (claws)
  'jaws', // two crescents closing on a point (teeth)
  'crescent', // one tapering arc that follows the tip of a sweep (a blade, an edge, a limb)
  'lash', // a tapering S-curve that cracks out and back (a tentacle, a tail, a whip)
  'splat', // an ink blot with flicks that opens and sinks (ichor, ooze, spawn)
  'swirl', // an open ring that turns about the point as it fades (a spell, a mind, a pull)
  'glint', // a thin cross of cold light that opens and closes (steel, glass, crystal)
  'dash', // short ticks stitched along the blow (a stinger, a needle, a thread)
  'ripple', // a thin ring running out along the ground (water, a slam's tremor)
  'sigil', // a small rune that kindles and goes out (a rite, a cult's sign)
  'eye', // an eye that opens where the blow falls and closes (a watcher, a gaze)
  'plume', // a rising wisp of smoke (ash, spores, a breath, an exhalation)
] as const;
export type Mark = (typeof MARKS)[number];

/**
 * The marks that are strokes: claws, teeth and edges, laid along the way a blow goes. In a blow they are the limb itself and the track it leaves (render/bodyTrails.ts), and on whom it meets
 * the blood it draws: drawn as marks beside those they hung loose in the air (2027-01-02, asked: "eliminate all low-quality artifacts"), so only a tell and what strikes from afar still shows them.
 */
export const STROKE_MARKS: ReadonlySet<Mark> = new Set<Mark>(['rake', 'jaws', 'crescent', 'lash', 'dash']);

/** How a mark moves: the rhythm of its life. */
export const TEMPOS = [
  'snap', // there at once, sharp and gone in a few frames
  'drag', // laid along the swing as it goes, each stroke a frame behind the last
  'bloom', // soft, it swells as it fades
  'settle', // it hangs and sinks, the ground taking what it carries
  'flutter', // it turns and drifts like something winged
  'pulse', // twice, a beat apart
] as const;
export type Tempo = (typeof TEMPOS)[number];

/** The few specks a blow sheds besides its mark. */
export const MATTERS = [
  'none', // the mark alone
  'brine', // drops of sea-water, falling
  'ash', // grey flecks, drifting down
  'dust', // fine sand and grit, falling
  'spore', // pale motes, rising
  'frost', // glints of ice, hanging
  'ichor', // dark beads, falling
  'ember', // sparks, rising and cooling
  'mote', // soft lights, hanging
  'down', // feathers or fur, drifting
] as const;
export type Matter = (typeof MATTERS)[number];

export interface FoeBlow {
  mark: Mark;
  tempo: Tempo;
  matter: Matter;
  accent?: Mark; // a second graphic, smaller, at the wound and in the tell
  /** 0xrrggbb: where a mark starts (bright: at least `LIGHT_FLOOR` of luma), what it passes through and where it ends (cooler, darker). */
  hues: readonly [number, number, number];
}

const blow = (mark: Mark, tempo: Tempo, matter: Matter, hues: FoeBlow['hues'], accent?: Mark): FoeBlow => ({ mark, tempo, matter, hues, ...(accent && { accent }) });

/**
 * By roster id, for every creature that is not one of the horrors with a look of its own (`BOSS_ATTACK_THEME`): the 31 lesser, 11 greater, 7 allies and the 2 plain named,
 * 51 in all (`tests/foeBlows.test.ts` holds the coverage and the spread of marks, tempos, matters and hues). Each line says what the creature strikes with and so what
 * is drawn, then the three colours the mark fades through (a bright start, the creature's own middle, a deeper end). The middles are spread about the wheel, about four to each thirty
 * degrees of hue, and kept muted (the world is nearly colourless: colour means something is wrong); amber is only for what burns or is sand and gold (man of Leng, K'n-yan,
 * mummy, the light-being), and five are pale on purpose, the bone and ash things (ghast, troglodyte, the cave beast, the penguin, the voice).
 */
export const FOE_BLOWS: Readonly<Record<string, FoeBlow>> = {
  // The sea: Innsmouth, R'lyeh and the deeps (sea-foam and teal fade to the dark water; the sigil is the cult's)
  deep_one: blow('crescent', 'drag', 'brine', [0xc5f0da, 0x4faabd, 0x182e61], 'ripple'), // webbed claws sweeping, a lunge from the water: a crescent along the arm, ripples at the wound; sea-foam, teal, the deep
  innsmouth_hybrid: blow('rake', 'snap', 'brine', [0xdef0c5, 0x62a873, 0x4b4c22]), // half-human, it claws and grabs: a quick rake, brine on the hands; the sick jade of the Innsmouth look, going to brackish murk
  dagon_priest: blow('sigil', 'pulse', 'mote', [0xc5e6f0, 0x6b88d6, 0x4b256b], 'swirl'), // a rite spoken over the water, a thing summoned: a pulsing sigil with a swirl at the wound; sea-blue to violet
  cthulhu_cultist: blow('sigil', 'snap', 'ember', [0xf0d1c5, 0xb85367, 0x491f4c], 'crescent'), // a rite and its blows: the cult's sigil, a swing's arc at the wound, embers of the fire it kneels at; crimson to plum
  gnorri: blow('splat', 'bloom', 'brine', [0xecf0c5, 0x7dad65, 0x235750], 'ripple'), // a labyrinth-builder of the sea floor, it spits and sweeps: a splat, a ring on the water; kelp-olive to the deep green
  tritons: blow('dash', 'snap', 'brine', [0xc5f0e9, 0x88b9db, 0x372e66], 'ripple'), // ally; the tail's slap and the conch's blast (its own blows since 2026-12-24, OWN_BLOWS; it was a trident's points, and the tale gives no trident): a dash, a ring on the water; pearl blue to dusk indigo
  star_spawn: blow('lash', 'settle', 'ichor', [0xc5f0c5, 0x4ca891, 0x233857], 'eye'), // Cthulhu's kin, tentacles bursting and slamming: a lash, one eye opening at the wound; drowned green to ink
  elder_thing: blow('glint', 'snap', 'frost', [0xc5d8f0, 0x6dc7c4, 0x23572b], 'lash'), // a barrel of cold crystal, five-lobed and piping, tentacles and a bolt: a glint, a tentacle's lash; aqua frost to dark moss
  // The Dreamlands (the old dream-creatures; Kadath's bestiary)
  ghoul: blow('rake', 'drag', 'spore', [0xf0e9c5, 0x9db064, 0x442a4c], 'jaws'), // claws and teeth at a grave's edge: a rake dragged, jaws at the wound, mould spores; bone to sickly olive to bruise
  ghast: blow('jaws', 'snap', 'frost', [0xd4e7f0, 0xb8b298, 0x465730]), // pale hoofed biter, hurt by the light: a snapping bite, frost; bone-grey to mouldering olive
  zoog: blow('dash', 'snap', 'down', [0xecf0c5, 0x6fa85d, 0x47361d]), // small, furtive, forest-brown nippers: needle-quick ticks, a little fur; moss to umber
  night_gaunt: blow('lash', 'flutter', 'none', [0xc5e4f0, 0x6d73bd, 0x3b1545], 'dash'), // faceless, rubbery, winged; it grabs and dives with a barbed tail: a lash, fluttering; lavender to black-violet
  moon_beast: blow('ripple', 'bloom', 'ichor', [0xf0c5da, 0xab75bd, 0x232457], 'lash'), // toad-flesh and tentacles bursting from the galley's dark: a slam's ripple, a lash at the wound, ichor; moon-lilac to deep blue
  man_of_leng: blow('crescent', 'settle', 'dust', [0xe3f0c5, 0xccbd5c, 0x571f1a]), // the turbaned, cloven-hoofed traders of Leng, a curved knife: a crescent settling in dust; saffron to oxblood
  cat_from_saturn: blow('rake', 'pulse', 'mote', [0xf0c5d5, 0xb375bd, 0x234157]), // a strange cat leaping from the rings: a rake, pulsing motes; orchid to slate
  wamp: blow('jaws', 'drag', 'dust', [0xf0e6c5, 0xa85e4c, 0x57233d]), // a rust-coloured biter, jaws dragged along the lunge; rust to wine
  gug: blow('ripple', 'pulse', 'dust', [0xf0ebc5, 0xb25d50, 0x4c3f17]), // giant, split-mouthed, it slams and seizes: a ripple on the ground, a stomp and a stomp; oxide red to umber
  dhole: blow('jaws', 'bloom', 'dust', [0xf0e1c5, 0x9ba858, 0x235745], 'ripple'), // a burrowing worm, bite, slam and spit: jaws bloom in the dust, a ripple at the wound; earth-olive to deep green
  shantak: blow('rake', 'flutter', 'dust', [0xd1f0c5, 0x65ad87, 0x302357]), // the scaled horse-headed bird of the Plateau, it dives and rakes: wings turning, grit from the stone; sea-stone green to indigo
  being_of_ib: blow('plume', 'settle', 'spore', [0xe6f0c5, 0x67a365, 0x234e57]), // Sarnath's old gelatinous things, it spits and bites: a plume of spores settling; mould green to deep teal
  nodens: blow('swirl', 'bloom', 'mote', [0xc5e7f0, 0x7c88d6, 0x275c61], 'glint'), // ally; the lord of the great abyss (its own blows since 2026-12-24, OWN_BLOWS): a swirl, a glint; silver-blue to abyssal teal
  nasht_kaman_thah: blow('sigil', 'bloom', 'ember', [0xf0ddc5, 0xd98048, 0x572746], 'swirl'), // ally; the priests of the cavern of flame (their own blows since 2026-12-24, OWN_BLOWS): a sign that kindles, a swirl where they step, embers; pale flame through amber to a dark plum (it was violet, and their fire is a fire)
  cats_of_ulthar: blow('eye', 'snap', 'down', [0xdaf0c5, 0x65a870, 0x235755], 'jaws'), // ally; the avenging cats (their own blows since 2026-12-24, OWN_BLOWS): an eye opening in the dark, jaws at the wound, fur; cat-eye green to deep teal
  pickman: blow('dash', 'drag', 'ash', [0xf0d1c5, 0xbd6d8b, 0x235727], 'rake'), // ally; the painter turned ghoul, a hand that draws the blow (his own since 2026-12-24, OWN_BLOWS): ticks like charcoal strokes, claws at the wound (his teeth are the last of a chain's), grave ash; madder rose to bottle green
  // K'n-yan and the Mound (the blue-lit dark under the earth)
  serpent_man: blow('swirl', 'bloom', 'none', [0xc5ebf0, 0x5da885, 0x305723], 'eye'), // a Valusian serpent, spit, bite and a mind's bolt: a swirl blooming, an eye at the wound; emerald to deep moss
  kn_yan_dweller: blow('glint', 'snap', 'none', [0xc5d7f0, 0xc7ac5a, 0x542819], 'swirl'), // gold-skinned, blade and a vanishing: a glint, a swirl where it goes; the blue light of Yoth, then gold, then bronze
  ym_bhi: blow('ripple', 'settle', 'ash', [0xc5f0de, 0x74a2c2, 0x3d2357]), // a hunched brute of the blue-lit dark, slam and grab: a ripple settling, ash; steel blue to dark violet
  gyaa_yothn: blow('jaws', 'settle', 'frost', [0xf0ccc5, 0xcc7e9f, 0x2b2357]), // a pallid brute of the blue-lit dark, it charges and bites: jaws, settling, frost; flesh-rose to dusk
  formless_spawn: blow('splat', 'bloom', 'ichor', [0xc5ccf0, 0x7d4f9e, 0x421433]), // Tsathoggua's spawn, tentacle, grab and spit: a splat blooming, ichor; violet-black to dark magenta
  beast_in_the_cave: blow('rake', 'settle', 'dust', [0xedf0d3, 0x9ca8b8, 0x3c5c4c]), // blind, pallid, an ambusher: a rake that settles in dust; cave-slate to dark green
  child_of_yig: blow('dash', 'pulse', 'ichor', [0xeff0c5, 0x769e5c, 0x23574a]), // a snake-child, many small bites of venom: ticks, pulsing; venom green to deep green
  // The waking world: Arkham, Providence, Vermont and Dunwich
  reanimated_corpse: blow('splat', 'settle', 'ichor', [0xf0eac5, 0x9ebd68, 0x235755]), // West's work, its claw, seize and batter: a splat of ichor settling; the reagent's acid lime to teal
  martense_degenerate: blow('rake', 'snap', 'ash', [0xf0e6c5, 0xb2674b, 0x572338]), // mutated cannibals, claws: a quick rake, ash; burnt sienna to wine
  exham_troglodyte: blow('jaws', 'pulse', 'ash', [0xd5e7f0, 0xbdb39f, 0x515734]), // the priory's cannibals, bite and grab: jaws in two beats, ash; bone to dark moss
  rat_swarm: blow('dash', 'flutter', 'down', [0xc5f0ca, 0x62a89f, 0x473a20]), // nips: ticks, fluttering, fur; phosphorescent teal to filth brown
  winged_hybrid: blow('crescent', 'flutter', 'down', [0xc5cff0, 0x9673c7, 0x57234a]), // the Festival's not-quite-birds (its own blows since 2026-12-07, OWN_BLOWS): a crescent of wing, down; lilac to dark magenta
  moon_bog_wraith: blow('plume', 'bloom', 'frost', [0xc5f0e9, 0x88a6d1, 0x382357], 'swirl'), // bog-mist and moonlight, it roars and grabs: a plume blooming, a swirl, frost; moon-blue to violet
  curwen_pit_thing: blow('splat', 'pulse', 'ichor', [0xf0c5c8, 0xb26ba7, 0x572327], 'lash'), // a half-formed horror in the pits, grab and tentacle: a splat in two beats, a lash; orchid to old blood
  voice_in_the_tomb: blow('plume', 'settle', 'ash', [0xd5ebf0, 0xa59cb8, 0x533057], 'swirl'), // a voice from the open tomb, and the gases that rush from it: a plume of ash settling, a swirl; ash-lilac to plum
  thousand_young: blow('lash', 'snap', 'ichor', [0xf0ecc5, 0x9e473f, 0x451539], 'jaws'), // Shub-Niggurath's black spawn, charge and bite: a lash, snapping, ichor, jaws at the wound; oxblood to dark magenta
  // Pnakotus, Eryx, Greenland, the Mountains and the stars
  nameless_city_reptile: blow('jaws', 'drag', 'dust', [0xf0eec5, 0x8db262, 0x23574a]), // a fanged desert reptile, bite and lunge: jaws dragged, dust; desert olive to deep teal
  hybrid_mummy: blow('ripple', 'settle', 'dust', [0xeef0c5, 0xc29d5d, 0x572324]), // a sand-and-gold mummy under the pyramids, slam and grab: a ripple settling, dust; gold to oxide
  venusian_man_lizard: blow('lash', 'drag', 'none', [0xdff0c5, 0x65a36d, 0x234757], 'glint'), // Eryx's man-lizard (its own blows since 2026-12-22, OWN_BLOWS): the breast tentacles' lash, a glint of its blade at the wound; fern green to deep cyan
  albino_penguin: blow('crescent', 'flutter', 'down', [0xd5def0, 0xa4b9bd, 0x2e3366]), // blind, white, a flipper's slap: a crescent, fluttering, down; snow to midnight
  gnoph_keh: blow('rake', 'drag', 'frost', [0xc5f0e0, 0x63a9c7, 0x2a2357]), // the hairy white horror of the ice, sweep and bite: a rake dragged, frost; glacier cyan to indigo
  mi_go: blow('swirl', 'pulse', 'spore', [0xe3c5f0, 0xc280aa, 0x3a2459], 'dash'), // winged fungi of Yuggoth, bolt, grab and a beam: a swirl in two beats, spores, a tick; pale orchid to violet
  yithian: blow('glint', 'drag', 'mote', [0xc5dff0, 0x7b76cc, 0x4a2357], 'swirl'), // the Great Race's cone, bolt, beam and sweep: a glint dragged, a swirl at the wound, motes; periwinkle to violet
  yithian_archivist: blow('eye', 'bloom', 'mote', [0xd3c5f0, 0xbd79b7, 0x57232b], 'glint'), // ally; the keeper of the Archives (his own blows since 2026-12-24, OWN_BLOWS): an eye blooming, a glint, motes; orchid to wine
  algol_light_being: blow('glint', 'pulse', 'ember', [0xffffff, 0xbad0ff, 0x243a66]), // ally; the Brother of Light, its one blow the burning beam (2026-12-06: the bolt cut; "white, plain light": the whitest path the drift rule allows, white to a barely cooler white to dusk, so its beam's line is 0xe7efff and its core whiter): a glint pulsing, embers
  yekubian: blow('eye', 'pulse', 'mote', [0xc5e1f0, 0x7770c2, 0x234e57]), // a mind from Yekub (its own blows since 2026-12-22, OWN_BLOWS, none of them an eye: it has none), an eye in two beats, motes; periwinkle to deep teal
  being_from_beyond: blow('plume', 'pulse', 'ichor', [0xf0c5cf, 0xaf78c2, 0x232b57]), // "semi-fluid" ink: a cloud of it spreading in two beats, dark beads; the resonator's orchid to blue (2026-12-04: its filaments and the eye at the wound are gone, which its tale never gave it)
};

/** One attack's own mark, tempo, matter and accent, in its creature's three colours. */
const mine = (who: string, mark: Mark, tempo: Tempo, matter: Matter, accent?: Mark): FoeBlow => blow(mark, tempo, matter, FOE_BLOWS[who].hues, accent);

/**
 * A line for each attack of a creature whose blows are its own (2026-12-02; data/foeMoves.ts, docs/CREATURE_MODELS.md §10: "each attack has its
 * own mark and matter"). By roster id, then by the attack: what that blow is struck with, in the creature's own colours, which stay what tells
 * it from its neighbours. An attack with no line here, and every creature still on the shared blows, draws its creature's one line above.
 */
export const OWN_BLOWS: Readonly<Record<string, Readonly<Record<string, FoeBlow>>>> = {
  ghoul: {
    ghoul_snap: mine('ghoul', 'jaws', 'snap', 'spore'), // the jaws alone: two crescents closing, mould shaken from the muzzle
    ghoul_rake: mine('ghoul', 'rake', 'drag', 'spore', 'jaws'), // both hands raked across: the creature's own line, as it was drawn
    ghoul_worry: mine('ghoul', 'rake', 'snap', 'none'), // one hand, quick: three scratches at once, and nothing shed
    ghoul_worry_2: mine('ghoul', 'crescent', 'snap', 'none'), // the backhand: the arc of the forearm coming back, the mark alone
    ghoul_worry_3: mine('ghoul', 'jaws', 'drag', 'dust', 'rake'), // the pounce: the jaws dragged along it, the claws where it lands, grave dirt
    ghoul_bound: mine('ghoul', 'jaws', 'settle', 'dust'), // the bound on all fours: the jaws, and the dirt it throws up settling
    ghoul_bone: mine('ghoul', 'dash', 'snap', 'ash'), // the thrown bone: splinters stitched where it strikes, bone ash
    ghoul_glibber: mine('ghoul', 'swirl', 'pulse', 'none', 'plume'), // the meep and the glibber: a ring turning in two beats, its breath at the muzzle
  },
  reanimated_corpse: { // (2026-12-02, Phase 3)
    corpse_claw: mine('reanimated_corpse', 'rake', 'snap', 'none'), // one hand's nails drawn down: three scratches at once, nothing shed
    corpse_seize: mine('reanimated_corpse', 'splat', 'settle', 'ichor', 'rake'), // both hands seize and tear: the creature's own splat of ichor, the nails at the wound
    corpse_batter: mine('reanimated_corpse', 'crescent', 'snap', 'none'), // both fists hammered down as on a door: the arc of the forearms, the mark alone
    corpse_batter_2: mine('reanimated_corpse', 'splat', 'snap', 'dust'), // the head beaten in: a wet blot, the grave's dust shaken off it
    corpse_stone: mine('reanimated_corpse', 'dash', 'settle', 'dust'), // a stone of the old wall: grit stitched where it lands, mortar settling
    corpse_scream: mine('reanimated_corpse', 'plume', 'bloom', 'none', 'swirl'), // the scream of the dead: a cry swelling from the mouth, a ring at the ear
  },
  cthulhu_cultist: { // (2026-12-02, Phase 3)
    cultist_cut: mine('cthulhu_cultist', 'crescent', 'snap', 'none'), // the fist across: the swing's arc alone
    cultist_offering: mine('cthulhu_cultist', 'sigil', 'settle', 'ember', 'crescent'), // the offering: the cult's sign burning where the fists come down, the swing's arc at the wound
    cultist_rite: mine('cthulhu_cultist', 'crescent', 'drag', 'none'), // the rite's first blow, from left to right, laid along the swing
    cultist_rite_2: mine('cthulhu_cultist', 'glint', 'snap', 'none'), // the blow back: a glint as it turns
    cultist_rite_3: mine('cthulhu_cultist', 'sigil', 'snap', 'ember', 'crescent'), // the leap and the fist driven down: the creature's own line, as it was drawn
    cultist_jostle: mine('cthulhu_cultist', 'dash', 'settle', 'dust'), // the run and the shoulder: the dust of it, stitched along the way it came
    cultist_chant: mine('cthulhu_cultist', 'sigil', 'pulse', 'mote', 'swirl'), // the chant: the sign kindling in two beats, motes, a ring at the ear
    cultist_howl: mine('cthulhu_cultist', 'plume', 'bloom', 'ember', 'swirl'), // the frenzy's howling (2026-12-03): a breath swelling from the mouth, sparks of the fire it writhed about, a ring at the ear
  },
  exham_troglodyte: { // (2026-12-02, Phase 3)
    trog_gnaw: mine('exham_troglodyte', 'jaws', 'snap', 'ash'), // the gnawing teeth, low: jaws at once, ash shaken off
    trog_drag: mine('exham_troglodyte', 'jaws', 'pulse', 'ash', 'rake'), // seized and dragged down to feed: the creature's own jaws in two beats, the hands' nails at the wound
    trog_frenzy: mine('exham_troglodyte', 'rake', 'drag', 'none'), // both arms flailing down in the frenzy: the nails laid along the swing
    trog_frenzy_2: mine('exham_troglodyte', 'jaws', 'settle', 'dust'), // the fall with the teeth: the pens' dirt settling
    trog_gibber: mine('exham_troglodyte', 'plume', 'pulse', 'ash', 'swirl'), // the gibbering: its breath of the pits in two beats, a ring at the ear
    trog_skull: mine('exham_troglodyte', 'dash', 'snap', 'ash'), // the skull lobbed from the heaps: bone splinters where it lands, bone ash
  },
  deep_one: { // (2026-12-07, Phase 9)
    deep_rake: mine('deep_one', 'rake', 'drag', 'brine'), // one webbed paw raked across: the claws laid along the swing, sea-water shaken off
    deep_drag: mine('deep_one', 'splat', 'settle', 'brine', 'rake'), // seized and dragged toward the water: a wet blot, the claws at the wound
    deep_flail: mine('deep_one', 'crescent', 'snap', 'none'), // the flailing arms: the arc of the forearms alone
    deep_flail_2: mine('deep_one', 'ripple', 'snap', 'brine'), // down on all four onto its prey: a ring of water at once
    deep_hop: mine('deep_one', 'ripple', 'settle', 'brine', 'crescent'), // the hop on all four: the creature's own ripple and its arc, the water settling
    deep_gout: mine('deep_one', 'splat', 'bloom', 'brine'), // the gout of sea-water: a blot swelling where it lands
    deep_bay: mine('deep_one', 'swirl', 'pulse', 'none', 'plume'), // the bay: a ring turning in two beats, its breath at the mouth
  },
  innsmouth_hybrid: { // (2026-12-07, Phase 9)
    hybrid_cuff: mine('innsmouth_hybrid', 'crescent', 'snap', 'none'), // the curled hand across: the swing's arc alone
    hybrid_seize: mine('innsmouth_hybrid', 'rake', 'drag', 'brine'), // both large hands closing: the creature's own rake, dragged
    hybrid_knock: mine('innsmouth_hybrid', 'crescent', 'pulse', 'none'), // the first knock of the fist
    hybrid_knock_2: mine('innsmouth_hybrid', 'crescent', 'pulse', 'dust'), // the second, with growing insistence: the dust of it
    hybrid_batter: mine('innsmouth_hybrid', 'ripple', 'snap', 'dust', 'crescent'), // the battering at the shoulder: a ring of the shock, the arc of it
    hybrid_lantern: mine('innsmouth_hybrid', 'plume', 'settle', 'ember'), // the lantern flung: its oil burning where it lands, sparks
    hybrid_jabber: mine('innsmouth_hybrid', 'swirl', 'pulse', 'none', 'plume'), // the jabbering: a ring in two beats, its breath at the mouth
  },
  dagon_priest: { // (2026-12-07, Phase 9)
    order_paw: mine('dagon_priest', 'rake', 'snap', 'none'), // the paw out of the sleeve: three scratches at once
    order_hop: mine('dagon_priest', 'ripple', 'settle', 'mote'), // the humped hop: a ring where it lands, motes settling
    order_sleeves: mine('dagon_priest', 'crescent', 'drag', 'none'), // both robed arms flung down: the arc laid along the swing
    order_bow: mine('dagon_priest', 'glint', 'snap', 'mote', 'sigil'), // the tiara's peak: a glint of its metal, the Order's sign at the wound
    order_call: mine('dagon_priest', 'sigil', 'settle', 'brine', 'swirl'), // the charm dropped with prayers: the sign settling into the water
    order_chant: mine('dagon_priest', 'sigil', 'pulse', 'mote', 'swirl'), // the Order's howling: the creature's own line, as it was drawn
    order_rite: mine('dagon_priest', 'ripple', 'bloom', 'brine', 'sigil'), // the sea rising under the feet: a ring swelling, sea-water, the sign
  },
  winged_hybrid: { // (2026-12-07, Phase 10)
    festival_beak: mine('winged_hybrid', 'jaws', 'snap', 'none'), // the hooked beak tearing once
    festival_flop: mine('winged_hybrid', 'ripple', 'settle', 'down', 'crescent'), // its weight flopped down: a ring on the ground, black feathers settling, the wings' arc
    festival_claw: mine('winged_hybrid', 'rake', 'snap', 'dust'), // the webbed feet raked forward in a hop: grit kicked up
    festival_claw_2: mine('winged_hybrid', 'crescent', 'drag', 'none'), // the wing come round, the wrist-claw's arc laid along it
    festival_swoop: mine('winged_hybrid', 'ripple', 'flutter', 'down'), // down from the air feet first: a ring, and the feathers drifting
    festival_retch: mine('winged_hybrid', 'splat', 'settle', 'ichor'), // the buzzard's retch: a foul blot sinking where it lands
    festival_shriek: mine('winged_hybrid', 'swirl', 'pulse', 'down', 'plume'), // the shriek: a ring in two beats, a breath at the beak
  },
  mi_go: { // (2026-12-11, Phase 11)
    migo_nipper: mine('mi_go', 'crescent', 'snap', 'none'), // one saw-toothed nipper sheared across
    migo_seize: mine('mi_go', 'jaws', 'settle', 'spore'), // both nippers locked on the prey, borne off
    migo_clatter: mine('mi_go', 'rake', 'drag', 'dust'), // the upper limbs' loose clatter of horn, stroke after stroke
    migo_clatter_2: mine('mi_go', 'jaws', 'snap', 'none'), // both nippers clapped in
    migo_spore: mine('mi_go', 'splat', 'bloom', 'spore'), // the pod of pink spores bursting where it lands
    migo_buzz: mine('mi_go', 'swirl', 'pulse', 'none'), // the head's colours flashing out with the buzz, beat on beat
  },
  elder_thing: { // (2026-12-16, Phase 13a)
    elder_whip: mine('elder_thing', 'lash', 'snap', 'none'), // two front crinoid arms snapping across
    elder_radiate: mine('elder_thing', 'lash', 'bloom', 'frost', 'swirl'), // all five crinoid arms radiating as the five wings fan out
    elder_stride: mine('elder_thing', 'crescent', 'drag', 'frost'), // swift low crinoid slash on a five-paddle stride
    elder_stride_2: mine('elder_thing', 'ripple', 'snap', 'dust'), // muscular lower-arm/paddle thrust driving straight forward
    elder_disturb: mine('elder_thing', 'glint', 'snap', 'frost', 'sigil'), // five-sided molecular-disturbance emitter discharging a pentastar pulse
    elder_pipe: mine('elder_thing', 'swirl', 'pulse', 'mote'), // wide-ranged musical piping notes from the central aperture
  },
  martense_degenerate: { // (2026-12-08, Phase 11)
    martense_fang: mine('martense_degenerate', 'jaws', 'snap', 'none'), // the yellow fangs snapping once
    martense_claw: mine('martense_degenerate', 'rake', 'drag', 'dust'), // the heavy forelimb raked wide, burrow-grit off its talons
    martense_tear: mine('martense_degenerate', 'rake', 'snap', 'dust'), // the left talons, short and quick
    martense_tear_2: mine('martense_degenerate', 'crescent', 'drag', 'dust'), // the right crossing back
    martense_tear_3: mine('martense_degenerate', 'jaws', 'pulse', 'none'), // the teeth worrying in two beats
    martense_drop: mine('martense_degenerate', 'dash', 'snap', 'dust'), // the low spring on all fours, earth kicked up
    martense_clod: mine('martense_degenerate', 'splat', 'settle', 'dust'), // the clod bursting where it falls, loam settling
    martense_stare: mine('martense_degenerate', 'eye', 'bloom', 'none'), // the stare: an eye swelling, silent
  },
  gnoph_keh: { // (2026-12-16, Phase 13a)
    gnoph_gore: mine('gnoph_keh', 'jaws', 'snap', 'none'), // the snout horn and cannibal jaws lunging quick
    gnoph_sweep: mine('gnoph_keh', 'rake', 'drag', 'frost'), // long upper arm raked wide off a bipedal rear
    gnoph_maul: mine('gnoph_keh', 'rake', 'snap', 'down'), // upper-left claw slash, shaggy hoar-fur shaken off
    gnoph_maul_2: mine('gnoph_keh', 'crescent', 'snap', 'none'), // middle rib-limb slashing back across
    gnoph_maul_3: mine('gnoph_keh', 'ripple', 'settle', 'frost', 'rake'), // both long arms crashing down onto the snow
    gnoph_rush: mine('gnoph_keh', 'dash', 'drag', 'none'), // six-limbed glacial rush, horn lowered
    gnoph_ice: mine('gnoph_keh', 'glint', 'snap', 'frost'), // jagged glacier-ice chunk hurled straight
    gnoph_howl: mine('gnoph_keh', 'plume', 'bloom', 'frost', 'swirl'), // freezing mountain howl from its reared jaws
  },
  nameless_city_reptile: { // (2026-12-17, Phase 14a)
    nameless_snap: mine('nameless_city_reptile', 'jaws', 'snap', 'none'), // long alligator jaws snapping along the stone
    nameless_tail: mine('nameless_city_reptile', 'lash', 'drag', 'dust'), // sinuous scaly tail whipping round, sand thrown up
    nameless_rush: mine('nameless_city_reptile', 'jaws', 'drag', 'dust', 'rake'), // low corridor bound with jaws and splayed fore-claws
    nameless_rend: mine('nameless_city_reptile', 'rake', 'snap', 'none'), // delicate left human-like fore-hand raking quick
    nameless_rend_2: mine('nameless_city_reptile', 'crescent', 'drag', 'none'), // right fore-hand crossing back
    nameless_rend_3: mine('nameless_city_reptile', 'jaws', 'settle', 'dust', 'crescent'), // pounce with both fore-hands and jaws settling in desert grit
    nameless_shard: mine('nameless_city_reptile', 'glint', 'snap', 'dust'), // sharp sandstone block splinter hurled down the hall
    nameless_hiss: mine('nameless_city_reptile', 'plume', 'bloom', 'dust', 'swirl'), // dry wind-hiss rising off its lifted horned skull
  },
  hybrid_mummy: { // (2026-12-17, Phase 14a)
    mummy_snap: mine('hybrid_mummy', 'jaws', 'snap', 'dust'), // stitched crocodile jaws snapping dryly
    mummy_slam: mine('hybrid_mummy', 'ripple', 'settle', 'dust'), // both bandaged arms crashing overhead, tomb dust settling
    mummy_grab: mine('hybrid_mummy', 'rake', 'drag', 'dust', 'jaws'), // stiff elbows seizing in dead grip, crocodile teeth at the wound
    mummy_swipe: mine('hybrid_mummy', 'crescent', 'snap', 'none'), // rigid wrapped right forearm clubbing across
    mummy_swipe_2: mine('hybrid_mummy', 'crescent', 'drag', 'dust'), // left forearm sweeping back across, linen dust shaken off
    mummy_urn: mine('hybrid_mummy', 'splat', 'bloom', 'dust'), // brittle clay offering jar bursting into choking spice dust
    mummy_groan: mine('hybrid_mummy', 'plume', 'pulse', 'dust', 'swirl'), // hollow funeral groan throbbing from open reptile jaws
  },
  star_spawn: { // (2026-12-21, Phase 17a)
    spawn_lash: mine('star_spawn', 'crescent', 'drag', 'ichor'), // the great arm's wet arc
    spawn_fall: mine('star_spawn', 'ripple', 'settle', 'ichor', 'splat'), // the mantle's fall: the stone shudders and slime is thrown out
    spawn_seize: mine('star_spawn', 'splat', 'snap', 'ichor'), // both arms slapping shut
    spawn_coil: mine('star_spawn', 'lash', 'drag', 'ichor'), // the lesser arms uncoiling one after another
    spawn_coil_2: mine('star_spawn', 'lash', 'bloom', 'ichor'), // and all of them back, further out
    spawn_reach: mine('star_spawn', 'swirl', 'settle', 'ichor'), // the slime turning where the arm swells up through the joint
    spawn_dream: mine('star_spawn', 'eye', 'pulse', 'none'), // the thought: an eye opens where it falls
  },
  yithian: { // (2026-12-17, Phase 14a)
    yith_bolt: mine('yithian', 'glint', 'drag', 'mote', 'swirl'), // camera-weapon shutter flash loosing a whistling helix coil
    yith_beam: mine('yithian', 'glint', 'bloom', 'mote', 'swirl'), // sustained bright electrical ray from the brass projector
    yith_nip: mine('yithian', 'crescent', 'snap', 'none'), // left giant nipper pincer sweeping quick across
    yith_nip_2: mine('yithian', 'crescent', 'drag', 'none'), // right nipper sweeping back after it
    yith_clamp: mine('yithian', 'jaws', 'snap', 'mote'), // both giant pincers scissoring shut with electrical sparks
    yith_arc: mine('yithian', 'ripple', 'pulse', 'mote', 'glint'), // close-quarters electrical overload pulsing off the viscous cone
    yith_probe: mine('yithian', 'eye', 'pulse', 'mote', 'swirl'), // three obsidian eyes of the yellow globe probing with clicking claws
  },
  serpent_man: { // (2026-12-18, Phase 15a)
    valusia_nip: mine('serpent_man', 'jaws', 'snap', 'none'), // the jaw tipping in a short nip
    valusia_butt: mine('serpent_man', 'ripple', 'settle', 'none'), // the brow driven down, a broad ripple and a dull knock
    valusia_weave: mine('serpent_man', 'crescent', 'drag', 'none'), // the neck cutting across in a narrow swirl of scales
    valusia_weave_2: mine('serpent_man', 'jaws', 'drag', 'none', 'glint'), // the jaw snapping back up through a forked flash
    valusia_drop: mine('serpent_man', 'splat', 'bloom', 'ichor'), // a bead of venom bursting into its small pool
    valusia_fix: mine('serpent_man', 'glint', 'snap', 'none', 'eye'), // the mind's bolt drawn as a fang, an eye at the wound
  },
  kn_yan_dweller: { // (2026-12-18, Phase 15a)
    tsathian_draw: mine('kn_yan_dweller', 'crescent', 'snap', 'none'), // a short gold line from the right hip
    tsathian_hilt: mine('kn_yan_dweller', 'ripple', 'bloom', 'none', 'glint'), // the hilt falling, brass rings through a wide flash
    tsathian_measure: mine('kn_yan_dweller', 'glint', 'drag', 'none'), // the point testing the shoulder: a thin glint
    tsathian_measure_2: mine('kn_yan_dweller', 'crescent', 'drag', 'none', 'glint'), // the long diagonal cut, a bright slash
    tsathian_fade: mine('kn_yan_dweller', 'swirl', 'settle', 'mote'), // turned edge-on and gone in a vanishing swirl
    tsathian_thought: mine('kn_yan_dweller', 'sigil', 'snap', 'mote'), // the narrow gold lozenge of a thought
    tsathian_command: mine('kn_yan_dweller', 'swirl', 'pulse', 'none', 'sigil'), // an open ring from the brow, pressing on the mind
  },
  ym_bhi: { // (2026-12-18, Phase 15a)
    bhi_check: mine('ym_bhi', 'dash', 'snap', 'none'), // the left arm barring the path: one blue dash
    bhi_tamp: mine('ym_bhi', 'ripple', 'settle', 'ash'), // both fists stacked and tamped, a square of ash settling
    bhi_take: mine('ym_bhi', 'rake', 'drag', 'none'), // the fingers closing round an empty ring
    bhi_take_2: mine('ym_bhi', 'ripple', 'snap', 'dust'), // the other hand pounding the same place through a broken ring
    bhi_cast: mine('ym_bhi', 'glint', 'drag', 'dust'), // a chipped piece of paving thrown flat
    bhi_tread: mine('ym_bhi', 'ripple', 'pulse', 'dust', 'sigil'), // the heel's knock, a narrow wave through the floor from a pale circle
  },
  gyaa_yothn: { // (2026-12-18, Phase 15b)
    gyaa_nip: mine('gyaa_yothn', 'crescent', 'snap', 'none'), // the lip curling at a small rose crescent
    gyaa_brow: mine('gyaa_yothn', 'splat', 'settle', 'dust'), // the horned brow's wide downward mark
    gyaa_bolt: mine('gyaa_yothn', 'dash', 'drag', 'dust'), // the straight run's two tracks
    gyaa_lean: mine('gyaa_yothn', 'crescent', 'drag', 'none'), // the shoulder's curved streak
    gyaa_lean_2: mine('gyaa_yothn', 'swirl', 'settle', 'dust'), // the hind end's fan of dust
    gyaa_stamp: mine('gyaa_yothn', 'ripple', 'pulse', 'dust'), // the double thump's slow wave
    gyaa_alarm: mine('gyaa_yothn', 'ripple', 'bloom', 'none'), // the bellow's broad ring
  },
  beast_in_the_cave: { // (2026-12-18, Phase 15b)
    cave_chop: mine('beast_in_the_cave', 'jaws', 'snap', 'none'), // the jaw closing through a little ivory notch
    cave_pin: mine('beast_in_the_cave', 'crescent', 'drag', 'none'), // the elbow's hollow hook
    cave_stumble: mine('beast_in_the_cave', 'dash', 'drag', 'dust'), // the flat hand's line through the dust
    cave_stumble_2: mine('beast_in_the_cave', 'crescent', 'snap', 'none'), // the other arm's pale rising arc
    cave_stumble_3: mine('beast_in_the_cave', 'splat', 'settle', 'dust'), // the falling shoulder's wide fan
    cave_echo: mine('beast_in_the_cave', 'ripple', 'pulse', 'dust'), // the palms' thin ring of dust
    cave_voice: mine('beast_in_the_cave', 'ripple', 'flutter', 'none'), // the faltering ring of the cry
  },
  child_of_yig: { brood_prick: mine('child_of_yig', 'dash', 'pulse', 'ichor') }, // (2026-12-18, Phase 15b) its one blow is its creature's line: a green tick, pulsing
  formless_spawn: { // (2026-12-18, Phase 15b)
    nkai_flick: mine('formless_spawn', 'crescent', 'snap', 'ichor'), // the thinned end's violet crescent
    nkai_fold: mine('formless_spawn', 'splat', 'bloom', 'ichor'), // the fold's broad hollow mark
    nkai_crest: mine('formless_spawn', 'lash', 'drag', 'ichor'), // the crest's rising seam
    nkai_crest_2: mine('formless_spawn', 'splat', 'settle', 'ichor'), // the far end falling in a wide splat
    nkai_glob: mine('formless_spawn', 'plume', 'bloom', 'ichor'), // the belled lobe's high bead
    nkai_thread: mine('formless_spawn', 'dash', 'snap', 'ichor'), // the pinched-off thread's flat streak
  },
  ghast: { // (2026-12-21, Phase 16a)
    ghast_nip: mine('ghast', 'jaws', 'snap', 'none'), // the muzzle's short pale snap
    ghast_hooves: mine('ghast', 'ripple', 'pulse', 'dust'), // both forehooves: a double dent and a dull crack
    ghast_leap: mine('ghast', 'dash', 'drag', 'dust'), // the leap's track, muzzle first
    ghast_maul: mine('ghast', 'crescent', 'drag', 'none'), // the muzzle tearing from its right
    ghast_maul_2: mine('ghast', 'crescent', 'snap', 'frost'), // and back from its left, quicker
    ghast_maul_3: mine('ghast', 'ripple', 'settle', 'dust'), // the hop onto both hind hooves
    ghast_cough: mine('ghast', 'plume', 'bloom', 'frost'), // the coughing gutturals, a breath in the cold
    ghast_fling: mine('ghast', 'glint', 'snap', 'dust'), // the kicked shard of bone
  },
  zoog: { // (2026-12-21, Phase 16a)
    zoog_nibble: mine('zoog', 'jaws', 'snap', 'none'), // a tiny nick at the ankle
    zoog_pounce: mine('zoog', 'splat', 'settle', 'down'), // both splayed hands' print
    zoog_worry: mine('zoog', 'rake', 'snap', 'none'), // one hand's scratch
    zoog_worry_2: mine('zoog', 'rake', 'drag', 'none'), // the other's, dragged
    zoog_worry_3: mine('zoog', 'jaws', 'drag', 'down'), // the late bite
    zoog_dart: mine('zoog', 'dash', 'drag', 'down'), // the dart out of the grass
    zoog_spring: mine('zoog', 'ripple', 'settle', 'dust'), // the landing in a splash of leaf litter
    zoog_flutter: mine('zoog', 'swirl', 'flutter', 'none'), // the fluttering speech
    zoog_eyes: mine('zoog', 'eye', 'pulse', 'none'), // the eyes alone, unblinking
  },
  night_gaunt: { // (2026-12-21, Phase 16a)
    gaunt_tickle: mine('night_gaunt', 'rake', 'drag', 'none'), // the paw's trailing fingers
    gaunt_lash: mine('night_gaunt', 'lash', 'drag', 'none', 'dash'), // the barbed tail's half-circle, the barb at the wound
    gaunt_clutch: mine('night_gaunt', 'jaws', 'settle', 'none'), // both paws closing
    gaunt_knead: mine('night_gaunt', 'jaws', 'pulse', 'none'), // and kneading, cold and slow
    gaunt_swoop: mine('night_gaunt', 'crescent', 'flutter', 'none'), // the horns' stoop
    gaunt_drop: mine('night_gaunt', 'ripple', 'snap', 'dust'), // the stone where it falls
    gaunt_blank: mine('night_gaunt', 'swirl', 'settle', 'none'), // the blank where a face ought to be
  },
  moon_beast: { // (2026-12-21, Phase 16a)
    moonbeast_cuff: mine('moon_beast', 'splat', 'snap', 'ichor'), // the fore paw's wet slap
    moonbeast_feelers: mine('moon_beast', 'lash', 'flutter', 'ichor'), // the quivering fan of feelers
    moonbeast_swell: mine('moon_beast', 'ripple', 'settle', 'ichor', 'splat'), // the body falling forward
    moonbeast_pole: mine('moon_beast', 'dash', 'snap', 'none'), // the pole's thrust
    moonbeast_pole_2: mine('moon_beast', 'dash', 'drag', 'none'), // again
    moonbeast_pole_3: mine('moon_beast', 'ripple', 'pulse', 'dust'), // the heave with all its weight
    moonbeast_javelin: mine('moon_beast', 'glint', 'snap', 'none'), // the javelin's point
    moonbeast_flute: mine('moon_beast', 'swirl', 'bloom', 'none'), // the piping
  },
  man_of_leng: { // (2026-12-21, Phase 16a)
    leng_jab: mine('man_of_leng', 'glint', 'snap', 'none'), // the spear point's thin white streak
    leng_torch: mine('man_of_leng', 'crescent', 'drag', 'ember'), // the torch's arc in sparks
    leng_butt: mine('man_of_leng', 'splat', 'settle', 'dust'), // the horns under the turban
    leng_rush: mine('man_of_leng', 'dash', 'drag', 'dust'), // the clumping rush, spear first
    leng_dance: mine('man_of_leng', 'crescent', 'flutter', 'ember'), // the dance's torch sweep
    leng_dance_2: mine('man_of_leng', 'glint', 'drag', 'none'), // the spear coming back the other way
    leng_dance_3: mine('man_of_leng', 'ripple', 'settle', 'dust'), // the leap and the stamp of both hooves
    leng_javelin: mine('man_of_leng', 'dash', 'snap', 'none'), // the iron javelin
    leng_brand: mine('man_of_leng', 'plume', 'bloom', 'ember'), // the torch burning where it lands
  },
  cat_from_saturn: { // (2026-12-21, Phase 16a)
    saturn_bite: mine('cat_from_saturn', 'jaws', 'snap', 'none'), // the jaws at the leg
    saturn_pin: mine('cat_from_saturn', 'splat', 'settle', 'none'), // both fore paws coming down
    saturn_spring: mine('cat_from_saturn', 'dash', 'drag', 'mote'), // the low spring
    saturn_rake: mine('cat_from_saturn', 'rake', 'drag', 'none'), // a fore paw's rake
    saturn_rake_2: mine('cat_from_saturn', 'rake', 'snap', 'mote'), // the other's
    saturn_rake_3: mine('cat_from_saturn', 'ripple', 'pulse', 'none'), // the kick of both hind paws
    saturn_yowl: mine('cat_from_saturn', 'swirl', 'bloom', 'mote'), // the long yowl
    saturn_stare: mine('cat_from_saturn', 'eye', 'pulse', 'mote'), // the violet eyes
  },
  wamp: { // (2026-12-21, Phase 16b)
    wamp_snap: mine('wamp', 'jaws', 'snap', 'none'), // the wide jaws' click
    wamp_slap: mine('wamp', 'splat', 'settle', 'dust'), // the web's wet print
    wamp_hop: mine('wamp', 'dash', 'drag', 'dust'), // the hop's track
    wamp_gnaw: mine('wamp', 'jaws', 'drag', 'none'), // the jaws worrying one way
    wamp_gnaw_2: mine('wamp', 'jaws', 'flutter', 'none'), // and the other
    wamp_gnaw_3: mine('wamp', 'jaws', 'pulse', 'dust'), // the late tear
    wamp_muck: mine('wamp', 'splat', 'bloom', 'dust'), // the clod of grave-muck where it bursts
    wamp_croak: mine('wamp', 'swirl', 'bloom', 'none'), // the croak
  },
  gnorri: { // (2026-12-21, Phase 16b)
    gnorri_fin: mine('gnorri', 'crescent', 'drag', 'brine'), // the fin's edge, cutting across
    gnorri_set: mine('gnorri', 'ripple', 'settle', 'dust'), // both palms setting a block
    gnorri_surge: mine('gnorri', 'dash', 'drag', 'brine'), // the surge, shoulders low
    gnorri_build: mine('gnorri', 'splat', 'snap', 'brine'), // a hand's slap
    gnorri_build_2: mine('gnorri', 'splat', 'drag', 'brine'), // the other hand's
    gnorri_build_3: mine('gnorri', 'ripple', 'pulse', 'dust'), // both palms driving the stone home
    gnorri_brine: mine('gnorri', 'splat', 'bloom', 'brine', 'ripple'), // the brine: the creature's own line, as it was drawn
    gnorri_stone: mine('gnorri', 'ripple', 'snap', 'dust'), // the stone of its labyrinth striking
  },
  being_of_ib: { // (2026-12-21, Phase 16b)
    ib_lips: mine('being_of_ib', 'splat', 'snap', 'none'), // the flabby lips' wet smack
    ib_platter: mine('being_of_ib', 'ripple', 'settle', 'ember'), // the platter coming down flat, sparks off its flame
    ib_lurch: mine('being_of_ib', 'splat', 'bloom', 'ichor'), // the soft body falling
    ib_dance: mine('being_of_ib', 'crescent', 'flutter', 'none'), // a paw's swing
    ib_dance_2: mine('being_of_ib', 'crescent', 'drag', 'none'), // and back
    ib_dance_3: mine('being_of_ib', 'ripple', 'pulse', 'none'), // both soft feet stamping
    ib_flame: mine('being_of_ib', 'plume', 'bloom', 'ember'), // the uncouth flame, burning where it lands
    ib_mist: mine('being_of_ib', 'plume', 'settle', 'spore'), // the mist: the creature's own line, as it was drawn
  },
  gug: { // (2026-12-21, Phase 16b)
    gug_talons: mine('gug', 'rake', 'drag', 'none'), // two paws' talons across
    gug_fists: mine('gug', 'ripple', 'pulse', 'dust'), // two paws pounding the ground: the creature's own line, as it was drawn
    gug_seize: mine('gug', 'jaws', 'settle', 'none'), // two paws closing
    gug_jaws: mine('gug', 'jaws', 'snap', 'none'), // the upright mouth, side to side
    gug_stone: mine('gug', 'ripple', 'snap', 'dust'), // the standing stone striking
    gug_grimace: mine('gug', 'eye', 'pulse', 'none'), // the face that is its speech
  },
  dhole: { // (2026-12-21, Phase 16b; it has no teeth, so no blow of its own leaves their mark)
    dhole_maw: mine('dhole', 'splat', 'snap', 'ichor'), // the blunt end's wet suck
    dhole_length: mine('dhole', 'ripple', 'settle', 'dust'), // the slippery length falling
    dhole_writhe: mine('dhole', 'lash', 'drag', 'none'), // the wriggle, convex
    dhole_writhe_2: mine('dhole', 'lash', 'flutter', 'none'), // and concave
    dhole_writhe_3: mine('dhole', 'splat', 'settle', 'dust'), // the nuzzling, soft and heavy
    dhole_slime: mine('dhole', 'splat', 'bloom', 'ichor'), // the slime where it bursts
    dhole_tunnel: mine('dhole', 'ripple', 'drag', 'dust'), // the ridge of earth going under you
  },
  shantak: { // (2026-12-21, Phase 16b)
    shantak_bite: mine('shantak', 'jaws', 'snap', 'none'), // the horse's teeth
    shantak_buffet: mine('shantak', 'crescent', 'flutter', 'dust'), // both wings' gust
    shantak_stoop: mine('shantak', 'ripple', 'settle', 'dust'), // the clawed feet landing
    shantak_skim: mine('shantak', 'dash', 'drag', 'none'), // the low skim, chest first
    shantak_toss: mine('shantak', 'crescent', 'drag', 'none'), // the long head tossed
    shantak_toss_2: mine('shantak', 'crescent', 'snap', 'none'), // and back
    shantak_toss_3: mine('shantak', 'jaws', 'pulse', 'none'), // the late bite
    shantak_scream: mine('shantak', 'swirl', 'bloom', 'none'), // the scream
    shantak_nitre: mine('shantak', 'glint', 'snap', 'none'), // rime and nitre: the three shards are the frost, and shed no more of it
  },
  venusian_man_lizard: { // (2026-12-22, Phase 18a)
    eryx_thrust: mine('venusian_man_lizard', 'dash', 'snap', 'none', 'glint'), // the sword's point, straight in
    eryx_cut: mine('venusian_man_lizard', 'crescent', 'drag', 'none', 'glint'), // the sword's edge, all the way across
    eryx_tread: mine('venusian_man_lizard', 'ripple', 'bloom', 'brine'), // a sucker foot stamped down, the wet pressed out
    eryx_tread_2: mine('venusian_man_lizard', 'splat', 'settle', 'brine'), // the other, with its whole weight
    eryx_dart: mine('venusian_man_lizard', 'dash', 'snap', 'ichor'), // the dart's one stitch, a drop off its wet head
    eryx_mirth: mine('venusian_man_lizard', 'lash', 'flutter', 'none'), // four tentacles swaying: its laugh
  },
  yekubian: { // (2026-12-22, Phase 18a; it has no eye, so no blow of its own leaves that mark)
    yekub_rake: mine('yekubian', 'rake', 'snap', 'none'), // one fore leg's claws
    yekub_clasp: mine('yekubian', 'jaws', 'drag', 'ichor'), // the front pair closing
    yekub_topple: mine('yekubian', 'ripple', 'settle', 'dust'), // the raised length falling
    yekub_topple_2: mine('yekubian', 'crescent', 'drag', 'dust'), // the tail's fan coming round
    yekub_spark: mine('yekubian', 'glint', 'snap', 'mote'), // the thread of lightning
    yekub_mirror: mine('yekubian', 'glint', 'pulse', 'mote'), // the mirror, flashed twice
  },
  rat_swarm: { rats_devour: mine('rat_swarm', 'dash', 'flutter', 'down') }, // (2026-12-02, Phase 3) its one blow is its creature's line: nips, fluttering, fur
  moon_bog_wraith: { // (2026-12-02, Phase 3)
    wraith_pipes: mine('moon_bog_wraith', 'plume', 'bloom', 'frost', 'swirl'), // the piping: the creature's own line, bog-mist and moonlight
    wraith_beckon: mine('moon_bog_wraith', 'swirl', 'drag', 'mote'), // the beckoning arms: a ring drawn in toward it, motes of the moon
    wraith_drown: mine('moon_bog_wraith', 'swirl', 'settle', 'brine'), // drawn under: the vortex of bubbles, the bog's water falling back
  },
  voice_in_the_tomb: { // (2026-12-06: the hand replaced by the tale's gases, docs/CREATURE_REVIEWS.md §9)
    tomb_voice: mine('voice_in_the_tomb', 'plume', 'settle', 'ash', 'swirl'), // the voice welling up: the creature's own line, as it was drawn
    tomb_gases: mine('voice_in_the_tomb', 'plume', 'bloom', 'ash'), // the "effluence of miasmal gases": a wisp swelling out of the aperture, grey flecks (not the pale motes it had: nothing in it is lit)
  },
  thousand_young: { // (2026-12-08, Phase 11)
    young_snap: mine('thousand_young', 'jaws', 'snap', 'ichor'), // the hidden maw snapping shut, black spittle
    young_lash: mine('thousand_young', 'lash', 'drag', 'ichor'), // the tentacles whipped wide, one stroke behind another
    young_trample: mine('thousand_young', 'ripple', 'snap', 'dust'), // one cloven hoof slammed down: a ring in the earth
    young_trample_2: mine('thousand_young', 'ripple', 'settle', 'dust'), // both hooves crashing down off the rear, the ground settling
    young_charge: mine('thousand_young', 'dash', 'drag', 'dust'), // the low charge on its hooves, earth thrown up
    young_ichor: mine('thousand_young', 'splat', 'settle', 'ichor'), // the black gout bursting where it falls and sinking
    young_bleat: mine('thousand_young', 'swirl', 'bloom', 'none'), // the Goat's bray: a ring swelling out of the woods' dark
  },
  being_from_beyond: { // (2026-12-02, Phase 3)
    being_devour: mine('being_from_beyond', 'splat', 'bloom', 'ichor'), // it closes over: a blot of its ink swelling where it falls
    being_quiver: mine('being_from_beyond', 'ripple', 'pulse', 'ichor'), // it quivers all round: a ring run out twice, as its jelly shakes
    being_drift: mine('being_from_beyond', 'plume', 'drag', 'ichor', 'swirl'), // it goes through him: its ink drawn out along its way, turning where it passed
  },
  // The allies (2026-12-24, Phase 21)
  nodens: {
    nodens_hand: mine('nodens', 'crescent', 'drag', 'mote'), // the hand's long arc over the rim
    nodens_palm: mine('nodens', 'ripple', 'settle', 'mote', 'glint'), // the palm flat on the ground, the flames' sparks about it
    nodens_dolphins: mine('nodens', 'dash', 'drag', 'brine'), // a dolphin's snout driven in
    nodens_dolphins_2: mine('nodens', 'dash', 'snap', 'brine'), // the other's
    nodens_dolphins_3: mine('nodens', 'ripple', 'pulse', 'brine', 'splat'), // the shell let fall
    nodens_ribbons: mine('nodens', 'swirl', 'bloom', 'mote', 'glint'), // the ribbons where they strike: the creature's own line, as it was drawn
    nodens_bellow: mine('nodens', 'ripple', 'bloom', 'none'), // the bellow: the ring of a voice, and nothing shed
    nodens_thunder: mine('nodens', 'ripple', 'pulse', 'dust'), // the thunder running along the ground
  },
  tritons: {
    triton_fluke: mine('tritons', 'crescent', 'drag', 'brine'), // the fluke's wide low arc
    triton_conch: mine('tritons', 'dash', 'snap', 'none', 'glint'), // the shell's point, straight down
    triton_sport: mine('tritons', 'crescent', 'snap', 'brine'), // the slap
    triton_sport_2: mine('tritons', 'splat', 'snap', 'brine'), // the slap back, higher
    triton_sport_3: mine('tritons', 'splat', 'settle', 'brine', 'ripple'), // the whole tail brought down out of the roll
    triton_dart: mine('tritons', 'dash', 'drag', 'brine'), // shoulders first, as a fish goes
    triton_blast: mine('tritons', 'ripple', 'snap', 'brine', 'dash'), // the knot of air and spray: the creature's two marks, turned about
    triton_tune: mine('tritons', 'swirl', 'bloom', 'brine'), // the tune winding out
  },
  cats_of_ulthar: {
    ulthar_bite: mine('cats_of_ulthar', 'jaws', 'snap', 'none'), // the nip, and nothing shed
    ulthar_throat: mine('cats_of_ulthar', 'jaws', 'settle', 'down', 'rake'), // up at the throat with both forepaws, and held
    ulthar_cuff: mine('cats_of_ulthar', 'rake', 'snap', 'none'), // the left, claws out
    ulthar_cuff_2: mine('cats_of_ulthar', 'rake', 'snap', 'down'), // the right, faster, and fur comes with it
    ulthar_cuff_3: mine('cats_of_ulthar', 'rake', 'flutter', 'down', 'jaws'), // all of him, a ball of fur and feet
    ulthar_spring: mine('cats_of_ulthar', 'dash', 'drag', 'dust', 'rake'), // flat along the ground
    ulthar_leap: mine('cats_of_ulthar', 'eye', 'snap', 'down', 'rake'), // down out of the dark: the eyes are seen first
    ulthar_clan: mine('cats_of_ulthar', 'eye', 'pulse', 'down', 'jaws'), // the clan's: the creature's own line, seven times
  },
  pickman: {
    pickman_butt: mine('pickman', 'dash', 'drag', 'none'), // the butt's stroke across, as a stick of charcoal is dragged
    pickman_lever: mine('pickman', 'glint', 'settle', 'dust', 'ripple'), // iron on stone: a cold light, and the ground ringing under it
    pickman_gnaw: mine('pickman', 'dash', 'snap', 'none'), // the jab
    pickman_gnaw_2: mine('pickman', 'rake', 'drag', 'ash'), // the claws hooked round behind it
    pickman_gnaw_3: mine('pickman', 'jaws', 'snap', 'ichor', 'splat'), // the bite, wet
    pickman_thrust: mine('pickman', 'dash', 'snap', 'dust', 'glint'), // the point at the length of his arm
    pickman_javelin: mine('pickman', 'glint', 'snap', 'none', 'dash'), // the point where it goes in
    pickman_meep: mine('pickman', 'dash', 'settle', 'dust', 'ripple'), // the javelins standing in the ground
  },
  nasht_kaman_thah: {
    nasht_flame: mine('nasht_kaman_thah', 'plume', 'snap', 'ember'), // the tongue, where it goes in
    nasht_pillar: mine('nasht_kaman_thah', 'plume', 'settle', 'ember', 'ripple'), // the pillar standing, and the ground lit under it
    nasht_ward: mine('nasht_kaman_thah', 'ripple', 'bloom', 'ember', 'plume'), // low fire opening round them
    nasht_palms: mine('nasht_kaman_thah', 'swirl', 'bloom', 'none'), // no fire in it: a turning of the air
    nasht_step: mine('nasht_kaman_thah', 'plume', 'drag', 'ember', 'swirl'), // one upright tongue, and gone
  },
  yithian_archivist: {
    archive_nip: mine('yithian_archivist', 'dash', 'snap', 'none'), // a rap of the shut nipper
    archive_case: mine('yithian_archivist', 'sigil', 'settle', 'dust', 'ripple'), // "decorated with mathematical designs": one of the case's figures where it lands, and the dust it raises
    archive_clack: mine('yithian_archivist', 'dash', 'drag', 'none'), // a click on one side
    archive_clack_2: mine('yithian_archivist', 'sigil', 'snap', 'none'), // the case, flat, from the other
    archive_clack_3: mine('yithian_archivist', 'sigil', 'bloom', 'dust', 'dash'), // both, the full stop
    archive_reach: mine('yithian_archivist', 'dash', 'pulse', 'none', 'ripple'), // the end of a long limb
    archive_thought: mine('yithian_archivist', 'glint', 'bloom', 'mote', 'eye'), // the mirror's one round glint, and what looks out of it
  },
};

/** The blow of roster id `id` (as it strikes `move`, if that attack has a line of its own), or undefined for a horror and anything not drawn this way. */
export const blowOf = (id: string | undefined, move?: string | null): FoeBlow | undefined => (id ? (move && OWN_BLOWS[id]?.[move]) || FOE_BLOWS[id] : undefined);
