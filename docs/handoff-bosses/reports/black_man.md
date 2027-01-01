# black_man: tuned and filmed, tests pass

File: `/home/user/Seventy_Steps/src/data/motion/bosses/black_man.ts`. I did not commit it; the autosave took it up in 9367f393.

**Checks**
- The eight named test files pass with `-t "black_man|of its own"`: 14 tests, including the one that wants each body's answer to be its own.
- `tsc` shows nothing in `motion/bosses`.
- I have not run `npm run check`, and I have not seen him in the running game (its light, lens and effects).

**Films, each looked at**, in `/tmp/claude-0/s/943920240105/scratchpad/film/black_man/`: `final_life.png`, `final_acts.png`, `final_blows.png`, `final_wounds.png`. The numbers are in `final.txt`. The version before any tuning is `was/black_man.ts`, for `--was`. He has no `speak` clip, so there is no speech row ("The man did not speak").

## What was wrong
- **Waiting and dying:** he was one picture for 12 seconds, and one picture through his death (100 % still).
- **Regard and door:** the clips are 100 % still. The first sketch lent him the common man's stare and drawing-in, so he put a foot out and a knee bulged through the robe. That undid the stillness.
- **Pointing (phase, arrival):** an arm went up on a statue.
- **Choke, seize, strike, stride, stagger:** on the way up and down his clips set his hands on his hips.
- **Wounds:** every part was answered nearly alike, by 1.0 to 2.5 pixels of the whole body. Thigh, shin and foot were the same.

## What he does now
- **Waits:** nothing moves but his face. It is laid over 14 degrees for about three seconds of his six-second loop, then is upright again. The habits come only as he goes: the face laid over; the face turned to someone who is not there; the right hand held low, to "a dark open doorway on the right".
- **Regard:** he comes over toward you in one straight line from the heels, both feet planted, past where a man would have to step.
- **Door:** he goes through it shoulder first and comes out of it with the other shoulder first.
- **Draw:** he points, comes round slowly behind the arm, and takes no step.
- **Choke, seize:** his hands hang until they rise. He looks at what he holds with his head laid over, one way in the choke and the other in the seize, and lets go one hand after the other.
- **Strike, stride:** the idle arm hangs. In the stride he is over ahead of his feet before the first has gone out.
- **Arrival, phase, death:** he bends to the page, then goes with the hand to the book. At the phase he comes round after his arm, the face last. Dying, he holds out an open hand for the name.
- **Struck:** each part stays where the blade put it, he looks at it, and then he is set right.
  - Head: knocked round too far, and left there.
  - Jaw: laid over on his shoulder.
  - Breast or back: put over from the heels like a plank.
  - Hips: folded in the middle, arms hanging; from behind, bent backward.
  - Upper arm: the shoulder and arm left behind him, his face still on you.
  - Forearm: flung out, and hangs in the air.
  - Hand: brought up, turned over and looked at.
  - Thigh: stands crooked on that hip.
  - Shin: hangs over ahead of it (back from it, if struck from behind).
  - Foot: goes over on that side like a thing with the wedge knocked out.

## Tried and thrown away
- **A foot put out in the regard and the draw** (the kind's own): it poked the robe. `casts.step: 0` now.
- **A smaller lean in the regard:** it did not read.
- **The foot's answer leaning away from the struck side:** from the player's side it was the same picture as the shin, and physically the wrong way.
- **A 17-degree shoulder for the upper arm:** hardly seen from the front. It is 24 now, with the head held back on you.
- **A 10-degree tilt in the wait:** not seen at 640x360.

## Numbers
"Was" is the version before any tuning (6645db19).

| | was | now |
|---|---|---|
| wait: head | 0.6 % | 2.2 % (body still 100 %, on purpose) |
| regard: goes / worst snap | 8.8 % / 9 (knee) | 7.2 % / 4 |
| death: goes / dead bones | 0.2 % / 96 % | 3.3 % / 60 % |

For these I have only the clip alone, not the first sketch:

| | clip alone | now |
|---|---|---|
| draw: goes / dead bones | 5.5 % / 76 % | 9.3 % / 7 % |
| door: goes / dead bones | 0.1 % / 96 % | 9.5 % / 7 % |
| phase: dead bones | 87 % | 7 % |
| arrival: dead bones | 38 % | 2 % |
| stride: goes / feet slid | 13.8 % / 0.44 m | 21.4 % / 0.03 m |

Light blows from the front, in the game's pixels, the whole body at most:

| part | was | now |
|---|---|---|
| head | 2.2 | 4.1 |
| breast | 2.5 | 8.7 |
| hips | 1.9 | 5.7 |
| upper arm | 1.9 | 3.0 |
| forearm | 1.7 | 5.0 |
| hand | 1.6 | 3.9 |
| thigh | 1.2 | 5.9 |
| shin | 1.2 | 5.5 |
| foot | 1.0 | 8.8 |

In every wound filmed the feet slide 0.02 m or less, and no joint snaps more than 6 degrees in a frame.

## Still short
- **End of the draw (frames 76 to 84):** his left hand still goes to his hip. That is the clip, inside the frames where strokes are hushed; only the clip could mend it.
- **Upper arm struck from straight ahead:** still the quietest answer from the player's side (3 pixels).
- **A foot struck as he walks:** he goes down into a deep lunge for a few frames. It reads as a stumble, not a fault.

## Engine
- **A loop's `adds` come on at their steepest when an act ends** (`layLoops` in `src/render/models/life/loops.ts`, the first-order `near(LOOPS.over …)`). As the arrival hands over to the wait, his head starts at 5 degrees in one frame and is over in about eight. It is soft enough here, but a larger loop stroke on another body would show it. An eased start would mend it. To see it: `node tools/motion_strips.mjs <out.png> black_man "act:arrive#404-428" --per 13 --view front --measure` (snap 5 head@420).
- **The door's snap of 134 at frame 27** is him being put elsewhere, not a fault.
- **Nyarlathotep's hem hands:** I read the two sibling files for the shared manner, but did not look into that fault or change them.

## Row for docs/BOSS_MOTION.md
| The Black Man | still on purpose; his walk was a post on legs, an arm went up on a statue, and his hands were set on his hips between blows | stands as no living man does: his face is laid over, held and set upright; he leans at you from the heels past where a man must step, and never puts a foot out | no cry, no hand to the place: what was struck stays where the blade put it, as a lay figure's does (over like a plank, folded at the hips, an arm left in the air, crooked on one leg); his face comes round to look at it, and only then is it set right |
