# Yog-Sothoth (`yog_sothoth`)

File: `/home/user/Seventy_Steps/src/data/motion/bosses/yog_sothoth.ts` (not committed). Filmed in five rounds and then the final films. His tests pass (12 of 12: bossMotion, bossWounds, bossSmooth, bossFeet, bossHands, bossGround, bossMade, bossTrails, bossAir, bossSole with `-t yog_sothoth`), as does `bossWounds -t "a way of its own"`. `tsc` finds nothing in his file. This report is also saved at `/tmp/claude-0/s/943920240105/scratchpad/reports/yog_sothoth.md`.

## What was wrong
- Standing, he was a heap of balls that drifted by its clip. The swells of 2 % could not be seen, and no globe ever broke or ran together with another.
- All his wounds were one small quiver: the whole body moved 2.7 to 5.0 pixels wherever he was struck, and no two parts could be told apart.
- Where his casts have a clip of one globe (ray, volley, globes), the rest of the mass did nothing.
- He arrived by standing there for six seconds. In stagger, parry and guard break the great globes moved a little apart and back.

## What he does now
- **Stands**: his upper half is wrung slowly round on the lower and back, and once a loop he bows over whoever stands before him. Between, one low globe comes apart into the small ones about it and is run together again, one shoulder empties into the other, the topmost bursts, or a swelling goes up through all of them. He also hangs clear of the floor, which his lowest globes rolled over.
- **Arrives**: all of him comes over, and a swelling runs up through him while he looms.
- **Speaks**: what he says goes up through him from globe to globe.
- **Casts**: every one has a wind-up and an after-swing of the mass, hushed about the blow. For the ray the others empty into the one in front. For the quarters he winds up and then hangs over the place. For the storm the light is run out of the lower ones into the crown.
- **Phase change**: he is wrung out into the ring, the ring is turned as a dial is, and he is wrung in again. At the second change one globe after another is gone and there again.
- **Stagger, guard break, parry**: three different falls of the upper half, with the globes shrinking from one another and running together.
- **Dies**: each globe fills before it goes out, and the rest lean over the gap.
- **Struck**: eight ways. The topmost bursts into beads. A shoulder runs over into the other and the top is turned the way the blow went. The greatest is pressed in and comes out over the rest. A low one shrinks and he goes down over that side. The one at the foot breaks into beads while the rest bow over it. In the midst all go dark and shrink. Small ones are popped and bud again. In his last phase the globe struck is gone, there, gone, and there.

## Thrown away
- Beads as large as the sum needs: too large and plainly faceted. None comes from a globe counted as larger than 1.9 m.
- Small ones beside a popped one doubling in size: now 0.7 more.
- Turning the whole of him for everything: it read as a statue tipped. Most of it now turns on `middle`, so the lower half stays.
- A shoulder wrung the same way round whichever side the blow came from. It gave larger numbers (globe_1 from the front 26.6 / 16.0 pixels, now 15.9 / 10.5), but from one side he turned into the blade. It now follows the blow.
- `borne.clear` 0.042: a low globe came within 0.9 % of his height of the ground, and bossAir wants 1.2 %. He hangs a little higher instead (lift 0.042, clear 0.048).

## Numbers (clips alone, then now)
| | goes % before | now |
|---|---|---|
| stand | 24.6 | 30.5 |
| ahead / aside / back | 28.1 / 24.8 / 26.7 | 28.7 / 25.1 / 27.4 |
| turn:own / dodge | 24.5 / 29.1 | 24.6 / 45.1 |
| speak | 30.6 | 35.4 |
| arrive | 24.2 | 34.9 |
| phase / phase@2 | 63.7 / 30.5 | 66.4 / 36.5 |
| stagger / guardBreak / parried | 18.1 / 24.6 / 22.1 | 20.5 / 28.3 / 25.6 |
| death | 21.5 | 22.2 |
| ray / gate+ / spheres | 35.1 / 73.9 / 34.8 | 36.0 / 74.5 / 34.4 |
| quarters / storm / keeper | 41.0 / 33.5 / 69.6 | 44.2 / 35.0 / 71.4 |
| volley / iris_sweep / globes | 23.1 / 44.6 / 40.5 | 24.8 / 48.1 / 41.7 |
| @2 starfall / maw+ | 70.7 / 94.3 | 72.0 / 96.8 |

Dead bones 1 to 3 % before, 0 to 1 % now. Snap 0 to 2, but for the dodge (5) and the gate (126 before and now: that is the leap itself).

Wounds from the front, in the game's pixels (the struck place soon / the whole body at most), with the file as it was and now:
| part | was | now |
|---|---|---|
| globe_0 | 12.5 / 3.6 | 44.3 / 21.7 |
| globe_1 | 12.5 / 4.4 | 15.9 / 10.5 |
| globe_2 | 9.0 / 3.2 | 20.5 / 12.7 |
| globe_3 | 9.7 / 3.8 | 26.1 / 19.0 |
| globe_4 | 13.1 / 4.4 | 18.6 / 19.0 |
| globe_5 | 11.5 / 3.0 | 33.5 / 23.7 |
| globe_6 | 10.9 / 3.2 | 12.7 / 9.0 |
| middle | 15.5 / 5.0 | 17.3 / 15.3 |
| small_a0 / small_b0 | 13.0 / 4.9, 12.4 / 4.2 | 22.6 / 15.4, 19.8 / 12.2 |
| small_a1 / small_b1 | 18.4 / 2.7, 13.3 / 4.5 | 31.8 / 10.1, 22.4 / 13.1 |
| small_a2 / small_b2 | 12.3 / 4.6, 10.0 / 3.4 | 12.7 / 14.6, 23.6 / 10.1 |
| small_a3 / small_b3 | 13.5 / 2.9, 12.3 / 3.7 | 17.5 / 9.4, 9.2 / 11.5 |

## What falls short
- In the last phase the engine fault below still shows at the start and end of most moves. It is the worst thing left on him, and his file cannot mend it.
- small_b3's own place moves less than it did (9.2 against 12.3), though the whole body moves three times as far.
- The wounds of the small ones about the shoulders, the sides and the foot look much alike from a distance. What tells them apart is which great globe fills.
- Walking and dodging hardly matter: he is `mobile: false`, so the fight only turns him. Turning (24.5 to 24.6) and walking changed very little.
- Under the floor: in speech one bead is 1.3 % under (6.1 % by the clips alone). In yog_maw_burst small_a2 is 17.3 % under at frame 4, while the small ones have no size to be seen. Both are the clips'.
- Not judged: the light in the globes (half of each stroke) is not drawn by the strips, and I did not run the game. Somebody should look at it there, above all the -0.85 in the `middle` wound.

## Engine
**In his last phase a globe swells to several times its size as a move begins or ends.** A hollow shell stands about the topmost globe at frames 3 to 14 of a move, and after it one globe covers most of him for about ten frames.
- To see it: `node tools/motion_strips.mjs /tmp/out.png yog_sothoth@2 react:parried blow:yog_ray blow:yog_starfall act:phase@2 --pair --was /tmp/claude-0/s/943920240105/scratchpad/film/yog_sothoth/was.ts --size 130 --per 24` (already filmed: `/tmp/claude-0/s/943920240105/scratchpad/film/yog_sothoth/shell.png`).
- The row with the file as it was shows it as much as now, so it is not the tuning. The clips alone have no shell, and after the parry only a slight, short swelling.
- Likely cause, from reading and not tried: in `/home/user/Seventy_Steps/src/render/models/life/blend.ts`, `take()` carries on the speed of a size (`sliding`, used for `pose.scl`) with no limit, while turns are held to `BLEND.past` by `time()`. In `idle@2` the globes and after-images go from whole to nothing in about five frames, so the speed carried on is very great.
- Likely mend: hold the sizes as the turns are held, or start them with no speed for globes.

## Row for docs/BOSS_MOTION.md
| Yog-Sothoth | a heap of balls that drifted, and one small quiver wherever it was struck | one globe comes apart into the small ones about it and is run together again, one shoulder empties into the other, his upper half is wrung slowly on the lower and bows over you | the topmost bursts and comes again; a shoulder runs over into the other and is turned the way the blow went; the greatest is pressed in and comes out over the rest; a low one shrinks and he goes down over it; the one at the foot breaks into small ones and runs together; small ones are gone and bud again; in his last phase the globe struck is not there any more, and then is |

## Films
In `/tmp/claude-0/s/943920240105/scratchpad/film/yog_sothoth/`: `final_life.png`, `final_acts.png`, `final_blows.png`, `final_blows_2.png`, `final_wounds.png`, `r5.png` (the shoulders from the front and from behind, with the view from above), `shell.png` (the engine fault).