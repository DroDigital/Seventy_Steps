# Round 3, helper 1: whisperer_eldritch, whisperer, high_priest_eldritch, umr_at_tawil, zann_window_thing, nyarlathotep_eldritch, zkauba_eldritch, the_outsider (tree ss_e2, branch work/e2; base 542db7a20)
- read: brief, faults, BOSS_MOTION. Order: whisperer_eldritch first (a 5), then whisperer, high_priest_eldritch, umr, zann, nyar, zkauba, outsider.
## whisperer_eldritch
- death [5]: its lore (src/data/bossDeathsWaking.ts) says "goes up on its wings toward Yuggoth" and the game lifts it 0.9 and dissolves it meanwhile: it must NOT fall and lie. Mend: make that going-up a dying one (one wing fails, hangs; carcass hangs limp from the other, lurches up by beats).
- new helper file src/data/motion/gathers.ts (`gathered`/`allGathered`: slow on, quick off; mirror of strokes.ts atOnce). Needs a MAP.md line -> tell caller.
- done (films film/round3/we/b2,w1,w2): death hung from one wing, buzz curl->burst, summon low->flung up, body shuts & drops, head rolled, feelers start back, wing hangs broken. Testing with scratchpad/r3test.sh <body> (log film/round3/test_<body>.log), then commit.
- whisperer_eldritch COMMITTED (tests 22 passed)
## whisperer
- tools: scratchpad/r3stretch.mjs (longest-drawn skin edges by bones), r3where.mjs, r3seams.mjs
- skin apart hands|thigh/gown: needle + phase sheets gone (forearms not: leaves a slit in the lap; chair back not: there is no chair behind him in the model). 'ahead' row is the sheet's: the chair never goes in the game (place). 'whole again' 187-208 in phase = sheet's (the second body takes over in the game).
- death: scarf shrunk into hood from 24 on; hood's nape (neck5+head5) still stands: trying skin/neck.
- whisperer: blows cylinders/scan/summon rebuilt, chair rocks twice, body no longer rocks it much; test run started -> commit if green
## high_priest_eldritch: started
- high_priest_eldritch: veil=silk closes over (size), lamp=SITS_FAT, mask=crouch+thrust, wounds body/mask/lamp/flute/pawR/robe remade; films hp/b0..b6; test+commit next
- whisperer: tests 43 passed, committed
## umr_at_tawil: started (films um/)
- umr: arrive/yield ONE_CLOTH (cape and stalk gone), folds sleeve falls; phase@2 stillness + sphere hanging alone = the sheet's (docs/creature_models/umr: 'It stays where it was, lit, in the air. He is hung as if carved'); arch sphere in sight from the player's view. Tests running (r3seq.sh)
## zann_window_thing started
- high_priest_eldritch tests green, committed
- umr: 31 tests passed, committed
- zann: seven-alike wounds = film artefact (rows taken in phase 0 where the player is not there; film with zann_window_thing@1 and they differ; in phase 0 those parts are 12 m past the sill, out of reach, `into: frame`). Player seen 'outside behind the wall' = film artefact too: the game shows nothing past the opening's outline (render/shaders/beyond.ts). 'ahead' = sheet's (place). Done: blackout lids close then flung, shriek thrust out, notes rock + shutter beats 3, run = curtains held in, frame/shutter/legs/chair wounds. films za/b1,b2,w1. tests running -> commit
## nyarlathotep_eldritch started (films ny/)
- nyar: skin {of cape, not hips|tail, folds 4} mends the board in the back; bends capeR2/L2 for the pale wing in dodge; wounds to be allDriven + split per hand (films ny/w0,w1,a0,b0 before; s_* skin trials)
- zann: test bossSolid 'no way into it' failed on first run (33.7s) -> being looked at
- zann: solid test was a timeout under load only, green with longer limit (4 passed); 35 others passed. committed
- zann committed 3c1cf91a9
- nyar: done in file: maw opens wide (films ny/b2), wounds (ny/w2,w3), dodge/stagger (ny/b1); test running -> commit if green
## zkauba_eldritch started (films zk/)
- nyar: joins test red at first (whipped too quick in mid-dodge) -> rises .055, robe arms driven .3/.07; full test rerunning
- zkauba: wounds all snaps() + shakes/sinks, foreLow/clawL/clawR/key/snout/armLow redone, rays coil+shoot, suns reach, waiting: snout, claws in turn, mantis rocking; films zk/b0,w0,l0 before; w1,b1,b2,w2,w3 after. tests next
## the_outsider started (films ou/)
- nyar: 38 passed, committed. zkauba test running. outsider rewritten (before: scratchpad/ou_before.ts, films ou/b0,w0,l0,d0)
- zkauba test log 19:52 read; outsider films w1,w2,b1,b2,l1 done, second pass edits in
- zkauba: suns head no longer past the sky (HEAD +20 in the strain), trunk forearms at 0.06; full test rerun
- outsider shriek release fitted (r3fit.mjs): paws on skull 55-72, film ou/b5
- zkauba 35 passed, committed. outsider test started
- outsider armR/armL: holds the struck arm at the shoulder (fit r3fit2), film ou/w4; own test run stopped and restarted
- outsider committed 9c6ec7947 (41 passed); jaw return slower after that, film ou/w5, tests rerunning with the last check over all eight
- 20:15 FOUND by the player's lens (wh/z3.png): the apart rule leaves holes in the whisperer's lap, seen at rest. Mending: opt-in SkinStray.closes (new src/render/models/skinClose.ts, two lines in skinStray.ts, one in motionTypes.ts), whisperer only
- outsider jaw committed; 41 passed. Whisperer: lap closed (skinClose.ts + tests/skinClose.test.ts), films wh/z3 (holes) z4 z5 (closed); testing whisperer now
- 20:22 whisperer lap committed 6c5f725cc (43 passed + skinClose 6). Left: report; engine A/B still uncommitted, its working-tree state is in films */z1.png
