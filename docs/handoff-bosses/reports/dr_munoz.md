# dr_munoz (Dr Muñoz, "Cool Air")

Tuned in `/home/user/Seventy_Steps/src/data/motion/bosses/dr_munoz.ts`; no other file of the repository was touched by me. Not committed by me (the last edits are still uncommitted; earlier ones went in with the autosaves). Judged on films from the strip tool only. I have not seen him in the running game.

## What was wrong
- He stood with arms hanging at his sides and did nothing but lift a hand to his glasses. His old habits were scaled down so far that they could not be seen. It read as a missing animation, not as a cold man.
- Nothing told the cold, courteous doctor of the first phase from the thawing one of the second.
- All wounds looked alike: the legs' answers were identical, and the body moved 1.3 to 4 pixels for a plain blow.
- Ammonia: dead for the first 35 frames, then the common squat of a cast, which is not his. Thaw: frozen for 40 frames.
- The notes in the file still spoke of a canister that he no longer carries.

## What he does now
- **First phase: cold, exact, upright.** His hands are folded before him, two fingers of the left on his right wrist, feeling for a pulse that is not there. He keeps them so standing, walking, stepping aside and hurrying: only his feet hurry. He settles his glasses with the left hand still in its place. Habits: he stills a shaking hand, listens for the pump, inclines himself.
- **Second phase: thawed.** The fold is gone for good and the arms hang. He comes down on the right leg as if it were not there and the head goes after it. An arm drops dead and is fetched up, the head sinks aside and is jerked straight, a spasm goes through him.
- **Acts.** He bows lower on arriving, and the hand he offers shakes before he puts it away. At the change of phase he hears the pump stop, is taken by a spasm, sags, and gets up piece by piece. Dying, he looks at you once more from his knees.
- **Blows.** Strike frames are where the clips have them. Ammonia has its own cast pose: upright, head turned to the pipe, hands low and open, then put back from it. Thaw: he shrinks into his coat, and stands up in it as the cold reaches him. After the palm to your chest he lays his ear to it and shakes his head.
- **Wounds, first phase.** What is struck stays as the blow left it and is set right with care: the head put upright by hand, the jaw pushed to, an ear to his own breast, folded at the hips like a rule, the shoulder put back in, the forearm held out and looked at, the shaking hand held still, the leg a post, the knee locked again, the foot set straight.
- **Wounds, second phase.** Nothing holds: the head rolls round on his breast, the breast goes in, he sinks on his hips, the arm swings half off, the forearm hangs the wrong way, the leg folds under him.

## Tried and thrown away
- Undoing the fold during the arrival: it threw the left arm out, and that act has no fold under it anyway.
- Wounds with more throw in the first phase (`give` 1.25 and 1.15): the palm came to his breast 54 and 52 degrees off; the test wants under 50. Back to 1.
- A deeper dip on the right leg in the second phase's walk: walking backwards, the left foot flipped 40 degrees in one frame. Now shallower and later; worst step 9 degrees.
- The first phase's wind-up of the touch used in the second as well: the raised hand went behind his head at frames 18 to 24, where the player needs to see it. The second phase has its own, with the forearm held out. My first try at that had the wrong sign and made it worse.
- Deep nods in the wounds: they hid his face. Halved, or turned into tilts.

## Numbers
"Clip" is the animation with no added life. "Sketch" is the version before tuning, measured in my first round.

| Row | Before | Now |
|---|---|---|
| stand | sketch 7.1 % goes, 11 % dead bones (clip 5.0 %, 87 %) | 7.8 %, 7 % |
| stand, phase 1 | clip 4.9 %, still 72 % | 10.7 %, still 47 % |
| ahead | sketch 15.1 % | 9.5 % (meant: the arms no longer swing) |
| ahead, phase 1 | clip 12.2 % | 19.2 % |
| aside | sketch 10.6 % | 7.1 % (same reason) |
| turn | sketch 5.7 % | 6.2 % |
| speak | sketch 5.8 %, 33 % dead, still 68 % | 7.0 %, 11 %, still 3 %, snap 29 |
| arrive (film reads to 465) | clip 18.9 %, still 40 % | 20.0 %, still 26 % |
| phase | sketch 14.2 %, still 17 %, snap 31 | 16.6 %, still 8 %, snap 28 |
| stagger | sketch 14.9 % | 16.8 %, snap 17 |
| death | sketch 65.9 % | 65.6 % |
| touch | sketch 25.6 %, snap 34 | 26.4 %, snap 35 |
| chest | sketch 30.8 %, snap 36 | 30.6 %, snap 36 |
| clasp | sketch 18.7 %, snap 52 | 20.6 %, snap 52 (the clip's own: 62) |
| ammonia | sketch 17.1 %; clip still 51 % | 17.1 %, still 1 % |
| thaw | sketch 11.8 %; clip still 47 % | 12.2 %, still 1 % |

Wounds, in the game's pixels: struck place soon / whole body at most, sketch then now.

| Wound | Phase 0 | Phase 1 |
|---|---|---|
| hips, front | 1.6/3.9, 5.6/6.7 | 1.6/2.8, 13.9/13.1 |
| chest, front | 2.4/3.0, 3.3/4.6 | 6.1/4.4, 19.0/11.5 |
| chest, front, heavy | 7.2/8.3, 9.4/11.0 | 11.7/9.8, 23.4/14.5 |
| chest, behind, heavy | 12.6/7.5, 19.3/10.2 | 7.6/7.0, 17.4/13.0 |
| hips, behind | 1.9/1.7, 5.8/5.5 | 2.2/1.7, 13.9/12.7 |
| head, left | 7.8/5.0, 12.5/5.4 | 8.0/4.8, 17.1/6.7 |
| head, front, heavy | 14.0/6.4, 21.8/8.8 | 16.8/6.8, 36.3/14.0 |
| jaw | 5.6/4.3, 7.9/3.2 | 5.7/4.2, 11.6/6.7 |
| left arm | 3.1/3.4, 11.6/4.5 | 2.0/3.3, 5.2/3.7 |
| left forearm | 1.7/2.9, 3.1/4.0 | 1.7/2.6, 9.4/3.7 |
| left hand | 1.5/1.6, 14.2/3.3 | 1.4/1.4, 9.1/3.1 |
| left thigh | 3.0/3.9, 2.4/6.4 | 3.2/4.0, 5.0/9.2 |
| left shin | 6.1/3.8, 5.3/8.8 | 6.1/3.9, 5.5/9.4 |
| left foot | 5.9/3.8, 5.1/6.5 | 5.9/3.9, 4.6/6.1 |

In the first phase the struck thigh, shin and foot themselves move slightly less than before, and so do the shin and foot in the second; there it is the body that answers.

## Tests
The eight named files plus bossSole and bossAir, with `-t "dr_munoz"`, on the final data: 14 passed, none failed. Three of the ten files have no test that names him, so they ran nothing. `tests/bossWounds.test.ts` run with `-t "differ|own|alike|each"`, which takes in the comparison of all bodies with each other: 57 passed. Typecheck: nothing under `motion/bosses`.

## What still falls short
- **Turning far to his left** the fold opens: at frames 42 to 59 the left forearm stands a little way out before him. Better than it was in my first rounds, not cured.
- **A wound that lands as he reaches for his glasses** (about a fifth of his standing loop) shows both at once, and the hand can miss the face. Worst at hips from behind, frames 31 to 52. In speech the same hand stops at his temple for a moment (frame 49).
- **A wound's own answer is small until about frame 9 to 13.** Only the blow itself shows before that.
- **First phase, forearm and upper arm** are still near each other in outline. The palm on his breast passes its test, but not by much.
- **In the second phase the collar gesture** comes into most standing wounds from frame 31 on, and makes their ends alike.

## Engine and tools (not touched)
- A finger goes 1.9 % of his height under the floor as he falls, at frame 50 (2.3 % in the second phase). It is there with my death strokes taken out and with the soft fingers taken out, and was 2.2 % before tuning; the clip alone does not show it. I did not find which layer does it. `node tools/motion_strips.mjs - dr_munoz death --pair --measure`
- A small dip of the hips can flip the trailing foot in one frame when walking backwards. To see it, set the dip in `'walk@1'` to `move: [0, -0.014, 0]`, `from: 0.42, to: 1.42`: `node tools/motion_strips.mjs - dr_munoz@1 back --measure` gives snap 40 at footL, frame 103.
- The strip tool starts every standing wound at the same point of the idle loop, so in every row the glasses gesture falls on the wound. Judge the wounds on `<part>:<side>:ahead` too.
- `act:phase` filmed on `dr_munoz` folds his hands again after frame 112, because the film stays in the first phase. By the code the second phase's clips take over there; the film of `dr_munoz@1` shows the arms hanging.

## Row for docs/BOSS_MOTION.md
| Dr. Muñoz | arms at his sides and a hand to his glasses; every wound the same | his hands folded before him, two fingers on his own wrist where no pulse is, and only his feet hurry; once the pump has failed the arms hang, he comes down on a leg that is not there, and his head goes after it | cold, what was struck stays as the blow left it until he sets it right with a doctor's care; thawed, it gives and goes on giving, and he has to will it up again |

## Films (each looked at)
- `/tmp/claude-0/s/943920240105/scratchpad/film/dr_munoz/final_life.png`
- `/tmp/claude-0/s/943920240105/scratchpad/film/dr_munoz/final_acts.png`
- `/tmp/claude-0/s/943920240105/scratchpad/film/dr_munoz/final_blows.png`
- `/tmp/claude-0/s/943920240105/scratchpad/film/dr_munoz/final_wounds.png`

All four have both phases. The first three are paired with the clip alone; the wounds are not paired.
