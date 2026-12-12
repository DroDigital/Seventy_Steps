# Seventy Steps: the review campaign

*A prompt for Claude Code sessions. Written 2026-12-12 against `main` at e0039eb (version 1.5.0).*

The campaign reviews the whole game, every part but the adversaries' bodies, and builds substantial improvements in
each. It runs as 23 phases, RV0 to RV22, one phase to a session. Start each session with one line:

```
Read docs/review/PROMPT.md and do phase RV<n>.
```

A phase that waits on another pull request can run first as analysis only (`do phase RV<n>-A`) and be built later
(`do phase RV<n>-B`). A phase too large for one session goes on with `continue phase RV<n>`.

## Contents

- [0. How to run this prompt](#0-how-to-run-this-prompt)
- [1. The mission](#1-the-mission)
- [2. Scope: in, frozen, held](#2-scope-in-frozen-held)
- [3. Rules that never bend](#3-rules-that-never-bend)
- [4. The method of a phase](#4-the-method-of-a-phase)
- [5. The lenses](#5-the-lenses)
- [6. Judging](#6-judging)
- [7. Records](#7-records)
- [8. Working in this container](#8-working-in-this-container)
- [9. The phases](#9-the-phases)
- [10. The phase briefs](#10-the-phase-briefs)
- Appendices: [A. Who owns what](#appendix-a-who-owns-what) · [B. The frozen manifest](#appendix-b-the-frozen-manifest) ·
  [C. Choices the author made](#appendix-c-choices-the-author-made) ·
  [D. Instruments and generated files](#appendix-d-instruments-and-generated-files) ·
  [E. Open items carried in](#appendix-e-open-items-carried-in) · [F. Words used here](#appendix-f-words-used-here)

## 0. How to run this prompt

- **One phase a session.** CLAUDE.md and SPEC §0 ask for it. The message names the phase: do that phase and no
  other. Never start another phase's work while you are there; file it for its owner (§4.4).
- **Read, in this order:** CLAUDE.md (already loaded); `docs/SPEC.md`; this file's §0 to §9, your phase's brief in §10
  and the appendices it names; `docs/review/LEDGER.md`; the report of the last phase done; the newest 40 lines of
  `docs/DECISIONS.md`; the answers in the ledger's author queue. Read the other briefs only for their *Owns* line.
- **State lives in files**, never in a session's memory: the ledger, the phase reports, `docs/DECISIONS.md`,
  `CHANGELOG.md` and `docs/review/HUMAN_CHECKS.md`. A session that ends mid-phase leaves its branch pushed and its report
  marked *in progress*. The next session reads both and goes on.
- **Precedence.** The author's word (in your session, or recorded as asked for in `docs/DECISIONS.md`) beats CLAUDE.md.
  CLAUDE.md beats `docs/SPEC.md`, the spec beats this prompt, and the prompt beats your judgment. Where this prompt is
  wrong or stale, follow the higher source, correct the fact here in one surgical edit, and log it.
- **The author** owns the repository: DroDigital on GitHub, *XDro* or *Dro* in the log. Their answers come in a session's
  message or in the ledger's author queue.

## 1. The mission

Seventy Steps is a finished game on sale: 1.5.0 is on itch.io and Steam is being prepared. The campaign reviews every
part of it except the adversaries' bodies, as thoroughly as a certification pass. It leaves each part substantially
better: fewer defects, clearer and more pleasing to play, faster, sturdier, open to more players and easier to change.
It refines the game; it does not redesign it. The campaign has succeeded when:

1. **Coverage.** Every file in the repository has been read by the phase that owns it, at the depth its risk asks
   (§4.3), and the ledger shows this.
2. **Defects.** Every P0 and P1 within reach is fixed, each with a test that would have caught it. Those out of reach
   are proposed or recorded with their reason.
3. **Improvements.** Every phase has built at least three substantial improvements (§6.3), one of them its flagship, or
   has proved its area needs none.
4. **Boundaries.** Nothing the author chose has been undone without them, and nothing the 3D programme owns has been
   touched.
5. **No regressions.** The game is never worse after a phase. Every check is green and the demo builds. The picture,
   the sound and the feel are unchanged except where changed on purpose, with evidence.
6. **Hand-over.** Everything the container cannot judge (a GPU, speakers, a pad, a native speaker, a first-time
   player) is listed for a person, with how to check it.

## 2. Scope: in, frozen, held

### 2.1 Three tiers

**Tier F: frozen.** A programme of its own is remaking the adversaries as 3D models:

- PR #335 (`claude/adversaries-3d-models-5p44dj`), with its brief, `docs/CREATURE_MODELS.md`, on that branch;
- the pull requests stacked on it (#388 today).

Everything in that programme's scope is its own, and this campaign leaves it alone:

- **The body of every roster creature**: its sprites, models, textures and animation; the art packs
  (`public/creatures`); the tools that make them; and the data fitted to them (Appendix B).
- **Its attacks and movesets**: their timing, shape, reach, chains and choice, and their effects (telegraphs, bolts,
  beams, marks, auras).
- **Its hit and hurt volumes**, its dismemberment and blood, and how a blow lands on it.
- **The fair-play rules the programme rewrites.** On its branch `src/systems/mercy.ts` and `src/systems/measure.ts`
  give way to a contract of its own (`systems/escape.ts`, `systems/stance.ts`).

The seven allies go with the adversaries, because the programme remakes them too (logged in `docs/DECISIONS.md`,
2026-12-12).

A phase may read, run and measure Tier F. It must record where the rest of the game leans on it, in the creature seams
(§7.6). It may not change it. There is one exception. A P0 live on `main` (a crash, a softlock, a blocked progression,
a lost save) gets the smallest change that stops it. Log that change in the ledger's held edits and raise it on the
programme's PR.

**Tier H: held.** A file is held when any open pull request changes it and its subject is not Tier F. Today the open
pull requests are:

- #335 and #388, the programme;
- #381, the author's polish of the HUD, menus and chrome;
- #353, a dependency bump;
- any earlier campaign PR not yet merged.

While the pull request is open:

- **Prefer to wait.** The Wave B phases exist for this.
- **Otherwise, change the file only by a hook** of about five lines that calls new code in a new file. Do not reformat,
  reorder or rename anything in it.
- **Log every such edit** in the ledger's held edits.

The held set changes, so compute it at the start of every phase (§4.1).

**Tier S: the rest.** Improve it freely, within §3.

### 2.2 In scope

Everything that is not Tier F:

- **People and creatures outside the programme**: the investigator and their arms, the people, the mounts, the small
  lives (fauna, critters, sky life) and the watchers.
- **The world**: the land, towns, monuments, dungeons, the horrors' places, courts, gates and Elder Signs; light, air,
  sky and weather.
- **The game's systems**: the sound and the use of the music (not the recordings), the mind, progression and the
  economy, the story, quests and words.
- **How it reaches players**: the interface, accessibility and localization, performance, saves, robustness, the
  desktop shell, the stores and CI.
- **The repository itself**: the code, the tests, the tools and the docs.

Also in scope are the lives of the foes and the horrors outside their bodies and blows:

- where they are posted, and how they notice, hunt, roam and give up;
- how a horror's place is found, approached, entered and returned to;
- a horror's music, its cutscenes' camera and timing, its HUD, and what its fall gives.

### 2.3 Protected

- **The author's choices.** Every line in `docs/DECISIONS.md` the author asked for, seeded in Appendix C. Run the
  history check (§4.2) before any change a player would notice.
- **Recordings** (`public/music`, `public/voice`, `public/audio`, `public/fonts`): none added, none edited. A spoken
  line's words stay as recorded (`tests/speech.test.ts` holds them); propose a change instead.
- **Generated files**: change the source and run the tool (Appendix D). Never edit them by hand.
- **Canon**: names, places and events follow Lovecraft's tales and the game's own data. Invent nothing of the Mythos
  that neither holds.
- **The art direction** (SPEC §2):
  - the world is colourless;
  - the three anomaly hues mark the anomalous only: Eldritch Magenta `#D80073`, Cosmic Purple `#6A0DAD` and Void
    Green `#2BFFA0`;
  - the palette holds 64 colours or fewer, with Bayer dithering;
  - the internal resolution is low.

### 2.4 Out of scope

- online multiplayer;
- skeletal animation;
- mobile;
- new creatures;
- imported models or textures beyond CLAUDE.md's exceptions;
- new recordings;
- new dependencies (propose them instead);
- everything in Tier F.

## 3. Rules that never bend

These are the campaign's own rules, plus CLAUDE.md's and SPEC §0's condensed. Where they differ, CLAUDE.md and the
spec win.

1. **One phase a session.** Write a plan of 15 lines or fewer before the first change and a summary of 10 lines or
   fewer at the end. Commit along the way.
2. **Checks.** `npm run check` passes before every commit. `npm run audit` also passes when a boss, a creature or the
   world changes. Run `npm run check:demo` when anything the demo ships changes, and `npm run build` before the PR.
3. **Tests are not loosened.** Never skip, disable, loosen or quarantine a test to get green. If a test pins behaviour
   you change on purpose, change the test in the same commit and give the reason in the report.
4. **Surgical edits.** Keep files under 300 lines with one responsibility each, and put new logic in new files. No
   file on `OVER_LIMIT` (`tests/hygiene.test.ts`) grows.
5. **No Three.js in the simulation.** Code in `src/core`, `src/systems`, `src/world` and `src/data` never imports it.
6. **Data, not code.** Creatures and phase scripts are data. Every tunable number lives in a tuning table
   (`src/data/tuning.ts` and what it re-exports). While a table is held, put a new number in a new table for its area.
7. **Colour and materials.** Colours are display sRGB end to end. Every material is a `ShaderMaterial`, and world
   materials share `worldUniforms`. Sanity FX are `[calm, mad]` ramps.
8. **No asset files** beyond CLAUDE.md's exceptions: textures, meshes and sounds are made in code.
9. **No new dependency and no version change.** Propose them instead.
10. **Four languages.** Every line a player reads goes through `t()` or `story()` and exists in all four tables (en,
    de, fr, es). Write the German, French and Spanish as well as you can and list them for a native speaker.
11. **No save breaks.** A format change bumps `saveVersion`, with a migration from every older version and a test. It
    waits while `src/systems/save.ts` is held.
12. **No evidence committed.** Pictures, recordings and other evidence stay in the scratchpad; describe them in the
    report.
13. **No personal details** in code, docs, commits or requests to outside services.
14. **Log every judgment call** as one line in `docs/DECISIONS.md`.

## 4. The method of a phase

A phase runs eight steps, in order. Each leaves something in the phase report.

### 4.1 Orient

1. **Branch.** Run `git fetch origin main`. Work on the branch your session names, or else on `review/rvNN-<slug>`
   from `origin/main`. Do not stack on an unmerged campaign PR: its files are held for you.
2. **Base check.** Run `npm ci` if `node_modules` is missing, then start `npm run check` in the background to learn
   whether the base is green. If it is red, fix it first when the cause is within your reach (RV0's rule); otherwise
   record it.
3. **Held set.** Compute it, writing into your scratch directory:

   ```bash
   gh api "repos/DroDigital/Seventy_Steps/pulls?state=open&per_page=100" \
     --jq '.[] | "\(.number)\t\(.base.ref)\t\(.user.login)\t\(.title)"'
   for n in <each open PR number>; do
     for p in $(seq 1 40); do
       page=$(gh api "repos/DroDigital/Seventy_Steps/pulls/$n/files?per_page=100&page=$p" --jq '.[].filename')
       [ -z "$page" ] && break; echo "$page"
     done
   done | sort -u > <scratch>/held.txt
   ```

   In a cloud session only REST works through `gh api`. Page by hand, because `--paginate` can stop after one page.
   Then `node tools/review/owners.mjs RV<n> --held <scratch>/held.txt` lists your files and marks which are held or
   frozen (RV0 writes the tool).
4. **Read** what §0 lists, plus the docs and log lines your brief names.
5. **Plan.** Write the plan (15 lines or fewer) at the top of the report, before any change.

### 4.2 The history check

Most of what a player meets here was asked for. Some of it was asked for twice, in opposite directions. Before you
change anything a player would notice, run:

```bash
grep -n -i "<subject words>" docs/DECISIONS.md CHANGELOG.md docs/*.md | head -40
git log --oneline -S "<identifier>" -- src | head -20
```

If the author asked for what is there, or asked for its opposite to be undone, leave it. Record the finding as
*ruled*, citing the log line. Raise it in the author queue only with new evidence: a measurement, a defect or a
player's report. Never bring back what was taken out on request, for example:

- the Long lens camera;
- the hint box at the lower left;
- the traps and puzzles on the ways to the horrors;
- the rings of mist about the fights;
- the sigils on the ground.

### 4.3 Survey: read, run, measure

Read at three depths:

- **L1: every owned file.** Read its header comment, exports and length with a script (`head -n 20` over the list).
  Skip no owned file: this is what makes the review exhaustive.
- **L2: read whole.** Read in full:
  - what runs every frame or every step;
  - what is saved;
  - every file over 200 lines;
  - every file a lead or a finding points into;
  - every file the phase will change.
- **L3: traced.** Follow each of the brief's scenarios end to end through the code. Confirm it by a run: a test, a
  Node script that steps the simulation, or a Playwright run of the game.

Before changing anything, measure with the brief's instruments: those numbers are the *before*. Record the coverage:
how many files you own, and how many you read at L1, L2 and L3.

### 4.4 Diagnose

Look through every lens in §5 that applies. Record each finding with:

- an ID (`RV<n>-<###>`) and a title;
- a severity (§6.1) and the lens it came through;
- its evidence: a `file:line`, a failing test, a number or a described still;
- its path, its owner (your phase or another) and its tier.

A suspicion without evidence goes under *Unverified*, not in the index. A finding in another phase's area goes in the
index under that phase. Fix it now only if it is P0 or P1, small, and Tier S.

### 4.5 Triage

Score every finding (§6.2). Build every P0 and P1 within reach, then the highest scores. Keep going until the phase
has its substantial improvements and its flagship (§6.3), as long as the PR stays reviewable: about 1,500 changed lines
outside tests and generated data. Past that, finish a part and continue in the next session. Everything else stays
open in the index, scored, for later phases or the author.

### 4.6 Implement

- **Test first.** Write a test that fails before the change and passes after. Run it in Node: the simulation, the
  world, the data, or a render module's pure maths. Where Node cannot see the result (pixels, sound), make it
  measurable instead: a pure function with a test, a count, or an offline render.
- **Make the smallest change that is right**, in the file's own conventions and the repository's voice: plain words
  that say what and why.
- **Put each thing where it belongs**: numbers in tuning tables; words in all four languages; and a demo prune rule
  when the demo would pull in something new (`tools/demo/rules`).
- **Never touch Tier F.** Touch Tier H only by a hook (§2.1).

### 4.7 Verify

- **While working**, run single tests: `npx vitest run tests/<name>.test.ts`.
- **Before each commit**, run `npm run check`. It takes about seven minutes on four cores, so run it in the background
  and read only the failures.
- **Run `npm run audit`** when a boss, a creature or the world changes, or when the brief asks. Use `BALANCE_WRITE=1`
  and `NGPLUS_WRITE=1` only when the balance was meant to change, and explain the new tables.
- **Run `npm run check:demo`** when the demo's content changes, and `npm run smoke:demo` too where the container
  allows it.
- **Run `npm run build`** before the PR.
- **For a visible change**, take stills before and after with the same camera, hour and weather (§8), and describe
  them in the report.
- **For an audible change**, make offline renders before and after, with their loudness.
- **Measure again** with the brief's instruments: these numbers are the *after*.

### 4.8 Record and ship

- **Write the records.**
  - The phase report and the ledger (§7).
  - A line in `docs/DECISIONS.md` for each judgment call.
  - Lines under *Unreleased* in `CHANGELOG.md` for what a player would notice.
  - New entries in `docs/review/HUMAN_CHECKS.md`.
  - The area's own doc, wherever it no longer says what is true.
  - CLAUDE.md's folder map, by one phrase, where a file was added or changed its role.
- **Ship.** Commit with subjects `RV<n>: <what>` and push. Open one PR for the phase (or part), ready for review, as
  §7.7 says, and watch it for review and CI.
- **Summarise** in 10 lines or fewer: the flagship; the counts (findings, fixed, proposed); the state of the checks;
  the human checks added; and what the next phase should know.

### 4.9 Done, for every phase

- Every owned file read at L1, the L2 list read, and the brief's scenarios traced at L3.
- The *before* and the *after* measured with the brief's instruments.
- Every P0 and P1 within reach fixed with a test; the rest proposed or recorded with a reason.
- At least three substantial improvements built and the flagship named, or the proof that the area needs none.
- `npm run check` green; the audit, the demo checks and the build green where they apply.
- The ledger, the report, the decisions, the changelog and the human checks written, and the PR open.

## 5. The lenses

1. **Correctness.** Does the code do what its docs and tests say, at the edges? The edges include:
   - zero, the maximum, NaN and an empty list;
   - a realm with no land (`LANDLESS`), NG+, co-op and the demo edition;
   - a save from an old version;
   - a frame of 0 s or of 0.25 s;
   - a menu or a cutscene open, the tab hidden, or focus lost.
2. **The player's experience.**
   - Clarity: does the player know what happened, why, and what to do next?
   - Feel (latency, weight, response), feedback, pacing, fairness, reward and friction.
   - What a first-timer meets, and what a veteran meets.
3. **Consistency** with:
   - the spec, the author's rulings and the tales;
   - the art direction;
   - the game's own terms (one name for one thing) and its docs (what they say is so);
   - the rest of the game (one rule for one kind of thing).
4. **Performance.**
   - The frame: 150 draws or fewer, and its triangles, programs and passes.
   - The simulation's cost per step, and the allocations and garbage per frame.
   - The chunk build: 2 ms or less per frame.
   - Memory over a long session, load time and bundle size.
5. **Robustness** against:
   - missing or slow files, a lost WebGL context, audio refused, storage full or denied, a corrupted save;
   - a pad unplugged mid-fight, the window resized or moved between screens;
   - a session of hours, and a sleep and wake.
6. **Accessibility.**
   - Readability: size, contrast and background.
   - Colour is never the only signal.
   - Motion and flashes; remapping for every device; holds and repeated presses.
   - Captions for speech and for the sounds that matter.
   - Difficulty and assists, and cognitive load (what the player must remember).
7. **Localization.**
   - Every string goes through `t()` or `story()`, and all four tables are complete.
   - Plurals and numbers are right, and German's longer lines fit.
   - The fonts' subset covers every glyph that is printed.
   - Nothing is assembled from fragments that will not translate.
8. **Code health.** Size and responsibility; duplication; dead code; layering; names; types (`any`, non-null
   assertions); comments that lie; tuning kept in its tables.
9. **Tests.** They pin behaviour, not implementation. Invariants run over the whole content (every dungeon, every
   realm). Watch for flakiness and speed.
10. **The demo.** What it ships still builds, prunes, passes its leak check and plays to its end.
11. **Security and privacy.**
    - The desktop shell: `app://` paths, the IPC surface, external links and the files it reads.
    - The CI workflows' permissions, and the dependencies' advisories.
    - What a crash report carries.

## 6. Judging

### 6.1 Severity

- **P0**: a crash, a softlock, a blocked progression, a lost or corrupted save, a security hole, or a build that does
  not ship.
- **P1**: any of these:
  - a system that misbehaves in normal play;
  - a frequent annoyance;
  - an accessibility barrier;
  - a spec budget broken badly;
  - a regression from a documented intent.
- **P2**: a noticeable flaw or inconsistency, a moderate cost, or a gap in the tests over content.
- **P3**: polish.

### 6.2 Score

`score = impact × reach × confidence ÷ cost`

- **impact**, 1 to 5:
  - 5: a crash, lost progress or a barrier to play;
  - 4: a frequent, clear harm;
  - 3: a noticeable flaw;
  - 2: a small one;
  - 1: polish.
- **reach**:
  - 1: a corner;
  - 2: an area, a realm or a system;
  - 3: the whole game, or the first hour.
- **confidence**:
  - 1.0: measured or reproduced;
  - 0.8: strongly indicated;
  - 0.5: judged.
- **cost**:
  - 1: small, within an hour;
  - 2: medium, most of a session;
  - 4: large, more than a session.

### 6.3 Substantial

An improvement is substantial when it does at least one of these:

- fixes a P0 or a P1;
- changes what a player notices in the first hour of the area, so that they see, hear, feel or understand something
  better, shown by evidence before and after;
- measures at least 15% better on a cost that matters (draws, triangles, the milliseconds of a hot path, load time,
  memory, bundle size, test time), or brings a budget back within the spec;
- closes a class of defect for good, with an invariant test over the whole content that would have caught it and
  others like it;
- removes a real obstacle to change that a planned improvement needs: an over-limit file split along its
  responsibilities, or a rule kept in three or more places unified.

None of these is substantial on its own: a rename, reformatting, comments alone, code moved for no gain, a number tuned
without evidence, or an option nobody needs.

Each phase builds at least three substantial improvements. One of them is its **flagship**: the largest gain a player
will notice, or the largest risk removed. A phase builds fewer only if it proves, with evidence, that its area scores 4
or more on every lens.

### 6.4 Autonomy: build, build and log, or propose

- **Build**:
  - fixes;
  - refinements that keep a behaviour's intent;
  - performance work that leaves the picture and the sound the same;
  - robustness;
  - accessibility options that default to today's behaviour;
  - code health, tests and docs.
- **Build and log**: add a line in `docs/DECISIONS.md` and explain it in the PR.
  - A design-consistent extension of cost S or M: something the spec or the repository's own docs plan, or list as
    not done.
  - New content in an existing pattern: a document, a secret, or a line in a table that is not spoken. It must be true
    to canon and in all four languages.
  - A default changed where no ruling covers it and the evidence is strong.
- **Propose**: add the item to the author queue (§7.1) and change nothing.
  - a new mechanic or system;
  - removing or reversing a feature;
  - any change to a choice the author ruled on;
  - a spoken line's words;
  - new recordings, a new dependency or a version change;
  - anything of cost L;
  - anything that is a matter of taste (a look, a sound, a feel) which evidence cannot settle.

A proposal gives the problem with its evidence, two or three options, a recommendation, and the cost. The phase then
carries on with the default, which is no change.

## 7. Records

### 7.1 `docs/review/LEDGER.md`

RV0 creates the ledger and every phase updates it. Its sections, in order:

1. **Baseline**: RV0's numbers, with their date and commit.
2. **Coverage map**: the ownership block (Appendix A, completed by RV0), and for each phase the files it owns and how
   many it read at L1, L2 and L3.
3. **Scorecard**:
   - one row per area, one for each of RV1 to RV21;
   - one column per lens that applies;
   - in each cell, `before → after` on a scale of 1 to 5, with its one-line reason in the phase report.
4. **Findings index**: one row per finding: `ID | title | sev | lens | path | owner | tier | status | ref`.
   The status is one of:
   - `open`;
   - `fixed` (with its commit);
   - `proposed` (with its queue item);
   - `ruled` (with its decision line);
   - `held` (until a pull request merges);
   - `wontfix` (with its reason);
   - `moved` (to another phase).
5. **Author queue**: items `Q-###`, each with its question, evidence, options, recommendation, cost, the phase that
   raised it, and the answer once given. An answer acted on becomes a line in `docs/DECISIONS.md`.
6. **Held edits**: `file | lines | PR it touches | phase | why`.
7. **Creature seams**: §7.6.
8. **Phase log**: one line per phase, with its date, PR, flagship, counts and scorecard changes.

Keep the ledger under about 1,500 lines. The details of closed findings live in the phase reports, and the index keeps
one row for each.

### 7.2 `docs/review/RVnn.md`

One report per phase, `RV00.md` to `RV22.md`. A part, or the build half of an `-A` phase, adds sections to the same
report. The template:

```
# RV<n>: <area>
Status: in progress | done (PR …)
## Plan                       (15 lines or fewer, written before the first change)
## Held and frozen            (the open PRs; which of the phase's files are held or frozen)
## Coverage                   (files owned; read at L1, L2, L3; the scenarios traced)
## Before                     (the instruments' numbers)
## Findings                   (ID, title, severity, lens, evidence, decision)
## Built                      (what, why, evidence before and after, tests, files)
## Proposed                   (the author queue items raised)
## Unverified                 (suspicions for later)
## After                      (the instruments' numbers again)
## Scorecard                  (before → after, with a reason each)
## Human checks added
## For the next phases
```

### 7.3 `docs/review/HUMAN_CHECKS.md`

What a person must check on real hardware or with real senses. Group the entries:

- GPU: integrated and discrete, frame time at the bench's places;
- speakers and headphones;
- physical pads: Xbox, PlayStation and Switch Pro, with their rumble;
- Steam Deck: 1280 × 800 and Steam Input;
- Windows 10 and 11, macOS on both chips, and Linux distributions;
- a native speaker of German, of French and of Spanish;
- a long session of three hours or more;
- a first-time player.

Each line gives what to check, how, what good looks like, the phase that asked, and the result once given.

### 7.4 `docs/DECISIONS.md`

One line per judgment call, dated, in the log's voice:
`- **RV<n>, <subject> (2026-12-dd):** <what was decided, and why>.`

### 7.5 `CHANGELOG.md`

An *Unreleased* section at the top. RV0 creates it. Its lines are in the player's voice, as the existing entries are,
and it lists nothing a player would not notice.

### 7.6 The creature seams

The creature seams record where the simulation, the effects, the sound, the interface, the tests or the tools lean on
the creatures' sprites or art data. Every phase adds to the ledger's section 7 what it meets:

- the path;
- what it assumes;
- what breaks when the sprites go.

RV22 gathers these into `docs/review/CREATURE_SEAMS.md` for the 3D programme.

### 7.7 Commits and pull requests

- **Commits**: subject `RV<n>: <what changed>`. The body says why, gives the evidence and the checks run, and ends with
  the attribution lines the session gives.
- **Pull requests**: one per phase (or part), ready for review, titled `RV<n>: <area>: <flagship in a few words>`. The
  body gives:
  - the summary;
  - the counts of findings, fixed and proposed;
  - the checks;
  - the human checks;
  - the held edits;
  - the author queue items raised.

  Use the repository's PR template headings, if it has one.

## 8. Working in this container

- **The picture.**
  - Chromium and Playwright are installed (`require('playwright')`, `chromium.launch()`). WebGL runs in software at one
    to seven frames a second, so frame times mean nothing here. Draws, triangles, programs and textures do mean
    something.
  - To count draws, triangles and programs, use `?bench` (`window.__bench`), `node tools/boss_shots.mjs --info`, and
    `renderer.info` through `?debug`'s `window.pipeline`.
  - If WebGL will not start, launch Chromium with `--use-gl=swiftshader --enable-unsafe-swiftshader`.
  - After a teleport the chunks take about 25 s to build. `window.world.update(x, z, 300000)` builds them at once.
  - `window.pipeline.grab()` returns the low-res picture itself. `render_game_to_text()` (`src/ui/gameEvidence.ts`,
    only with `?debug`) gives a text account of the state.
  - Take stills for your own eyes at deviceScaleFactor 1, keep them in the scratchpad, and never commit them.
- **The sound.** There are no speakers. Render offline with `tools/sound_ab.mjs`, `tools/ride_ab.mjs` or the
  `tests/soundRender` helpers, and measure: loudness by stretch, peaks and bands.
- **The pad.** None is attached. In Playwright, feed the Gamepad API's shape (override `navigator.getGamepads`). In
  tests, drive `InputFrame`s (`tests/helpers.ts`).
- **The simulation** is pure TypeScript. Build a `Game` in a Node script or test and step it with `stepGame`, as the
  soak and the bots do (`tests/soak.test.ts`, `tests/botHelpers.ts`).
- **Time.** `npm run check` takes about seven minutes and `npm run audit` much longer. Run both in the background and
  read only the failures.
- **Disk.** The writable allowance is fixed, so delete large scratch files when done.
- **GitHub.** Only REST through `gh api` works, and only this repository is in scope.

## 9. The phases

| Phase | Area | Wave | Best after |
|---|---|---|---|
| RV0 | The ground: baseline, ownership, ledger | A | (first, always) |
| RV1 | The first hour, and the demo that sells it | A | RV0 |
| RV2 | Core, input, controls and the camera | A | RV0 |
| RV3 | The open world: layout, exploration, rewards | A | RV0 |
| RV4 | Traversal: on foot, mounted, between signs and realms | A | RV3 |
| RV5 | Dungeons as levels | A | RV0 |
| RV6 | Story, quests and words | A | RV0 |
| RV7 | The mind: sanity, insight, dread | A | RV0 |
| RV8 | Progression and the economy | A | RV3 |
| RV9 | The land's look and life | A | RV3 |
| RV10 | Light, air and the picture | A | RV0 |
| RV11 | Sound and music | A | RV0 |
| RV12 | The interface | A | #381 merged, or RV12-A |
| RV13 | Accessibility and localization | A | RV12 |
| RV14 | Performance, memory and loading | A | RV9, RV10 |
| RV15 | Saves, robustness, the shell, stores and CI | A | RV0 |
| RV16 | Code health, tests, tools and docs | A | the rest of Wave A |
| RV17 | The investigator in combat | B | #335 merged, or RV17-A |
| RV18 | The investigator, the people and the mounts as figures | B | #335 merged, or RV18-A |
| RV19 | Foes in the world | B | #335 merged, or RV19-A |
| RV20 | The horrors' encounters | B | #335 merged, or RV20-A |
| RV21 | Co-op | B | RV17, RV19 |
| RV22 | Integration and the closing report | (last) | all |

*Best after* is a recommendation, not a lock: any Wave A phase may run once RV0 is done.

Wave B is where the programme's files are thickest. A Wave B phase builds only once the PR it waits on has merged.
Before that it may run as analysis (`RV<n>-A`): the survey, the findings and a build plan, with no change but a P0's.
After #335 the programme goes on realm by realm, and its later pull requests are held like any other.

## 10. The phase briefs

Every brief follows one template:

- **Goal**: what the area should be when the phase is done.
- **Owns**: what the phase owns; Appendix A says it in globs.
- **Mind**: what is held or frozen near it, and what the author has ruled.
- **Read first**: the docs and log lines to read before starting.
- **Instruments**: what to measure with.
- **Scenarios (L3)**: what to trace end to end.
- **Questions**: what to ask of the area.
- **Leads**: known problems to verify first.
- **Directions**: improvements likely to count as substantial. They are candidates to weigh, not orders.
- **Human checks**: what only a person can check.

§4.9's done list applies to every phase. A brief adds to it only where it says so.

### RV0: The ground: baseline, ownership and the ledger

**Goal.** Make the campaign's ground true before anything is improved. That means:

- a green check;
- the numbers every later phase compares with;
- the map of who owns each file;
- the frozen and held sets;
- the records.

**Owns.** `tools/review/` (new), `docs/review/` (the records), and whatever change turns the check green.

**Steps.**

1. **Green first.** On 2026-12-12, `npm run check` on `main` failed one test of 5,076. `tests/hygiene.test.ts` found
   `src/render/siteMeshes.ts` at 315 lines and not on `OVER_LIMIT`, and CI's `validate` job was red on `main` for it.
   - Split the file along a responsibility (move what can stand alone into a new file) rather than listing it.
   - Mend any other red the same way.
   - Record a red that is Tier F, and leave it.
2. **The baseline.** Record each number with its commit and date:
   - `npm run check`: wall time, test files and tests;
   - `npm run audit`: wall time and failures;
   - `npm run build`: the size of each `dist/assets/*.js` and of `dist/` as a whole;
   - `npm run build:demo` and `npm run check:demo`;
   - files and lines by folder (`src/*`, `tests`, `tools`, `public/*`), and the files over 300 lines;
   - `npm audit`: advisories by severity;
   - CodeQL's open alerts (`gh api "repos/DroDigital/Seventy_Steps/code-scanning/alerts?state=open&per_page=100"`, if
     the token can read them);
   - the open PRs and the held set;
   - the bench under SwiftShader: draws, triangles and programs at each place (`?bench`,
     `node tools/boss_shots.mjs --info`);
   - the save's size after the first hour;
   - the time to the title and to control in a new game (relative only, §8).
3. **The ownership map.** Copy Appendix A's block into the ledger's coverage map and complete it. Then write
   `tools/review/owners.mjs`: plain Node, no dependency, under 200 lines. It reads the block from the ledger and lists:
   - every file under `src/`, `tests/`, `tools/`, `desktop/`, `docs/` and `.github/`, or at the root, that no line
     claims;
   - every line that matches no file;
   - given a phase, its files, marked held (`--held <file>`) or frozen.

   Close every gap. Tests go to the phase that owns their subject.
4. **The frozen manifest.** Check Appendix B against the tree and against the programme's branch
   (`git fetch origin claude/adversaries-3d-models-5p44dj`), then write it in the ledger.
5. **Carry in the open items.** Take those of Appendix E, and those of the earlier reviews (`docs/PLAYTEST.md`,
   `docs/UI_REVIEW.md`, `docs/POI_REVIEW.md` and the *Not done* lists in `docs/`). Make each a finding with an owner.
6. **The scorecard's *before*.** Rate each area (RV1 to RV21) from 1 to 5 on each lens that applies, with one line of
   evidence each.
7. **The records.** Create `docs/review/LEDGER.md`, `docs/review/RV00.md` and `docs/review/HUMAN_CHECKS.md`, and an
   *Unreleased* heading in `CHANGELOG.md`.

**Done when.** These steps take the place of §4.9's three improvements. The phase is done when:

- the check is green on the branch, or red only for a Tier F reason that is recorded;
- every file is claimed by exactly one owner;
- the baseline is in the ledger;
- every carried-in item is a finding with an owner;
- the PR is open.

### RV1: The first hour, and the demo that sells it

**Goal.** From the title's first frame to Keziah Mason, where the demo ends, the game is clear, smooth, fair and
inviting. A player new to soulslikes:

- always knows what they can do and where to go next;
- is taught each control once, when it is first needed, on the device in their hand;
- dies for reasons they can see;
- wants to go on.

**Owns.** The title, the intro, the first steps' cards and hints, the demo's rules, its edge and its end card. RV1 also
reviews the opening of every other area, and files what it finds there for that area's owner.

**Mind.**

- Held: `src/ui/titleScreen.ts` and `src/ui/tipCard.ts` (#381).
- Protected:
  - the title's veil and the intro's mist (`docs/UI_REVIEW.md`);
  - the title's opening as smoothed on 2026-11-27;
  - the intro's ash and its typeface (rounds 45 and 101);
  - the narrator's voice.

**Read first.** `docs/PLAYTEST.md`, `docs/DEMO_BUILD.md` and `docs/UI_REVIEW.md`. In the log, read:

- *Quick wins from the first public playthrough* (2026-11-01);
- *First steps on the screen* (2026-11-01);
- *The title's opening smoothed* (2026-11-27);
- *The Borrowed Reins restored* (2026-11-03).

**Instruments.**

- A Playwright script that plays the opening as a newcomer would (`?fresh&debug`, then `?demo&debug`):
  - it samples `render_game_to_text()` every second;
  - it logs every banner, card, tip and notice with its time on screen;
  - it measures the path and the time from waking to the first Elder Sign, and to Arkham.
- The foe bot's falls against the demo's foes (`tests/foeBot.test.ts`).
- `npm run smoke:demo`.

**Scenarios (L3).** Trace this sequence on keyboard and mouse, then on a simulated pad:

1. launch, then the title;
2. New game, the intro's cards, and the wake;
3. first control, and the first foe;
4. the first death, and the way back;
5. the first Elder Sign;
6. Arkham, and Keziah Mason;
7. the demo's end card.

**Questions.**

- How long from launch until the player moves? Can a returning player reach their save in two presses?
- Is every core control taught once, at need, with the glyphs of the device in hand? Is any taught too late, after the
  player already needed it, or never?
- Does the player always know where to go without the map? The quest tracker, the lead, and the land's own pull
  (light, roads, landmarks) should each help.
- Is the first fight learnable? Look for a foe met alone, blows that read, room to back off, and the Reagent taught
  before it is needed.
- Is the first death explained (`systems/deathNotes.ts`), and is the way back short?
- Do two notices ever stand at once, or one hide another? How many appear per minute in the first ten minutes?
- Are the first-launch defaults right? Check the language against the browser's, the picture chosen for the machine
  (`ui/autoQualityRun.ts`), the sound and the brightness.
- Does the demo's end say what the full game holds, and where to get it (`src/data/links.ts`)?

**Leads.**

- Since round 58, hints are never written on screen: they are filed in the Journal's Field Guide. Does a newcomer ever
  find the Guide?
- The tip cards of 2026-11-01 cover walking, running, striking, rolling, the Reagent and the chariot. What of lock-on,
  the map, resting, levelling and the lantern's oil?

**Directions.**

- An onboarding timeline test over a scripted new game:
  - no two notices at once;
  - a ceiling on notices per minute;
  - every core control's tip shown before its first need.
- The first launch's language taken from the browser, if it is not already.
- The demo's first foes placed and paced for a newcomer, by evidence from the bot and the timeline.

**Human checks.** A first-time player plays the demo unaided. Note where they stall, what they misread, and when they
first die and why.

### RV2: Core, input, controls and the camera

**Goal.**

- Every action answers at once, on every device, and can be put where the player wants it.
- The camera shows what matters and never fights the player.

**Owns.**

- the loop, the ECS, the event bus and input (keys, mouse, pads, bindings, rumble);
- the camera rig and its looks;
- the follow camera;
- the felt jolts (`render/feel.ts`);
- the Controls tab of the settings, shared with RV13.

**Mind.**

- Held:
  - `src/systems/playerControl.ts`, `actions.ts`, `movement.ts` and `game.ts`, and `src/main.ts` (#335). The input
    reaches the investigator through these files: hook them, do not edit them.
  - `src/data/playTuning.ts` (#335). The settings' defaults live there.
- Protected:
  - Classic is the default camera, and there are three looks; the Long lens was removed on request.
  - The camera is free during a dialogue (round 68).
  - Shift stays the heavy attack's modifier.
  - The developer console stays behind its shortcut (2026-11-24).

**Read first.** In the log, read:

- *camera*, *pad*, *controller*, *rumble*;
- *The mouse taken again is let settle* (round 60);
- *the camera's jump after the map* (round 91);
- *Map pad hotfix* (2026-10-28);
- *A controller connected after launch is found*;
- *The Classic camera reframed* (2026-11-27).

**Instruments.**

- A Node test over the simulation: the frames from a press in an `InputFrame` to the action's first frame, for every
  action.
- The input buffer's windows (`systems/inputBuffer.ts`).
- In Playwright, a simulated pad of each family, with its glyphs (`core/padFamily.ts`).
- A camera audit. Along scripted walks through every dungeon and town, check the lens against `world/worldCollision.ts`
  and count the frames where it sits inside a solid or the investigator is hidden.

**Scenarios (L3).**

- a fight on keyboard and mouse, then on a pad only;
- a change of device in mid-fight;
- a key rebound to one already in use;
- the pointer lock lost and taken again;
- the tab hidden in mid-fight and shown again;
- a press shorter than one simulation step;
- a long frame (0.5 s) in a fight.

**Questions.**

- Can every action be reached and rebound on every device? Do the prompts name the buttons of the pad in hand?
- Are the dead zones, drift handling and stick curve right? And the mouse's sensitivity, smoothing and invert? Should
  each device have its own sensitivity?
- Does the fixed step recover from a long frame without a spiral? Is a short press ever lost?
- Does the camera ever sit inside a wall, hide the investigator behind a pillar, or swing on its own in tight rooms?
  Check Classic's framing in the Library, the barrows and the houses.
- Is each rumble recipe felt as intended (`render/rumbleFx.ts`), and does Settings › Accessibility › Vibration govern
  all of them?
- Do listeners and subscriptions outlive what made them, across a realm change, a menu or a cutscene?

**Leads.**

- Only the keyboard can be rebound. The pad's buttons are named once in `src/core/padMap.ts`, with an A/B swap and
  nothing more.
- `src/core/input.ts` is on `OVER_LIMIT`.
- The game has never been tried on a Steam Deck (1280 × 800, Steam Input).

**Directions.**

- Pad remapping in Settings › Controls, on the pattern of the key bindings, defaulting to today's layout.
- A camera audit test over the dungeons and the towns.
- An invariant that no press shorter than one step is lost.

**Human checks.** Check, wired and wireless, on Windows, macOS and Linux:

- each pad family: Xbox, PlayStation and Switch Pro;
- the feel of the rumble;
- a Steam Deck.

### RV3: The open world: its layout, exploration and rewards

**Goal.** Every realm is worth crossing. That means:

- something to find at a steady cadence;
- landmarks to steer by, and roads that lead somewhere;
- secrets whose clues can be read;
- rewards worth the realm's depth;
- a map that helps without telling all.

**Owns.** The world's plan:

- the land, relief, roads and features;
- the towns, by the tales' plans, and their named buildings;
- the monuments and the secrets;
- the escape audit;
- the world editor's edits;
- exploration, places, secrets, gifts, the survey and the markers;
- the map and the minimap.

**Mind.**

- Held: `src/ui/minimap.ts` and `src/ui/mapChrome.ts` (#381).
- Protected:
  - the secrets' plain white "?", faint grey once found, with no pop-up;
  - the map's small key and its larger figures (round 68 and 2026-10-25);
  - up to twelve markers;
  - the land thickened on 2026-11-28;
  - a world that warns but never bars (2026-11-28).

**Read first.** `docs/TOWNS.md`, `docs/MONUMENTS.md`, `docs/POI_REVIEW.md` and `docs/WORLD_EDITOR.md`. In the log:

- *density*, *secrets*, *map*;
- *The land thicker, the towns by the tales' plans* (2026-11-28);
- *the monuments*;
- *the land's hills and the dungeons in it* (2026-11-29).

**Instruments.**

- A Node script over each realm's plan (`world/regionPlan.ts`) that measures:
  - per square kilometre: the signs, secrets, chests, monuments, towns, dungeon doors and foes' posts;
  - along every road: the longest stretch with nothing to find within 40 m;
  - from each sign: the nearest secret, and the nearest unlit sign;
  - within 80 m of each road: what stands taller than the mist, as landmarks.
- The existing audits: `tests/enclosedAudit.test.ts`, `tests/houseWalk.test.ts`, `tests/towns.test.ts` and
  `tests/monuments.test.ts`.
- `node tools/monument_sites.mjs`.

**Scenarios (L3).**

- cross each realm on foot, from its arrival gate to its farthest sign;
- find a secret by its line alone;
- set three markers and follow them;
- open the map at each zoom in each realm.

**Questions.**

- Is the cadence of discoveries steady in every realm, or are there long empty stretches? Do the landless realms
  (`LANDLESS`) need anything?
- Do the landmarks let a player steer without the map?
- Are the rewards worth what the realm costs to cross (POI_REVIEW's level costs)? Are the gifts paced
  (`systems/poiGifts.ts`)?
- Is anything unreachable? Can a body be trapped (`world/escape.ts`)?
- Are names unique and true to the tales? Does each town read as its tale's: Arkham, Innsmouth, Dunwich, Kingsport,
  Ulthar?
- At every zoom and in every realm, does the map tell what was seen and no more?

**Leads.**

- `docs/TOWNS.md` lists as *Not done*: rivers, Innsmouth on the sea, and alien settlements.
- The horrors' houses are never named on screen. That system is RV20's; the words are RV6's.

**Directions.**

- A reward-cadence invariant per realm: no stretch of road longer than N metres without a find, with N set by the
  realm's ring.
- Innsmouth set on the sea, if that is of cost M.
- Rivers, as a designed proposal to the author (cost L).

**Human checks.** A player explores one realm for thirty minutes without a guide. Note where they turned back.

### RV4: Traversal: on foot, mounted, between signs and realms

**Goal.**

- Moving through the world is a pleasure, and the speeds fit the distances.
- The mounts handle well and never stick.
- Travel between signs and realms is quick and clear.
- Nothing snags, traps or drops the investigator.

**Owns.**

- the mounts' motion, steering, gait, ground and reins;
- the signs and travel (`systems/checkpoints.ts`), the gates' walk, and the peace on arrival;
- the falls, the sea's pull and the sea's surface;
- the collision of the world;
- the Stairs of Slumber's stair, descent and lights;
- the portals' veils, and the long jumps' veil and loading;
- the map's travel and its realms.

**Mind.**

- The mounts' figures are RV18's.
- Held: `src/ui/mounts.ts` (#381).
- Protected:
  - the Borrowed Reins quest unlocks the chariot (2026-11-03);
  - the mounts were made slower (round 55);
  - a gate has no key (round 60);
  - every arrival is at peace (round 88);
  - the Stairs of Slumber's foes, milestones and realm (rounds 120 to 123);
  - the Spectral Chariot stays out of the menus.

**Read first.** `docs/MOUNTS.md`. In the log: *mounts*, *chariot*, *portal*, *gate*, *Stairs of Slumber*, *peace*.

**Instruments.**

- A traversal bot, on the soak's and the roam's pattern. It walks and rides every road of every realm and logs stuck
  frames, drops in speed, falls and escapes.
- `tests/houseWalk.test.ts`, `tests/walkOver.test.ts` and `tests/enclosedAudit.test.ts`.
- The time each kind of travel takes (sign to sign, gate to gate), by the clock and under the veil.

**Scenarios (L3).**

- ride the chariot from Arkham to Dunwich and back;
- drive the motor car (its DLC) through a town;
- travel from the map to a sign in another realm;
- walk through a gate both ways;
- descend the Stairs of Slumber;
- walk at an angle into every fence, wall corner and bridge rail of a town.

**Questions.**

- Do the walking, running and riding speeds fit the distances between the places that matter?
- Does a mount turn, stop, back off and recover well? Can it be stuck, or leave the investigator stuck on
  dismounting?
- Is a fast travel's or a gate's transition short? Does the player know where they are after it?
- Where does a body snag? Can it fall out of the world, or into water it cannot leave?
- Is the descent paced and fair at its density of foes?

**Leads.**

- Rounds 80 and 83 both left out hoof prints for the mounts.
- `src/render/mountAutomobile.ts` is on `OVER_LIMIT` (RV18 owns it).

**Directions.**

- A road-ride invariant over every realm: no stuck frame and no fall.
- Snags removed where they are measured.
- Hoof prints, if they cost S or M, on the steps package's pattern (`render/atm/steps.ts`).

**Human checks.** Ride for twenty minutes on a pad. Note every snag, and every turn that felt wrong.

### RV5: Dungeons as levels

**Goal.** Each of the 28 dungeons is a level worth remembering, with:

- its own look, its own sound and its own moment;
- a way that can be read without a map;
- loops and shortcuts back to a sign;
- fair surprises;
- a short run back to its horror;
- secrets that pay.

**Owns.**

- the dungeons' data, plans and kits, and their links, walls, rooms and furnishing;
- their shortcuts, drops, lurkers, traps and pits;
- their pictures inside: dressing, furniture, friezes, roofs, pillars, inlays, torches, doors, grates, and the
  Library's own;
- `tools/dungeon_map.mjs`.

**Mind.**

- A boss hall's encounter is RV20's; the foes' blows are Tier F.
- Protected:
  - rounds 108, 118 and 127, each asked for: each dungeon's look, its props, and its design as a level;
  - the traps and pits of 2026-11-27;
  - no fire beside what burns (2026-11-27).

**Read first.** `docs/LEVEL_DESIGN.md`, `docs/DUNGEON_MODELS.md`, `docs/SURFACE_DETAIL.md` and `docs/HALL_MIXES.md`.
In the log, rounds 108, 118 and 127, and the traps (2026-11-27).

**Instruments.**

- `node tools/dungeon_map.mjs`, with and without `--cells`.
- The tests: `levelDesign`, `levelRuntime`, `dungeonView`, `roofView`, `dungeonTraps`, `walkOver`, `fireClear` and
  `dungeonProps` (each `tests/<name>.test.ts`).
- A metrics table per dungeon:
  - the rooms, and the path from the door to the boss's fog;
  - the signs, the shortcuts and the rooms each saves;
  - the drops, lurkers, traps and secrets;
  - the looks used.
- The foe bot's falls in each dungeon.
- Stills of each dungeon's three most typical rooms.

**Scenarios (L3).**

- each dungeon from its door to its boss's fog, by the shortest way and by the whole;
- the run back from its last sign to its fog;
- every shortcut opened from its far side.

**Questions.**

- Has each dungeon an identity? Or do some read as others with new colours?
- Can the way be read from light, landmarks and sightlines? Where does the bot waste metres?
- Does every dungeon loop back to a sign before its horror? How long is the run back?
- Are the lurkers, traps and drops warned and fair? Can any be met with no way to see it coming?
- Are there holes, faces seen through, z-fighting, or a torch on a wall that is not there?
- Is the dark dark enough to fear and light enough to walk in (`world/gloom.ts`)?

**Leads.** By design, the Stairs of Slumber and the Ultimate Void have no shortcut. In every other dungeon,
`tests/levelDesign.test.ts` holds that a shortcut saves two rooms or more.

**Directions.**

- The metrics table as a generated doc, with an invariant on the run back.
- The three weakest dungeons by the metrics given a better loop, a landmark or a moment of their own.

**Human checks.** A player plays two dungeons blind. Note where they got lost, and how many times they ran back.

### RV6: Story, quests and words

**Goal.**

- The tale can be followed to each ending without a guide.
- Every quest says who asks, what for, where, and what it gives.
- Nothing can be broken or shut.
- The words are in the tales' own voice, consistent and clean.

**Owns.**

- the people, their places, their acts and their introductions;
- the quests, the lead and its way;
- what is overheard, the rooms' words and the death notes;
- the seals, the endings and the finale;
- the documents, lore lines, epitaphs, epilogues and credits;
- the Field Guide and the bestiary's notes;
- the story's language tables;
- the journal, the dialogue, the quest tracker and brief, the journey page, and the ending card.

**Mind.**

- Spoken lines (`src/data/speech*.ts`, `public/voice`): their words are fixed by their recordings, so any change is a
  proposal.
- Held:
  - `src/data/credits.ts`, `src/data/bestiaryNotes.ts`, and the story tables under `src/data/lang/story/` that #335
    changes;
  - `ui/journal.ts`, `dialogue.ts`, `questTracker.ts`, `journeyPage.ts`, `fieldGuide.ts`, `bestiaryPage.ts`,
    `credits.ts` and `endingCard.ts` (#381).
- Protected:
  - the endings, done in the world (round 99);
  - the way to each ending, always told and never shut (round 70);
  - the main line's skippable stage before its end;
  - the courts' pages, kept (asked: "keep the pages, remove the marks").

**Read first.** `docs/VOICES.md` and `docs/LOCALIZATION.md`. In the log: *quest*, *ending*, *journal*, *tracker*,
*dialogue*.

**Instruments.**

- A quest-graph script over `src/data/quests.ts` and what opens each stage. It checks that every stage can be reached
  from a new game, and that none can be shut by a death, a realm left behind, or an order of play.
- `tests/speech.test.ts`, `tests/voiceCoverage.test.ts`, `tests/storyI18n.test.ts` and `tests/i18n.test.ts`.
- A spelling and consistency pass over the English tables, with the game's own names gathered from its data as the
  dictionary's additions.

**Scenarios (L3).**

- the main line to each ending;
- a side quest started, left, and taken up again after a realm away;
- a quest giver's realm left mid-quest;
- a save loaded cold, as if after a week away, and the journal read.

**Questions.**

- Can each ending be reached by following what the game says?
- Does each quest say who, what, where and why? Does the tracker name the next step plainly?
- Can a quest be broken (a giver gone, an item lost, an order of play) or left with no way on?
- Do people say what fits, when it fits (`systems/overheard.ts`, `systems/roomWords.ts`, `systems/npcLife.ts`)?
- Is the writing in the tales' voice, with names consistent? Look for typos, anachronisms and modern idiom.
- Does the journal let a player who left for a week pick up the thread?

**Leads.** The horrors' houses' names, and the discovery's words. Their system belongs to RV20.

**Directions.**

- A reachability test over every quest.
- A journal account of the last thing done and the next step, if it lacks one.
- The words mended in all four tables, but never a spoken line's.

**Human checks.** A reader who knows the tales reads the documents of one realm, for voice and for errors.

### RV7: The mind: sanity, insight and dread

**Goal.** The mind is a source of tension and of choice:

- readable in what it costs and what it gives;
- felt in the picture and the sound, but never unplayable;
- true to every comfort setting.

**Owns.**

- sanity, insight, the veil and the hidden layer, the passages, the places' dread;
- the hooks: hallucinations and the reality tricks;
- the mind's pictures: the warp, the pressure, the shock, the gaze, the watchers, the dark eyes, the sleepers' breath,
  the tide, the lantern's life, the hidden pieces and the wrong stars;
- the mind's sounds;
- the mind's HUD;
- the map drawn wrong by a failing mind.

**Mind.**

- Held: `src/systems/hallucinations.ts` and `reality.ts` (#335).
- Tier F: what the mind does to the creatures' bodies (the variants, the eldritch writhing).
- Protected:
  - the wrong stars, tuned with the author several times (2026-11-23, 2026-11-25 and December);
  - the darker nights and the harder mind of round 58;
  - the lantern guttering out when Unmoored;
  - each band below Lucid dealing less and taking more (2026-11-27).

**Read first.** SPEC §3 (sanity, insight, the hidden layer) and `docs/ATMOSPHERE.md` (dread's picture and ears). In the
log: *sanity*, *insight*, *veil*, *stars*, *Unmoored*.

**Instruments.**

- A Node script that plays a scripted hour and logs, over time, sanity, insight and band, with what drained and what
  mended each.
- `computeFx` over stress from 0 to 1, drawn as curves (`render/fx.ts`).
- Stills at each band, using `?debug`'s sliders.
- Offline renders of the dread's sounds at each band.

**Scenarios (L3).**

- Lucid to Unmoored and back: in the open, in a dungeon, and in a fight;
- a hidden passage seen, opened and passed;
- insight spent at an Elder Sign.

**Questions.**

- Can the player tell, from the game alone, what costs the mind and what mends it?
- Is each band felt, and still playable, at the default FX cap?
- Do Flashes and Reduced motion govern every effect that flashes or moves the frame?
- Is the drain a nuisance anywhere, such as a realm where it never lets up?
- Are hidden passages found by those who look, and worth their insight (`VEIL`)?
- Do the watchers, the dark eyes and the follower stay rare enough to frighten?

**Leads.** The wrong stars have a long history: measure before you touch them, and propose rather than tune.

**Directions.**

- A sanity timeline test: every band can be reached and left as designed.
- A test that lists every intense effect and checks that each obeys the comfort settings.
- Readable cues of what is draining the mind, in the HUD's existing style.

**Human checks.** A player sensitive to motion plays half an hour at the default settings, then at Reduced motion.

### RV8: Progression and the economy

**Goal.**

- The curve is smooth: no wall that forces a grind, and nothing that trivialises the game early.
- Every purchase is a choice.
- Relics and keepsakes are worth finding, and the merchants are fair.
- NG+ is worth playing.
- The threat grades tell the truth.

**Owns.**

- the levels and what they are worth;
- the journeys and NG+;
- the arms and their reinforcement;
- finds, trade, the Reagent, relics and keepsakes;
- death and its Echoes;
- the journey's parts and the threat grades;
- the signs' calls, and the traders' places;
- the Elder Sign's menu, the shop, the find card and the arms page;
- `docs/NGPLUS.md`, and the generated `docs/BALANCE.md` and `docs/NGPLUS_RESULTS.md`.

**Mind.**

- Held:
  - `src/systems/levels.ts`, `arms.ts` and `src/data/playTuning.ts` (#335);
  - `src/ui/signMenu.ts` (#335);
  - `ui/armsPage.ts`, `findCard.ts`, `shopMenu.ts`, `signInspector.ts`, `signMove.ts` and `signRelics.ts` (#381).
- Tier F: `systems/mercy.ts` and `systems/measure.ts`, which are being replaced. The horrors' and the foes' numbers
  are RV20-B's and RV19-B's.
- Protected:
  - each attribute priced by its own levels (2026-11-29);
  - full level gains with no soft caps (2026-11-01), and a level cap of thirty each;
  - ten doses of the Reagent, and the Laudanum's fixed draught;
  - weapons to +10 by the shards;
  - moving a reinforcement costs Echoes, and spare insight is sold for Echoes (round 61);
  - the trader at the lamps (round 106).

**Read first.** `docs/BALANCE.md`, `docs/NGPLUS.md`, `docs/NGPLUS_RESULTS.md` and `docs/POI_REVIEW.md`. In the log:
*levels*, *Echoes*, *price*, *Reagent*, *relic*, *keepsake*, *NG+*.

**Instruments.**

- An economy model, as a Node test or script. It walks the main line realm by realm and sets the Echoes a player
  earns (foes, hoards, gifts, sold surplus) against the prices of the levels, wares and reinforcements they would want
  there.
- `tests/balance.test.ts` and `tests/ngPlus.test.ts`, read but not rewritten.
- The worth of each relic and keepsake against its cost.

**Scenarios (L3).**

- a level bought at an Elder Sign;
- a weapon reinforced to +5, then to +6 with a shard;
- a relic worn, then swapped;
- a merchant's ware bought, and a surplus vial sold;
- a death, and its Echoes taken back;
- NG+ begun.

**Questions.**

- Where along the main line does the income fall behind what the player needs?
- Which choices are false, where one option is always best?
- Which relics, keepsakes and wares are never worth it?
- Is the Reagent's and the Laudanum's economy tight but fair?
- Does each threat grade match what the realm holds?
- What does NG+ add, and does it pay?

**Leads.**

- `docs/BALANCE.md` exempts the Haunter (1.04 lives) and Azathoth.
- `docs/NGPLUS_RESULTS.md` leaves the Dunwich Horror and Simon Orne unbeaten by the bot at NG+7. Those are the
  horrors' side: RV20-B's.

**Directions.**

- The economy model as a test that flags walls.
- A clearer level-up screen that shows what the next level truly buys (`ui/levelGains.ts`).
- Wares placed where the curve needs them.

**Human checks.** A player buys their way through the first three realms. Note what they wanted and could not afford.

### RV9: The land's look and life

**Goal.**

- Each realm looks like itself and like its tale.
- Shapes read in the mist, the forms vary, everything stands on the ground, and nothing pops.
- The small lives make the land feel lived in.

**Owns.** The pictures of:

- the land, its props, houses, steeples and civic buildings, ruins, walls and fences;
- the flora and the ground cover, and the wind in them;
- the skyline and the far land;
- the sea;
- the Elder Signs' shrines, the gates' frames, the monuments' works and the dungeons' shells;
- the loot, the tomes and the notes;
- the small lives (`render/fauna.ts`, `critterLife.ts`, `skyLife.ts`, `sprites/critters.ts`).

It also owns the model and flora bakers and their shot tools.

**Mind.**

- Held: `src/render/propMeshes.ts`, `worldMaterial.ts` and `shaders/world.ts` (#335).
- Tier F: the creatures' sprite code (`src/render/sprites/` but `critters.ts`), which the critters share. Change the
  critters through `critters.ts` and `critterLife.ts` only.
- Protected:
  - round 111 (every recurring prop in its realm's forms) and round 117 (the props reviewed);
  - round 125 (the flora library);
  - the far land standing where it truly is (round 117);
  - the houses' roofs (2026-11-29);
  - the monuments, and the land thickened (2026-11-28).

**Read first.** `docs/FLORA.md`, `docs/TOWNS.md`, `docs/MONUMENTS.md`, `docs/SURFACE_DETAIL.md`, `docs/WEB_PARTS.md` and
`docs/GATES.md`. In the log: *props*, *houses*, *flora*, *skyline*, *far land*.

**Instruments.**

- `node tools/scene_shots.mjs`, `tools/town_shots.mjs`, `tools/flora_shots.mjs` and `tools/monument_shots.mjs`, at
  each realm's hour and weather.
- The tests: `objectView`, `outsideView`, `roofView`, `depthAudit`, `propMends`, `propForms`, `houseRoofs` and
  `housesClear`.
- Triangles and draws per chunk, with RV14.

**Scenarios (L3).**

- a walk down Arkham's main street;
- a walk through a wood in wind;
- the shore at night;
- the approach to a far landmark from 400 m;
- each realm's arrival at its gate.

**Questions.**

- Does each realm look like itself, and like its tale, at 640 × 360?
- Do the silhouettes read at 80 m in the mist? Is anything the player needs lost against the dark?
- Which forms repeat most where a player looks? What floats, sinks, pierces or fights another face?
- Does anything pop in or out as chunks stream?
- Are the scales true: doors, steps, rails, the investigator? Is the colour discipline kept (SPEC §2)?
- Do the small lives behave, vary and stay out of the way? (Crows, bats, rats, moths, gulls, whippoorwills, cats,
  fireflies.)

**Directions.**

- The most repeated forms given variants.
- Grounding and z-fighting mended.
- A far landmark in every realm to steer by, with RV3.

**Human checks.** Stills of each realm judged on a calibrated screen, against the tale's own descriptions.

### RV10: Light, air and the picture

**Goal.**

- The picture's identity holds: a low resolution, 64 colours, dither, and a grade for each realm. It is crisp and
  stable at every aspect.
- The night is readable.
- The atmosphere is deep, and each pass earns its cost.

**Owns.**

- the pipeline, the post pass, the present pass and even pixels;
- each realm's look and palette, and the world material;
- the lantern, the moon's, lanterns' and lamps' shadows, and the contact shadow;
- the world's lights and flames;
- the sky, its hours and omens, the overcast, and the lightning;
- the fog and mist, the shafts, the windows' spill and the air;
- the weather, wetness, reflections, mirrors and surfaces;
- particles and soft particles, and the eye's adaptation;
- the atmosphere hub and its parts (but dread, the sleepers and the sound);
- weather, the clock and the sky's strikes.

**Mind.**

- Held: `src/render/atmosphere.ts`, `worldMaterial.ts`, `shadows.ts`, `shaders/world.ts` and `src/data/fxTuning.ts`
  (#335).
- Tier F: the creatures' shaders and light (`shaders/sprite.ts`, `spriteFx.ts`, `spriteGrade.ts`, `castSprite.ts`,
  `bodyLight.ts`, `bodyMatter.ts`, `deathFx.ts` and `eldritch.ts`, and `render/creatureRelight.ts` and
  `silhouetteCasters.ts`).
- Protected:
  - the 640 × 360 default;
  - the brightness at 100% on the plain gamma (round 103);
  - even pixels (2026-11-03);
  - each realm's own grade, no two alike (`npm run check` holds it);
  - the darker nights (round 58).

**Read first.** `docs/ATMOSPHERE.md`, `docs/PERFORMANCE.md` and SPEC §2. In the log: *fog*, *mist*, *shadow*,
*brightness*, *night*, *lantern*.

**Instruments.**

- Stills at the bench's places, at each rung of the quality ladder, and at 16:9, 16:10, 21:9 and 4:3.
- The draws and programs of each pass.
- The post pass's uniforms (`tests/lanternShafts.test.ts`).
- `?look`.
- A stability check: two stills a frame apart as the camera turns slowly, differenced.

**Scenarios (L3).**

- one frame traced through every pass, from the world's draw to the present pass;
- a storm rolling in over a town;
- the lantern carried into a dungeon and out again.

**Questions.**

- Is the picture crisp and stable at every resolution and aspect?
- Can the player see the ground, the path and a threat at night, in every realm, at the default brightness?
- Are there shadow acne, swimming or peter-panning? Fog banding? Shimmer at low resolution?
- What does each pass cost? Which could a lower rung drop?
- Do the lights the player is drawn to (signs, lamps, windows) read from afar?

**Leads.** The ladder moves only the resolution; the fog and the shadows are always on (`docs/PERFORMANCE.md`).

**Directions.**

- A ladder whose lower rungs cost less in passes, with RV14. If it changes the look at the default rung, it is a
  proposal.
- Stability mended where it is measured.
- Aspects other than 16:9 framed well, the Steam Deck's 16:10 first.

**Human checks.** The picture on a real GPU at each rung, at night, in three realms.

### RV11: Sound and music

**Goal.** The mix is balanced and steady. Nothing clips, pumps or tires the ear. Spaces sound like their rooms, and the
music turns with the game.

**Owns.**

- the engine, the synth, the sampler and the variations;
- the ambience, the beds and the voices of each place;
- the foley and the steps;
- the ride and the car;
- the rooms' and spaces' sound, occlusion and the hearths;
- the weather heard;
- the realms' music and its loops;
- the speech's playback;
- the sound data, the measured levels (generated), and the audio tools.

**Mind.**

- Held: `src/render/audio/foley.ts`, `gameAudio.ts` and `src/data/creatureSounds.ts` (#335).
- Tier F: the attacks' sounds (`render/audio/attackAudio.ts`, `data/attackSounds.ts`) and the impact
  (`render/audio/impact.ts`).
- Protected:
  - the footsteps' level, set by the author's ear in rounds 83, 86 and 124;
  - every slider at 100% by default (round 61);
  - the ride and the horse kept quieter (rounds 61 and 68, and 2026-11-28);
  - Yuggoth without its buzz (round 68);
  - the recordings themselves.

**Read first.** `docs/SOUND.md`, `docs/VOICES.md`, `docs/ATMOSPHERE.md` (acoustics, night voices),
`public/audio/CREDITS.md` and `public/music/CREDITS.md`.

**Instruments.**

- Offline renders of scripted scenes through the game's own graph (`tools/sound_ab.mjs`, `tools/ride_ab.mjs`,
  `tests/soundRender.ts`). For each realm's calm, a town, a dungeon, a fight, a ride and a menu, measure:
  - integrated loudness;
  - short-term range;
  - true peak.
- The voices and nodes active in a busy fight.
- `tests/soundMix.test.ts`, `soundSync.test.ts`, `speechPlayer.test.ts` and `voiceCoverage.test.ts`.

**Scenarios (L3).**

- a sound followed from the event that asks for it through its bus to the output;
- a realm crossed into another, with its music;
- a fight begun and ended, with its duck.

**Questions.**

- Do the buses balance with each other, and under their sliders? Is the loudness steady from realm to realm and track
  to track (`render/audio/loudness.ts`)?
- Is there any clipping, pumping, dropout at the voice limits, or a sound cut off by another?
- What tires the ear over an hour: a loop, a spot sound, a step, the ride?
- Are occlusion and the rooms' reverb right where they are heard most (`audio/occlusion.ts`, `audio/space.ts`)?
- Do the music's turns land: realm to realm, calm to fight, fight to fall? What plays in a menu, on the map and in a
  cutscene?
- Which sounds matter for play, and are they captioned (with RV13)?

**Directions.**

- A test over offline renders that keeps each scene's loudness within a window.
- A master guard against clipping, if there is none.
- The ducking rules gathered in one table.

**Human checks.** The mix on speakers, on headphones and on a Steam Deck's speakers. An hour's listening for fatigue.

### RV12: The interface

**Goal.**

- Every screen can be reached and left with every device, and focus is never lost.
- Text fits in every language and at every scale.
- The HUD is as small as it can be and still enough.
- Notices are timed and never fight.
- Everything answers at once.

**Owns.** `src/ui/` but what other phases own (Appendix A), `src/data/uiMood.ts`, and `docs/UI_REVIEW.md`.

**Mind.**

- Held: PR #381, the author's polish of the HUD, menus and chrome (38 files of `src/ui`).
  - Read its diff first, and build nothing it already does.
  - Prefer to run after it merges; otherwise run as RV12-A.
- Protected:
  - the menus' mist, the title's veil and the intro's mist, shown untouched in `docs/UI_REVIEW.md`;
  - the vitals at the upper left, and the boss's bar lower, thinner and quieter (round 52);
  - the quest tracker at the right;
  - hints kept in the Field Guide (round 58);
  - the map's small key (2026-10-25);
  - IM Fell English and its lining figures (round 74 and 2026-11-03).

**Read first.** `docs/UI_REVIEW.md`. In the log: *menu*, *HUD*, *banner*, *notice*, *cursor*.

**Instruments.**

- Playwright stills of every screen and menu page, in all four languages and at the UI scale's ends, at:
  - 1280 × 720 and 1280 × 800;
  - 1920 × 1080 and 2560 × 1080;
  - 3840 × 2160.
- Overflow found by measure: a DOM element whose scroll size passes its box, or a canvas line wider than its room.
- Walks through every page by pad only and by keyboard only, counting dead ends and lost focus.

**Scenarios (L3).**

- pause, then every page, then back, on each device;
- the map opened, zoomed, marked and closed;
- a notice raised during a menu;
- the HUD through a fight, a rest and a death.

**Questions.**

- Can every screen be reached and left by each device? Is Back always where it is expected?
- Does the text fit at every scale and in every language? Are the terms the same everywhere?
- Is the HUD as small as it can be and still enough? Are notices timed and queued?
- Is everything readable over any ground? On a Steam Deck (1280 × 800), is any text under 9 px?
- Does each screen answer at once? Is there a freeze on opening the map or the journal?

**Leads.**

- `docs/UI_REVIEW.md` reviewed some screens in source only: the title gate, the place banner, the cutscene bars and
  the desktop shell's pages.
- `src/ui/mapScreen.ts` and `src/ui/menuKit.ts` are on `OVER_LIMIT`.

**Directions.**

- A UI overflow test across the languages and scales.
- A pad walk test over every page.
- The slowest screens opened faster.

**Human checks.** The interface on a television at three metres, and on a Steam Deck held in the hands.

### RV13: Accessibility and localization

**Goal.** The game is open to more players, and reads as well in German, French and Spanish as in English.

**Owns.**

- the settings and their tabs, the captions, the UI scale and the resolution setting;
- the language machinery (`src/core/i18n.ts`, `pace.ts`) and the main tables (`src/data/lang/{en,de,fr,es}.ts`);
- the completeness of every table, though each area's words stay its owner's;
- `docs/LOCALIZATION.md`, and a new `docs/ACCESSIBILITY.md`.

**Mind.**

- Held: the main language tables and several area tables, and `src/data/playTuning.ts`'s settings (#335).
- Protected: the defaults the author set: the camera, the resolution, the brightness and the volumes.

**Read first.** `docs/LOCALIZATION.md`, `docs/UI_REVIEW.md`, and the settings' tabs as they are: Display, Sound,
Play, Accessibility and Controls. Use the Game Accessibility Guidelines (basic and intermediate) and the Xbox
Accessibility Guidelines as the yardstick, from what you know of them.

**Instruments.**

- A checklist pass against the guidelines, with evidence for each line.
- A scan of every string table: completeness, placeholders that differ between languages, and each line's length
  against its English.
- A glyph scan: every character any table can print, checked against the subset fonts in `public/fonts`.
- A colour-only scan of the interface's signals: a choice's figures in green or red, and the anomaly hues used as cues.

**Scenarios (L3).**

- the whole game set to German, then the first hour played;
- the subtitles at their largest, through a cutscene and a dialogue;
- Reduced motion and Flashes off, through a fight with a horror.

**Questions.**

- Can every device be remapped (with RV2)?
- Are the subtitles right in size, background, speaker's name and pace? Is every sound that matters to play shown?
- Is colour ever the only signal? Are the anomaly hues safe as cues for the common colour blindnesses?
- Do Reduced motion, Flashes, shake and vibration govern everything they should? Can holds and rapid presses be
  avoided?
- What is there for difficulty and assists, and is it said plainly?
- Do the German, French and Spanish fit, read naturally, and use the tales' names as their editions do?
- Is every glyph a language prints in the subset fonts?

**Leads.**

- The menus' chips colour a choice's figures green or red (`src/ui/menuChips.ts`).
- The German, French and Spanish have never been read by a native speaker.
- The pad cannot be remapped (RV2).

**Directions.**

- Chips with a sign as well as a colour.
- A glyph coverage test.
- `docs/ACCESSIBILITY.md`, listing what the game offers, since stores ask for it.
- Missing subtitle options, defaulting to off.

**Human checks.**

- a native speaker for each language;
- a colour-blind player;
- a player who plays one-handed or with a remapped pad.

### RV14: Performance, memory and loading

**Goal.** The frame keeps within the spec's budgets on an integrated GPU. Memory holds over hours, and the game starts
quickly.

**Owns.**

- the frame statistics and the time slicer;
- the world's streaming and chunks, and the scene's streaming (`src/render/worldScene.ts`);
- the quality ladder (`render/autoQuality.ts`), the frame meter, the first launch's picture, the bench, the loading
  and the graphics watch;
- `vite.config.ts`, `tests/budgets.test.ts` and `docs/PERFORMANCE.md`.

It reads everything else.

**Mind.**

- Held: `src/render/autoQuality.ts` (#335).
- Tier F: the creatures' draws (`render/rigidBatch.ts`, the sprite batches). Measure them; do not change them.
- Protected: what a player sees and hears. A change for performance that alters the look at the default rung is a
  proposal.

**Read first.** SPEC §2's budgets, `docs/PERFORMANCE.md`, and `docs/PLAYTEST.md` (round 38's every place).

**Instruments.**

- `?bench` (`window.__bench`) and `node tools/boss_shots.mjs --info`, for draws, triangles and programs at the busiest
  places.
- A Node bench of `stepGame` under a crowd, and of one chunk's build. The world is pure, so both run in Node.
- CDP heap snapshots and object counts (geometries, textures, listeners), before and after a long scripted ride.
- The build's chunk sizes, and what each imports.
- A cold start's network log: what is fetched before the title, and before control.
- The slicer's time per frame.

**Scenarios (L3).**

- one frame at the busiest place, followed from `stepGame` to the GPU's queue;
- a realm streamed in, crossed and left;
- a cold start, to control.

**Questions.**

- Where does a frame pass 150 draws? What makes the most: props, cover, the shadows' passes, the lights?
- What could be merged, instanced, culled or drawn less often?
- Does a chunk's build keep within 2 ms per frame? Does the simulation's step stay cheap in a crowd?
- What is allocated every frame? Does memory return after a realm is left?
- What blocks the first frame? How are the 277 MB of music fetched (`render/audio/trackCache.ts`)?
- Is the ladder's lowest rung enough for an integrated GPU?

**Leads.**

- Round 38 measured 63 to 257 draws per frame (shadow passes included). It also measured up to 640,000 triangles at
  Whateley's farm, and 540,000 at the hub. Many later rounds have added to the land since. The spec's budget is 150
  draws.
- `docs/PERFORMANCE.md` has no number from real hardware.
- The ladder moves only the resolution.

**Directions.**

- Every bench place under 150 draws.
- A draw-count test in Node that counts the draw-producing objects of a built chunk's scene, with no renderer needed.
- A disposal test: a realm streamed in and out ten times leaves the counts where they were.
- A ladder whose lower rungs save more than resolution alone, with RV10.

**Human checks.** The bench on an integrated GPU (the Intel Iris Xe or Radeon 680M class) and on a Steam Deck: the
frame time and the 1% lows at each rung.

### RV15: Saves, robustness, the desktop shell, stores and CI

**Goal.**

- No save is ever lost.
- The game survives what a computer does to it.
- The shell is safe, and the store builds are right.
- CI is green and trustworthy.

**Owns.**

- the save, its versions and its autosave;
- the crash log, the crash screen and what a report may carry;
- the shell and the desktop bridge;
- the achievements and the records;
- the edition, the links and the demo's keep list;
- `desktop/`, `tools/demo/` (but its art), and the release, store and packaging tools;
- `.github/`;
- the release, Steam, demo, press and store docs.

**Mind.**

- Held:
  - `src/systems/save.ts` (#335);
  - `package.json` and `package-lock.json` (#353);
  - `src/ui/achievements.ts` (#381).
- Protected:
  - what a crash report may carry (round 56);
  - a save kept twice (round 46);
  - the licence and the AI disclosure (2026-10-26).

**Read first.** `docs/RELEASE.md`, `docs/STEAM.md` and `docs/DEMO_BUILD.md`. In the log: *save*, *crash*, *Steam*,
*itch*, *licence*, *release*.

**Instruments.**

- Tests of `desktop/serve.js` with crafted paths: `..`, encoded separators, absolute paths, and a symlink out of
  `dist/`.
- A save fuzz: truncated, garbage, every older version's shape, and a newer version's.
- `npm audit`, and CodeQL's alerts.
- The workflows' recent runs (`gh api "repos/DroDigital/Seventy_Steps/actions/runs?per_page=30"`).
- `npm run package:linux` and `npm run smoke`, where the container allows.

**Scenarios (L3).**

- a save, from the event that asks for it to the bytes on disk (desktop) and in `localStorage` (browser), and back;
- a frame that throws, through to the crash screen;
- the shell's start, through to its first page.

**Questions.**

- Is every save written whole or not at all, on the desktop and in the browser? Is it read back from every older
  version?
- What does the game do when the WebGL context is lost, audio is refused, storage is full or denied, or a system
  throws?
- Does `app://` refuse every path outside `dist/`?
- Is the preload bridge as small as it can be? Are navigation, new windows and external links guarded?
- Is the itch.io unlock file (`desktop/itchDlc.js`) read safely?
- On Steam: are the achievements wired and named? Cloud saves? The overlay? The app id is still 0, and
  `tools/check_release.mjs` refuses a Steam build without one.
- On CI: why was `validate` red on `main`? Are the workflows' permissions least privilege? Are actions pinned? What do
  the time and the cache cost?
- Are the credits and licences complete for everything shipped?

**Leads.**

- `desktop/serve.js`'s path handling, and `desktop/itchDlc.js`'s unlock file.
- `npm audit`'s advisories (node-tar among them on 2026-12-12), and CodeQL's open alerts.
- The Windows build is unsigned, and the Mac notarisation has been written but never run.
- The game has never run on a real Steam client, with a controller, on a GPU, or on Windows 10 (`docs/RELEASE.md`).

**Directions.**

- Save fixtures for every version, and a fuzz test.
- `serve.js` hardened, with tests.
- CI green, with its permissions narrowed.
- A clear message on a lost WebGL context.

**Human checks.** Install and play on:

- Windows 10 and Windows 11;
- macOS on Apple silicon and on Intel (Gatekeeper);
- two Linux distributions;
- a Steam client (achievements, overlay, cloud);
- the itch.io app.

### RV16: Code health, tests, tools and docs

**Goal.**

- The code is easy to change, and the tests are quick and trustworthy.
- The tools still run.
- The docs say what is true.

**Owns.**

- `src/main.ts`;
- the system order, the components and the events;
- the developer's commands, console, panels and routes;
- the editor;
- the test harness, its configuration and `tsconfig*.json`;
- `package.json`'s scripts (not its dependencies);
- the tools and docs that no one else owns;
- `README.md`;
- CLAUDE.md, by proposal only.

**Mind.**

- Held: `src/main.ts`, `src/systems/game.ts`, `components.ts` and `gameEvents.ts` (#335).
- CLAUDE.md is the author's. A change to its rules or its shape is a proposal. A fact in it that is wrong, such as a
  path or a command, is mended surgically.

**Read first.** `tests/hygiene.test.ts` and `vitest.config.ts`, and SPEC §0 and §5.

**Instruments.**

- A list of unused exports, from the TypeScript compiler's API or by search.
- The tests' durations (`npx vitest run --reporter=json`).
- The check run three times, for flakiness.
- A docs path checker over every backticked path in CLAUDE.md and `docs/*.md`.

**Scenarios (L3).**

- `npm run check` followed from its first file to its last;
- a new system added, as CLAUDE.md says it is done, and what that takes.

**Questions.**

- Which over-limit files can be split along their responsibilities, with a gain?
- What is duplicated across the render kits? What code is dead?
- Do the layers hold? How many `any`s and non-null assertions are there, and why?
- Which comments no longer say what the code does?
- Why does the check take seven minutes? Which tests could be faster without holding less?
- Which tools no longer run? Which docs point at files that are gone?

**Leads.**

- 24 files are on `OVER_LIMIT`.
- CLAUDE.md is 84 lines but 111 KB. SPEC §5 asked for a file of 40 lines or fewer.
- Vitest itself notes that `isolate: false` would save about 58 s of the check. Measure the flakiness first.
- The discovery's machinery, switched off since round 69, and `src/systems/vigilCall.ts`. RV20 settles their fate
  with the author; RV16 removes the dead code if told to.

**Directions.**

- A docs path test: every backticked path in CLAUDE.md and `docs/*.md` exists, or is marked as on another branch.
- Dead code removed, with proof that it is dead.
- The slowest tests made faster, without holding less.
- The splits of over-limit files that later phases need.
- A proposal to the author for a short CLAUDE.md, with its folder map moved to a doc of its own.

**Human checks.** None, beyond the author's answer on CLAUDE.md.

### RV17: The investigator in combat (Wave B)

**Goal.** The investigator's side of every fight is crisp, readable and fair:

- an input answers on its frame;
- every weapon has its weight and its use;
- stamina paces without nagging;
- the roll and the parry can be learned;
- lock-on chooses well;
- a hit taken is always understood.

**Owns.**

- the investigator's actions, combat, movement, control, stamina and vitals;
- the revolver and the gun, lock-on, the targets, and the rule that blows do not pass walls;
- the moves and the weapons;
- the hurt effects, the swing trails, the flask, and the Echoes' wisps.

**Mind.**

- Tier F: the foes' side of every exchange: their blows, volumes and hurt parts, the impact of a blow on them, and the
  fair-play contract.
- Held: most of these files are changed by #335, so run as RV17-A until it merges.
- Protected:
  - stamina debt on every costly action, never stacking (2026-10-28);
  - the quicker dose (2026-11-29), and the Reagent kept when its dose is cut short (2026-11-09);
  - criticals and weak points lighter (round 60);
  - the roll's arm drawn in (2026-11-23), and the hold of the weapons (December);
  - Shift for the heavy attack.

**Read first.** `docs/PLAYER.md`. In the log: *stamina*, *parry*, *roll*, *lock*, *weapon*, *dose*.

**Instruments.**

- Frame data generated from `src/data/moves.ts` and the clips: startup, active, recovery, cancel windows and stamina,
  for every move of every weapon.
- The bots.
- `tests/playerClips.test.ts`, `tests/playerPose.test.ts` and `tests/reach.test.ts`.

**Scenarios (L3).**

- a light chain, a heavy blow, a parry, a roll, a shot, a reload and a dose: each followed from its press to its end;
- a lock-on switched among three foes.

**Questions.**

- Does every input answer on its frame? Are the buffer and cancel windows generous but exact?
- Does each weapon have a role? Do two weapons do the same thing?
- Does stamina pace the fight, or nag?
- Can the roll and the parry be learned from what the game shows?
- Does lock-on choose the foe the player meant? Can it switch well?
- After a hit taken, does the player know what hit them and from where?

**Directions.**

- A frame-data table generated into `docs/` from the data, with an invariant on the cancel windows.
- Weapon roles made distinct where the table shows two the same.
- Lock-on switching by the stick's direction, if it is not so.

**Human checks.** A soulslike veteran plays three fights with each weapon on a pad, and reports latency, weight and
fairness.

### RV18: The investigator, the people and the mounts as figures (Wave B)

**Goal.** Bodies move with weight and without faults. The gaits blend, feet hold the ground, and the people of a town
feel alive. The mounts move as their speed says.

**Owns.**

- the investigator's figure, parts, clips and pose, the gaits, the stride and the inertia;
- the hit reactions and the lantern's swing;
- the people's figures, acts, props and life;
- the mounts' figures, harness, rider and reins;
- the figure tools in `tools/player/` and the baked `src/data/player/`.

**Mind.**

- Held: the programme's Phase 6c skins the investigator and the people (`render/figureSkin*.ts` on its branch). It
  changes `investigator.ts`, `npcFigures.ts`, `poses.ts`, `figures.ts` and `stridePhase.ts`: wait for it.
- The clips and the model are made in Blender by code (`tools/player/`, `docs/PLAYER.md`). Change them there and bake;
  never by hand.
- Protected:
  - the people's life, for the people only (round 83);
  - the walk loosened (2026-11-28);
  - the trader's lean (2026-12-11).

**Read first.** `docs/PLAYER.md` and `docs/MOUNTS.md`. In the log: *gait*, *walk*, *people*, *trader*, *horse*.

**Instruments.**

- `PLAYWRIGHT_MODULE=… node tools/player_shots.mjs <out> turn|npcs|clip <move>|gait`.
- `python3 -I tools/player/check.py <clip> --module <m>`.
- `tests/playerClips.test.ts`, `stridePhase.test.ts` and `gaitLife.test.ts`.

**Scenarios (L3).**

- a walk that starts, turns, runs and stops;
- a town's people through an hour;
- the chariot from a stand to a gallop and back.

**Questions.**

- Do the gaits blend without foot sliding, at every speed?
- Do turns, stops and starts read?
- Are the people varied enough in a town? Do their acts loop visibly?
- Do the mounts' legs and wheels match their speed?
- Does any limb pass through the body, or a weapon through a wall at idle? Does a seated figure float?

**Directions.**

- A foot-slide invariant over the gaits.
- More variety in the people's acts, where it is measured thin.
- The mounts' gaits matched to their speed by a test.

**Human checks.** The figures judged in motion on a real screen at full frame rate.

### RV19: Foes in the world (Wave B)

**Goal.** Foes are placed where the land and the tale want them. They notice, hunt, search and give up in ways a
player can read and play against, and they never stick or sit in a wall. Allies keep up.

**Owns.**

- the foes' brain, perception, tactics outside the fight's turns, rounds, population and spawning;
- the files of wanderers;
- the allies' trail;
- the spawn plan;
- the archetypes and the hunt's numbers.

**Mind.**

- Tier F: how a foe chooses and strikes its blows in a fight (`systems/attackChoice.ts`, and the programme's
  `foeChoice`), and its turn-taking, which the programme rewrites.
- Held: `src/systems/tactics.ts`, `spawn.ts`, `src/data/archetypes.ts`, `lifeTuning.ts` and `wanderers.ts` (#335).
- Protected:
  - no foe in a wall (round 110);
  - more foes where the land asks for them (round 61);
  - the rank and file weighed by what they are (round 98);
  - twenty foes on the Stairs of Slumber (round 121);
  - dialogue safety, and arrivals at peace.

**Read first.** SPEC §3C (the foes), and `docs/LEVEL_DESIGN.md` (lurkers). In the log: *foe*, *hunt*, *spawn*,
*density*, *ally*.

**Instruments.**

- `tests/roam.test.ts`, `foeBot.test.ts`, `enclosedAudit.test.ts` and `soak.test.ts`.
- A hunt trace: each foe's awareness and state over time, in scripted meetings. Meet each from the front, from behind,
  at a run and in the dark.

**Scenarios (L3).**

- a foe roused, hunting, losing the investigator, searching and going home;
- a pack calling;
- an ally following through a town and a dungeon.

**Questions.**

- Can a player read what a foe heard or saw?
- Do packs call fairly?
- Do foes leash, and come home sensibly?
- Are they posted where they belong? Are any stuck, idle in a wall, or in the sea?
- Do the allies keep up, and never stick (round 123)?

**Directions.**

- Awareness cues a player can read, in the game's existing style.
- A hunt invariant: no foe stuck or idle in a solid.
- Density tuned where the trace shows a realm empty or crowded.

**Human checks.** A player sneaks past a pack and fights another. Note what they could and could not read.

### RV20: The horrors' encounters (Wave B)

**Goal.** Every horror:

- is found by a trail worth following;
- is approached safely, through a fog the player understands;
- is fought in a place that tells its tale;
- is returned to quickly after a fall;
- is left with a reward and a word that closes its story.

**Owns.**

- the candles, the ways and the courts, the discovery, the houses and the omens;
- the arenas, the fight's flow, the fog gates and the changes to an arena;
- the places (`src/world/places/`) and their enclosures, sets and gates;
- the music of the fights, the arrivals' cutscenes, the boss HUD and the cutscene bars;
- the horrors' scaling and tuning, once #335 has merged;
- the boss place tools.

**Mind.**

- Tier F: the horrors' bodies, blows, auras and deaths' looks (`src/data/bossDeaths*.ts`), their volumes and fair
  play; `src/systems/seaBosses.ts` and `signatures/`.
- Held: `src/data/cutscenes*.ts` and `src/render/cinema.ts` (#335), and `src/ui/bossHud.ts` (#381).
- Protected:
  - nothing on a way can hurt (round 68);
  - no puzzles at the doors (round 69);
  - the pages kept, and the acts' marks removed;
  - no ring of mist: the mist stands in the gate (round 78);
  - the candle set aside the way (round 62);
  - the cutscenes kept inside the fog and clear of the set (rounds 61 and 68);
  - every horror's own arrival (round 61);
  - the boss indicators kept quiet (round 70).

**Read first.** `docs/BOSS_PLACES.md`, `docs/GATES.md`, `docs/ARENA_MIXES.md` and `docs/BOSS_MODELS.md`. In the log:
rounds 61 to 78, and *candle*, *fog*, *court*, *house*, *arrival*.

**Instruments.**

- A run-back table from the world's plan: the path and its time, walking and running, from the nearest lit candle
  and from the nearest Elder Sign to each fog.
- `tests/bossStand.test.ts`, `tests/wayTraps.ts` and `tests/bossPlaces.test.ts`.
- `node tools/boss_shots.mjs` (views: approach, gate, fight, high).
- Each fight's music plan (`render/audio/bossPlan.ts`).

**Scenarios (L3).**

- one horror of each band, from its first omen, through its fall, to the run back after a death;
- a fog entered with a companion.

**Questions.**

- Is each horror's trail (omens, house, court, pages) worth following? Does it say where to go?
- How long is each run back? Is it ever dangerous or tedious?
- Does the fog say what lies beyond, and how hard (`fogThreat`)?
- Does the arrival's camera show the horror and its place? Is anything in the way?
- Does the music enter, lift and end with the fight?
- Does the fall pay, and close the tale?

**Leads.**

- The houses' names are never shown. `HouseSeen` fires only from the discovery system, which has been switched off
  since round 69 removed the puzzles.
  - Nothing pays the discovery's acts and rewards, and `src/systems/vigilCall.ts` is dead with it.
  - Show the names by another trigger (build and log), and ask the author whether the dead machinery goes.
- `docs/BALANCE.md` exempts the Haunter (1.04 lives) and Azathoth.
- NG+ leaves the Dunwich Horror and Simon Orne unbeaten by the bot at NG+7.
  - The horrors' numbers are held.
  - Measure again after the programme's fair-play contract lands.

**Directions.**

- Every run back under a target set from the measurements. The candles exist to keep it short.
- The houses named when first seen.
- The music's cues checked fight by fight.

**Human checks.** A player fights three horrors on a pad, dies to each, and runs back. Note the time, and the mood.

### RV21: Co-op (Wave B)

**Goal.** A second player can join and leave at any moment. The camera holds both, and nothing breaks with two seats.

**Owns.**

- the seats, the co-op and its life;
- the companion's input, session, page, HUD and figure;
- the co-op tuning and words;
- `docs/COOP.md`.

**Mind.**

- Held:
  - `src/systems/coop.ts` and `coopLife.ts` (#335);
  - `src/ui/coopHud.ts` and `coopPage.ts` (#381).
- Protected:
  - with a companion, every foe takes half of each blow (asked);
  - the companion is a seat, not a creature.

**Read first.** `docs/COOP.md`. In the log, the co-op entries of 2026-11-30 and after.

**Instruments.**

- The soak with two seats.
- `tests/coop.test.ts`.
- Playwright with two simulated pads.

**Scenarios (L3).** Join and leave at each of these moments:

- a menu, a cutscene and a fight;
- on a mount, at a gate and on the descent;
- a dungeon's drop.

**Questions.**

- Does the shared camera work when the two are far apart? Does the tether?
- Can a struck-down companion be raised?
- Are the prompts and the HUD clear for two?
- Do two pads of different families work together?
- Does a save with a companion load as it should?

**Directions.**

- An invariant over joins and leaves at every moment.
- The camera's spread tuned where the soak shows a seat lost.

**Human checks.** Two players play an hour together on two pads.

### RV22: Integration and the closing report

**Goal.** Play the whole game as the campaign left it, measure it against the baseline, close the ledger, and hand
over what remains.

**Steps.**

1. **The checks.** From the latest `main`, run:
   - `npm run check:all` and `npm run build`;
   - `npm run build:demo`, `npm run check:demo` and `npm run smoke:demo`;
   - packaging and `npm run smoke`, where the container allows.
2. **The balance.** Run `BALANCE_WRITE=1 npm run audit` and `NGPLUS_WRITE=1 npm run audit`, and compare the tables
   with the baseline's. Note the programme's state at the time.
3. **The play-through.** Run a scripted pass of the main line: bots where they reach, and `render_game_to_text()` at
   each part's start. Then run RV1's first-hour timeline again.
4. **The *after*.** Run the baseline's instruments again, and write the scorecard's *after* for every area.
5. **The creature seams.** Gather them into `docs/review/CREATURE_SEAMS.md`, for the programme.
6. **The queues.** Order the author queue by value, and HUMAN_CHECKS by risk.
7. **The release.** Make `CHANGELOG.md`'s *Unreleased* ready for a release, and propose a version.
8. **The report.** Write `docs/review/REPORT.md`: what changed, what was measured, what remains and what is risky.
   Fold the campaign's corrections into this prompt.

**Done when.** The ledger is closed, the report and the seams are written, and every check is green.

## Appendix A: Who owns what

RV0 copies this block into the ledger's coverage map, completes it, and writes `tools/review/owners.mjs` to read it.

- Each line is a phase (or `F` for frozen) and a glob. In a glob, `*` matches within a name, `**` matches any depth,
  and `{a,b}` gives alternatives. Braces are expanded first.
- Every line that matches a file is weighed. The winner is the pattern with the longest literal prefix: the text
  before its first `*`, `?` or `{`. A tie goes to the earlier line.
- Tier F therefore comes first, and the folder defaults come last.
- Tests go to the phase that owns their subject; RV0 assigns them.

```owners
# Tier F: the 3D programme's (Appendix B)
F     src/render/sprites/{atlas,batch,beasts,directional,gear,masses,parts,raster,reviewed,reviewedMerge,skins,uprights}.ts
F     src/render/{aoeLook,assemblies,attackFx,attackLook,attackTheme,beams,blood,bloodPools,blowKit,blowMarks,blowMatter,blowPen,bodyGround,bodyWeather,boltViews,bossArrival,bossAuras,bossDeathFx,bossFootfalls,bossFx,bossPresence,castPlan,combatFx,creature*,decals,eldritch,fightViews,flashLights,foe*,fxForms,fxKit,gore,goreCut,groundFx,impactFx,matterFx,matterLook,meleeFx,presence,rifts,rigidBatch,shotKit,shotLook,shotShapes*,silhouetteCasters,spriteTone,strikeTentacles,surgeView,telegraphs,traceless,walkCycle,windup,wound}.ts
F     src/render/shaders/{bodyLight,bodyMatter,bossAura,castSprite,deathFx,eldritch,protoplasm,sprite,spriteFx,spriteGrade}.ts
F     src/render/audio/{attackAudio,impact}.ts
F     src/systems/{attackChoice,blasts,clouds,creatures,hazards,hurt,measure,mercy,projectiles,seaBosses,signatures,specials,strikePlans,strikes,variantSwap}.ts
F     src/systems/signatures/**
F     src/data/entities/**
F     src/data/{assemblyShape,attackSignatures,attackSounds,attacks,beamStyles,bodies,bodyLight,bossAttackTheme,bossAuras,bossDeath*,bossMove*,bossPace,bossPunish,creatureAura,creatureFx,foeBlows,foeTuning,gore,reviewedLook,shotForms}.ts
F     tools/sprites/**
F     tools/{sprite_review,reviewed_look,add_reviewed_frames,replace_reviewed_sprite,pack_reviewed_assets,repaint_creature_sprites,install_sprite_paint,test_install_sprite_paint,test_sprite_paint_bake,test_sprite_paint_landmarks}.py
F     tools/demo/{pack_art.py,art/**}
F     docs/{CREATURE_ART,SPRITE_REVIEW,SPRITE_QA,SPRITE_HANDOFF,SPRITE_PROMPTS,SPRITE_BATCHES,ART_BRIEFS,ATTACK_FX}.md

RV1   src/ui/{titleScreen,titleFlow,titleSlots,titleWake,logo,logoArt,logoPlan,intro,ashCard,ashFx,fonts,tipCard,firstSteps,hintWatch,hints,demoEnd}.ts
RV1   src/systems/{hook,demo}.ts
RV1   src/data/intro.ts
RV1   src/world/demoBorder.ts
RV1   src/render/demoMist.ts

RV2   src/core/{bindings,device,ecs,events,geom,input,loop,mouseLock,noise,padFamily,padMap,pads,rng,rumble}.ts
RV2   src/systems/{camera,inputBuffer,runSetting}.ts
RV2   src/data/{cameraModes,rumble}.ts
RV2   src/render/{followCamera,rumbleFx,feel}.ts

RV3   src/world/{worldMap,land,terrain,heightfield,relief,regionBlend,regionPlan,roads,features,placements,sitePads,occupancy,planFill,props,thickets,escape,poiPlan,poiSites,namedPlaces,mapData,monumentKit,monumentPlan,monumentSite,civics,townPlan,houseParts,houseRuns,houseAddons,sealWings,footprints,tidyProps,groundContact,groundKind,validateWorld}.ts
RV3   src/world/{monuments,edits}/**
RV3   src/systems/{overworld,overworldTypes,exploration,places,pois,poiGifts,survey,marker}.ts
RV3   src/data/{regions,regionFeatures,sites,pois*,monuments*,townPlans*,townTypes,placeNames,relief,worldEdits}.ts
RV3   src/data/lang/map/**
RV3   src/ui/{minimap,mapScreen,mapArt,mapChrome,mapFit,mapIconKit,mapIcons*,mapLabels,mapMarks,mapPainter,mapView,markSprites,leadMark}.ts
RV3   tools/{monument_sites,monument_shots,town_shots,world_edits}.mjs
RV3   docs/{TOWNS,MONUMENTS,POI_REVIEW,WORLD_EDITOR}.md

RV4   src/systems/{mounts,mountGait,mountGround,mountMotion,mountPortal,mountReins,mountSteer,horseIdle,checkpoints,gateWalk,peace,falls,waterFall,seaChop}.ts
RV4   src/world/{gatePlan,abyssStair,descent,shrine,walkOver,worldCollision,colliders,colliderGrid,wallFlush,seaSurface}.ts
RV4   src/render/{portalViews,stairNewels,stairLights,hoofFx,dragTentacle}.ts
RV4   src/ui/{veil,journeys,mapTravel,mapRealms,mounts}.ts
RV4   src/data/{mounts,slumberTuning}.ts
RV4   docs/{MOUNTS,MOUNT_CAR_REFERENCES}.md

RV5   src/world/{dungeonKit,dungeonParts,dungeonContacts,dungeonLinks,dungeonWalls,roomStyle,roomFurnish,moundBanks,wallJoins,gloom,trapPlan,pitForms,shortcutPlan,hallSet,caches}.ts
RV5   src/systems/{shortcuts,drops,ambush,dungeonTraps,trapHits}.ts
RV5   src/render/{siteMeshes,dungeonDressing,dungeonFurniture,dungeonLook,dungeonFriezes,dungeonRoofs,floorInlay,sconces,torchSpacing,wallTorches,wallMotifs,pillarForms,roomWalls,hallLore,hallWalls,hallRoof,loreItems,furnitureKit,kitItems,doorViews,doorShapes,trapViews,trapShapes,grateShape,shortcutViews,lurkFx,lightSight,textureInterior,textureLibrary,libraryLamps,setShapesBooks}.ts
RV5   src/data/{dungeons,dungeonsDeep,dungeonsFar,dungeonsWaking,lairs,roomBuild,kits,dungeonLooks,dungeonSkins,dungeonTraps,levelTuning,shortcutLooks,roomSets,hallSets*,hallLore*,doors,burns}.ts
RV5   tools/dungeon_map.mjs
RV5   docs/{LEVEL_DESIGN,DUNGEON_MODELS,SURFACE_DETAIL,HALL_MIXES}.md

RV6   src/systems/{npcs,npcSpots,npcLife,npcIntroduction,actFor,quests,lead,leadWay,questMarks,overheard,roomWords,deathNotes,endings,finale,seals,sealCount,tally}.ts
RV6   src/data/{npcs,npcsFar,npcActs,quests,documents*,overheard,loreLines,epitaphs,epilogues,endings,endingNarration,finale,credits,fieldGuide,bestiaryNotes,bestiaryFacts,rumors,regionEpigraphs,deathLines,speech*,cutscenesEndings}.ts
RV6   src/data/lang/story/**
RV6   src/render/finale*.ts
RV6   src/ui/{journal,dialogue,questTracker,questBrief,questMarks,loreLine,endingCard,credits,journeyPage,partCards,fieldGuide,bestiaryPage}.ts
RV6   tools/finale/**
RV6   docs/VOICES.md

RV7   src/systems/{sanity,insight,veil,hiddenLayer,passages,hallucinations,reality,realityTricks,placeAura}.ts
RV7   src/render/{fx,fxController,warpWaves,pressure,shock,gaze,watchers,watcherSteps,darkEyes,darkEyeRules,sleepers,sleeperBreath,hiddenViews,passageViews,passageShapes,lanternLife,realityFx,tide,dreadCalm,dreadDebug,lens}.ts
RV7   src/render/shaders/skyWrong.ts
RV7   src/render/atm/{dread,sleeper}.ts
RV7   src/render/audio/{mindEars,mindTide,follower,breathBed,dread}.ts
RV7   src/render/audio/atm/dread.ts
RV7   src/ui/{mindHud,mapWrong}.ts
RV7   src/data/{dreadPicture,dreadSounds,mindSounds,sleeperBreath}.ts

RV8   src/systems/{levels,levelWorth,cycles,ngPlus,arms,finds,trade,reagent,relics,relicLoadout,keepsakes,death,journey,threat,signCalls,balanceMigration}.ts
RV8   src/world/{traderAt,traderPlan}.ts
RV8   src/data/{wares,traders,relics,keepsakes,journey,lootTuning,ngPlusTuning,regionPress,bossStanding}.ts
RV8   src/data/lang/keepsakes/**
RV8   src/render/echoFigure.ts
RV8   src/ui/{signMenu,signRelics,signMove,signInspector,signLore,levelGains,shopMenu,findCard,armsPage,keepsakeGlyphs,weaponGlyphs,relicGlyphs,threatWords}.ts
RV8   docs/{BALANCE,NGPLUS,NGPLUS_RESULTS}.md

RV9   src/render/{terrainMesh,propMeshes,propShapes,propKit,propSettle,landmarkShapes,houseMesh,houseShape,houseRoof,houseExtras,steepleShape,civicForms,ruinForms,ruinWall,fieldForms,treeForms,pineForms,shrubForms,rockForms,stoneForms,flora*,foliage*,textureFoliage,understory,nearGrass,groundCover,coverBuilder,coverPieces,baseCover,crownUnder,windField,windKit,skyline*,horizonGlow,titanGlow,sea,seaMask,seaRipples,seaWaves,splashFx,tentacles,tentacleMesh,tentacleShape,signMeshes,signViews,signCallViews,gateFrame*,dungeonShell,shell*,workKit,workShapes*,setShapesMonument,meshKit,textures,textureGround,textureMasonry,surfaceDetail,chimneys,paneLife,fauna,critterLife,skyLife,worldLife,glints,beacons,poiFx,groundPickups,loot*,tome*,paper*}.ts
RV9   src/render/sprites/critters.ts
RV9   src/render/shaders/{foliage,wind,sea,farPlace,skylineFar}.ts
RV9   src/world/{haunts,lanternModels,seabedWindow}.ts
RV9   src/data/{propLooks,houseLooks,foliage,floraTuning,windTuning,coverKinds,fauna,skylines,farLooks,gateFrames,tomeTuning,paperTuning,dungeonShells,psxDetail}.ts
RV9   src/data/{models,flora}/**
RV9   tools/{models,flora,psx}/**
RV9   tools/{flora_shots,scene_shots}.mjs
RV9   docs/{FLORA,WEB_PARTS}.md

RV10  src/render/{pipeline,postPass,present,evenPixels,realmLook,realmPalette,palette,worldMaterial,lantern,lanternShadow,lanternAir,colliderShadow,moonShadow,moonFrame,moonShafts,lampShadows,lampAim,shadows,worldLights,flames,fireSpot,fireLife,modelLantern,halos,sky,skyForce,skyHours,skyOmen,overcast,heatLightning,lightning,lightningPath,skyStrikeFx,volumetricFog,mistWakes,windowSpill,spillPlan,ambientAir,airKinds,breath,weather,wetness,wetSheen,reflection,mirrorMath,mirrorView,softParticles,particles,eyeAdapt,nightFx,atmosphere,coat,bodyPush,trample,footprints,footprintPlan,footPuffs,footfalls,blastWaves}.ts
RV10  src/render/atm/{air,ground,horizon,mist,sky,steps}.ts
RV10  src/systems/{weather,clock,skyStrikes}.ts
RV10  src/data/{looks,fogs,skyAir,mistLight,hours,cosmos,coats,groundSkin,airFields,weatherSkins,coldBreath,lanternMotes,horizonLife,bodyTuning,fxTuning,flameAtlas,markAtlas}.ts
RV10  tools/{flames,marks}/**
RV10  docs/ATMOSPHERE.md

RV11  src/data/{sounds,voices,samples,sampleLevels,takeTrim,foleySounds,doorSounds,actBeats,plannedSounds,realmMusic,music,acoustics,lightSounds,ambienceHours,ambienceRoles,ambienceSounds,placeSounds,footSounds,dungeonAmbience,roomSounds,rideTuning,mountSounds,carSounds,paperSounds,tomeSounds,trapSounds,shortcutSounds,stormSounds,creatureSounds}.ts
RV11  tools/{audio_levels,foliage_sounds,voice_process}.py
RV11  tools/{sound_ab,ride_ab}.*
RV11  tools/ride_ab.page.js
RV11  docs/{SOUND,SUNO_SPEECH}.md

RV12  src/data/uiMood.ts
RV12  src/data/lang/{pages,screens}/**
RV12  docs/UI_REVIEW.md

RV13  src/ui/{settings,captions,uiScale,resolutionSetting}.ts
RV13  src/core/{i18n,pace}.ts
RV13  src/data/lang/{en,de,fr,es,index}.ts
RV13  docs/LOCALIZATION.md

RV14  src/core/{frameStats,slicer}.ts
RV14  src/render/{worldScene,autoQuality}.ts
RV14  src/world/{chunks,streaming}.ts
RV14  src/ui/{perfMeter,autoQualityRun,bench,loading,graphicsWatch}.ts
RV14  vite.config.ts
RV14  tests/budgets.test.ts
RV14  docs/PERFORMANCE.md

RV15  src/systems/{save,saveVersion,achievements,records}.ts
RV15  src/ui/{autosave,crashLog,crashScreen,shell,desktop,achievements,scrub}.ts
RV15  src/data/{edition,links,achievements,demoContent}.ts
RV15  desktop/**
RV15  tools/demo/**
RV15  tools/{check_release,package_mac,smoke_packaged,steam_upload,itch_push,itch_art,store_shots,dlc_car_art}.mjs
RV15  .github/**
RV15  docs/{RELEASE,STEAM,DEMO_BUILD,PRESS_KIT,STORE_PAGE,CAR_DLC_UPLOAD_TEMPLATE,ITCH_DEVLOG_rc2}.md

RV16  src/main.ts
RV16  src/{boot.ts,demoFlag.d.ts}
RV16  src/editor/**
RV16  src/systems/{game,components,gameEvents,developerCommands}.ts
RV16  src/data/{tuning,playTuning,roster,registry,schema,validate,placeholders,arena}.ts
RV16  src/ui/{debugHooks,debugPanel,developerConsole,devReveal,gameEvidence,freeCamera,lookTest,orbitRig,runExtras,trailer,mountGallery,fxLab,bestiary}.ts
RV16  src/world/{arena,arenaScene,testScene}.ts

RV17  src/systems/{actions,combat,movement,playerControl,stamina,gun,revolver,lockOn,targets,walled,vitals}.ts
RV17  src/data/{moves,weapons}.ts
RV17  src/render/{hurtFx,swingTrails,flaskFx,echoFx,echoLook,echoPath,echoPose}.ts

RV18  src/render/{investigator,playerParts,playerPose,playerClips,armsMeshes,armReach,poses,gait,gaitLife,stridePhase,inertia,poseBlend,hinge,hitReact,lanternSwing,lanternSway,lanternCover,npcFigures,npcActs,npcProps,personLife,figureBlink,figureGaze,figureSway,bodyKit,pipeSmoke,swings,heavySwings,figures,actorViews,actorPlace,blobShape,mount*,horse*,draft*,chariotFittings,automobileMotion,riderPose,reinLines}.ts
RV18  src/data/player/**
RV18  src/data/gaitTuning.ts
RV18  tools/player/**
RV18  tools/player_shots.mjs
RV18  docs/PLAYER.md

RV19  src/systems/{brain,perception,tactics,roam,allyTrail,population,spawn,wanderers}.ts
RV19  src/world/planSpawns.ts
RV19  src/data/{archetypes,lifeTuning,wanderers}.ts

RV20  src/systems/{candles,ways,discovery,found,omens,vigilCall,bossArena,bossFight,bossScaling,fogGates,arenaChanges,fightActions,fightPhase,fightTypes,courtPlans,courtPosts,azathothFloor}.ts
RV20  src/world/{arenaDecor,arenaFront,arenaGround,arenaHouse,arenaPlace,arenaSet,arenaWay,candlePlan,discoveryPlan,closure,enclosure*,placeKit,placeEmit,fogFit}.ts
RV20  src/world/places/**
RV20  src/render/{bossFog,bossFogShader,fogBreach,fogGates,fogSight,gateRig,gateViews,candleShapes,candleViews,wayFx,wayShapes,wayViews,vigilMarks,courtLife,courtMist,courtsBuilt,poolMesh,signalFx,rodFx,arenaAir,setShapes*,modelKit,cinema*,azathothFloor,omenFx}.ts
RV20  src/render/audio/{bossMusic,bossPlan,bossScene,bossScore,bossThemes,wayAudio}.ts
RV20  src/ui/{bossHud,cinemaUi}.ts
RV20  src/data/{arenaHouses*,arenaMists,arenaOuter,arenaSets*,arenaStyles,arenaWays*,discoveries*,gateStyles,bossCards,fogThemes,bossMusic,bossMusicMap,bossTuning,cutscenes,cutscenesBoss,cutscenesDeep,cutscenesFall,cutscenesMore,cutscenesRest,setKits}.ts
RV20  tools/models/boss/**
RV20  tools/{boss_shots.mjs,boss_music.py}
RV20  docs/{BOSS_PLACES,GATES,BOSS_MODELS,ARENA_MIXES}.md
RV20  docs/boss_places/**

RV21  src/systems/{seats,coop,coopLife,coopTypes}.ts
RV21  src/core/coopInput.ts
RV21  src/ui/{coopSession,coopPage,coopHud}.ts
RV21  src/render/companionFigure.ts
RV21  src/data/coopTuning.ts
RV21  src/data/lang/coop/**
RV21  docs/COOP.md

# Folder defaults, last: they lose every tie
RV2   src/core/**
RV16  src/systems/**
RV3   src/world/**
RV10  src/render/shaders/**
RV11  src/render/audio/**
RV10  src/render/**
RV12  src/ui/**
RV13  src/data/lang/**
RV16  src/data/**
RV16  tests/**
RV16  tools/**
RV16  docs/**
RV16  {README.md,CLAUDE.md,CHANGELOG.md,package.json,package-lock.json,tsconfig*.json,vitest.config.ts,index.html}
```

## Appendix B: The frozen manifest

Seeded here, and checked by RV0 against the tree and the programme's branch:

- the `F` lines of Appendix A;
- `public/creatures/**`, the reviewed creature art and its manifest;
- the programme's own files on its branch: `src/render/models/`, `src/data/hurt/`, `render/figureSkin*.ts`,
  `systems/escape.ts`, `stance.ts`, `foeChoice.ts`, `hurtParts.ts`, `data/foeMoves*.ts`, `foePace.ts`,
  `public/creatures/models/`, `tools/creatures/` (#388) and `docs/creature_models/`;
- the seven allies' bodies, wherever their roster entries draw them;
- the creature tests: those of the sprites, the reviewed art, the attacks' effects (`tests/bossFxAudit.test.ts`), the
  movesets and the gore. RV0 lists them by name.

One seam runs the other way and must be recorded, not mended. `src/systems/creatures.ts` reads the art: its
`MODEL_PREFIX` and `REVIEWED_BODY`.

## Appendix C: Choices the author made

This is a seed, not the whole list. The history check (§4.2) is the rule. Each was asked for, and the log has its
line.

- **Camera and controls.**
  - Classic is the default camera, of three looks (the Long lens was removed).
  - The camera is free during a dialogue (round 68).
  - Shift is the heavy attack's modifier.
  - The developer console stays behind Ctrl+Alt+Shift+D (2026-11-24).
- **The picture.**
  - 640 × 360 is the default resolution (2026-11-03).
  - The brightness is 100% on the plain gamma (round 103).
  - No sigils on the ground, and no wave lines in the tide auras (round 109).
  - The boss indicators are quiet and quickly gone (round 70).
  - The creatures have no body motion (round 83).
  - The menus' mist, the title's veil and the intro's mist are untouched, as are the intro's ash and its typeface.
- **The sound.**
  - Every slider defaults to 100% (round 61).
  - The footsteps' level was set by ear (rounds 83, 86 and 124).
  - The ride and the horse are quieter (rounds 61 and 68, and 2026-11-28).
  - Yuggoth has no buzz (round 68).
  - The narrator's voice (rounds 39 and 46).
- **The world.**
  - Nothing on a way to a horror can hurt (round 68).
  - No puzzles at the doors (round 69).
  - The courts keep their pages and lose their marks.
  - The mist stands in the gate, not in a ring (round 78).
  - A gate has no key (round 60).
  - The candle stands aside the way (round 62).
  - The world warns and never bars (2026-11-28).
  - The way to each ending is always told and cannot be shut (round 70).
  - The secrets show as a plain white "?", faint grey once found, with no pop-up.
- **Difficulty and the economy.**
  - The horrors do not scale with the player's level, and no blow kills from full health.
  - Ten doses of the Reagent; the Laudanum's fixed draught; a dose kept when cut short.
  - Weapons go to +10 by the shards.
  - Each attribute is priced by its own levels, with full gains and a cap of thirty.
  - The bosses' authored health (rounds 97 and 100).
  - Arrivals are at peace (round 88), and dialogue is safe.
  - Stamina debt on every costly action, never stacking.
  - The Borrowed Reins unlock the chariot.
  - With a companion, every foe takes half of each blow.
- **The interface.**
  - The vitals are at the upper left, and the boss's bar is lower and quieter (round 52).
  - The hints are in the Field Guide, and the control tips are on small cards.
  - The quest tracker is at the right.
  - The map has a small key, larger figures and up to twelve markers.
  - IM Fell English, with lining figures.

## Appendix D: Instruments and generated files

**Routes** (`npm run dev`, then the dev server's address):

- `?fresh`: a new game, with no title.
- `?demo`: the demo.
- `?arena`: the combat arena.
- `?bestiary`: every roster entity.
- `?spawn=<id>[&variant=eldritch|boss]`: one entity.
- `?look`: the look test.
- `?perf`, or F3: the frame meter.
- `?bench`: the benchmark (`window.__bench`).
- `?trailer[&hold=n]`: the picture alone.
- `?mounts`: the coach-house.
- `?edit`, or F8: the world editor (development builds only).
- `?debug`: the debug panel, plus `window.game`, `world`, `audio`, `life`, `cinema`, `pipeline` (`grab()`), `sky`,
  `scene`, `camera`, `settings`, `fxlab`, `notes`, `tomes`, `dread` and `render_game_to_text()`.

**Tools:**

- `node tools/dungeon_map.mjs [--cells] [id …]`
- `node tools/boss_shots.mjs <out> [--views …] [--info stats.jsonl] [boss …]`
- `node tools/scene_shots.mjs [url] [name …]`
- `node tools/town_shots.mjs <out> name:region:x:z:h:tx:tz:th …`
- `node tools/flora_shots.mjs <out> …`
- `node tools/monument_shots.mjs <out> …`
- `node tools/monument_sites.mjs …`
- `node tools/sound_ab.mjs`
- `node tools/ride_ab.mjs <out> [port] [case …]`
- `PLAYWRIGHT_MODULE=… node tools/player_shots.mjs <out> turn|npcs|clip <move>|gait`
- `python3 -I tools/player/check.py <clip> --module <m>`
- `node tools/world_edits.mjs describe|apply <file>`

**Test sets:**

- `npm run check`: the everyday set.
- `npm run audit`: the `AUDITS` of `vitest.config.ts`: soak, bossBot, foeBot, bossStand, bossFxAudit, dungeonView,
  roofView, outsideView, objectView, roam, enclosedAudit, houseWalk, balance and ngPlus.
- `npm run check:all`: both, as CI runs them.
- `npm run check:demo` and `npm run smoke:demo`.
- `npm run build` and `npm run build:demo`.
- `npm run smoke`: the packaged game.

**Variables:** `SOAK_SEEDS`, `SOAK_FRAMES` and `SOAK_FIRST` widen the soak. `BALANCE_WRITE=1` and `NGPLUS_WRITE=1`
rewrite the tables. `VOICES_INDEX=1` rewrites `public/voice/index.json`, and `VOICES_TODO=<file>` lists the lines not
yet recorded.

**Generated files**: never edit these by hand. Each comes from its tool:

| Generated file | Made by |
|---|---|
| `src/data/models/` | `tools/models/bake_models.py`, `tools/models/bake_boss_models.py` |
| `src/data/player/` | `tools/player/` |
| `src/data/flora/` | `tools/flora/build.py` |
| `src/data/markAtlas.ts` | `tools/marks/bake_marks.py` |
| `src/data/flameAtlas.ts` | `tools/flames/bake_flames.py` |
| `src/data/psxDetail.ts` | `tools/psx/bake_psx_textures.py` |
| `src/data/sampleLevels.ts` | `tools/audio_levels.py` |
| `src/data/bossMusicMap.ts` | `tools/boss_music.py` |
| `src/data/reviewedLook.ts` | `tools/reviewed_look.py` (Tier F) |
| `src/data/bossStanding.ts`, `docs/BALANCE.md` | `BALANCE_WRITE=1 npm run audit` |
| `docs/NGPLUS_RESULTS.md` | `NGPLUS_WRITE=1 npm run audit` |
| `src/data/worldEdits.ts` | `tools/world_edits.mjs` |
| `docs/BOSS_MODELS.md` | `tools/models/boss/mapping.py` |
| `docs/SPRITE_REVIEW.md` | `tools/sprite_review.py` (Tier F) |
| `public/voice/index.json` | `VOICES_INDEX=1` |

## Appendix E: Open items carried in

The open items known on 2026-12-12. RV0 makes each one a finding.

| # | Item | Owner |
|---|---|---|
| 1 | `npm run check` red on `main`: `src/render/siteMeshes.ts` at 315 lines, not on `OVER_LIMIT`; CI's `validate` red for it | RV0 |
| 2 | The horrors' houses never named on screen: `HouseSeen` fires only from the discovery, switched off since round 69 | RV20 |
| 3 | The discovery's acts and rewards paid by nothing; `src/systems/vigilCall.ts` dead with it | RV20, then RV16 |
| 4 | German, French and Spanish never read by a native speaker | RV13 |
| 5 | `docs/TOWNS.md`, *Not done*: rivers, Innsmouth on the sea, alien settlements | RV3 |
| 6 | Hoof prints for the mounts (left out in rounds 80 and 83) | RV4 |
| 7 | The menus' chips: green and red alone carry the meaning | RV13 |
| 8 | No remapping of the pad's buttons | RV2 |
| 9 | Never tried on a Steam Deck (1280 × 800, 16:10) | RV2, RV10, RV12 |
| 10 | The run back from candle and sign to each fog never measured | RV20 |
| 11 | 24 files on `OVER_LIMIT` | RV16 |
| 12 | CLAUDE.md at 111 KB against SPEC §5's 40 lines | RV16 (proposal) |
| 13 | `desktop/serve.js`'s `app://` paths, and `desktop/itchDlc.js`'s unlock file | RV15 |
| 14 | `npm audit`'s advisories (node-tar) and CodeQL's open alerts | RV15 |
| 15 | 63 to 257 draws and up to 640,000 triangles a frame (round 38), against a budget of 150 draws; no real-hardware numbers; a ladder that moves only the resolution | RV14, RV10 |
| 16 | `docs/BALANCE.md`'s exemptions (the Haunter, Azathoth); the NG+7 results (the Dunwich Horror, Simon Orne) | RV20-B |
| 17 | Windows unsigned; Mac notarisation never run; never run on a Steam client, a pad, a GPU or Windows 10 | RV15 |
| 18 | `docs/UI_REVIEW.md`: the title gate, the place banner, the cutscene bars and the shell's pages reviewed in source only | RV12 |
| 19 | The check's seven minutes; Vitest's note that `isolate: false` would save about 58 s | RV16 |
| 20 | `src/systems/creatures.ts` reading the art (`MODEL_PREFIX`, `REVIEWED_BODY`) | creature seams |

## Appendix F: Words used here

- **The programme**: the 3D adversaries work, PR #335 and the pull requests stacked on it.
- **Tier F, H, S**: frozen, held and free (§2.1).
- **Wave A, Wave B**: the phases that can run now, and those that wait on the programme.
- **RV<n>-A, RV<n>-B**: a Wave B phase's analysis and its build.
- **L1, L2, L3**: the depths of reading (§4.3).
- **Flagship**: a phase's largest improvement (§6.3).
- **The author queue**: the questions for the author, in the ledger (§7.1).
- **The creature seams**: where the rest of the game leans on the creatures' art (§7.6).
- **Ruled**: settled by a choice the author made, in `docs/DECISIONS.md`.
- **The investigator, the horrors, the foes, the people**: the player's character, the bosses, the lesser enemies and
  the non-player characters, as the game's own docs call them.
- **A realm, a sign, a gate, a fog**: a region of the world, an Elder Sign (the resting place), a portal between
  realms, and the wall of fog before a horror.
