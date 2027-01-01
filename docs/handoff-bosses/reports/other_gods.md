other_gods: finished. Only `/home/user/Seventy_Steps/src/data/motion/bosses/other_gods.ts` was edited, and it is not committed.

**Tests**
- All 15 `other_gods` tests have passed, but never all in one run.
- In the last full run, 14 passed. The 15th, `bossMade` "draws no shape of other_gods further than it goes", timed out at 35 s against its 30 s limit, with the machine at load 42. Run again by itself afterwards on the same file, it passed in 9.9 s.
- This body is in that test only because its quaking uses `size` strokes. It has to play 90 frames, with and without the wound, for all its parts. It may time out again on a crowded machine.
- `bossGround` took 15 to 30 s under the same load and timed out once in an earlier run.
- `tsc` shows nothing for `motion/bosses`.

**What was wrong** (against 6645db19)
- **Waiting:** one silhouette for 14 s. The habits were turns of 4 to 13 degrees that nobody sees.
- **Phase change:** the picture stood still for 30 % of it.
- **Arrival:** one arm went up and three hung while it stood on one foot for 110 frames.
- **Death:** it lay on its back like a dropped sack.
- **Recoveries:** nothing followed on after the second smite or after the fall.
- **Wounds:** four answers for sixteen parts, so belly, breast, neck, arm and paw all got the same small wag.

**What the earlier helper left, looked at again and kept**
- The four habits:
  - the head goes round once;
  - an arm goes up, stays too long and falls, with a hind arm after it;
  - the weight goes one way and the arms the other;
  - the snout goes up and feels about.
- The head going round once more in the change of phase.
- The arms swaying in the scream.
- Separate answers for body, chest, trunk, snout, leg, foot, fore arm and hind arm.

**What I added**
- **Sack:** the belly, rump and flanks are now weights on springs, and `quakes` also spreads and draws them, so the sack comes down after every stamp.
- **Arrival:** on the one foot, one arm after another goes up to help. The foot comes down late, and the head comes round later still.
- **Stagger:** the trunk is flung over to the wrong side.
- **Second smite:** it wags once each way over the paw it leans on.
- **Fall:** it gets up with one arm still in the air when the rest already stands.
- **Death:** on its back, its two feet go on treading the dance by turns, then stop.
- **Step aside:** more of the body is in it (`slips` 1.35).
- **Hind paw struck:** it goes up behind the body and is forgotten there, while the head comes round for it by the other side. Before this, a hind paw was shaken just as a fore paw is.
- **Sack struck in front:** the two hind arms are thrown out. This also cures a hind paw that went 3.2 % of the height under the floor on a heavy blow.

**Tried and dropped, or decided against**
- Dropped: both feet treading together in death (it read as a twitch; by turns it reads as dancing).
- Dropped: a small wag after the second smite (not seen, so it was made larger and later).
- Not built: a habit for the second phase with the snout held straight up, because it could be taken for the wind-up of the scream.
- Fairness: I compared the arm-raising habit with both smites in the player's view. In the habit the paw hangs dark and the trunk stays down. In a smite the pale palm is up, the trunk is thrown back and a foot is lifted. They cannot be confused.

**Numbers, before (6645db19) and now**

Dead bones are 1 % (0 % in the death and the fall), before and now.

| Row | Goes, before | Goes, now | Snap, before | Snap, now |
|---|---|---|---|---|
| stand:12 | 14.7 % | 24.2 % | 8 | 8 |
| dodge | 19.7 | 21.5 | 21 | 21 |
| arrive | 59.2 | 61.6 | 18 | 18 |
| phase | 36.9 | 38.9 | 18 | 18 |
| stagger | 21.0 | 26.2 | 16 | 16 |
| death | 110.0 | 110.1 | 55 | 45 |
| blows | 45.7 to 111.8 | 45.8 to 112.2 | 14 to 51 | 14 to 53 |

- The blows are the same to within about 1 %. The scream changed most, 50.1 to 51.2.
- The large snaps in the death and the fall are feelers laid on the ground as it rolls.

Wounds from the front, in the game's pixels:

| Part | Struck place, soon | Whole body, at most |
|---|---|---|
| body | 18 to 33 | 21 to 41 |
| chest | 25 to 31 | 26 to 43 |
| trunk | 33 to 42 | 27 to 39 |
| snout | 40 to 61 | 22 to 36 |
| legL | 10 to 13 | 26 to 40 |
| legR | 12 to 14 | 27 to 33 |
| footL | 9 to 10 | 26 to 22 |
| footR | 6 to 7 | 27 to 28 |
| armL | 14 to 16 | 14 to 15 |
| armR | 13 to 15 | 16 to 24 |
| armLL | 9 to 11 | 13 to 18 |
| armRR | 8 to 11 | 11 to 13 |
| pawL | 21 to 50 | 9 to 15 |
| pawR | 20 to 12 | 8 to 10 |
| pawLL | 18 to 48 | 9 to 15 |
| pawRR | 14 to 22 | 8 to 16 |

**What still falls short**
- A struck foot is hardly lifted. The engine's snatch is 0.15 of a very short leg (`LAMED.lift`), so the trunk and arms have to tell it.
- The right fore paw moves less at first than it did (20 to 12 px).
- The quaking of the sack is slight in a still, and I could not judge it in motion here.
- It has no `speak` clip, being voiceless, so the films have no such row.

**Engine fault, there before any tuning and not mended**
- **What:** the right thigh turns over by 58 to 68 degrees in one frame when that foot is snatched up or stepped out. At frame 7 the thigh bulges out and up, and at frame 8 it is straight. It looks like the knee's side being chosen anew for a leg that is folded short (`src/render/models/life/legs.ts` / `limb.ts`), but I did not trace it.
- **Numbers:** it is 61 degrees with the untouched data and 64 now for a light blow on footR. It is 68 for a heavy one, 62 with `chest:left:heavy` and 58 with `legR:left:heavy`. The left leg does not do it.
- **See it:** `node tools/motion_strips.mjs out.png other_gods footR:front:heavy#3-13 --size 230 --per 11 --view near,front --fit thigh,shin,foot,toes --measure`

**Row for the table in docs/BOSS_MOTION.md**

| The Other Gods | a jolt once a round; one silhouette between two steps; the same wag for every wound | never stops dancing and is no better at it: the head goes round to pipes that are not its own, an arm goes up for no reason and is left there, the sack of it comes down after every step; dead on its back, the feet go on | it is only put out of step: struck in the sack it sits back and the trunk comes down over the place; in the breast all four arms fly up; in the neck the head goes right round; what is done to one arm the others do after it, one by one; a hind paw goes up and is forgotten |

**Films**, all looked at, in `/tmp/claude-0/s/943920240105/scratchpad/film/other_gods/`:
- `final_life.png`
- `final_acts.png`
- `final_blows.png`
- `final_wounds.png` (fourteen parts and ways were asked for in the brief's sense of "every part": it shows the left side of each pair, body:front:heavy, and chest:back:heavy and trunk:back from behind; the right side and the other heavy blows I saw in `r1g.png`, `r1h.png` and `r4b.png`, or only as numbers)
- `numbers.txt` has all the figures against 6645db19.
- `r5a.png` is the player's view.
