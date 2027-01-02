# Brief: faults left in the bosses' motion

The author's words: "Review and significantly improve all boss animations to make them more realistic and natural." "make sure the bosses feet/grounding never slides even when it turns on the spot." "make every boss react
physically and anatomically in their own fitting correct best way and on different bodyparts differently."

A runtime layer lays a life over each boss's clips. Read whole first: `docs/BOSS_MOTION.md`, `src/data/motion/motionTypes.ts`, the head of `tools/motion_strips.mjs` (it films any row in seconds without a browser; `--pair` the clip above, `--trail` the feet's marks, `--measure` numbers), then the
files of `src/render/models/life/` that your fault runs through (`modelLife.ts` first), and the tests that hold it (`tests/boss*.test.ts`, `tests/lifeRig.ts`).
`grep -n "<name>" docs/DECISIONS.md` (2 MB: never whole) for what the author said of the body; `docs/creature_models/<id>.md` for its tale, bones and clips.

## How to work
- For each fault: show it first (a film and a number), find its **cause**, mend the cause, then look for the same fault in every other body (all 56 `ADVERSARIES`), film again from the same views (`--was <old file>` or the untouched copy in /home/user/ss_check), three rounds of looking at least. Read every picture you make.
  Films go to `/tmp/claude-0/s/943920240105/scratchpad/film/faults/<name>_before.png` and `_after.png`.
- A fault that a test could have caught gets a test, over every body it can befall, in the voice of the files beside it. No threshold of a present test is loosened.
- Picture only: `src/systems`, frames, hits and damage stay. In the frames a blow strikes the body is where its clip has it.
- No body may get worse: `npx vitest run tests/boss*.test.ts tests/model*.test.ts` passes at the end (split it into two halves side by side), `npx tsc --noEmit` clean.
- Work only in your own git worktree (named in your task). Others are at this moment writing `src/data/motion/bosses/` for: joseph_curwen, simon_orne, edward_hutchinson, charles_le_sorcier, terrible_old_man, ephraim_waite, keziah_mason, medusa_gorgon, dr_munoz, black_man, nyarlathotep, nyarlathotep_eldritch, hypnos,
  great_ones, high_priest, wilbur_whateley, shub_niggurath, zkauba_eldritch, azathoth, yog_sothoth, daemon_pipers, other_gods, umr_at_tawil, ancient_ones. **Do not edit those data files**: if the mend needs a line in one of them, give the exact line in your answer (and try it locally to prove it, uncommitted).
- The voice of the files beside you: plain English, short comments that say why, one statement a line. No mention of any AI model. No budgets or ceilings.
- Commit on your branch in steps, messages ending with exactly:
  `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01U2DbPkix5vh58QXMQdbGxP`
  Do not push. Do not touch `docs/DECISIONS.md` or `CHANGELOG.md`: give the text in your answer. Do correct `docs/BOSS_MOTION.md` where what it says changes.
- The machine has four cores and a dozen others on it: at most two heavy commands of yours at once.

## Answer
Data for the one who leads the work: for each fault its cause, the mend (files, commit), numbers before and after, the films, other bodies that had it too, what is still not right and why, lines wanted in data files that are not yours, and two or three sentences for the decisions log.

## Taking up what another began
A helper before you was cut off after a quarter of an hour. What they had committed is in your worktree (`git log 6645db19..`), their films in `film/faults/`, their notes (their words and commands) in `/tmp/claude-0/s/943920240105/scratchpad/brief/prev/<worktree>.md`. Judge it yourself, and go on from it.
Keep your scratch scripts in a folder of your own. Commit after each fault mended. If you are cut off, only what is written in the worktree is kept.

## The full list of what was left (from the one who began this work), and whose it is
Two helpers were cut off before you, the second after forty minutes: your worktree holds their commits, the last one `wip: ... cut off in the middle of the work` (read `git diff 818c6bf1 HEAD` first, and their notes in `brief/prev/ss_e1.md`, `ss_e2.md`, `ss_e3.md`). Finish what they had in hand, take out what was only for trying (`tests/tmp*.test.ts`, `zz_*`), then go through your part of this list. `/tmp/claude-0/s/943920240105/scratchpad/brief/GUIDE.md` says how the motion is built and how to look at it;
the earlier helpers' reports on each boss and on each part of the engine are in `/tmp/claude-0/s/943920240105/scratchpad/handoff_in/fan/` (`root`, `sole`, `trail`, `wound`, `float`: `report.md`, `notes.md`).
The list is some days old: see first whether a thing is still so. Of the numbers, a snap under 25 or a slide nobody sees is no fault. A clip's own snap in the hit frames stays.

**e1, great bodies:** Ghatanothoa (trunk's end off the floor and off the face: tremor 94, lava 85, crush 128, ahead 209; lava 113-126; hold back the idle's own blink while a wound is answered; torn skin edge below the eyes when he bows). Colossus (no gaze while still buried in the arrival 53-169; forepaws cross and stack in turn:own 51-62; snaps mass:left:heavy:turning shinR@70 34, dodge footL@4 28; dunes slides .42 m).
cthulhu@2, sunk to the breast (planted hands let go in cthulhu_drown 13-44 and drown_burst 94-136; no steps for legs under the ground; snaps feelerR5_9@188 54, call @56 46, wings feelerL5_6@115 35). Father Dagon (death feet .51 m). Mother Hydra (death slides 1.78 m, right claws 8.6 % under the floor at 99, handR@100; hydra_paws' trailing arm at head height in the blend 0-15 after its end; thread of skin wrist fin to skirt). Tsathoggua (hands slide .33 m in death; the right hand hangs off the ground in chest:front:heavy 19-66).
Yig (yig_slither 45-90 he charges bolt upright though the tip says low; nape@35 80 in yig_fangs, coil7@41 45 in yig_strike).
**e2, beasts and masses:** Brown Jenkin (forearms, hind feet). Martin's Beach (`lies: /^rope\d$/` for the rope, trial in `handoff_in/fan/beach-and-priest/beach_trial_with_lies.ts.txt`; bossGround to excuse a limb whose bearer itself goes underground (rope1 at martin_undertow 64); rope1 hung from the jaw; wounds in a stare or ray hardly show). Yeb (lying.ts `down`, LIES.swings: a link coming down nearly upright flips to its other side, up to 96 degrees in a frame, lashL6@49 in cleft:back:heavy; trunk tip 6 % under the floor in death).
Nug (nug_roll 57-97 a held pose in the hit frames: what hangs loose should go on moving through a long hit window). Bokrug (tail weeds 7.3 % under the floor; feet .02 to .20 m when struck). Rhan-Tegoth (gill band crosses the cheek; front limbs' struck place only 5.6 px; snaps throne mR0@22 42, feast_2 jawBhR@32 29; strokes for the first half of rhan_throne). The great Shoggoth and Azathoth's rim (between two lobes of the foot that stand far apart the skin is drawn as flat smooth slabs on the floor: give it some sag and roughness, narrow it as it is drawn out, as dough necks, or more lobes).
Curwen's pit thing (in `death` its two arms stay propped, elbows up (grips.ts): they should give way as it dies).
**e3, cloth and ropes:** Zkauba (trouser knee through the coat's front in leg wounds 2-40 and after rays; a big dark hole in the coat; phase 68-136 the fallen mitten 10.2 % under the floor). The high priest's other form (dodge 4-8 the silk is left behind like a plank; flute's tip into the floor when wounds bow the body; grey skull through the silk in strong bows; turn:own paws .80 m). Nyarlathotep's other form (hem hands). Shub-Niggurath (ropes). Hastur (dodge frame 6 rags (s007) 13.5 % under the floor; death@2 snap 26 at 80-82; springs for his rags in phase 2).
The Outsider (chest:left:heavy 24-40 the guarding arm's elbow stands up behind the back like a wing).
Two limits of the engine that the tuners met (e3, if time is left; only if it makes every body better): a loop's `adds` go on under an act (`layLoops` at `HOLD.act`), so a held pose laid over `idle` is carried into `arrive` and `phase`; and a `speak` stroke without `beats` is multiplied by the voice's bare loudness, so that a held gesture jumps at each syllable (a slow envelope for strokes without `beats` would let a speaker hold up a hand).

You may edit the data files of the bosses in your own part of this list; not those of the 24 named above.
Save a short report after each fault to `/tmp/claude-0/s/943920240105/scratchpad/reports/<worktree>.md`, and commit.

## Keep your notes on file as you go
The usage limit may cut you off at any moment, and what you have only worked out is then lost. From your first finding on, add two or three lines to a notes file of your own, `/tmp/claude-0/s/943920240105/scratchpad/notes/<your boss or worktree>.md`, after each finding, decision, thing tried and thrown away, and step finished: what you found, what you chose and why, what comes next.
Write code and data to their files early and leave them whole. A script keeps every file every five seconds and sends it to GitHub every three minutes: you need not commit for that. If a notes file of yours is there already, another was cut off before you: read it first and go on from it.
