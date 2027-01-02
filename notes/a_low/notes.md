# a_low: notes (animals: frogs, crabs, fish, dolphins, seals, lizards, grazers)
- scripts: a_low/run.sh <script.ts> args = runs a TS script against the worktree's sources in node (alias @w = src). water.ts, pools.ts, minima.ts there.
- merged claude/wonderful-meitner-33uooz at 815b5b5c1.
- Fauna's `time` and the wonders' f.time are one clock. Rings: render/seaRipples addRipple(x,z,uTime,strength); drops: splashFx (add plop()).
## 1 FROGS
- FOUND: Dunwich has NO open water but one 1.7 m pool. DECIDED: marsh pools in the land's own closed hollows ("stretches of marshland"): src/world/marsh.ts (pure, flood fill of local minima), a level sheet drawn at each (render/marshSheets.ts, createSheetMaterial), known to foley, wading, herds.waterOver, not to the planning (chunkContent/groves ask inlandWater: recursion!).
- frog: herd rule by water, sits at the brink; clip `pipe` driven by flashAt's clock (swarms.ts) ; goes 'dives' by leaps (`hops`), own spread of fright.
- see.py = viewer of a kind's clips (usage in its head). herdlist.ts <region> <critter> lists companies with their index for life_shots.
- DONE: marsh pools (35), chorus clock (data/chorus.ts, render/chorus.ts), Critter fields rests/spreads/leap/back, HerdGround.pool, plop() in splashFx, night wired in lifeBodies (was wired nowhere), bullfrog.py (3 rounds: good), life_shots flags --eye --look --who.
- NEXT: game pictures g1,g2 (shots1.sh, log shots1.log); tests (smallLives CLIPS has it; herds.test own case for frogs); docs row.

## FROM THE LEAD (15:55)
The branch claude/wonderful-meitner-33uooz now holds all three animal lanes together, every clash settled (fauna.ts, lifeModels, lifeBodies, lifeActs, herdLife, herds, bake.py, smallLives.test). Merge it NOW, before touching those files again: `git merge claude/wonderful-meitner-33uooz`. Recordings are wired by me: Critter `cry`/`idle`/`says`; `go` in tools/creature_sounds.json is what is heard as it makes off. Leave those fields alone. tools/plant_studio.mjs --life <region>:<critter>:<n> photographs a company among its growth without a running game (a quarter of the memory and time of life_shots): use it first.

- (lead, 15:58) main now has the frogs and crabs merged; on it tests/herds.test.ts fails for bullfrog ("undisturbed they feed and stroll": it does not stroll) and crab ("away" within 2 s): give each its own case as you planned, and add crab, crab_pale to CLIPS in tests/smallLives.test.ts. Their voices are in: bullfrog sings on noteAt (render/fauna.ts sing), goes in with a plop at l.splash; crab patters as it goes.

## FROM THE LEAD (18:57): a usage limit cut everyone off at 16:20 and the machine was restarted. Nothing of yours is lost.
Your worktree now stands on claude/wonderful-meitner-33uooz at 38a73601f: all seven lanes merged, clashes settled, and with them the horizon session's work (solid far land, ships, a sea that runs to the horizon: docs/HORIZON.md, src/render/skyline.ts, src/render/far/). What you had not committed is committed. Do not redo it: look at `git log --oneline -12` and go on. Servers are up again on your port. Sources of the far land, sky.ts, shaders/sea.ts: not yours to touch.
Failing on the merged tree, yours to mend (never by loosening): tests/herds.test.ts "a crab goes sideways..." (crab: 0 > 0); tests/waterLives.test.ts "dunwich: shallow, whole in their hollows" (-108,718 bank at 4), "rlyeh: ..." (1038,2262 bank at 9), "go round it in one ring of deep water" (undefined for null). herdLife.ts was merged with the deer's `ways`: does()/feedsOf() there. seal, lizard and grazer are baked but have no life in the land yet.

## 19:30 (after the restart)
- st/ held unsynced work (seal, lizard lives): merged into the worktree by 3-way (resolve.py). Worktree has it all now; st/ and sync.sh are dead: do not use.
- tests mended: marsh.ts lets the water down to its bank (bankOf), crab test comes up to the outermost; waterLives passes. herds.test fails only for deer/kangaroo (a_four's).
- tools/plant_studio.mjs: new `--wonder name@x,z[:n]`, `--comes m/s`, `--who/--over/--look/--holds/--middle`; studio now lives the wonders (marsh water, lice, shoal) and splash. st.sh <out.png> args = runs it through the queue. Pictures in a_low/p.
- NEXT: pictures frogs, crabs, lice, shoal, lakefish, dolphins, seals, lizards; grazers' life (rows along beds' edges).

## FROM THE LEAD (19:09): voices. The deer, kangaroo, pigeon, magah and fish are heard now (main branch, 708030334). A wonder is given `audio: Pick<GameAudio, 'beast'>` in render/wonders/index.ts and calls audio.beast(<kind>, 'call' | 'go', at, <metres it carries>, gain); it names its kinds in `heard`. Penguin, seal, buopoth and the grazers' shutting are recorded and waiting: leave their `cry` out, I add it once your animal is in. Nothing for you to do.
- grazers' life written: world/bedRows.ts (line along a bed's edge by planting.bandAt), render/rowLife.ts, render/lanternReach.ts, ROW_LIFE, HERDS.yuggoth (27 rows); tests: herds (rows, light, seal), tests/lizards.test.ts. To run: batch2/3.sh pictures (p/), tests t2.log.
## FROM THE LEAD (19:50): your new files are dated 2027-01-02 in their headings; today is 2027-01-01. Put that right in the ones you touch (I do the rest at the merge). The map (docs/MAP.md) names your files of the first batch already; add only what is new since: bedRows, rowLife, lanternReach, the seal, the lizards, the grazers.
## FROM THE LEAD (20:16): the land's animals and the waters' are joined in claude/wonderful-meitner-33uooz (f54de62c2 or later), every clash settled. MERGE IT NOW, before you touch fauna.ts, marsh.ts, critterLife.ts, render/fauna.ts, smallLives.test.ts, plant_studio.mjs or plants/studio.ts again. What is new in it:
- the studio: one subject says for itself `/k=v,k` or `@k=v,k` (both work), with every flag of both lanes (`--does --along --who --over --look --holds --middle --comes`), and looks higher at a great beast.
- voices wired: seal (calls awake, idle 50 s), grazer (each is heard as it shuts: rowLife returns true as it does), buopoth (idle 48 s, 70 m; the young one is silent). What sleeps does not call.
- MARSHES.dreamlands has murk 2.6 (clear): judge it in a picture.
## FROM THE LEAD (20:26): a_four had laid pools in the Dreamlands too (the buopoths' drinking places): one rule now, theirs by size, yours by colour (tint .075 .08 .15, murk 5), your fish in them. Merge claude/wonderful-meitner-33uooz; your test for them may need its place changed, not its demand.

## FROM THE LEAD (2 January 00:10): cut off by the allowance at 20:40, machine restarted. The worktree is level with claude/wonderful-meitner-33uooz, where ALL lanes are merged. Nothing runs in the background any more: what the notes call "running" must be started again if it is still wanted.

## 2 JAN, 00:00 UTC (the critic's pass begun by another): looking at every sheet and picture; t4.log had 1 failure (waterLives: 13 of 19 waters lit, 13.3 wanted) to see first.
### Faults found from the pictures of 1 Jan (worst first)
1 DOLPHINS cannot be seen: near view a faint V, from the shore nothing at all. A wonder nobody sees.
2 LIT FISH of the lake: hair-thin lines, lost at 10 m; the tarns' picture was never taken (the studio threw: lived() of studio.ts:397).
3 SHOAL: from shore an even glowing ellipse (a saucer), near a flat patch of foam; leapers are specks.
4 FISH in R'lyeh's pool: lies as if on dry rock, splash drops are big shards and blobs (made for a man's wading).
5 SEAL: as it dives one frame pale blue-white under water; the near flank black; moon's image in small pools a slab, cut hard by rings.
6 LIZARDS in a row: same pose, same spacing. 7 crabs put claws down all at once; crab_mid showed none. 8 frogs lost at 7 m (heard, not seen).
- 00:20 UTC done: dolphins' wake/heave brighter and longer (PACK.wake/over), lit fish broader with a least width by distance + laid about deep cells (every tarn has some), shoal boils in three places, bigger fish, glints (flecks), plop's drops by size. Batch b1.sh -> p/n_*.png (running).
- 00:15: found why a seal under water was a pale ghost: the body's alpha mark (.75) under a murky sheet became a wet floor's mark (.9..1) and the post pass mirrored the sky in it. waterSheet.ts `keeps` (MAX alpha), used by marsh.ts. Crabs keep their claws up till each goes; lizards lie unevenly (BASK.looser, askew); frog and seal eyes shine in the lantern; frog, seal night raised. b1.sh restarted with --unplanted (plants take ten minutes on this crowded machine).
- 00:36 dolphins: near now good (n_dol.png: fins, heave, wake). From the shore only a faint dashed line: wakes become glints (pip) beyond 16..38 m (PACK.wake.lies/glints): to be photographed again in b2. docs FAUNA_REALMS/MAP/TOOLS corrected already. Lizard test: 'all one way' held (no flip).
- 01:02 CRITIC ROUND 2, pictures m_*.png. Good now: shoal near (m_shoal.png), dolphins near+shore, lit fish in tarn and lake, lizards irregular (m_liz_goes), seal goes in and is NOT a ghost (m_seal_goes), fish at the pool's edge (m_fish16). Faults: frogs black at 1.5 m and unseen at 6 m -> night 3.1; crabs brown on brown at 10 m from the lens -> night 2.3; a leaping fish's glint a lamp's halo -> half .11; gasping fish dim -> night 3.9. Seal's last dive: fine row being taken (b3.sh -> r_*.png). Grazers need the planted realm (bed rows): n4.
- Tests 01:00: 8 files, 90 passed; tsc and check:shell clean.
- 01:24 r_*.png: seal now cut by the water it goes through (r_seal_goes); gasping fish clearly a mackerel (r_fish); pale crab read from the game's lens (r_fish_play right), brown crabs still small on sand at 10 m (honest shortfall). r_shoal/r_frog: lens in the ground / frog already gone: taken again in b5 (s_*.png). n4 = grazers in the planted realm.
