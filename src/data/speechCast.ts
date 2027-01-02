/**
 * Who speaks with which voice (the voices): an ElevenLabs voice for each person met at an Elder Sign,
 * behind a lit door or at a place (`npc:<id>`) and each horror that speaks (`boss:<roster id>`). Licence rule (round 41): only ElevenLabs'
 * own **premade** voices, or voices **designed for this game** in its Voice Design (ours, no library
 * licence in between). The library voices the cast once used could not be checked for their licence
 * through the tools, and are gone from it; the narrator (round 46) is designed for the game too; the library voice once left open is gone. See
 * docs/VOICES.md. Nobody has listened to the casting: the designed voices were described from each
 * speaker's years, tongue and temper and picked by what could be measured (docs/VOICES.md). `rate` and
 * `echo` are the game's own: a playback rate below 1 lowers a voice and slows it (the great and the old),
 * and `echo` puts some hall behind it. Data only.
 */

export interface Voice {
  voice: string; // the ElevenLabs voice id
  name: string; // what the library calls it
  rate?: number; // playback rate, pitch and pace together (default 1)
  echo?: number; // how much of a hall is behind it, 0..1 (default none)
  gain?: number; // a level of its own (default 1)
  door?: true; // heard through a door (2026-12-28: render/audio/throughDoor.ts): everyone of data/shutIns.ts, and nobody else
  cased?: true; // heard out of a closed leather case, from where that is (2027-01-02: render/audio/throughLeather.ts): the Major's head
  room?: boolean; // set in a room: warmed, held level and given a stone chamber's reverb (render/audio/voiceRoom.ts; default none)
}

type Own = Pick<Voice, 'rate' | 'echo' | 'gain' | 'room' | 'door' | 'cased'>;
/** A voice (id, name) and the way it is played for one speaker. */
const v = (voice: readonly [string, string], more: Own = {}): Voice => ({ voice: voice[0], name: voice[1], ...more });

/**
 * A voice designed for one of those behind the lit doors. The id is that of the design's preview the lines were taken from, which no library keeps
 * (the plan holds ten voices, and these are twenty-one): the same voice is made again from its description and seed, which docs/VOICES.md has.
 */
const through = (voice: string, name: string): Voice => v([voice, `${name} (behind a lit door)`], { door: true });

/** Premade voices (ElevenLabs' own). */
const WILL = ['bIHbv24MWmeRgasZH58o', 'Will - Relaxed Optimist'] as const;
const ROGER = ['CwhRBWXzGAHq8TQ4Fs17', 'Roger - Laid-Back, Casual, Resonant'] as const;
const BRIAN = ['nPczCjzI2devNBz1zQrb', 'Brian - Deep, Resonant and Comforting'] as const;
const CALLUM = ['N2lVS1w4EtoT3dr4eOWO', 'Callum - Husky Trickster'] as const;
const CHRIS = ['iP95p4xoKVk53GoZ742B', 'Chris - Charming, Down-to-Earth'] as const;
const BILL = ['pqHfZKP75CvOlQylNhV4', 'Bill - Wise, Mature, Balanced'] as const;
const DANIEL = ['onwK4e9ZLuTAKqWW03F9', 'Daniel - Steady Broadcaster'] as const;
const GEORGE = ['JBFqnCBsd6RMkjVDRZzb', 'George - Warm, Captivating Storyteller'] as const;
const HARRY = ['SOYHLrjzK2X1ezoPC6cr', 'Harry - Fierce Warrior'] as const;

/** Voices designed for the game (Voice Design), kept for more than one speaker. */
const GREAT_ONES = ['feMEuaYQx2ITBOZd0ZFG', 'The Great Ones (Kadath)'] as const; // Yog-Sothoth speaks in it too: the workspace holds thirty voices
const PRIESTS = ['t08TssFOUzUklDhgSgD1', 'Nasht and Kaman-Thah (Priests)'] as const; // 'Umr at-Tawil too
const HYDRA = ['H6EAxZnCzTPJJFGIm1N0', 'Mother Hydra (Deep One)'] as const; // Shub-Niggurath too

export const CAST: Readonly<Record<string, Voice>> = {
  // the narrator of a new game's opening (round 46): The Archivist, a voice designed for this game (Voice Design, so ours: no library licence in between), in place of the library voice of round 39 that the author found too recognisable as synthetic: a late-fifties English baritone with a soft northern edge and a faint dry rasp, slow and understated; never whispered; set in a stone chamber (a warm, level voice with reverb, no slap-back echo)
  'narrator:intro': v(['uqOnApI3a2RVj8rEwlAi', 'The Archivist (Intro Narrator)'], { room: true }),
  // people met at the Elder Signs
  'npc:peaslee': v(['tFaKZ4OQAewSluuxn7RB', 'Wingate Peaslee (Seventy Steps)']), // designed: a deep, old, dry professor (Eric was too young); the clips are lowered to ~95 Hz and 12% brisker (round 42)
  'npc:gilman': v(WILL),
  'npc:morgan': v(['AFtA63zAzQAlNDuzSRKy', 'Josef Hammer - Deep & Expressive']), // library voice, the author's pick (round 45): mature, resonant, warm and slightly smoky; the clips are as recorded (~105 Hz). Its licence could not be read through the tools: check it on its library page
  'npc:kuranes': v(['bY8puK6S3RGlr0wikENe', 'Kuranes (Dream Lands)']), // designed: a gentle, dreamy Londoner
  'npc:zadok': v(['OLKOeJrnXGpZzBU9CCIu', 'Zadok Allen (Innsmouth)']), // designed: ninety-six, cracked, slurred, a New England drawl; anew on 28 December 2026, for the first voice made for him had the sound of a telephone in it (tools/voices/people.json)
  'npc:wilmarth': v(ROGER),
  'npc:willett': v(BRIAN),
  'npc:curtis': v(CALLUM),
  'npc:dyer': v(CHRIS),
  'npc:nathaniel': v(BILL),
  'npc:zamacona': v(['SCr2sXbLg0vczYt19ZiV', 'Zamacona (Tsath)']), // designed: a weary Castilian hidalgo
  'npc:johansen': v(['OJZxDfzqJBxrmTREQJcK', 'Gustaf Johansen (R\'lyeh)']), // designed: a gruff, haunted Norwegian
  'npc:akeley': v(['brfCSgEWKhVUk7i3sPp9', 'Henry Akeley (Yuggoth)']), // designed: a frail old Vermont farmer
  'npc:carter': v(DANIEL),
  'npc:nasht': v(PRIESTS, { echo: 0.2 }),
  // those who wait at the places (2026-12-28, the author's word: "create custom voices for the new questgiver voices"): each designed for its speaker from the tale's words, and for nobody else (tools/voices/people.json)
  'npc:clapham_lee': v(['Ks1MuyywRdC1fG6UF9dL', 'Major Clapham-Lee (the burned laboratory)'], { cased: true }), // an English army surgeon of fifty-five, light, dry and courteous
  'npc:alice': v(['llLDq5bK0R4QskhB68Ml', 'Alice Keezar (the Commencement Theatre)']), // a professor's former wife of fifty-five, small, exact and tart
  'npc:eliza': v(['QmljYgv5ZsndVlNaO393', 'Eliza Tillinghast (Pawtuxet)']), // a gentlewoman of twenty-seven out of 1772, low, level and finished
  'npc:ward': v(['7Pgv79cSMorp14Qkxmr6', 'Charles Dexter Ward (the North Burial Ground)']), // a shy young man of twenty-six from an old Providence house, light and short of air
  'npc:weeden': v(['RsK5AQjhdvZ2XjmODhPz', 'Ezra Weeden (Pawtuxet)']), // a hale old seaman of eighty-four, born in 1740, low, dry and exact
  'npc:iwanicki': v(['s6HtTmSmC0ZMloGVx3sz', 'Father Iwanicki (the church with no roof)']), // a Polish priest of fifty, warm, tired and bookish
  'npc:barnabas': v(['a0Wj9URvpxLGYPyM4Krk', 'Barnabas Marsh (the refinery at Innsmouth)']), // an old gentleman of seventy-six, vain, amused and kind; his lips no longer meet, and he says no m, b or p
  'npc:mrs_marsh': v(['tI31K2efl8n9mLaex3fi', 'Emmeline Marsh (Rowley Branch Station)']), // his wife, of seventy-two, from Ipswich: small, dry and brisk
  'npc:lavinia': v(['N1ZngOBoEykM1d5HyRpQ', 'Lavinia Whateley (the ridge of the whippoorwills)']), // a woman of fifty from the hills behind Dunwich: high, light, soft and eager
  'npc:noyes': v(['BuTo7qFwXSraF3DJPz1T', 'Mr. Noyes (the Akeley farm)']), // a Boston gentleman of forty-two, warm and beautifully spoken
  'npc:old_whateley': v(['DfBiXNceLO2fWPUEqBXX', 'Old Wizard Whateley (Dunwich)']), // her father, of eighty: high, dry and cracked, sly, and very much amused
  'npc:jan_martense': v(['U3HeDhhWc0n8I7pLWsTb', 'Jan Martense (Tempest Mountain)']), // a Dutch farmer's son of twenty-eight, home from the war in 1762: light, level and stiff
  'npc:pth_thya': v(['T95pCGfmdcKwaHPKSSkt', 'Pth\'thya-l\'yi (Zadok\'s old slip)']), // a great lady of the sea, eighty thousand years old: a deep, dark contralto, clear and gracious
  // the tall man (2026-12-29, the author's choice of six trial voices): one voice for all four places where he can be spoken with (docs/THE_TALL_MAN.md, "His voice")
  'npc:tall_man': v(['AldAd9W5knnDuq7rgmKq', 'The Tall Man (Meadow Hill)']), // a gentleman of about fifty who is at home everywhere: a clear, light, dry baritone, close and sincerely kind; one voice wherever he stands
  // those shut in behind the lit doors (2026-12-28, the author's word: "create custom voices for the new questgiver voices"): twenty-one, each designed
  // for its speaker from the tale's words, and heard through a door
  'npc:herrero': through('J015PduaDnZDWt7kDkL9', 'Señora Herrero'), // a landlady of seventy from Valencia
  'npc:comte': through('jAGEBQaHs6O6rxthFBZe', 'Antoine, last of the Comtes'), // a Frenchman of thirty-one, dry and courteous
  'npc:assistant': through('ePprxMAO4ZgU58dR1zPf', "West's Assistant"), // a doctor of forty worn hollow
  'npc:operator': through('3xKENg1azw4apHkgM0hM', 'The Night Operator'), // a telephone girl of twenty-four, bright and frayed
  'npc:mazurewicz': through('u9L4S2O0a7UhCE71g7Op', 'Joe Mazurewicz'), // a Polish loom-fixer, a rough bass
  'npc:ammi': through('EpNM8LtDFzvRtbhLFMYO', 'Ammi Pierce'), // a farmer of eighty-four, thin and wandering
  'npc:robber': through('m4jFCUR9aFX2uz5wgPYU', "St. John's Friend"), // an English decadent of thirty, silky and afraid
  'npc:manton': through('FxMHFCqiOjnLPNeDYCOU', 'Joel Manton'), // a schoolmaster of fifty-five, stiff and nasal
  'npc:elwood': through('M1pHMJqezjX74inGmoUw', 'Frank Elwood'), // a student of nineteen, all apology
  'npc:merluzzo': through('aQr9Rm3jgPzzMdGNOJNe', 'Father Merluzzo'), // an old Neapolitan priest, warm and round
  'npc:czanek': through('pLutxWqrAMbbzPILEUs8', 'Joe Czanek'), // a crook from the docks, all nerves
  'npc:nephew': through('pD2vqVEGVZkhNvwetQkd', "Dr. Whipple's Nephew"), // a gentleman of Providence, strung tight
  'npc:malone': through('lR1NsiExkmZ8R0WI39Zr', 'Thomas Malone'), // a Dublin detective on sick leave
  'npc:derby': through('KugFKIgxlDXIdyXVtHew', 'Edward Derby'), // a weak, breathless poet of thirty-eight
  'npc:widow': through('jxPACdJQFDIKWZhpJHMc', "The Captain's Widow"), // a fisherman's widow, flat as slate
  'npc:derussy': through('kQidRjLh1eRCaecvHSsx', 'Antoine de Russy'), // an old planter from Louisiana
  'npc:mamie': through('Uqe3FiLI12Ov3lb06OFF', 'Mamie Bishop'), // a farm woman whom nothing impresses
  'npc:munroe': through('SnHLZopC9HJbnC8kGrHl', 'Arthur Munroe'), // a newspaperman whose lips hardly move
  'npc:atal': through('arRrl1pGekkwsijzkfNN', 'Atal'), // a patriarch of ninety-five and more
  'npc:sculptor': through('VZdZvlsguZX7Byhp7ye8', 'The Sculptor'), // an Englishman who has not slept for weeks
  'npc:ilarnek': through('YSPRbmvmaB8E0uk5BfVJ', 'A Priest of Ilarnek'), // a small, fussy, courteous priest
  // the horrors that speak
  'boss:wilbur_whateley': v(HARRY, { rate: 0.96, echo: 0.15 }),
  'boss:dunwich_horror': v(HARRY, { rate: 0.72, echo: 0.5 }),
  'boss:keziah_mason': v(['BbF0R6lcyCsZVwnjHzwi', 'Keziah Mason (Witch)'], { echo: 0.25 }),
  'boss:black_man': v(['gdQL6olVLhkRDvue4G8n', 'The Black Man (Tempter)'], { rate: 0.97, echo: 0.25 }),
  'boss:joseph_curwen': v(['ttJ9Yma2EKpRou0MKpVX', 'Joseph Curwen (Necromancer)'], { echo: 0.3 }),
  'boss:simon_orne': v(['MN6OV4FaLTmDyt2HbvDM', 'Simon Orne (Sorcerer)'], { echo: 0.25 }),
  'boss:edward_hutchinson': v(['d5fMF4XN1xXNbhcn2sVN', 'Edward Hutchinson (Alchemist)'], { echo: 0.25 }),
  'boss:ephraim_waite': v(['uLSdhli8Nh3oecMulCST', 'Ephraim Waite (Asenath)'], { echo: 0.3 }),
  'boss:whisperer': v(['GhTAOZ6TpanaXZ2BebFG', 'The Whisperer (Darkness)'], { echo: 0.45 }),
  'boss:voice_in_the_tomb': v(['8sQoC7ywyRWufwwkpxmi', 'Voice in the Tomb (Sealed)'], { echo: 0.35 }),
  'boss:lilith': v(['ZpcPectqj6jA7upy2ds6', 'Lilith (Dark Queen)'], { rate: 0.96, echo: 0.3 }),
  'boss:dr_munoz': v(['znCQdZ10eP9TPmKFUBiB', 'Dr. Munoz (Cold Apartment)'], { echo: 0.2 }),
  'boss:charles_le_sorcier': v(['XbbZLJxYknwZpVDBF8yd', 'Charles Le Sorcier (Cursed Lord)'], { echo: 0.35 }),
  'boss:medusa_gorgon': v(['mxxi4y139JdJkcoAWz38', 'Medusa (Gorgon)'], { echo: 0.3 }),
  'boss:hypnos': v(['2By09Lf6hdgEqSaKjF6R', 'Hypnos (Sleep)'], { echo: 0.4 }),
  'boss:terrible_old_man': v(['z0Hf7ohJe76SmjpHcSB1', 'Terrible Old Man (Kingsport)'], { echo: 0.25 }),
  'boss:zkauba': v(['FtER3HTVunb98SClCpA6', 'Zkauba (Wizard of Yaddith)'], { echo: 0.3 }),
  'boss:cthulhu': v(['4BurENwzMIaL1Rien7nO', 'Cthulhu (Dreamer of R\'lyeh)'], { rate: 0.9, echo: 0.6 }),
  'boss:father_dagon': v(['e6kNUrNTHrY2UHszWVOb', 'Father Dagon (Deep One)'], { rate: 0.94, echo: 0.45 }),
  'boss:mother_hydra': v(HYDRA, { rate: 0.96, echo: 0.45 }),
  'boss:hastur': v(['sTz0TrsMTkIY2GFiSKEd', 'Hastur (King in Yellow)'], { echo: 0.5 }),
  'boss:tsathoggua': v(['h66CqFXHNxmKocuuHudR', 'Tsathoggua (Toad God)'], { rate: 0.9, echo: 0.4 }),
  'boss:great_ones': v(GREAT_ONES, { rate: 0.92, echo: 0.6 }),
  'boss:yog_sothoth': v(GREAT_ONES, { rate: 0.84, echo: 0.7 }),
  'boss:umr_at_tawil': v(PRIESTS, { rate: 0.97, echo: 0.12 }),
  'boss:shub_niggurath': v(HYDRA, { rate: 0.84, echo: 0.55 }),
  'boss:nyarlathotep': v(GEORGE, { rate: 0.97, echo: 0.15 }),
};
