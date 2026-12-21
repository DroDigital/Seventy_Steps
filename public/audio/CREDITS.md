# Sound credits

> Seventy Steps itself is © 2026 Alessandro A. Foddis (DigitalDro), all rights reserved (see `LICENSE`). This file credits the work of others:
> the licences named here (CC0, CC BY, OFL, Apache and the like) apply to that work only, never to the game.

The game's recorded sounds (playtest round 6) are all from [Freesound](https://freesound.org), every one
dedicated to the public domain under [Creative Commons 0](https://creativecommons.org/publicdomain/zero/1.0/)
(CC0 1.0 Universal): free to use, change and share, for any purpose, with no attribution required. They
are credited here anyway. Most come from Craig Smith's library of vintage film and radio effects and a few
field recordists: rarely downloaded recordings, not the stock sounds heard in many games. Each file is a
cut of one recording treated for the game (below), encoded as mono MP3 (ambience beds at 32 kHz, 64 kbps,
looped by crossfading their end into their start; the rest at 44.1 kHz, 96 kbps). `amb/` holds the beds,
`sfx/` everything else. The engine plays them with more variation still (render/audio/sampler.ts).

The horse's calls and breaths and its harness (`sfx/horse_*`, round 59) were cut from the HQ preview that each Freesound page serves
without a login (a 128 kbps MP3 of the original), then high-passed, faded at both ends, levelled to a peak of −1.4 dBFS like the rest, and
encoded again as above. Only the nine recordings named in their rows were used.

Round 68 (the casters' own bolts, and the storm's charge, snap and thunder: `sfx/atk_eyecast*`, `atk_eyehit*`, `atk_frostcast*`, `atk_starcast*`, `atk_starhit*`, `storm_*`)
took its recordings from [OpenGameArt](https://opengameart.org), each page marked CC0, because Freesound was not to be reached that day; they were cut, high-passed
at 40 Hz, faded, levelled to the rest and encoded as above, from the files named in their rows.

The title's theme (`../music/subterranean-pulse.mp3`) came with the project.

| File | Recording | By | Licence | Treatment |
| --- | --- | --- | --- | --- |
| `amb/boughs.mp3` | [gusts on coniferous tree 2](https://freesound.org/people/bruno.auzet/sounds/829004/) | bruno.auzet | CC0 | 76–118 s; high-pass 90 Hz, low-pass 5500 Hz; looped (a 3 s crossfade); tools/foliage_sounds.py, round 126 |
| `amb/canopy.mp3` | [Wind in Cottonwood Trees Utah](https://freesound.org/people/Danjocross/sounds/579250/) | Danjocross | CC0 | 32–76 s; high-pass 140 Hz, low-pass 7000 Hz; looped (a 2.5 s crossfade); tools/foliage_sounds.py, round 126 |
| `amb/cave.mp3` | [ambience large cave variation.ogg](https://freesound.org/people/fonografico/sounds/636124/) | fonografico | CC0 | 4–34 s; low-pass 5000 Hz; looped (a 2 s crossfade) |
| `amb/crickets.mp3` | [R01-42-Night Time Crickets.wav](https://freesound.org/people/craigsmith/sounds/479815/) | craigsmith | CC0 | 2.5–36 s; looped (a 2 s crossfade) |
| `amb/drips.mp3` | [Ambience INT water drip dropping cave grotto spooky (quinta da regaleira portugal).flac](https://freesound.org/people/corkob/sounds/392668/) | corkob | CC0 | 0.5–19.3 s; high-pass 120 Hz; looped (a 1.5 s crossfade) |
| `amb/frogs.mp3` | [G12-20-Frogs Croaking.wav](https://freesound.org/people/craigsmith/sounds/437952/) | craigsmith | CC0 | 64–100 s; high-pass 90 Hz; looped (a 2 s crossfade) |
| `amb/murmur.mp3` | [S41-06 Filtered auditorium crowd atmosphere; strange; wind-like.wav](https://freesound.org/people/craigsmith/sounds/675048/) | craigsmith | CC0 | 3–35 s; tape speed ×0.9; low-pass 4000 Hz; looped (a 2 s crossfade) |
| `amb/pines.mp3` | [Wind in pine trees (from soft to strong)](https://freesound.org/people/AndisIkaria/sounds/701085/) | AndisIkaria | CC0 | 40–83 s (the soft part); high-pass 110 Hz, low-pass 6500 Hz; looped (a 3 s crossfade); tools/foliage_sounds.py, round 126 |
| `amb/rain_heavy.mp3` | [Rain heavy 2 (rural)](https://freesound.org/people/jmbphilmes/sounds/200272/) | jmbphilmes | CC0 | 4–36 s; high-pass 70 Hz; looped (a 2 s crossfade) (round 59) |
| `amb/rain_light.mp3` | [Rain light 2 (rural)](https://freesound.org/people/jmbphilmes/sounds/200273/) | jmbphilmes | CC0 | 6–38 s; high-pass 90 Hz; looped (a 2 s crossfade) (round 59) |
| `amb/surf.mp3` | [S35-25 Surf; medium distance; loopable.wav](https://freesound.org/people/craigsmith/sounds/675578/) | craigsmith | CC0 | 0.2–41.5 s; looped (a 3 s crossfade) |
| `amb/waves.mp3` | [R25-03-Four Big Ocean Waves.wav](https://freesound.org/people/craigsmith/sounds/480848/) | craigsmith | CC0 | 13.3–43.5 s; tape speed ×0.85; looped (a 3 s crossfade) |
| `amb/wind.mp3` | [Four Seasons Wind](https://freesound.org/people/craigsmith/sounds/817191/) | craigsmith | CC0 | 4–36 s; looped (a 2 s crossfade) |
| `amb/wind_cold.mp3` | [R27-28-Big Cold Winter Wind.wav](https://freesound.org/people/craigsmith/sounds/481148/) | craigsmith | CC0 | 6–40 s; looped (a 2 s crossfade) |
| `amb/wind_ghost.mp3` | [S41-21 Spooky singing ghost wind.wav](https://freesound.org/people/craigsmith/sounds/675716/) | craigsmith | CC0 | 0.4–15.1 s; looped (a 1.5 s crossfade) |
| `sfx/anvil1.mp3` | [Forging](https://freesound.org/people/adamcreeper/sounds/780503/) | adamcreeper | CC0 | 0.55–2.2 s; Round 40 |
| `sfx/anvil2.mp3` | [Forging](https://freesound.org/people/adamcreeper/sounds/780503/) | adamcreeper | CC0 | 5.9–7.4 s; Round 40 |
| `sfx/atk_arcane1.mp3` | [Magical Impact with Trippy Trail FX](https://freesound.org/people/CVLTIV8R/sounds/849412/) | CVLTIV8R | CC0 | 0.3–1.5 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_arcane2.mp3` | [Energy impact 4](https://freesound.org/people/ihitokage/sounds/413224/) | ihitokage | CC0 | 0.2–1.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_arcane3.mp3` | [magicProjectile_impact.wav](https://freesound.org/people/rafaelzimrp/sounds/570855/) | rafaelzimrp | CC0 | 0–1.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_cast1.mp3` | [Magic - Blast or Whoosh](https://freesound.org/people/Vrymaa/sounds/802725/) | Vrymaa | CC0 | 4.35–5.9 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_cast2.mp3` | [Magic Fire Spell Movement](https://freesound.org/people/TheLittleCrow/sounds/761330/) | TheLittleCrow | CC0 | 4.5–5.8 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_cast3.mp3` | [Magical Impact with Trippy Trail FX](https://freesound.org/people/CVLTIV8R/sounds/849412/) | CVLTIV8R | CC0 | 2.15–3.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_eyecast1.mp3` | [3 dark magic spells](https://opengameart.org/content/3-dark-magic-spells) | qubodup | CC0 | 0–1.7 s of `dm.mp3`; high-pass 40 Hz; faded out over 0.35 s (round 68) |
| `sfx/atk_eyecast2.mp3` | [3 dark magic spells](https://opengameart.org/content/3-dark-magic-spells) | qubodup | CC0 | 2.65–3.95 s of `dm.mp3`; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_eyecast3.mp3` | [3 dark magic spells](https://opengameart.org/content/3-dark-magic-spells) | qubodup | CC0 | 4.25–6.05 s of `dm.mp3`; high-pass 40 Hz; faded out over 0.4 s (round 68) |
| `sfx/atk_eyehit1.mp3` | [Magic Spell SFX](https://opengameart.org/content/magic-spell-sfx) | Arcanorum | CC0 | 0–2 s of `magical_4.ogg`; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_eyehit2.mp3` | [Magic Spell SFX](https://opengameart.org/content/magic-spell-sfx) | Arcanorum | CC0 | 0–2 s of `magical_4.ogg`; tape speed ×0.88; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_eyehit3.mp3` | [3 dark magic spells](https://opengameart.org/content/3-dark-magic-spells) | qubodup | CC0 | 2.65–3.85 s of `dm.mp3`; tape speed ×0.8; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_fire1.mp3` | [fireball_impact2.wav](https://freesound.org/people/pepingrillin/sounds/252092/) | pepingrillin | CC0 | 0–1.6 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_fire2.mp3` | [fire-whoosh.wav](https://freesound.org/people/hnhnh/sounds/244926/) | hnhnh | CC0 | 2.18–3.5 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_fire3.mp3` | [Magic Fire Spell Movement](https://freesound.org/people/TheLittleCrow/sounds/761330/) | TheLittleCrow | CC0 | 23.85–25.2 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_frostcast1.mp3` | [Freeze Spell](https://opengameart.org/content/freeze-spell-0) | StarNinjas | CC0 | 0.05–1.95 s of `freeze.wav`; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_frostcast2.mp3` | [Freeze Spell](https://opengameart.org/content/freeze-spell-0) | StarNinjas | CC0 | 0.05–1.95 s of `freeze.wav`; tape speed ×1.08; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_frostcast3.mp3` | [Freeze Spell](https://opengameart.org/content/freeze-spell-0) | StarNinjas | CC0 | 0.05–1.95 s of `freeze.wav`; tape speed ×0.94; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/atk_fwoosh1.mp3` | [Basic Fire Whoosh 2](https://freesound.org/people/LookIMadeAThing/sounds/260555/) | LookIMadeAThing | CC0 | 0.05–1.3 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_fwoosh2.mp3` | [fire-whoosh.wav](https://freesound.org/people/hnhnh/sounds/244926/) | hnhnh | CC0 | 0.05–1.15 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_fwoosh3.mp3` | [fire-whoosh.wav](https://freesound.org/people/hnhnh/sounds/244926/) | hnhnh | CC0 | 1.18–2.15 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_ice1.mp3` | [Break something (ice/glass/...)](https://freesound.org/people/Aurelon/sounds/422633/) | Aurelon | CC0 | 0.25–1.1 s; high-pass 120 Hz; a fade (round 59) |
| `sfx/atk_ice2.mp3` | [Break Ice](https://freesound.org/people/davilca/sounds/677230/) | davilca | CC0 | 12.24–13.3 s; high-pass 120 Hz; a fade (round 59) |
| `sfx/atk_ice3.mp3` | [Break Ice](https://freesound.org/people/davilca/sounds/677230/) | davilca | CC0 | 2.02–3.1 s; high-pass 120 Hz; a fade (round 59) |
| `sfx/atk_ice4.mp3` | [Ice break](https://freesound.org/people/humanoide9000/sounds/329744/) | humanoide9000 | CC0 | 4.74–5.6 s; high-pass 120 Hz; a fade (round 59) |
| `sfx/atk_starcast1.mp3` | [Magic Spell SFX](https://opengameart.org/content/magic-spell-sfx) | Arcanorum | CC0 | 0–1.3 s of `magical_5.ogg`; high-pass 40 Hz (round 68) |
| `sfx/atk_starcast2.mp3` | [Magic Spell SFX](https://opengameart.org/content/magic-spell-sfx) | Arcanorum | CC0 | 0.25–1.45 s of `magical_7_0.ogg`; high-pass 40 Hz (round 68) |
| `sfx/atk_starcast3.mp3` | [Magic Spell SFX](https://opengameart.org/content/magic-spell-sfx) | Arcanorum | CC0 | 0.1–1.5 s of `magical_1_0.ogg`; high-pass 40 Hz (round 68) |
| `sfx/atk_starhit1.mp3` | [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) | NoirPhantom89 | CC0 | 0–0.59 s of `item_gem_04.ogg`; tape speed ×0.8; high-pass 40 Hz; faded out over 0.25 s (round 68) |
| `sfx/atk_starhit2.mp3` | [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) | NoirPhantom89 | CC0 | 0–0.25 s of `item_gem_01.ogg`; tape speed ×0.7; high-pass 40 Hz; faded out over 0.1 s (round 68) |
| `sfx/atk_starhit3.mp3` | [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) | NoirPhantom89 | CC0 | 0–0.29 s of `item_gem_03.ogg`; tape speed ×0.7; high-pass 40 Hz; faded out over 0.1 s (round 68) |
| `sfx/atk_stone1.mp3` | [Foley_Impact_Stones_Strong_Debris_Stereo_DS.wav](https://freesound.org/people/Nox_Sound/sounds/554148/) | Nox_Sound | CC0 | 0–1.2 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_stone2.mp3` | [Foley_Impact_Stones_Strong_Debris_Stereo_DS.wav](https://freesound.org/people/Nox_Sound/sounds/554148/) | Nox_Sound | CC0 | 3.98–5.2 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_stone3.mp3` | [Foley_Impact_Stones_Strong_Debris_Stereo_DS.wav](https://freesound.org/people/Nox_Sound/sounds/554148/) | Nox_Sound | CC0 | 7.97–8.82 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_stone4.mp3` | [Gravel Impacts and Falls.wav](https://freesound.org/people/lolamadeus/sounds/179341/) | lolamadeus | CC0 | 2.33–3.35 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_water1.mp3` | [Water Impact](https://freesound.org/people/Kastenfrosch/sounds/521950/) | Kastenfrosch | CC0 | 0–1.3 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_water2.mp3` | [Water Splash Free](https://freesound.org/people/AardsReal/sounds/842165/) | AardsReal | CC0 | 0.2–1.5 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_water3.mp3` | [Water Splashes](https://freesound.org/people/Phil25/sounds/207371/) | Phil25 | CC0 | 19.6–20.9 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_wet1.mp3` | [Gel Squelches.wav](https://freesound.org/people/mincedbeats/sounds/593990/) | mincedbeats | CC0 | 8.65–9.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_wet2.mp3` | [Gel Squelches.wav](https://freesound.org/people/mincedbeats/sounds/593990/) | mincedbeats | CC0 | 2.6–3.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_wet3.mp3` | [Mud Splat](https://freesound.org/people/Breviceps/sounds/445109/) | Breviceps | CC0 | 0–0.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_wet4.mp3` | [Gel Squelches.wav](https://freesound.org/people/mincedbeats/sounds/593990/) | mincedbeats | CC0 | 6.6–7.3 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_whip1.mp3` | [Whip Cracks.WAV](https://freesound.org/people/G.Lamont/sounds/118068/) | G.Lamont | CC0 | 5.46–6.3 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_whip2.mp3` | [Whip Cracks.WAV](https://freesound.org/people/G.Lamont/sounds/118068/) | G.Lamont | CC0 | 13.58–14.4 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/atk_whip3.mp3` | [Whip Cracks.WAV](https://freesound.org/people/G.Lamont/sounds/118068/) | G.Lamont | CC0 | 3.51–4.3 s; high-pass 40 Hz; a fade (round 59) |
| `sfx/bat1.mp3` | [Screech](https://freesound.org/people/Phorgador/sounds/788212/) | Phorgador | CC0 | 0.06–1.21 s; tape speed ×0.7 (round 20) |
| `sfx/bat2.mp3` | [bat-like monster sonar click.wav](https://freesound.org/people/vestibule-door/sounds/669717/) | vestibule-door | CC0 | 3.06–4.21 s; tape speed ×0.7 (round 20) |
| `sfx/bat3.mp3` | [Bat Screech](https://freesound.org/people/Yoyodaman234/sounds/667579/) | Yoyodaman234 | CC0 | 0–1.8 s; tape speed ×0.7 (round 20) |
| `sfx/beast1.mp3` | [Monster Growl Ashtur.wav](https://freesound.org/people/FK_Prod/sounds/188949/) | FK_Prod | CC0 | 0–2.6 s; tape speed ×0.85 (round 20) |
| `sfx/beast2.mp3` | [Monster Growl Ashtur.wav](https://freesound.org/people/FK_Prod/sounds/188949/) | FK_Prod | CC0 | 2.6–5.2 s; tape speed ×0.85 (round 20) |
| `sfx/beast3.mp3` | [Monster Growl 1.wav](https://freesound.org/people/jackieAZ/sounds/262431/) | jackieAZ | CC0 | 0.28–2.08 s; tape speed ×0.85 (round 20) |
| `sfx/beast4.mp3` | [Monster_growl_03.m4a](https://freesound.org/people/up2067433/sounds/686722/) | up2067433 | CC0 | 0–1.8 s; tape speed ×0.85 (round 20) |
| `sfx/bell1.mp3` | [Creepy church bell.mp3](https://freesound.org/people/Aeonemi/sounds/180329/) | Aeonemi | CC0 | 5.4–10.9 s; tape speed ×0.82; low-pass 4200 Hz (round 20) |
| `sfx/bell2.mp3` | [Creepy church bell.mp3](https://freesound.org/people/Aeonemi/sounds/180329/) | Aeonemi | CC0 | 10.9–16.4 s; tape speed ×0.8; low-pass 3800 Hz (round 20) |
| `sfx/bellow1.mp3` | [S28-10 Elephant grunt and squeal slowed down to create a monster.wav](https://freesound.org/people/craigsmith/sounds/675498/) | craigsmith | CC0 | 18.9–22 s; tape speed ×0.85 |
| `sfx/bellow2.mp3` | [S28-10 Elephant grunt and squeal slowed down to create a monster.wav](https://freesound.org/people/craigsmith/sounds/675498/) | craigsmith | CC0 | 24.7–27.8 s; tape speed ×0.85 |
| `sfx/bellow3.mp3` | [S28-10 Elephant grunt and squeal slowed down to create a monster.wav](https://freesound.org/people/craigsmith/sounds/675498/) | craigsmith | CC0 | 0.3–1.3 s; tape speed ×0.85 |
| `sfx/bodyfall1.mp3` | [G24-11-Single Body Fall on Wood.wav](https://freesound.org/people/craigsmith/sounds/438311/) | craigsmith | CC0 | 2.4–3.7 s |
| `sfx/bodyfall2.mp3` | [S03-14 Punch & body fall; short.wav](https://freesound.org/people/craigsmith/sounds/675930/) | craigsmith | CC0 | 0.8–1.7 s |
| `sfx/boom1.mp3` | [DSGNStngr_basic trailer boom impact](https://freesound.org/people/harrisonlace/sounds/816376/) | harrisonlace | CC0 | 0–3.2 s; low-pass 3000 Hz (round 20) |
| `sfx/boom2.mp3` | [super low bass hit kick drum wAv](https://freesound.org/people/phluidbox/sounds/339437/) | phluidbox | CC0 | 0–0.3 s (round 20) |
| `sfx/buzz1.mp3` | [R01-30-Buzzing Sound.wav](https://freesound.org/people/craigsmith/sounds/479812/) | craigsmith | CC0 | 2–3.6 s; tape speed ×0.9 |
| `sfx/buzz2.mp3` | [S28-33 Bees swarming.wav](https://freesound.org/people/craigsmith/sounds/675426/) | craigsmith | CC0 | 8–10 s; tape speed ×0.8 |
| `sfx/cackle1.mp3` | [Witch's Laugh.wav](https://freesound.org/people/NikoMyth/sounds/348142/) | NikoMyth | CC0 | 0.12–2.42 s; tape speed ×0.8 (round 20) |
| `sfx/cackle2.mp3` | [Laughing Witch (or Old Woman) in a Rocking Chair](https://freesound.org/people/craiggroshek/sounds/179924/) | craiggroshek | CC0 | 0–3.2 s; tape speed ×0.8 (round 20) |
| `sfx/cackle3.mp3` | [witch's laugh](https://freesound.org/people/Yogoorth/sounds/589144/) | Yogoorth | CC0 | 0–3.2 s; tape speed ×0.8 (round 20) |
| `sfx/chant1.mp3` | [High chant.wav](https://freesound.org/people/adharca/sounds/319254/) | adharca | CC0 | 0.02–3.62 s (round 20) |
| `sfx/chant2.mp3` | [High chant.wav](https://freesound.org/people/adharca/sounds/319254/) | adharca | CC0 | 3.62–7.22 s (round 20) |
| `sfx/chant3.mp3` | [Low chant.wav](https://freesound.org/people/adharca/sounds/319253/) | adharca | CC0 | 0.1–3.7 s (round 20) |
| `sfx/chant4.mp3` | [Low chant.wav](https://freesound.org/people/adharca/sounds/319253/) | adharca | CC0 | 3.7–7.3 s (round 20) |
| `sfx/chatter1.mp3` | [Red_Squirrel_chatter.wav](https://freesound.org/people/philberts/sounds/111393/) | philberts | CC0 | 0–2.8 s; tape speed ×0.8; low-pass 6500 Hz (round 20) |
| `sfx/chatter2.mp3` | [Red_Squirrel_chatter.wav](https://freesound.org/people/philberts/sounds/111393/) | philberts | CC0 | 2.8–5.6 s; tape speed ×0.8; low-pass 6500 Hz (round 20) |
| `sfx/chatter3.mp3` | [G12-21-Monkey Chattering.wav](https://freesound.org/people/craigsmith/sounds/437953/) | craigsmith | CC0 | 3.76–5.66 s; tape speed ×0.8; low-pass 6500 Hz (round 20) |
| `sfx/chop1.mp3` | [Axe Chop.mp3](https://freesound.org/people/Evcy/sounds/583272/) | Evcy | CC0 | 0–0.2 s; tape speed ×0.8 (round 20) |
| `sfx/chop2.mp3` | [Axe Cut #9](https://freesound.org/people/birdswkaren/sounds/712103/) | birdswkaren | CC0 | 0–0.4 s; tape speed ×0.85 (round 20) |
| `sfx/choral1.mp3` | [Gregorian Chant in a Church in spain](https://freesound.org/people/Elmer_Tom/sounds/787598/) | Elmer_Tom | CC0 | 0.12–4.62 s; tape speed ×0.85 (round 20) |
| `sfx/choral2.mp3` | [Gregorian Chant in a Church in spain](https://freesound.org/people/Elmer_Tom/sounds/787598/) | Elmer_Tom | CC0 | 4.62–9.12 s; tape speed ×0.85 (round 20) |
| `sfx/choral3.mp3` | [Short eerie chorus](https://freesound.org/people/ThomEvans/sounds/437475/) | ThomEvans | CC0 | 0.84–5.34 s; tape speed ×0.85 (round 20) |
| `sfx/clang1.mp3` | [R28-04-Sword Hits ans Slides.wav](https://freesound.org/people/craigsmith/sounds/481962/) | craigsmith | CC0 | 1.15–2.01 s |
| `sfx/clang2.mp3` | [R28-04-Sword Hits ans Slides.wav](https://freesound.org/people/craigsmith/sounds/481962/) | craigsmith | CC0 | 4.51–5.37 s |
| `sfx/clang3.mp3` | [R28-04-Sword Hits ans Slides.wav](https://freesound.org/people/craigsmith/sounds/481962/) | craigsmith | CC0 | 8.01–8.52 s |
| `sfx/clang4.mp3` | [R28-04-Sword Hits ans Slides.wav](https://freesound.org/people/craigsmith/sounds/481962/) | craigsmith | CC0 | 13–13.57 s |
| `sfx/clank1.mp3` | [R27-39-Metal Clanks and Hits.wav](https://freesound.org/people/craigsmith/sounds/486296/) | craigsmith | CC0 | 0.84–1.3 s |
| `sfx/clank2.mp3` | [R27-39-Metal Clanks and Hits.wav](https://freesound.org/people/craigsmith/sounds/486296/) | craigsmith | CC0 | 5.7–6.05 s |
| `sfx/click1.mp3` | [singleCicada.wav](https://freesound.org/people/gabytoledosci/sounds/401977/) | gabytoledosci | CC0 | 0.92–1.64 s; tape speed ×0.8 (round 20) |
| `sfx/click2.mp3` | [singleCicada.wav](https://freesound.org/people/gabytoledosci/sounds/401977/) | gabytoledosci | CC0 | 3.02–3.92 s; tape speed ×0.8 (round 20) |
| `sfx/click3.mp3` | [Click Beetle](https://freesound.org/people/BugginOut.wav/sounds/831713/) | BugginOut.wav | CC0 | 0.12–1.72 s; tape speed ×0.8 (round 20) |
| `sfx/coins1.mp3` | [Counting Me Shillings.mp3](https://freesound.org/people/husky70/sounds/161315/) | husky70 | CC0 | 0.5–1.4 s; Round 40 |
| `sfx/coins2.mp3` | [Counting Me Shillings.mp3](https://freesound.org/people/husky70/sounds/161315/) | husky70 | CC0 | 2.7–3.4 s; Round 40 |
| `sfx/coins3.mp3` | [Counting Me Shillings.mp3](https://freesound.org/people/husky70/sounds/161315/) | husky70 | CC0 | 4.2–4.96 s; Round 40 |
| `sfx/cork.mp3` | [R30-41-Pull Corks Out of Bottle.wav](https://freesound.org/people/craigsmith/sounds/481940/) | craigsmith | CC0 | 3.51–3.9 s |
| `sfx/croak1.mp3` | [Common toad (Bufo bufo)](https://freesound.org/people/Breviceps/sounds/462863/) | Breviceps | CC0 | 1.63–1.96 s; tape speed ×0.62 |
| `sfx/croak2.mp3` | [Common toad (Bufo bufo)](https://freesound.org/people/Breviceps/sounds/462863/) | Breviceps | CC0 | 3.74–4.07 s; tape speed ×0.62 |
| `sfx/croak3.mp3` | [Common toad (Bufo bufo)](https://freesound.org/people/Breviceps/sounds/462863/) | Breviceps | CC0 | 5.62–5.95 s; tape speed ×0.62 |
| `sfx/croak4.mp3` | [Common toad (Bufo bufo)](https://freesound.org/people/Breviceps/sounds/462863/) | Breviceps | CC0 | 10.35–10.68 s; tape speed ×0.62 |
| `sfx/crunch1.mp3` | [Bones Breaking 1](https://freesound.org/people/Gammelsmurfen778/sounds/474001/) | Gammelsmurfen778 | CC0 | 6.66–7.18 s; tape speed ×0.85; low-pass 5500 Hz (round 20) |
| `sfx/crunch2.mp3` | [Bones Breaking 1](https://freesound.org/people/Gammelsmurfen778/sounds/474001/) | Gammelsmurfen778 | CC0 | 8.44–8.96 s; tape speed ×0.85; low-pass 5500 Hz (round 20) |
| `sfx/crunch3.mp3` | [Bones Breaking 3](https://freesound.org/people/Gammelsmurfen778/sounds/474003/) | Gammelsmurfen778 | CC0 | 6.22–6.74 s; tape speed ×0.85; low-pass 5500 Hz (round 20) |
| `sfx/crunch4.mp3` | [Bones Breaking 3](https://freesound.org/people/Gammelsmurfen778/sounds/474003/) | Gammelsmurfen778 | CC0 | 15.6–16.12 s; tape speed ×0.85; low-pass 5500 Hz (round 20) |
| `sfx/dieBig1.mp3` | [Dragon Death](https://freesound.org/people/bevibeldesign/sounds/366096/) | bevibeldesign | CC0 | 3.22–5.42 s; tape speed ×0.85 (round 20) |
| `sfx/dieBig2.mp3` | [Dragon Death](https://freesound.org/people/bevibeldesign/sounds/366096/) | bevibeldesign | CC0 | 0–2.2 s; tape speed ×0.85 (round 20) |
| `sfx/dieBig3.mp3` | [monster_sound_big_death.wav](https://freesound.org/people/Leadstarson/sounds/568000/) | Leadstarson | CC0 | 0–1.91 s; tape speed ×0.85 (round 20) |
| `sfx/dieBreath1.mp3` | [Creature's Last Breath](https://freesound.org/people/qubodup/sounds/813270/) | qubodup | CC0 | 0.02–2.92 s; tape speed ×0.85 (round 20) |
| `sfx/dieBreath2.mp3` | [Creature's Last Breath](https://freesound.org/people/qubodup/sounds/813270/) | qubodup | CC0 | 4.22–7.22 s; tape speed ×0.85 (round 20) |
| `sfx/dieBreath3.mp3` | [Creature's Last Breath](https://freesound.org/people/qubodup/sounds/813270/) | qubodup | CC0 | 18.72–20.76 s; tape speed ×0.85 (round 20) |
| `sfx/dieMan1.mp3` | [Male Death 4](https://freesound.org/people/scorpion67890/sounds/396801/) | scorpion67890 | CC0 | 0–1.37161 s; tape speed ×0.92 (round 20) |
| `sfx/dieMan2.mp3` | [Moans and screams of agony of military soldiers.flac](https://freesound.org/people/qubodup/sounds/166943/) | qubodup | CC0 | 7.04–8.8 s; tape speed ×0.92 (round 20) |
| `sfx/dieMan3.mp3` | [Male Screams (1)](https://freesound.org/people/marc3122/sounds/556976/) | marc3122 | CC0 | 0.62–2.94 s; tape speed ×0.92 (round 20) |
| `sfx/dieMid1.mp3` | [monster_sound_medium_death.wav](https://freesound.org/people/Leadstarson/sounds/559621/) | Leadstarson | CC0 | 0–0.9 s; tape speed ×0.9 (round 20) |
| `sfx/dieMid2.mp3` | [dyingBeast](https://freesound.org/people/QuantumFellow/sounds/734841/) | QuantumFellow | CC0 | 0–1.6 s; tape speed ×0.9 (round 20) |
| `sfx/dieMid3.mp3` | [monster_dying.wav](https://freesound.org/people/vox_artist/sounds/513621/) | vox_artist | CC0 | 0–1.55 s; tape speed ×0.9 (round 20) |
| `sfx/dieMid4.mp3` | [dying monster.wav](https://freesound.org/people/rezidentevil/sounds/396046/) | rezidentevil | CC0 | 0.02–2.42 s; tape speed ×0.9 (round 20) |
| `sfx/dieSlime1.mp3` | [Slime Death](https://freesound.org/people/qubodup/sounds/751340/) | qubodup | CC0 | 0–0.29 s; tape speed ×0.8 (round 20) |
| `sfx/door_cloth1.mp3` | [Curtains Opening or Closing 3 Short.wav](https://freesound.org/people/RutgerMuller/sounds/51139/) | RutgerMuller | CC0 | 0–0.9 s; Round 40 |
| `sfx/door_cloth2.mp3` | [Pulling down drapes](https://freesound.org/people/cribbler/sounds/369195/) | cribbler | CC0 | 3.12–3.75 s; Round 40 |
| `sfx/door_cloth3.mp3` | [showercurtain.wav](https://freesound.org/people/j1987/sounds/106132/) | j1987 | CC0 | 0–0.7 s; Round 40 |
| `sfx/door_flesh_close1.mp3` | [Meat Slap 2](https://freesound.org/people/magnuswaker/sounds/540076/) | magnuswaker | CC0 | 0–0.7 s; Round 40 |
| `sfx/door_flesh_close2.mp3` | [Wet Impact (2)](https://freesound.org/people/Kastenfrosch/sounds/521958/) | Kastenfrosch | CC0 | 0.01–1.27 s; Round 40 |
| `sfx/door_flesh_close3.mp3` | [Gore Impact - "LOT OF HEART"](https://freesound.org/people/magnuswaker/sounds/641046/) | magnuswaker | CC0 | 0–1.01 s; Round 40 |
| `sfx/door_flesh_open1.mp3` | [squelching.mp3](https://freesound.org/people/tiddles451/sounds/547446/) | tiddles451 | CC0 | 2.91–4.0 s; Round 40 |
| `sfx/door_flesh_open2.mp3` | [Gelatinous Cube Approach](https://freesound.org/people/e_r_r_1012/sounds/837146/) | e_r_r_1012 | CC0 | 4.05–5.5 s; Round 40 |
| `sfx/door_iron_close1.mp3` | [Open and Close an iron gate](https://freesound.org/people/launemax/sounds/274767/) | launemax | CC0 | 9.3–10.5 s; Round 40 |
| `sfx/door_iron_close2.mp3` | [Open and Close an iron gate](https://freesound.org/people/launemax/sounds/274767/) | launemax | CC0 | 3.3–4.45 s; Round 40 |
| `sfx/door_iron_close3.mp3` | [metal gate - rattle handle, swing, clang.wav](https://freesound.org/people/Widds/sounds/330522/) | Widds | CC0 | 11.5–12.7 s; Round 40 |
| `sfx/door_iron_open1.mp3` | [Squeaky Metal Fence .wav](https://freesound.org/people/Shamewap/sounds/389691/) | Shamewap | CC0 | 1.9–2.55 s; Round 40 |
| `sfx/door_iron_open2.mp3` | [Squeaky Metal Door](https://freesound.org/people/Breviceps/sounds/515289/) | Breviceps | CC0 | 2.27–3.38 s; Round 40 |
| `sfx/door_iron_open3.mp3` | [gate.ogg](https://freesound.org/people/saha213131/sounds/691474/) | saha213131 | CC0 | 0.07–1.2 s; Round 40 |
| `sfx/door_oak_close1.mp3` | [Door close](https://freesound.org/people/KINIT%C3%98.dev/sounds/868091/) | KINIT%C3%98.dev | CC0 | 0.05–0.52 s; Round 40 |
| `sfx/door_oak_close2.mp3` | [Door Close Heavy Wooden Slow Quiet Seal Theatre](https://freesound.org/people/LampEight/sounds/402466/) | LampEight | CC0 | 0–1.71 s; Round 40 |
| `sfx/door_oak_close3.mp3` | [Gate Latch](https://freesound.org/people/mhtaylor67/sounds/126041/) | mhtaylor67 | CC0 | 0.4–1.35 s; Round 40 |
| `sfx/door_oak_open1.mp3` | [Creaking Door #2](https://freesound.org/people/True_Killian/sounds/845753/) | True_Killian | CC0 | 0.01–1.2 s; Round 40 |
| `sfx/door_oak_open2.mp3` | [Wooden_Door_Squeak_04](https://freesound.org/people/BlondPanda/sounds/778462/) | BlondPanda | CC0 | 0.04–0.78 s; Round 40 |
| `sfx/door_oak_open3.mp3` | [Heavy Door Squeaking.wav](https://freesound.org/people/not_yr/sounds/656529/) | not_yr | CC0 | 0.27–1.3 s; Round 40 |
| `sfx/door_stone_close1.mp3` | [big stone door suddenly slamming shut](https://freesound.org/people/PaceHeart/sounds/465807/) | PaceHeart | CC0 | 0–0.79 s; Round 40 |
| `sfx/door_stone_close2.mp3` | [Stone Slab Door Grinding - Heavy Rock Scrape (Mono)](https://freesound.org/people/NahuelMartinez/sounds/844329/) | NahuelMartinez | CC0 | 11.3–12.92 s; Round 40 |
| `sfx/door_stone_open1.mp3` | [Stone Slab Door Grinding - Heavy Rock Scrape (Mono)](https://freesound.org/people/NahuelMartinez/sounds/844329/) | NahuelMartinez | CC0 | 5.05–6.65 s; Round 40 |
| `sfx/door_stone_open2.mp3` | [Stone Slab Door Grinding - Heavy Rock Scrape (Mono)](https://freesound.org/people/NahuelMartinez/sounds/844329/) | NahuelMartinez | CC0 | 9.0–10.6 s; Round 40 |
| `sfx/door_stone_open3.mp3` | [Heavy stone door opens 2](https://freesound.org/people/PostProdDog/sounds/578491/) | PostProdDog | CC0 | 0.2–1.9 s; Round 40 |
| `sfx/dragon1.mp3` | [Dragon Roar](https://freesound.org/people/tambascot/sounds/203105/) | tambascot | CC0 | 0.18–2.58 s; tape speed ×0.85 (round 20) |
| `sfx/dragon2.mp3` | [Dragon Roar](https://freesound.org/people/qubodup/sounds/442964/) | qubodup | CC0 | 0–2.4 s; tape speed ×0.85 (round 20) |
| `sfx/dragon3.mp3` | [DRAGON_ROAR.wav](https://freesound.org/people/JoelAudio/sounds/85568/) | JoelAudio | CC0 | 0–2.4 s; tape speed ×0.85 (round 20) |
| `sfx/dragon4.mp3` | [Dino Hiss Dragon Roar](https://freesound.org/people/999999990/sounds/320345/) | 999999990 | CC0 | 2.88–5.28 s; tape speed ×0.85 (round 20) |
| `sfx/dying.mp3` | [R15-29-Man Grunting in Pain.wav](https://freesound.org/people/craigsmith/sounds/483253/) | craigsmith | CC0 | 13.42–14.35 s; tape speed ×0.8 |
| `sfx/flask_burst1.mp3` | [Molotovin_koktaili.mp3](https://freesound.org/people/ertzsi/sounds/622890/) | ertzsi | CC0 | 0.05–1.65 s; Round 40 |
| `sfx/flask_burst2.mp3` | [R29-26-Molotov Cocktails through Windows and Explode.wav](https://freesound.org/people/craigsmith/sounds/483288/) | craigsmith | CC0 | 0–1.6 s; Round 40 |
| `sfx/flask_burst3.mp3` | [Glass Bottle Shatter](https://freesound.org/people/decadylan/sounds/825803/) | decadylan | CC0 | 0–1.3 s; Round 40 |
| `sfx/flesh1.mp3` | [Blunt Force Trauma (Clean and Juicy)](https://freesound.org/people/TheFilmLook/sounds/365574/) | TheFilmLook | CC0 | 0.86–1.3 s; low-pass 6000 Hz (round 20) |
| `sfx/flesh2.mp3` | [Blunt Force Trauma (Clean and Juicy)](https://freesound.org/people/TheFilmLook/sounds/365574/) | TheFilmLook | CC0 | 3.64–4.08 s; low-pass 6000 Hz (round 20) |
| `sfx/flesh3.mp3` | [Blunt Force Trauma (Clean and Juicy)](https://freesound.org/people/TheFilmLook/sounds/365574/) | TheFilmLook | CC0 | 4.35–4.79 s; low-pass 6000 Hz (round 20) |
| `sfx/flesh4.mp3` | [Blunt Force Trauma (Clean and Juicy)](https://freesound.org/people/TheFilmLook/sounds/365574/) | TheFilmLook | CC0 | 4.98–5.42 s; low-pass 6000 Hz (round 20) |
| `sfx/flesh5.mp3` | [Blunt Force Trauma (Clean and Juicy)](https://freesound.org/people/TheFilmLook/sounds/365574/) | TheFilmLook | CC0 | 8.4–8.84 s; low-pass 6000 Hz (round 20) |
| `sfx/frog1.mp3` | [small-realpoot110-bullfrog.wav](https://freesound.org/people/Jixolros/sounds/558488/) | Jixolros | CC0 | 0.04–0.81 s; tape speed ×0.6 (round 20) |
| `sfx/frog2.mp3` | [frog.wav](https://freesound.org/people/stomachache/sounds/53259/) | stomachache | CC0 | 3.56–4.06 s; tape speed ×0.6 (round 20) |
| `sfx/frog3.mp3` | [frog.wav](https://freesound.org/people/stomachache/sounds/53259/) | stomachache | CC0 | 1.92–2.42 s; tape speed ×0.6 (round 20) |
| `sfx/gargle1.mp3` | [Gargles](https://freesound.org/people/Bronxio/sounds/545723/) | Bronxio | CC0 | 8.5–10.5 s; tape speed ×0.85 (round 20) |
| `sfx/gargle2.mp3` | [gargling water.wav](https://freesound.org/people/Kiyoshiakira/sounds/436764/) | Kiyoshiakira | CC0 | 0.84–2.24 s; tape speed ×0.85 (round 20) |
| `sfx/gargle3.mp3` | [Gargling water.wav](https://freesound.org/people/johnnytal/sounds/100880/) | johnnytal | CC0 | 3.16–5.16 s; tape speed ×0.85 (round 20) |
| `sfx/ghost1.mp3` | [ghost gong 2.wav](https://freesound.org/people/electra/sounds/473728/) | electra | CC0 | 0.6–10 s; tape speed ×0.9; low-pass 3000 Hz (round 20) |
| `sfx/goblin1.mp3` | [Goblin Sobbing.mp3](https://freesound.org/people/SnowFightStudios/sounds/643657/) | SnowFightStudios | CC0 | 9.32–10.78 s (round 20) |
| `sfx/goblin2.mp3` | [Goblin Snarl](https://freesound.org/people/qubodup/sounds/442815/) | qubodup | CC0 | 0–1.7 s (round 20) |
| `sfx/goblin3.mp3` | [Goblin Heavy Breathing.wav](https://freesound.org/people/spookymodem/sounds/202095/) | spookymodem | CC0 | 0–2.4 s (round 20) |
| `sfx/groan1.mp3` | [S27-34 Young Mythical beast groans and screams.wav](https://freesound.org/people/craigsmith/sounds/675511/) | craigsmith | CC0 | 0.6–2.8 s; tape speed ×0.75 |
| `sfx/groan2.mp3` | [S27-34 Young Mythical beast groans and screams.wav](https://freesound.org/people/craigsmith/sounds/675511/) | craigsmith | CC0 | 7.7–9.8 s; tape speed ×0.75 |
| `sfx/groan3.mp3` | [S27-34 Young Mythical beast groans and screams.wav](https://freesound.org/people/craigsmith/sounds/675511/) | craigsmith | CC0 | 12.2–14.2 s; tape speed ×0.75 |
| `sfx/growl1.mp3` | [S28-07 Deep-throated growls of a big cat slowed down to create a monster.wav](https://freesound.org/people/craigsmith/sounds/675497/) | craigsmith | CC0 | 0–3.3 s; tape speed ×0.9 |
| `sfx/growl2.mp3` | [S28-07 Deep-throated growls of a big cat slowed down to create a monster.wav](https://freesound.org/people/craigsmith/sounds/675497/) | craigsmith | CC0 | 11.2–13.3 s; tape speed ×0.9 |
| `sfx/growl3.mp3` | [S28-07 Deep-throated growls of a big cat slowed down to create a monster.wav](https://freesound.org/people/craigsmith/sounds/675497/) | craigsmith | CC0 | 21.8–24.2 s; tape speed ×0.9 |
| `sfx/growlMan1.mp3` | [Male Aggressive Growls](https://freesound.org/people/Kodack/sounds/257358/) | Kodack | CC0 | 25.5–26.86 s; tape speed ×0.85 (round 20) |
| `sfx/growlMan2.mp3` | [growl 2](https://freesound.org/people/balloonhead/sounds/362331/) | balloonhead | CC0 | 0–1.31773 s; tape speed ×0.85 (round 20) |
| `sfx/growlMan3.mp3` | [growl 1](https://freesound.org/people/balloonhead/sounds/362332/) | balloonhead | CC0 | 0–1.5 s; tape speed ×0.85 (round 20) |
| `sfx/grunt1.mp3` | [R01-70-Adult Pigs Grunting.wav](https://freesound.org/people/craigsmith/sounds/479661/) | craigsmith | CC0 | 9.15–9.62 s; tape speed ×0.8 |
| `sfx/grunt2.mp3` | [R01-70-Adult Pigs Grunting.wav](https://freesound.org/people/craigsmith/sounds/479661/) | craigsmith | CC0 | 11.1–11.9 s; tape speed ×0.8 |
| `sfx/grunt3.mp3` | [R01-70-Adult Pigs Grunting.wav](https://freesound.org/people/craigsmith/sounds/479661/) | craigsmith | CC0 | 12.7–14 s; tape speed ×0.8 |
| `sfx/grunt4.mp3` | [R01-70-Adult Pigs Grunting.wav](https://freesound.org/people/craigsmith/sounds/479661/) | craigsmith | CC0 | 15–15.6 s; tape speed ×0.8 |
| `sfx/gunshot1.mp3` | [S19-05 big revolver shots.wav](https://freesound.org/people/craigsmith/sounds/675641/) | craigsmith | CC0 | 0.25–2.8 s |
| `sfx/gunshot2.mp3` | [S19-05 big revolver shots.wav](https://freesound.org/people/craigsmith/sounds/675641/) | craigsmith | CC0 | 7.85–10.4 s |
| `sfx/gust1.mp3` | [Short Wind/Air Woosh / A gust of wind](https://freesound.org/people/NIKOKnecht/sounds/569109/) | NIKOKnecht | CC0 | 0.46–1.66 s; tape speed ×0.85 (round 20) |
| `sfx/gust2.mp3` | [Woosh](https://freesound.org/people/florianreichelt/sounds/683096/) | florianreichelt | CC0 | 0–1.2 s; tape speed ×0.85 (round 20) |
| `sfx/hiss1.mp3` | [S27-21 Alligator hiss twice.wav](https://freesound.org/people/craigsmith/sounds/675513/) | craigsmith | CC0 | 1.6–5.4 s |
| `sfx/hiss2.mp3` | [S27-21 Alligator hiss twice.wav](https://freesound.org/people/craigsmith/sounds/675513/) | craigsmith | CC0 | 14.9–18.2 s |
| `sfx/horse_blow1.mp3` | [HORSE BLOWS FARM AMBIANCE.wav](https://freesound.org/people/ohmypro/sounds/400702/) | ohmypro | CC0 | 6.10–6.72 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_blow2.mp3` | [HORSE BLOWS FARM AMBIANCE.wav](https://freesound.org/people/ohmypro/sounds/400702/) | ohmypro | CC0 | 17.70–18.22 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_blow3.mp3` | [horse snort.wav](https://freesound.org/people/bruno.auzet/sounds/538697/) | bruno.auzet | CC0 | 7.72–8.38 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_harness1.mp3` | [R17-14-Jingling Metal.wav](https://freesound.org/people/craigsmith/sounds/486292/) | craigsmith | CC0 | 0.95–2.15 s; high-pass 150 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_harness2.mp3` | [R17-14-Jingling Metal.wav](https://freesound.org/people/craigsmith/sounds/486292/) | craigsmith | CC0 | 14.40–15.30 s; high-pass 150 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_harness3.mp3` | [R17-14-Jingling Metal.wav](https://freesound.org/people/craigsmith/sounds/486292/) | craigsmith | CC0 | 5.75–6.95 s; high-pass 150 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_harness4.mp3` | [R17-14-Jingling Metal.wav](https://freesound.org/people/craigsmith/sounds/486292/) | craigsmith | CC0 | 7.60–8.80 s; high-pass 150 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_snort1.mp3` | [R12-60-Horses Snort and Vocalize.wav](https://freesound.org/people/craigsmith/sounds/479672/) | craigsmith | CC0 | 2.00–2.62 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_snort2.mp3` | [R12-60-Horses Snort and Vocalize.wav](https://freesound.org/people/craigsmith/sounds/479672/) | craigsmith | CC0 | 3.14–3.92 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_snort3.mp3` | [G38-16-Four Horse Snorts.wav](https://freesound.org/people/craigsmith/sounds/437111/) | craigsmith | CC0 | 4.28–4.82 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_snort4.mp3` | [G38-16-Four Horse Snorts.wav](https://freesound.org/people/craigsmith/sounds/437111/) | craigsmith | CC0 | 5.98–6.98 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_snort5.mp3` | [horse snort.wav](https://freesound.org/people/bruno.auzet/sounds/538697/) | bruno.auzet | CC0 | 0.08–0.98 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whicker1.mp3` | [Horses - Soft Nicker](https://freesound.org/people/TheKingOfGeeks360/sounds/861234/) | TheKingOfGeeks360 | CC0 | 0–0.6 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whicker2.mp3` | [R12-60-Horses Snort and Vocalize.wav](https://freesound.org/people/craigsmith/sounds/479672/) | craigsmith | CC0 | 0.06–1.05 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whicker3.mp3` | [R12-60-Horses Snort and Vocalize.wav](https://freesound.org/people/craigsmith/sounds/479672/) | craigsmith | CC0 | 4.28–5.08 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whinny1.mp3` | [Horse_Whinny.wav](https://freesound.org/people/foxen10/sounds/149024/) | foxen10 | CC0 | 3.28–5.50 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whinny2.mp3` | [horse's whinny](https://freesound.org/people/Kubuzz/sounds/347036/) | Kubuzz | CC0 | 1.12–3.20 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whinny3.mp3` | [G38-15-Perfect Horse Whinny.wav](https://freesound.org/people/craigsmith/sounds/437110/) | craigsmith | CC0 | 10.62–12.42 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/horse_whinny4.mp3` | [Horse_Whinny.wav](https://freesound.org/people/foxen10/sounds/149024/) | foxen10 | CC0 | 5.45–6.78 s; high-pass 60 Hz; levelled to a peak of −1.4 dBFS (round 59) |
| `sfx/howl1.mp3` | [S28-04 Wolf howls with reverb.wav](https://freesound.org/people/craigsmith/sounds/675445/) | craigsmith | CC0 | 1.2–5.5 s; tape speed ×0.84 |
| `sfx/howl2.mp3` | [S28-04 Wolf howls with reverb.wav](https://freesound.org/people/craigsmith/sounds/675445/) | craigsmith | CC0 | 9–11.3 s; tape speed ×0.84 |
| `sfx/howl3.mp3` | [S28-04 Wolf howls with reverb.wav](https://freesound.org/people/craigsmith/sounds/675445/) | craigsmith | CC0 | 17.3–19 s; tape speed ×0.84 |
| `sfx/hurt1.mp3` | [R15-29-Man Grunting in Pain.wav](https://freesound.org/people/craigsmith/sounds/483253/) | craigsmith | CC0 | 5.65–6.24 s |
| `sfx/hurt2.mp3` | [R15-29-Man Grunting in Pain.wav](https://freesound.org/people/craigsmith/sounds/483253/) | craigsmith | CC0 | 13.46–14.05 s |
| `sfx/hurt3.mp3` | [R15-29-Man Grunting in Pain.wav](https://freesound.org/people/craigsmith/sounds/483253/) | craigsmith | CC0 | 17.22–17.81 s |
| `sfx/hurt4.mp3` | [R15-29-Man Grunting in Pain.wav](https://freesound.org/people/craigsmith/sounds/483253/) | craigsmith | CC0 | 0.78–1.37 s |
| `sfx/hurtMan1.mp3` | [Male Grunts](https://freesound.org/people/Kodack/sounds/256603/) | Kodack | CC0 | 0.28–0.88 s; tape speed ×0.9 (round 20) |
| `sfx/hurtMan2.mp3` | [Voice_AdultMale_PainGrunts_09.wav](https://freesound.org/people/MrFossy/sounds/547209/) | MrFossy | CC0 | 0–0.319637 s; tape speed ×0.9 (round 20) |
| `sfx/hurtMan3.mp3` | [Male Grunting In Pain](https://freesound.org/people/elynch0901/sounds/464486/) | elynch0901 | CC0 | 0–0.574195 s; tape speed ×0.9 (round 20) |
| `sfx/key_chime1.mp3` | [Keys 4](https://freesound.org/people/zmobie/sounds/319813/) | zmobie | CC0 | 0–0.36 s; Round 40 |
| `sfx/key_chime2.mp3` | [grabbing keys off of a wood counter 1](https://freesound.org/people/FOSSarts/sounds/740408/) | FOSSarts | CC0 | 0.31–0.8 s; Round 40 |
| `sfx/knife_scrape1.mp3` | [R22-41-Whittle Wood with Knife.wav](https://freesound.org/people/craigsmith/sounds/481889/) | craigsmith | CC0 | 2.8–3.1 s; Round 40 |
| `sfx/knife_scrape2.mp3` | [R22-41-Whittle Wood with Knife.wav](https://freesound.org/people/craigsmith/sounds/481889/) | craigsmith | CC0 | 4.3–4.55 s; Round 40 |
| `sfx/knife_scrape3.mp3` | [R22-41-Whittle Wood with Knife.wav](https://freesound.org/people/craigsmith/sounds/481889/) | craigsmith | CC0 | 6.95–7.3 s; Round 40 |
| `sfx/laugh1.mp3` | [EvilManLaugh.wav](https://freesound.org/people/bbakersvoice/sounds/400503/) | bbakersvoice | CC0 | 0.48–2.88 s; tape speed ×0.75 (round 20) |
| `sfx/laugh2.mp3` | [SFX - Dark Laughter](https://freesound.org/people/TheEndOfACycle/sounds/692731/) | TheEndOfACycle | CC0 | 0–3.4 s; tape speed ×0.75 (round 20) |
| `sfx/laugh3.mp3` | [SFX - Dark Laughter](https://freesound.org/people/TheEndOfACycle/sounds/692731/) | TheEndOfACycle | CC0 | 3.4–5.36 s; tape speed ×0.75 (round 20) |
| `sfx/match.mp3` | [R16-13-Match Being Struck and Lit.wav](https://freesound.org/people/craigsmith/sounds/481838/) | craigsmith | CC0 | 3.97–5.3 s |
| `sfx/mist_close1.mp3` | [Spirit-Breath1.aif](https://freesound.org/people/timgormly/sounds/152721/) | timgormly | CC0 | 0.22–1.3 s; Round 40 |
| `sfx/mist_close2.mp3` | [- Deep Breath](https://freesound.org/people/rrehl/sounds/717167/) | rrehl | CC0 | 1.91–2.95 s; Round 40 |
| `sfx/mist_pass1.mp3` | [Spectral Ghost Whisper Breeze Whoosh](https://freesound.org/people/brktkrgll/sounds/856169/) | brktkrgll | CC0 | 0.18–2.06 s; Round 40 |
| `sfx/mist_pass2.mp3` | [Creepy Whoosh Subtle](https://freesound.org/people/SoundEffectsForAll/sounds/840812/) | SoundEffectsForAll | CC0 | 0.4–3.4 s; Round 40 |
| `sfx/page1.mp3` | [R19-10-Sheet of Paper Movement and Crumple.wav](https://freesound.org/people/craigsmith/sounds/481871/) | craigsmith | CC0 | 6.08–6.62 s |
| `sfx/page2.mp3` | [R19-10-Sheet of Paper Movement and Crumple.wav](https://freesound.org/people/craigsmith/sounds/481871/) | craigsmith | CC0 | 8.04–8.78 s |
| `sfx/parry.mp3` | [R28-04-Sword Hits ans Slides.wav](https://freesound.org/people/craigsmith/sounds/481962/) | craigsmith | CC0 | 2.1–2.98 s; pitch +3 semitones |
| `sfx/penguin1.mp3` | [Penguin Squeak](https://freesound.org/people/Breviceps/sounds/705839/) | Breviceps | CC0 | 0–0.6 s; tape speed ×0.75 (round 20) |
| `sfx/penguin2.mp3` | [Pinguin Colony at Gourdin Island  in the Antarctica Peninsula](https://freesound.org/people/al.barbosa/sounds/150873/) | al.barbosa | CC0 | 0.12–2.52 s; tape speed ×0.75 (round 20) |
| `sfx/penguin3.mp3` | [Pinguin Colony at Gourdin Island  in the Antarctica Peninsula](https://freesound.org/people/al.barbosa/sounds/150873/) | al.barbosa | CC0 | 2.52–4.92 s; tape speed ×0.75 (round 20) |
| `sfx/pipe_breath1.mp3` | [blowing_smoke_3.wav](https://freesound.org/people/ivanmilic/sounds/513854/) | ivanmilic | CC0 | 0.18–1.52 s; Round 40 |
| `sfx/pipe_breath2.mp3` | [blowing_smoke_3.wav](https://freesound.org/people/ivanmilic/sounds/513854/) | ivanmilic | CC0 | 3.78–5.0 s; Round 40 |
| `sfx/pipe_breath3.mp3` | [blowing_smoke_3.wav](https://freesound.org/people/ivanmilic/sounds/513854/) | ivanmilic | CC0 | 7.9–9.0 s; Round 40 |
| `sfx/quill_scratch1.mp3` | [pen (marker pen) writes on paper](https://freesound.org/people/SSkiba88/sounds/751055/) | SSkiba88 | CC0 | 0.24–0.5 s; Round 40 |
| `sfx/quill_scratch2.mp3` | [Ink Quill Writing on Parchment ASMR](https://freesound.org/people/brktkrgll/sounds/856167/) | brktkrgll | CC0 | 0.41–0.65 s; Round 40 |
| `sfx/quill_scratch3.mp3` | [Ink Quill Writing on Parchment ASMR](https://freesound.org/people/brktkrgll/sounds/856167/) | brktkrgll | CC0 | 4.62–4.85 s; Round 40 |
| `sfx/rattle1.mp3` | [rattlesnake](https://freesound.org/people/bjelicvuk/sounds/733002/) | bjelicvuk | CC0 | 0–1.32 s; tape speed ×0.9 (round 20) |
| `sfx/rattle2.mp3` | [Reptiles - Snake; Timber Rattlesnake, Rattle, Close Perspective](https://freesound.org/people/TheKingOfGeeks360/sounds/855914/) | TheKingOfGeeks360 | CC0 | 0–1.29 s; tape speed ×0.9 (round 20) |
| `sfx/rattle3.mp3` | [G12-26-Rattlesnake Rattle.wav](https://freesound.org/people/craigsmith/sounds/437958/) | craigsmith | CC0 | 0.04–2.04 s; tape speed ×0.9 (round 20) |
| `sfx/raven1.mp3` | [Raven_Caw.wav](https://freesound.org/people/KiddoFish86/sounds/274439/) | KiddoFish86 | CC0 | 44.74–45.79 s; tape speed ×0.85 (round 20) |
| `sfx/raven2.mp3` | [Raven_Caw.wav](https://freesound.org/people/KiddoFish86/sounds/274439/) | KiddoFish86 | CC0 | 3.06–4.11 s; tape speed ×0.85 (round 20) |
| `sfx/raven3.mp3` | [Caw.ogg](https://freesound.org/people/egomassive/sounds/536732/) | egomassive | CC0 | 0.1–0.92 s; tape speed ×0.85 (round 20) |
| `sfx/rip1.mp3` | [rip_tear FLESH!.wav](https://freesound.org/people/aust_paul/sounds/30931/) | aust_paul | CC0 | 0.08–0.73 s; tape speed ×0.9 (round 20) |
| `sfx/rip2.mp3` | [Gut Rip (Unbladed)](https://freesound.org/people/magnuswaker/sounds/530919/) | magnuswaker | CC0 | 0–1 s; tape speed ×0.9 (round 20) |
| `sfx/rip3.mp3` | [Clawing or Scratching at wood](https://freesound.org/people/Wigglesworth/sounds/830466/) | Wigglesworth | CC0 | 11.06–12.06 s; tape speed ×0.9 (round 20) |
| `sfx/roar1.mp3` | [Beast Roar short lvl4 with raw recording.wav](https://freesound.org/people/cylon8472/sounds/326288/) | cylon8472 | CC0 | 5.18–6.4 s; tape speed ×0.8 (round 20) |
| `sfx/roar2.mp3` | [Monster Short Roar.wav](https://freesound.org/people/ecfike/sounds/132874/) | ecfike | CC0 | 0–1.31224 s; tape speed ×0.8 (round 20) |
| `sfx/roar3.mp3` | [dragon roar short 3.aiff](https://freesound.org/people/bevibeldesign/sounds/315798/) | bevibeldesign | CC0 | 0.02–1.37 s; tape speed ×0.8 (round 20) |
| `sfx/roll1.mp3` | [R27-05-Foley Hits - Leather Wood Metal.wav](https://freesound.org/people/craigsmith/sounds/481921/) | craigsmith | CC0 | 4.55–4.92 s; tape speed ×0.9; low-pass 3500 Hz |
| `sfx/roll2.mp3` | [R27-05-Foley Hits - Leather Wood Metal.wav](https://freesound.org/people/craigsmith/sounds/481921/) | craigsmith | CC0 | 11.36–11.73 s; tape speed ×0.9; low-pass 3500 Hz |
| `sfx/rumble1.mp3` | [Cinematic Deep Rumble](https://freesound.org/people/swiftoid/sounds/184313/) | swiftoid | CC0 | 0.04–4.54 s (round 20) |
| `sfx/rumble2.mp3` | [bass rumble deep subterranean subsonic.flac](https://freesound.org/people/kyles/sounds/453405/) | kyles | CC0 | 0–4.5 s (round 20) |
| `sfx/rumble3.mp3` | [Cinematic Deep Bass Rumble](https://freesound.org/people/mmasonghi/sounds/321812/) | mmasonghi | CC0 | 3.58–8.08 s (round 20) |
| `sfx/shriek1.mp3` | [Scream, female x2](https://freesound.org/people/peridactyloptrix/sounds/208893/) | peridactyloptrix | CC0 | 4.18–5.98 s; tape speed ×0.8 (round 20) |
| `sfx/shriek2.mp3` | [scream_female_reverb](https://freesound.org/people/perspektywa_tn/sounds/844114/) | perspektywa_tn | CC0 | 0.18–1.98 s; tape speed ×0.8 (round 20) |
| `sfx/shriek3.mp3` | [Horror movie scream, Female.wav](https://freesound.org/people/xl57/sounds/671198/) | xl57 | CC0 | 1.06–3.66 s; tape speed ×0.8 (round 20) |
| `sfx/slash1.mp3` | [R27-01-Large Sword Stab and Slide.wav](https://freesound.org/people/craigsmith/sounds/481957/) | craigsmith | CC0 | 12.05–12.82 s |
| `sfx/slash2.mp3` | [R27-01-Large Sword Stab and Slide.wav](https://freesound.org/people/craigsmith/sounds/481957/) | craigsmith | CC0 | 18.16–18.93 s |
| `sfx/slash3.mp3` | [R27-01-Large Sword Stab and Slide.wav](https://freesound.org/people/craigsmith/sounds/481957/) | craigsmith | CC0 | 25.52–26.29 s |
| `sfx/slime1.mp3` | [slime - squishing sounds](https://freesound.org/people/rubberduck9999/sounds/680447/) | rubberduck9999 | CC0 | 131.1–132.72 s; tape speed ×0.9 (round 20) |
| `sfx/slime2.mp3` | [Slime slapping](https://freesound.org/people/greenlinker/sounds/794272/) | greenlinker | CC0 | 16.4–18.4 s; tape speed ×0.9 (round 20) |
| `sfx/slime3.mp3` | [Tentacle Slime Sounds](https://freesound.org/people/bicyclemark/sounds/540301/) | bicyclemark | CC0 | 16.94–18.94 s; tape speed ×0.9 (round 20) |
| `sfx/smack1.mp3` | [Smacks And Thwacks (m).wav](https://freesound.org/people/BarryTheWhite/sounds/396345/) | BarryTheWhite | CC0 | 1.51–1.98 s; low-pass 7000 Hz (round 20) |
| `sfx/smack2.mp3` | [Smacks And Thwacks (m).wav](https://freesound.org/people/BarryTheWhite/sounds/396345/) | BarryTheWhite | CC0 | 4.44–4.91 s; low-pass 7000 Hz (round 20) |
| `sfx/smack3.mp3` | [Smacks And Thwacks (m).wav](https://freesound.org/people/BarryTheWhite/sounds/396345/) | BarryTheWhite | CC0 | 8.68–9.15 s; low-pass 7000 Hz (round 20) |
| `sfx/snap1.mp3` | [jawsingle2.wav](https://freesound.org/people/EcoDTR/sounds/27476/) | EcoDTR | CC0 | 0–0.38 s (round 20) |
| `sfx/snap2.mp3` | [Teeth clack 2](https://freesound.org/people/hollandm/sounds/691909/) | hollandm | CC0 | 0–0.25 s (round 20) |
| `sfx/snap3.mp3` | [Dog Teeth Clattering Clicking](https://freesound.org/people/qubodup/sounds/841350/) | qubodup | CC0 | 0–0.6 s (round 20) |
| `sfx/snap4.mp3` | [Dog Teeth Clattering Clicking](https://freesound.org/people/qubodup/sounds/841350/) | qubodup | CC0 | 0.6–1.2 s (round 20) |
| `sfx/snarl1.mp3` | [G12-45-Tiger Hiss and Growl.wav](https://freesound.org/people/craigsmith/sounds/437978/) | craigsmith | CC0 | 4.7–6 s; tape speed ×0.85 |
| `sfx/snarl2.mp3` | [G12-45-Tiger Hiss and Growl.wav](https://freesound.org/people/craigsmith/sounds/437978/) | craigsmith | CC0 | 9.85–11.1 s; tape speed ×0.85 |
| `sfx/snarl3.mp3` | [G12-45-Tiger Hiss and Growl.wav](https://freesound.org/people/craigsmith/sounds/437978/) | craigsmith | CC0 | 13.4–14.7 s; tape speed ×0.85 |
| `sfx/spit1.mp3` | [Spitting Blood 01.wav](https://freesound.org/people/squareal/sounds/237386/) | squareal | CC0 | 5.16–5.94 s; tape speed ×0.9 (round 20) |
| `sfx/spit2.mp3` | [gross monster spitting / belching effect 01](https://freesound.org/people/rubberduck9999/sounds/676316/) | rubberduck9999 | CC0 | 0–1 s; tape speed ×0.9 (round 20) |
| `sfx/spit3.mp3` | [spit2.ogg](https://freesound.org/people/Kneeling/sounds/643871/) | Kneeling | CC0 | 0–0.553923 s; tape speed ×0.9 (round 20) |
| `sfx/splat1.mp3` | [splat.ogg](https://freesound.org/people/gprosser/sounds/360942/) | gprosser | CC0 | 0–0.7 s; tape speed ×0.9 (round 20) |
| `sfx/splat2.mp3` | [splat2.ogg](https://freesound.org/people/gprosser/sounds/361030/) | gprosser | CC0 | 0–0.7 s; tape speed ×0.9 (round 20) |
| `sfx/splat3.mp3` | [goreSplat.wav](https://freesound.org/people/ThefitzyG/sounds/414296/) | ThefitzyG | CC0 | 0–0.7 s; tape speed ×0.9 (round 20) |
| `sfx/spot_boat.mp3` | [S29-24 Creak and roll of old sailing boat; closer; wood stressing.wav](https://freesound.org/people/craigsmith/sounds/675785/) | craigsmith | CC0 | 0–4.6 s |
| `sfx/spot_chains.mp3` | [R16-33-Chains Dragging.wav](https://freesound.org/people/craigsmith/sounds/486285/) | craigsmith | CC0 | 5.2–9 s; tape speed ×0.9 |
| `sfx/spot_creak1.mp3` | [R22-34-Light Wood Creaks.wav](https://freesound.org/people/craigsmith/sounds/481882/) | craigsmith | CC0 | 3.4–4.6 s |
| `sfx/spot_creak2.mp3` | [R22-34-Light Wood Creaks.wav](https://freesound.org/people/craigsmith/sounds/481882/) | craigsmith | CC0 | 11.5–13 s |
| `sfx/spot_groan.mp3` | [S40-25 Giant tree groans.wav](https://freesound.org/people/craigsmith/sounds/675493/) | craigsmith | CC0 | 0.4–7.6 s; tape speed ×0.8 |
| `sfx/spot_gurgle.mp3` | [R13-57-Heavy Water Gurgles.wav](https://freesound.org/people/craigsmith/sounds/482838/) | craigsmith | CC0 | 2–5.5 s; tape speed ×0.8 |
| `sfx/spot_howl.mp3` | [G12-13-Dog Howling.wav](https://freesound.org/people/craigsmith/sounds/437945/) | craigsmith | CC0 | 2.6–8.4 s; tape speed ×0.94; low-pass 2500 Hz |
| `sfx/spot_owl1.mp3` | [R01-27-Great Horned Owl Hoot.wav](https://freesound.org/people/craigsmith/sounds/479588/) | craigsmith | CC0 | 1.2–5.3 s; high-pass 150 Hz |
| `sfx/spot_owl2.mp3` | [R01-27-Great Horned Owl Hoot.wav](https://freesound.org/people/craigsmith/sounds/479588/) | craigsmith | CC0 | 6.3–9.4 s; high-pass 150 Hz |
| `sfx/spot_thunder.mp3` | [G46-05-Thunder Roll with Wind.wav](https://freesound.org/people/craigsmith/sounds/438742/) | craigsmith | CC0 | 3.4–19.5 s; low-pass 3000 Hz |
| `sfx/spot_whippoorwill.mp3` | [Whippoorwill with cricket](https://freesound.org/people/waterboy920/sounds/779203/) | waterboy920 | CC0 | 0.6–7.9 s; high-pass 500 Hz |
| `sfx/squeak.mp3` | [Rodents - Brown Rats; Several Babies Squeaking, Close Perspective](https://freesound.org/people/TheKingOfGeeks360/sounds/841571/) | TheKingOfGeeks360 | CC0 | 0.2–2.2 s; high-pass 1500 Hz |
| `sfx/squeal1.mp3` | [Pig in slop squealing](https://freesound.org/people/mrmunk/sounds/344972/) | mrmunk | CC0 | 3.02–4.22 s; tape speed ×0.9 (round 20) |
| `sfx/squeal2.mp3` | [Pig in slop squealing](https://freesound.org/people/mrmunk/sounds/344972/) | mrmunk | CC0 | 6.9–7.32 s; tape speed ×0.9 (round 20) |
| `sfx/squeal3.mp3` | [Angry Pig Oinking](https://freesound.org/people/Jofae/sounds/352698/) | Jofae | CC0 | 0.06–1.26 s; tape speed ×0.9 (round 20) |
| `sfx/stab1.mp3` | [G57-05-Creature Getting Stabbed.wav](https://freesound.org/people/craigsmith/sounds/438891/) | craigsmith | CC0 | 3.74–4.21 s |
| `sfx/stab2.mp3` | [G57-05-Creature Getting Stabbed.wav](https://freesound.org/people/craigsmith/sounds/438891/) | craigsmith | CC0 | 4.59–5.06 s |
| `sfx/stab3.mp3` | [G57-05-Creature Getting Stabbed.wav](https://freesound.org/people/craigsmith/sounds/438891/) | craigsmith | CC0 | 11.82–12.29 s |
| `sfx/stab4.mp3` | [G57-05-Creature Getting Stabbed.wav](https://freesound.org/people/craigsmith/sounds/438891/) | craigsmith | CC0 | 13.27–13.74 s |
| `sfx/step_dirt1.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 4.51–4.76 s; tape speed ×0.92; low-pass 1800 Hz |
| `sfx/step_dirt2.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 5.35–5.6 s; tape speed ×0.92; low-pass 1800 Hz |
| `sfx/step_dirt3.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 6.39–6.64 s; tape speed ×0.92; low-pass 1800 Hz |
| `sfx/step_dirt4.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 7.33–7.58 s; tape speed ×0.92; low-pass 1800 Hz |
| `sfx/step_road1.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 4.51–4.74 s |
| `sfx/step_road2.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 5.35–5.58 s |
| `sfx/step_road3.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 6.39–6.62 s |
| `sfx/step_road4.mp3` | [R11-34-Slow Deliberate Steps.wav](https://freesound.org/people/craigsmith/sounds/480460/) | craigsmith | CC0 | 7.33–7.56 s |
| `sfx/step_stone1.mp3` | [R30-17-Slow Hard Footsteps in Small Room.wav](https://freesound.org/people/craigsmith/sounds/480678/) | craigsmith | CC0 | 1.65–1.96 s |
| `sfx/step_stone2.mp3` | [R30-17-Slow Hard Footsteps in Small Room.wav](https://freesound.org/people/craigsmith/sounds/480678/) | craigsmith | CC0 | 4.4–4.71 s |
| `sfx/step_stone3.mp3` | [R30-17-Slow Hard Footsteps in Small Room.wav](https://freesound.org/people/craigsmith/sounds/480678/) | craigsmith | CC0 | 6.5–6.81 s |
| `sfx/step_stone4.mp3` | [R30-17-Slow Hard Footsteps in Small Room.wav](https://freesound.org/people/craigsmith/sounds/480678/) | craigsmith | CC0 | 9.63–9.94 s |
| `sfx/step_water1.mp3` | [R10-46-Running in Water.wav](https://freesound.org/people/craigsmith/sounds/480632/) | craigsmith | CC0 | 3–3.42 s |
| `sfx/step_water2.mp3` | [R10-46-Running in Water.wav](https://freesound.org/people/craigsmith/sounds/480632/) | craigsmith | CC0 | 5.5–5.92 s |
| `sfx/step_water3.mp3` | [R10-46-Running in Water.wav](https://freesound.org/people/craigsmith/sounds/480632/) | craigsmith | CC0 | 8–8.42 s |
| `sfx/storm_charge1.mp3` | [Electricity Game Sound Pack](https://opengameart.org/content/electricity-game-sound-pack) | PFNienow | CC0 | 2.4–3.95 s of `charge.wav`; high-pass 40 Hz; faded in over 1.1 s; faded out over 0.05 s (round 68) |
| `sfx/storm_charge2.mp3` | [Electricity Game Sound Pack](https://opengameart.org/content/electricity-game-sound-pack) | PFNienow | CC0 | 0–1.55 s of `charge.wav`; tape speed ×1.04; high-pass 40 Hz; faded in over 1.1 s; faded out over 0.05 s (round 68) |
| `sfx/storm_charge3.mp3` | [Electricity Game Sound Pack](https://opengameart.org/content/electricity-game-sound-pack) | PFNienow | CC0 | 4.9–6.45 s of `recharge.wav`; high-pass 40 Hz; faded in over 1.1 s; faded out over 0.05 s (round 68) |
| `sfx/storm_thunder1.mp3` | [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) | geekygnome | CC0 | 0.4–4.9 s of `sfx100v2_thunder_01.ogg`; high-pass 40 Hz; low-pass 2600 Hz; faded out over 0.8 s (round 68) |
| `sfx/storm_thunder2.mp3` | [Rain + Long Thunder](https://opengameart.org/content/rain-long-thunder) | WuxiaScrub | CC0 | 21–26.6 s of `rain-thunder.ogg`; high-pass 40 Hz; low-pass 2000 Hz; faded out over 1.6 s (round 68) |
| `sfx/storm_thunder3.mp3` | [Rain + Long Thunder](https://opengameart.org/content/rain-long-thunder) | WuxiaScrub | CC0 | 27.2–33.2 s of `rain-thunder.ogg`; high-pass 40 Hz; low-pass 1800 Hz; faded in over 0.4 s; faded out over 2.0 s (round 68) |
| `sfx/storm_zap1.mp3` | [Electricity Game Sound Pack](https://opengameart.org/content/electricity-game-sound-pack) | PFNienow | CC0 | 0–0.28 s of `groundhit.wav`; high-pass 40 Hz; faded out over 0.08 s (round 68) |
| `sfx/storm_zap2.mp3` | [Electricity Game Sound Pack](https://opengameart.org/content/electricity-game-sound-pack) | PFNienow | CC0 | 0–1.4 s of `hit.wav`; high-pass 40 Hz; faded out over 0.4 s (round 68) |
| `sfx/storm_zap3.mp3` | [Electricity Game Sound Pack](https://opengameart.org/content/electricity-game-sound-pack) | PFNienow | CC0 | 0–1.2 s of `shieldhit.wav`; high-pass 40 Hz; faded out over 0.3 s (round 68) |
| `sfx/strike1.mp3` | [Closeup Thunder Strike 01](https://freesound.org/people/loganzsound/sounds/840628/) | loganzsound | CC0 | 0.6–4.6 s; high-pass 35 Hz; a 1.4 s fade (round 59) |
| `sfx/strike2.mp3` | [210914 Thunder, crack, pretty close, bit of distortion, urban, TORONTO](https://freesound.org/people/TRP/sounds/616992/) | TRP | CC0 | 0.97–5 s; high-pass 35 Hz; a 1.4 s fade (round 59) |
| `sfx/strike3.mp3` | [Thunderstorm lightning strike](https://freesound.org/people/foad/sounds/243614/) | foad | CC0 | 7.36–11.4 s; high-pass 35 Hz; a 1.4 s fade (round 59) |
| `sfx/strike4.mp3` | [Close lightning strike 2018 07 07](https://freesound.org/people/csengeri/sounds/434359/) | csengeri | CC0 | 2–6 s; high-pass 35 Hz; a 1.4 s fade (round 59) |
| `sfx/swallow1.mp3` | [Drink_Gulp.mp3](https://freesound.org/people/Defaultv/sounds/534336/) | Defaultv | CC0 | 0.01–1.04 s; Round 40 |
| `sfx/swallow2.mp3` | [Gulp - Hard Swallow](https://freesound.org/people/magnuswaker/sounds/531755/) | magnuswaker | CC0 | 0–0.52 s; Round 40 |
| `sfx/swallow3.mp3` | [Drink Sip and Swallow](https://freesound.org/people/OwlStorm/sounds/320139/) | OwlStorm | CC0 | 1.56–2.31 s; Round 40 |
| `sfx/swing1.mp3` | [R26-31-Large Sword Whooshes.wav](https://freesound.org/people/craigsmith/sounds/481954/) | craigsmith | CC0 | 5.74–6.37 s |
| `sfx/swing2.mp3` | [R26-31-Large Sword Whooshes.wav](https://freesound.org/people/craigsmith/sounds/481954/) | craigsmith | CC0 | 11.73–12.36 s |
| `sfx/swing3.mp3` | [R26-31-Large Sword Whooshes.wav](https://freesound.org/people/craigsmith/sounds/481954/) | craigsmith | CC0 | 15.49–16.12 s |
| `sfx/swing4.mp3` | [R26-31-Large Sword Whooshes.wav](https://freesound.org/people/craigsmith/sounds/481954/) | craigsmith | CC0 | 17.59–18.22 s |
| `sfx/swipe1.mp3` | [FX - Swoosh - Low Pitch](https://freesound.org/people/bolkmar/sounds/475135/) | bolkmar | CC0 | 0.08–0.75 s; high-pass 60 Hz; a fade (round 59) |
| `sfx/swipe2.mp3` | [Heavy Whoosh](https://freesound.org/people/SoundBiterSFX/sounds/730959/) | SoundBiterSFX | CC0 | 1–2 s; high-pass 60 Hz; a fade (round 59) |
| `sfx/swipe3.mp3` | [Heavy Whoosh, Swoosh, Low, sfx, effect](https://freesound.org/people/FALL-E/sounds/697432/) | FALL-E | CC0 | 36.4–37.4 s; high-pass 60 Hz; a fade (round 59) |
| `sfx/swipe4.mp3` | [whoosh dark.wav](https://freesound.org/people/sfx4animation/sounds/431976/) | sfx4animation | CC0 | 0.35–1 s; high-pass 60 Hz; a fade (round 59) |
| `sfx/swish1.mp3` | [S23-27 Whip swishes; several.wav](https://freesound.org/people/craigsmith/sounds/675835/) | craigsmith | CC0 | 6.68–7.18 s; low-pass 7000 Hz |
| `sfx/swish2.mp3` | [S23-27 Whip swishes; several.wav](https://freesound.org/people/craigsmith/sounds/675835/) | craigsmith | CC0 | 11.24–11.74 s; low-pass 7000 Hz |
| `sfx/swish3.mp3` | [S23-27 Whip swishes; several.wav](https://freesound.org/people/craigsmith/sounds/675835/) | craigsmith | CC0 | 16.06–16.56 s; low-pass 7000 Hz |
| `sfx/swish4.mp3` | [S23-27 Whip swishes; several.wav](https://freesound.org/people/craigsmith/sounds/675835/) | craigsmith | CC0 | 20.1–20.6 s; low-pass 7000 Hz |
| `sfx/syringe1.mp3` | [Syringe Pop](https://freesound.org/people/Chaos-Kid/sounds/740045/) | Chaos-Kid | CC0 | 0.05–0.7 s; Round 40 |
| `sfx/syringe2.mp3` | [Syringe plunger multiple pop.m4a](https://freesound.org/people/Coniela/sounds/458424/) | Coniela | CC0 | 2.0–2.55 s; Round 40 |
| `sfx/thud1.mp3` | [R19-27-Big Fight Punches.wav](https://freesound.org/people/craigsmith/sounds/483272/) | craigsmith | CC0 | 3.08–3.99 s |
| `sfx/thud2.mp3` | [R19-27-Big Fight Punches.wav](https://freesound.org/people/craigsmith/sounds/483272/) | craigsmith | CC0 | 5.48–6.39 s |
| `sfx/thud3.mp3` | [R19-27-Big Fight Punches.wav](https://freesound.org/people/craigsmith/sounds/483272/) | craigsmith | CC0 | 7.94–8.85 s |
| `sfx/tree_creak1.mp3` | [Tree creaks](https://freesound.org/people/Sacha.Julien/sounds/726217/) | Sacha.Julien | CC0 | 4.83–6.80 s; high-pass 180 Hz, low-pass 6000 Hz; its tail faded; tools/foliage_sounds.py, round 126 |
| `sfx/tree_creak2.mp3` | [Tree creaks](https://freesound.org/people/Sacha.Julien/sounds/726217/) | Sacha.Julien | CC0 | 16.08–18.10 s; high-pass 180 Hz, low-pass 6000 Hz; its tail faded; tools/foliage_sounds.py, round 126 |
| `sfx/tree_creak3.mp3` | [Tree creaks](https://freesound.org/people/Sacha.Julien/sounds/726217/) | Sacha.Julien | CC0 | 36.93–39.05 s; high-pass 180 Hz, low-pass 6000 Hz; its tail faded; tools/foliage_sounds.py, round 126 |
| `sfx/tree_creak4.mp3` | [Tree creaks](https://freesound.org/people/Sacha.Julien/sounds/726217/) | Sacha.Julien | CC0 | 40.33–42.20 s; high-pass 180 Hz, low-pass 6000 Hz; its tail faded; tools/foliage_sounds.py, round 126 |
| `sfx/tree_creak5.mp3` | [Tree creaks](https://freesound.org/people/Sacha.Julien/sounds/726217/) | Sacha.Julien | CC0 | 49.18–50.95 s; high-pass 180 Hz, low-pass 6000 Hz; its tail faded; tools/foliage_sounds.py, round 126 |
| `sfx/troll1.mp3` | [Troll 1.mp3](https://freesound.org/people/_eanarmstrong95/sounds/330015/) | _eanarmstrong95 | CC0 | 1.04–3.14 s; tape speed ×0.9 (round 20) |
| `sfx/troll2.mp3` | [Troll 2.mp3](https://freesound.org/people/_eanarmstrong95/sounds/330014/) | _eanarmstrong95 | CC0 | 3.5–5.6 s; tape speed ×0.9 (round 20) |
| `sfx/troll3.mp3` | [Troll 3.mp3](https://freesound.org/people/_eanarmstrong95/sounds/330013/) | _eanarmstrong95 | CC0 | 5.28–7.02 s; tape speed ×0.9 (round 20) |
| `sfx/vial_ring1.mp3` | [Glass Ping](https://freesound.org/people/tix99/sounds/745014/) | tix99 | CC0 | 0–1.0 s; Round 40 |
| `sfx/vial_ring2.mp3` | [small wine glass.wav](https://freesound.org/people/Tairblenn/sounds/549899/) | Tairblenn | CC0 | 0–0.87 s; Round 40 |
| `sfx/wail1.mp3` | [Woooooo_TreasureIsland](https://freesound.org/people/sierra721/sounds/718952/) | sierra721 | CC0 | 0.4–2.9 s; tape speed ×0.85 (round 20) |
| `sfx/wail2.mp3` | [Hell Sound](https://freesound.org/people/ChristmasKrumble666/sounds/753647/) | ChristmasKrumble666 | CC0 | 5.12–8.52 s; tape speed ×0.85 (round 20) |
| `sfx/wail3.mp3` | [male-ghosts-song](https://freesound.org/people/FaraiGame1/sounds/625874/) | FaraiGame1 | CC0 | 0–3.4 s; tape speed ×0.85 (round 20) |
| `sfx/whale1.mp3` | [R23-13-Whales in Water.wav](https://freesound.org/people/craigsmith/sounds/482850/) | craigsmith | CC0 | 5.4–6.8 s; tape speed ×0.5; low-pass 3000 Hz |
| `sfx/whale2.mp3` | [R23-13-Whales in Water.wav](https://freesound.org/people/craigsmith/sounds/482850/) | craigsmith | CC0 | 9.3–11.2 s; tape speed ×0.5; low-pass 3000 Hz |
| `sfx/whale3.mp3` | [R23-13-Whales in Water.wav](https://freesound.org/people/craigsmith/sounds/482850/) | craigsmith | CC0 | 14.2–15.1 s; tape speed ×0.5; low-pass 3000 Hz |
| `sfx/whip1.mp3` | [Whip Crack.m4a](https://freesound.org/people/SciFiSounds/sounds/529925/) | SciFiSounds | CC0 | 0–0.53 s; tape speed ×0.85 (round 20) |
| `sfx/whip2.mp3` | [whip and crack sound](https://freesound.org/people/JayRom01/sounds/615761/) | JayRom01 | CC0 | 0–0.57 s; tape speed ×0.85 (round 20) |
| `sfx/whisper1.mp3` | [LongWhisper](https://freesound.org/people/EvaMusik/sounds/832739/) | EvaMusik | CC0 | 0–2.4 s; high-pass 300 Hz; echo |
| `sfx/whisper2.mp3` | [Whisper1](https://freesound.org/people/EvaMusik/sounds/832742/) | EvaMusik | CC0 | 0–0.8 s; high-pass 300 Hz; echo |
| `sfx/whisper3.mp3` | [Whisper3](https://freesound.org/people/EvaMusik/sounds/832744/) | EvaMusik | CC0 | 0–0.8 s; high-pass 300 Hz; echo |
| `sfx/wings.mp3` | [1. Wings Flapping](https://freesound.org/people/Lsoundaccount/sounds/753219/) | Lsoundaccount | CC0 | 3–4.6 s |
| `sfx/yelp1.mp3` | [SFX — Pained Yelp](https://freesound.org/people/measly_whelp/sounds/710650/) | measly_whelp | CC0 | 0–0.65 s; tape speed ×0.85 (round 20) |
| `sfx/yelp2.mp3` | [Yelps of Pain](https://freesound.org/people/Natal420/sounds/688040/) | Natal420 | CC0 | 4.28–5.28 s; tape speed ×0.85 (round 20) |
| `sfx/yelp3.mp3` | [Yelps of Pain](https://freesound.org/people/Natal420/sounds/688040/) | Natal420 | CC0 | 2.92–3.9 s; tape speed ×0.85 (round 20) |
| `sfx/yowl1.mp3` | [S30-13 Vicious alley cat fight.wav](https://freesound.org/people/craigsmith/sounds/675401/) | craigsmith | CC0 | 5.1–5.8 s |
| `sfx/yowl2.mp3` | [S30-13 Vicious alley cat fight.wav](https://freesound.org/people/craigsmith/sounds/675401/) | craigsmith | CC0 | 11.5–12.6 s |
| `sfx/yowl3.mp3` | [S30-13 Vicious alley cat fight.wav](https://freesound.org/people/craigsmith/sounds/675401/) | craigsmith | CC0 | 16–16.8 s |
| `sfx/zombie1.mp3` | [zombie_moan.mp3](https://freesound.org/people/bigmonmulgrew/sounds/346626/) | bigmonmulgrew | CC0 | 0–0.88 s; tape speed ×0.95 (round 20) |
| `sfx/zombie2.mp3` | [Zombie Groan 3](https://freesound.org/people/OwNathan/sounds/754441/) | OwNathan | CC0 | 0–0.85 s; tape speed ×0.95 (round 20) |
| `sfx/zombie3.mp3` | [A Moaning Zombie.wav](https://freesound.org/people/kathol/sounds/58626/) | kathol | CC0 | 0.08–2.68 s; tape speed ×0.95 (round 20) |
| `sfx/zombie4.mp3` | [Zombie Groan 0](https://freesound.org/people/OwNathan/sounds/754438/) | OwNathan | CC0 | 0–1 s; tape speed ×0.95 (round 20) |

## Made with Suno Sounds

Recordings the game is ready for and does not yet have are listed, with the prompt to make each, in `src/data/plannedSounds.ts`.
Any that is made is credited here, one row a file, with the **date and the plan** it was made on (Suno grants commercial use only to
what a paid plan made). None is in the game yet.

| File | Made with | Prompt | Date | Plan |
| --- | --- | --- | --- | --- |

## Made with ElevenLabs sound effects

A boss's own sounds, made where no free recording gives them (docs/BOSS_WEIGHT.md, docs/PHASE_CHANGES.md), on the author's paid ElevenLabs
plan (Starter, which grants commercial use; the twenty below were made again on it on 2026-12-19, the first takes having come from a
plan that had lapsed to free). Each is trimmed of its leading silence, faded out over its last 40 ms, brought to a peak of -1.5 dBFS and
written mono at 96 kbps (as the recordings above).

| File | Made with | Prompt | Date |
| --- | --- | --- | --- |
| `sfx/coat_strain1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | A heavy old wool coat straining at its buttons and seams over a swelling body, creaking cloth and threads snapping one by one, a deep wet gurgle churning inside a belly, close perspective, 1.5 seconds, no music, no voices | 2026-12-19 |
| `sfx/coat_strain2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | A heavy old wool coat straining at its buttons and seams over a swelling body, creaking cloth and threads snapping one by one, a deep wet gurgle churning inside a belly, close perspective, 1.5 seconds, no music, no voices | 2026-12-19 |
| `sfx/coat_burst1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | Buttons bursting off a heavy wool coat and the thick cloth ripping open violently down its seams, then a wet fleshy slap, close perspective, 1 second, no music, no voices | 2026-12-19 |
| `sfx/coat_burst2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | Buttons bursting off a heavy wool coat and the thick cloth ripping open violently down its seams, then a wet fleshy slap, close perspective, 1 second, no music, no voices | 2026-12-19 |
| `sfx/tentacle_spill1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | A mass of thick slimy tentacles gushing wetly out of a torn belly, squelching and slithering, thick fluid spattering onto a stone floor, visceral body horror, close perspective, 2 seconds, no music, no voices | 2026-12-19 |
| `sfx/tentacle_spill2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | A mass of thick slimy tentacles gushing wetly out of a torn belly, squelching and slithering, thick fluid spattering onto a stone floor, visceral body horror, close perspective, 2 seconds, no music, no voices | 2026-12-19 |
| `sfx/bone_swell1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | Bones cracking and grinding as legs swell and lengthen under the skin, sinews stretching and creaking, a wet crunch, body horror, close perspective, 1.2 seconds, no music, no voices | 2026-12-19 |
| `sfx/bone_swell2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | Bones cracking and grinding as legs swell and lengthen under the skin, sinews stretching and creaking, a wet crunch, body horror, close perspective, 1.2 seconds, no music, no voices | 2026-12-19 |
| `sfx/eyelid_peel1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | Sticky wet eyelids peeling slowly open, a slick moist unsealing with a faint squelch, close perspective, 0.7 seconds, no music, no voices | 2026-12-19 |
| `sfx/eyelid_peel2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | Sticky wet eyelids peeling slowly open, a slick moist unsealing with a faint squelch, close perspective, 0.7 seconds, no music, no voices | 2026-12-19 |
| `sfx/blood_retch1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | An old man retching and choking up a mouthful of blood, a wet gurgling cough from deep in the throat, thick liquid spattering onto a stone floor, close perspective, 1.3 seconds, no music, no speech | 2026-12-19 |
| `sfx/blood_retch2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | An old man retching and choking up a mouthful of blood, a wet gurgling cough from deep in the throat, thick liquid spattering onto a stone floor, close perspective, 1.3 seconds, no music, no speech | 2026-12-19 |
| `sfx/skin_wither1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | Dry old skin and sinew withering and drawing tight over bone, a papery leathery creaking and crackling like parchment shrivelling, faint dry tendon creaks, body horror, close perspective, 1.6 seconds, no music, no voices | 2026-12-19 |
| `sfx/skin_wither2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | Dry old skin and sinew withering and drawing tight over bone, a papery leathery creaking and crackling like parchment shrivelling, faint dry tendon creaks, body horror, close perspective, 1.6 seconds, no music, no voices | 2026-12-19 |
| `sfx/phial_draw1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | A small glass phial drawn quickly out of heavy woollen cloth, a soft rustle of wool then thin glass clinking against a fingernail and a tiny slosh of liquid, close perspective, 0.7 seconds, no music, no voices | 2026-12-19 |
| `sfx/phial_draw2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | A small glass phial drawn quickly out of heavy woollen cloth, a soft rustle of wool then thin glass clinking against a fingernail and a tiny slosh of liquid, close perspective, 0.7 seconds, no music, no voices | 2026-12-19 |
| `sfx/spine_crack1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | A bent old spine cracking straight vertebra by vertebra, a quick run of sharp dry bone cracks and pops with a low gristly crunch, close perspective, 1 second, no music, no voices | 2026-12-19 |
| `sfx/spine_crack2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | A bent old spine cracking straight vertebra by vertebra, a quick run of sharp dry bone cracks and pops with a low gristly crunch, close perspective, 1 second, no music, no voices | 2026-12-19 |
| `sfx/serpent_hiss1.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 1 of 2 | A man hissing like a great serpent through bared teeth, a long vicious breathy hiss full of hatred, rising and sharp at its start then trailing off, wet at the edges, close perspective, 1.5 seconds, no music, no words | 2026-12-19 |
| `sfx/serpent_hiss2.mp3` | ElevenLabs sound effects (Eleven text to sound v3), take 2 of 2 | A man hissing like a great serpent through bared teeth, a long vicious breathy hiss full of hatred, rising and sharp at its start then trailing off, wet at the edges, close perspective, 1.5 seconds, no music, no words | 2026-12-19 |
| `sfx/gown_strain1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A heavy quilted dressing gown stretching and creaking over something swelling and shifting inside it, seams groaning and threads popping, muffled hard chitinous clicking and a faint insect buzzing from within, close perspective, 0.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/gown_strain2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A heavy quilted dressing gown stretching and creaking over something swelling and shifting inside it, seams groaning and threads popping, muffled hard chitinous clicking and a faint insect buzzing from within, close perspective, 0.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/gown_tear1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A thick dressing gown ripped open from within and a wax mask splitting off a face, heavy cloth tearing violently down its length with a dry waxy crack and a wet sucking pull, close perspective, 0.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/gown_tear2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A thick dressing gown ripped open from within and a wax mask splitting off a face, heavy cloth tearing violently down its length with a dry waxy crack and a wet sucking pull, close perspective, 0.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/chitin_unfold1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Large jointed crab-like limbs bursting out of a body and cracking straight, one pair after another, hard chitin shell snapping and creaking, wet cartilage pops and a slick slimy unfolding, creature body horror, close perspective, 1.2 seconds, no music, no voices | 2026-12-20 |
| `sfx/chitin_unfold2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Large jointed crab-like limbs bursting out of a body and cracking straight, one pair after another, hard chitin shell snapping and creaking, wet cartilage pops and a slick slimy unfolding, creature body horror, close perspective, 1.2 seconds, no music, no voices | 2026-12-20 |
| `sfx/wing_thump1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 (it came out as the heavy push of air alone, and is kept as that; the crack is `membrane_snap`) | Two huge wet leathery bat-like wings snapping open at once, a taut membrane crack like a sail filling with wind, a spray of fluid flung off, then one heavy wingbeat of air, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/wing_thump2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 (it came out as the heavy push of air alone, and is kept as that; the crack is `membrane_snap`) | Two huge wet leathery bat-like wings snapping open at once, a taut membrane crack like a sail filling with wind, a spray of fluid flung off, then one heavy wingbeat of air, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/membrane_snap1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 (a second prompt for the wings: the first gave no crack; trimmed to the crack) | A sharp loud crack of wet leather snapping taut, like a big canvas sail or a huge umbrella snapping open, bright and whip-like with a spray of droplets, then a quick whoosh of air from one wingbeat, crisp and close, 0.8 seconds, no low rumble, no music, no voices | 2026-12-20 |
| `sfx/membrane_snap2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 (a second prompt for the wings: the first gave no crack; trimmed to the crack) | A sharp loud crack of wet leather snapping taut, like a big canvas sail or a huge umbrella snapping open, bright and whip-like with a spray of droplets, then a quick whoosh of air from one wingbeat, crisp and close, 0.8 seconds, no low rumble, no music, no voices | 2026-12-20 |
| `sfx/buzz_cry1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A monstrous alien insect-crustacean cry, a harsh rising buzzing drone like a giant wasp imitating a voice, rasping and vibrating, menacing, with fast leathery wingbeats under it, 1.6 seconds, no music, no words | 2026-12-20 |
| `sfx/buzz_cry2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A monstrous alien insect-crustacean cry, a harsh rising buzzing drone like a giant wasp imitating a voice, rasping and vibrating, menacing, with fast leathery wingbeats under it, 1.6 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_draw1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A colossal alien creature drawing air in through many wet throats at once, a deep rising sucking inhalation with a hollow whistling undertone, swollen flesh sacs creaking and tightening, wet gurgling, the pressure building toward its end, large perspective, 1.2 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_draw2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A colossal alien creature drawing air in through many wet throats at once, a deep rising sucking inhalation with a hollow whistling undertone, swollen flesh sacs creaking and tightening, wet gurgling, the pressure building toward its end, large perspective, 1.2 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_split1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Thick rubbery alien flesh splitting open from within along a seam, a wet ragged tear with a pop of pressure, sticky strands pulling apart and a short gasp of air rushing out of the new opening, body horror, close perspective, 0.8 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_split2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Thick rubbery alien flesh splitting open from within along a seam, a wet ragged tear with a pop of pressure, sticky strands pulling apart and a short gasp of air rushing out of the new opening, body horror, close perspective, 0.8 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_tear1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.0 s), take 1 of 2 | A second, larger mouth ripping open in a swollen mass of flesh, a long wet tearing down its length, hard teeth clicking and grinding as the jaw unlocks, a hollow airy roar escaping from it, gory body horror, large perspective, no music, no words | 2026-12-20 |
| `sfx/polyp_tear2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.0 s), take 2 of 2 | A second, larger mouth ripping open in a swollen mass of flesh, a long wet tearing down its length, hard teeth clicking and grinding as the jaw unlocks, a hollow airy roar escaping from it, gory body horror, large perspective, no music, no words | 2026-12-20 |
| `sfx/polyp_gush1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Thick black blood gushing out of a fresh wound in a huge creature and splattering heavily on stone, a dense oily slosh and spatter with dripping after, visceral gore, close perspective, 1.2 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_gush2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Thick black blood gushing out of a fresh wound in a huge creature and splattering heavily on stone, a dense oily slosh and spatter with dripping after, visceral gore, close perspective, 1.2 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_lids1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Many wet eyelids peeling open at once across a mass of flesh, sticky membranes unsealing one after another with small slick pops and a soft squelch, body horror, close perspective, 1.0 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_lids2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Many wet eyelids peeling open at once across a mass of flesh, sticky membranes unsealing one after another with small slick pops and a soft squelch, body horror, close perspective, 1.0 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_chorus1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Several monstrous throats whistling together for the first time, shrill discordant piping whistles from different directions sliding in pitch against each other over a howling rush of wind, alien and unnatural, large echoing stone passage, 2.5 seconds, no music, no words | 2026-12-20 |
| `sfx/polyp_chorus2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Several monstrous throats whistling together for the first time, shrill discordant piping whistles from different directions sliding in pitch against each other over a howling rush of wind, alien and unnatural, large echoing stone passage, 2.5 seconds, no music, no words | 2026-12-20 |
| `sfx/scale_split1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | The thick armoured scaly hide of a colossal sea creature splitting open along its flank, hard wet scales cracking and popping apart in a quick run, then a deep wet tearing of flesh, creature body horror, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/scale_split2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | The thick armoured scaly hide of a colossal sea creature splitting open along its flank, hard wet scales cracking and popping apart in a quick run, then a deep wet tearing of flesh, creature body horror, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/ichor_gush1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Thick viscous ichor gushing out of a great wound in a heavy spurt and splattering down into shallow water, wet, glutinous and heavy, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/ichor_gush2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Thick viscous ichor gushing out of a great wound in a heavy spurt and splattering down into shallow water, wet, glutinous and heavy, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/deep_heave1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 (a second prompt for the surge: the first gave only bright water, kept as `water_cascade`) | A very deep, low-pitched booming surge as something colossal heaves up out of deep water in a flooded stone hall: a sub-bass rumble and a heavy slow whoosh of displaced water swelling up, then a great weight of water falling back down in a low roar, dark, huge and echoing, no bright splashing, 2 seconds, no music, no voices | 2026-12-20 |
| `sfx/deep_heave2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 (a second prompt for the surge: the first gave only bright water, kept as `water_cascade`) | A very deep, low-pitched booming surge as something colossal heaves up out of deep water in a flooded stone hall: a sub-bass rumble and a heavy slow whoosh of displaced water swelling up, then a great weight of water falling back down in a low roar, dark, huge and echoing, no bright splashing, 2 seconds, no music, no voices | 2026-12-20 |
| `sfx/water_cascade1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A colossal creature heaving itself up out of deep water inside a flooded stone temple, a huge slow surge and swell, then tons of water cascading and pouring off its body, deep, heavy and echoing, 1.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/water_cascade2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A colossal creature heaving itself up out of deep water inside a flooded stone temple, a huge slow surge and swell, then tons of water cascading and pouring off its body, deep, heavy and echoing, 1.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/fin_spines1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A long row of big bony fish fin spines snapping erect one after another down a giant creature's back, a fast rattling run of hard bone clacks like a huge fan flicked open, ending with a wet membrane stretched taut, close perspective, 1.2 seconds, no music, no voices | 2026-12-20 |
| `sfx/fin_spines2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A long row of big bony fish fin spines snapping erect one after another down a giant creature's back, a fast rattling run of hard bone clacks like a huge fan flicked open, ending with a wet membrane stretched taut, close perspective, 1.2 seconds, no music, no voices | 2026-12-20 |
| `sfx/gill_flare1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 (a second prompt for the gills: the first was cut off at its loudest) | A sudden wet fleshy rip at the very start as the huge gill slits of a giant fish creature tear open, then a short harsh hiss of water and air rushing out through wet gills that quickly dies away to silence, close perspective, 1.5 seconds, no music, no voices | 2026-12-20 |
| `sfx/gill_flare2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 (a second prompt for the gills: the first was cut off at its loudest) | A sudden wet fleshy rip at the very start as the huge gill slits of a giant fish creature tear open, then a short harsh hiss of water and air rushing out through wet gills that quickly dies away to silence, close perspective, 1.5 seconds, no music, no voices | 2026-12-20 |
| `sfx/measured_call1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | One slow measured booming call from a colossal deep-sea fish god, a vast low croaking bellow like a foghorn made of wet flesh, guttural and resonant with a watery gurgle in the throat, solemn and menacing, a single call, 1.2 seconds, no music, no words | 2026-12-20 |
| `sfx/measured_call2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | One slow measured booming call from a colossal deep-sea fish god, a vast low croaking bellow like a foghorn made of wet flesh, guttural and resonant with a watery gurgle in the throat, solemn and menacing, a single call, 1.2 seconds, no music, no words | 2026-12-20 |
| `sfx/sandstrain1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.1 s), take 1 of 2 | Deep underground stone grinding under immense pressure, dry sand hissing through widening cracks, rising tension, no music. | 2026-12-20 |
| `sfx/sandstrain2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.1 s), take 2 of 2 | Deep underground stone grinding under immense pressure, dry sand hissing through widening cracks, rising tension, no music. | 2026-12-20 |
| `sfx/hookclack1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 0.5 s, cut to 0.45 s), take 1 of 2 | Several rigid ivory hooks whip out of wet mouths and click together in quick uneven succession, close and sharp. | 2026-12-20 |
| `sfx/hookclack2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 0.5 s, cut to 0.45 s), take 2 of 2 | Several rigid ivory hooks whip out of wet mouths and click together in quick uneven succession, close and sharp. | 2026-12-20 |
| `sfx/pitbellow1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.4 s; played at 0.80 to 0.88 of its pitch), take 1 of 2 | A colossal throat bursts into a low wet bellow, several smaller rasps answering inside the roar, abrupt attack, no music. | 2026-12-20 |
| `sfx/pitbellow2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.4 s; played at 0.80 to 0.88 of its pitch), take 2 of 2 | A colossal throat bursts into a low wet bellow, several smaller rasps answering inside the roar, abrupt attack, no music. | 2026-12-20 |
| `sfx/sandshed1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.3 s), take 1 of 2 | A heavy sheet of dry desert sand pours off coarse fur, pebbles scatter across stone, fading granular hiss. | 2026-12-20 |
| `sfx/sandshed2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration set to 1.3 s), take 2 of 2 | A heavy sheet of dry desert sand pours off coarse fur, pebbles scatter across stone, fading granular hiss. | 2026-12-20 |
| `sfx/flesh_strain1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Thick wet hide and muscle stretching and straining over something large pushing out from inside a great sea creature's back, gristle creaking, sinews groaning, a muffled wet bubbling under the skin, body horror, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/flesh_strain2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Thick wet hide and muscle stretching and straining over something large pushing out from inside a great sea creature's back, gristle creaking, sinews groaning, a muffled wet bubbling under the skin, body horror, close perspective, 1 second, no music, no voices | 2026-12-20 |
| `sfx/flesh_tear1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A thick eel-like neck tearing out through the wet flesh of a huge sea creature's back, slimy hide ripping open with a sharp wet burst and a gush of thick fluid spattering into shallow water, visceral body horror, close perspective, 0.9 seconds, no music, no voices | 2026-12-20 |
| `sfx/flesh_tear2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A thick eel-like neck tearing out through the wet flesh of a huge sea creature's back, slimy hide ripping open with a sharp wet burst and a gush of thick fluid spattering into shallow water, visceral body horror, close perspective, 0.9 seconds, no music, no voices | 2026-12-20 |
| `sfx/neck_lash1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | A long heavy wet eel body whipping out through the air and lashing, a fast slick whoosh with a spray of slime and water flung off it, then a wet slap, close perspective, 0.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/neck_lash2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | A long heavy wet eel body whipping out through the air and lashing, a fast slick whoosh with a spray of slime and water flung off it, then a wet slap, close perspective, 0.8 seconds, no music, no voices | 2026-12-20 |
| `sfx/eel_hiss1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 1 of 2 | Four huge moray eels gaping and hissing together, a chorus of harsh wet rasping hisses and a gargling shriek from deep throats, rising fast and menacing, water dripping from their jaws, monstrous, 1.6 seconds, no music, no words | 2026-12-20 |
| `sfx/eel_hiss2.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5), take 2 of 2 | Four huge moray eels gaping and hissing together, a chorus of harsh wet rasping hisses and a gargling shriek from deep throats, rising fast and menacing, water dripping from their jaws, monstrous, 1.6 seconds, no music, no words | 2026-12-20 |
| `sfx/cane_strain1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.4), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A very old man bearing down hard on a knotted wooden cane, the dry wood creaking under his weight, his old joints popping, a thin strained wheeze through clenched teeth, close perspective, no music, no words | 2026-12-21 |
| `sfx/old_spine_crack1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.9), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | An old man's bent spine straightening, a run of dry vertebrae cracking and popping one after another, brittle and sharp, close perspective, no music, no voice | 2026-12-21 |
| `sfx/old_breath1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | An old man drawing a long, deep, rattling breath as he stands up tall, the chest filling, then a slow hoarse exhale, close perspective, no music, no words | 2026-12-21 |
| `sfx/cane_knock1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.6), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A heavy knotted wooden walking cane struck down once, hard, on old wooden floorboards, a sharp knock with a short hollow ring, indoors, no music | 2026-12-21 |
| `sfx/old_chuckle1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.4), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A very old man's low, dry, hoarse chuckle, quiet and menacing, through a long beard, close perspective, no music, no words | 2026-12-21 |
| `sfx/lilith_wing_rustle1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.9), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Huge leathery bat wings drawn in tight and folded hard against a body, a dry rustle and crackle of thin stretched skin, close perspective, no music, no voices | 2026-12-21 |
| `sfx/lilith_wing_creak1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.8), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | The bony joints of huge bat wings flexing open, dry cartilage and thin bones creaking and clicking one after another, close perspective, no music, no voices | 2026-12-21 |
| `sfx/lilith_unfurl1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Huge leathery demonic bat wings unfurling wide, the thin membrane sliding and stretching open with a deep rising whoosh of air, close perspective, no music, no voices | 2026-12-21 |
| `sfx/lilith_wing_snap1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.6), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | The leather membrane of a giant bat wing snapped taut all at once, one sharp heavy flap like a sail suddenly filling with wind, close perspective, no music, no voices | 2026-12-21 |
| `sfx/lilith_titter1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 2.4), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | An inhuman naked creature's long insane titter, high, breathy, giggling and gleeful, rising and falling, echoing in a stone cavern by dark water, no music, no words | 2026-12-21 |
| `sfx/shoggoth_gather1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A colossal mass of black protoplasm drawing in on itself, a deep wet heaving and sucking, thick viscous bubbles squelching and straining, cavernous, close perspective, no music, no voices | 2026-12-21 |
| `sfx/shoggoth_tekeli1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 2.4), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A sinister, wide-ranged musical piping cry repeated twice, three shrill flute-like whistling notes rising and falling, inhuman and mocking, echoing down a vast stone tunnel under the ice, no music, no words | 2026-12-21 |
| `sfx/shoggoth_erupt1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.4), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Dozens of wet blisters swelling and bursting one after another across a huge slimy living mass, thick gelatinous pops and squelches, close perspective, no music, no voices | 2026-12-21 |
| `sfx/shoggoth_tear1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.9), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Thick wet rubbery flesh tearing open into a gaping mouth, a ragged rip and a gush of thick black oily fluid, close perspective, no music, no voices | 2026-12-21 |
| `sfx/shoggoth_settle1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | An enormous heavy mass of black jelly slumping down and settling onto stone, a deep wet thud and a long viscous slither, cavernous, no music, no voices | 2026-12-21 |
| `sfx/ephraim_gasp1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.8), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A woman's sharp, choking gasp of shock, as if suddenly struck rigid, one ragged intake of breath, close perspective, a dry quiet room, no music | 2026-12-21 |
| `sfx/ephraim_exchange1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 2.0), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A woman's anguished cry that drops in pitch and roughens into an old man's low, harsh groan, as if another voice were taking over her throat, close perspective, a dry quiet room, no music | 2026-12-21 |
| `sfx/ephraim_creak1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.9), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Old stiff joints and a spine creaking and cracking as a body bends slowly into a stoop, dry bony clicks and a low creak of cartilage, close perspective, no music, no voices | 2026-12-21 |
| `sfx/ephraim_knuckle1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 0.6), take 2 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Knuckles and finger joints cracking as gnarled hands slowly clench into claws, a few sharp dry pops, close perspective, no music, no voices | 2026-12-21 |
| `sfx/ephraim_rasp1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | An old man's long, slow rasping breath drawn in and let out through clenched teeth, harsh, dry and menacing, close perspective, a dry quiet room, no music | 2026-12-21 |
| `sfx/munoz_pump1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 2.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | An old 1920s ammonia refrigeration pump in the next room knocks unevenly, sputters, labours and dies with a mechanical clunk and a long falling hiss of escaping gas, then silence. Muffled through a wall, dry, close. | 2026-12-21 |
| `sfx/munoz_cry1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.6), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A frail old man's choked, strangled cry of agony, wet and gurgling in the throat, cut off short, no breath behind it. Dry close recording, horror. | 2026-12-21 |
| `sfx/munoz_slacken1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 2.0), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Soft dead flesh slackening and sagging, a slow quiet wet squelch and creak of loosening skin, subtle, close, horror foley. | 2026-12-21 |
| `sfx/munoz_seep1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 2.2), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | Thick dark fluid seeping through cloth, a soft wet ooze and a few slow heavy drips falling onto a wooden floor, quiet, close, horror foley. | 2026-12-21 |
| `sfx/munoz_rattle1.mp3` | ElevenLabs sound effects (Eleven text to sound v3, prompt influence 0.5, duration_seconds 1.8), take 1 of 2, the one kept; trimmed, faded, peaked at -1.5 dBFS, mono 96 kbps | A dead old man's laboured rattle in the throat as he forces himself upright, a wet dry creak of the windpipe, strained and slow, close, horror. | 2026-12-21 |
