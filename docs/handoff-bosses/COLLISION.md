# Brief: every part of every boss is solid to the investigator

Work in the git worktree **/home/user/ss_col** (branch `work/col`; its node_modules is there). Nothing outside it is yours, but the scratch folder
`/tmp/claude-0/s/943920240105/scratchpad/col/`.

## The author's words (2026-12-31)
"add this task too: Every part of the boss should have collision, so the investigator can't clip through."

They have been told: every part of every boss (limbs, tails, wings, trunk) becomes solid to the investigator and follows the pose the boss is in; nobody
is trapped or shoved unfairly; the difficulty is measured again.

## As it is
- `src/systems/movement.ts` `separate(g)` pushes bodies apart as upright circles of `body.radius`. For a colossus with a stance (`src/systems/stance.ts`) only
  its legs (`/^(shin|foot|paw|stalk)/`) push, at most `STANCE.give` = 0.1 m a frame. `resolveCapsule` (the world's walls) runs again for the player after it.
- `src/systems/hurtParts.ts` `partsNow(g, e)`: a boss with a baked hurt shape has a capsule for each part in the pose of its clip now (7 floats each, world
  metres), used by blades. Out of a move the pose is one typical frame of idle, walk or run: the simulation does not know the stride. A few bodies have no
  shape (`src/data/hurt/policy.ts`: vapours, swarms, the Unnamable): the circle is all they have.
- What is drawn is the clip plus the life layer (`docs/BOSS_MOTION.md`; at a strike within 5.5 % of its height of the clip), plus gait-matched feet.

## What it must be
1. **No part of a boss passes through the investigator, nor he through it**, as the player sees it: idle, walking, turning, winding up, recovering, arriving,
   changing phase, staggered, dying, dead as long as its body is there. Trunk, limbs, head, neck, tail, wings, coils, tentacles, train, globes: all parts. A boss of
   every plan: the bodiless too (check that their circle covers what is drawn, and mend it where it does not; the same for the pose the simulation has against the
   drawn one, above all a colossus's feet as it walks).
2. **Who is held off:** the investigator, the companion in local co-op, and one who rides (see `mountReins.ts`, `mount`). Other creatures keep the present rule. Every body
   that fights as a boss, its partners and joiners too. Where it costs nothing and does good, say whether large ordinary foes should have it as well, and why, but do not
   build that without a clear gain in fairness and look.
3. **By height.** A part is met by his upright capsule in three dimensions: what passes over his head does not touch him, he still walks in under a colossus's belly and between
   its legs, and a part lying on the ground stops his feet.
4. **How it feels.** He walks up to a leg and stops at its skin, or slides along it: his own step never carries him into a part, at any speed of his (a sprint too). A part
   that moves into him pushes him aside smoothly, at a bounded speed, by the shortest way that is free; he never jumps, shakes, is flung, or is ground along in front of a walking body for
   long. No jitter between two parts. His facing, his lock, his stamina and his moves go on as they were.
5. **Fair.** A blow's striking limb in its striking frames is a hit, not a push: it must not shove him out of (or into) its own reach before the blow is judged; whoever would have been hit is still hit, and whoever
   dodged still dodged. The dodge stays the way out: while its i-frames last limbs let him through (as they let blows through); decide with care what the trunk does. He must never be
   trapped: in a ring (Yig's coil, Ghatanothoa's strewn arms, Shub-Niggurath's ropes, the dhole's ring), under a body, between a body and a wall, in a grab's end, in a cutscene, a fog-gate walk, a riposte, a respawn,
   an arrival out of the ground under his feet. The walls win over the boss: he is never pressed through one. Being held in a corner by a body for long is not fair either: let the way out be there.
6. **The boss's own fight still works.** Its script measures distance from its middle: see that no blow becomes impossible to land, or to walk in under, because the parts now hold him farther out than its
   `range`; that `strikeAt` and the lock turn him to the nearest part where parts reach well past the circle; that Father Dagon and Mother Hydra still keep their lane; that the bots (`tests/botHelpers.ts`, `personas.ts`, `bands.ts`)
   play sensibly round limbs as a person would, not stuck against a leg.
7. **Fast.** It runs at 60 Hz: broad phase first, no objects or arrays made per part per frame (see the notes in `hurtParts.ts` and `stance.ts`). Measure the cost.

These are aims, and the way is yours: think out two or three designs (for instance: exact push out of posed capsules; his own step swept against the parts plus a bounded push by theirs; a per-boss table of
which parts are solid) and say why the best one wins. `src/systems`, `src/core`, `src/data` never import Three.js. Tunable numbers live in `src/data`. The simulation is deterministic: no wall-clock, no Math.random.
`grep -n` in `docs/DECISIONS.md` (2 MB, never whole) for what was decided on bodies pushing (lines about 312, 321, 892, 1373, and `stance`, `colossus`), and read `docs/BOSS_WEIGHT.md` and `docs/BOSS_PLACES.md` where they touch it.
The order of the systems in `stepGame` is pinned by a test: change it only on purpose.

## Prove it
- **Measure first, before you change anything**, and with the same tool after: a tool or test helper that plays every boss (the bots' fights as `tests/bands.ts` plays them, and a scripted walker who presses into the boss from
  sixteen sides while it goes through every one of its moves) and records, per boss: share of frames in which he is in a part and how deep (against the simulated capsules AND against the drawn skin as `tools/motion_strips.mjs` /
  `tests/lifeRig.ts` pose it, for a sample), the greatest displacement in one frame that is not his own, the longest time he presses to leave and cannot, how often each blow lands. A run should take about a minute: split it by
  boss over a few processes (the machine has 4 cores and others are on it: at most two of yours at a time).
- Tests that hold it for every boss (new file, named for what it says, in the voice of the files beside it): he cannot walk into any part from any side; what passes overhead lets him by; he can always leave; the push is bounded; a wall wins; a roll passes a limb;
  the striking limb's hit is judged as before; a colossus still lets him in under it.
- `tests/colossusStance.test.ts`, `hurtShapes`, `mountReins`, `boss*`, `bands*` and whatever else touches it pass. A test that says the old rule is changed only where the author's new words change the rule, and you say which and why.
- See it: the dev server in your worktree (`npm run dev -- --port 5190`) and `tools/boss_shots.mjs` or a small script with Playwright (`export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"`, usage at the head of each tool): the investigator pressed
  against a man-sized boss, a beast with tail and wings, a tentacled mass, a colossus's foot; before (from /home/user/ss_check, port 5191, read only) and after, same views. Look at every picture. Put the good ones in `/tmp/claude-0/s/943920240105/scratchpad/col/`. Stop the servers you started when you are done (by their pid).
- Do **not** run `tools/bands.mjs --write` (that is done once, at the end, over everything) but do compare a few bosses' bands before and after with it (without `--write`) and say what moves.

## House rules
- The voice of the files beside you: plain English, comments that say why, dated (2026-12-31) where a rule is the author's. One statement a line. No budgets or ceilings. No mention of any AI model.
- Commit on `work/col` in steps, messages that end with exactly these two lines:
  `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01U2DbPkix5vh58QXMQdbGxP`
  Do not push. Do not touch `docs/DECISIONS.md`, `CHANGELOG.md`, `docs/BALANCE.md`, `src/data/bossStanding.ts`: give the text for the first two in your answer. Do write the rule into the doc it belongs to, and a line in `docs/MAP.md` (new file) and `docs/TOOLS.md` (new command).
- `npx tsc --noEmit` clean at each commit. Slow commands: split independent parts and run them side by side, at most two at once.
- Python that reads downloads runs with `-I`.

## The state at the first cut
A helper before you was cut off after a quarter of an hour, before building anything: `tests/drawnBody.ts` in the worktree (a first draft), scratch scripts in the `col/` folder (`survey.ts`, `survey.txt`, `drift.ts` ...), their notes in `/tmp/claude-0/s/943920240105/scratchpad/brief/prev/gameplay_programmer.md`. Use what is good.
Commit in steps, early: if you are cut off, only what is written in the worktree is kept.

## The state now (second cut)
Another worked on it for forty minutes: `git log 818c6bf1..HEAD` in the worktree, the last commit `wip: ... cut off in the middle of the work`. There are `src/systems/solid.ts`, `solidPose.ts`, `src/data/solidTuning.ts`, `tests/solidMeasure.ts`, and scratch scripts in the `col/` folder (run.mjs, trace.ts, diag.ts ...; a frozen copy of the code as it was before is there too); notes in `brief/prev/ss_col_build.md`.
Read that diff with fresh eyes, as if you had to answer for it: keep what is good, throw out what is not. Then finish: the whole of "What it must be", the tests, the numbers for every boss, the pictures. Save a short state of things to `/tmp/claude-0/s/943920240105/scratchpad/reports/col.md` as you go, and commit often.

## Keep your notes on file as you go
The usage limit may cut you off at any moment, and what you have only worked out is then lost. From your first finding on, add two or three lines to a notes file of your own, `/tmp/claude-0/s/943920240105/scratchpad/notes/<your boss or worktree>.md`, after each finding, decision, thing tried and thrown away, and step finished: what you found, what you chose and why, what comes next.
Write code and data to their files early and leave them whole. A script keeps every file every five seconds and sends it to GitHub every three minutes: you need not commit for that. If a notes file of yours is there already, another was cut off before you: read it first and go on from it.

## The state at the third cut (2027-01-01, 04:51)
Much further on: `git log claude/adoring-newton-mm0rmd..HEAD` in the worktree, `docs/BOSS_SOLID.md`, `reports/col.md`, `brief/prev/ss_col_build.md`. The shapes the investigator meets are baked from the living body (`src/data/solid`, `tools/creatures/solid_bake.mjs`), the stride is followed, lunges stop at his skin. The last commit is `wip: ... cut off in the middle of the work`.
First merge `claude/adoring-newton-mm0rmd` into `work/col` (it has the newest `main` and sixteen more tuned bosses; clashes in `docs/MAP.md` and `src/render/models/modelViews.ts`). Then read the whole diff as if you had to answer for it, and finish: what was in hand, the measure for every boss before and after, the tests, the docs, the pictures from the running game.
The motion of the bosses still changes (nine are being tuned, the engine's repairs are being joined): what is baked from it will be baked again at the very end by one command. See that there is such a command for all of them, that it takes minutes and not hours, that a test says when a baked shape is stale or not, and that it is cheap enough in size and time.
