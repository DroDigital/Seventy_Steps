# hypnos (`/home/user/Seventy_Steps/src/data/motion/bosses/hypnos.ts`, +461 lines against 6645db19; not committed)

All 13 tests with "hypnos" in the name pass, and so does `bossWounds` "in a way of its own", which goes over all bodies. `tsc` finds nothing in this file. All pictures come from `motion_strips.mjs`; nothing was seen in the running game.

## What was wrong
**First sketch (6645db19)**
- He held still for 30 % of the wait asleep. One gesture in five seconds.
- The arrival was one arm lifted on a statue. The speech was the same.
- Asleep, a cut in the arm, forearm, thigh, shin or foot moved the whole body only 2.5 to 3.7 px. All the leg parts gave one lean, and the arm and forearm showed none of their own.
- Awake, all parts gave the same start of the head.
- He fell with his arms hanging, and nothing was laid over his casts.

**The cut-off helper's work.** It was good in the main and is kept. I mended these:
- Every `side: 'far'` arm had the wrong sign, so that arm swung inward. In a cut to the sleeper's foot his fingers came out through the front of the coat.
- Asleep, foot and upper arm gave the same picture (lean right, left arm out).
- Awake, a heavy cut in the head put one arm straight up over a bowed head, like a hand raised in class.
- Awake, a cut in the back left him bowed. A cut in the forearm ended with a hand by his ear.
- In the arrival and the speech the arm stood out level like a signpost.
- His "eyes" and "drift" cast poses were not used in the second phase: those clips are called `hypnos_eyes@1` and `hypnos_drift@1`.

## What it does now
**Asleep**
- *Waits:* his head sinks and comes up. He all but falls forward and is set upright. His arms float up from his sides, and his fingers close on a dream. His look goes to nothing.
- *Arrival:* he sways and nearly falls out of the dream, then draws himself up and round to you with a hand after it, and is laid over by sleep again.
- *Speech:* a bent forearm is held out, and he nods over the words.
- *Casts:*
  - **eyes:** the head hangs, then leans out to you.
  - **drift:** he goes slack.
  - **slumber:** he fills with breath and breathes it out to one side and slowly to the other.
  - **crown:** he goes over after each hand in turn.
  - **hours:** he swings as a pendulum, less each time.
- *Struck (he does not wake):*

| Part | What he does |
|---|---|
| Head | rolls onto the far shoulder and round by the breast |
| Crown | the poppies shake and close, and he sinks |
| Breast, belly | carried off, his hands floating after whoever did it; from behind they are left behind him |
| Upper arm | lifted like weed, the hand hanging |
| Forearm | drawn up by the wrist before his face |
| Hand | shuts on nothing, and turns him after it |
| Thigh | he sinks, arms floating up |
| Shin | spun slowly half about |
| Foot | leans like a cut stalk, arms hanging plumb, and goes round with the lean |

- *Stagger:* his head rolls round.
- *Death:* he goes down this side and that like a man under water, the arms last. From frame 44 he is marble and nothing is laid on.

**Awake**
- *Waits:* he starts round at what is behind him, and shrinks from the sky under one arm. Sleep takes him and he tears out of it. He holds his shaking hands before him.
- *Casts:*
  - **eyes:** he hangs on you, imploring.
  - **drift:** he wrings himself against sleep.
  - **ray:** he is beaten down, then stood up on it by the face.
  - **abyss:** he sways as he did before he woke, and his head goes down.
- *Struck:* after every wound his face goes up to the sky.

| Part | What he does |
|---|---|
| Head | crouches, face in both hands |
| Crown | clutches the flowers and wrings his head |
| Breast, belly | breaks over it like an old man |
| Back | flung upright, head thrown back |
| Upper arm | half turned to run, looking back at you |
| Forearm | sinks, and brings it up before his eyes |
| Hand | snatched in and wrung |
| Thigh | almost onto his knee, hands out for the ground |
| Shin | reels back, one arm going round after the other |
| Foot | hops off it, bent sideways |

- *Death:* his arms are up against the sky till his knees are gone, then it lets him go.

## Tried and thrown away
- Arm at 72 to 74 degrees over the awake head: it stood up by itself.
- Level arm in the arrival and the speech.
- A deep curl over the awake forearm: it buried the arm, and read like the hand's answer.
- The foot's old answer, with the arm out.

## Numbers
**Moving** ("before" is the clips alone; each cell is before / now)

| | goes % | still % | snap | dead bones % |
|---|---|---|---|---|
| stand:12 asleep | 9.2 / 19.6 | 30 / 6 | 6 / 2 | 1 / 3 |
| stand:12 awake | 12.5 / 21.8 | 9 / 3 | 10 / 7 | 2 / 5 |
| speak asleep | 8.9 / 13.1 | 30 / 0 | 2 / 7 | 1 / 3 |
| speak awake | 9.2 / 12.2 | 7 / 1 | 10 / 8 | 3 / 5 |
| arrive | 14.2 / 22.1 | 14 / 4 | 6 / 3 | 1 / 3 |
| phase | 38.1 / 39.2 | 4 / 0 | 46 / 17 | 1 / 1 |
| death asleep | 47.2 / 51.4 | 30 / 0 | 19 / 10 | 1 / 1 |
| death awake | 55.8 / 59.9 | 30 / 4 | 26 / 14 | 1 / 1 |
| crown | 34.3 / 38.4 | 1 / 0 | 23 / 15 | 1 / 3 |
| hours | 30.2 / 34.4 | 3 / 0 | 9 / 8 | 1 / 3 |

- Feet slid over the ground: back 1.68 m to 0.33 asleep, 1.58 to 0.13 awake.
- Ahead asleep it went the other way, 0.08 to 0.21 m. `bossFeet` passes.

**Wounds**, light blows, whole body at most, in the game's pixels: first sketch / now

| Part | Asleep | Awake |
|---|---|---|
| head | 7.6 / 22.1 | 12.2 / 16.4 |
| crown | 4.7 / 6.9 | 6.9 / 11.6 |
| breast | 6.3 / 10.2 | 8.3 / 15.6 |
| belly | 11.4 / 12.5 | 5.6 / 10.4 |
| back | 6.1 / 10.1 | 8.3 / 14.0 |
| upper arm | 2.5 / 12.0 | 9.6 / 14.9 |
| forearm | 2.5 / 7.7 | 9.2 / 12.9 |
| hand | 4.1 / 6.9 | 7.5 / 13.2 |
| thigh | 3.7 / 15.1 | 6.9 / 23.1 |
| shin | 3.7 / 7.3 | 6.9 / 10.3 |
| foot | 3.7 / 15.2 | 6.9 / 10.1 |

## Still short
- Breast and belly answer nearly alike in both phases. The model has one part, `body`, for both, and `at` cannot tell where along a part the blow fell. They differ only by the common answer and, awake, by where the hands lie.
- Asleep, a light cut in an arm takes a third of a second to show. This is meant (he is under water), but a player gets only about 5 px at once.
- Awake, struck in the crown by a heavy blow, one hand lies a little behind the head (frames 19 to 33).
- `hypnos_poppy`, `hypnos_circle` and `hypnos_abyss_burst` have nothing of their own laid on: their clips move all of him already.
- The film tool ends `act:phase` in the sleeper's stand, so the hand-over into the hunted man should be seen in the game.

## Engine
1. **A guarding hand goes past an arm it should hold.** Awake, struck in the upper arm or forearm, the free hand's fingers stick out past the elbow (frames 19 to 43). It does so with no `own` at all, so it is not from this file; probably `life/hold.ts` or `guard.ts` (I did not trace it).
   `node tools/motion_strips.mjs out.png hypnos@1 armL:left foreL:left --view near,front --size 190`
2. **`casts.blows` is found by the clip's exact name** (`life/cast.ts:302`), with no fall back to the base name as `adds` has (`gesture.ts`, `layAdds`). A pose for a blow whose clip is made twice does nothing in the later phase unless keyed `name@1`, and nothing says so. Worth checking in every boss with `later.casts`.
3. **`side: 'far'` is said for the struck side.** The far arm goes outward with a negative z, which `motionTypes.ts` does not say. The sign mistake above may be in other files the same helper wrote.

## Films
In `/tmp/claude-0/s/943920240105/scratchpad/film/hypnos/`, each looked at:
- `final_life.png`, `final_acts.png`: both phases, `--pair`
- `final_blows.png` asleep, `final_blows1.png` awake: `--pair`
- `final_wounds0.png` asleep, `final_wounds.png` awake: every part heavy, back and head also from behind

The life, acts and blows films were made before the last small change, which touches only the awake answers of head and foot.

## Row for docs/BOSS_MOTION.md
| Hypnos | one gesture in five seconds; an arm lifted on a statue as he comes and as he speaks | asleep first, on his feet, as weed stands in deep water: he all but falls and is set upright, his arms float up, his look is on nothing. Then he wakes, and starts at what is behind him, shrinks from the sky under one arm, and tears himself out of the sleep that takes him | asleep he goes with it as weed goes with water, and does not wake: the arm floats up, the head rolls round by the breast, cut in the foot he leans like a stalk. Awake he feels all of it, his face in both hands or the arm brought up before his eyes, and then looks up at the sky, for that is where it will come from |
