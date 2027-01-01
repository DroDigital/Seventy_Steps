# charles_le_sorcier

**State:** tuning finished in `/home/user/Seventy_Steps/src/data/motion/bosses/charles_le_sorcier.ts`, the only repository file I edited. `git status` shows it clean, so the ten-minute script has already saved it.

**Tests:** the brief's eight files with `-t "charles_le_sorcier|of its own"` give 16 passed, 0 failed. `bossTrails` has nothing by his name and is skipped. `tsc | grep motion/bosses` is empty.

**Films:** in `/tmp/claude-0/s/943920240105/scratchpad/film/charles_le_sorcier/` are `final_life.png`, `final_acts.png`, `final_blows.png` and `final_wounds.png` (all parts from the front and heavy, chest and hips also from behind). I looked at each one. The last change, to the head and hand wounds, came after the life, acts and blows sheets. It touches wounds only, and `final_wounds.png` was filmed again after it.

## What was wrong
**In the first sketch (6645db19):**
- He stood as one silhouette. His claws moved only a little, and he spoke with nothing but his jaw.
- The curse was a man standing upright with his arms down.
- In the arrival the phial was held up for 100 frames on a statue.
- Head and breast had one answer between them. Thigh, shin and foot had the same answer to the pixel.

**In the helper's unfinished version (most of it was good and is kept):**
- Two habits could come at once and add up on one arm, so a hand landed beside his eye or ear. The same happened while he spoke.
- The "beard" and "phials" habits did not touch the beard or the breast.
- "Both hands before the face" showed one hand; the other stayed at his belly.
- "Both arms over the breast" left one arm hanging out.
- A blow on the breast from behind hardly arched him.
- The struck hand was not brought up to his eyes.
- In the arrival the phial sank to breast height as he bent to it.

## What he does now
- **Waiting, first phase:**
  - The left claw takes his beard under the chin and is drawn slowly down it.
  - The right goes into the breast of the tunic, to feel whether the phials are there, and he looks down to it.
  - His face is put out at you from between his shoulders and laid aside.
- **Waiting, second phase:**
  - The dry claws are laid together before him and worked one over the other.
  - A shudder is held down.
  - The face is still put out at you. Breath and shifting are quicker.
- **Speech:** the left claw turns each word over, low, so it does not clash with the right hand.
- **Curse:** he draws himself up out of his stoop. One long finger is put out at you and comes down on each of its two lines, the other claw at his breast.
- **Vial:** the free claw screens what he takes out. His eyes go up with the phial and down with it.
- **Vials:** he gropes longer, for three.
- **Splash:** he lands low and looks from side to side.
- **Poison:** he forces it down in three thrusts, bent close.
- **Arrival:** he breathes under the cloth, then sways to the chant. The phial stays at eye height while he bends round it to look at you.
- **Change of phase:** two heaves, then he looks from hand to hand, then sways with the hiss.
- **Death:** he writhes round the fire, and his claws are the last of him to move.
- **Wounds, each its own:**
  - head: both hands up, then he glares between them
  - jaw: the head is knocked up, then he hisses it back
  - beard: pulled down by it, and he jerks it free
  - breast: he shuts himself up round the phials
  - breast from behind: arched, and one hand still goes to them
  - belly: folds like a stalk
  - upper arm: shut under the other arm
  - forearm: put away into the other sleeve
  - hand: held up shaking before his eyes
  - thigh: down on that side
  - shin: skips off it
  - foot: bent over it

## Tried and thrown away
- **Arm strokes on both sides for the breast.** They look well when light, but fight the hands the engine sends. `bossHands` had the palm 147 degrees off and `bossSmooth` a jerk of 27. The stroke is now on the free arm only.
- **Arms folded hard over the breast.** From behind he looked like a man standing with his arms crossed.
- **Stronger forearms for the head and the hand.** When heavy, a hand ended behind his skull or on his brow.
- **The phials habit with the elbow out.** The hand hung in the air before the shoulder.
- **All habits in both phases.** They collided.
- **Half of the hips' sway in the arrival and the death.** It made the feet creep.

## Numbers
"Clips" is the clip alone, "sketch" is 6645db19. The sketch was measured only where a figure is given.

| | clips | sketch | now |
|---|---|---|---|
| stand:12, goes / dead bones / still | 0.6 % / 55 % / 100 % | 9.0 / 5 / 68 | 17.9 / 4 / 58 |
| stand:12, second phase, the same | 0.6 / 55 / 100 | | 14.8 / 4 / 50 |
| speak, goes / still | 0.6 / 100 | | 13.5 / 0 |
| curse, goes / still | 6.4 / 64 | | 22.9 / 1 |
| vial, vials, splash, poison: still | 41, 42, 23, 21 | | 1, 1, 0, 1 |
| arrive, still / snap / slid | 48 / 24 / 0.12 m | 37 / 7 / 0.11 | 8 / 7 / 0.34 |
| phase, still / snap / slid | 22 / 68 / 0.18 m | | 13 / 35 / 0.02 |
| death, still / snap / slid | 18 / 70 / 0.52 m | 0 / 41 / 0.50 | 0 / 38 / 0.63 |

Wounds, light, from the front: pixels of the struck place soon / whole body at most.

| part | sketch | now |
|---|---|---|
| head | 12.7 / 16.9 | 17.4 / 17.9 |
| breast | 7.7 / 12.0 | 9.9 / 13.7 |
| hips | 4.8 / 6.7 | 8.2 / 10.5 |
| upper arm | 4.7 / 15.0 | 5.4 / 15.4 |
| forearm | 5.2 / 11.3 | 7.0 / 11.8 |
| hand | 7.1 / 6.8 | 9.2 / 6.5 |
| thigh | 3.9 / 7.0 | 4.3 / 13.4 |
| shin | 8.0 / 7.1 | 8.2 / 14.7 |
| foot | 8.0 / 7.1 | 7.7 / 8.9 |
| breast from behind | 3.3 / 10.9 | 5.2 / 10.2 |

## What still falls short
- **Feet in the arrival and the death:** they creep a little more than in the sketch, 0.34 m over 432 frames and 0.63 m over 80. The measure follows the ankle and not the sole. Most of the death's slide (0.41 m) is the clip's own, as he goes onto his knees.
- **Death, frame 69:** a finger (`ix3R`) goes 6.2 % of his height under the floor. It is 6.2 % in the sketch too; the clip's worst is 3.8 %, a toe.
- **Low poses:** struck in the foot or forearm, his cap hides his face from ahead.
- **Second phase's rattle after a wound:** I could not see it in the stills. It needs video.
- **Not looked at:** the running game's light, `--view player`, and `round:<part>` for every part.

## For the engine (nothing touched)
1. **Two habits at once add up on the same arm.** `layHabits` in `src/render/models/life/habit.ts` lets a second one begin (`h.acts.length > 1` stops only the third). It does not ask whether both turn the same bones, nor whether he is speaking. Not letting one begin whose bones another is using would mend it for every body. It showed in the version before mine with `node tools/motion_strips.mjs out.png charles_le_sorcier stand:20#180-520 speak:6#90-300 --view near,front`. In his file I went round it by phases and sides.
2. **Not a fault, but a trap for whoever writes `own` strokes:**
   - `far` is not mirrored as `pair` is. Inward for the far arm is +y and +z, where `pair` wants -y and -z.
   - On a heavy blow in the trunk from the front the engine sends both hands to the place. Large ARM or FORE strokes there break `bossHands` and `bossSmooth`.

## Row for docs/BOSS_MOTION.md
| Charles Le Sorcier | nothing at all; a rigid walk; he cursed with his arms hanging | withered and bent, a shallow breath; one claw drawn down his beard, the other to his breast to feel for the phials, his face put out at you from between his shoulders; once the elixir fails, dry claws worked together and a shudder held down | his hands go to what he carries there: he shuts himself up round his breast, even when struck from behind; struck in the head, he glares out between both long hands; a struck arm goes into the other sleeve, a struck hand is held up shaking before his eyes; a thigh lets him down in his own skirts, and off a shin he skips like an old goat |