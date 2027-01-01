# medusa_gorgon (src/data/motion/bosses/medusa_gorgon.ts, 380 lines; 33 before any tuning)

All her tests pass (bossMotion, bossWounds incl. "in a way of its own", bossSmooth, bossFeet, bossHands, bossGround, bossMade, bossTrails, bossSole, bossAir), and tsc has nothing on her file. Films: film/medusa_gorgon/final_life.png, final_acts.png, final_blows.png, final_wounds.png; also r3_p.png (the player's view), r2_st.png (24 s of waiting, and @1).

## What was wrong
- Her hair stood in corners: as she waited, arrived, spoke or stopped, each rope broke at every joint into squares and hexagons of wire (stand 400-700, arrive 90-240, speak 49-180). Before any tuning too.
- She waited as a statue with both hands at her sides (94 % still); arrival 72 % still, phase 83 %, speech 100 %; the glance and the coil stirred nothing below her neck.
- Wounds: one lean back for all; hips, chest, upper arm, braids and tresses moved the whole of her 3 to 7 pixels at most. A struck braid showed 1.8 px.
- In what the helper before me left: her feet slid 1.07 m in the arrival (nothing holds feet in an act marked `whole`, and the hips were swung there); forearm and hand answered alike (the other hand on it, nothing else seen); breast lost from in front (all of it in depth).

## What she does now
- Hair: `bends` of 14 degrees on joints 2-8 of every rope: it goes in curves, still comes late, still streams as she runs.
- Waits with the weight on one hip, shoulders laid the other way, a hand before her waist. Habits: the hair tightens up about her head and lies out again; a braid comes to her cheek and she puts up a finger to it; she eases from hip to hip; head laid over, eyes from under the brows; nails out and in; from the second phase the measure of the Roodmas dance.
- Arrival: hand to the ropes, then held out to you, then drawn to her throat as the hair tightens; each from one hip to the other, the knee of the free leg giving, feet standing (`poised`: her legs are keyed back under her).
- Phase: folds over her crossed arms, then rises with arms, palms and face up. Speech: one hand turns over before her. Stagger: thrown off her feet, one arm out. Death: her hands go up to the hair as it falls; one goes a little way after it.
- Blows: coil (hands lift as one lets a hound go, and close as it has you), glance (a hand held out, head laid over, draws you), portrait (hand up under the coil, the whole body round after the braid), and the recoveries of both strikes, the dance and the tresses. Nothing of it lies in hit frames.
- Wounds: head: struck aside, hand to face, eyes back first. Jaw: chin knocked up, brought down with a hiss. Breast: drawn up like a bow, one hand to it, the other arm thrown out behind. Hips: doubled over, all the hair comes over her head. Upper arm: turned by it as in the dance. Forearm: held, and then up beside her head with crooked nails. Hand: stoops over it and brings it to her mouth. Thigh: a curtsey. Shin: swept, both arms out as on a rope. Foot: off the floor, arms drawn in. Braid: rears over her shoulder and strikes at the air, she puts a hand to it. Tresses: all of it on end, and she looks out of it.

## Tried and thrown away
- `guard` 0.45, so that forearm and hand show their own: the hand then hangs half way to face and breast. Back to full; those two are told apart by the trunk instead.
- A whip-back of the struck braid before it rears: it ate the throw of the blow (7.6 px down to 3.0). Now 11.1.
- Tresses raised 30 degrees: rolled up into balls. 23.
- Hips swung in the arrival with feet left alone: slides.

## Numbers (first version > now)
- stand: goes 20.6 > 29.2 %, still 94 > 77 %. Speak: 9.6 > 14.1 %, still 100 > 28 %. Arrive: 15.7 > 27.1 %, still 72 > 32 %, slid 0.13 > 0.30 m (1.07 as I took it up). Phase: 12.7 > 39.4 %, still 83 > 22 %, slid 0.05 > 0.04.
- coil: 33.9 > 41.2 %, still 53 > 9 %. Glance: 16.6 > 20.6 %, still 20 > 6 %. Portrait 30.2 > 34.3 %. Strike_2 30.3 > 38.5 %, snap 40 > 22. Dance_2 48.4 > 49.8 %. Tresses, dance, strike: as before but for the recovery.
- dead bones 1 to 3 % throughout (speak 2 > 3). Feet in blows 0.03 to 0.12 m (portrait 0.07 > 0.12).
- pixels by wounds, whole body at most: head 7.9 > 9.6, jaw 5.9 > 9.8, breast 4.5 > 13.6, hips 5.3 > 13.8, upper arm 6.9 > 10.3, forearm 6.7 > 10.9, hand 5.8 > 13.7, thigh 7.6 > 10.0, shin 7.5 > 12.3, foot 6.2 > 12.6, braid L 3.8 > 13.1, braid R 3.3 > 12.1, tresses 3.9 > 16.2. Struck place soon: braid L 4.8 > 11.1, braid R 1.8 > 3.3, hips 1.8 > 5.1, breast 2.6 > 4.1; a little less: upper arm 3.0 > 2.6, jaw 7.6 > 5.5, hand 6.0 > 5.0.

## What falls short
- The ropes have eight joints and her clips bend some of them by 30 to 50 degrees (joints 4, 5 and 8), so from close by a faint corner is left: that is the model's.
- Upper arm and forearm are alike for the first half second from in front, until the nails come up.
- The braid wounds answer with the hair from about frame 13 on; in the first frames only the struck rope goes.
- Backing away from you (`back`) her hair blows over her face, as before.
- In death some tresses go 10 % of her height under the floor (tress78@60), as her clip has it (10.5 % before).
- Snap 39 at footL@34 in gorgon_strike and 29 at toeR@110 in `back`: the first was there before (39), neither is from her strokes.

## For the engine (nothing touched)
1. tools/motion_strips.mjs: `--was` and `--pair` cannot show a change of `bends`: chainsOf (src/render/models/modelPose.ts) keeps the numbers by the model, so all rows wear the same ones. The `before` rows of her final sheets therefore show the mended hair. To see the old hair: film/medusa_gorgon/r1_life.png and r1_acts.png, or film with the line `bends` taken out. In the game it is right.
2. In an act marked `whole` no foot is held, so hips moved in `adds` slide them silently: `node tools/motion_strips.mjs - <id> act:arrive --measure` says it (feet slid). Worth a look for others with hip strokes in an arrival.

## Row for docs/BOSS_MOTION.md
| Medusa | her hair stood in corners like bent wire, and she under it like a post | still as a portrait, the weight on one hip and a hand before her, and all the life in her hair: it tightens about her head, and a braid comes to her cheek; she goes low and quick as a cat under a level head | her face is turned and comes back eyes first; struck in the thigh she makes you a curtsey, in the forearm she shows her nails, in the hand she puts it to her mouth; cut in the hair, it rears and strikes of itself, and she hardly minds |
