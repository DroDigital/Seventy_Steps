/**
 * The sounds a creature's clips mark as their own (2026-12-19, asked for: a boss's change of phase "smooth but visceral", and "specialized
 * sound design should accompany these phases"; docs/CREATURE_MODELS.md §8, docs/BOSS_WEIGHT.md "How they are heard"). A clip's marker
 * `snd_<name>` (render/models/modelMarks.ts) plays `CLIP_SOUNDS[creature][name]`: a recorded set (data/samples.ts), heard from the body,
 * placed and walled as every placed sound is, `range` metres at most. Every marker a model's clips carry has its sound here
 * (tests/creatureFoley.test.ts). Data only.
 */

import type { SampleSetId } from './samples';

export interface ClipSound {
  set: SampleSetId;
  gain: number; // over the set's own level
  range: number; // metres it is heard to
}

const near = (set: SampleSetId, gain = 1): ClipSound => ({ set, gain, range: 28 }); // a body's own sound: a man's, close
const far = (set: SampleSetId, gain = 1): ClipSound => ({ set, gain, range: 48 }); // its change of phase: over the arena

export const CLIP_SOUNDS: Readonly<Record<string, Readonly<Record<string, ClipSound>>>> = {
  wilbur_whateley: { // (rework 1, his `phase`: the coat strained and burst, the feelers gushing out of his belly, the saurian legs cracking as they swell, the hip eyes opening)
    strain: near('coatStrain'),
    burst: far('coatBurst'),
    spill: far('tentacleSpill'),
    crack: far('boneSwell'),
    eyes: near('eyelidPeel'),
  },
  black_man: { // (2026-12-23, his arrival: "there was a clicking whenever he changed position", as his walk clicks, data/creatureSteps.ts)
    step: near('click', 1.5),
  },
  charles_le_sorcier: { // (rework 2, his `phase`: the elixir fails in him; he retches blood, his skin withers on the bone, he draws the phial, his bent spine cracks straight and he hisses)
    retch: near('bloodRetch'),
    wither: near('skinWither'),
    phial: near('phialDraw'),
    crack: far('spineCrack'),
    hiss: far('serpentHiss'),
  },
  whisperer: { // (rework 3, his change into the Mi-Go, on its `whisperer_unfold`: the gown strains over what swells in it and is torn open with the waxen face, the jointed limbs crack out pair by pair, the wings snap taut and fill, and it gives its buzzing cry)
    strain: near('gownStrain'),
    tear: far('gownTear'),
    limbs: far('chitinUnfold'),
    wings: far('membraneSnap'),
    beat: far('wingThump'),
    buzz: far('buzzCry'),
  },
  flying_polyp: { // (rework 4, the Polyp Swarm's `phase` alone, flying_polyp_boss.s7m: it draws the air in, two throats tear open in black blood, their lids peel back, and the new throats take up the whistle; the standard Flying Polyp marks none)
    draw: far('polypDraw'),
    split: far('polypSplit'),
    tear: far('polypTear'),
    gush: far('polypGush'),
    lids: near('polypLids'),
    chorus: far('polypChorus'),
  },
  father_dagon: { // (the boss rework programme, his `phase`: the scales split along his flanks and the ichor comes, he heaves up out of the flood and the water falls from him, the sail's spines snap erect down his back, the gill covers rip open, and he gives the three measured sounds)
    split: far('scaleSplit'),
    gush: near('ichorGush'),
    heave: far('deepHeave'),
    cascade: far('waterCascade'),
    spines: far('finSpines'),
    gills: near('gillFlare'),
    call: far('measuredCall'),
  },
  colossus_pyramids: {
    sandstrain: far('sandstrain'),
    hookclack: near('hookclack'),
    pitbellow: far('pitbellow'),
    sandshed: far('sandshed'),
  },
  mother_hydra: { // (her rework, her `phase`: she sinks and the hide of her back strains, four eel necks tear out of it one after another in ichor, each lashes as it comes whole, and all four hiss as she rises to her height)
    strain: near('fleshStrain'),
    tear: far('fleshTear'),
    unfurl: far('neckLash'),
    hiss: far('eelHiss'),
    rear: near('eelHiss', 0.7), // (her eels' bite, `hydra_eels`: they hiss as they stand over her...
    snap: near('neckLash', 0.85), // ...and each pair lashes as it strikes)
  },
  nug: { // (Phase 15d, its `phase`: the mound clenches and its folds split black, then it lets the breath out; its arrival heaves as the ground erupts)
    clench: near('fleshStrain'),
    out: far('deepHeave'),
    heave: far('deepHeave', 0.8),
  },
  yeb: { // (Phase 15d, its `phase`: the plates' inside edges fold down over the eye, and the cleft opens again; its arrival lifts it off its talons)
    fold: near('chitinUnfold'),
    open: far('membraneSnap', 0.8),
    lift: near('hookclack', 0.8),
  },
  terrible_old_man: { // (the boss rework programme, his `phase`: he bears down on the cane, the stoop lets go bone by bone as he straightens to his height, he draws breath, sets the cane down and chuckles)
    creak: near('caneStrain'),
    crack: far('oldSpineCrack'),
    breath: near('oldBreath'),
    cane: far('caneKnock'),
    laugh: near('oldChuckle'),
  },
  lilith: { // (the boss rework programme, her `phase`: the wings drawn tight, then unfolding joint by joint, the membrane snapped taut, and her titter on the break)
    rustle: near('lilithWingRustle'),
    creak: near('lilithWingCreak'),
    unfurl: far('lilithUnfurl'),
    snap: far('lilithWingSnap'),
    titter: far('lilithTitter'),
  },
  shoggoth: { // (the boss rework programme, the Elder's `phase`: the mass drawn in and heaving, the piping cry on the break, eyes blistering up in waves, mouths torn open, and the new bulk slumping)
    gather: near('shoggothGather'),
    tekeli: far('shoggothTekeli'),
    erupt: far('shoggothErupt'),
    tear: far('shoggothTear'),
    settle: near('shoggothSettle'),
  },
  ephraim_waite: { // (the boss rework programme, his `phase`: Asenath struck rigid with a gasp, her cry roughening into his on the break, her spine creaking into his stoop, the knuckles cracking as her hands hook into his grip, and his rasping breath)
    gasp: near('ephraimGasp'),
    exchange: far('ephraimExchange'),
    creak: near('ephraimCreak'),
    knuckle: near('ephraimKnuckle'),
    rasp: near('ephraimRasp'),
  },
  dr_munoz: { // (the boss rework programme, his `phase`: the room's pump knocking and dying, his choked cry on the break, his flesh slackening, his dark blood seeping and dripping, and the rattle in his throat as he rises by will)
    pump: far('munozPump'),
    cry: far('munozCry'),
    slacken: near('munozSlacken'),
    seep: near('munozSeep'),
    rattle: near('munozRattle'),
  },
  hypnos: { // (Phase 16c, his `phase`: the sleeper's deep breath, the gasp as he starts awake, his hair and beard withering white, and the clock that was not theirs striking far off)
    breath: near('hypnosBreath'),
    gasp: far('hypnosGasp'),
    wither: near('hypnosWither'),
    clock: far('hypnosClock'),
  },
  high_priest: { // (Phase 16c, its silk slipping, on `priest_slip`: the silk straining over what swells in it, a paw bared, the robes sliding down in a heap, the bulk heaving up and its paws set down; and the merchant's lamp, groped for in the silk and lit, `phase@2`)
    strain: near('priestStrain'),
    bare: near('priestBare'),
    slide: far('priestSlide'),
    heave: far('priestHeave'),
    paws: far('priestPaws'),
    grope: near('priestGrope'),
    lamp: near('priestLamp'),
  },
  star_spawn: { // (2026-12-22, Phase 17a, no cry: its suckers letting go of the stone as it lifts its arms, its siphon's breath, soft at rest and loud as it rises or dies, and the emptied bag coming down)
    peel: near('slime', 0.8),
    sigh: near('gust', 0.35),
    breath: near('gust', 0.9),
    slap: far('splat', 1.3),
  },
  ghatanothoa: { // (2026-12-22, Phase 17b: the grind of its hide over stone, the wet click of a lid, its skirt let go of the floor, its tentacles' lash and slap, the whole heap of it let down; and the trunk's long breath before its roar)
    grind: near('moundGrind', 0.9),
    lid: near('moundLid'),
    suck: near('slime', 1.1),
    lash: far('neckLash'),
    slap: far('splat', 1.5),
    strain: far('fleshStrain', 1.2),
    crush: far('moundCrush'),
    breath: far('trunkBreath'),
    roar: far('trunkRoar'),
  },
  cthulhu: { // (Phase 17c: the haul of his bulk and what settles after it, his palms on the stones, his feelers' lash, his claws dragged over the paving; his wings coming unstuck, filling and beaten; the court foundering under him and the sea about his breast; the *Alert* through his head, and what draws together after)
    heave: far('deepHeave'),
    slop: far('cthulhuSlop'),
    drag: near('cthulhuSlop', 0.6),
    creep: near('slime', 0.8),
    paw: far('cthulhuPaw'),
    mass: far('moundCrush'),
    lash: far('neckLash', 1.2),
    rake: far('moundGrind', 1.1),
    grind: far('moundGrind', 0.9),
    strain: far('fleshStrain'),
    breath: far('trunkBreath', 0.8),
    peel: far('cthulhuPeel'),
    fill: far('membraneSnap'),
    wings: far('wingThump', 1.2),
    gust: far('greatGust'),
    wave: far('waterCascade'),
    water: far('waterCascade', 0.7),
    founder: far('waterCascade', 1.2),
    burst: far('cthulhuBurst'),
    seethe: far('cthulhuSeethe'),
  },
  bokrug: { // (Phase 16d, his `phase`: the stone he has lain in straining over him and cracking across, the bellow he wakes on, and the great fin going up web after web)
    strain: near('bokrugStrain'),
    crack: far('bokrugCrack'),
    bellow: far('bokrugBellow'),
    fin: near('bokrugFin'),
  },
  great_ones: { // (Phase 16d, its `phase`, "I am falling into the sky!": the wind that gathers up its gown, and the howl it is torn off the ground with)
    gust: near('greatGust'),
    howl: far('greatHowl'),
  },
  rhan_tegoth: { // (Phase 18b: at his arrival the small mouths at their meal, the lids opening, the breath he draws and his sniffing toward you; in his `phase` the mouths fastening as one, the hide wrung and cracking, the breath, the trumpet on the break, the hide flung down and gone to flakes, and his weight coming onto six feet)
    drink: near('rhanDrink'),
    suck: near('rhanSuck', 0.7), // (at rest over his meal, and what the embrace takes)
    lids: near('polypLids', 0.7),
    draw: near('rhanFill', 0.7),
    sniff: near('rhanSniff'),
    fasten: far('rhanDrink', 1.1),
    wring: far('rhanWring'),
    crack: far('rhanCrack'),
    fill: far('rhanFill'),
    trumpet: far('rhanTrumpet'),
    flop: far('rhanFlop'),
    crumble: near('rhanCrumble'),
    heave: far('priestHeave'),
  },
  hastur: { // (Phase 18c: his hem dragged as he goes, a crack to each strip he throws, the wind in the mantle as he fills it; at his arrival the heap lifted up full; in his `phase` the dark in the hood stirring and the face drawn straight with a small dry sound, in his `phase@2` the mantle parted and the tatters let go; at his end, the cloth falling in with nobody in it)
    drag: near('hasturDrag'),
    lash: far('hasturLash', 0.8),
    wind: far('hasturWind'),
    stir: far('hasturStir'),
    dry: far('hasturDry'),
    part: far('hasturPart'),
    sink: far('hasturSink'),
    rise: far('hasturRise'),
  },
  zkauba: { // (Phase 19a: the clock he carries nowhere to be seen, very quiet, about him; at his arrival its door, the wax gone sideways and put straight, and the key; on `zkauba_unmask` the hush, the wax, a mitten dropped, the claw coming on out of the sleeve, the ribs under the coat, its seams, the mask on the ground, the clothes falling in a heap, the rattle he comes down into his own shape with and the key turned over)
    tick: near('zkaubaClock', 0.3),
    joint: near('click', 0.5), // (the second body's, at each step)
    clock: far('zkaubaClock'),
    wax: near('eyelidPeel', 0.7),
    buzz: near('zkaubaBuzz'),
    hush: near('zkaubaBuzz', 0.7),
    mitten: near('hasturDry', 0.6),
    reach: near('zkaubaRattle', 0.6),
    ribs: near('coatStrain', 0.8),
    seams: far('zkaubaSeams'),
    mask: far('zkaubaMask'),
    heap: far('hasturSink', 0.6),
    rattle: far('zkaubaRattle', 1.1),
    key: far('zkaubaKey'),
  },
  zann_window_thing: { // (Phase 19b: the shutter banging on the house wall, the casements creaking, and now and then the one calm note out of the west; the room's air drawn out before the gale, the casements thrown and the sheets caught up; a hush before the bow and the chord; at his coming the viol heard first, then the chair set down on the sill; at the end the string, the dark going out with the wind, the sheets falling, and the window shut)
    shutter: far('zannShutter'),
    glass: far('zannGlass', 0.8),
    paper: near('zannPaper'),
    draw: far('zannDraw'),
    gust: far('greatGust', 0.7),
    west: far('zannWest'),
    creak: near('creak', 0.8),
    hush: near('zannDraw', 0.6),
    string: near('zannSnap', 0.35),
    viol: far('zannViol'),
    chair: far('zannChair'),
    snap: far('zannSnap'),
    out: far('zannDraw'),
    shut: far('zannShutter', 1.1),
  },
  umr_at_tawil: { // (Phase 19c: a deep beat out of the metal, the cold hum of the light in it, the whole cloth taken through the air, what the sphere does as it wakes and as it stops, and the chanting that "followed no rhythm of earth" while the ritual lasts; he has no step and no voice)
    pulse: near('umrPulse'),
    hum: near('umrHum'),
    swing: near('umrSwing'),
    wake: far('umrWake'),
    chant: far('chant', 0.8),
  },
};
