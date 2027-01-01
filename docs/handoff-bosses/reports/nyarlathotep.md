# nyarlathotep (the Pharaoh, his first two phases: `nyarlathotep`, `nyarlathotep@1`)

**File:** /home/user/Seventy_Steps/src/data/motion/bosses/nyarlathotep.ts
**Saved report:** /tmp/claude-0/s/943920240105/scratchpad/reports/nyarlathotep.md

**Tests:** The brief's eight files pass for him (25 tests), and `bossWounds`' "a way of its own" passes too. After that came one last edit, which only takes the ring turn out of his speech. I re-ran `bossMotion`, `bossSmooth` and `bossWounds` on it (18 pass) and the typecheck (clean), not the other five. `bossSole` and `bossAir` ran clean before the last speech edits.

## What was wrong
**In the first version**
- **Wait:** nothing moved in seven seconds; 77 % of his bones are dead in the clip.
- **Speech:** a jaw and one hand, on a statue.
- **Wounds:** one answer for every part (head inclined, hand turned out). A light blow moved the whole body 1.0 to 3.3 pixels soon after it.
- **Blows:** the common casts made him crouch and strain, which he never does. After the throw he stood frozen.
- **Acts:** no bow on arrival. In the phase change (`phase@1`) his arms were held out from frame 106 to 212 on a still trunk.

**Left by the helper before me**
- The arrival bow was given with the knuckles at the waist, and the hand hung limp in the wait.
- The breast wound made him swoon sideways.
- Struck from behind, the crown went one way and the hand the other.
- The instrument lay against his head (armR), crossed the crown (sparks 49 to 58) or hid his face (instruments 53).
- In phase 1 the struck left arm drooped, and the bowing hand stood off his body.
- In death the crown hid his face.

## What he does now
- **Waits:** nothing for more than half of seven seconds, then one thing. The empty hand is opened and his head inclined; in phase 1 he looks into his instrument.
- **Walks:** as at the head of a procession, lecturing. The palm turns out, he looks into what he carries, and he inclines his crown to people who are not there.
- **Speaks:** he opens a thing before you, then holds up another.
- **Arrives:** bent to what he is putting together, then a bow with the empty hand held out.
- **Blows:** upright in all of them, weight on one hip, leaning back after to see how it does.
  - Glare: he looks elsewhere, amused, then back.
  - Sparks: he shows you where they go.
  - Pharaoh: the hand stays across his breast till they are risen.
  - Eye: the instrument goes behind him, hand to his breast, and he bends to you.
  - Screen: one arm rises as the other sinks.
  - Dream: he hands them down with a bow.
- **Phase change @1:** he goes up with the hand, looks down at the pictures fondly, then at you with his head on one side. The face is taken off with all of his back.
- **Stagger and death:** thrown, then delighted. In death he bows you through the door and looks up at you out of the bow.
- **Struck:** first thrown by it, then a courtesy. There are two sets for the empty hand: from his hip, and (phase 1) from beside his face.

| Part | Answer |
|---|---|
| breast | rocked back, then a bow, hand to him |
| head | left turned as on a coin, then back with the chin up |
| crown | knocked askew, held, set straight, from every side |
| skirt | hip from under it, linen held out of your way |
| screen | turned from you and held to |
| sleeve | half about, as a partner in a dance |
| left forearm | beaten down, then held out for you to see |
| right forearm | what he holds lifted out of your reach |
| left hand | given you back uppermost, as if to kiss |
| right hand | held out and turned over, as one looks at a ring |
| instrument | up to the light, turned, listened to |
| legs | a reverence |

## Tried and thrown away
- The full open hand in the wait. It moved him 2.8 % of his height, and the test allows 2 % for one still on purpose. It is smaller now, and better for it.
- The breast bow turned `along` the blow, which was the swoon. He is now rocked `along` and bows straight ahead.
- One shared answer for the right hand and the instrument.
- Moving the instrument clear with z, which put it into the crown. With y it goes outward.
- A speech hand made for phase 1, which fell palm down in phase 0. What stands is between the two.

## Numbers (clips alone / first version / now)
- **Wait (`stand:12`):** goes 0.3 / 0.4 / 1.9 %, dead 77 / 56 / 46 %.
- **Speech (clips alone / now):** goes 1.7 / 6.8 %, dead 47 / 35 %.
- **Blows:** they go **less** than in the first version on purpose, because the crouch is gone.

| Blow | clips | first | now |
|---|---|---|---|
| summon | 4.9 | 16.5 | 11.1 |
| glare | 8.8 | 17.4 | 12.0 |
| sparks | 16.7 | 24.1 | 20.3 |
| dream | 15.9 | 22.0 | 17.4 |

- **Snap:** unchanged in the blows. At the throws it is 23 to 32, mostly finger bones, and the clips have it too. Vanish shows 154 at frame 26, which is him being put elsewhere. Light wounds from the front are 1 to 7.
- **Wounds in pixels (struck place soon / whole body at most):** the right arm and right hand score a little less in the first frames than before, and far more after.

| Part | first version | now |
|---|---|---|
| robe | 4.1 / 3.4 | 10.6 / 9.2 |
| skirt | 2.7 / 2.9 | 3.7 / 5.0 |
| sleeves | 5.7 / 2.4 | 7.2 / 6.5 |
| head | 9.2 / 2.9 | 15.0 / 5.5 |
| crown | 12.1 / 2.4 | 16.0 / 9.8 |
| instrument | 5.1 / 1.6 | 10.9 / 6.3 |
| screen | 2.1 / 2.9 | 5.7 / 9.1 |
| armL | 5.1 / 2.2 | 8.9 / 7.2 |
| armR | 7.2 / 2.7 | 6.2 / 8.6 |
| handL | 4.6 / 1.8 | 8.5 / 6.4 |
| handR | 6.1 / 2.2 | 5.4 / 6.0 |
| legs | 3.5 / 2.9 | 7.1 / 9.8 |

## Still short
- The skirt struck from in front is his quietest answer (3.7 pixels soon), because the linen hides the hip.
- The breast bow hides his face for over half a second.
- The screen wound was only judged with the robe shut.
- Habits are hushed while he stands (`still.share: 0`), so his wait lives by its idle strokes alone. That is right for him.
- I judged him from strips only, not in the running game.

## Engine
- **Arrival, both ends of the clip:** in frames 0 to 11 both arms swing up (foreL snap 19 at 11, against 3 in the clip), and thighR snaps 23 at 481. The first also happens with my `adds` emptied, and the second with the first version's file, so neither comes from this tuning. It looks as if the layer takes the sudden carry at the clip's ends for a run; I did not look for the cause in the code. To see it: `node tools/motion_strips.mjs <out.png> nyarlathotep "act:arrive#4-26" "act:arrive#466-500" --pair --measure --view front`
- **Film tool, not a fault:** walk rows last about a second, too short to show a habit. I used a private copy with settable step and wound frames (`STEP=14`, `WOUND=0,5,...`) in /tmp/claude-0/s/943920240105/scratchpad/film/nyarlathotep/tool. A row like `ahead:6` in `tools/motion/rows.mjs` would be worth having.

## Row for docs/BOSS_MOTION.md
| Nyarlathotep | still on purpose; a walk with a fixed trunk, one answer to every wound, and he crouched to throw | quite still, then one thing: a hand opened to you, or a look into his instrument; walks as at the head of a procession, lecturing; upright in every blow, and leans back to see how it does | it throws him, and he makes a courtesy of it: a bow for the breast, his crown set straight, the linen held out of your way, his hand given you as if to kiss, what he holds lifted out of your reach or listened to, a reverence for the knee |

## Films
In /tmp/claude-0/s/943920240105/scratchpad/film/nyarlathotep/:
- `final_life.png`, `final_life_phase1.png` and `final_walk_long.png` (his habits as he goes). The first two were filmed again after the last speech edits; I looked at those edits in `z1.png`, not in the new sheets.
- `final_acts.png`, `final_blows.png`, `final_blows2.png`
- `final_wounds.png`, `final_wounds_heavy.png`
- `n_b1.png`, `n_b2.png`: blows against the first version, made before the last touches to sparks, instruments and pharaoh.