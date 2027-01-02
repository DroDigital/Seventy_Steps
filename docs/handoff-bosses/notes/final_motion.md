STATE: finished, committed on work/e2 in /home/user/ss_e2. HEAD is 6f80d8178, 43 commits since 3ce657a3e, tree clean, not pushed. docs/DECISIONS.md and CHANGELOG.md are untouched; their texts are at the end.
ONE RED LEFT, not ours: tests/bossSolid.test.ts the_hound ("7: stood clear", 0.064 > 0.03). It fails alone too. It tests the simulation; this round changed nothing in src/systems and nothing of the Hound. It passes at the head of /home/user/ss_e1, so it should go green when that branch is joined.

CHECKS
- All 94 files tests/boss*, model*, life* (3206 tests, 300 s timeout) were run once in two halves: 3193 passed, 13 failed. One is the Hound. The other 12 were real faults and are mended, with no threshold changed and none skipped.
- After the mends I ran the 94 files again with -t for the nine bodies touched. Two reds, both flying_polyp; mended; flying_polyp again over all files: 66 passed. There was no second unfiltered run of everything.
- bossCloth "stiff in its hand" (Keziah, Orne, Old Man): time, not fault. It passes with the long timeout.
- npx tsc --noEmit is clean at HEAD. check:shell was clean before the last polyp edit (data only).
- The 12 reds and their mends:
  - Nyarlathotep's idle moved his hips, against his "complete stillness" (two strokes taken out)
  - 'Umr at-Tawil's bow outlasted his stagger
  - the Whisperer's chair did not rock back in time
  - the Other Gods sat down too fast over a leg struck in a step aside
  - Hastur's hem went into the ground after two of his blows
  - wounds of the lesser polyp and of Zann's window began too late
  - both polyps were not driven the way of the blow, nor down over the cut limb (4 tests)
  - the shoggoth's eyes left its skin
- All 38 were looked at by me as contact sheets (stagger, turn, step aside, death against the clip alone, and two wounds): /tmp/claude-0/s/943920240105/scratchpad/film/round2/end/. Nothing plainly wrong is left. NOT done: a second blind judging, and a look in the running game. "At least as good as the clip" is my eye on film strips only.
- Cost of a frame: only Ghatanothoa got new work in the engine (two small passes over his sixteen arms while he creeps or turns). In the test rig about 2.0 ms a tick with it and without it; the difference is lost in the noise. The rest since the four helpers is data, bar Yig's coil and the joins of a wound with a blow; those I did not measure.
- Docs: docs/BOSS_MOTION.md has the table brought up to date (37 rows, the two polyps share one), the strewn arms and their test. docs/MAP.md already had strokes.ts and bossJoins.
- Two stray files of mine lie at the root of the disk, /tmp_a.png and /tmp_b.png. Removing them was refused by the safety check, so I left them; please delete them.

THE 38, WHAT IS DIFFERENT NOW
1. dunwich_horror: which leg was cut can be seen; the trunks join every blow and are thrown up before it sags.
2. rhan_tegoth: a wound in a limb is that limb's own; blows are gathered for.
3. ghatanothoa: laid arms bend as flesh, no zigzags (bend a frame while turning 200 to about 80, the clip has 76); a cut arm rolls in.
4. nug: each wound has its own shape; left forefoot no longer skinned to the hind one; goes down flat.
5. shub_niggurath: rears and comes down in her blows; shies from a cut hoof, gives on a cut leg; horns torn aside.
6. tsathoggua: each blow has its own beginning; swells before he breathes; sits up and roars at his last change.
7. bokrug: chin in the mud till it wakes; rears back before it drives in; dies over on its side.
8. father_dagon: falls on flank and jaw; sinks into the step aside; rears for the bellow; bends after his tail.
9. yig: the coil he leaps out of is thrown open and trails; crawls by a wave; the rattle has its own wound.
10. the_outsider: cut arm flails, hand is stared at, leg lets him down; dies with his paw sliding down the glass.
11. terrible_old_man: the cane no longer hoists him; wounds told apart.
12. nyarlathotep: stands aside from the hip; alive inside his folded linen; wounds and blows told apart; stillness kept.
13. nyarlathotep_eldritch: the hollow stays open when a standing hand is struck; courtesies come sooner; feels over the floor.
14. high_priest_eldritch: silk stays heavy over the face; the head goes down ahead of him as he dies.
15. umr_at_tawil: blown back in his cloth, then bows; stiff folds move.
16. curwen_pit_thing: dies down its shaft, a hand on either side; throws itself at the brick; each limb hurt its own way.
17. other_gods: sits down over a struck leg, far arms up; wounds told apart.
18. shoggoth: sags and swells while it waits; a cut bud heaves up that side; throat stays in the mouth.
19. shoggoth_boss: six pairs of limbs, six answers; dies with every mouth open.
20. flying_polyp: wound seen at once; thrown the way of the blow, then down over the cut limb, each pair in its own way; winds drawn in first.
21. flying_polyp_boss: the same, with its mouth and feelers in it.
22. haunter_of_the_dark: every stroke lifts it; the eye stays visible; a wound drops it out of the air.
23. zann_window_thing: each act has its own beginning; he is thrown as a dead man is, at once.
24. hastur: the whole empty robe answers; three signs, three tells; falls in on nothing.
25. black_man: a blow puts him somewhere at once and leaves him there; chooses his own leaving.
26. azathoth: asleep, answers in five ways; drums and pipes go through him.
27. ancient_ones: cloth, mitre and sceptre go with each blow and throw, asleep and awake.
28. martins_beach_horror: takes a wound with all its weight; hauls itself up; dies on its side.
29. mother_hydra: a crest wound keeps her head; maws, roots and tail answer.
30. daemon_pipers: the heap runs out first, the flutes fall out of paws that let go; blows told apart.
31. dr_munoz: goes down over the shoulder whose arm fails; wounds differ; no arm flung over in one picture.
32. simon_orne: blows distinct; arm, hand and shin wounds split; the point runs out from under him as he dies.
33. keziah_mason: what is left of her goes over sideways and the gown settles after.
34. whisperer: a mask on a clamp; clothes fall in where struck; the chair rocks back past upright.
35. whisperer_eldritch: falls, spins, rears or tips by the place struck; one wing let down; fills before it buzzes.
36. yeb: a struck plate is beaten in, flung out and rattles; squats with its plates off; goes down among its four.
37. yog_sothoth: pours himself along; the small globes answer.
38. zkauba_eldritch: all four arms in every wound; the step aside throws every limb.

THE CLIP'S OWN, WHICH STAYS: 'Umr at-Tawil's crown falling in at his death; the clock shutting on Zkauba; the pipers' arms flung up in stagger and death; Yog-Sothoth running together into one globe; Martin's Beach horror sinking away at the end; Dr. Munoz's hand to his glasses.

STILL SHORT
- Shub-Niggurath's wound in the belly is mild.
- Nyarlathotep's leading leg still lifts his skirt early in the step aside. Three of five judges called his standing "a shop dummy": he has the hand, the head and what he holds, and no shift of weight, because the tale and the test want him still.
- Hastur's bows after the sign and the call are shallower than the helper had them: his hem has no room before him.
- The polyps' limbs look alike for the first 20 frames or so of a wound and differ after that.
- The shoggoth is squeezed half as far by a cut in its bulk, or its eyes leave the skin.
- The film shows no death effects (data/bossDeaths), so the standing deaths (Black Man, Old Man, Hastur) look less finished there than they should in the game.

TEXT FOR docs/DECISIONS.md
## 2027-01-02: the bosses' motion after the blind judges, a repair round
Judges who did not know which was which compared the bosses' motion with the clips alone: the new was preferred 332 times, the old 67, no difference 77; where they were sure, 235 to 28. What they held against it had two causes in the engine and a good many in single bodies.
- **A wound began too late and then jolted.** It is now there in the picture after the blow and takes its time going back (`data/motion/strokes.ts`, `atOnce`). Where a wound meets a blow, a stagger or a step aside nothing leaps (`tests/bossJoins.test.ts`).
- **In a turn, a step aside and a stagger the clips alone had done better.** What leads goes first and the rest comes after it; a stagger lands at once.
- **Then 38 single bodies**: wounds that can be told apart by where they were struck, blows with a beginning of their own, falls that settle. `docs/BOSS_MOTION.md` says for each what it does.
- **Ghatanothoa's strewn arms** folded like rules as he crept and turned, for each joint was pulled by itself. The joints off the ground now share how far they go from the clip (`STREWN.stiff`), and what sweeps is carried a hair over the floor. Bend a frame while turning: 200 before, about 80 now, 76 in the clip. No cost that could be measured.
- **Kept against the judges:** Nyarlathotep does not shift his weight as he stands. His "stillness is quite complete"; a hand, his head and what he holds are all that stirs.
- **Taken back where it broke a rule:** a deeper bow of Hastur's (the hem went into the ground), a harder squeeze of the shoggoth (its eyes left the skin), polyps that doubled up away from the cut limb (they go the way of the blow, and then down over it).
- Only the picture changed: no hit frame, damage or reach.
- Fell short: Shub-Niggurath's belly wound is mild; Nyarlathotep's leg lifts his skirt as he steps aside; the polyps' wounds look alike for the first third of a second. The repaired bodies were looked at on film strips, old beside new, and not judged blind a second time.

TEXT FOR CHANGELOG.md (Unreleased)
- Bosses react to a hit at once, in the very moment the blade lands, and take their time getting over it.
- For thirty-eight bosses and boss forms, where you hit them matters to how they move: a cut leg gives, a struck head is thrown aside, a severed bud heaves up that whole side of a shoggoth, a flying polyp goes the way you drove it and sinks over the limb you cut.
- Many bosses now gather themselves in a way of their own before each blow, so their attacks are easier to tell apart.
- Bosses turn, step aside and stagger with their whole bodies, and no longer jerk when you hit them in the middle of it.
- Ghatanothoa's arms bend like flesh as he crawls and turns. Yig's coil is flung open as he darts aside. The Haunter drops out of the air when it is hurt.
- Many deaths are new: bodies fall, settle and lie where their weight takes them.
