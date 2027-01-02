**keziah_mason: finished.** `/home/user/Seventy_Steps/src/data/motion/bosses/keziah_mason.ts`, 352 lines. It is the only repository file I edited, and I did not commit.

**Tests.** The eight files with `-t "keziah_mason|in a way of its own"`: 13 passed (5 files ran). bossHands, bossGround, bossMade and bossTrails have no `it` with her name or skipped, so 3 of the files were skipped whole and say nothing about her. `tsc` shows nothing for her file. It did show three unused imports in `bosses/nyarlathotep.ts` (FINGERS, FORE, HAND), which looks like another helper in mid-edit.

**Films.** `/tmp/claude-0/s/943920240105/scratchpad/film/keziah_mason/`: `final_life.png`, `final_acts.png`, `final_blows.png`, `final_wounds.png`, with numbers in the `.txt` beside each. I looked at all four. The jaw's arm was changed once more after that; I filmed the wounds again and looked, and nothing in the other three films is touched by it. `was_life.txt` and `was_wounds.txt` compare with 6645db19.

## What was wrong
**In 6645db19:**
- She stood still for 67% of a 12 s wait.
- The call to the rats was a turned head and nothing else.
- Wounds in upper arm, forearm and hand all read as one small hunch (whole body 2 to 3 px).
- A struck hand hardly moved.

**In the last helper's version, found on film:**
- In the croak she leant over once and then stood frozen for the 30 frames of the cry.
- In speech the knife went up and down once a second from nothing, with dead gaps between.
- The struck breast, jaw and right hand were nearly one picture (right arm put forward).
- The bowl meant to cover her face stood beside it.
- In a heavy belly wound the knife's point came through the gown.
- Struck low in the back, her head was thrown over too far.

## What she does now
- **Waiting** (the last helper's, kept): she cackles, turns the knife in her claw, peers with her head on one side, looks round at a corner of the room, and rocks from foot to foot mumbling into the bowl.
- **Going:** the hips sway and drop more, so she rocks over her short steps with her head held on you.
- **Croak:** a breath is drawn, then she is rocked slowly from one foot to the other through the cry, the bowl held up, the knife beating time.
- **Speech:** the knife stays up while the voice sounds and wags to it; the head goes from side to side, the trunk after it.
- **Call to the rats, stagger, death** (the last helper's, kept): down on her hams listening and beckoning, then hugging herself; flailing back on her heels; wrenching from side to side against the chain.
- **Arrival, change of phase, knife, rite, yank, throttle, crossed arms, the stare:** the strokes on these were already in 6645db19 and measure the same or within 0.2 points. I looked at them, found them good and left them.
- **Struck:**
  - Head: the bowl is clapped over her face; from the left it covers that side.
  - Jaw: both arms sink, the elbow cocked, and she shakes her head and champs the jaw back into place.
  - Breast: she caves in about it, hugging the bowl, then puts her face out at you over the knife.
  - Belly: doubled up on her hams, both hands in her lap.
  - Back, high: both arms fly out. Back, low: the hips are driven on and the head goes back.
  - Upper arm: that shoulder to her ear, turned away behind the other.
  - Forearm: curled up over it, the crown of her head to you.
  - Hand: flung up beside her head and wrung, the knife's point kept off her face.
  - Thigh: hangs over that hip, one arm flung out.
  - Shin: bent to the floor, clawing after it. Foot: hops, elbows out.

## Tried and thrown away
- The bowl arm raised further for the head: in a heavy blow the bowl went into her skull.
- The jaw's arms held down to the end of the answer: both hands went into the gown.
- A straight return of the bowl from the breast: it passed through the skirts for some six frames. It swings out round them now.
- The struck hand raised higher: the blade crossed her brow.
- The bowl hand turned at the wrist like the knife hand: the bowl went to her brow. Only the knife hand turns.
- Rocking in the croak laid on as `adds`: hushed for the whole cry. It is a pose of the cast now.

## Numbers (6645db19, then now)
| | goes | other |
|---|---|---|
| stand:12 | 5.6 to 11.5% | still 67 to 47%, snap 1 and 1 |
| speak | 4.9 to 8.7% | still 15 to 0%, snap 3 to 25 (see below) |
| ahead | 17.2 to 18.6% | hips 5.2 to 7.9, chest 4.6 to 6.2, snap 16 and 16 |
| summon | 7.3 to 13.8% | snap 5 to 14 |
| keziah_croak | 16.1 to 16.9% | hips 5.5 to 7.9, chest 6.2 to 8.9, still 3 to 11% |
| stagger | 13.1 to 23.3% | snap 9 to 11 |
| death | 59.4 to 62.0% | feet slid 0.46 to 0.10 m |

Dead bones are the same as before in every row (2 to 11%).

Wounds, light, from the front, in the game's pixels (struck place soon / whole body at most):

| part | was | now |
|---|---|---|
| hand L | 3.9 / 2.6 | 26.4 / 6.2 |
| hand R | 3.5 / 2.8 | 24.7 / 6.2 |
| upper arm L | 5.6 / 2.7 | 9.1 / 4.9 |
| forearm R | 4.2 / 2.8 | 7.4 / 5.2 |
| belly | 6.9 / 6.1 | 12.7 / 10.4 |
| thigh L | 4.2 / 6.1 | 6.8 / 10.5 |
| shin L | 5.3 / 6.2 | 5.2 / 8.7 |
| foot L | 6.7 / 6.2 | 6.7 / 8.6 |
| breast | 10.2 / 7.0 | 11.5 / 6.6 |
| head | 12.6 / 6.7 | 12.6 / 5.5 |
| jaw | 11.5 / 6.6 | 9.8 / 3.8 |

Head, breast and jaw go fewer pixels over the whole body than before. I kept them because they can now be told apart.

## What still falls short
- A light blow in the jaw is a quiet answer: the champing itself is not seen at 640x360.
- Between two habits there can be about 2.5 s of only breath and shifted weight.
- After the fall her gown stands up in two peaks over her legs. The clip alone shows the same.
- The bowl is hidden from the front while she curls over a struck left forearm.
- Not seen in the running game: the voice's own loudness on her speech, her light, the violet at her death.

## For the engine and the tools (nothing touched)
1. **The film tool's voice starts at once.** `node tools/motion_strips.mjs - keziah_mason speak:3 --measure` gives snap 25 at handR@121, the first frame of speech. `loud` in `tools/motion/rows.mjs` begins at 0.55 in one tick, where `render/bossPresence.ts` eases it in (`voiceAttack`). Any `speak` with `round: true` shows it (charles_le_sorcier 19).
2. **keziah_step measures "slid 4.40 m, snap 129".** `node tools/motion_strips.mjs - keziah_mason blow:keziah_step --measure`. It is the same in 6645db19 and falls on the frame she is gone and there again, so I take it for the measure counting the passage and not a fault of the picture.
3. **Her death: "under the floor 2.7% toeL@46".** Also there before any tuning.

## Row for docs/BOSS_MOTION.md
| Keziah Mason | identical for six seconds; a shuffle under a rigid trunk; the rats called with a turned head | bent double and never quite quiet: she cackles, turns the knife in her claw, looks round at a corner of the room; short steps under a trunk that rocks, and she is rocked by her own croaking | a blow goes far with her, and she never lets go of what she carries: the bowl is clapped over her face or hugged to her breast, and then she has her face out at you over the knife; a struck hand is flung up and wrung, a forearm curled over, a shin clawed after, and from a struck foot she hops like a crow |