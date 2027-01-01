# medusa_gorgon: finished
File: /home/user/Seventy_Steps/src/data/motion/bosses/medusa_gorgon.ts (380 lines; 33 before any tuning). Report also saved at /tmp/claude-0/s/943920240105/scratchpad/reports/medusa_gorgon.md.

**Tests:** her tests pass in bossMotion, bossWounds (with "in a way of its own"), bossSmooth, bossFeet, bossHands, bossGround, bossMade, bossTrails, bossSole and bossAir: 15 passed. `tsc` has nothing on `motion/bosses`.

**Films**, each looked at, in /tmp/claude-0/s/943920240105/scratchpad/film/medusa_gorgon/:
- final_life.png, final_acts.png, final_blows.png, final_wounds.png. The first three were made before the last small change, which touched only the struck braid's answer and a tidy-up in the arrival helper that changes no value. final_wounds.png was made after it.
- r3_p.png: what the player sees (made before the breast and braid answers were last changed).
- r2_st.png: 24 s of waiting, and waiting in `@1`.

## What was wrong
- **Hair:** it stood in corners. As she waited, arrived, spoke or stopped, each rope broke at its joints into squares and hexagons of wire (stand 400-700, arrive 90-240, speak 49-180). It did so before any tuning too.
- **Waiting and acts:** she waited as a statue, both hands at her sides (94 % still). The arrival was 72 % still, the change of phase 83 %, speech 100 %. In the coil her hands hardly stirred.
- **Wounds:** most were one lean back. Breast, hips, arms, braids and tresses moved the whole of her 3 to 7 pixels at most.
- **In the unfinished work I took up:**
  - Her feet slid 1.07 m in the arrival: nothing holds the feet in an act marked `whole`, and the hips were swung there.
  - Forearm and hand answered alike.
  - The breast wound was lost from in front, all of it being in depth.

## What she does now
- **Hair:** `bends` of 14 degrees on joints 2-8 of every rope. It goes in curves, still comes late, and streams as she runs.
- **Waiting:** her weight on one hip, shoulders laid the other way, a hand before her waist. Her habits:
  - The hair draws up tight about her head and lies out again.
  - A braid comes to her cheek and she puts a finger up to it.
  - She eases from hip to hip.
  - Her head is laid over, her eyes on you from under her brows.
  - Her nails are put out and drawn in.
  - From the second phase on, the measure of the Roodmas dance goes through her.
- **Arrival:** a hand to the ropes, then held out to you, then drawn to her throat as the hair tightens. She goes from hip to hip, the free knee gives, and her feet stand (the helper `poised` keys her legs back under her).
- **Other acts:**
  - Phase: she folds over crossed arms, then rises with arms, palms and face up.
  - Speech: one hand turns over before her.
  - Stagger: she is thrown off her feet, one arm out.
  - Death: her hands go up to the hair as it falls, and one goes a little way after it.
- **Blows:**
  - Coil: her hands lift as one lets a hound go, and close as it has you.
  - Glance: a hand held out, her head laid over.
  - Portrait: a hand up under the coil, then all of her round after the braid.
  - Both strikes, the dance's lunge and the tresses have recoveries of their own.
  - No wind-up is hidden.
- **Wounds:**

| Struck | What she does |
|---|---|
| Head | struck aside, hand to her face, and comes back to you from under her brows |
| Jaw | chin knocked up, brought down with a hiss |
| Breast | drawn up like a bow, one hand to it, the other arm thrown out behind |
| Hips | doubled over, the hair comes over her head |
| Upper arm | turned by it as in the dance |
| Forearm | held, then up beside her head with crooked nails |
| Hand | she stoops over it and brings it to her mouth |
| Thigh | a curtsey |
| Shin | swept, arms out as on a rope |
| Foot | off the floor, arms drawn in |
| Braid | it rears and strikes at the air, and she puts a hand up to it |
| Tresses | all of it on end, and she looks at you out of it |

## Tried and thrown away
- `guard` 0.45, to show the forearm's and hand's own answers: the hand hung half way to face and breast. It is full again, and those two are told apart by the trunk.
- A whip-back of the struck braid before it rears: it ate the throw of the blow (7.6 px down to 3.0). Without it, 11.1.
- Tresses raised 30 degrees: they rolled into balls. Now 23.
- Hips swung in the arrival with the legs left alone: the feet slide.

## Numbers (before any tuning > now)

| Row | goes % | still % | other |
|---|---|---|---|
| stand:12 | 20.6 > 29.2 | 94 > 77 | |
| speak | 9.6 > 14.1 | 100 > 28 | snap 2 > 13 |
| arrive | 15.7 > 27.1 | 72 > 32 | slid 0.13 > 0.30 m (1.07 as I found it) |
| phase | 12.7 > 39.4 | 83 > 22 | slid 0.05 > 0.04 m |
| coil | 33.9 > 41.2 | 53 > 9 | |
| glance | 16.6 > 20.6 | 20 > 6 | |
| portrait | 30.2 > 34.3 | 1 > 0 | slid 0.07 > 0.12 m |
| strike_2 | 30.3 > 38.5 | 9 > 0 | snap 40 > 22 |
| dance_2 | 48.4 > 49.8 | 3 > 0 | |

- Strike, dance and tresses measure much as they did.
- Dead bones are 1 to 3 % throughout (speak 2 > 3).
- Feet slide 0.03 to 0.12 m in the blows.

**Pixels by wounds, the whole body at most** (from in front):

| Part | Before > now | Part | Before > now |
|---|---|---|---|
| head | 7.9 > 9.6 | thigh | 7.6 > 10.0 |
| jaw | 5.9 > 9.8 | shin | 7.5 > 12.3 |
| breast | 4.5 > 13.6 | foot | 6.2 > 12.6 |
| hips | 5.3 > 13.8 | braid L | 3.8 > 13.1 |
| upper arm | 6.9 > 10.3 | braid R | 3.3 > 12.1 |
| forearm | 6.7 > 10.9 | tresses | 3.9 > 16.2 |
| hand | 5.8 > 13.7 | | |

**The struck place, soon:**
- More: braid L 4.8 > 11.1, braid R 1.8 > 3.3, hips 1.8 > 5.1, breast 2.6 > 4.1.
- Less: upper arm 3.0 > 2.6, jaw 7.6 > 5.5, hand 6.0 > 5.0, tresses 6.6 > 5.6.

## What still falls short
- Her clips themselves bend joints 4, 5 and 8 of the eight-jointed ropes by 30 to 50 degrees, so close to a faint corner is left.
- From in front, upper arm and forearm look alike for the first half second and more, until the nails come up.
- A cut braid or tress moves little but the struck rope until about frame 13.
- As she backs away, her hair blows over her face, as before.
- In death some tresses go under the floor by 10.7 % of her height (10.5 % in the clip alone).
- Snaps left: 39 at footL@34 in gorgon_strike (39 before tuning too), and 29 at toeR@110 in `back`.
- Feet slide 0.64 m in `back` and 0.28 m in `aside` (the clips alone: 1.74 and 1.24). I did not work on that.

## Engine (nothing touched)
1. **The film tool cannot compare `bends`.** In tools/motion_strips.mjs, `--was` and `--pair` put the same `bends` on every row, because `chainsOf` (src/render/models/modelPose.ts) keeps them by the model.
   - The `before` rows of her final sheets therefore already show the mended hair.
   - For the old hair see r1_life.png and r1_acts.png in her film folder, or film with the `bends` line taken out of her file. This touches only the comparison.
2. **Hips moved in `adds` of an act marked `whole` slide the feet silently.** `node tools/motion_strips.mjs - <id> act:arrive --measure` shows it under "feet slid". It is worth running on every body with hip strokes in its arrival: charles_le_sorcier gives 0.34 m, keziah_mason 0.17.

## Row for docs/BOSS_MOTION.md (replaces line 231)
| Medusa | her hair stood in corners like bent wire, and she under it like a post | still as a portrait, the weight on one hip and a hand before her, and all the life in her hair: it tightens about her head, and a braid comes to her cheek; she goes low and quick as a cat under a level head | her face is turned, and comes back to you from under her brows; struck in the thigh she makes you a curtsey, in the forearm she shows her nails, in the hand she puts it to her mouth; cut in the hair, it rears and strikes of itself, and she hardly minds |