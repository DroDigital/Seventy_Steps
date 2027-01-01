wilbur_whateley: tuned and filmed. His tests pass, but only with a longer time limit for two of them (see Tests). Only /home/user/Seventy_Steps/src/data/motion/bosses/wilbur_whateley.ts was edited, and nothing is committed. I took up the cut-off helper's draft, kept most of it, and mended what the films and tests showed. "Before" below is 6645db19.

**What was wrong before any tuning**
- He stood as one silhouette: 56% of a 12 s wait was still.
- The arrival was one bowed pose, 41% of it still. Speech was only a jaw. The change of phase and the stagger hardly involved the trunk.
- The forearm, hand, thigh, shin and foot had no answers of their own, and the wounds read much alike.

**What was wrong in the helper's draft, now mended**
- Five overlays (arrive, two in phase, wilbur_words, wilbur_feelers_2) ran past or too near the end of their clips. Two jerked the head by 15 and 19 degrees as the act ended.
- The hand "at his buttons" was at his hip.
- The "lope on his knuckles" stopped at knee height.
- Struck in the breast, he swung the book arm out to his left instead of hugging the coat (seen only with `--view player`).
- Struck in the hips from behind, the book and hand went into his belly.
- Wounds in the right forearm and hand were dull.
- After a heavy thigh wound his face was buried.
- The ten lesser feelers went under the floor.

**What he does now**
- **Waits, coat on:** snuffs the air as cattle do; goes quite still to hearken to the whippoorwills; plucks his coat to at the breast; mutters a line over the raised book; rolls one shoulder, then the other.
- **Waits, coat burst:** goes down on the knuckles of the free hand, sways and looks up at you; shakes himself like a bull; the feelers and the trunk stir and feel about, and the hip eyes blink.
- **Arrival:** turns a page, rocks to the Dho formula, hearkens to one side and then the other, stoops and snuffs at you, draws himself up.
- **Change of phase:** hugs the coat to him, it bursts, he wallows in what he is, then looks down at it and up at you.
- **Speech, stagger, death:** he heaves each word up and nods it out; the stagger is a felled ox on its heels; at his death his mouth goes on with "N'gai, n'gha'ghaa", each breath less.
- **Blows:** own courses for words, summon, bleat and draw, and overlays on every blow except wilbur_draw itself. By eye, the poses in the strike frames match the clip.
- **Struck:**
  - *head:* goes over too far, a hand to it, then the bull's shake
  - *jaw:* goes round and is worked back
  - *upper arm:* swings loose, the free hand goes to it
  - *forearm:* bent where no arm bends, and he looks at it
  - *hand:* snatched up as high as his face as he swings away
  - *breast, coat on:* turns a shoulder, the book before the coat
  - *breast, coat burst:* gives in, then rears over you bellowing
  - *belly or hips:* folds, the book over it; once the coat has burst, all the feelers shut at once
  - *trunk:* snatched up over his back, and he looks round
  - *thigh:* that side drops and he bears on the other fist
  - *shin:* the leg swings up and he folds down over it
  - *foot:* up off it, then down hard

**Tried and thrown away**
- The buttoning hand higher: it hung in the air before his face.
- The struck hand flung over the shoulder: a 45 degree flip at the wrist on a heavy blow (now 2).
- The book hugged higher: it came up over his face on a heavy blow.
- A deeper fall for the thigh.

**Numbers, before -> now**

| | goes % | still % | sharpest snap, degrees |
|---|---|---|---|
| stand:12 | 5.9 -> 7.8 | 56 -> 23 | 2 -> 2 |
| stand:12, second phase | 9.1 -> 25.2 | 50 -> 24 | 2 -> 2 |
| arrive | 10.3 -> 16.9 | 41 -> 4 | 6 -> 11 (jaw) |
| phase | 32.2 -> 37.9 | 11 -> 4 | 18 -> 18 (coat, the clip's own burst) |
| speak | 2.5 -> 3.6 | 24 -> 1 | 3 -> 8 (finger) |
| stagger | 5.9 -> 12.2 | 0 -> 0 | 3 -> 17 (jaw) |
| wilbur_words | 14.1 -> 15.0 | 1 -> 1 | 11 -> 11 |
| summon | 8.6 -> 14.1 | 1 -> 1 | 6 -> 9 (book) |
| wilbur_bleat | 20.3 -> 22.4 | 1 -> 1 | 11 -> 11 |

- Dead bones are 3% before and now in most of these (2% in words and bleat, 3 -> 1% in the phase).
- Planted feet slide 0.01 to 0.04 m in all of these except the phase, where it is 0.04 -> 0.11 m.

Pixels by wounds, light blow from the front:

| part | struck place, soon | whole body, at most |
|---|---|---|
| hips | 5.6 -> 7.7 | 4.1 -> 8.5 |
| breast | 12.1 -> 14.9 | 3.6 -> 5.1 |
| head | 22.7 -> 23.1 | 6.0 -> 7.5 |
| jaw | 18.8 -> 15.1 | 5.8 -> 6.1 |
| forearm R | 8.5 -> 10.3 | 3.2 -> 5.4 |
| hand R | 10.8 -> 20.0 | 3.3 -> 4.9 |
| hand L | 19.1 -> 32.9 (measured before my last change to the hand) | 3.4 -> 5.8 (the same) |
| thigh L | 3.7 -> 4.6 | 11.0 -> 20.4 |
| shin L | 13.1 -> 12.9 | 10.8 -> 18.3 |
| foot L | 13.0 -> 12.1 | 10.5 -> 11.8 |

**Tests**
- After my last edit the brief's eight files with `-t "wilbur_whateley"` gave 16 passed. bossTrails has no test by his name.
- That run used `--testTimeout=200000`. At the default 30 s, his tests in bossGround (39 s) and bossMade (33 s) timed out earlier, on a machine at a load of about 40, with no assertion failing. I have not seen those two pass at the default limit; run them once on a quiet machine.
- The bossWounds test over all bodies ("in a way of its own") passes. tsc reports nothing in his file.

**What still falls short**
- **Stagger:** the jaw's 17 degree snap at frame 21 is new. It passes bossSmooth, and I left it.
- **Head struck from behind:** quiet beside the front.
- **Light belly blow:** the book comes over his left knee more than his belly.
- **Hips struck from behind:** the book lies close against his breast and may touch it.
- **Buttoning:** seen from the side, the hand stands a little off the coat.
- **Heavy breast wound:** the book is lifted before his chin for about ten frames.
- **Death:** a boot toe is under the floor in 7.2% of it. The clip alone, all parts counted, has 13.8%.
- **Not judged:** the running game (light, mist, the cloth as the game draws it). I used the film tool only.

**Engine**
- I found no fault that needs a change.
- One gap: `MotionWince` cannot be limited to the side a blow came from. A wound in the back shares its `own` answer with the front; only `along` strokes turn with the blow.
- In the films his scaly hide and the pink of the hip eyes show in the first phase, when they should be put away. This is in the "before" rows too, so it is not from this data. I did not check whether the game shows it. To see it: `node tools/motion_strips.mjs out.png wilbur_whateley stand:1 --view near,front --pair --per 3 --size 460`

**Row for docs/BOSS_MOTION.md**

| Wilbur Whateley | one silhouette for 300 frames; an arrival held in one bow; feelers shivering | bent and heavy, a deep breath heaving, the shoulders after each foot; he snuffs the air, hearkens to the whippoorwills and feels whether he is buttoned. Out of the coat he goes down on his knuckles and looks up at you, and what hangs from him looks about it | while the coat holds he guards that, a shoulder turned and the book before it; there is no bone in him, so a head goes over too far and a forearm bends where none does, and he shakes it straight as a bull does. Once it has burst he rears over you bellowing, and all that hangs from him shuts like a hand |

**Films** (all looked at), in /tmp/claude-0/s/943920240105/scratchpad/film/wilbur_whateley/
- final_life.png, final_acts.png, final_blows.png, final_blows_2.png and final_wounds.png.
- final_life, final_acts and the two blows films were made just before the last change, which touched only the hips wound's book arm. final_wounds was made after it.
- final_wounds shows every part except armR, foreL, handL, thighR, shinL and footR (the other side of a pair).
