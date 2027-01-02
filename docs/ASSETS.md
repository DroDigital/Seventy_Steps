# What may be an asset file

The rule CLAUDE.md held until 2026-12-04, whole, as it stands since 2026-12-12: what the game brings in as a file, each credited where it
lies.

Assets (2026-12-12, asked for: the rule 'no asset files' was taken out): a thing may be made in code or brought in as a file, whichever makes it best; what is brought in is credited with its licence where it lies, and nothing ships whose licence forbids it (the licence audits stay). What is in the game so far: the arenas' models (round 61, asked for: `src/data/models`, a few score CC0 pieces (fifty-one since round 72) of Kenney's kits baked by `tools/models/bake_models.py` into compact data, never loaded as files and credited in `src/data/models/CREDITS.md`; every other piece of an arena's set is built in code; round 76, asked for: the leaves of the arenas' gates, `src/data/models/gate*.ts`, cut from CC0 models of Poly Haven and Kenney and, for Yig's head, the Court's ring and the Threshold's temple front, three CC BY 4.0 models of Sketchfab, credited with their changes), the title theme (`public/music`), the realms' background music (`public/music/realms`: fifteen tracks made with Suno, `public/music/CREDITS.md`), the boss themes (`public/music/bosses`: forty-eight themes made with Suno, untouched MP3s, also in `public/music/CREDITS.md`), the recorded sounds (`public/audio`: CC0 recordings cut and treated for the game, each credited in its `CREDITS.md`; playtest round 6) and the voices (`public/voice`: one recording of each line the people and the horrors say, made with ElevenLabs' Eleven v4 from `data/speech*.ts`, `docs/VOICES.md`) and the people's bodies (`public/people`: the investigator's and the fourteen townspeople's, made with Tripo Studio and cut, painted and rigged by `tools/player/body` and `tools/people`; docs/PLAYER.md, docs/FIGURE_MODELS.md) and the investigator's clips (2026-12-22: keyed in code and made from CC0 performances, `tools/player/motion/CREDITS.md`, baked into `src/data/player` as a rotation for each joint on each frame) the flora library (round 125, asked for: every tree, conifer, growing bush and the undergrowth's saplings and young firs modelled in Blender by code, `tools/flora/`, their light baked, written into `src/data/flora` as numbers and read as a module, never loaded as files; every leaf is a card of the leaf atlas made in code, `render/textureFoliage.ts`) the quiet blows' mask atlas (round 90, asked for: `src/data/markAtlas.ts`, a 32 x 32 mask of coverage made by `tools/marks/bake_marks.py`, never loaded as a file) and the interface's typefaces (round 74 and 2026-12-24, asked for: `public/fonts`, Vollkorn for what is read, IM Fell English and EB Garamond to be chosen in its place and Seventy Titling for titles (all SIL OFL), Seventy Signs, the interface's marks drawn in code, and Special Elite (Apache 2.0, unused by any card since round 101), subset to what the game prints, with their licences and `public/fonts/CREDITS.md`; `ui/fonts` loads them before the game's module, `hudKit`'s `SERIF`, `DISPLAY`, `PERIOD` and `TYPEWRITER` name them with the system faces behind). And the adversaries' models (2026-11-29, asked for, docs/CREATURE_MODELS.md §4 and §5): a creature may be a skinned mesh on a skeleton with its textures and clips, made by code in `tools/creatures/` (Blender's `bpy` a tool only) from the tale's words, its painted frames and free sources of the web (CC0 or CC BY only, each recorded in `public/creatures/models/CREDITS.md`, raw downloads never committed), baked to one compact binary file a creature under `public/creatures/models`; the author approved every one of them on 2026-12-24, and the game draws them; `?models=off` draws the sprites instead. Since 2026-12-07 (asked for: "Try to use Tripo AI for them"), a creature's body may also be generated with Tripo AI on the author's account, from its tale's words only, then decimated, given a skeleton fitted to it, repainted and animated here; each is credited in `public/creatures/models/CREDITS.md` with its task ids (Father Dagon and Mother Hydra). Whether the author's Tripo plan grants commercial use is the author's to confirm before a release.

Since 2026-12-19 (asked for: a boss's change of phase with "specialized sound design"; docs/PHASE_CHANGES.md), a creature's own
sounds may also be sound effects made with the author's ElevenLabs connection where no CC0 recording gives them, kept in
`public/audio/sfx` and treated as the rest, each credited in `public/audio/CREDITS.md` with its prompt and date (Wilbur Whateley's
five; since 2026-12-24 the great bodies' weight and motion, seventy files of thirty-one kinds, docs/BOSS_WEIGHT.md). The plan they were
made on (Starter) grants commercial use; that it still does is the author's to confirm before a release.

Since 2026-12-29 (asked for: "the eye should actually be a tripo made eyeball model with one for each threshold") the four eyes of the HUD's dial are files
too, `public/eye/*.s7m`: made with Tripo Studio on the author's account from words alone, in the Studio's own pictures, made round and thinned by
`tools/eye/bake.py`. `tools/eye/sources.json` has each one's words, model and task. Their commercial use hangs on the same plan as the creatures' above.

Since 2026-12-31 (asked for: "Dramatically Improve the visuals of the things seen at the horizon and/in the water") the far land and the ships are files too, `public/far`: most of them
made in code by `tools/far`, and the ships and the greatest figures with Tripo Studio on the author's account from the tales' words alone, in the Studio's own pictures, thinned and given joints
here, some of them made over, most in Blender, and used again. `public/far/CREDITS.md` names each, `tools/far/sources.json` has the words. Their commercial use hangs on the same plan.

Since 2026-12-31 (asked for: "Utilize Tripo to replace all other fauna (e.g., birds and bats)") the world's small lives are files too, `public/creatures/life/*.s7m`: nine sculpts made with
Tripo Studio on the author's account from words alone, in the Studio's own pictures, jointed, moved and thinned by `tools/fauna/bake.py`, and the cat of the Cats of Ulthar beside them.
`tools/fauna/sources.json` has each one's model and task, docs/FAUNA_MODELS.md its words, `public/creatures/life/CREDITS.md` the credit. Their commercial use hangs on the same plan.

Since 2026-12-25 (asked for) every standard creature and small life has sounds of its own made the same way, in `public/audio/foes`, each credited in
`public/audio/foes/CREDITS.md` with its prompt and date.

Since 2026-12-28 (asked for: "significantly increase the sound design of all dungeons, boss rooms and arenas", and "you can of course use my elevenlabs connector") every
dungeon, boss hall and open arena has too, in `public/audio/places`, each credited in `public/audio/places/CREDITS.md` with its prompt and date (docs/PLACE_SOUND.md).

Since 2026-12-28 (asked for: "dramatically improve the model of the lantern", "you can websource a fitting one that is is touched up in code perfectly"; docs/LANTERN.md, "The body") the
lantern at the investigator's belt is a file of its own, `public/lantern/lantern.s7m`: Poly Haven's "Lantern 01" (CC0), rebuilt, painted and baked by `tools/lantern/build.py` and credited in
`public/lantern/CREDITS.md`. The source's files are fetched by the tool and never committed.

Since 2026-12-30 (asked for: "Give the journeys their own sound, using the ElevenLabs tools") the journeys between two places have theirs, made the same way: `public/audio/sfx/journey_*` (twenty-six) and
`amb/deep_water`, credited in `public/audio/CREDITS.md`; what was asked for, and which takes were kept, is in `tools/journey_sounds.mjs`. The same question of the plan stands for them.

Since 2026-12-31 (asked for: "Substitute all existing audio in code-generated sound effects with high-quality sfx produced via ElevenLabs") every effect that was made in code is a recording made the same way:
`public/audio/made`, 1,350 files, each credited in `public/audio/made/CREDITS.md` with its prompt and date (docs/SOUND.md). The same question of the plan stands for them.

Since 2026-12-25 the materials the opening and the endings are filmed in are pictures, `public/film/<name>.jpg` and `<name>.form.jpg` (its slopes and gloss). Most of them (since 2026-12-26) are photographed surfaces of Poly Haven's and one of ambientCG's (all CC0 1.0),
each named with who made it in `public/film/LICENSE-materials.txt` and converted by `tools/film/scans.py`; the others are drawn by `tools/film/materials.py` and `grain.py` from no source.

The things on the films' sets that were modelled from real ones (`public/film/props`; since 2026-12-26) are Poly Haven's too (CC0 1.0): `public/film/props/LICENSE-props.txt` names each. How people move in the films is in a small part how
people were recorded to (`public/film/motion.bin`): the CMU Graphics Lab Motion Capture Database, free for research and commercial use, its notice in `public/film/LICENSE-motion.txt`.

What is heard in each scene of the films (`public/audio/film/<scene>.mp3`; since 2026-12-26) is mixed by `tools/film/sound` out of recordings from Freesound, all CC0, the game's own sounds and, since 2027-01-01, sounds made with ElevenLabs on the author's own account
(the ones that are heard are kept in `tools/film/sound/eleven`, which does not ship): `public/audio/film/CREDITS.md` names each, those in a table of their own with the words they were asked for with. The fall of their cloth (`public/film/laid`; since 2026-12-27) is worked out by `tools/film_lay.mjs`, from no source. The films' people wear the pictures Tripo Studio made with
their bodies, on the author's account (`public/film/people/CREDITS.md`; since 2027-01-02). The investigator's finer page is made from the game's own by `tools/film/people.py` with Real-ESRGAN (BSD 3-Clause, © 2021 Xintao Wang), of which nothing ships.

The hands everyone in the films has (since 2026-12-26: `public/film/hand.*`, bare, and `glove.*`, the investigator's) are made by `tools/film/hand.py` from the "generic hand" of the WebXR Input Profiles
(`tools/film/hand/generic-hand-right.glb`; MIT, © 2019 Amazon), bent to a natural rest and painted here. Its licence ships beside them, in the demo as well: `public/film/LICENSE-hand.txt`.
