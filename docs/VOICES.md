# The voices

Every line the people of the realms and the horrors that speak say is spoken by a recording in
`public/voice`: 1344 clips of ElevenLabs' **Eleven v4** (`eleven_v4`), about 147 minutes, 142.4 MB. 429 are
the lines of the fifteen people met at the Elder Signs (`npc:<id>`, written in `data/npcs.ts` and
`npcsFar.ts`, and what they can be asked, `data/asks/`); 315 are those of the twenty-one behind the lit doors (`data/shutIns.ts`, 2026-12-28; below), and three more are said in the
demo only; 313 are those of the thirteen who wait at the places (`data/placePeople/`, 2026-12-28; below); 216 are the tall man's (`data/tallMan.ts`, `data/asks/tall_man*.ts`, 2026-12-29, and 2027-01-02 the 33 that were written since, twenty-five of which he says inside the investigator's own thoughts, `data/speechNear.ts`; below); 53 are those of the horrors that speak in their own stories (`boss:<roster id>`, written for
this: no horror spoke before): a line as it arrives and a last as it falls; 15 are the narrator's (`narrator:intro`: the opening's five cards, the nine lines
he speaks over the three endings, round 55, and since 2027-01-02 the page of the notebook that is read at the first rest after the night of the song, `data/claimPage.ts`). The Dunwich Horror (unseen)
says only a last, shown as a notice. The Voice in the Tomb has no phase script: its arrival line is a
spoken notice on first sight, and its last words are a spoken notice when vanquished. (Brown Jenkin
had a last line too; it was given up in round 46 to free a voice's place in the workspace, and he is wordless now.)
A line with no recording is shown and not heard, as every line was before.

**Speech and narrative captions are separate.** The 27 speakers in `BOSS_SAY` have 53 authored lines,
all recorded; `voiceCoverage.test.ts` requires a recording for each. Other horrors have no authored
speech. In particular, the Outsider's arrival captions (“Something is climbing up out of the dark.”
and “It has been alone a very long time.”) are narrative text: it has no cast voice or recording.
The other silent bosses' scene captions and epithets are also read, not spoken. Adding a speaking
role requires authored lines, a cast entry and recordings; a narrative caption is not a missing take.

**World rumours are written notes.** The 18 paragraphs in `data/rumors.ts` have no recordings in
any NPC's voice. They appear in a separate “A rumour” reading card after a completed conversation,
outside its numbered, voiced lines. Aborting a conversation leaves its note unread for next time;
showing the note marks it read, and dismissing it opens a merchant's wares where applicable.
All 400 authored lines of the people at the signs and behind the doors have recordings, the demo's three too, required by `voiceCoverage.test.ts`. Of those who wait at the places, and of what the
others can be asked since, whoever is not yet recorded stands in `UNHEARD` (`data/asks/unheard.ts`), which the same test reads and which is empty before the work is handed over.

## Where it is

| | |
|---|---|
| `data/speech.ts` | `clipOf(speaker, text)`: a recording's name, the speaker and a hash of the line's words (`wordsOf`: lower case, letters only, tags out); `plain` (tags out), `shown` (tags out and a leaned-on CAPITAL let down again) |
| `data/speechNpcs.ts`, `speechFar.ts`, `speechShutIns.ts`, `speechShutInsFar.ts`, `speechBosses.ts` | each line as it is **performed**, with its [audio tags] |
| `data/speechLines.ts` | every line said aloud, gathered (`speechLines()`, and the demo's own `demoLines()`); `spokenFor`: how long a caption is held |
| `render/audio/throughDoor.ts` | what a door does to a voice (`door: true` in the cast) |
| `tools/voices/doors.json`, `tools/voice_lines.py` | the twenty-one designs, and the tool that asks for a new line of one and cuts a take of several |
| `tools/voices/people.json` | the designs of the people who wait at the places (below), and of those at the signs whose voices were made anew (Zadok): description, seed, preview, how a name is spelled in the request |
| `data/placePeople/` | the lines of those who wait at the places, as they are performed (what they are asked, and what they answer, too) |
| `data/asks/unheard.ts` | who still waits for a recording: empty before the work is handed over |
| `data/speechCast.ts` | who speaks in which voice, and how the game plays it |
| `render/audio/speech.ts` | the player: `public/voice/index.json` once, a recording fetched and decoded when its line is first said (a talk's next five are fetched ahead, a horror's two on first sight or engagement), ten decoded ones kept, one voice at a time (the next cuts off the last in 0.14 s), the cast's playback rate (lowers and slows a great voice) and echo |
| `render/audio/engine.ts`, `gameAudio.ts` | the speech bus (before the limiter, after the sanity shaper and the muffle, so a failing mind does not smear the voices; `AUDIO.speech`, a make-up gain of 1.5); the `Said`, `Silenced` and `Talked` events |
| `render/cinemaDirector.ts`, `cinema.ts` | a horror's scene: `speaking()` lays a caption beat and a voice beat over its arrival and its fall and holds the last shot until it is said; skipping a scene silences it |
| `ui/dialogue.ts`, `ui/menuPages.ts` | a person's line is said as it is shown; Settings › Audio › **Voices** |
| `tests/speech*.test.ts`, `voiceCoverage.test.ts` | the words performed are the words shown; every speaker is cast; the names are stable; the folder, `index.json` and the lines agree; the sizes |

## How a line is performed

Eleven v4 is directed with square-bracket **audio tags** in the text. Its own guidance, which the lines follow
(`speechNpcs.ts`' header has it): a tag says *how* a line is spoken (`[weary]`, `[whispers]`, `[low voice]`,
`[sighs]`), never what the speaker does; it sits where the delivery changes, before the words it changes, and
tags stack (`[low voice] [elderly voice]`); the word leaned on is written in capitals; a trailing off is an
ellipsis; a beat is `[pause]` or `[long pause]`; no hyphens, commas or digits inside a tag (v4 reads them as
words: a test holds this). A hard name is given in IPA between slashes where v4 says it wrongly: in the request
only (never in the data), *Yog-Sothoth*, *Dunwich* and *Pawtuxet* (`/ˈjɒɡ ˈsɒθoʊθ/`, `/ˈdʌnɪtʃ/`, `/pɔːˈtʌksɪt/`).

**The words are never changed.** A performed line is the shown line with tags and capitals added, and
`tests/speech.test.ts` holds `wordsOf(performed) === wordsOf(shown)` for every line. A boss's caption is made
from its performed line (`shown`); a person's is the text in `data/npcs.ts`, unchanged.

A recording is named by its speaker and its **words**: a changed word is a new recording (the old file is
then of no line, and `voiceCoverage` says so); changed capitals, marks or tags keep the name, so a line's
performance can be tried again over the same file.

## The cast

The narrator of a new game's opening (`narrator:intro`, `data/intro.ts`) is *The Archivist (Intro Narrator)* (`uqOnApI3a2RVj8rEwlAi`), a voice **designed for the game** in round 46 (Voice Design, so no library licence is in between): a late-fifties English baritone from the north, long settled in the south, a low rounded chest tone with a faint dry rasp, slow, with real pauses, understated, an archivist reading from his own notes. It replaced the library voice Finley - Articulate Anchor, which the author found widely used by other creators and recognised as synthetic. Set in a stone chamber (`room`); his five cards are one take each, made in `eleven_v4` on 6 October 2026 (the design model, `eleven_ttv_v3`, is the only one Voice Design offers; v4 speaks it). He was chosen by the author from six previews of two descriptions (the author's, then a fresh one of Claude's: preview F of the second). The page of 2027-01-02 is spoken by his clone in the account of that year, in the same chamber, closer than the cards: it is read over somebody's shoulder (`ui/readEntry.ts`; 22.6 s).

**His lines over the endings (round 55).** The three endings' cutscenes (`data/cutscenesEndings.ts`) are narrated by him, three lines each, written in `data/endingNarration.ts`
(the second person, as the cards that follow are; performed with the tags the opening's cards use: `[solemnly]`, `[gravely]`, `[calmly]`, `[thoughtfully]`, `[heavily]`, `[ominously]`,
`[pause]`, `[long pause]`, never `[whispers]`, `[softly]` or `[quietly]`). Nine takes, one each, made on 18 October 2026 in the same voice (`uqOnApI3a2RVj8rEwlAi`) and model
(`eleven_v4`) through the connector (`creative_generate_speech`, one generation each, in the flow https://elevenlabs.io/app/flows/QlzsuVzjQ8h5w8w5wzKp), 1,463 credits in all
(about a credit a character; 26 cents). They are 7.3 to 13.1 seconds, 135 to 228 KB, 44.1 kHz mono at 128 kbit/s, as ElevenLabs gave them: **like the opening's, untreated**
(nothing is done to a take after it is made). What the opening's narrator is heard with is done at playback, by who is speaking, and so is the same for these: his cast entry
(`speechCast.ts`) has `room` and no `rate` or `echo` (so the pitch is as recorded: not lowered, not raised) and the same `createSpeech` plays him on the same engine's speech bus in the
cutscene as in the opening (`ui/intro.ts`, `render/audio/gameAudio.ts`); the chamber is `voiceRoom.ts`' (a low shelf, some presence, a gentle compressor, a small stone room). `tests/endingNarration.test.ts` holds
all of that: the speaker, the cast entry, and each take's length against the one the scene is cut to (read from the file's frames). Not heard: nobody has auditioned them, and a machine has not read them back (no
speech-to-text was run on this round's takes), so that no `[tag]` was spoken as a word is not checked.

**Licence (round 41).** Only ElevenLabs' own **premade** voices, or voices **designed for this game** in its Voice
Design (ours), are used: a library voice's licence cannot be told through the tools (they show a voice's category,
not what its owner allows), so the library voices the cast once had (Josef Hammer, Desmond, Jessie, Diego, Birk,
Rick, Mossbeard, Malvoryx, the Parasyte pair, and the rest of the horrors' set) are gone from it. Thirty voices
were designed (the workspace's limit is thirty custom voices, so Yog-Sothoth, 'Umr at-Tawil and Shub-Niggurath speak in
the Great Ones', the priests' and Hydra's, played lower and with their own hall). Each was described from the
speaker's years, tongue and temper (Peaslee: a deep, old, dry professor of seventy, who with Eric had sounded too
young), the previews could not be heard, so one of three was kept by what could be measured (slowest and lowest for the
old, the great and the drowsy; briskest for the clipped Norwegian), and 112 lines were made again in them. The nine
premade voices that stay (Will, Roger, Brian, Callum, Chris, Bill, Daniel, George, Harry) were each checked to be
of the premade category. The narrator, once left open as a library voice, was recast in round 46 with a voice designed for the game (above), so the cast now holds only premade and designed voices, but for Morgan's library voice (Josef Hammer: licence unchecked). `rate` lowers a voice and slows it (playback rate: pitch and pace together); `echo` puts some hall behind it. They are
the game's, applied at playback, so a recast does not need them again.

| speaker | voice (ElevenLabs) | voice id | played with |
|---|---|---|---|
| `narrator:intro` | The Archivist (Intro Narrator) (designed, round 46) | `uqOnApI3a2RVj8rEwlAi` | room |
| `npc:peaslee` | Wingate Peaslee (designed) | `tFaKZ4OQAewSluuxn7RB` | clips lowered to ~95 Hz, 12% brisker (round 42; `tools/voice_process.py` does it again) |
| `npc:gilman` | Will - Relaxed Optimist (premade) | `bIHbv24MWmeRgasZH58o` | — |
| `npc:morgan` | Josef Hammer - Deep & Expressive (library; the author's pick after auditioning it against Julian and Jay Anderson) | `AFtA63zAzQAlNDuzSRKy` | clips as recorded, ~105 Hz (round 45). Its licence was not readable through the tools: confirm it, and its notice period, on its library page |
| `npc:kuranes` | Kuranes (designed) | `bY8puK6S3RGlr0wikENe` | — |
| `npc:zadok` | Zadok Allen (designed anew, 28 December 2026) | `OLKOeJrnXGpZzBU9CCIu` | — |
| `npc:wilmarth` | Roger - Laid-Back, Casual, Resonant (premade) | `CwhRBWXzGAHq8TQ4Fs17` | — |
| `npc:willett` | Brian - Deep, Resonant and Comforting (premade) | `nPczCjzI2devNBz1zQrb` | — |
| `npc:curtis` | Callum - Husky Trickster (premade) | `N2lVS1w4EtoT3dr4eOWO` | — |
| `npc:dyer` | Chris - Charming, Down-to-Earth (premade) | `iP95p4xoKVk53GoZ742B` | — |
| `npc:nathaniel` | Bill - Wise, Mature, Balanced (premade) | `pqHfZKP75CvOlQylNhV4` | — |
| `npc:zamacona` | Zamacona (designed) | `SCr2sXbLg0vczYt19ZiV` | — |
| `npc:johansen` | Gustaf Johansen (designed) | `OJZxDfzqJBxrmTREQJcK` | — |
| `npc:akeley` | Henry Akeley (designed) | `brfCSgEWKhVUk7i3sPp9` | — |
| `npc:carter` | Daniel - Steady Broadcaster (premade) | `onwK4e9ZLuTAKqWW03F9` | — |
| `npc:nasht` | Nasht and Kaman-Thah (designed) | `t08TssFOUzUklDhgSgD1` | echo: 0.2 |
| `npc:herrero` | Señora Herrero (designed, 28 December 2026) | `J015PduaDnZDWt7kDkL9` | through the door |
| `npc:comte` | Antoine, last of the Comtes (designed, 28 December 2026) | `jAGEBQaHs6O6rxthFBZe` | through the door |
| `npc:assistant` | West's Assistant (designed, 28 December 2026) | `ePprxMAO4ZgU58dR1zPf` | through the door |
| `npc:operator` | The Night Operator (designed, 28 December 2026) | `3xKENg1azw4apHkgM0hM` | through the door |
| `npc:mazurewicz` | Joe Mazurewicz (designed, 28 December 2026) | `u9L4S2O0a7UhCE71g7Op` | through the door |
| `npc:ammi` | Ammi Pierce (designed, 28 December 2026) | `EpNM8LtDFzvRtbhLFMYO` | through the door |
| `npc:robber` | St. John's Friend (designed, 28 December 2026) | `m4jFCUR9aFX2uz5wgPYU` | through the door |
| `npc:manton` | Joel Manton (designed, 28 December 2026) | `FxMHFCqiOjnLPNeDYCOU` | through the door |
| `npc:elwood` | Frank Elwood (designed, 28 December 2026) | `M1pHMJqezjX74inGmoUw` | through the door |
| `npc:merluzzo` | Father Merluzzo (designed, 28 December 2026) | `aQr9Rm3jgPzzMdGNOJNe` | through the door |
| `npc:czanek` | Joe Czanek (designed, 28 December 2026) | `pLutxWqrAMbbzPILEUs8` | through the door |
| `npc:nephew` | Dr. Whipple's Nephew (designed, 28 December 2026) | `pD2vqVEGVZkhNvwetQkd` | through the door |
| `npc:malone` | Thomas Malone (designed, 28 December 2026) | `lR1NsiExkmZ8R0WI39Zr` | through the door |
| `npc:derby` | Edward Derby (designed, 28 December 2026) | `KugFKIgxlDXIdyXVtHew` | through the door |
| `npc:widow` | The Captain's Widow (designed, 28 December 2026) | `jxPACdJQFDIKWZhpJHMc` | through the door |
| `npc:derussy` | Antoine de Russy (designed, 28 December 2026) | `kQidRjLh1eRCaecvHSsx` | through the door |
| `npc:mamie` | Mamie Bishop (designed, 28 December 2026) | `Uqe3FiLI12Ov3lb06OFF` | through the door |
| `npc:munroe` | Arthur Munroe (designed, 28 December 2026) | `SnHLZopC9HJbnC8kGrHl` | through the door |
| `npc:atal` | Atal (designed, 28 December 2026) | `arRrl1pGekkwsijzkfNN` | through the door |
| `npc:sculptor` | The Sculptor (designed, 28 December 2026) | `VZdZvlsguZX7Byhp7ye8` | through the door |
| `npc:ilarnek` | A Priest of Ilarnek (designed, 28 December 2026) | `YSPRbmvmaB8E0uk5BfVJ` | through the door |
| `npc:clapham_lee` | Major Clapham-Lee (designed, 28 December 2026) | `Ks1MuyywRdC1fG6UF9dL` | out of a leather case |
| `npc:alice` | Alice Keezar (designed, 28 December 2026) | `llLDq5bK0R4QskhB68Ml` | — |
| `npc:iwanicki` | Father Iwanicki (designed, 28 December 2026) | `s6HtTmSmC0ZMloGVx3sz` | — |
| `npc:ward` | Charles Dexter Ward (designed, 28 December 2026) | `7Pgv79cSMorp14Qkxmr6` | — |
| `npc:eliza` | Eliza Tillinghast (designed, 28 December 2026) | `QmljYgv5ZsndVlNaO393` | — |
| `npc:weeden` | Ezra Weeden (designed, 28 December 2026) | `RsK5AQjhdvZ2XjmODhPz` | — |
| `npc:barnabas` | Barnabas Marsh (designed, 28 December 2026) | `a0Wj9URvpxLGYPyM4Krk` | — |
| `npc:mrs_marsh` | Emmeline Marsh (designed, 28 December 2026) | `tI31K2efl8n9mLaex3fi` | — |
| `npc:pth_thya` | Pth'thya-l'yi (designed, 28 December 2026) | `T95pCGfmdcKwaHPKSSkt` | — |
| `npc:lavinia` | Lavinia Whateley (designed, 28 December 2026) | `N1ZngOBoEykM1d5HyRpQ` | — |
| `npc:old_whateley` | Old Wizard Whateley (designed, 28 December 2026) | `DfBiXNceLO2fWPUEqBXX` | — |
| `npc:noyes` | Mr. Noyes (designed, 28 December 2026) | `BuTo7qFwXSraF3DJPz1T` | — |
| `npc:jan_martense` | Jan Martense (designed, 28 December 2026) | `U3HeDhhWc0n8I7pLWsTb` | — |
| `boss:wilbur_whateley` | Harry - Fierce Warrior (premade) | `SOYHLrjzK2X1ezoPC6cr` | rate: 0.96 |
| `boss:dunwich_horror` | Harry - Fierce Warrior (premade) | `SOYHLrjzK2X1ezoPC6cr` | rate: 0.72, echo: 0.5 |
| `boss:keziah_mason` | Keziah Mason (designed) | `BbF0R6lcyCsZVwnjHzwi` | — |
| `boss:black_man` | The Black Man (designed) | `gdQL6olVLhkRDvue4G8n` | rate: 0.97, echo: 0.25 |
| `boss:joseph_curwen` | Joseph Curwen (designed) | `ttJ9Yma2EKpRou0MKpVX` | — |
| `boss:simon_orne` | Simon Orne (designed) | `MN6OV4FaLTmDyt2HbvDM` | — |
| `boss:edward_hutchinson` | Edward Hutchinson (designed) | `d5fMF4XN1xXNbhcn2sVN` | — |
| `boss:ephraim_waite` | Ephraim Waite (designed) | `uLSdhli8Nh3oecMulCST` | — |
| `boss:whisperer` | The Whisperer (designed) | `GhTAOZ6TpanaXZ2BebFG` | — |
| `boss:voice_in_the_tomb` | Voice in the Tomb (designed) | `8sQoC7ywyRWufwwkpxmi` | echo: 0.35 |
| `boss:lilith` | Lilith (designed) | `ZpcPectqj6jA7upy2ds6` | rate: 0.96, echo: 0.3 |
| `boss:dr_munoz` | Dr. Munoz (designed) | `znCQdZ10eP9TPmKFUBiB` | — |
| `boss:charles_le_sorcier` | Charles Le Sorcier (designed) | `XbbZLJxYknwZpVDBF8yd` | — |
| `boss:medusa_gorgon` | Medusa (designed) | `mxxi4y139JdJkcoAWz38` | — |
| `boss:hypnos` | Hypnos (designed) | `2By09Lf6hdgEqSaKjF6R` | — |
| `boss:terrible_old_man` | Terrible Old Man (designed) | `z0Hf7ohJe76SmjpHcSB1` | — |
| `boss:zkauba` | Zkauba (designed) | `FtER3HTVunb98SClCpA6` | — |
| `boss:cthulhu` | Cthulhu (designed) | `4BurENwzMIaL1Rien7nO` | rate: 0.9, echo: 0.6 |
| `boss:father_dagon` | Father Dagon (designed) | `e6kNUrNTHrY2UHszWVOb` | rate: 0.94, echo: 0.45 |
| `boss:mother_hydra` | Mother Hydra (designed) | `H6EAxZnCzTPJJFGIm1N0` | rate: 0.96, echo: 0.45 |
| `boss:hastur` | Hastur (designed) | `sTz0TrsMTkIY2GFiSKEd` | echo: 0.5 |
| `boss:tsathoggua` | Tsathoggua (designed) | `h66CqFXHNxmKocuuHudR` | rate: 0.9, echo: 0.4 |
| `boss:great_ones` | The Great Ones (designed) | `feMEuaYQx2ITBOZd0ZFG` | rate: 0.92, echo: 0.6 |
| `boss:yog_sothoth` | The Great Ones (designed; shared) | `feMEuaYQx2ITBOZd0ZFG` | rate: 0.84, echo: 0.7 |
| `boss:umr_at_tawil` | Nasht and Kaman-Thah (designed; shared) | `t08TssFOUzUklDhgSgD1` | rate: 0.97, echo: 0.12 |
| `boss:shub_niggurath` | Mother Hydra (designed; shared) | `H6EAxZnCzTPJJFGIm1N0` | rate: 0.84, echo: 0.55 |
| `boss:nyarlathotep` | George - Warm, Captivating Storyteller (premade) | `JBFqnCBsd6RMkjVDRZzb` | rate: 0.97, echo: 0.15 |

## The people behind the lit doors

The author's word of 28 December 2026, on the side quests given through closed doors (docs/SIDE_QUESTS.md): **"create custom voices for the new
questgiver voices"**. So each of the twenty-one has a voice designed for them and for nobody else, from the years, tongue and temper the tale gives
them. None is one of ElevenLabs' own, and `tests/speech.test.ts` holds that no other speaker shares one. The people who had a voice already and got
new lines with these quests (Gilman, Wilmarth, Willett, Dyer, Nathaniel) keep it.

| who | a voice of | seed | preview |
|---|---|---|---|
| Señora Herrero | a landlady of seventy, from Valencia: deep, croaky, bossy, warm underneath | 1926 | 2 |
| Antoine, last of the Comtes | a Frenchman of thirty-one: a light dry baritone, courteous, amused at his own bad luck | 1908 | 1 |
| West's Assistant | a doctor of forty: hollow, flat, clinical, the guilt only where a word catches | 1921 | 3 |
| The Night Operator | a girl of twenty-four at the switchboard: bright, nasal, quick, ragged from forty hours | 1919 | 1 |
| Joe Mazurewicz | a Polish loom-fixer of fifty-five: a rough bass, hoarse from praying | 1932 | 3 |
| Ammi Pierce | a farmer of eighty-four: thin, cracked, wandering | 1927 | 2 |
| St. John's Friend | an English decadent of thirty: husky, languid, a tremble under it | 1922 | 1 |
| Joel Manton | a schoolmaster of fifty-five: stiff, nasal, dusty as chalk | 1923 | 2 |
| Frank Elwood | a student of nineteen: a boyish tenor that cracks | 1933 | 1 |
| Father Merluzzo | a Neapolitan priest of sixty-five: warm, round, fatherly | 1935 | 1 |
| Joe Czanek | a crook of thirty-five from the docks: fast, nasal, all nerves | 1920 | 2 |
| Dr. Whipple's Nephew | a gentleman of thirty-four from Providence: clear, precise, tightened by strain | 1924 | 1 |
| Thomas Malone | a Dublin detective of forty-two: mellow, smoky, wry | 1925 | 1 |
| Edward Derby | a poet of thirty-eight: light, breathless, near tears | 1937 | 2 |
| The Captain's Widow | a fisherman's widow of fifty-eight: low, worn, flat as slate | 1923 | 1 |
| Antoine de Russy | a planter of seventy-five from Louisiana: a soft furry bass that shakes | 1930 | 1 |
| Mamie Bishop | a farm woman of fifty: dry, leathery, brisk, amused | 1928 | 2 |
| Arthur Munroe | a newspaperman of thirty-five: a smile in it, and lips that hardly move | 1922 | 1 |
| Atal | a patriarch of ninety-five and more: feathery, slow, delighted by small things | 1920 | 3 |
| The Sculptor | an Englishman of forty-five who has not slept: hoarse, dragging, then sharp | 1923 | 3 |
| A Priest of Ilarnek | a temple priest of fifty-five: high, silky, fussy, courteous to a fault | 1919 | 2 |

**They are in no library.** The plan has ten places for voices, and these are twenty-one. What makes them the same person each time is the design
itself: the same description, the same seed (the year of the person's tale) and the same one of the three previews give back the same voice, whatever it
is given to say. That was measured before it was relied on: two takes of one design are as alike as two takes of a voice that is kept (0.71 to
0.76 by a speaker network, where two different people come to 0.15). So every line was recorded through the design call: three to five lines of one
person to a call, an empty line between them, cut apart afterwards at the quiet. `tools/voices/doors.json` holds each description, seed and preview,
and every take as it was asked for. The voice ids in `speechCast.ts` are those of the previews chosen.

**To give one of them a new line:** `python3 -I tools/voice_lines.py ask <person> "<performed line>"` prints what `creative_design_voice` is to be
given; download the preview it names; `python3 -I tools/voice_lines.py cut <take.mp3> <lines.json> public/voice` reads it back, cuts it, levels it and
names the files (`VOICES_TODO` writes the lines). A call costs about half a credit a character. **To keep one for good**, save its preview with
`creative_save_designed_voice`: it takes one of the ten places.

**The accents.** A design described as French, Italian or Persian kept coming out in British English. Three things together held: a first sentence in
the mother tongue (the Count, the Father), a tag on every line (`[strong French accent]`), and, for the Count and the Father, the spelling (`ze hour`,
`dere's no morning`). All of that is in the request only; what is shown, and what a recording is named by, is the plain line. *Dunwich* is asked
for as "Dunnitch", *St. John* as "Saint John".

**How they were chosen, since nobody here can hear.** Three previews of each design, judged blind by a listening model that was asked who was speaking
(years, country, a man or a woman) and not told; by an accent judge trained for this on 628 labelled samples of public voices (it tells one accent from native
English 83 to 93 times in 100); by a probe for a man's or a woman's voice (993 times in 1000 right on samples it had not heard); by a language
recogniser and by pitch and pace. Derby and Manton were designed a second time because the listener kept hearing women; the robber, Atal and Ammi took
the preview heard most surely as who they are. Each finished line was then read back by a recogniser and compared with its own person's others.
**That is measuring, not listening:** whether a voice is right for its person is the author's to say, and any of them can be recast from here.

**Through the door.** `door: true` in the cast sends a voice through `render/audio/throughDoor.ts`: the highs let down on a shelf, not cut away, so that
every word stays clear. The files themselves are clean and dry.

**Out of the case.** `cased: true` (the Major alone) sends it through `render/audio/throughLeather.ts`: near, boxed, and heard from where his case is, or from the investigator's own hand while they carry it (`render/caseVoice.ts`).

**The demo** has nine of them, and three lines of its own (Manton's two that would name Carter, and Elwood's last): `DEMO_OWN` in
`data/speechShutIns.ts`, recorded beside the full game's.

## The people who wait at the places

Those who stand at the points of interest (docs/THOSE_WHO_WAIT.md, `data/placePeople/`; 28 December 2026) speak in the same way, by the same word of the author's: each in
a voice designed for them from what the tale says of them, and for nobody else. Their lines stand as they are performed in their own files; what is only seen, or muttered as
one comes near, is not recorded. `tools/voices/people.json` holds each design, with Zadok's.

| who | a voice of | seed | preview |
|---|---|---|---|
| Major Clapham-Lee | an English army surgeon of fifty-five: a light dry baritone, clipped, courteous, amused at himself | 1922 | 3 |
| Alice Keezar | a professor's former wife of fifty-five from a Massachusetts mill town: a small, exact alto, tart, tenderness kept well down | 1935 | 1 |
| Father Iwanicki | a Polish priest of fifty: warm, low, a little rough, looking for the right word | 1932 | 3 |
| Charles Dexter Ward | a shy young man of twenty-six from an old Providence house: a light tenor, a little short of air, quick and warm when something delights him | 1928 | 1 |
| Eliza Tillinghast | a gentlewoman of twenty-seven out of 1772: a low, level alto, every consonant finished, the humour held well back | 1772 | 3 |
| Ezra Weeden | a seaman of eighty-four, born in 1740: a low, dry, weathered baritone, clipped as a ship's log | 1770 | 2 |
| Barnabas Marsh | an old gentleman of seventy-six, the head of a counting-house: a light, cultivated baritone, vain, amused and kind, a little water low in the throat | 1852 | 2 |
| Emmeline Marsh | his wife, of seventy-two, from Ipswich: light, dry and clear, brisk, a tenderness she would rather one did not notice | 1877 | 3 |
| Pth'thya-l'yi | a great lady of the sea, eighty thousand years old, with a Yankee sea-captain's English: a deep, dark contralto, grand, amused, never in a hurry | 1846 | 2 |
| Lavinia Whateley | a woman of fifty from the hills behind Dunwich: high, light and soft, eager, and shy of having said too much | 1928 | 1 |
| Old Wizard Whateley | her father, of eighty: dry, high and cracked, a wheeze under it, sly and very much amused by himself | 1924 | 3 |
| Mr. Noyes | a Boston gentleman of forty-two: a warm baritone with beautiful diction, the pleasantest person one has met in weeks | 1930 | 2 |
| Jan Martense | a Dutch farmer's son of twenty-eight, home from the war in 1762: a light, level baritone, stiff, courteous, on guard | 1762 | 2 |

They are recorded as the people behind the lit doors are: through the design call itself (`eleven_ttv_v4`), four to ten lines of one person to a take, an empty line between two,
the take cut at the quiet. The text a voice is designed on is the person's own first lines, so the preview that is chosen is already a take of theirs. **To give one of them a
new line:** `python3 -I tools/voice_lines.py ask <person> "<performed line>"`, as above. A line that comes out much softer or louder than its person's others is set right by a gain
written into the mp3's own frames (steps of 1.5 dB), so that nothing is coded twice.

- **Major Clapham-Lee** speaks out of a closed leather case. His recordings are dry; the case is a sound of the game's, still to be built.
- **Father Iwanicki** needs what the Count and Father Merluzzo needed: a first sentence of his description in Polish, `[strong Polish accent]` before every line, and the spelling
  (*de*, *dat*, *dey*, *vent*, *vould*, *vindow*; *Ivanitski*, *Joe Mazurevich*), in about one word of five, so that he is understood at the first hearing. *What*, *were*, *words*, *wall* and
  *with a* are left as they stand: as *vat*, *vere*, *vords*, *vall* and *vit a* a recogniser heard other words in them (*that*, *divorce*, *Duval*), and six of his lines were made again for it. A thicker tag and doubled r's bring no more of the accent.
- **Charles Dexter Ward** says *Jenckes* Street as "Jenks", and *Pawtuxet* is given in IPA, as for the others who say it. "You did come. What's lit?" is put together from two takes
  (29 December): his first try went up to 380 Hz, and in two calmer ones a recogniser heard "What's led?" and "What's laid?"; so "You did come." is the warm one, and "What's lit?" is as he says it, clearly, at
  the end of another line. It lies between 96 and 320 Hz.
- **Eliza Tillinghast** speaks English as it was before there was an America: of her three previews one was a modern American, and was left. Years are written out in the request
  (*seventeen sixty-three*). Ward and Weeden are Americans, and had to stay so. **Ezra Weeden** was chosen for being nobody else: his other two previews were too near to Ammi Pierce and Zadok.
- **Barnabas Marsh** says no *m*, no *b* and no *p*, for his lips no longer meet: his lines are written so, and a new one must be. Nothing in his description says it, or the voice would lisp.
- **Pth'thya-l'yi** says her name as "Pith-thee-ya lee". Her voice is strange by its depth alone: every word is finished, and nothing in it growls.
- **Old Whateley** is asked for with *aout* as `/ˈæʊt/`: as it is spelled he said "about". *Drat ye* is `/ˈdræt ˈjiː/`, *arter* `/ˈɑːftə/`, *Whateley* "Whaitly", *Yog-Sothoth* in IPA.
  *Twicet*, one syllable, came out as "twice-it": the small vowel was cut out of the take. **Lavinia's** *yourn*
  is `/jɔːɹn/`: as it is spelled it was heard as "urine". Her other spellings stand as they are written.
- **Jan Martense** says his own name as a Dutchman does, "Yahn Mar-ten-seh", with a rolled r; Arthur Munroe, who is none, says "Mar-tens". Both are left so.
- **Whoever comes to a place next is done in the same way**, and gets a row in the table above, an entry in `people.json`, one in the cast, and leaves `UNHEARD` (`data/asks/unheard.ts`).

## The tall man

One man and one voice (`npc:tall_man`) for all four places where he can be spoken with: Meadow Hill, where something has fallen, the corner, and beside the throne (docs/THE_TALL_MAN.md, "His voice"). Of six
trial voices the author chose the third (29 December 2026): a gentleman of about fifty who is at home everywhere, a clear, light baritone, dry and gentle, close, kind, never a threat. Seed 1927,
preview 3; the design is `tall_man` in `tools/voices/people.json`, and the trial take itself holds nine of his lines. His lines stand as they are performed in `data/tallMan.ts` (`HIS_WORDS`) and
`data/asks/tall_man*.ts`, and `askLines()` gathers them. In the demo he says those of the hill alone.

- **To give him a new line:** `python3 -I tools/voice_lines.py ask tall_man "<performed line>" ...`, ten to fifteen of his lines to a take, as they are short.
- **What he says when he is not there** (`data/speechNear.ts`, 2 January 2027): the twenty-five lines of the voice at the third stage and the fifth that stand low on the screen, in the same voice, nearer and quieter than his others and with no hush in them. They are played near the ear and dry (`render/audio/speech.ts` `near`), three quarters of a second after the line comes; each is to begin at once. A line without its recording is read.
- *Gaol* is asked for as "jail"; every other name as it is written.
- What is marked `[quietly]` or `[gently]` tends to come out hushed, with breath in it, which he must not have: most such lines came out nearer when they were asked for again with `[kindly]` in the request. The data keep their tags.
- One or two words alone (*Yes?*, *Quite.*, *Certainly.*) were always asked for in the middle of a longer take.

## Making the recordings, and making them again

1. `VOICES_TODO=todo.json npx vitest run tests/voiceCoverage.test.ts` writes every line that has no recording:
   its clip name, speaker, voice and the performed text.
2. Make one take of each in its voice with model `eleven_v4`: in ElevenLabs' Text to Speech, or through the
   ElevenLabs connector (`creative_generate_speech`, one generation each, the voice id from the table, the
   performed text as the prompt, with the three names above respelt in IPA). A take that sounds wrong is made
   again, not cut.
3. Save the MP3 (128 kbit/s, 44.1 kHz, as ElevenLabs gives it) as `public/voice/<clip name>.mp3`. Peaslee's takes first go through `tools/voice_process.py` (his treatment, below); no other voice is touched.
   Several short lines of one person may be asked for in one take, an empty line between them, and cut apart with `tools/voice_lines.py cut`: it is how the lines of 28 December 2026 were made.
4. `VOICES_INDEX=1 npx vitest run tests/voiceCoverage.test.ts` rewrites `index.json`; `npm run check`.

To **recast** a speaker: change its voice in `speechCast.ts`, make its lines again (the names do not change),
run the tests. To change a **performance**: edit the line's tags in the `speech*.ts` file and make it again.
To change a **word**: change `data/npcs.ts` (or the line in `speechBosses.ts`) and its performed form together,
delete the old recording and make the new one. A person's line added to `data/npcs.ts` fails `speech.test.ts`
until its performed form is added, and is shown and not heard until its recording is made.

A designed voice is made with `creative_design_voice` (a description and a line of the speaker's own words, 100 to
1000 characters; three previews), kept with `creative_save_designed_voice`, then used as any voice id. Its safety filter
refused one description once (Brown Jenkin's, which said a man trapped in a rat; it passed said plainly as a creature).

## What was checked, and what was not

**2 January 2027 (what ten of the people everybody meets can be asked since: Willett 42, Peaslee 40, the Operator 50, Nathaniel 35, Zadok 33 of 60, Morgan 32, Curtis 29, Wilmarth 28, the surgeon's assistant 28, Gilman 27): 344 recordings, 39 minutes, 36 MB,** in the voices they had: the
Operator, the assistant and Zadok by their designs (`eleven_ttv_v4`, the same words, seed and preview), the others by their voice (`eleven_v4`), in forty-five takes of five to thirteen lines, cut apart, and Peaslee's treated line by line as his others are. The price was a whole credit a letter, tags counted, both ways.
Every line was read back by `small.en`, and where it wrote something else by `medium.en`: what is left is spelling, names and the spoken accents (*round* as "around", "I'd" as "I had"), and one word: the Operator's yawned "Then it can stop ringing." is heard as "could", also in its second try, the only line asked for twice for its words.
By the speaker network each is like his own earlier lines by 0.71 to 0.86 on the average, where those are like one another by 0.70 to 0.88. The least alike are a second or two long, or whispered: Morgan's "How many?" (0.26), Zadok's "The WHOLE of it?" (0.31); and six of the Operator's that were asked for in one take (the tired ones: "Did I say something to you about the Crowninshield place?",
"Dunwich? That's a party line.", "In his boots.", "Dunwich is dead.", "He's asleep, though.", "Three long.": 0.44 to 0.57), which may sound like another woman. Each one's middle loudness lies within a decibel of what it was. `[quietly]`, `[softly]` and `[calmly]` were asked for as `[calm]`, `[gently]` as `[kindly]`, `[dreamily]` as `[wistful]`, against the hush; two are a little hushed all the same, one of the assistant's and one of Wilmarth's. The data keep their tags. Nobody has listened to them.

**2 January 2027 (the tall man's 33 later lines: eight answers of his talks, and the twenty-five he says inside the investigator's thoughts, `data/speechNear.ts`): 1.4 minutes,** in three takes and a fourth of two lines. By the same description, seed and preview as the others. `small.en` read
every line back word for word (it writes *97* for "ninety-seven" and *anymore* in one word). Each begins within 0.07 s and ends within 0.25 s of its last word, for the game makes the silence about them itself. "It is very like a dance." and "They were a very good audience." were asked for again with `[kindly]` in the
request: marked `[dreamily]` and `[reminiscent]` they had come out on the breath (more of it than in any other line of his), which he must not have. The twenty-five stand within a decibel and a half of one another (-20.8 to -22.1 LUFS), by a gain in the mp3's frames: they come one at a time, near the ear, over a world that has gone quiet,
and none may be the loud one. Nobody has listened to them.

**29 December 2026 (the tall man: 183 recordings, 11 minutes, 11 MB),** nine from the trial take the author chose and the rest in sixteen takes, the last two of them second tries. The speaker network holds the whole of him against that trial at 0.90, and one line against all his others at 0.78 on the average;
the four it does not know him by (*Yes?*, *Have you?*, *Not at all.*, and *Quite.* at the edge) are a second long or less. Nobody he was measured against comes nearer to him than 0.50 (the robber), and the Black Man, whom he is, stands at 0.42. Every line was read back by itself by `small.en`, and 34 that were short, soft,
made again or written otherwise once more by `medium.en`: every word is there but one that wants an ear, *wants* in *"That wants looking at"*. Both recognisers write "one's" for it, in all three tries; a recogniser of bare sounds hears "wants".
Seventeen lines are second tries, most of them because the first was hushed or rough, one because it was heard as other words. His middle loudness is -21.3 LUFS; twenty lines that lay more than 3 dB from it were moved towards it by a gain in the mp3's frames. His voice lies at 127 Hz in the middle, at 4.9 syllables a second.
No pause that is not written is longer than 0.7 s, and the longest of them stand between two sentences. Nobody has listened to the recordings. The lines written for him after 11:30 UTC of that day, and those of the fair copy, were left for a later call: they are the next entry.

**29 December 2026 (a second pair of ears over all thirteen who wait at the places, 313 recordings):** somebody who had made none of them measured each file again and trusted no report. Every line was read back by
`small.en`, and the 102 where it wrote something else, or that are short or were made again, once more by `medium.en`; where the two did not agree, by a recogniser of sounds and by the shape of the sound at that place. Every file was laid
back onto the take it was cut from, to see what stood just outside each cut. **Three were mended, none asked for again:** Old Whateley's "A key?" began with the last *k* of the line before it in the take ("Milk."), and was cut again; his
*twicet* had two syllables; and Ward's "You did come. What's lit?" was too shrill (above). Twelve soft lines of Clapham-Lee, Alice, Barnabas Marsh and Pth'thya-l'yi were raised by 1.5 to 3 dB. Every file begins within
0.2 s and ends within 0.4 s, no peak stands over -1 dB, and no click was found. Each person's middle loudness lies between -20.9 and -23.4 LUFS (the fifteen at the signs: -18.8 to -26.1, their middle -23), and the softest lines at the shore stand over the surf.
They speak 4.1 to 5.3 syllables a second without the pauses, as everybody else does; Jan Martense and Ward are the quickest. The nearest pairs, over every line: Iwanicki and Joe Mazurewicz 0.62, Clapham-Lee and Johansen 0.53 (another
accent and another land), then nobody over 0.49; people cast long ago come to 0.63. None has a telephone's band. Inside the long lines the voice stays its person's: of 495 stretches of three seconds only a wheeze of Old Whateley's and a low beginning of Ward's stand nearer to somebody else. **What stays:** "arter me" is said "after me"; "Drat ye" runs together; Lavinia's *daown*, *aout* and *naow* are nearly plain; Noyes's "Nobody's said" sounds
much like "Nobody said". Nobody has listened to them.

**29 December 2026 (the other seven who wait at the places: Barnabas Marsh 27, his wife 19, Pth'thya-l'yi 23, Lavinia 31, Old Whateley 27, Noyes 22, Jan Martense 25): 174 recordings, 15 minutes, 14.2 MB,** in 25
takes, one design each, chosen and read back as the first six were (next paragraph). Every word is there. What the recogniser wrote otherwise is the hill people's spelling ("sit down" for *set daown*), names and numbers.
**Fifteen lines were asked for again.** Three of Lavinia's: one word heard as another, and two so hushed that they were hardly like her. Eight of her father's: *aout* had come out as "about" in three, *arter*, *twicet*
and *drat ye* were not clear, and "Milk." was high for him; two of those eight (*twicet*, "Milk.") stay as they were first said, being better so. His take was also cut again by hand between two lines, where the recogniser had missed "How'd he make aout?". Of four short lines of Jan
Martense's made again two were kept. A recogniser of sounds that knows no words went through all twenty-seven of Barnabas Marsh's lines for an *m*, a *b* or a *p*, and heard none. By the speaker network a line is like its own
person's others by 0.74 to 0.80 on the average; the least alike are words of a second or less, or hushed: Old Whateley's "Milk." (0.27), Noyes's "Not now." (0.38, the one time he is sharp), Jan Martense's "That is so." (0.45). The nearest
other person is like them by 0.23 (Pth'thya-l'yi) to 0.49 (Old Whateley, to Ammi Pierce: two old farmers of one country). By the judge of accents Noyes stands above 95 in a hundred true Americans, Barnabas Marsh above 72, his wife 57, Old
Whateley 56, and Jan Martense 29, who has something of Dutch, Pth'thya-l'yi 29, who is no American, and Lavinia 22, who was chosen for being the lightest and cleanest of her three and not for it. Twelve lines
that stood too soft were brought up. One take of Pth'thya-l'yi's (nine lines) had a rumble between 30 and 50 Hz under it: it was taken out under 60 Hz, well below her voice, before the take was cut. **Nobody has listened to them:** whether Barnabas's water is charming or a cold, whether Pth'thya-l'yi is grand, whether Lavinia is fifty and not a girl, and whether her father is funny, is the author's to say.

**28 December 2026 (the first six who wait at the places: Clapham-Lee 22, Alice 26, Iwanicki 24, Ward 30, Eliza 29, Weeden 8): 139 recordings, 13 minutes, 12.6 MB,** in 25 takes. Each voice was
kept from three previews of one design, by what can be measured: a judge of accents, pitch and roughness, the words read back, and how unlike it is to everybody who speaks already. Each line was
then read back by faster-whisper (`small.en`), alone and within its take; what it wrote otherwise is names it cannot know (*Curwen* as "Kerwin"), numbers, and Iwanicki's accent. **Read back so, nine lines were made
again and are right now:** two of Clapham-Lee's had lost or changed a word ("Nodding." was never said), one word of his was not clear, and six of Iwanicki's were spelled so far that another word was heard. Three of Ward's
were tried again for being shrill or drowsy; two of them stay as they were first said, for the new takes were less clear. Nine of Iwanicki's were tried again for
more of an accent, with a thicker tag and doubled r's: the judge heard no more of it than before (five were kept, for being more like his others). The accent is plain to it in ten of his twenty-four lines; in
the others it hears about as much of it as in Joe Mazurewicz's, and less than in most true speakers. The tool cut two takes before a line's last word instead of after it ("Here.", "Green."): they were cut
again, and its rule was mended. By a speaker network a line is like its own person's others by 0.75 (Clapham-Lee) to 0.87 (Weeden) on the average; the least alike are short ones: Ward's "You did come. What's lit?"
(0.48, the most excited thing he says), one of Clapham-Lee's (0.51). The nearest other person is like them by 0.18 (Eliza) to 0.41, where two different people come to 0.15 to 0.4; **Iwanicki alone stands nearer to
somebody, by 0.63 to Joe Mazurewicz:** two Poles of an age, in one accent and out of one parish, who a listener may take for brothers. Every take was levelled to -21 LUFS; ten lines that
stood more than 4 dB from their person's middle were brought to within it. **Nobody has listened to them:** whether a voice is right for its person, whether Ward's delight is charming or shrill, whether Iwanicki is a priest
and not a joke, whether Weeden sounds eighty-four, is the author's to say, and any of them can be cast again.

**28 December 2026 (the people behind the lit doors, and new lines for five others): 274 recordings, 39 minutes, 37 MB.** 240 were made by the twenty-one
designs (above), 82 takes in all, and 34 in the cast voices of Gilman (4), Wilmarth (8), Willett (11), Dyer (5) and Nathaniel (6), eight takes in all, one try each.
Every take was read back by faster-whisper (`small.en`) and cut at the quiet between two lines. No tag was spoken as a word. What the recogniser wrote
otherwise is numbers ("forty" as "40"), names it cannot know, and the spelled accents. One gain was set for each take, so that a whisper stays softer than its
neighbours: the people behind the doors at -20 LUFS (their door takes some of it), the five at the mean of what they had (-22.5 to -25.5). Four whispered lines stood
more than 4 dB under their speaker's others (one of Derby's by 13) and were brought up to that. Each line was compared with its own speaker's others by a
speaker network, and with everybody else's: on the average a line is like its speaker's others by 0.77 to 0.92, and like the nearest other person's by 0.23 to 0.63.
The four least like their own (a whisper of Derby's, 0.43, one of Elwood's, a hushed one of Czanek's, a short one of the Operator's) are still nearer to them than to anybody.
Nobody has listened to them.

**The same day, five recordings were cut and not made again.** Every compass word had been the mirror of the map (docs/DECISIONS.md): the wrong word was taken out of
`npc-peaslee-2gbin5`, `npc-peaslee-e17lmc`, `npc-gilman-3fmymp`, `npc-kuranes-1n6qxoq` and `npc-akeley-1sigg3p` at the quiet about it, since three of those
voices were designed in another workspace and cannot be recorded with here. Nine recordings of lines nobody says any more were taken out.

**14 October 2026 (the Witch House's ten lines of Gilman).** The five stages of the Witch House quest brought ten new lines for
`npc:gilman` (`data/npcs.ts`, performed in `speechNpcs.ts`); each was made in his cast voice (Will - Relaxed Optimist, premade) in
`eleven_v4`, one take each, 1,745 credits in all (about one credit a character: `creative_generate_speech` priced the longest at 252
for 252 characters before it was run), and saved under its clip name; no line now lacks a recording. They are 6.3 to 15.4 seconds
and 119 to 265 KB. Read back offline (faster-whisper `base.en`): no `[tag]` was spoken as a word, nine match the words to 0.97 or
better, and one (`npc-gilman-155qy3l`) says "She's in the garret" for "She is in the garret" — kept, the same words contracted.

**14 October 2026 (Peaslee's "Find him.").** The author heard it shouted, and with too little pause after it. The performed line had `[urgently] Find HIM.`; measured on the clip (faster-whisper word times, RMS per word), "Find" and "him" ran at -16 and -14 dB (peaks 0.85 and 0.68) against -19 to -26 dB (peaks 0.2 to 0.4) for the words that follow, the speech-to-text pass wrote "him!", and the silence after it was 0.34 s (round 42's treatment cuts every pause over 0.4 s to 0.22 s, so no tag could have given it more). It was made again twice. First through the connector, `[quietly] Find him. [long pause]`, one take, 271 credits, flow ZbPmAJXxTjkJ0CBzCA0a: the author did not like it. Then by the author in ElevenLabs' Text to Speech, Eleven v4, his cast voice, **speed 100%, stability 50%, similarity 75%** (the take's file name says so); its tags were not kept, so those in `speechNpcs.ts` (`[quietly] Find him. [long pause]`) are the first re-make's and may differ from the take's. That take (15.7 s, the words as written, 1.26 s of silence after "him") was treated as his others are, with `tools/voice_process.py` (below), the pause held at 1.0 s. Measured on the clip as shipped: "Find" and "him" at -18 and -22 dB (peaks 0.79 and 0.38; "Gilman" is -14 dB at 0.84 and "had a room" -12 to -13 dB, so the phrase sits under the line's loudest words), then 1.0 s of silence; 12.8 s long (it was 11.35 s); median pitch 103 Hz (the old take's 98; his lines run from 83 to 131). The speech-to-text pass writes "a tall man" for "the tall man" on the treated clip, as it did on the old one; on the untreated take it read "the". Level and spectrum sit within the spread of his other ten (mean level -27 dB against -23 to -27). The treated clip has not been listened to yet (the author heard the take before it was treated). A tag of urgency together with a leaned-on capital makes this model shout: use one or the other, and check a line that leans on a word by its peak.

**Peaslee's clips are treated** (round 42; `tools/voice_process.py`, made 14 October 2026 because the round left no script): a take is played at 0.91 (his pitch and pace fall), sped by WSOLA (x1.26: about 12% brisker than the take), every silence over 0.4 s cut to 0.22 s (`--hold START:LEN` keeps one), levelled to a peak of 0.87 and written at 56 kbit/s mono. The numbers were fitted, not recovered: run on the unprocessed take of a line still in the history (698a0e2) they give the clip that shipped, to the same length, its pauses within 0.1 s and its spectrum within 0.3 dB a band to 6.4 kHz. **To make a Peaslee line again, run the take through it** before it goes into `public/voice`: a raw take is a different, higher and slower, voice.

**28 December 2026 (Zadok without the telephone).** The author heard him "like its coming from an old radio or telephone". Nothing in the game did that to him: his voice itself was designed so, and every clip of it ended at some 3.4 kHz with next to nothing under
300 Hz, which is a telephone's band (the share of his sound between 5.5 and 8 kHz lay 35 to 53 dB under his middle; it lies 10 to 21 dB under it now). A clone of him kept the band, so he was designed again, in Voice Design (`eleven_ttv_v4`), from the same man:
ninety-six, cracked, wheezing, loose with whiskey, New England. Of the previews the one nearest to the old voice was kept, compared inside the telephone's band only (0.64 by a speaker model, where two different people come to 0.15 to 0.4). His nine lines are said word for
word as they were, one take each (`eleven_v4`, 633 credits), levelled to the old ones; a whisper that was softer than the sea is lifted 3 dB. Read back by machine, every word is right but one name no machine knows (Y'ha-nthlei). His description, seed and preview are in
`tools/voices/people.json`. **Not heard here:** whether he is still the Zadok one knew is the author's to say.

The takes were made on 1 October 2026 on a Creator plan; v4 then cost no credits.

- Every file is an MP3 of 3.4 to 20.7 seconds (23.6 minutes in all) and at most 350 KB (25.7 MB in all); its
  length is the one ElevenLabs reported for it, to within 0.1 s; the speaking rate (letters a second) of each
  speaker's lines is even, and the five slow ones are the lines with a `[long pause]`.
- **Read back by a machine.** An offline speech-to-text pass (faster-whisper, `base.en`, with `small` for the
  doubtful) over all 177: no `[tag]` was spoken as a word; 97 match the words letter for letter and 172 to 0.9
  or better. The five below that are a chant in an invented tongue (Cthulhu's), a number written in digits
  (Charles's "six hundred") and three names the recogniser could not know (Zamacona, Shub-Niggurath,
  Yog-Sothoth). Five takes whose plain words were misheard (the Black Man's two, Carter's, Zadok's, Curtis's)
  were made again, and by both models together each new take read back closer than the old and replaced it.
  This says what was spoken, not how well. (ElevenLabs' own transcribe node is no use for it: given a speech
  node it hands back the prompt.)
- **Not heard.** Nobody has auditioned the takes or the casting: whether a voice suits its speaker, whether the
  great ones are great enough, whether a `rate` and an `echo` are right, whether a line is acted as it is
  written. The level was measured against the bed (the `AUDIO.speech` make-up gain), not judged by ear. Listen
  to them (the flows below hold every take, with its prompt), then recast or re-perform what is wrong.

The takes are in these ElevenLabs flows (open one to hear each with its prompt; they hold some strays: a
failed take from the free plan, a transcription node):

| the takes of | flow |
|---|---|
| Peaslee | https://elevenlabs.io/app/flows/1TqtoOE11p9jPy5K7yBl |
| Gilman | https://elevenlabs.io/app/flows/i7qeWNwDSuXuJIcXHnpx |
| Morgan | https://elevenlabs.io/app/flows/WyzCqqSa5kd4vnsoN4qK |
| Kuranes | https://elevenlabs.io/app/flows/0Jj6WIeAKV52w3MwMK3o |
| Zadok | https://elevenlabs.io/app/flows/7XCVhnhl6ZAZsVqw2r1e (until 28 December 2026: https://elevenlabs.io/app/flows/IAH3scJorZ5JL0RpNfzs) |
| Wilmarth | https://elevenlabs.io/app/flows/daiFFCALezrPVstxAD5R |
| Willett | https://elevenlabs.io/app/flows/fGCpd3EC5aqNpuo8fOPw |
| Curtis | https://elevenlabs.io/app/flows/Rox5Daq6zOrf9t72VRFE |
| Dyer | https://elevenlabs.io/app/flows/w1Pi37BtbbwbN2qBSdf3 |
| the narrator (the opening's five cards, round 46; one take each: flows VUOCILGa3nlTPHEwIwek, eywQHrG4a5BGk6DzK6P9, hHMX21aLEo88On8B9fYh, QoK9xCLHCINjTJUo6reJ, TOqVv3yBFD48pWelyKZz on elevenlabs.io/app/flows/; and the nine lines over the endings, round 55: QlzsuVzjQ8h5w8w5wzKp) | (earlier: https://elevenlabs.io/app/flows/OQnEi4aA8UBUVUPPBTzx) |
| Nathaniel | https://elevenlabs.io/app/flows/z9vwDPvzyk9HQrKFoDFf |
| Gilman, Wilmarth, Willett, Dyer and Nathaniel, their lines of 28 December 2026 | https://elevenlabs.io/app/flows/IlXNqdehHwn3dgsMfqUV |
| Peaslee, Gilman, Morgan, Willett, Curtis, Nathaniel and Wilmarth, their lines of 2 January 2027 | https://elevenlabs.io/app/flows/ with FMQ7quLzMLMDubN2uY0q, UkwtH4GtJxUfFqBu61Hm, ALMv2q9ozcpS70GIG45y, Y1m7NsLhNue3FeR4AcGW, Kb9awZVj74psyfgGd0VG, dSobXKQ2N7mkkZnargiF, N5E5OCURoLqMHNsompbP |
| Zamacona | https://elevenlabs.io/app/flows/EZHSLpdOLz3biacgvxGi |
| Johansen | https://elevenlabs.io/app/flows/iCM4caRlch6txnH3ED7P |
| Akeley | https://elevenlabs.io/app/flows/bJcmDdpjp5QLapux1Vfl |
| Carter | https://elevenlabs.io/app/flows/jaV5DlUOWZe9HqySKsdS |
| Nasht | https://elevenlabs.io/app/flows/Cy5uUNSC9NKiC9sLQcxY |
| Wilbur, the Dunwich Horror, Keziah Mason, (Brown Jenkin: removed), the Black Man, Curwen, Orne | https://elevenlabs.io/app/flows/9BYp05KTnTyJHuTy1Ges |
| Hutchinson, Waite, the Whisperer, the Voice in the Tomb, Lilith, Dr Muñoz, Charles le Sorcier | https://elevenlabs.io/app/flows/w90PhVB7eVQVdLnZf8gJ |
| Cthulhu, Dagon, Hydra, Medusa, Hypnos, the Terrible Old Man, Zkauba | https://elevenlabs.io/app/flows/dOQRzJQiBkgIgsQwY5NL |
| Hastur, Tsathoggua, the Great Ones, Yog-Sothoth, 'Umr at-Tawil, Shub-Niggurath, Nyarlathotep | https://elevenlabs.io/app/flows/StyntZxdbmkjrFApkjsc |

## Licence and disclosure

**One voice still to check.** Since round 41 the cast holds only ElevenLabs' own premade voices, which any plan can use, and voices designed for the game, with one exception, the author's own pick (round 45): *Josef Hammer - Deep & Expressive* (Morgan), a voice of the library with its author's licence. The connector gives no licence or usage terms for a voice, so whether his carries the library's "free, unlimited use" mark has to be read in the app (Voices › Explore, his page) before the game is sold. If it does not, Morgan is recast in `speechCast.ts` and his lines recorded again (the clip names do not change with the voice, only the files do).

Recordings made under a plan carry that plan's terms, and a library voice has its own licence: check both
before the game is sold (`public/voice/CREDITS.md`). The credits (`data/credits.ts`) say the voices are
synthetic and whose. Steam asks that AI-generated content be disclosed on a game's store page.
