# Brief: the repair round after the blind judges (2027-01-02)

Seven judges who did not know which was which compared the bosses' new motion (the life laid over the clips, `docs/BOSS_MOTION.md`) with the clips alone (main's state), on film sheets of all 56 bodies. New preferred 332 times, old 67, no difference 77; where they were sure 235 to 28.
So the work is good. This round mends what they found. What they said of each body, with every row named: `/tmp/claude-0/s/943920240105/scratchpad/judge/verdicts/<body>.md`; their sheets: `judge/sheets/<body>/*.png`; the tally: `judge/tally.txt` (below "lost to the clips alone": each row in which the old was better, and why).

The author's words, which are the measure: "Review and significantly improve all boss animations to make them more realistic and natural." "make every boss react physically and anatomically in their own fitting correct best way and on different bodyparts differently." "make sure the bosses feet/grounding never slides even when it turns on the spot."
A standing rule: what is not better than what it replaces is not kept.

## The two causes that run through all bodies (the engine, `src/render/models/life/`)

**A. A wound starts too late.** All seven judges, of nearly every body: the first 6 to 12 frames show nothing, then a slow soft answer that peaks at 20 to 40: "a hit reads as a remembered pain and not as an impact". Seen and true: `film/judged/onset.png` (the Outsider struck in the chest: nothing at frames 2 and 4).
The cause lies in the springs (`THROW.hz` 1.75: a quarter of a turn is nine frames) and in answers that ease in from rest. A blow is an impulse: its motion is quickest in its first frame. What is wanted, in the order a body has it: (1) in the first two to four frames a hard jolt at the struck place, the way the blade drove, nearest joint first,
that can be seen at the game's 640x360; what bears it takes up a part; the head whips; (2) the body's own answer for that part out of that jolt without a seam (what there is now), (3) the recovery. By the weight of the body: a colossus's trunk does not jump, but the flesh, the plate, the limb where the blade went does, at once. Different for each
part and kind of blow, as now. Look at how the game's hitstop (`src/systems/actions.ts`, `combat.ts`: a struck or striking body frozen for a few frames) shows it: a boss frozen in the picture from before the blow would make every wound later still; the pause should hold it IN the jolt. (The simulation stays as it is: timing, hits, damage.) Not a shiver, not rubber, not
a doll's twitch, and nothing in the frames in which a blow of its own strikes beyond what is allowed now (`ANSWER`). It must still be true that a wound taken in the midst of a blow does not unmake the blow.

**B. Three things the clips alone did better**, in a dozen bodies each: 
- `turn:own` (Father Dagon, Yig, the Other Gods, Bokrug, Rhan-Tegoth, Ghatanothoa, Shub-Niggurath, Shoggoth, Dunwich, Cthulhu, Colossus, Brown Jenkin ...): "the head and eyes lead, the shoulders follow, the tail comes last; the front legs re-plant". The life makes the turn later and stiffer.
- `dodge` (Yig, the Outsider, the Terrible Old Man, Nyarlathotep in both forms, the High Priest's other form, Dagon, Shub-Niggurath, Simon Orne): the better way gathers, plants, pushes off and drags something after it; the worse "snaps within four frames", "kicks off with both feet in the air", "flings an arm straight out", "slides across with only the hem moving".
- `react:stagger` (Father Dagon, Dunwich, Rhan-Tegoth, 'Umr at-Tawil, Nyarlathotep's other form, the pit thing): the clip's head snaps at frame 4 and the life takes that away or softens it.
Find for each why the life takes from the clip what was good in it (`film/judged/dagon.png` shows all three), and mend it at the cause for all 56: the life adds to a clip, it does not rub it out.

## How to work
`docs/BOSS_MOTION.md` is the design. `tools/motion_strips.mjs` (its head says how) films any row in seconds without a browser: `--pair` the clip alone beside it, `--was <file or folder>` an older file of its motion, `#0-22` frames from to, `--measure` numbers. Films go to `/tmp/claude-0/s/943920240105/scratchpad/film/round2/`. Look at them yourself, three rounds at least,
at frames 0, 2, 4, 6 ... for a wound; a side-by-side sheet before against after for at least a dozen bodies of every build (man, robe, beast, colossus, serpent, tentacled mass, vapour, rat).
- Nothing else gets worse: feet do not slide, nothing goes through the floor, no snap (the tests `tests/boss*.test.ts`, `tests/model*`, `tests/life*`: all pass at the end, run in two halves side by side in the background; no threshold loosened). A test that forbids a quick first frame because it took it for a snap is talked over in your answer, and told apart from a fault (a wound's
  jolt at a wound's onset), not loosened for all.
- A new test for what you mend, over every body, in the voice of the files beside it.
- Picture only: `src/systems`, hit frames, damage stay. Others work in `/home/user/ss_e1` on `src/systems/solid*`, `render/models/livingBodies.ts`, `render/modelViews.ts`, and on telling wounds to the body in the simulation's step instead of at a picture: leave those files alone.
- The voice of the files beside you: plain English, comments that say why, one statement a line, no mention of any AI model. `npx tsc --noEmit` clean. Commit every finished step by name on the branch of your tree, messages ending with exactly:
  `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01U2DbPkix5vh58QXMQdbGxP`
  Do not push. Do not touch `docs/DECISIONS.md`, `CHANGELOG.md`: give their text in your answer. Correct `docs/BOSS_MOTION.md` where what it says changes.
- Notes as you go, after every finding and decision: the file your task names. A usage limit may cut you off at any moment; if the file is there, another was cut off before you: go on from it. Your usage is shared and limited: no long waiting in the foreground, nothing measured twice that did not change, no file read twice, outputs cut short. Four cores, others on them: two heavy commands at most.
