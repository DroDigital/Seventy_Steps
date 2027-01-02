# a_four notes
- refs (looked at): a_four/ref/foxes.jpg deers.jpg hop0.jpg (kangaroo hop in six). ref/get.py takes more.
- order: fox -> deer -> kangaroo -> buopoth. Kit read: coded.py fourfoot.py rabbit.py small.py bake.py; herds.ts herdLife.ts critterLife.ts fauna.ts lifeActs.ts lifeBodies.ts read.
- Plan fox: tools/fauna/fox.py; habit 'rove': data/rovers.ts, world/rounds.ts (stations along walks and walls), render/roverLife.ts; lives kept by fauna.ts outside chunks. Clips: walk trot run look listen pounce scratch sit glanceL/R.
- FOX: tools/fauna/fox.py baked (body+11 clips good, 2 rounds; refs). look.py (close views, --check), clay.py, joints.py, run.mjs (bundle+run ts in node), rounds.ts+map.py (map of rounds) are my tools.
- Engine so far: fourfoot `way1..` tail in world dirs + mirrored(); coded.almond eye; world/rounds.ts + data/rounds.ts (graph of stops), wayClear body/sightClear, worldScene wornJob. NEXT: render/roundLife.ts, CRITTERS fox habit 'round', lifeActs, lifeBodies pace, fauna.ts keeps them, LIFE_MODELS, demo rules (keep.ts livesThere + world.ts ROUNDS), tests (CLIPS, rounds.test.ts), life_shots for rounds.
- roundLife.ts, lifeTuning ROUND_LIFE, critterLife rover, lifeActs asTold, lifeBodies, fauna.ts rove() all written; keep.ts + world.ts prune; life_shots has `round:<region>:<critter>:<n>:<what>` (go/bolt/live/clip). fox has down/up clips. NEXT: pictures in the game g1; tests/rounds.test.ts; docs.

## FROM THE LEAD (15:55)
The branch claude/wonderful-meitner-33uooz now holds all three animal lanes together, every clash settled (fauna.ts, lifeModels, lifeBodies, lifeActs, herdLife, herds, bake.py, smallLives.test). Merge it NOW, before touching those files again: `git merge claude/wonderful-meitner-33uooz`. Recordings are wired by me: Critter `cry`/`idle`/`says`; `go` in tools/creature_sounds.json is what is heard as it makes off. Leave those fields alone. tools/plant_studio.mjs --life <region>:<critter>:<n> photographs a company among its growth without a running game (a quarter of the memory and time of life_shots): use it first.
- DEER: tools/fauna/deer.py (deer, deer_buck, deer_young) baked, good; HERDS vermont rule with `with`, `ways`, `knows`; forebodings.ts (mi_go, dark). KANGAROO: kangaroo.py; stand/alert lovely; hop+graze+walk re-posed after k2 (hips higher), NOT yet rebaked. HERDS pnakotus rule (crest). far draw in fauna.ts.
- BUOPOTH: three clay studies in st/studies.py (studies.png): chosen C "the stooper" (long fore legs, sloping back, bowed neck, curtain of skin) softened, broad moose-like muzzle. NEXT write tools/fauna/buopoth.py.
- Do not bake while own shots run (memory: page crashed). Shots g1: fox look/go/bolt + deer 1.

## FROM THE LEAD (18:57): a usage limit cut everyone off at 16:20 and the machine was restarted. Nothing of yours is lost.
Your worktree now stands on claude/wonderful-meitner-33uooz at 38a73601f: all seven lanes merged, clashes settled, and with them the horizon session's work (solid far land, ships, a sea that runs to the horizon: docs/HORIZON.md, src/render/skyline.ts, src/render/far/). What you had not committed is committed. Do not redo it: look at `git log --oneline -12` and go on. Servers are up again on your port. Sources of the far land, sky.ts, shaders/sea.ts: not yours to touch.
Failing on the merged tree, yours to mend (never by loosening): tests/herds.test.ts "undisturbed they feed and stroll" (deer: false for true), "whoever comes near..." (kangaroo: away 25.3 < 27.3); tests/rounds.test.ts "left to itself it goes from place to place" (58.8 < 6) and "it stands and looks at whoever comes" (5.95 > 8.5). In herdLife.ts the merged does()/feedsOf() take a kind's own `rests`/`feeds` (data/fauna.ts) as well as a rule's `ways`. life_shots: what is larger than 0.7 m is looked at from half its height (`great`). After the deer and the kangaroos are right, the buopoth; then hand over.

## FROM THE LEAD (19:09): voices. The deer, kangaroo, pigeon, magah and fish are heard now (main branch, 708030334). A wonder is given `audio: Pick<GameAudio, 'beast'>` in render/wonders/index.ts and calls audio.beast(<kind>, 'call' | 'go', at, <metres it carries>, gain); it names its kinds in `heard`. Penguin, seal, buopoth and the grazers' shutting are recorded and waiting: leave their `cry` out, I add it once your animal is in. Nothing for you to do.

## Second sitting (19:00 on)
- Mended: herdLife (phase was 0..100 and sent each its own way; great ones turn on their haunches, gather way, never run at whoever frightened them, open() asks room of their size), roundLife (never gone before one's eyes: runs on, straight off where its ways end), rounds.test. kangaroo run planted, baked. look.py --check etc. are my tools; dbg1/2/3.ts print flights.
- NEXT: tests green -> commit; buopoth (design C softened): tools/fauna/buopoth.py, kinds buopoth + buopoth_young; way of life "comes out of the wood to drink": data/drinkers.ts, world/drinkPlaces.ts, render/drinkLife.ts.
## FROM THE LEAD (20:16): the land's animals and the waters' are joined in claude/wonderful-meitner-33uooz (f54de62c2 or later), every clash settled. MERGE IT NOW, before you touch fauna.ts, marsh.ts, critterLife.ts, render/fauna.ts, smallLives.test.ts, plant_studio.mjs or plants/studio.ts again. What is new in it:
- the studio: one subject says for itself `/k=v,k` or `@k=v,k` (both work), with every flag of both lanes (`--does --along --who --over --look --holds --middle --comes`), and looks higher at a great beast.
- voices wired: seal (calls awake, idle 50 s), grazer (each is heard as it shuts: rowLife returns true as it does), buopoth (idle 48 s, 70 m; the young one is silent). What sleeps does not call.
- MARSHES.dreamlands has murk 2.6 (clear): judge it in a picture.
## 20:20
- Merged the lead's branch (200b82d48). tests/drinkers.test.ts (6) green, herds+rounds+smallLives green before the merge. FAUNA_REALMS: rows, "How one lives that is in no one place", As built for my four.
- Buopoth: round 3 of the coat done (one colour down the sides), final full bakes written. Flight: shut ways looked at anew each .2 s; young waits till she is by; places .4 families -> 7 of 24 have a young one.
- Fox: feels its way each .07 s as it runs (dbg6.ts: 0 through).
- q.sh <name> <subjects>: a studio sheet through the queue. p1 (buopoth), p2 (deer, fox, kangaroo) running. NEXT: look, mend, checks (shell, fauna, perches, creatureSounds, wonders, waterLives), hand over.
## FROM THE LEAD (20:26): the Dreamlands' pools are shared now: yours (your brim and sizes) with the lit fish of a_low in them, darker and more violet (tint .075 .08 .15, murk 5). Merge claude/wonderful-meitner-33uooz; judge one picture of a buopoth drinking where the fish are.

## FROM THE LEAD (2 January 00:10): cut off by the allowance at 20:40, machine restarted. The worktree is level with claude/wonderful-meitner-33uooz, where ALL lanes are merged. Nothing runs in the background any more: what the notes call "running" must be started again if it is still wanted.

## Third sitting (2 January 00:00 on): the critic's round
Tools: feet.py <kind> <clip> a b [bones] (where feet are). r1/r2.png = the land as it stood.
Faults, worst first:
1. deer RUN: hind feet stuck folded behind, jump .3 m to the ground in one frame (fourfoot: a heel could be let down 8 deg only) -> Frame.lets, and the nearest way if none reaches.
2. kangaroo WALK: hands 10 cm over the ground while the feet swing (they ought to bear it). Ham hangs like a bag behind the thigh in graze/walk/run.
3. buopoth black in its land unless lit; hard-edged dark patches on flank and shoulder; stands four-square.
4. deer, fox stand with their legs in exact pairs (from aside: two legs). Deer walk: forearm thrown level, a web of white skin under it.
5. fox's eyes ringed like a doll's from before; paws thin hooks as they fold in the trot.
00:20 mended in code: 1 (lets=34 for deer; nearest way), 2 (walk, calf), 4 (STANDS in deer, fox, buopoth), 5 (eye, wrists), 3 (night 2.5/2.2; the dark patches were the sheet's own fault: bake.rounded closes the seams' normals as the game has them). night of deer 1.95/1.75, fox 1.9/1.7. bakeall.sh runs: deer kangaroo+ fox+ buopoth buopoth_young deer_buck deer_young -> s_<kind>.png. Kangaroo's sheet: good.
Dreamlands has 19 drinking places now, 6 with a young one (the pools moved): correct FAUNA_REALMS.
NEXT: look at s_fox, s_buopoth; studio r2.png (before), r3 (after); tests; docs; commit.
00:33 committed 529df32b2. Studio has --road/--aside. Sheets s_kangaroo, s_fox, s_buopoth good. r3 (studio, after) waits in the queue; t2.log = the tests, after the bakes. roads.ts: all 14 deer companies are in sight of a road (9-47 m), 9 of 12 kangaroos (36-105), foxes all, 4 of 19 buopoth places (647,548 is 14 m from a way). Docs done (FAUNA_REALMS, MAP, TOOLS).
NEXT: look at r3; then r4 buopoth (does=drinks, comes, road) + deer fright row; commit; hand over.
01:00 r3 seen: from a road the deer stood 10 px high, kangaroos 6 px. MENDED: startle/watch deer 17/31 -> 13/27, kangaroo 30/52 -> 19/38; kangaroos every 60 m, 3..6, road [9,60]: 11 companies, 41 head, all in sight of a way (12-63 m). Queue: r4 (buopoth + deer flight), r5 (the game's own lens), t3.log (herds, smallLives, fauna). NEXT: look, commit, hand over.
