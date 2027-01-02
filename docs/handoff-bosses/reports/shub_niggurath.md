# shub_niggurath (src/data/motion/bosses/shub_niggurath.ts)

State: finished, whole, on disk. The eight test files of the brief, and bossSole and bossAir, run with -t "shub_niggurath": 18 passed, 0 failed. bossWounds "in a way of its own" (all bodies): passed. tsc: nothing in motion/bosses. Only this one file was changed.
"Was" below is the version before any tuning (6645db19), not the bare clips.

## What was wrong
- Side and back mouths opened their jaws about the body's x axis, so they were wrung sideways. The swelling lobes swallowed the mouths.
- She hardly moved between blows: a small breath, no boiling, no chewing, no young turning over. Phase 2 stood exactly as phase 1.
- Wounds were nearly one answer: the whole body went 6 to 9 px for every part of the trunk, and the legs and hooves could not be told apart (14 to 15 px). A hoof snapped (21 to 25) in the trunk wounds.
- Stagger was a shiver. In death the lobes stayed full and the horns stood.

## What it does now
- Stand: one mouth bleats and another answers further round, one chews, a boil goes up through the lobes and out at the top, the young turn over in the belly, a rope feels about. From phase 1 on the mouths open and nothing is heard, the young are never quiet, and she breathes deeper and quicker.
- Jaws, lips and muzzles open the way each mouth looks; the muzzle bows down to the player, so the throat is seen. Mouths ride on their lobes.
- Every blow and act has a wind-up and an after-motion of its own (rears before the stampede, runs on over her legs after it; bears down to give birth; sets herself over the roots; all mouths stop one by one in the phase change, then the thousand turn over). Strike frames are untouched.
- Wounds: cloud boils up from under the place; vapour shuts behind the blade; horns are torn aside as smoke; mouths cry out on that side first and the rest take it up; belly swings away and she is heaved off it; womb: she goes down over it and the ropes close; ropes writhe; roots knock together; leg: the leg gives and she sinks to that side; hoof: she comes down hard on all the others, the crown jumps, and it boils up through her.
- Death: lobes empty one after another, the horns lie down.

## Tried and thrown away
- Horn streams of 9 degrees a joint (flopped through the crown), a stagger to and fro (too quick for 18 m), muzzle lifted in a cry (hid the throat), larger root splays (through leg_1), carriage chest/list 3 and sway .016 (bossGround: rope bent 63, limit 62).
- The ropes' spring taken out. It looked like a cure (snaps 183 to 27), but the ropes then stood out like spokes and were swept round in a turn: they slid at .374 heights/s against .188, as if the ground held nothing (.351). bossTrails caught it. Weaker, slower and upper-links-only springs: each either failed bossGround or bossTrails or still threw the ropes. The spring is as it was.
- A struck hoof throwing the whole trunk up, and a struck mouth turning `mid` by 9 degrees: both my own, and both threw the ropes (snap up to 227 and 163), because the ropes hang from `mid`. Moved to the crown and the belly.

## Numbers, was -> now
Row: goes % | dead bones % | worst snap
- stand 11.8 -> 14.4 | 4 -> 1 | 7 -> 8
- ahead 9.7 -> 11.7, back 9.3 -> 11.8, aside 10.0 -> 12.0 | 0 | 6-7 -> 7-8
- turn:own 19.8 -> 20.1 | 0 | 157 -> 183 (rope); turn:-90 24.2 -> 24.3 | 236 -> 202; turn:90 20.9 -> 21.2 | 160 -> 175
- dodge 12.4 -> 12.5 | 0 | 44 -> 33
- speak 7.5 -> 9.0 | 6 -> 4 | 10 -> 10
- arrive 31.3 -> 36.9 | 0 | 40 -> 37
- phase 17.2 -> 19.8 | 0 | 27 -> 27
- stagger 9.6 -> 11.7 | 5 -> 3 | 20 -> 20
- death 25.5 -> 27.7 | 0 | 66 -> 44
- ropes 59.6 -> 60.7 | 2 | 74 -> 64
- stampede 29.0 -> 32.6 | 0 | 40 -> 41
- birth 14.3 -> 16.7 | 1 | 43 -> 43
- summon 14.7 -> 21.0 | 3 -> 0 | 40 -> 46
- roots 16.6 -> 18.4 | 2 -> 1 | 30 -> 30
- musk 14.4 -> 15.8 | 1 | 23 -> 22
- hoof 24.1 -> 26.8 | 1 | 42 -> 42
- bleat 13.8 -> 14.1 | 6 -> 3 | 15 -> 29 (chin2, a beard shaking)
- young 11.9 -> 13.6 | 2 -> 1 | 23 -> 21
- womb 13.3 -> 13.0 | 1 | 13 -> 14
- womb_burst 16.4 -> 17.1 | 0 | 18 -> 18

Wounds, heavy: struck place px / whole body px at most / worst snap
- cloud front 21.6/8.8/25 -> 25.5/13.8/7; back 22.4/10.0/24 -> 41.9/13.7/7
- vapour 17.4/8.9/25 -> 3.8/3.6/7 (meant: nothing is there to hit)
- horns 11.9/5.8/21 -> 36.4/3.4/7
- mouths 26.5/8.3/21 -> 15.7/11.7/12
- belly 18.8/6.2/25 -> 10.5/12.1/17
- womb 22.1/5.7/25 -> 22.5/22.9/8
- ropes 23.9/6.9/10 -> 31.9/10.9/9
- roots 22.6/7.5/9 -> 23.2/7.4/10
- leg_1 front 24.3/14.6/9 -> 51.7/25.6/36; leg_3 left 17.9/15.0/13 -> 51.7/27.4/29; leg_5 back 10.9/14.4/7 -> 41.9/23.9/7
- hoof_1 front 15.6/14.4/9 -> 17.1/24.6/53; hoof_7 right 18.7/15.0/7 -> 18.5/24.7/48; hoof_6 back 25.7/15.1/7 -> 25.6/23.4/9

## What still falls short
- In a turn a rope's end is still thrown round in one frame (below). It was so before, and is a little worse in two of the three turns.
- Leg and hoof wounds cost some rope snap (up to 53; 7 to 13 before). In the films I see the rope move with her, not jump.
- Vapour, mouths and belly show less at the struck place than they did (17.4 -> 3.8, 26.5 -> 15.7, 18.8 -> 10.5 px). Vapour on purpose; mouths because I cut their turn to stop the ropes being thrown; belly because the bag hangs behind leg_1 and the ropes from the front. In mouths and belly the whole body goes further instead.
- At its height the boil tips the horns far over (stand, about frame 780: one horn nearly upright). I left it: it reads as smoke, but a judge may find it much.
- Judged from film strips only: not in the running game, not at speed, and no frame cost was measured.

## Engine faults
1. Ropes' ends thrown round as she turns on the spot: rope0_11@58 183, rope3_11@51 202, rope0_11@53 175. `node tools/motion_strips.mjs - shub_niggurath turn:own turn:-90 turn:90 --measure`; to see it: `node tools/motion_strips.mjs <out.png> shub_niggurath "turn:own#52-63" --fit rope0_ --size 300 --per 8 --view near,top`. For whoever mends the slide: every spring I tried with which the ground holds the ropes (slide .17 to .24 heights/s) threw an end by 130 or more in at least two of the three turns, and without hold there was no throw. So it seems to come from the hold folding the rope to its limit (src/render/models/dragged.ts, `DRAGS.folds`) and letting it over. That is my reading, not proved: I changed no engine code.
2. Hooves set down at about 40 in steps, was and now: hoof_3@20 in shub_birth 43, hoof_4@18 in shub_hoof 42. `node tools/motion_strips.mjs - shub_niggurath blow:shub_birth blow:shub_hoof --measure`
3. Death: chin1@91 4.7 % under the floor (5.0 before tuning, 4.9 in the bare clip). `node tools/motion_strips.mjs - shub_niggurath death --measure`

## Row for docs/BOSS_MOTION.md
| Shub-Niggurath | subtle everywhere; side mouths wrung open, every wound in the trunk the same | a thunderhead that boils from below upward over eight goat's legs; one mouth bleats and another answers, one chews, the young turn over in her; when the cloud has come down the mouths open and nothing is heard | the cloud boils up from under the blade, the horns are torn aside as smoke; a leg gives and she sinks on it; a struck hoof brings her down hard on all the others and rings out at the crown; struck in the womb she goes down over it and her ropes close |

## Films (/tmp/claude-0/s/943920240105/scratchpad/film/shub_niggurath/), all made from the finished file and looked at
final_life.png, final_acts.png, final_blows.png, final_blows2.png (shub_hoof, shub_roots, and the phase 2 blows), final_wounds.png, final_wounds_behind.png

## To know
- While I tried things, other versions of the file lay in its place for some seconds at a time, so an autosave commit in between may hold one. The last one on disk is right (same as film/shub_niggurath/mine.ts).
- An untracked `.vitest/` lies in the repository. Its contents are a JSON report of a test run I did not make, so I left it.
