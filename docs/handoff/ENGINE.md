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
