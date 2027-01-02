# col_fair_play (hostile tester of BOSS_SOLID) started 2027-01-02 00:05
scripts: col/fair_play/. Read: BOSS_SOLID.md, solid.ts, solidPose.ts, solidTuning.ts, solidMeasure.ts.
Ideas to test: dodge-mash in a pocket resets h.pressed (press() wants move===null) => trapped while mashing; riposte reach vs skin; grabs; real halls + walls; mounts; coop; death bodies; NG+; phases.
- lib.ts esc.ts (fights with breaks for freedom: walk/roll/sprint) both.sh <script> <tag>: running esc.* over both trees
- placelib.ts: enter(fog) = real world fights via createWorldGame+passFog (51 fogs; works headless). wall.ts = cornered in the real places. sum.py <tag> compares trees.
- mounts: moot in boss fights (mountGroundAllowed refuses while engagedFights; BossEngaged dismounts).
- open-field escapes (esc) first 5 bosses: no traps.
- esc (ss_e1, 47/54): nobody held > 360 frames; outliers are knock-downs and rolling head-on into a colossus's foot (cthulhu f1857: 90 frames rolling on the spot, thick part). Was no trap: turn aside and he is out.
- rip.ts = riposte after a stance break (queued), pocket.ts = pockets (queued), jit.ts = shaking when pressed into the skin
- esc done on both trees (sum.py esc). dodge.ts (every blow rolled from 8 ways x 3 moments; d1/d0.jsonl: yig, outsider same as before) queued; jit.ts queued. queue.sh runs: pocket, rip, wall, dodge, jit -> *.done
- FOUND jit: pressed into a wedge of its parts he shivers: ~2 cm every frame, to and fro, for as long as he presses (hastur 1-3 of 16 sides, yig, azathoth): j0.jsonl
- FOUND (pocket.ts, hastur): in the hollow of his skirts (area .2-2.2 m2, d 0-.4 from his middle) whoever MASHES THE DODGE never gets out (420 frames = the cap), walking 54-73 frames, sprint 16-29. Cause: press() (solid.ts) sets h.pressed = 0 whenever actor.move !== null, so each roll restarts the 36 frames. Now checking how one gets in there in a live fight (rollin.ts).
- edges.ts: no boss arena has a fatal drop or void he could be pushed into (only curwen_pit_thing's own pit, not a solid boss). HELD.
- pocket (static pose): cthulhu (feelers .9, fall .9, stagger .9), hastur: roll-mash never out (420), walk 70-250. Poses are short in play: live numbers from esc / rollin / wall / gate count.
- rollin.ts hastur live: roll-mash up to 113 frames to get out of his hem after rolling through, walking 5-11.
- TO TEST: coop downed companion under the body (revive reach), fightActions reach vs body, pulls ending inside, teleports onto him, NG+ sizes, models=off, late/shed model, Dagon+Hydra.
- FOUND (acts.ts): the builders' measure takes its blows from brain.def.attacks (solidMeasure.ts actsOf; also tests/bossSolid.test.ts): 133 blows that only the later phases' scripts name (every vortex, yig_slither, dunwich_rush, cthulhu_wings/rise, hastur_stride ...) were NEVER measured or tested. My scripts now take the union (lib allActs).
