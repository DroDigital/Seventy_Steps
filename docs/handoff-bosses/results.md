# wf_a1da2328-808

# Cause A, the onset of a wound: mended for 55 of 56 bodies (Zann's window hardly changed, it was quick already)

It is on branch `work/e2` in `/home/user/ss_e2`, 12 commits on top of `1f8ba443b`, all committed and not pushed. `tests/boss*`, `tests/model*` and `tests/life*` pass (2897 tests), and `npx tsc --noEmit` and `check:shell` are clean. I checked it with the strip tool and by measurement, **not in the running game**.

## The cause
Every struck joint was given speed and left to its spring. A spring is furthest off a quarter of its turn later: about six pictures for a man, half a second for a giant. The fight's pause (3 to 4 pictures) therefore held the body where it had not yet moved. Four other things made it worse:
- The ring of a dent ran from the struck place to the nearest joint before anything showed.
- A struck foot rose on the slow curve of an ordinary step, or not at all if its clip was just lifting it.
- A blow on the tails of a coat stopped in the cloth.
- The skin at the foot of a mass is held to the floor, so it stayed still.

## The mend
1. **The jolt (`life/jolt.ts`, new).**
   - What is struck is driven off at once: 53 % in the first picture, 90 % in the third.
   - It is held for the length of the pause, then let go from rest on its own spring. The body's own answer grows out of it.
   - The trunk of a giant takes longer, by its weight; the limb or flesh the blade found does not.
2. **The very place goes far enough to be seen (`throw.ts`).** The nearest joints turn further for it, but only where the blow has a lever, so a breast is not wrung round. The flesh gives the rest (`life/shove.ts`, new). Wood is not shoved.
3. **Masses (`flesh.ts`, `skinSole.ts`).** The dent is there at once where the blade went. Low down, a lobe of the foot flinches in and up.
4. **Legs.**
   - The knee bends at once and the hips drop after it.
   - A foot, a paw in the air or a cane is knocked from under the body and set down with care.
   - A blade through a coat finds the leg inside it.
5. **The guarding hand** sets out softly (`HANDS.sets`), so the jolt reads as the blow's and the hand as the body's.
6. **The Outsider.** His trousers were hung in part on his coat tails and flew out like a sheet. That is put right in his data.

**Why this way and not another:**
- Stiffer springs peak sooner but shiver, and come back before the pause is over.
- Only more force makes the late peak bigger, not earlier.
- A "struck" clip per body would be 56 clips that know neither the place nor the way of the blow.
- I tried blending joints for the guarding hand. It made `bossSmooth` worse, so I took it out.

## Files
- **New:** `src/render/models/life/jolt.ts`, `src/render/models/life/shove.ts`, `tests/bossOnset.test.ts`.
- **Changed in `src/render/models/life`:** `hurt.ts`, `throw.ts`, `flesh.ts`, `guard.ts`, `mass.ts`, `modelLife.ts`, `feet.ts`.
- **Changed elsewhere:** `src/render/models/skinSole.ts`, `src/data/motion/woundTuning.ts`, `src/data/motion/bosses/the_outsider.ts`, `tools/motion/rows.mjs`, `tools/motion/skin.mjs`, `docs/BOSS_MOTION.md`, `docs/MAP.md`.

**For the join with cause B:** `feet.ts` is the file both trees touch. My change there is small: `Step.starts`, the longer `snatch()`, and the line with `cut`. A trial `git merge-tree` with the committed `work/e3` showed no conflict markers; what was uncommitted there I did not see.

## Commits
- `b6e79bd5f` the jolt
- `c18e9a60a` what lies on the ground; the flesh of a leg last
- `c89e50a7a` breast, wood, the soft hand
- `f59fce9b4` masses
- `76b8f3087` the struck foot
- `1b35dd7e1` hips after the leg; the Outsider's trousers
- `fdb466d38` paw in the air, cane
- `035eab1ef` coat and leg
- `915ec6daa` the test
- `cc2d386a3` docs
- `9ed345782` a giant's leg takes its weight's time
- `95dd187ba` docs, one figure put right

## How far the struck place has gone, before → after
Pixels of the 640x360 picture at the investigator's lens, against the same play without a wound. Each figure is the median over the body's parts, for a plain blow from the front. The last column is the body's weakest part now, at frame 4.

| Body | Frame 2 | Frame 4 | Weakest part, frame 4 |
|---|---|---|---|
| ancient_ones | 0.5 → 5.2 | 1.2 → 8.2 | cloth 1.1 → 7.0 |
| azathoth | 5.0 → 12.6 | 8.4 → 22.2 | domes 2.0 → 3.7 |
| black_man | 2.1 → 7.1 | 4.0 → 12.1 | thighR 2.2 → 7.3 |
| bokrug | 2.6 → 8.6 | 4.4 → 12.5 | tail 1.6 → 6.1 |
| brown_jenkin | 9.6 → 10.1 | 13.9 → 14.6 | hindL 5.7 → 6.2 |
| charles_le_sorcier | 3.6 → 6.3 | 5.8 → 9.6 | sleeveL 5.2 → 6.1 |
| colossus_pyramids | 2.0 → 5.9 | 3.9 → 9.8 | tail 2.2 → 2.4 |
| colour_out_of_space | 5.2 → 15.0 | 12.3 → 23.9 | stream 9.9 → 15.3 |
| cthulhu | 1.8 → 7.4 | 3.7 → 11.9 | stalk 2.4 → 7.1 |
| curwen_pit_thing | 3.1 → 5.8 | 5.3 → 7.6 | trunk 0.0 → 0.0 (see below) |
| daemon_pipers | 1.9 → 4.2 | 6.7 → 8.0 | flute_a 1.3 → 2.9 |
| dr_munoz | 2.2 → 5.4 | 4.2 → 8.5 | thighR 2.0 → 5.6 |
| dunwich_horror | 3.9 → 12.0 | 5.4 → 17.1 | trunkL2 4.7 → 3.4 |
| edward_hutchinson | 2.6 → 4.7 | 4.3 → 8.1 | foreR 1.2 → 1.8 |
| ephraim_waite | 2.4 → 5.8 | 4.4 → 9.1 | coat 4.8 → 3.8 |
| father_dagon | 4.5 → 9.2 | 8.9 → 14.1 | tailEnd 2.7 → 5.2 |
| flying_polyp | 3.9 → 8.7 | 9.3 → 16.8 | mass 4.0 → 13.5 |
| flying_polyp_boss | 3.3 → 10.1 | 6.5 → 18.7 | podR1 4.4 → 12.6 |
| ghatanothoa | 0.7 → 5.3 | 1.9 → 7.3 | skirtR3 1.3 → 4.1 |
| great_ones | 2.4 → 7.4 | 4.6 → 10.5 | armL 4.6 → 7.6 |
| hastur | 4.5 → 7.7 | 8.3 → 14.6 | tatters 4.4 → 9.0 |
| haunter_of_the_dark | 4.6 → 12.1 | 8.2 → 17.9 | mass 8.2 → 17.9 |
| high_priest | 1.8 → 6.6 | 4.5 → 11.6 | robe 2.5 → 3.8 |
| high_priest_eldritch | 2.9 → 6.0 | 4.5 → 8.9 | lamp 1.1 → 1.1 (see below) |
| hypnos | 2.5 → 9.9 | 4.0 → 14.9 | thighR 4.0 → 8.3 |
| joseph_curwen | 3.4 → 7.1 | 6.0 → 10.2 | thighR 2.1 → 6.1 |
| keziah_mason | 4.0 → 7.2 | 6.3 → 10.1 | thighR 1.9 → 6.5 |
| lilith | 5.4 → 8.5 | 8.2 → 12.8 | thighR 4.3 → 9.0 |
| martins_beach_horror | 3.4 → 7.4 | 7.1 → 12.6 | rope 0.9 → 1.2 |
| medusa_gorgon | 3.3 → 6.1 | 6.1 → 9.2 | braidR 2.6 → 4.6 |
| mother_hydra | 4.1 → 16.5 | 6.9 → 25.3 | skirt 6.0 → 7.3 |
| nug | 2.8 → 8.7 | 5.3 → 15.9 | tentacles 2.3 → 7.8 |
| nyarlathotep | 2.3 → 6.7 | 4.7 → 12.1 | screen 2.6 → 4.5 |
| nyarlathotep_eldritch | 2.3 → 6.8 | 5.9 → 12.9 | arm4 1.5 → 2.9 |
| other_gods | 2.9 → 9.7 | 5.4 → 16.7 | armRR 3.9 → 10.1 |
| rhan_tegoth | 2.4 → 7.2 | 4.4 → 12.1 | limbL2 1.5 → 6.9 |
| shoggoth | 2.0 → 17.8 | 5.4 → 20.3 | eyes 4.7 → 11.1 |
| shoggoth_boss | 1.1 → 30.0 | 4.8 → 41.6 | maw 8.6 → 12.1 |
| shub_niggurath | 1.8 → 6.0 | 3.4 → 9.3 | vapour 0.8 → 1.6 |
| shunned_house_entity | 4.1 → 10.8 | 10.5 → 17.1 | creep 6.8 → 9.3 |
| simon_orne | 3.0 → 5.7 | 4.5 → 9.0 | thighR 1.7 → 5.2 |
| terrible_old_man | 2.5 → 5.9 | 5.2 → 9.2 | armL 3.7 → 5.9 |
| the_hound | 5.3 → 8.3 | 10.0 → 12.6 | tail 3.1 → 4.4 |
| the_outsider | 2.6 → 7.4 | 5.0 → 11.6 | jaw 4.5 → 7.5 |
| the_unnamable | 6.2 → 8.9 | 9.8 → 13.9 | handR 7.2 → 9.2 |
| tsathoggua | 3.1 → 7.4 | 5.9 → 10.9 | forefootR 1.0 → 7.5 |
| umr_at_tawil | 1.4 → 9.2 | 3.2 → 16.4 | shroud 3.9 → 8.8 |
| whisperer | 3.2 → 5.5 | 6.0 → 9.5 | chair 2.4 → 6.4 |
| whisperer_eldritch | 3.8 → 7.8 | 7.8 → 14.5 | feelers 4.1 → 4.7 |
| wilbur_whateley | 4.2 → 7.2 | 7.1 → 11.9 | feelers 1.5 → 1.9 |
| yeb | 4.9 → 9.4 | 8.7 → 14.5 | supports 2.0 → 9.6 |
| yig | 6.7 → 11.5 | 12.9 → 22.2 | coil 0.1 → 9.2 |
| yog_sothoth | 6.7 → 12.5 | 13.0 → 24.3 | globe_1 12.2 → 13.5 |
| zann_window_thing | 11.3 → 11.3 | 18.8 → 18.8 | shutter 4.1 → 6.5 |
| zkauba | 2.9 → 6.2 | 4.9 → 9.2 | clawL 2.0 → 5.4 |
| zkauba_eldritch | 4.9 → 8.1 | 6.5 → 13.2 | armLowR 5.8 → 7.9 |

Over all 56, the middle body goes 3.1 → 7.4 px at frame 2 and 5.8 → 12.5 at frame 4. Of 789 parts, those that had gone less than 3 px fell from 381 to 23 at frame 2, and from 148 to 9 at frame 4.

## Films
They are in `/tmp/claude-0/s/943920240105/scratchpad/film/round2/onset/`. Sheets with two rows a body have WAS over NOW.
- `r1_men_robes.png`: Muñoz, Medusa
- `r1b_robes_giants.png`: High Priest, Hastur, Cthulhu
- `r2_beasts_giants.png`: Tsathoggua, Bokrug, Hydra
- `r3_serpent_mass_vapour_rat.png`: Yig, Shoggoth, Shunned House, Jenkin, polyp
- `r4_players_eye.png`: the investigator's view of Cthulhu, Hastur, Hydra, Dunwich
- `r5_heavy.png`: heavy blows on Orne and Dagon, and a plain one on Keziah
- `r6_feet_final.png`: struck feet of the Outsider, the Other Gods, Dagon
- `r7_in_a_blow.png`: Orne and Dagon struck in the midst of their own blow
- `h2.png`: coats, and the old man's cane
- `a*` to `h1`: the earlier rounds

**Look first at** Muñoz in `r1`, the Shoggoth in `r3` and `r6`. About 30 bodies were looked at; the rest are only measured.

## Tests
- **The suites:** all 89 files that the everyday mode runs pass (1782 + 1115 tests), and so do 8 neighbouring files (84 tests). `bossBot`, `bossFxAudit` and `bossStand` are not run by the everyday mode, so I did not run them. I did not run the whole of `npm run check`.
- **No threshold in an existing test was changed.** Every test that failed on the way was mended at its cause: Muñoz's hand, the flute, the Whisperer's chair, Ephraim's flank, the Other Gods' thigh.
- **New: `tests/bossOnset.test.ts`**, 115 tests, 31 s. 57 of them fail on the old code. It holds that:
  - each part is off within two pictures and seen within four;
  - it is there as the fight stops, and is let go from rest;
  - a giant's trunk does not jump for a cut in the arm;
  - a struck foot or cane comes down again, and a coat lets the blade through to the leg;
  - a blow struck four pictures before it lands still lands within 8 % of the body's height.
- **Its exceptions, by name:** the curtains, casements and shutter of Zann's window, the eldritch High Priest's lamp, and Hutchinson's cloak. Brown Jenkin may be off by 6 cm in the midst of a blow (he was off by as much before).

## What it costs
Nothing I could measure. In CPU time for a picture with a live wound, before and after: the Outsider 111 to 114 µs and 88 to 109, Cthulhu 541 to 561 and 482 to 495, the great Shoggoth 243 to 247 and 233 to 275. That is within the noise of a busy machine.

## What is still not right
- **Not seen in the running game.** The strip tool does not stop for the fight's pause. That the jolt hangs in it follows from the timing and the test, not from a film. It wants one look with `boss_life_shots`, and a hand on the controls.
- **Slight to the eye although the numbers doubled:** Hastur's robe, Cthulhu's breast behind his feelers, and the heads and chests of Dagon and Keziah.
- **Parts that still hardly answer by frame 4:** Hutchinson's right forearm in its sleeve, Wilbur's feelers, the Colossus's tail, the rope at Martin's Beach, Shub-Niggurath's vapour, and the eldritch Nyarlathotep's fourth and fifth arms.
- **Slightly less than before at frame 4:** Ephraim's coat (4.8 → 3.8; the leg in it now gives instead) and one trunk of the Dunwich Horror (4.7 → 3.4).
- **Two zeros that are not faults of the motion:** the lamp is put away while he stands, and the pit thing's "trunk" is measured on a still rim while its body does go.

## Text for docs/DECISIONS.md
> **2027-01-02, the onset of a wound (the great adversaries).** The judges of the films, of nearly every body: "the first 6 to 12 frames show nothing, then a slow soft answer ... a hit reads as a remembered pain and not as an impact".
> *Cause:* a struck joint was given speed and left to its spring, which is furthest off a quarter of its turn later (six pictures for a man, half a second for a giant), so that the fight's own pause held the body where it had not yet moved.
> *Chosen:* what is struck is driven off at once (half in the first picture, nine tenths in the third), hangs there as long as the blow does, and is let go from rest (`life/jolt.ts`); the very place goes at least so far that it is seen, by its nearest joints and, where those have no lever, by its flesh (`life/shove.ts`); a mass is dented where the blade went and its foot flinches; a struck leg gives, its foot or a cane is knocked from under it; a blade goes through the tails of a coat into the leg.
> *Not chosen:* stiffer springs (they shiver, and are back before the pause is over), more force (bigger, not sooner), a clip for each body (it knows neither the place nor the way of the blow).
> *Measured,* at 640x360, the middle of the 56 bodies: the struck place has gone 7.4 pixels two pictures after the blow (3.1 before) and 12.5 after four (5.8). Of 789 parts, 9 go less than 3 pixels by the fourth picture (148 before). No cost that could be measured. `tests/bossOnset.test.ts` holds it; no older test was loosened.
> *Fell short:* Hastur's robe and Cthulhu's breast are still slight to the eye; Hutchinson's forearm in its sleeve, Wilbur's feelers, the Colossus's tail and the rope at Martin's Beach hardly answer. Filmed with the strip tool, not yet in the running game.

## Text for CHANGELOG.md (Unreleased)
> - The great horrors feel your blows when they land: what you strike is knocked aside at once, the way your weapon went, and hangs there for the instant the fight holds its breath, before the body answers. Heads are knocked aside, knees buckle, feet and the old man's cane are knocked from under them, and a shoggoth caves in where the blade went.
> - A cut through the skirts of a coat now finds the leg inside it.
> - The Outsider's trousers no longer fly out with the tails of his coat.

---

# wf_a1da2328-808

CAUSE B (turn on the spot, sidestep, stagger), all 56 bodies. Branch work/e3 in /home/user/ss_e3, HEAD 8377465f0, tree clean, not pushed.

STATUS
- All three are mended at the cause.
- **One test is red because of my change: `tests/bossSolid.test.ts`, the_hound, "moves him only where a part is".** Someone standing clear is moved 0.064 m in a step; the limit is 0.03. It passes on the base 1f8ba443b. I did not touch the test or its threshold. See TESTS: this needs a decision before the merge.
- I judged by films and measures only. Nobody has seen this in the running game, and there has been no new round of blind judges.

CORRECTION TO THE BRIEF: "picture only" no longer quite holds. Since the merge with main, what a blade finds and what holds the investigator off come from the drawn body when it is near him (`src/systems/drawnPose.ts`). I changed nothing in `src/systems`, no hit frames and no damage, but the motion moves the solid parts.

## 1. The turn (turn:own)
**Cause**
- HEFT laid the chest behind the facing together with the hips, and the gaze replaced the lead the clip's head had. Judged engine: hips -13 to -20 degrees, chest about 0 (clip +5 to +15).
- The look came late, and bodies without a head bone had no lead at all.
- The film row itself left the quarry behind as the body turned.

**Mend**
- The chest goes before the facing (`HEFT.leads/led/winds`), with a bank and a dip of the knees. What is part of a place does not bank.
- The look hurries when the quarry has gone round it, and goes over the shoulder it turns to (`GAZE.lost/finds`).
- The last step is set down where it will stand; a giant's small steps are quicker (`FEET.sooner`).
- `Motion.wheels` gives bodies with a ring of limbs more and smaller steps (Shub 1.5, Ghatanothoa 1.6, Yog 1.6).
- Film row mended in `tools/motion/play.mjs`.

**Head (or chest*) before the facing, degrees, at ticks 9/18/24**

| body | clip | judged | now | sheet |
|---|---|---|---|---|
| father_dagon | -4/-5/-5 | -2/2/6 | 3/11/16 | turn_a |
| yig | 13/16/16 | 15/34/44 | 32/50/56 | turn_a |
| shub_niggurath* | 13/12/11 | 0/3/5 | 8/17/19 | turn_a |
| shoggoth* | 5/-6/4 | -5/-4/-6 | 6/11/10 | turn_b |
| rhan_tegoth | 10/8/9 | 5/21/35 | 16/33/45 | turn_b |
| other_gods | -1/-27/4 | -1/-12/-26 | -4/-12/-23 | turn_b |
| ghatanothoa* | 2/4/-1 | -4/-5/-4 | 1/7/7 | turn_b, ghat2 |
| dunwich_horror | -18/-20/-21 | -8/-15/-17 | 1/1/3 | turn_c |
| bokrug | 4/-5/-3 | 0/3/12 | 21/35/41 | turn_c |
| zkauba_eldritch | -1/-1/17 | 54/57/64 | 63/58/64 | turn_c |
| yog_sothoth* | 0/0/0 | -4/-8/-11 | 2/1/0 | turn_c |
| wilbur_whateley | 8/9/9 | -1/1/2 | 24/40/45 | turn_d |
| the_outsider | 3/3/3 | -2/0/5 | 28/46/50 | turn_d |
| nyarlathotep_eldritch | 42/35/32 | 14/19/23 | 27/37/42 | turn_d |
| nyarlathotep | 14/9/10 | 8/18/24 | 20/38/45 | turn_d |
| keziah_mason | 4/5/5 | 0/0/13 | 45/53/54 | turn_e |
| haunter_of_the_dark | 5/-6/-4 | 11/21/24 | 24/31/33 | turn_e |
| flying_polyp_boss* | 1/0/0 | -7/-10/-10 | 1/2/4 | turn_e |
| cthulhu | 4/8/9 | 0/2/3 | 2/5/7 | turn_e |
| colossus_pyramids | 16/20/19 | 1/4/5 | 4/11/12 | turn_f |
| charles_le_sorcier | 4/5/5 | -1/1/1 | 33/48/51 | turn_f |
| brown_jenkin | -52/-52/-51 | 28/68/120 | 30/69/119 | turn_f |
| whisperer_eldritch | 2/5/7 | 17/28/32 | 22/31/33 | turn_f |

What became of them:
- Most now lead clearly with the head, or with the top of the body.
- Modest: cthulhu, colossus_pyramids (ends on four feet), dunwich_horror, flying_polyp_boss.
- Hardly changed: other_gods (mindless, looks for nobody; its hips still trail it), yog_sothoth, brown_jenkin.

## 2. The stagger (react:stagger)
**Cause**
- The blend took up the new clip's own first speed, so the body eased from rest, for up to half a second in a giant.
- The gaze held the head on the quarry and undid the clip's throw.

**Mend**
- Reactions and evades start at once, with a short blend (`modelPlayer.ts`).
- The look lets go while the body reels (`GAZE.reels`), and grips let go at once (`GRIPS.flung`).
- Umr bows; Dagon's arms no longer fly up.

**How far the body has gone at ticks 2/4/6, thousandths of its height**

| body | clip | judged | now | sheet |
|---|---|---|---|---|
| umr_at_tawil | 20/33/36 | 4/9/22 | 20/31/34 | stag_a |
| rhan_tegoth | 71/116/131 | 16/42/75 | 64/106/128 | stag_a |
| nyarlathotep_eldritch | 20/43/70 | 8/29/57 | 17/44/73 | stag_a |
| father_dagon | 64/106/123 | 19/41/59 | 61/102/122 | stag_a |
| dunwich_horror | 10/26/39 | 3/11/16 | 11/27/36 | stag_b |
| curwen_pit_thing | 72/120/132 | 20/51/83 | 47/99/120 | stag_b |
| zkauba_eldritch | 84/133/137 | 37/86/114 | 84/134/138 | stag_b |
| shoggoth | 44/105/150 | 18/66/113 | 39/92/133 | stag_b |
| shoggoth_boss | 42/95/131 | 14/47/72 | 42/94/123 | stag_c |
| hypnos | 63/103/124 | 23/60/96 | 58/97/118 | stag_c |
| high_priest_eldritch | 55/76/77 | 15/30/53 | 50/69/77 | stag_c |
| brown_jenkin | 286/583/851 | 258/613/847 | 419/785/920 | stag_c |

Cthulhu, Orne, Bokrug and Azathoth are in s5.

## 3. The sidestep (dodge)
**Cause**
- Every size got the same leap, at full pace from the first frame, with both feet up by frame 3.
- The arms were held out fixed. Bodies with an evade clip had their arms thrown twice over.

**Mend** (`slip.ts` rewritten)
- It sinks; the hind foot stays planted till its leg is stretched; the front foot lands when it reaches; giants stride with one foot always down.
- The arms are weights, left behind and then carried past.
- `slips` under 1 keeps the feet under a robe or an old body. `aside` holds a body's own strokes. `plants` sets a raised hand down.

**Each body** (sheets dodge_a to dodge_d, all refilmed late; later changes touch no row in them)
- shub_niggurath, zkauba_eldritch, whisperer: quieter, with a gather.
- yig: leans, his coil trails and is drawn up quicker.
- the_outsider, simon_orne (also d6): gather, push, landing.
- terrible_old_man: a low hop bent over the planted cane.
- nyarlathotep_eldritch: sinks and heaves, with strokes of its own.
- nyarlathotep, edward_hutchinson: glide, the hem trails.
- high_priest_eldritch: goes off both hands (hp.png).
- father_dagon: one stride, a foot always down (also d6).
- hypnos: his near arm swings 49 degrees at most (was 57 to 63; clip 33).
- curwen_pit_thing: stays in its pit, heaves, does not bank.
- keziah_mason, not in the tally: her legs no longer kick out from under her gown (d8).

## FILMS
In /tmp/claude-0/s/943920240105/scratchpad/film/round2/F/. Rows are clip alone (labelled "before"), life as judged ("now"), and life as mended (no label). Earlier rounds are in /tmp/claude-0/s/943920240105/scratchpad/film/round2/B/.

## FEET AND SNAPS
- **Turn:** a foot slides 39.9% of the height on average in the clips, 10.8 as judged, 10.1 now (36 bodies with legs).
- **One is worse on that measure:** martins_beach_horror, 73 to 84%. In its trace, a foot that is down moves 0 to 4 mm a tick in both trees; the rise is a low swing that my measure counts as slide.
- **Sidestep:** 0 to 5% now (clips 23 to 111%) for the 12 measured. nyarlathotep_eldritch went from 1 to 4, the_outsider from 1 to 3; the others moved by 1 at most.
- **Snaps:** `bossSmooth`, `bossFeet` and `bossSole` pass, thresholds untouched.

## TESTS
- `npx tsc --noEmit`: clean.
- All `tests/boss*` and `tests/model*` of the everyday set, in two halves at 8c0481e7f: 2905 of 2916 pass. Only comments and docs changed after that.
- 10 failures were 30 s timeouts under load. Their 9 files pass when run by themselves (243 of 243).
- 1 is the real failure, the_hound.
- **New: `tests/bossLeads.test.ts`, 134 cases, all pass.** On the judged engine 75 fail (10 turns, 33 staggers, 32 sidesteps).
  - Not held by it: bodies in a place and daemon_pipers in the turn; those with an evade clip, in a place or without paired legs in the sidestep.
  - I set its push-off threshold at 4 frames (3 with a foot already up) after first trying 5, which some bodies missed. The judged engine reaches 3 at most.

**The hound's red test, measured**
- The test moves him 137 degrees round it every tick, so the hound turns up to 5.7 degrees a tick, back and forth. That alone sweeps its parts 8 to 14 cm.
- The base breaks the same rule at other places. Hound, 400 bearings: 65 of 6457 steps on the base (1.0%, most 0.118 m), 86 of 6502 now (1.3%, most 0.127 m). That may be a small real increase; I cannot rule it out.
- Nine bodies together, 40 bearings: 12 of 7322 on the base, 11 of 7323 now.
- I tried five variants of the lead and the look. None mended it and I kept none. I did not tune a number until the 24 samples passed.
- It stays red with /home/user/ss_e1's uncommitted changes joined on (tried in a scratch copy).
- **To decide, by whoever owns solid.ts:** limit in `solid.ts` how far a turning body may push someone who stood clear, or have the test allow for the body's own turn.

**For the session in /home/user/ss_e1:** its tree as I copied it fails "the_hound: a blow struck at its skin" (side 4) without any of my work.

## STILL NOT RIGHT
- A man's 3.2 m in about 16 frames is still a leap, with a flight between the feet. The Old Man hops; he does not really hobble.
- When it can be struck again (frame 12), a man is drawn 0.31 m behind the simulation (0.13 as judged) and Dagon 1.16 m (0.7). By frames 16 to 20 that is nearly gone. Near him it is struck where it is drawn.
- Ghatanothoa's arms lie flatter than in the clip, and Shub's tentacles still curl in a little.
- Seen, not mine, same in both trees: as its turn begins, martins_beach_horror brings one pad round 2 m in 5 ticks.

## FILES (commits 5265ef7b3, dae492051, 47fa49827, 7345f4528, 2849c0d74, 8c0481e7f, 2073276b1, 3c55efb6c, 8377465f0)
- `src/render/models/life/`: course, creep, feet, gaze, gesture, grips, heft, modelLife, place, serpent, slip, wheel
- `src/render/models/modelPlayer.ts`
- `src/data/motion/`: motionTuning, motionTypes, placeTuning, soleTuning
- `src/data/motion/bosses/`: dunwich_horror, edward_hutchinson, father_dagon, ghatanothoa, high_priest_eldritch, keziah_mason, nyarlathotep_eldritch, shub_niggurath, terrible_old_man, umr_at_tawil, yog_sothoth
- `tests/bossLeads.test.ts`, `tools/motion/play.mjs`, `docs/BOSS_MOTION.md`, `docs/MAP.md`
- hurt.ts, throw.ts, flesh.ts, guard.ts, woundTuning.ts, livingBodies.ts and modelViews.ts are untouched.

## TEXT FOR docs/DECISIONS.md
2027-01-02. **The turn, the stagger and the step aside: the life no longer rubs out what the clip had.** The author: "make sure the bosses feet/grounding never slides even when it turns on the spot", "make every boss react physically and anatomically in their own fitting correct best way". Judges shown the clips alone beside the same clips with the life over them liked the clips better in three things. In the turn the life laid the chest behind the facing and took the head's lead away: now the look goes first, the shoulders after it, the hips last, and bodies with a ring of limbs come round in more and smaller steps. In the stagger the blend eased in from rest and the gaze held the head on its quarry: now a blow lands at once and the head goes where it throws it. In the step aside all sizes made one leap at full pace from the first frame: now it sinks, drives itself off a foot that stands, and lands; giants stride; robes trail; the High Priest's other form goes off both hands. Measured: a man's head is 20 to 50 degrees before his facing a sixth of a second into a turn (it was about with it); a stagger has gone at least eight tenths as far as its clip a tenth of a second on (many had gone half or less); feet slide 10.1% of the height in a turn (10.8 before, 40 in the clips). `tests/bossLeads.test.ts` holds it; 75 of its 134 cases fail on the engine before. What fell short: a man still flies between his feet, for the simulation carries him 3.2 m in 14 frames; Ghatanothoa's arms lie flatter than in his clip; `tests/bossSolid.test.ts` fails for the Hound, which as it whips round can push one who stands clear of it by more than 3 cm in a frame: it did so before too, in 1.0% of the places tried, and now in 1.3%. Judged from films, not yet in the running game.

(Change the Hound's sentence once that is decided.)

## TEXT FOR CHANGELOG.md (Unreleased)
- The great adversaries turn to you head first: they look for you over the shoulder, their shoulders follow and their hips come last.
- A blow that staggers one throws it at once, and its head goes with the blow.
- They step out of your way with weight: they sink, push off a foot that stands, and land on bent knees. Giants stride, robes trail, and the Terrible Old Man hops aside over his cane.

Notes: /tmp/claude-0/s/943920240105/scratchpad/notes/clipsback.md. Measures: /tmp/claude-0/s/943920240105/scratchpad/e3/ (results in its log/ folder).

---

# wf_a1da2328-808

work/e3 is merged into work/e2 and committed, not pushed (head `0eb40750e`, tree clean). **One test is still red: the Hound in `tests/bossSolid.test.ts`. It needs a decision from whoever owns `solid`.** Everything else in tests/boss* and model* passes. I judged by films and measurements only; I did not open the running game.

## What clashed
- **In the text:** only `docs/MAP.md`, where both new tests stood in one line. Both are kept. Git merged `feet.ts`, `modelLife.ts` and `BOSS_MOTION.md` by itself; I read them through and they are sound.
- **In the motion:** a foot struck while it comes down from a step aside. e2 started a new step for it while e3's step aside was still setting it down, so it jumped 8 to 12% of the body's height.

## What I saw and mended
I filmed 22 bodies and looked at every sheet. The sheets are in `/tmp/claude-0/s/943920240105/scratchpad/film/round2/join/`; about half were shot with `--pair`, among them the one of the last mends, `f_mends.png`. I then measured all 56 bodies, each struck on every part:
- alone;
- with a stagger;
- before a blow of their own;
- before a stagger;
- at three moments of a step aside.

| Fault | New or old | Now |
|---|---|---|
| Struck foot jumps as it lands from a step aside | new in the join | the step aside sets it down (`feet.ts`) |
| High Priest's other form: the hand with the flute held up 24 pictures, then dropped | new since the base | a struck foot that is up in the air stays with its clip (`feet.ts`) |
| A hand leaves a wound for a blow in one picture (20 to 65% of height: Outsider, Old Man, Curwen, Lilith, Wilbur and others), and springs back after a reel | old | leaves and comes back as an arm does (`modelLife.ts`, `ANSWER.minds`) |
| Old Man, struck on his cane, hoisted 10% of his height in one picture | old, worse in the join | gone (`legs.ts`) |
| Medusa's elbow flips from behind her to before her breast | old | swings round (`guard.ts`, `HANDS.tips`) |
| Lesser shoggoth's limb thrown out of its body in a step aside (ten heights in the join) | old, far worse in the join | gone (`withdraw.ts`) |
| Great shoggoth's limb loses half its length in one picture | old | bud or limb is settled once, as it is struck (`withdraw.ts`) |

- **New test:** `tests/bossJoins.test.ts`, over every body, 169 cases. 27 of them fail on the base.
- **Film tool:** two new row words, `:staggers` and `:then=<move>/<ticks>`.
- **Docs:** `BOSS_MOTION.md`, `MAP.md` and `TOOLS.md` are up to date.

## Test results
- Two halves side by side, on the final commit: 1271 of 1271, and 1928 of 1929. There are no `tests/life*` files.
- `npx tsc --noEmit` and `npm run check:shell` are clean. I did not run the whole `npm run check`.
- `src/systems`, `livingBodies.ts`, `modelViews.ts`, `DECISIONS.md` and `CHANGELOG.md` are untouched.
- **The red one:** the_hound, "moves him only where a part is", 0.064 m against 0.03.
  - The test takes the parts as they are drawn, and the Hound now turns head first. In that step a part comes to where the man stands; he would be 3 cm inside it, so he is pushed.
  - That is well under the most a part may move him, which the test also checks. On the base, its random spots never met this case.
  - I loosened nothing. My proposal to the owner of `solid`: hold the 0.03 only where he is clear of every part both before and after the step.

## For those who now go through single bodies
1. Film with `--pair`. Part names differ from body to body, and a wrong one prints the list.
2. To see two things meet: `chest:front:heavy:staggers`, `armL:front:then=<move>/24`, `handR:front:in=evade/14`.
3. A blow of its own takes the hands off a wound in time for its strike. If a hand is late, look at `ANSWER.minds.before` first.
4. A cane or stick no longer counts when a body is lifted so that its feet clear the floor.
5. `shrinks.starts` is asked once, as the limb is struck. `plants: true` is for bodies that stand with one hand up.
6. `tests/bossJoins.test.ts` allows 7 to 9% of height over what the two things do alone. If it goes red after a change of data, film that very row.
7. Brown Jenkin, struck on the right foreleg: his left one flickers in ticks 32 to 38. It is old, about three pixels on a 16 cm rat, and not mended.
8. The Unnamable's right hand, the pit thing's hands and Yog-Sothoth's small globes still start quickly when struck in a step aside (9 to 15%), about as on the base.
9. The High Priest's other form slumps low for half a second when its right paw is struck in a step aside. I let it stand; look at it again.
10. Hard to see at the game's size: the first pictures of a wound in Dagon's chest and Hastur's mantle, and Cthulhu's shin behind his feelers.

## Text for DECISIONS.md
2027-01-02, the onset of a wound and the led turn brought together. Each was smooth by itself; the faults lay where two things meet. A hand on a wound now leaves it for a blow or a stagger as an arm does (`ANSWER.minds`), and its elbow comes round with it (`HANDS.tips`). A foot struck as it comes down from a step aside is set down by that step, and one held in the air stays with its clip. A stick no longer lifts the man who leans on it. A shoggoth's limb is a bud or a limb from the blow to the end of its answer. Measured over all 56 bodies, each part, in seven such meetings; held by `tests/bossJoins.test.ts` (27 of its 169 cases fail on the code before). Fell short: Brown Jenkin's left foreleg still flickers for six pictures after a wound in the right one; the Hound's case in `bossSolid` waits for a decision.

## Text for CHANGELOG.md
- The great adversaries no longer twitch where one movement runs into the next: a hand pressed to a wound goes smoothly into the next blow, a foot struck in a sidestep lands where it was going, and a shoggoth's limbs no longer snap or fly out of its body when you cut it as it dodges.