# Sound

How the game sounds, what it is made of, and how its sound is kept in balance. (Voices: `docs/VOICES.md`. Recordings still to
be made: `src/data/plannedSounds.ts`. Credits and licences: `public/audio/CREDITS.md`, `public/music/CREDITS.md`.)

## What sounds are made of

| Layer | Where | Made of |
| --- | --- | --- |
| **The effects that were made in code** (2026-12-31) | `data/effectSets.ts` (generated), `data/recordedAs.ts` (which recipe is which recording), `data/effectLife.ts` (how each play is varied), `render/audio/effects.ts` (heard once), `render/audio/held.ts` (held), `public/audio/made` | 1,350 takes of 295 sounds, ElevenLabs sound effects: [below](#every-made-sound-recorded-2026-12-31). A recipe is now its sound's level and length, and what stands in where its files cannot be read |
| Event stingers | `data/sounds.ts` (`STINGERS`), `render/audio/cues.ts` | those recordings (`made/cue`); some with an older recording in front (`data/samples.ts` `STINGER_SAMPLES`) |
| Recorded sounds | `data/samples.ts`, `public/audio/sfx` | 291 CC0 recordings (55 of them found in round 40 for the doors, hands, mist and acts: `data/plannedSounds.ts`), a few takes to a set, one drawn at random (never the last twice) at a pitch drawn from the set's range |
| Hits, falls, breakages, the revolver (2026-12-28) | `data/impactSamples.ts` and what reads it (below, "Hits and blows"), `public/audio/sfx` | 350 takes cut from ElevenLabs sound effects, the arms' swishes too since 2026-12-31 (`made/arms`), the shot and its tails since 2027-01-01 (`tools/revolver_sounds.py`) |
| A horror's blows | `render/audio/attackAudio.ts`, `data/plannedSounds.ts` `atk(...)`, `public/audio/sfx/atk_*`, `swipe*` | CC0 recordings by element for a bolt's landing, a burst and a throw; a foe's swing its own whoosh. Caster attacks add no procedural tones or fallback while recordings load. |
| The standard creatures (2026-12-25) | `data/creatureSounds.ts` (who has what), `data/creatureSets.ts` (generated), `render/audio/creatureVoices.ts`, `public/audio/foes` | ElevenLabs sound effects of each creature's own (its call, its start, its hurts, its death, its effort, its blows, its body), beside the shared recordings that suit it (below) |
| Rain and a bolt on the ground (round 59) | `render/audio/weatherBed.ts`, `public/audio/amb/rain_*`, `sfx/strike*` | a light rain and a downpour recorded, each read twice and panned apart; four close strikes |
| What is held (2026-12-31) | `render/audio/held.ts`, `public/audio/made/{bed,drone}` | the flames, the dungeons' still beds, the wheels on each ground, the car's engine, the realms' drones, the gale, the ship's wash, the Sleeper's breath: 48 recorded loops, each read by two heads. Nothing held is made in code any more, nor drawn ahead on another thread |
| Ambience | `data/samples.ts` `AMBIENCE`, `public/audio/amb`, `render/audio/ambience.ts` | looped beds with spot sounds, breathing |
| The trees (round 126) | `render/audio/leafBed.ts`, `data/windTuning.ts` `LEAF_SOUND`, `public/audio/amb/{canopy,pines,boughs}`, `sfx/tree_creak*` | three CC0 recordings of wind in trees, mixed by the stand about the listener and the gust on it; a trunk's groan placed where it stands |
| Between two places (2026-12-30) | `data/journeySounds.ts`, `render/audio/journeyAudio.ts`, `render/audio/deepBus.ts`, `public/audio/sfx/journey_*`, `amb/deep_water` | twenty-six ElevenLabs sound effects and a loop, by the way one goes; and the world's own sound, that goes under with it (below) |
| The voice in the night sky (2027-01-02) | `data/claimSong.ts` (the tune), `data/claimSound.ts`, `data/claimSwell.ts` (measured), `render/audio/claimVoice.ts`, `public/audio/claim` | the people of this game, singing: eighteen recordings put together by a program from ElevenLabs voices (below) |
| Dungeons (round 124) | `data/dungeonAmbience.ts`, `data/roomSounds.ts`, `render/audio/roomAmbience.ts` | each roofed kit's own beds and spots (recordings, all of them since 2026-12-31), with a dungeon's own voices laid over its kit's |
| Every dungeon, boss hall and open arena (2026-12-28) | `data/placeSound.ts`, `data/places/*.ts` (who has what), `data/placeSets.ts` (generated), `data/hallVoices.ts`, `render/audio/atm/places.ts` and the `place*`, `hall*`, `haunts`, `loopVoices` files beside it, `public/audio/places` | an air of its own, things that sound where they stand, what goes by, what a blow shakes loose, the place's answer as a fight closes and ends, and its own echo: ElevenLabs sound effects, over the kit's: [PLACE_SOUND.md](PLACE_SOUND.md) |
| Doors | `data/doorSounds.ts`, `render/doorViews.ts`, `render/audio/throughDoor.ts` | a recording by the leaf's matter, played to last as long as the swing; the knock at a lit door, and the voice behind it (below) |
| Menus | `data/foleySounds.ts` `UI`, `ui/menuSounds.ts` | seven small sounds (move, choose, back, tab, open, close, tick), quiet, wood and paper |
| The investigator's hands | `data/foleySounds.ts` `HANDS`, `render/audio/foley.ts` | a guard lifted, a draught swallowed, the Reagent's needle and plunger, a flask lobbed and burst (with the violet salt in it, gone up at once), a paper of salts opened for the next one, an arm taken up, an arm reinforced, a knee bent and risen from, coins counted |
| The lantern and its oils (2026-12-28) | `data/lanternSounds.ts`, `render/audio/lanternFoley.ts`, `render/audio/lanternVoice.ts`, `public/audio/sfx/{oil,lantern}_*`, `amb/lantern_*` | CC0 recordings of a flask opened and poured, of flames catching, shaking and going out, and of four oils burning; one more burning, and the powder that lays a thing bare, ElevenLabs (below) |
| What the slain leave | `data/foeLootSounds.ts`, `render/foeLootViews.ts` | by what a thing is made of: its touches of the ground, softer each, and its going into the pocket; a star-stone and a shard ring four notes as they come to rest |
| The mist wall | `data/foleySounds.ts` `mistPass`, `render/bossFog.ts` | made for the length of the walk through it |
| The people | `data/actBeats.ts`, `render/audio/actFoley.ts` | each act's sounds on the beat of its pose (a page, a draw on the pipe, a knife's stroke, a nib…) |
| Voices | `data/speech*.ts`, `public/voice` | ElevenLabs recordings (the narrator through a stone chamber's reverb: `render/audio/voiceRoom.ts`) |
| Music | `public/music` | the title theme, fifteen realm tracks and forty-eight boss themes (Suno), a procedural boss score in code for where a theme is missing |

All of it is royalty free: the recordings are CC0 (a test, `tests/samples.test.ts`, refuses a file with no credit or no CC0 row), or
made with ElevenLabs on the author's own account. **Two things are not that, and are on the author's list to check:** the title theme
(`public/music/subterranean-pulse.mp3`: author and licence unknown, `public/music/CREDITS.md`) and the realm tracks, the boss themes and any sound
made with Suno (commercial use only if made on a paid plan; the plan and date are to be kept in the credits).

## Boss themes (round 44)

Every horror fights to a theme of its own (`data/bossMusic.ts`: 48 tracks, a pair sharing one; `public/music/bosses`, the MP3s as
Suno made them, untouched). While a fight is engaged its theme plays on the scores' bus (the music setting, the sanity FX, the
near-death muffle): in with the fight (2.5 s; 0.8 s where the entry already drives), on a loop with no audible seam, rising with the
phases, and out when the fight ends (3.5 s). The procedural score (`render/audio/bossScore.ts`) is the fallback: it sounds at once
if a fight begins before the file has loaded, and the theme takes over by a 2.5 s crossfade; it plays on if the file is missing or fails
(asked for again after 45 s), and for a horror with no theme.

- **Which theme** is decided by track, not boss (`bossThemes.ts`): while any engaged fight maps to the theme sounding it stays (Brown
  Jenkin joining Keziah, a partner falling: nothing restarts); going to another while a fight goes on (Kadath: the Great Ones, then
  Nyarlathotep) is a 3 s equal-power crossfade.
- **Where it plays**: `tools/boss_music.py` reads each file offline into `data/bossMusicMap.ts`: its tempo and bar grid (these are
  beat-driven, waltzes among them: 3 or 4 beats a bar, by the autocorrelation of its onsets), `entry` (the first pass begins there;
  full drive within about ten seconds), the loop's two ends on bar lines (whole phrases, at least 25 s, 45 s tried first; the
  candidates ranked by how alike the music is across the seam, the best 24 *tried by sound*: the real crossfade is mixed and its level
  step and spectral-flux jump measured; accepted if the step is at most 1.5 dB and the flux at most 1.5 of the loop's own 99th
  percentile), a crossfade of whole bars (two, else one; at most 3 s; else whole beats, so the drums fall together in it: the realms'
  ten-second crossfade of the body would smear them), `hot` (below) and `gain`. 41 tracks have such a loop; the 7 that have no good
  seam (`canal_blood_ritual`, `dripping_stone`, `fragile_defiance`, `the_alchemists_oath`, `the_hollow_bell`,
  `the_pendulums_last_waltz`, `the_swarm_awakens`; the best cut of each stepped 1.5 to 2.5 dB) loop the realms' way (a long
  crossfade of the body, found as the file loads, `loudness.ts`), and so would a track with no entry in the map. `OVERRIDES` (by
  track id: `entry`, `loop`, `hot`, `trim` in dB) beats all of it.
- **Phases** (`bossScene.ts` reads them; read-only on the simulation): each later phase lifts the theme 1 dB in level and 1 dB in the
  highs (a shelf above 3 kHz), up to two phases. In the last phase a theme with a `hot` stretch (13 have one: at least 12 s, after the
  entry, standing clear of the loop by 0.3 σ of intensity and 1 dB of level, with a seam as good as the loop's) moves to it at the
  next bar line by a one-bar crossfade, and loops it on its own ends; its own gain keeps it within 3 dB of the loop and under the
  ceiling. The `phase` stinger marks each change; no other is added.
- **Voices and scenes**: a horror's spoken line (the `Speaking` event) ducks the theme 5 dB (quick in, 1.1 s out). Under the first
  arrival scene (`cinema.active`) it holds 14 dB down, and comes up over 0.4 s from the next bar line once the scene ends.
- **Ready in time**: the theme of the nearest living, unengaged horror within 160 m of its arena's ring is fetched and decoded
  (`bossScene.ts`); two themes are held at most (`trackCache.ts`, shared with the realms).
- **Level**: a theme's body (of what plays: the first pass and the loop) is brought to **-23 dBFS RMS** with no peak over 0.8
  (`BOSS_MUSIC`; Azathoth, the Haunter and the Ancient Ones are 2 dB under, an `OVERRIDES` trim; the hot stretch has its own trim
  to the ceiling and to 3 dB over its loop). Measured at the output (headless Chromium, 25 s of four fights, with their effects and
  ambience; the procedural score is gappy at headless's low frame rate, so it is the totals that are compared): the procedural fight's
  total is -21.8 dBFS (-21.7, -21.8, -21.6, -22.2); a theme at -18 made it -17.7 (+4.1 dB), at -21 made it -18.9 (+2.9), at -23 made
  it -19.6, **+2.3 dB** (+1.7 to +2.8): within about 2 dB, the fight the loudest part of the game and still under the blows. The
  limiter (-10 dB, 8:1) is barely touched (mean reduction 0.001 to 0.012 dB, at worst 0.17 dB). Each file as the browser renders it
  through the real scheduler: -22.3 to -23.3 dBFS (the trimmed: -24.7 to -24.9), peaks at most -7.8 dBFS.
- **Seams**, rendered through an `OfflineAudioContext` with the real scheduler (two passes of each loop; the level step is the worst
  0.5 s window from a second before the crossfade to a second after it against the median of the 6 s before; the flux the worst
  frame in it against the loop's own 99th percentile): the 41 loops cut on the beat step at most 1.40 dB (flux at most 1.35); the 13
  hot loops 1.34 dB (flux 1.49); every move to a hot stretch lands on a bar line (to 0.002 of a bar). The 7 realm-kind loops step
  3.8 to 20.8 dB across their ten seconds of crossfade (gradually; and drum-smeared, the reason for cutting the others on the beat): they
  are the ones to listen to, with `OVERRIDES.<id>.loop` to mend them.
  `tests/bossMusic.test.ts` keeps the table, the files, the credits and the map in agreement; `tests/bossThemes.test.ts` the player.

## The standard creatures (2026-12-25)

Asked for: every creature that is not a boss given better sound and more of it, made with ElevenLabs sound effects (`eleven_text_to_sound_v3`, prompt influence
0.5), the shared recordings that suited them kept. Each has recordings of its own in `public/audio/foes/<creature>`; the bosses are as they were.

- **Who has what** is `data/creatureSounds.ts`. Every field takes a sound or a list of them (`SoundPick`), and one is drawn each time, a creature's own twice as often
  as each shared one (`render/audio/soundPick.ts`). `deep_one.call` is a recording of its own, `gargle` a shared one. Its own is heard at the pitch it was made
  at; a shared one is still bent to the creature's size. Until a creature's own have loaded, or where one is missing, the shared one or the recipe is heard.
- **A throat to each.** Each body is up to 4.5% higher or lower than its kind, and keeps that (`throat`).
- **`effort`**: a breath or grunt let out as a blow comes, now and then; never over a cry just given, never with a blow that has its own warning (`tells`).
- **`loop`**: the body heard close by (breath, wet skin, chitin). The nearest four at most, two of a kind, from where they stand, a little louder and
  quicker once they hunt; gone as they fall, hide, or the game is paused. It follows no motion: what is seen to beat is no loop's.
- **`flap`**: a wing driven down, heard on the frame it is seen (the Mi-Go, the winged hybrid, the Whisperer's Mi-Go, the Haunter, the Hound, Lilith; the shantak's `snd_wing` is a shared recording). Its clips mark
  each stroke (`snd_flap`, laid by `tools/creatures/wingbeats.py`), and `data/creatureFoley.ts` says what is heard there. `tests/wingbeats.test.ts` holds every beat to a stroke down.
- **What a body does of itself** (`snd_<name>` on the loop it stands in, the one it turns by, a stoop, a wound's flinch) is heard on the frame drawn, a
  standing loop's at `AT_REST` of its gain and giving way to the blows (`tests/restSounds.test.ts`).
- **`mute`**: no call from one the tales give no voice.
- **The small lives** cry in their own voices, and now and then with nothing to alarm them (`Critter.idle`, `data/fauna.ts`).
- **What is loaded**: only the files of the kinds that are about, let go again some while after the last has gone. The numbers are `CREATURE_VOICE` (`data/playTuning.ts`).
- **The files** are cut, cleaned and levelled by `tools/creature_sounds.py` from `tools/creature_sounds.json`, where each take's prompt, length and day are kept; it also
  writes the credits (`public/audio/foes/CREDITS.md`). Every take is brought to one loudness, so `gain` in the set is what places it in the mix, to where the shared
  sounds for the same thing stood. `tools/audio_levels.py` does not read them.

## Hits and blows (2026-12-28)

Asked: "dramatically improve the sound design in any/every way of hits and blows, also the revolver" (the design: `docs/IMPACT.md` §6). Until now
a blow was laid from a few shared sets by how hard it was: measured on one creature, the razor, the cutlass and the rapier gave the same
sound to the last decimal (only the axe had a bite of its own), and a shell was struck as meat is, a little higher or lower by its size. A shot was one recording with no crack in it, everywhere the same.

**A blow is put together from what it was** (`render/audio/blows.ts`, pure; `data/blowSounds.ts`):

- **the crack**, the arm's own (`ARM_VOICE`: cane, axe, razor, cutlass, rapier, the revolver's ball, anything else);
- **what it did to the matter** (`MATTER_VOICE`, by `matterOf` in `data/impact.ts`): an edge opens it, a stick crushes it; a heavy edge does both; a head has a
  skull in it, a riposte goes in and comes out again, a last blow has an end of its own by the matter;
- **the weight behind it**, lower the broader the body, less on a limb;
- the older recordings (`render/audio/impact.ts`) low beneath, and in its place until the new ones have loaded.
- **No two alike**: neither of the last two takes of a set comes again, every layer strays in level, rate and instant (`STRAY`), and **each blow falls in one
  of five ways** (`TURNS`: it cracks on something hard, goes in dull, gives, lands square, slaps along), neither of the last two again. The turns are
  there because takes laid over one another even out: without them two blows of the cane on flesh were less apart (4 dB, band by band) than the old single recordings (10).
- **Far off** (`CARRY`, `AIR`): the crack is gone by 19 m from the ear, what it did by 28, the weight by 46, and the air dulls it. The ear is the camera, some five metres behind him.
- **Several in one swing** (`crowded`): the first whole, the second its crack and its matter, the rest only what is done to them, each a sixtieth of a second later; every last blow is heard.
- **On a guard** the arm that holds rings by its wood or its steel, with the weight that came through; a parry keeps the old bright ring under the new one, for
  it says *now*. **A swing that finds only a wall** is heard on it, wood or stone. **The air**: each arm's own swish, begun `lead` frames before its window so that it is loudest as the blow lands.

**A limb cut through** (`severAudio.ts`; `SEVER_VOICE`, `SEVER_MIX` in `data/blowSounds.ts`) is heard over the blow that did it: the bone going and the flesh parting, by its matter and by what stood in the middle of it (18 takes: with a bone, without one, a shell's, a husk's), lower and
louder the thicker it was, the weight of the stroke under a thick one, the neck-bones under a neck. It is read from the cuts the picture makes (`render/models/severings.ts`), so what is heard is what is seen; of two limbs taken by one stroke the thicker leads.

**The blows he takes** (`struckAudio.ts`, `data/struckSounds.ts`) are heard from inside, by where they landed (`render/struckHim.ts`): a knock on the skull, a thin ringing (−30 dBFS at the
most) and the world's highs shut for a quarter of a second (`DAZE`: nothing under 1.5 kHz is lost, so a warning is still one); ribs and a short breath; the belly's deepest thud, no
breath, then one; a cry for the back; cloth and teeth for an arm. An edge opens the cloth. Two blows close together do not begin two cries. If the place is not found within 0.07 s, the old sound is heard.

**What comes down** (`fallAudio.ts`, `data/fallSounds.ts`) is read from the physics' knocks: a body, a limb, a lump, a stave, a shard, glass, iron, each by its weight and
speed and by the ground (stone hard, boards hollow, earth dull, leaves, water a splash); of a heap the heaviest three at once. The old `bodyfall` is heard only for a foe the physics has not taken up within a third of a second.
**What breaks**: `Cracked` and `Broke`, by wood, pottery, glass and wicker, and what was in it spilling.

**The revolver** (`gunAudio.ts`, `data/gunSounds.ts`): the hammer drawn, then the shot (since 2027-01-01 one whole ElevenLabs recording, five takes, never cut or dulled as the small sounds are), the slap of the iron, and the tail of the place, recorded there, one of six (`gunPlace`: from the
space he stands in, the trees about him, the houses near): moor, wood, street, room, cellar, cave. The ball is heard on what it found, as late as it flew and its sound came back;
stone sends it whining off now and then. Its passing is not heard: a .38's ball is slower than sound and is gone from him before. The reload is on the frames of his hands: the cylinder out, the rod, the empties
falling on that ground (as many as were fired), each cartridge (as many as he had), the cylinder home. The bed and the music give way under a shot (`DUCK`), the effects never do: a warning is an effect.

**The mix** (`data/impactMix.ts`): the blows have a bus of their own (`BLOW_BUS`): a compressor one blow hardly touches and five lean on, then a soft ceiling, so no pile of them clips or
presses the last limiter down on everything else. The voices at once went from 24 to 36, and 12 more are kept for blows, shots and a foe's warning (`AUDIO.reserve`).

**Measured** with `tools/impact_ab.mjs` and `.py`: a real game stepped, its own sound on the engine's own graph, rendered offline, the game before beside the game after (loudness K-weighted over a
sound's first 400 ms, LUFS; the mean of four plays, so a decibel either way is chance). Nobody has heard it: it was chosen and set by level, envelope and spectrogram.

| | Before | After |
| --- | --- | --- |
| A light blow on flesh: cane, razor, rapier, cutlass, axe | −23.2 to −23.5, the three blades one sound | −20.8, −21.2, −20.9, −19.0, −18.9 |
| On chitin | −22.7 to −23.2 | −19.9, −24.1, −23.8, −21.9, −20.4 |
| On dry flesh | −22.9 to −23.2 | −20.9, −20.7, −20.5, −19.5, −18.5 |
| Where its middle lies: cane on flesh, chitin, dry flesh | 517, 412, 480 Hz | 388, 747, 1123 Hz |
| The last blow; a riposte (razor) | −18.6; −14.4, at full scale | −15.0; −13.9, peak −1.1 |
| Five struck at once by the axe | −15.5, at full scale (−0.0 dBFS) | −16.9, peak −1.8 |
| A blow 20 m from the ear: level, middle | −33.3, 450 Hz | −32.6, 76 Hz |
| A swing that meets nothing: cane, axe, razor, cutlass, rapier | −24.6 to −24.8 | −28.5, −26.6, −29.0, −26.8, −29.0: quieter, so a blow stands out over its own swish |
| The blows he takes, by where | −18.4, all one | −20.5 (an arm) to −15.8 (claws) |
| A shot: its crack (10 ms, over 2.5 kHz) | −22 to −26 dBFS | −13 to −16 |
| ...and how far it has fallen after 0.3 s | 0.2 to 0.7 dB, everywhere | a cave 3, moor and cellar 7, street 10, wood 11, room 20 |
| A shot, moor to cave | −14.3 to −10.2 | −13.8 to −10.8 |
| A crate, a jar | not heard | −18.6, −23.8 |

- **A warning under five blows**: a sixth foe's stands 3 dB clear of them in half to three quarters of its length and bands (50, 64, 75 %; before 60, 54, 66 %), and the last compressor is pressed 0.4 dB at the most (0.6 before).
- **How unlike two blows are** (dB, band by band, where either is heard): the two most alike of four are further apart than they were (cane on flesh 5.7, before 3.9; razor 6.4, 3.9; cane on dry flesh 6.7, 2.6). One and the next on
  the average are closer than they were on flesh (cane 6.5, before 9.9; razor 7.5, 9.7), for the old sets held takes that were another sound altogether, a tonal whoop among them; on chitin as far (9.6, 9.0).

Sources: `tools/impact_sounds.py` (cuts), `tools/revolver_sounds.py`, and for the swishes `tools/effect_sounds.py`; every take in `public/audio/CREDITS.md` and `public/audio/made/CREDITS.md`. `tests/blowSounds.test.ts`, `tests/struckAudio.test.ts`, `tests/fallAudio.test.ts`,
`tests/gunAudio.test.ts`, `tests/severAudio.test.ts`. The game has captions for spoken lines only (`ui/captions.ts`), so none of these is captioned. What matters in them is seen and felt without the sound, as it was: a parry by the foe's recoil and the pad, an empty cylinder by its count on the HUD, which flinches, and the pad.

## Footsteps (round 124)

Round 83 made the steps understated, about 5 dB under round 80 at every pace, and they went all but unheard (round 86 gave the
dungeons' rooms their 5 dB back). They are at round 80's level again (`STEP_VOICE.level` 0.55 to 1 by pace, a walk 0.84; a dungeon
room's floor 1.12 over that), and a long walk is kept easy on the ear by other means (`data/footSounds.ts`, `render/audio/footing.ts`):

- **The ear settles** (`settle`): after 8 s of steady footfalls the steps ease over 25 s toward 0.8 of their level (-1.9 dB at most),
  come back four times as fast once the walk stops, and are whole again on new ground. The ground's recipe settles with them.
- **Each foot to its own side** (`spread` 0.08), the lilt between them (the second 0.86) and each step's level drawn 12% either way.
- **The bright recordings softened, not blanketed**: the road 0.9 under 3.2 kHz, the shallows 0.9 under 3 kHz (round 83: 2 kHz).
- **A walk ends with the trailing foot drawn up** (`plant`): one soft, dull scuff, once, after a walk of 1.2 s or more.
- **The cloth comes at drawn intervals**: the coat's swing and the pack at a run after two to four and three to five strides, a soft
  brush of the coat at a walk after six to ten (`GEAR.rustle`); nothing metal, nothing above 2 kHz.
- **One stone take lifted**: the first stone step is a thump under 200 Hz, about 6 dB under its fellows to the ear; it is lifted 3.5 dB
  (`TAKE_LIFT`, `data/takeTrim.ts`).

`tests/footing.test.ts` holds the level against round 80's and round 83's, the settling, the sides, the plant and the cloth.

### In step with the legs, and no two alike (2026-11-28)

The steps were counted by a stride length of the foley's own (0.75 m at a walk to 1.3 m at a sprint): 4 a second as he is carried and
4.9 at a sprint, where his legs take 3.5 and 4. So a step was heard a tenth to a quarter oftener than a boot came down, and never with
it. And each ground has four takes, which were played whole, alone, exactly a stride apart, loud foot then soft.

- **One stride** (`render/stridePhase.ts`): a step is the ground the drawn legs cover between two heel strikes (`stepLength`: 0.66 m
  at a creep, 1.19 m as he is carried, 1.61 m at a sprint), and where the investigator's figure is drawn it says where in its stride
  it is (`GAIT`) and a footfall is heard, its ground's recipe laid and its print left as the boot comes down, on the side it is (the
  sound is asked for 30 ms ahead: `STRIDE_START.lead`). A standing figure's stride waits at a first step, so a walk begins by setting
  a boot down, the feet taking turns to lead.
- **A heel and a ball** (`STEP_VOICE.life.ball`): each footfall is two different takes of its ground, the second 60 ms after the
  first at a creep and 18 ms at a sprint, at 0.3 to 0.6 of the level, a little higher and with a top end of its own; the heel is at 0.9
  so the two are as loud as one was (within a decibel). Four takes are twelve pairs, each at its own pitches, balance and gap.
- **Its own top end and instant** (`tilt`, `late`): the low-pass the ground gives a step (7 kHz where it gives none) is 0.72 to 1.3
  of itself, and a step lands up to 16 ms after the boot: a person's beat, not a clock's, and never a frame out of step.
- **None of the last two takes** (`sampler.ts` `pickTake`): of four, so A B A B cannot come up.
- **The walk's mood wanders** (`mood`, `footing.ts` `createStepMood`): every 12 to 24 s, eased over 3, the softer foot of the pair is
  softer by another amount (0.04 to 0.16) or becomes the other foot, the steps brighter or duller, more heel or more ball. Their
  level is not the mood's to move (the settling has it, and its floor is kept). A walk begins as it always did (the left foot at 0.86).

`tests/stridePhase.test.ts` holds the one stride (a footfall for every heel, at 60, 144 and 240 pictures a second),
`tests/stepLife.test.ts` the step's voice. Measured, not heard: listen on a long walk.

## Dungeons (round 124)

Every vault, crypt, cellar, sewer, mine, archive and stair of the dream played one recording of a cave and one of a grotto's drips (5.7
drops a second, peaking near full scale, about 13 dB over a footfall in the same room). Now each roofed kit has its own soundscape
(`KIT_AMBIENCE`), and fifteen dungeons lay a voice of their own tale over their kit's (`DUNGEON_ACCENTS`):

- **Beds** (the five named `gen_…` were made in code until 2026-12-31, and are recordings now: `made/bed`): the recordings, and the still air of a shut room, water running
  in a channel, a great fire's roar, the Mi-Go's hum (86 Hz, not the Elder Sign's 98), the void's wind. Each a mono loop that closes on
  itself at the recordings' level (16 kHz, 12 s), drawn once a while after sound starts. Each kit's beds sum to within a few dB of the
  old cave and grotto, A-weighted.
- **Spots**: the recorded sets (rats, bats, bones, chains, a chant through stone, whispers, wings, the Mi-Go's buzz, a deep rumble) and
  sixteen recipes (`roomSounds.ts`: a drop, grit, settling stone, a far thud, a draught, dust, claws, a fire's snap, a flame rolling up,
  a machine, glass, a pump, a shutter, a small bell, a swell, a page), levelled to -30 dBFS (`ROOM_MIX`). A spot may carry its own level
  and wall (`gain`, `lowpass`), and a drop is a **seep** (`run`): one drop from one place at one pitch, three to seven times, then still.
- **The grotto** stays where water stands: Y'ha-nthlei (at 0.42) and K'n-yan's open caverns (0.5); it breathes now wherever it plays.

`tests/dungeonAmbience.test.ts` holds that every roofed kit has its own and no two are alike, that the grotto is the drowned halls'
alone, and how a seep and a recipe spot are played; `tests/roomSounds.test.ts` renders the recipes. Yuggoth and the realms of the Outer Dark were given far voices too (`data/placeSounds.ts`: the Court's drums, the
Piping Dark's flutes, the Black Wood's drum and chant, the Spheres' glassy notes, the Cloud Summit's piping and ice, the Mi-Go's drone
and buzz, Zann's viol beyond the gate); the Pale Lattice keeps its silence.

**Since 2026-12-28 a place's own sound lies over its kit's** ([PLACE_SOUND.md](PLACE_SOUND.md)): the kit's bed is kept beneath at 55 % (`PLACE.kit`), its spots come further apart
(`PLACE.rarer`), and the room's echo is worked out from its size and stuff (`data/hallVoices.ts`) in place of the one long tail and the one short.

## Doors

A door's sound is made for the swing it sounds with (`doorSound(look, seconds, closing, rand)`): the unlatching as the leaf
begins, the movement following its speed (which eases in and out), the stop as it ends, or its latch as it shuts; by its material
(`oak`, `lacquer`, `bronze`, `iron`, `timber`, `stone`, `grind`, `flesh`, `cloth`: from the door's look), open or shut (a door let go of
strikes harder than one let swing). It lasts as long as the swing, from where the door stands, and is drawn anew each time from the
random numbers it is given (a pitch, the creaks' glides and beats, which recording lies under it): no two doors, and no door twice,
sound the same. A CC0 recording of each door (`data/plannedSounds.ts`) plays in front of its recipe (which stays beneath it, a third as loud), played faster or slower to last the swing.

### A lit door (2026-12-28, [SIDE_QUESTS.md](SIDE_QUESTS.md))

- **The raps.** Three, on the frames his knuckles meet the wood (`raps` of the move `knock`, `data/moves.ts`: 18, 28, 38), the last the
  firmest. Each is two recordings (`RAPS` in `data/doorSounds.ts`): the crack of the cane's knock pitched up, and 6 ms after it a thud at 0.28 of
  its level, the hollow of the house behind the leaf. Each is pitched a little anew. The first readies the first lines that will be said.
- **The voice through the wood** (`render/audio/throughDoor.ts`, `THROUGH`): nothing under 130 Hz, a little of the hall behind it (+3.5 dB at
  420 Hz), the edge taken off (−11 dB from 1,500 Hz up), nothing past 5,200 Hz, and 1.3 of the level back for what is lost. The words are still to
  be understood; the captions have them besides. It is laid on whoever has `door: true` in the cast (`data/speechCast.ts`): everyone behind a lit
  door, and nobody else.

### A voice in a case (2027-01-02, [clapham_lee.md](those_who_wait/clapham_lee.md))

- `render/audio/throughLeather.ts` (`LEATHER`), for whoever has `cased: true` in the cast: nothing under 150 Hz, two walls a hand's breadth off (0.83 and 1.31 ms, 0.3 and -0.22 of the level), what so small a box gives back (+5 dB at 540 Hz, +2.5 at 1,120),
  the edge held back (-8 dB from 2,300 Hz up), nothing past 6,800. Worked out on six of his lines: 2 to 4 kHz loses about 3 dB and 4 to 8 about 6, the whole is as loud as it was recorded.
- It comes from the case, to the side by as much as the case is (half the way at most), never from the face. `render/caseVoice.ts` has both where it is and how loud, for his case stirs as he speaks.
- `leather` and `catch` in `STRUCK` (`data/foleySounds.ts`): the case taken up, set down and turned; and his thumb on the catch, which ticks and is not opened.

## Variation

Every recipe is drawn a little anew each time it plays (`render/audio/vary.ts`): one pitch for the whole sound (so its layers
stay in tune), each layer's filter, level, start and length a little off, and never the last play's pitch. How far is `STINGER_VARY`:
a blow a good deal, a bell hardly at all. The recorded sets are drawn by take and pitch as before, and now levelled (below).

## The mix

- **Recipes** are measured by an offline render (`tests/soundRender.ts`) and kept in the loudness window of their class
  (`tests/soundMix.test.ts`): menus −44 to −30 dB RMS, the hands −36 to −22, impacts −28 to −14, the people −48 to −28, the mist −32 to
  −22, each door by its weight. `CLASS_GAIN` (`data/foleySounds.ts`) and `DOOR_GAIN` (`data/doorSounds.ts`) place each class.
- **Recordings** are measured by `python3 tools/audio_levels.py` (writes `src/data/sampleLevels.ts`: length, peak, active RMS of each).
  They were each cut to one peak, so a set's takes could differ by up to 13 dB in loudness (a boom, a rattle, a beast, the
  investigator's own stab); `data/takeTrim.ts` brings each take to its set's mean (a boost of at most 6 dB, a cut of at most 12, never
  over −0.5 dBFS), and the set's gain keeps the level it was tuned to. Run the tool again when a file is added or changed.
- **The settings' mix** (`SETTINGS` in `data/playTuning.ts`): round 60 set the sliders to the best mix a player found within a tenth of half the
  volume, the music, the ambience and the voices, with the effects full (volume 0.5, music 0.5, effects 1, ambience 0.45, voices 0.55; the
  defaults before were 0.7 and four at 1). **Round 61 (asked, with a picture of Settings › Sound): all five sliders default to 100%.** The
  sliders are linear gains and the master multiplies each class's, so against round 60's defaults the effects are 6 dB louder, the voices 11.2,
  the music 12 and the ambience 13: the balance among the classes is that of the sliders at their ends (the effects the quietest of them, as
  they were before round 60), not of round 60's choice of them; a player who wants that mix has only to set the sliders to it. A level a
  save of settings kept at a default of either earlier time goes to the new one once (`ui/settings.ts`, version 19), and a level chosen is kept.

## Sound and motion

A sound that goes with a motion is made to its length or placed on its frame, and a test says so (`tests/soundSync.test.ts`):
the hands on their moves' frames (`HAND_FRAMES`), the whoosh before each blow's window and over within its move (each arm's own swish loudest as it lands: `tests/blowSounds.test.ts`), the reload's rounds
on the drawn hand's frames (`tests/gunAudio.test.ts`), a door's swing, the mist's walk, and each act's cues on its own pulse (`TIMING` in `data/actBeats.ts` is read by
the poses and by the sounds). Change a move or an act's timing and the test says where its sound now lies.

## Mounts

The three mounts share one scheduler (`render/audio/mountAudio.ts`). Nothing is placed in the world: the follow camera
sits about eight metres back, and a sound at the hooves falls under the music. They are the rider’s own foley, as footsteps are.
Recipes are procedural, and stand wherever a recording does not (the included horse's voice and harness are recordings, below): a nicker, breath and snort for the grey; hollow wind, paired
hooves, harness and creak for the chariot; an engine for the motor car; wheels for both wheeled mounts; a summon and a dismiss.
Hoof and wheel timbre follows dirt, road, stone and water. A gallop shortens the stride and lifts the pitch. Round 61: a ride had come to
sound 7 to 9 dB over a whole boss fight (about two dozen one-shots a second on the effects bus, with no distance fall-off), so the whole of it
goes through one level, `MOUNT_MIX.level` (0.5, −6 dB; the recordings' voice included, the beds' bus too), the wheel's thump is half as frequent on road and stone
and softer, the footfall beneath the hooves and the skeletons' drone are lower, and `tests/mountAudio.test.ts` holds each sound between −28 and −17 dBFS rms (asides to −36) with
a gallop about as loud overall as a fight (−19 to −22). The levels were measured, not heard: a listen is still owed. A recorded set can replace a
recipe: add it to `plannedSounds` once its files exist.

### Under the realm, and alive (2026-11-28)

Asked: riding the chariot or driving the car "takes away from the atmosphere", "sounds static" and is "too loud and annoying after
some time". Measured with `tools/ride_ab.mjs` (a 74 s scripted ride through the game's own ride audio in an `OfflineAudioContext`, with
Arkham's wind and crickets beside it on the bed bus, through the game's limiter; loudness K-weighted, ungated): the ambience alone is
about −21.4 LUFS; a gallop was −21 and the car at speed −18, level with the realm and 3 dB over it, so the ride added 2.8 and 4.8 dB to
the whole. Its beds were white noise three ways (a roar under 190 Hz, a roll under a low-pass, a band of wind swelling on a 4.3 s sine)
and the car four oscillators: the car's loudness moved ±0.6 dB over a minute with two thirds of it under 150 Hz, and the spectrogram is
straight harmonic lines.

(The wheels and the engine below were loops drawn in code until 2026-12-31; they are recordings now, `made/bed`, read as is told here.)

- **The wheels are grit** (`render/audio/mountBed.ts`): for each ground a loop of grains under the rim, in patches
  (stretches of gravel and bare earth), a low roll swelling with them and ruts now and then, softened over 3 kHz; the shallows a wash with bubbles. Two
  heads, panned apart and a hair apart in rate (two wheels are never in step), read at the rate the speed asks (0.5 at a crawl to 1.2 at the
  gallop): faster, the grit comes thicker and brighter. Grounds crossfade; a soaked ground (`render/wetness.ts`) lays the wash under the
  grit and a splash under each hoof. The body's rumble is those wheels through its low resonance, not a noise of its own.
- **The engine is firings** (`render/audio/carEngine.ts`): a 6 s loop of 40 firings a second, each a pressure pulse with the pipe's ring
  after it, each a little different in strength (13%) and moment (1.2%), the four cylinders a little uneven; read at the rate the note
  asks (22 Hz idling to 80), through the old saturation, manifold and throttle-opened throat. The intake breathes with the firings, the
  rate wanders a little (an old carburettor's lope at idle, a foot that never holds still under way), the low gears' whine is faint and
  only under load, and a slope climbed loads it.
- **The air is the world's wind** (`airAgainst` in `mountAudio.ts`): what riding adds to the realm's own wind noise, from the rig's speed
  against the wind of `render/windField.ts` (its bearing, the very gust the grass bends to, the weather's strength): a head wind
  louder, a tail wind quieter, a gust as it comes; low and soft (260 to 900 Hz), clear of the band of the realm's wind and crickets.
- **The ear settles** (`render/audio/rideEar.ts`, `RIDE_EAR` in `data/rideTuning.ts`): after 10 s at one pace on one ground the ride
  eases over 30 s, the beds to 0.62 of their level, the hooves and the car's cues to 0.8, the engine to 0.7 (0.6 standing); unsteady
  (a spurt, a stop, a hard turn) it comes back three times as fast, and a new gait, ground or a hard pull is heard whole at once.
- **The hooves**: 3 dB softer at the gallop and 2 at a walk (`hoofLevel`); a canter's and gallop's leading fore strikes hardest and its first
  hind lightest; two feet landing together are a flam (the second a frame behind and softer); each beat strays ±1.5 dB and one in ten
  falls soft on earth; the clacks of road and stone and the gallop's sub-bass thump are softer.
- **The car's cues** (`render/audio/carAudio.ts`, `CAR_CUES`): a pop was drawn at even odds on every frame the car slowed fast (a dozen
  in a third of a second, at every lift of the stick) and the brakes' scrub sounded on every slowing (the car is slowed at 15 m/s² for any
  reason). Now a lift after 1.2 s of throttle is a burble of two to four pops dying away (not again for 2.5 s), the brakes sound only on
  a stop from 6 m/s, and a gear is heard going up, not down.
- **A 38 Hz high-pass** on the beds' bus: nothing an ear hears there, only a speaker's labour and the limiter's.

After (same ride, same seed): a gallop −27.1 LUFS fresh and −28.6 after half a minute (dirt; road a dB or two louder), a walk −34, the car
−27.3 at speed settling to −29.6 and −36.2 idling; beside the ambience the ride adds 0.6 to 0.7 dB to the whole. Over the long gallop the
chariot's 100 ms band levels move ±2.3 to ±5.1 dB (they moved ±1.8 to ±3.7). The wheels' loops are drawn at 12 kHz, ahead of the ride, a
few hundredths of a second each, one a task (17 to 32 ms; the engine's 3). `tests/mountAudio.test.ts` holds each one-shot between −31 and
−19 dBFS rms (asides to −38); `tests/rideSound.test.ts` the textures, the settling, the accents and flams, the air and the car's cues.
Render it again with `npx vite --port 5190` and `node tools/ride_ab.mjs <out dir> 5190` (cases: `chariot-dirt`, `car-road-amb`,
`chariot-dirt-wet`, …).

The reins and the horse (round 57) are heard too, from state the simulation keeps (`MountState.reins`, `systems/mountReins.ts`: counters
the sound reads once each, so nothing plays twice and nothing late): the horse's huff (`HORSE_URGE`) a beat behind a slap of the reins on three of four (the slap itself is not heard: round 60, "annoying over time"); a hard pull (the stick let go: not the sprint let go at a gallop, which is only an easing of the hands) is the blow through the nose (`HORSE_HALT`), hooves
braking (`hoofScrape`, by the ground) and the harness shaken a moment later (`HARNESS_SHAKE`), harder from a gallop; the skeleton team
scrapes, shakes and whispers instead. Standing, the horse passes the time every six to fourteen seconds with one of a breath, a low
whicker, a shake of the harness, the tail, the lips or a snort, never the same twice running (the skeletons only shake), and puts its
hoof down on the two landings of the pawing the picture draws (`systems/horseIdle.ts`, the same clock). Leather, hide and breath, no
ring; `tests/mountAudio.test.ts` holds each between −28 and −17 dBFS rms since round 61 (the tail and the lips, as asides, to −36).

### Real wheels, real hooves, a real engine (2026-12-23)

Asked: "improve the sound design of both mounts dramatically". Until now every hoof was a boot's footfall slowed down under a beat made in
code (72% of the ride's energy under 120 Hz), and the engine one pulse at one pitch, which draws as straight lines. `tools/mount_sounds.py`
cuts 71 one-shots and 8 loops from eighteen CC0 recordings (`public/audio/CREDITS.md` names each cut); the code's sounds stay, as the
weight under them and as what plays until they have loaded.

- **A hoof is a shod horse's**, recorded on five grounds and chosen by the ground's own name (`HOOF_FALLS` in `data/rideTuning.ts`, by
  `world/groundKind.ts`): stone, road, soft earth, mud, gravel; snow and sand are the soft one dulled, with the ground's own crunch over
  it; boards are hollow. No two alike: its take, tilt, moment and pitch are drawn anew, and a walk sets its feet down duller than a gallop.
- **The wheels are woven from recordings** (`RIDE_LOOPS`): grains of an ox wagon on earth and a heavy wagon on hard ground that hold no knock,
  laid over one another at random, so nothing in the loop comes round and is known again. `WHEEL_FEEL` says what each ground leaves of
  them: snow swallows them, gravel is bright, grass and dead leaves brush by. The car's tyres keep the code's grit (no clean recording was found).
- **A knock is a stone** the picture's wheel goes over (`stoneMet` in `render/rigSprings.ts`), the hind wheel after it by the wheelbase and
  softer. A log or a stump (`MountJolt`) is a thump, all that is loose on the rig shaken, and a pulse in the controller. As seldom as before.
- **The timber creaks when it is loaded** (`RIDE_ROAD`): in a turn, setting off, hauled in, on a slope or jolted; on a long straight only softly.
- **The engine is one engine at four speeds** (`ENGINE_LOOPS`): each explosion of a real one idling is lifted out and laid down again closer
  together, so the pipe rings as it did and only the rate has risen. What the firings share is said plainer (`VOICE` in the cutter) or
  it is a clatter with no note. The loops are crossed by the note asked for; the crank, the catch, the gears, the brakes, the pops and the switching off
  are recordings, and the running engine comes in under the last of its start.
- The harness's leather is still the code's: the one good recording's maker could not be confirmed, so it was left out.

The same ride, before and after (LUFS): the wagon on earth at a cruise −28.8 to −28.7, at a gallop −26.4 to −27.1, after half a minute −28.2 to
−29.4; the car on a road −28.9 to −31.2, −27.3 to −28.9, −29.7 to −31.9. The wagon's energy under 120 Hz fell from 72% to 27%. The takes were
chosen and checked by spectrogram and level, not by ear: a listen is owed. `tests/rideSound.test.ts` holds that the stone heard is the stone
seen, the creak its load, the jolt once an axle, the crossing at one loudness; `ride_ab.mjs` takes a ground by name (`chariot-snow`) and
`-code` for what is heard before the recordings load.

### The horse's voice and its arrival (round 59)

The included horse (the Chariot's draft horse) is heard as a horse: a whinny, low whickers, snorts, breaths out and the jingle of its
harness are recordings, nineteen takes cut from nine CC0 recordings on Freesound (`public/audio/CREDITS.md` names each cut). They are
`PLANNED` sets (`data/plannedSounds.ts`: `horseWhinny`, `horseWhicker`, `horseSnort`, `horseBlow`, `horseHarness`) that stand in front of
the recipes by key (`mount:grey:summon`, `:whicker`, `:greet`, `:snort`, `:urge`, `:blow`, `:halt`, `:shake`, `:settle`, `:toss`), and, unlike
the doors' and hands', they stand alone (`under: 0`): a synthesised nicker beneath a real whinny only muddies it. A recipe plays where a file has
not loaded, as before. The tail and the lips keep their recipes (no clean recording of them was found), and so do the skeletons'
team; the hooves, the wagon and the car are recordings since 2026-12-23, above.

Called, the horse arrives in a short run of sounds (`arrive` in `mountAudio.ts`): the whinny at once (the summon), the harness taking the
rider's weight a quarter second on, and a low whicker two seconds in. There is no arrival footfall while the hooves stay planted;
hoofbeats follow the gait and the shared pawing clock above. Standing, it keeps to its six-to-fourteen-second round of small noises, now with the recordings in them,
and after a breath out or a snort the head goes up now and then (`mount:grey:toss`): the harness answers a third of a second later.
That lift and rattle share `MountState.idleToss`, a transient start and peak on the render clock (`systems/horseIdle.ts`): the neck
and head rise to the peak when the harness sounds, then settle over half a second. Moving off, dismissal or a long frame gap clears
the cue and cancels its pending rattle. It is never saved. `tests/horseToss.test.ts` compares the actual rendered head and bit with
the neutral pose at the same time, including the frame the harness sounds and those cancellation paths.
`tests/horseVoice.test.ts` holds the order and timing of the arrival, the toss, that the ride plays every recipe a recording answers,
and that each is levelled (`tests/plannedSounds.test.ts`: −26 to −14 dBFS rms as it plays).

## The trees (round 126)

Round 125 made the leaves of noise: a band about 3.6 kHz flickered by two tremolos at 11 and 17 Hz, so that it crackled beside every tree
like static, over a region's own recorded bed of leaves (Vermont, the Black Wood) that it doubled. It is gone. The trees are heard by
three CC0 field recordings, cut by `tools/foliage_sounds.py` from stretches measured for no birds, insects or mic rumble, high-passed
under the leaves and softened over them (the game's own low-pass does the rest), looped by a crossfade and cut to the beds' level:

- `amb/canopy`: cottonwoods in a breeze, a broadleaf crown's rustle; `amb/pines`: pines soughing; `amb/boughs`: a gale's gusts heaving a
  conifer's boughs. `sfx/tree_creak1..5`: a trunk's groans on near silence.
- **By what stands about** (`standAt`, every half second): trees, conifers and bushes within 28 m, the nearer the more, broadleaf and
  conifer apart, so an oak wood rustles and a fir wood sighs. A thin, far stand is dull (1.5 kHz), the midst of a wood bright (6.5 kHz).
  The beds lean to the side the trees stand on.
- **By the gust** (`gustAt`, the very gust the crowns bend to): a lull keeps 0.4 of a gust's rustle (the recordings breathe of
  themselves); a gust comes in over about a second and dies over three; the boughs come only in strong gusts and a gale.
- **Each bed read twice**, half its length apart, panned apart and a hair apart in speed, so no stretch is heard twice alike.
- **A trunk groans** now and then in a gust (once in about 34 s at a full gust in a thick wood, never within 9 s of the last), from a
  tree 4 to 24 m off, placed, dulled and walled like any sound of the world (`treeCreak`).
- The rain drowns half of it; under a roof, in a dungeon or out of the world it is silent. It is in the bed, so the ambience setting and
  a horror's hush take it. Vermont keeps a low wind and the Black Wood its ghostly one in the leaves' place.

`tests/leafBed.test.ts` holds the woods heard and the desert not, the two kinds of wood, the gust, the dulling, the rain, the roof, the
creaks' pace and that the recordings are there, measured, credited and not doubled.

## The lantern and its oils (2026-12-28)

Plain oil burns without a sound, as it always has (an always-on hiss was weighed for the lantern once and left out: `docs/ATMOSPHERE.md`). So what is heard at the
investigator's left hip says that an oil burns, and which. Nothing of it rings or clatters: the author would hear no metal as he walks (round 83). The recordings are cut by
`tools/lantern_sounds.py` from sixteen on Freesound; the numbers, the frames and the recipes are `data/lanternSounds.ts`.

- **His hands** (`lanternFoley.ts`), on the frames of the two clips and of the oil that is drawn (`data/lanternLook.ts` `LANTERN_POUR`, `LANTERN_HOOD`): the flask opened as its own stopper is (a cork, a tin's cap,
  a glass lid; a big bottle's lower), the oil out of the neck, the oil into the tank thirteen frames later, two last drops, and the shutter drawn. An oil chosen is a touch of glass under leather
  (`HANDS.flask`), none chosen a flap folded.
- **The flame takes it** (`LanternFed`): a soft whump for the oils, a rush for petrol, a low one for Dothur's. As the last of an oil goes there is a sigh.
- **Its burning** is a loop at -39 to -48 dBFS, so it can be lived with for a minute: olibanum ticks and spits as resin does, petrol roars very small, the river's laps, Ibn Ghazi's powder goes up grain by
  grain (a held recording, `made/bed`), Dothur's is torches in a hall a long way down, and the golden oil is wholly still. Half of its level follows the flame that is drawn (`LANTERN_NOW` in
  `render/lantern.ts`), so a gust is heard as it is seen; under the shutter it is dull. A loop is fetched as its flask is taken up, fades over 1.8 s when it is done, and is silent in a menu or a cutscene.
- **It fails audibly**: in an oil's last eight seconds the flame flutters, every 1.7 s at first and twice a second at the end.
- **What the light does to others**: a creature that cannot bear it cries out as if struck when it first falls on it; what Ibn Ghazi's light lays bare is a dry puff of powder where the thing stands;
  the skin of a foe in petrol's light sizzles as it first takes, and then every second or two, however many of them burn.
- What a failing mind does to the flame (its spit, its dying, its catching) is heard as before, beside these (`render/audio/mindEars.ts`).

`tests/lanternSounds.test.ts` holds each sound to the frame its picture has it on, each oil to a burning of its own and quiet, the flutter to the last seconds, and silence in a menu.

## Between two places (2026-12-30)

What is heard of each journey, and why, is in [VEIL.md](VEIL.md), "What is heard". How the sound runs:

- **All of the world goes through one place** (`deepBus.ts`): effects, beds and score come together as before, bend with the failing mind, are dulled near death, and only then go through the world's own low-pass and level, which close as a journey takes the world apart (`SUNK`: from 20 kHz to 260 Hz over the whole of it, to silence over
  its second half). The music does not run through it; it dips (`musicUnder`). Speech does not either.
- **What must be heard with no world there** is given `e.deep.node` as its bus: the journey's own sounds, UNMADE, the whispers under it. A menu's sounds ask `overWater(engine)`, which is that bus while the world is under and nothing otherwise. A new sound that belongs to the head and not to the land should do the same.
- **The beds change behind the dark**: a land's beds take 0.8 s over it after a journey (`LEAP`) and as long as they always did at a border that is walked across.
- **Over an edge** the rush of the air is the journey's own recording now. `STINGERS.plunge` had made one of noise, with a whistle in it, that was at its height just as the recording set in; it keeps the breath caught and the low weight.
- **Levels**: -42 to -22 dBFS as they play, the water's loop under -32 (`tests/journeyAudio.test.ts`). `node tools/journey_hear.mjs <out>` writes down the whole mix of a journey in the running game: in it the water stands at -28 to -33 dBFS, where the lands on either side of it are at -22 to -28.

## The voice in the night sky (2027-01-02)

Asked for: the encounter under the night sky voiced "in the audibly best and most lore accurate way possible", and "meaningful/impactful to the games story, etc. and ... not just eye/ear candy" (what it is and means:
[OUTSIDENESS.md](OUTSIDENESS.md) 4). In *Polaris* a star sings a watcher to sleep; here all of them sing to one that is asleep, he looks, it turns over, and they hush him. The words are the tale's, the voices are
those of the people he meets, every pitch is an overtone of one tone of 36.7 Hz, and what the thing mutters is the five cards of the opening, four times slower and two octaves lower. Nobody is ever told that.

| Seconds | What is heard | Loudness (LUFS, over three seconds) |
| --- | --- | --- |
| 6.5 to 14 | eighty single voices, one to a star, overtones 24 to 64, from far left to far right | -50 to -40 |
| 14 | the first note: overtones 3, 4 and 6, hummed | -40 to -36 |
| 18 to 33.9 | lines 1 and 2: 106 voices, an octave up first, then the written one too | -34 to -26 |
| 34 to 48.6 | lines 3 and 4: 144 voices, the octave below as well; every note leaves something standing | -26 to -18 |
| 42 to 54 | it stirs: the eleventh overtone against the twelfth, the tone itself, the muttering, a heart at 72 a minute; the voices slide until they are its overtones | -20 to -14 |
| 48.85 to 54.0 | line 5, hurried, cut off before its last note | -16 to -14 |
| 54 to 59 | nothing: every sample is zero | |
| 59 to 68 | one breath drawn by all; *shhh*; "Slumber, watcher", under the breath, from every side; dull and far from 62 on | -22, -20, then down |
| to 72 | one thin star | -50 |

- **In parts** (`CLAIM_PARTS`): six files that begin at 6.5, 18, 34, 42, 48.85 and 59, each with more than a second past the beginning of the next. `claimVoice.ts` is told the scene's seconds every frame (`at`): it starts what is due,
  goes into the midst of a part if the clock has leapt, sets a part right that has got 0.4 s out of step (0.12 s in the last before the silence), and lays the cut by the scene's clock and not by the frame. `away` lets go of all of it in 0.35 s.
  While it is heard the world is under, as on a journey (`deepBus.ts`), and it joins past that at the effects' level; the realm's music gives way too (`CLAIM_QUIET.score`, below).
- **For the picture**: `swellAt('song' | 'mutter' | 'heart', seconds)`, measured in the recordings thirty times a second. And for the hands: with a controller his heart is felt as it is heard (`claimScene.ts` `beats`, `RUMBLE.sky`), from 43 s
  on, and the hands are as still as the sky when they stop.
- **The others** (`CLAIM_PIECES`, `sing(name, { gain, pan, lowpass })`): a couplet to each of four seals, led by five clear voices so that its words are understood; the first line for the tall man's four steps, by a hundred, by twelve, by three
  and by the narrator alone, a little flat; the Court's cracked flutes, of which below; and `answer`, one low note that swells and sinks for 7.6 s, when he looks up at it for a while and is noticed. (The notebook's page is a line of the narrator's, in `public/voice`.)
- **At the Court it is only piped** (`data/courtPiping.ts`, `render/courtPiping.ts`). One of the four great flutes has the first couplet: three recordings in turn (`fluteA`, `fluteB`, and `fluteC`, where it has lost its place and pipes the first line twice), the
  first seven seconds after he has come there, and one in any case as he reads the board by the gate. Between them it rests, 9 seconds if he is near and 38 at the sign, and each time longer (up to 2.2 times): nothing drones. It is heard from where that flute stands: at the sign
  at 0.59 of its level, nothing of it over 1.5 kHz left; in the court whole. And the land is lulled by it (`PIPING.gives`): from a second and a half before the first note its music lets up by 0.7 (it stands in D sharp, the tune in D),
  its wind by 0.75 (`wind_ghost` has its strongest tones at 500 to 570 and 900 to 1,270 Hz, and the tune lies between 587 and 954: recorded in the running game, half its notes were under it) and what roars far below by 0.35. In his fight there are three that do not agree (`fluteThree`, a loop), at 0.42 under his theme, which has the
  tune's own key, and at 0.8 for six seconds as it begins and with every change of his; they stop where he stops the dance, and when he sleeps they run down, in 3.2 seconds to 0.7 of their pitch. What is heard then is he himself (`azathoth/end`, a thud and one long breath let out), and nothing.
  After thirteen seconds one of them feels for its note, twice, and has the last couplet (`fluteLast`), which comes home; its words come up on the screen. Nothing pipes there afterwards. The great flutes are seen to play all of it (`render/courtTime.ts` `blown`). No other note is blown in that land:
  the single held ones it had until then, at any pitch, are out of the hall's own sounds and the land's far ones.
- **Made** of six designed voices of the cast, three readings each, Gilman's and the narrator's, and three songs by one voice alone. Each was taken apart into pitch, spectrum and breath (WORLD), its syllables laid on the tune, other throats and small errors given
  it, and put together again. The long dark tail is noise made for it: no church's. The programs, and what each take was asked for: [tools/claim/voice](../tools/claim/voice/README.md).
- **Measured.** The real player rendered in Chromium: the cut falls within 1 ms of 54.0 by a true clock and 20 ms before it by one that runs 7% slow; through the game's last compressor it stands 0.4 dB higher than it was mixed, true peak -3 dB. In mono it loses 1.6 to 2.8 dB. Over
  120 Hz alone the muttering is 2 dB weaker. Long notes stand within about 3 cents of their overtone, the short ones lean up to 11 toward their neighbours, as sung ones do. A recogniser of speech (Whisper small) finds no word in lines 1 to 5, "Shamber, washer" in the hush,
  and of the couplets most of the second and the third ("... and I return to the spot where now I burn"), about half of the first, and of the fourth its first line; "with a sweet forgetfulness" it does not: so the words come up on the screen, syllable by syllable as they are sung (`ui/sungLine.ts`), in the later nights; in the scene itself nobody tells him what they are.
- **The silence about it** (`data/claimHush.ts` has its course, `render/claimQuiet.ts` `CLAIM_QUIET` how much there is now): the insects, whatever calls, the wind, all that is far, the hiss of his lamp and the score, each by itself, for whoever plays them (`ambience.ts`, `leafBed.ts`, `lanternVoice.ts`, `atm/voices.ts`, `drones.ts`, `realmMusic.ts`, `gameAudio.ts`) or shows them (`weather.ts`: the grass and the leaves stand still too). The insects stop as if at a word, some ten seconds before anything is seen, and come back first. Two seconds of it go before every song of the later nights.
- **It can be heard to come** (since the first recording of the running game: in Arkham the crickets lay at -55 dB, and nobody could have heard them stop; in Providence there are none). For twelve seconds, and for eight before a song, the wind lets up by half, nothing calls, the land's music goes, and crickets draw in close about him: `claim/near`, a loop of its own (`render/audio/claimCrickets.ts`, `CLAIM_QUIET.near`), 16 ms from full to nothing when they stop. Afterwards they begin close by, one, then one that answers it, then all, and draw off over half a minute to where the land has them, or to nothing where it has none. If something has him while it comes, it goes back as it came.
- **His own breath**: out, and in, and then held from the first star on, for a minute and more (the notebook's page tells next day what he was trying: *one holds one's breath, and opens one's eyes*); he lets it go after the first cricket, or as soon as he has looked away. It is noise in the narrator's own mouth (`claim/breath`, `claim/lets_go`). What his body breathes of itself (`bodyFoley.ts`) leaves off 2.6 seconds before, or he would breathe out twice.
- **Whatever else has a voice waits** while `CLAIM_QUIET.calls` is under 1: foes and their bodies (`creatureVoices.ts`), the small lives and what crosses the sky (`fauna.ts`, `skyLife.ts`), the things of a place (`atm/places.ts`), whose loops sink with `engine.ts` `setStill`. In the first recording a rat, a crow and something in a ditch had called into the silence; in the second a colossus sang 23 seconds after it was over, and it was as if the sky had answered: the vast ones far off (`dread.ts`) wait three quarters of a minute longer than the rest.
- **In the running game**: `node tools/claim_hear.mjs <out>` writes down the whole mix, from before the crickets draw in to the minute after it; the developer commands `claim soon` and `sing soon` bring it to one's own ears.
- **Nobody has heard it**: it was made and set by spectrogram, level and recogniser. The opening's narrator speaks at -19 LUFS, so the last line before the silence is some 5 louder than he is.

## Who keeps him company (2027-01-02)

The kitten of the good road and whoever else shows that he is not alone ([OUTSIDENESS.md](OUTSIDENESS.md) 8.3, 8.5) are heard from recordings: thirteen sets, `public/audio/sfx/company_*`, each
before a recipe of the same name in `src/render/company/companySound.ts` (`company:...`, rows in `data/plannedSounds.ts`). The recipes are heard only until the recordings have loaded, and nothing
of them is laid beneath. Cut by `tools/company_sounds.py`, which says how each kind is made.

- **What the kitten does**: its purr, the one hiss at what he has not seen, and what it knocks over (a pail, a flowerpot, a pie pan). The pail is two takes laid one over the other: the first
  round gave the knock and nothing after it, the second the rolling without the knock.
- **A hundred cats** are the one purr laid over itself at thirty pitches, each coming and going at its own time and standing in its own place. Most of it lies under 250 Hz: it is felt before it is heard.
- **Behind a lit door**, while the stars sing. Joe Mazurewicz and Mrs. Herrero say the Hail Mary in Polish and in Spanish, each in the voice they have in their talks; whoever else it is has the
  ninety-first Psalm ("Thou shalt not be afraid for the terror by night"). The hymn is "Abide with Me" (Lyte, 1847; Monk's tune, 1861: both free). The model that sang it did not know the tune and
  made one up, so each of her twenty syllables was set to its right note and its right length, and her own unsteadiness left in. They know the first lines and go round them again, so each
  recording begins where the other has not ended.
- **The door** is a curve over the whole voice (`DOOR`): what lies under 500 Hz comes through, at 1,000 it is 11 dB down, of the consonants only what the cracks let out; then the small room behind
  it. One can tell who it is and that it is loud, and hardly a word. They are loud on purpose: the song is only put out where the prayer is louder than the stars (`systems/againstSong.ts`).

Nobody has heard them by ear. They were judged by their spectra and their levels, and the hymn note by note.

## Every made sound recorded (2026-12-31)

Asked: "Substitute all existing audio in code-generated sound effects with high-quality sfx produced via ElevenLabs. Ensure sufficient variety and
sound-design so that identical actions do not sound repetitive."

**What was wrong.** A sound made in code is one shape: oscillators and filtered noise, drawn a few per cent anew at each play. However it was varied, it
stayed the same gesture, and the ear knew it (a menu's step, a footfall's grass, a trap's plate, a level bought). Some 170 of them were still
heard: whole where nothing had been recorded, or as the third left beneath a recording; and with them the loops drawn in code (flames, five dungeon beds, the
wheels' grit), the beds of live oscillators and noise (the realms' drones, the gale, the sleeper's breath, the ringing of a failing mind, the ship's wash,
a Sign's hum, the spectral chariot), and the files a script had drawn (the arms' swishes, the revolver's shot and its answers, the silver's sear).

**The ways it could be done.**
1. A recording for each recipe, listed by hand where each is played: some ninety places to change, and the next recipe written would be forgotten.
2. More recordings in `PLANNED`, each in front of its recipe: that keeps the recipe a third as loud beneath, which is the thing asked to go.
3. *Taken:* each recipe carries the name of its recording (`data/effectTag.ts`; which is which: `data/recordedAs.ts`, or where the recipe is made if it is made anew for each play), and the swap is
   made in one place (`render/audio/synth.ts` `playSound`, by `effects.ts`; the sets are `data/effectSets.ts`, written by `tools/effect_sounds.py` from `tools/effect_sounds.json`). Where a recipe would have sounded, whole or as a share beneath a recording, its own recordings sound at that
   level instead. A test walks every recipe there is and refuses one that has no recording.

**What stays of the recipes.** Their numbers: each says how loud its sound is and how long, and the recordings are levelled to them, so the mix the author has
tuned over a hundred rounds stands. They are heard only if a file could not be read, and, for a warning and for what
tells him he was struck or cannot (`mustBeHeard`), also while the file is on its way. Anything else that is still on its way sounds as soon as it comes, if that is within a quarter of a second,
and else not at all. What is held has no recipe under it: it joins as it loads.

**How the same act is kept from sounding the same.** (a) Many takes: eight to twelve of what is heard by the minute (a menu's step, a stride), four to seven of most of the rest, three or four of what is
heard once an hour; asked for as a row in one generation ("eight separate taps, every one a little different"), so that they are one hand's work and
still eight events. (b) Never one of the last two. (c) Each play has its own pitch, level, top end and instant, by how often it is heard
(`data/effectLife.ts`): wide for blows, cloth and feet, none for what is tuned. (d) Layers drawn apart: where a recording already led, its new companion is drawn on its own, so three takes of a
door and four of what lies beneath are twelve doors; and now and then a second take lies softly under the first. (e) What differs is asked for apart: the hoof on each ground, a door of each matter, a thing dropped and the
same thing pocketed, the two strokes of the ship's engine, the two beats of the heart. (f) Held sounds have two or more loops, and each fire is given its own.

**The author's ear, on record, which every prompt keeps to:** no hiss or static, no buzzing, nothing metal in walking or riding, no bell or beep in a menu, no bright chime for a find, nothing that
grows louder with madness, and what is heard often is low, dark and short.

**What it is cut by** (`tools/effect_sounds.py`): each take is brought to the level its recipe had, those of a set within 3 dB of one another; what lies over 6 kHz is held under -11 dB of the
whole in what is short and -17 in what is long or held, for the first cuts of the finds, the paper and the healing breath had far more of it, and that is a hiss.

**Measured** (`tools/effects_ab.mjs`: eight plays of the same act, in the game's own code, before and after; `tools/impact_ab.py`). How unlike one play is to the next, dB, band by band:

| | before | after | | before | after |
| --- | --- | --- | --- | --- | --- |
| a menu's step, its choice | 0.9, 2.4 | 2.2, 3.4 | a hoof on dirt | 2.0 | 7.3 |
| a guard lifted | 2.3 | 6.2 | an act refused | 1.3 | 4.7 |
| a draught swallowed | 2.8 | 4.8 | a lock-on | 0.2 | 1.2 |
| coins | 1.8 | 7.1 | the healing breath | 1.9 | 6.8 |
| the mist wall | 3.5 | 7.3 | a level bought | 3.2 | 4.0 |
| a step in grass | 1.7 | 5.8 | near thunder | 3.2 | 8.7 |
| the coat | 2.6 | 6.5 | a drop, a settling stone | 1.4, 1.9 | 4.5, 4.6 |
| a board's creak | 1.7 | 7.4 | a trap's warning | 2.8 | 4.3 |

Each is within about 3 dB of as loud as it was. In the running game no oscillator is heard: those left turn slowly under a bed (a swell), stand in as told above, or are the boss score written in
code, which is music and plays only where a theme is missing. **What it costs:** 40 MB of files, and about 210 MB more of decoded sound in memory a minute into a game (606 against 392).

**Adding one.** Its words and stretches in `tools/effect_sounds.json`, `python3 -I tools/effect_sounds.py <the downloads>`, its recipe (for the level and the length) and its name in
`data/recordedAs.ts`. `tests/effects.test.ts` refuses a recipe with no recording, a take too few, and a set whose takes are not of one loudness.

## Adding

- A recipe: a `Sound` in `data/foleySounds.ts` (or `sounds.ts`), a class gain, and its place (an event in `cues.ts`, a frame in
  `foley.ts`, a cue in `actBeats.ts`). `tests/soundMix.test.ts` will want its level.
- A dungeon's sound (round 124): its kit's row in `data/dungeonAmbience.ts` `KIT_AMBIENCE` (a roofed kit without one falls back on its
  kind's), or a voice of its own tale in `DUNGEON_ACCENTS`; an indoor recipe in `data/roomSounds.ts` (`ROOM_MIX` levels it to -30 dBFS:
  `tests/roomSounds.test.ts`); a bed of its own among the held effects (below), named `gen_<id>`, with a `BED_MANNER` row.
- A place's own sound (a dungeon, a boss hall, an arena): the four steps at the end of [PLACE_SOUND.md](PLACE_SOUND.md).
- A recording: see `src/data/plannedSounds.ts` for the planned ones; for any other, a set in `data/samples.ts`, a row in `public/audio/CREDITS.md`
  (CC0; or made with Suno Sounds or ElevenLabs, with its date and plan or prompt), and `python3 tools/audio_levels.py`.
- A new arm: its row in `ARM_VOICE`; a new matter: one in `MATTER_VOICE` (`data/blowSounds.ts`). `tests/blowSounds.test.ts` holds that no two sound alike.
- A standard creature's own recording: its takes in `tools/creature_sounds.json`, `python3 -I tools/creature_sounds.py <the downloads>`, and its place in
  `data/creatureSounds.ts` (`tests/creatureSounds.test.ts` wants every one used).
