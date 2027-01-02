# Read `GUIDE.md` first

`/tmp/claude-0/s/943920240105/scratchpad/brief/GUIDE.md` is the guide of the one who began this work and tuned the other 32 bosses with sixteen helpers: how the thing is built, what the code already does by itself, the film tool, what to look for, how strokes are written, and all that those helpers learnt. Read it whole, first.
What is known of your boss (bones, parts, blows with their frames, acts and where they freeze, what was weak) stands in `/tmp/claude-0/s/943920240105/scratchpad/handoff_in/fan/about/<id>.txt`. What helpers before found of some of them: `handoff_in/fan/earlier/<id>.txt`.
Where the guide and this page differ: your film folder is `/tmp/claude-0/s/943920240105/scratchpad/film/<id>/` and your report is your last message (save it as `/tmp/claude-0/s/943920240105/scratchpad/reports/<id>.md` too, as soon as it stands); `--was` takes `git show 6645db19:src/data/motion/bosses/<id>.ts > film/<id>/was.ts`.
Be sparing with your own context: read the pictures, not long outputs; one film of eight rows at a time; do not read the engine's code unless a stroke does what the guide does not explain.

# Brief: tuning the motion of the great adversaries that have not had their turn

Repository: /home/user/Seventy_Steps (branch `claude/adoring-newton-mm0rmd`) (Seventy Steps, a Lovecraftian soulslike in retro 3D). Work on it in place.

## What is asked
The author's words: "Review and significantly improve all boss animations to make them more realistic and natural." "also make every boss react
physically and anatomically in their own fitting correct best way and on different bodyparts differently." "also while you're at it, make sure the
bosses feet/grounding never slides even when it turns on the spot."

A runtime layer (`src/render/models/life`) lays a life over each boss's clips, told by one data file a boss: `src/data/motion/bosses/<id>.ts`. 32 of
the 56 bodies have been tuned with care (100 to 330 lines each). Yours have only their first sketch (18 to 45 lines): they breathe and flinch, but
their waits, arrivals, changes of phase, speech, casts, deaths and wounds are still mostly the common kind's. Yours are to come up to the level of the
tuned ones, or past it.

## Read first (whole)
1. `docs/BOSS_MOTION.md`: what the layer does, "Each of them" (the row on your boss is what it is meant to be), "Writing one more".
2. `src/data/motion/motionTypes.ts` (what every number means), `motionKinds.ts`, `motionRigs.ts`, `castPoses.ts`; skim `motionTuning.ts`, `woundTuning.ts`.
3. Two tuned files as the measure of care: `bosses/the_outsider.ts` (a man), `bosses/hastur.ts` or `bosses/bokrug.ts` or `bosses/shoggoth_boss.ts`
   (whichever is nearest to yours in kind).
4. For each of yours: its data file; its sheet `docs/creature_models/<id>.md` (its tale, bones, clips, and what the author said of it);
   `grep -n "<name>" docs/DECISIONS.md` (2 MB: never read it whole) for what the author asked for, liked, rejected; its blows
   (`grep -rn "<clip name>" src/data/bossMoves*.ts`), its lines and phases in its entity (`src/data/entities`).
5. The head of `tools/motion_strips.mjs`: the film tool. It draws any row in seconds, without a browser.

## What to do for each body
1. **Film it as it is and look** (Read every picture you make; keep sheets to about 8 rows of 10 to 12 pictures, `--size 130` to 170, so that
   you can see them). Its waits long enough to see every habit (`stand:12`), `walks`, `turn:own`, `dodge`, `acts` (arrive, phase, howl ...),
   `speak`, `reactions`, `death`, all its `blows` (a few to a sheet), and every part struck: `parts`, `round:<part>`, light and `:heavy`, and some `:in=<move>/<frame>`.
   `--pair` shows the clip alone above it; `--measure` gives numbers (`-` as the output: numbers alone); `--view player` is what the player sees.
   Write down everything wrong or dull: frozen stretches, one arm raised on a statue, a wound that hardly shows, two parts answered alike, a hand
   through the body, a jerk, a foot that slides, a pose that reads as nothing.
2. **Write what this one alone does**, out of its tale's own words (quote them in a short comment where they are the reason):
   - `habits`: three to five small things of its own as it waits, that would tell it from every other with the lights out. Those the tale calls still
     stay still (their `still`), and then what little they do matters all the more.
   - `adds` over what its clips leave frozen: the arrival, the change of phase, speech, the death, the long wind-ups and recoveries of blows, `walk`/`run`
     loops that lack its gait. All of the body carries a move; parts start and settle at different times; hands face what they do.
   - `casts` (`poses`, `blows`): how its body goes with what it sends, where the common pose says nothing of it.
   - `hurt` with an `own` for every part of its body that is told apart by a player (head, breast, belly/hips, back by `along`, upper arm, forearm, hand,
     thigh, shin, foot, or its tentacles, wings, tail, domes, globes, mouths): physically what such a blow does to such a body, then what this
     one makes of it. Different parts must read as different, and it must not be taken for another boss's answer.
   - `carriage`, `breath`, `shift`, `gaze`, `lean`, `soft`: its own numbers where the kind's are not its own.
3. **At least three rounds** of film, list, mend, for each body. Compare with the row above (`--pair`) and with the first version
   (`git show HEAD:src/data/motion/bosses/<id>.ts > <scratch>/was/<id>.ts`, then `--was`). If something is not better than what it replaces, take it out.
4. Judge in this order: fair, readable play; the tale's words; how it reads at the game's resolution (640x360: a body is 100 to 250 pixels tall
   there, so a turn of 3 degrees is not seen); detail. Bigger is not better: no cartoon, no dance (unless the tale says dance), nothing that twitches without rest.

## Rules
- Picture only. In the frames a blow strikes its body is where its clip has it: `adds` are hushed near a strike by themselves, but do not lay strokes that
  hide a wind-up a player must read, nor make one blow look like another.
- "No animation ever looks stiff: the whole body carries a move, its parts start and settle at different times, and the hands face what they do."
- What a hand carries it does not let go of. Nothing goes through its own body or under the floor.
- Edit **only** `src/data/motion/bosses/<your ids>.ts`. Others work on other files of the same checkout at this moment. If the engine itself is at
  fault, or lacks something you truly need, do not touch it: say so exactly (what, where, the command that shows it) in your answer.
- Write in the voice of the files beside it: plain English, short comments that say why, one statement a line, no packed lines past what the tuned files do. Do
  not mention any AI model or yourself.
- Do not commit, do not switch branches, do not stash, do not run `npm run check`, `npm ci`, a dev server or whole test files without `-t`. The machine has four cores
  and a dozen others on it: one command at a time.
- Tests that must pass for each of yours when you are done (each `it` has the body's name in it):
  `npx vitest run tests/bossMotion.test.ts tests/bossWounds.test.ts tests/bossSmooth.test.ts tests/bossFeet.test.ts tests/bossHands.test.ts tests/bossGround.test.ts tests/bossMade.test.ts tests/bossTrails.test.ts -t "<id>"`
  and `npx tsc --noEmit -p . 2>&1 | grep motion/bosses` empty. A test that fails is mended at its cause; no threshold in a test is touched. (Some tests go over all bodies in one `it`: see that yours are not
  what fails there, by reading them: `bossWounds` wants each answer different from the others.)
- Film scratch: `/tmp/claude-0/s/943920240105/scratchpad/film/<id>/`. Leave there, at the end, for each body: `final_life.png` (stand:12, walks, turn:own, dodge, speak, `--pair`),
  `final_acts.png` (acts, reactions, death, `--pair`), `final_blows.png` (its blows and casts, `--pair`; two files if it has many), `final_wounds.png` (every part, front, heavy, and two of them from behind), each looked at by you.

## Answer
Your answer is data for the one who leads the work, not a message to the author. For each body: what was wrong (concrete), what it does now, what you tried and threw away,
the numbers before and after (goes %, dead bones, snap, pixels by wounds), what still falls short, engine faults found with the command that shows them, and its row for the table in
docs/BOSS_MOTION.md ("Found | How it carries itself | Struck", in that table's voice).

## Note
If a command fails on a syntax error in a file that is not yours, another is in the middle of writing it: wait half a minute and run it again.

## Taking up what another began
A helper before you was cut off. If `git diff 6645db19 -- src/data/motion/bosses/<id>.ts` shows work, it is theirs, unfinished: their films are in the film folder, their own notes (their words and commands) in `/tmp/claude-0/s/943920240105/scratchpad/brief/prev/`.
Judge it with your own eyes, keep what is good, finish it. The version before any tuning is `git show 6645db19:src/data/motion/bosses/<id>.ts`: compare with that (`--was`), not with HEAD. The file is saved by a script every ten minutes; you need not commit.
Your scratch scripts go into your own film folder, never beside others'. Keep the machine free: a film of 8 rows costs some 8 seconds of a core; film what you need to see, not everything every time.

## Keep your notes on file as you go
The usage limit may cut you off at any moment, and what you have only worked out is then lost. From your first finding on, add two or three lines to a notes file of your own, `/tmp/claude-0/s/943920240105/scratchpad/notes/<your boss or worktree>.md`, after each finding, decision, thing tried and thrown away, and step finished: what you found, what you chose and why, what comes next.
Write code and data to their files early and leave them whole. A script keeps every file every five seconds and sends it to GitHub every three minutes: you need not commit for that. If a notes file of yours is there already, another was cut off before you: read it first and go on from it.
