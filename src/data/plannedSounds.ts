/**
 * The recordings the game is ready for (round 40): sounds that a recording improves on the recipe that stood for them (a recipe that stays beneath one is itself a recording since 2026-12-31: data/recordedAs.ts).
 * Most have been found, CC0, on Freesound (public/audio/CREDITS.md); those with no files yet (pipeDraw) wait to be made
 * with Suno Sounds, from the prompt each carries. A recording improves on the recipe that stands in for it now (data/foleySounds.ts, data/doorSounds.ts). Each is a set of takes, named
 * `<file>1`, `<file>2` under public/audio/sfx. The game plays nothing of them until the files are there: drop them in,
 * credit them in public/audio/CREDITS.md, run `python3 tools/audio_levels.py`, and each stands in front of the recipe it
 * answers (which stays beneath it, a third as loud, so what a recording lacks the recipe lends). A set marked `fit` is
 * played faster or slower to last exactly as long as the motion it sounds with (a door's swing, the mist's walk).
 * The horse's (round 59) are the mounts' own foley, found on Freesound as CC0, and stand alone (`under: 0`) in front of the recipes in data/mountSounds.ts.
 * Each carries the prompt to make it with Suno Sounds (those with no takes yet are the ones to make). Gains place the recorded takes in front of the recipe's level (tests/soundMix.test.ts). Data only.
 */

export interface Planned {
  id: string;
  file: string; // under sfx/, before the take's number
  takes: number;
  gain: number; // the set's level, as data/samples.ts sets are
  for: readonly string[]; // the recipes (by key: render/audio/gameAudio.ts `recipe`) it stands in front of
  seconds: readonly [number, number]; // how long to make it
  fit?: boolean; // played to last as long as its motion
  under?: number; // the share of its recipe that stays beneath it (a third unless said; 0 for a voice, where a recipe beneath would only muddy a recording)
  prompt: string; // for Suno Sounds, One Shot: sound, action, place, perspective, length
}

const NO_MUSIC = ', no music, no voices';

export const PLANNED: readonly Planned[] = [
  { id: 'doorOakOpen', file: 'door_oak_open', takes: 3, gain: 0.23, for: ['door:oak:open', 'door:lacquer:open', 'door:bronze:open'], seconds: [0.7, 1.1], fit: true, prompt: `Heavy old oak door creaking open slowly on dry iron hinges, the latch lifting first, a deep wooden groan, empty stone corridor, close perspective, 1 second duration${NO_MUSIC}` },
  { id: 'doorOakClose', file: 'door_oak_close', takes: 3, gain: 0.79, for: ['door:oak:close', 'door:lacquer:close', 'door:bronze:close'], seconds: [0.7, 1.1], fit: true, prompt: `Heavy old oak door swinging shut and meeting its frame with a dull wooden thud, an iron latch dropping into its keeper, empty stone corridor, close perspective, 1 second duration${NO_MUSIC}` },
  { id: 'doorIronOpen', file: 'door_iron_open', takes: 3, gain: 0.29, for: ['door:iron:open', 'door:timber:open'], seconds: [0.5, 0.8], fit: true, prompt: `Rusted iron grille gate dragged open, a bolt drawn back first, then one long shrieking squeal of dry hinges, damp crypt, close perspective, 0.7 second duration${NO_MUSIC}` },
  { id: 'doorIronClose', file: 'door_iron_close', takes: 3, gain: 0.97, for: ['door:iron:close', 'door:timber:close'], seconds: [0.8, 1.4], fit: true, prompt: `Rusted iron gate slamming shut, one hard clang of metal that rings and fades, a short rattle of its bars, damp crypt, close perspective, 1.2 second duration${NO_MUSIC}` },
  { id: 'doorStoneOpen', file: 'door_stone_open', takes: 3, gain: 0.39, for: ['door:stone:open', 'door:grind:open'], seconds: [1.3, 1.8], fit: true, prompt: `Massive stone slab sliding open across a stone floor, a deep grinding rumble with gritty texture, dust shaken loose, ancient tomb, close perspective, 1.5 second duration${NO_MUSIC}` },
  { id: 'doorStoneClose', file: 'door_stone_close', takes: 2, gain: 0.63, for: ['door:stone:close', 'door:grind:close'], seconds: [1.3, 1.8], fit: true, prompt: `Massive stone slab settling shut, a long low grinding and then one very heavy impact into the floor, dust and grit falling after it, ancient tomb, close perspective, 1.5 second duration${NO_MUSIC}` },
  { id: 'doorFleshOpen', file: 'door_flesh_open', takes: 2, gain: 0.62, for: ['door:flesh:open'], seconds: [0.9, 1.3], fit: true, prompt: `Wet fleshy membrane doors parting slowly, slick squelching and stretching, a deep slow pulse underneath, alien organic cavern, close perspective, 1.1 second duration${NO_MUSIC}` },
  { id: 'doorFleshClose', file: 'door_flesh_close', takes: 3, gain: 0.55, for: ['door:flesh:close'], seconds: [0.9, 1.3], fit: true, prompt: `Wet fleshy valves closing together with a heavy slap and a squelch, a low pulse fading, alien organic cavern, close perspective, 1.1 second duration${NO_MUSIC}` },
  { id: 'doorCloth', file: 'door_cloth', takes: 3, gain: 0.32, for: ['door:cloth:open', 'door:cloth:close'], seconds: [0.5, 0.8], fit: true, prompt: `Heavy velvet curtain drawn aside along a rod, small rings sliding, soft fabric rustle, quiet candlelit room, close perspective, 0.6 second duration${NO_MUSIC}` },
  { id: 'swallow', file: 'swallow', takes: 3, gain: 0.34, for: ['hands:swallow', 'act:gulp'], seconds: [0.4, 0.7], prompt: `A man swallowing a bitter draught, two throat gulps, then a glass bottle set down on stone, close perspective, 0.6 second duration${NO_MUSIC}` },
  { id: 'syringe', file: 'syringe', takes: 2, gain: 0.28, for: ['hands:plunger'], seconds: [0.3, 0.5], prompt: `The plunger of a hypodermic syringe pressed slowly, a thin hiss of liquid and a tiny click at the end, close perspective, 0.4 second duration${NO_MUSIC}` },
  { id: 'flaskBurst', file: 'flask_burst', takes: 3, gain: 0.64, for: ['hands:burst'], seconds: [1, 1.6], prompt: `A glass flask of lamp oil shattering on stone, tinkling shards, a soft whump as the oil ignites, then crackling flames spreading, outdoors at night, medium perspective, 1.3 second duration${NO_MUSIC}` },
  { id: 'coins', file: 'coins', takes: 3, gain: 0.26, for: ['hands:coins'], seconds: [0.4, 0.8], prompt: `A few old copper and silver coins counted one by one into an open palm, small metallic clinks, close perspective, 0.6 second duration${NO_MUSIC}` },
  { id: 'anvil', file: 'anvil', takes: 2, gain: 1.0, for: ['hands:anvil'], seconds: [1.2, 1.6], prompt: `Three hammer blows on an iron anvil, each ringing and fading, the last one ringing longest, a quiet old forge, close perspective, 1.4 second duration${NO_MUSIC}` },
  { id: 'mistPass', file: 'mist_pass', takes: 2, gain: 0.83, for: ['mist:pass'], seconds: [2, 4], fit: true, prompt: `A wall of cold mist parting as someone walks through it, a soft airy swell of wind with faint whispering grain and a low hum underneath, dreamlike and ominous, medium perspective, 3 second duration${NO_MUSIC}` },
  { id: 'mistClose', file: 'mist_close', takes: 2, gain: 0.78, for: ['mist:close'], seconds: [0.8, 1.3], prompt: `Cold mist closing behind someone, one long soft exhale of wind and a low settling hum, dreamlike and ominous, medium perspective, 1 second duration${NO_MUSIC}` },
  { id: 'pipeDraw', file: 'pipe_draw', takes: 2, gain: 0.35, for: ['act:inhale'], seconds: [0.4, 0.7], prompt: `A man drawing on a clay pipe, air through the stem and the soft crackle of burning tobacco, quiet night air, close perspective, 0.6 second duration${NO_MUSIC}` },
  { id: 'pipeBreath', file: 'pipe_breath', takes: 3, gain: 0.14, for: ['act:exhale'], seconds: [0.8, 1.3], prompt: `A man slowly breathing out pipe smoke, one long soft exhale, quiet night air, close perspective, 1 second duration${NO_MUSIC}` },
  { id: 'knifeScrape', file: 'knife_scrape', takes: 3, gain: 0.22, for: ['act:scrape'], seconds: [0.12, 0.3], prompt: `A pocket knife shaving one short stroke along a stick of dry wood, close perspective, 0.2 second duration${NO_MUSIC}` },
  { id: 'quillScratch', file: 'quill_scratch', takes: 3, gain: 0.42, for: ['act:scratch'], seconds: [0.08, 0.2], prompt: `A steel nib scratching a few quick strokes on rough paper, close perspective, 0.15 second duration${NO_MUSIC}` },
  { id: 'keyChime', file: 'key_chime', takes: 2, gain: 0.32, for: ['act:keys'], seconds: [0.2, 0.4], prompt: `A small silver key turned slowly in lamplight, a few tiny bright chimes of its ward, close perspective, 0.3 second duration${NO_MUSIC}` },
  { id: 'vialRing', file: 'vial_ring', takes: 2, gain: 0.16, for: ['act:glass'], seconds: [0.2, 0.4], prompt: `A small glass vial tapped against a lamp, one clear high ring that fades, close perspective, 0.3 second duration${NO_MUSIC}` },
  // the horse (round 59): what the Chariot's draft horse says and does when it is called and while it stands (render/audio/mountAudio.ts)
  { id: 'horseWhinny', file: 'horse_whinny', takes: 4, gain: 0.7, under: 0, for: ['mount:grey:summon'], seconds: [1.3, 2.3], prompt: `A draft horse whinnying once, a long loud call that breaks high and falls away, in a quiet stable yard at night, medium perspective, 2 seconds duration${NO_MUSIC}` },
  { id: 'horseWhicker', file: 'horse_whicker', takes: 3, gain: 0.55, under: 0, for: ['mount:grey:whicker', 'mount:grey:greet'], seconds: [0.6, 1], prompt: `A horse giving one low soft whickering nicker, a breathy shaking call deep in the throat, a quiet stable, close perspective, 0.8 second duration${NO_MUSIC}` },
  { id: 'horseSnort', file: 'horse_snort', takes: 5, gain: 0.65, under: 0, for: ['mount:grey:snort', 'mount:grey:urge'], seconds: [0.5, 1], prompt: `A horse snorting once through its nostrils, a short hard blast of air with a wet flutter in it, quiet night air, close perspective, 0.7 second duration${NO_MUSIC}` },
  { id: 'horseBlow', file: 'horse_blow', takes: 3, gain: 0.85, under: 0, for: ['mount:grey:blow', 'mount:grey:halt'], seconds: [0.45, 0.7], prompt: `A horse blowing out one long soft breath through its nostrils, a low airy huff, quiet night air, close perspective, 0.6 second duration${NO_MUSIC}` },
  { id: 'horseHarness', file: 'horse_harness', takes: 4, gain: 0.9, under: 0, for: ['mount:grey:shake', 'mount:grey:settle', 'mount:grey:toss'], seconds: [1.2, 1.5], prompt: `The harness of a draft horse jingling and rattling as it tosses its head, leather and small iron rings, quiet night air, close perspective, 1.3 second duration${NO_MUSIC}` },
  // the wagon and the motor car (2026-12-23, asked: "improve the sound design of both mounts dramatically"): cut by tools/mount_sounds.py from CC0 recordings of real ones
  { id: 'wagonKnock', file: 'wagon_knock', takes: 6, gain: 0.55, under: 0, for: ['mount:grey:thump'], seconds: [0.2, 0.5], prompt: `The wooden wheel of a farm wagon knocking once against its axle box as it goes over a stone, a dull heavy wooden thump, a country lane, close perspective, 0.4 second duration${NO_MUSIC}` },
  { id: 'wagonRattle', file: 'wagon_rattle', takes: 5, gain: 0.6, under: 0, for: ['mount:grey:jolt', 'mount:automobile:jolt'], seconds: [0.3, 0.7], prompt: `An old wooden wagon jolted hard once, its boards and irons rattling together and settling, a country lane, close perspective, 0.5 second duration${NO_MUSIC}` },
  { id: 'wagonCreak', file: 'wagon_creak', takes: 6, gain: 0.4, under: 0, for: ['mount:grey:creak'], seconds: [0.5, 1], prompt: `The timber frame of an old wagon creaking once as it takes a load, long low and woody, quiet night air, close perspective, 0.8 second duration${NO_MUSIC}` },
  // those he stood by, as they are heard while he goes about (2027-01-02; render/company/companySound.ts): made with ElevenLabs and cut by tools/company_sounds.py. What stood for them in code stood for them only until they were there, and is not laid under them
  { id: 'companyPurr', file: 'company_purr', takes: 2, gain: 1, under: 0, for: ['company:purr'], seconds: [4, 5], prompt: `A small kitten purring steadily, a soft low rattle that swells and sinks with each breath in and out, very close perspective, 5 seconds duration${NO_MUSIC}` },
  { id: 'companyPurrs', file: 'company_purrs', takes: 2, gain: 0.95, under: 0, for: ['company:purrs'], seconds: [4.5, 5], prompt: `A hundred cats purring all about one, each at its own pitch, more felt than heard, close perspective, 5 seconds duration${NO_MUSIC}` },
  { id: 'companyPurrsLong', file: 'company_purrs_long', takes: 2, gain: 0.95, under: 0, for: ['company:purrs:long'], seconds: [15, 16], prompt: `A hundred cats beginning to purr one after another all about one, each at its own pitch, more felt than heard, close perspective, 15 seconds duration${NO_MUSIC}` },
  { id: 'companySpit', file: 'company_spit', takes: 3, gain: 0.62, under: 0, for: ['company:spit'], seconds: [0.6, 1.1], prompt: `A small cat spitting once in fright and anger, a short sharp burst of breath, then a hiss that thins out, close perspective, 1.1 seconds duration${NO_MUSIC}` },
  { id: 'companyPail', file: 'company_pail', takes: 3, gain: 0.62, under: 0, for: ['company:pail'], seconds: [2, 2.5], prompt: `An empty metal bucket tipped over and rolling away on cobblestones, hollow rattling clatter, its handle knocking, outdoors, close perspective, 2.5 seconds duration${NO_MUSIC}` },
  { id: 'companyPot', file: 'company_pot', takes: 3, gain: 0.55, under: 0, for: ['company:pot'], seconds: [0.7, 1.4], prompt: `A clay flowerpot falling from a low wall and breaking on stone, a dull earthen crack, a few shards and some dry earth scattering after it, quiet night, close perspective, 1.4 seconds duration${NO_MUSIC}` },
  { id: 'companyPan', file: 'company_pan', takes: 3, gain: 0.55, under: 0, for: ['company:pan'], seconds: [1.3, 2.4], prompt: `A tin pie pan dropped on a stone doorstep, one bright clatter, then it wobbles on its rim faster and faster until it lies still, quiet street at night, close perspective, 2.4 seconds duration${NO_MUSIC}` },
  { id: 'companyDog', file: 'company_dog', takes: 4, gain: 0.6, under: 0, for: ['company:dog'], seconds: [0.3, 1.3], prompt: `A farm dog barking twice behind a wooden fence, glad and excited, short high barks, outdoors at night, medium perspective, 1.3 seconds duration${NO_MUSIC}` },
  { id: 'companyStirs', file: 'company_stirs', takes: 3, gain: 0.4, under: 0, for: ['company:stirs'], seconds: [1, 1.5], prompt: `A small old brass hand bell stirring by itself, two or three faint muffled tinkles as its clapper swings in a wrapping of cloth, very quiet, close perspective, 1.5 seconds duration${NO_MUSIC}` },
  // ...and what somebody does behind a lit door against the song in the sky: Joe Mazurewicz and Mrs. Herrero pray in their own voices and in their own tongues, whoever else it is has the ninety-first Psalm, and the hymn is "Abide with Me"
  { id: 'companyPrayerPolish', file: 'company_prayer_pl', takes: 2, gain: 1, under: 0, for: ['company:prayer:mazurewicz'], seconds: [11, 13], prompt: 'A Polish workman of fifty-five praying the Hail Mary aloud, fast and by heart, behind a shut door, medium perspective, 12 seconds duration, no music' },
  { id: 'companyPrayerSpanish', file: 'company_prayer_es', takes: 2, gain: 1, under: 0, for: ['company:prayer:herrero'], seconds: [10, 12], prompt: 'An old Spanish landlady praying the Hail Mary aloud, fast and by heart, behind a shut door, medium perspective, 11 seconds duration, no music' },
  { id: 'companyPrayer', file: 'company_prayer', takes: 2, gain: 1, under: 0, for: ['company:prayer'], seconds: [12, 14], prompt: 'A New England deacon of sixty saying the ninety-first Psalm aloud and hoarsely behind a shut door, medium perspective, 12 seconds duration, no music' },
  { id: 'companyHymn', file: 'company_hymn', takes: 2, gain: 1, under: 0, for: ['company:hymn'], seconds: [16, 17], prompt: 'An old woman singing the hymn Abide with Me alone behind a shut door, a plain thin alto, no instruments, medium perspective, 16 seconds duration, no music' },
  ...(__DEMO__ ? [] : ([ // (the car is the full game's)
    { id: 'carStart', file: 'car_start', takes: 2, gain: 0.6, under: 0, for: ['mount:automobile:summon'], seconds: [2.5, 3.5], prompt: `A 1910s motor car started by its crank, two hard turns of the handle and the engine coughing and catching, a quiet yard, medium perspective, 3 seconds duration${NO_MUSIC}` },
    { id: 'carStop', file: 'car_stop', takes: 3, gain: 0.42, under: 0, for: ['mount:automobile:dismiss'], seconds: [1.2, 2], prompt: `The idling engine of a 1910s motor car switched off, a few last turns and a sigh of the exhaust, a quiet yard, medium perspective, 1.6 seconds duration${NO_MUSIC}` },
    { id: 'carShift', file: 'car_shift', takes: 5, gain: 0.65, under: 0, for: ['mount:automobile:shift'], seconds: [0.3, 0.6], prompt: `The gear lever of an old motor car pushed home once, a heavy iron clunk in the gearbox, from the driver's seat, close perspective, 0.5 second duration${NO_MUSIC}` },
    { id: 'carBrake', file: 'car_brake', takes: 3, gain: 0.5, under: 0, for: ['mount:automobile:brake'], seconds: [0.4, 0.8], prompt: `An old motor car braked to a stop, the brake bands groaning and the body settling on its springs, a gravel road, close perspective, 0.6 second duration${NO_MUSIC}` },
    { id: 'carPop', file: 'car_pop', takes: 7, gain: 0.5, under: 0, for: ['mount:automobile:pop'], seconds: [0.2, 0.5], prompt: `One soft hollow pop from the exhaust pipe of an old motor car as its engine slows, a country road, medium perspective, 0.3 second duration${NO_MUSIC}` },
  ] satisfies Planned[])),
  // A horror's blows, by what they are made of (round 59: data/attackSounds.ts made them of sines and filtered noise alone, which to the
  // ear were blips): where a bolt or a beam lands and where the ground bursts, and the throw or the cast as a bolt leaves. All found, CC0.
  ...atk('atkWater', 'atk_water', 3, 0.55, ['land:tide', 'burst:tide'], 'A heavy mass of seawater slamming onto wet stone, a big splash with spray falling after it'),
  ...atk('atkWet', 'atk_wet', 4, 0.5, ['land:stain', 'burst:stain', 'land:spore', 'burst:spore', 'land:root', 'burst:root'], 'A wet mass of slime and flesh striking the ground, a thick squelching splat'),
  ...atk('atkStone', 'atk_stone', 4, 0.55, ['land:crack', 'burst:crack', 'land:ash', 'burst:ash', 'land:plain', 'burst:plain'], 'A heavy stone impact on rock, cracking and a scatter of debris and gravel falling after it'),
  ...atk('atkFire', 'atk_fire', 3, 0.5, ['land:flame', 'burst:flame'], 'A ball of fire bursting against stone, a roaring whump and crackling flames dying away'),
  ...atk('atkIce', 'atk_ice', 4, 0.6, ['land:frost', 'burst:frost'], 'A shard of ice shattering against stone, a sharp crack and tinkling splinters'),
  ...atk('atkArcane', 'atk_arcane', 3, 0.45, ['land:glyph', 'burst:glyph'], 'An eldritch bolt of energy striking, a deep magical impact with a shimmering ringing tail'),
  ...atk('atkStarHit', 'atk_starhit', 3, 0.5, ['land:star', 'burst:star'], 'A bolt of starlight striking, a bright ringing impact with a glassy shimmer fading after it'),
  ...atk('atkEyeHit', 'atk_eyehit', 3, 0.5, ['land:eye', 'burst:eye'], 'A baleful gaze striking like a pulse of dark energy, a low throb and a thin rising whine'),
  ...atk('atkWhip', 'atk_whip', 3, 0.5, ['land:coil', 'burst:coil'], 'A long whip cracking hard through the air'),
  ...atk('atkCast', 'atk_cast', 3, 0.45, ['loose:glyph', 'loose:coil'], 'A spell cast and hurled, a magical whoosh rising and rushing away'),
  ...atk('atkStarCast', 'atk_starcast', 3, 0.45, ['loose:star'], 'A star-bright bolt conjured and flung, a high shimmering rush with a bell-like ring'),
  ...atk('atkEyeCast', 'atk_eyecast', 3, 0.45, ['loose:eye'], 'A dark gaze loosed as a bolt, a low charging hum that snaps away into a thin whine'),
  ...atk('atkFrostCast', 'atk_frostcast', 3, 0.45, ['loose:frost'], 'A shard of frost conjured and flung, a cold crystalline whoosh with a trail of tiny chimes'),
  ...atk('atkFwoosh', 'atk_fwoosh', 3, 0.5, ['loose:flame'], 'A ball of fire hurled through the air, a rushing fire whoosh'),
  ...atk('atkThrow', 'swipe', 4, 0.5, ['loose:tide', 'loose:stain', 'loose:spore', 'loose:root', 'loose:crack', 'loose:ash', 'loose:plain'], 'A heavy limb or a thrown mass swung hard through the air, a low dark whoosh'),
];

/** One of a horror's blows as a planned set: what it stands in front of, by its recipes' keys (render/audio/attackAudio.ts). */
function atk(id: string, file: string, takes: number, gain: number, keys: readonly string[], sound: string): Planned[] {
  return [{ id, file, takes, gain, for: keys.map((k) => `atk:${k}`), seconds: [0.4, 1.6], prompt: `${sound}, dark fantasy battle, medium perspective, 1 second duration${NO_MUSIC}` }];
}

export type PlannedId = string;
