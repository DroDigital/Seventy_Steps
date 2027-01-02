# z_d: the lights of the eyes
- tools here: eyes.mjs (the game's own litEyesOf on the worn models -> eyes.json), lights.py / zoom.py / hit.py (unlit, lights as rings), eyes_ab.mjs (eye_shots with a patched line of EYE_LIGHTS in the second row), run.sh
- unlit: at fault: serpent_man (2.5 cm under), the_hound (left hangs 3.4 cm before the socket), the_outsider (1.5 cm over the orbs), mother_hydra (right hangs 41 cm before, 12 cm aside), deep_one (4 cm over the pupil), serpent_man_eldritch (1 cm off the pupil), dunwich_horror (10 cm before), ghast (light wider than the eye's opening)
- candidates in patch1.json; being photographed
- 09:45 src/data/eyeLights.ts edited: places for the_hound, deep_one, mother_hydra, the_outsider, serpent_man#eldritch, dunwich_horror; serpent_man's places taken out. (Another hand had set right the Hound's quotation at 09:14: kept.) NOT yet seen in the game, test_copy not yet changed.
--- leader, 09:49: three browsers were too many for the memory: pictures died with "Target crashed" / "code 1". Two again. If your log says so or a picture is missing, run the same command once more.
- 09:58 tests/eyeLights.test.ts passes (71). eye_shots' open world crashes for memory; photographing with arena_eyes.mjs (arena, top row old line, lower row new line)
- 11:30 a1 seen in the arena: serpent_man, serpent_man#eldritch, ghast (size .022 -> .015, power 1.1) better; the_hound, deep_one a shade better; the_outsider no light visible either way
- 11:35 eyeLights.ts copied to test_copy (11:34:43). a1/a2/a3 looked at: all others right. Last run from the file itself: f1, f2
- 12:35 last run from the file itself seen (f1, f2): all sit right. Lane done.
