# col_fair_play (hostile tester of BOSS_SOLID) started 2027-01-02 00:05
scripts: col/fair_play/. Read: BOSS_SOLID.md, solid.ts, solidPose.ts, solidTuning.ts, solidMeasure.ts.
Ideas to test: dodge-mash in a pocket resets h.pressed (press() wants move===null) => trapped while mashing; riposte reach vs skin; grabs; real halls + walls; mounts; coop; death bodies; NG+; phases.
- lib.ts esc.ts (fights with breaks for freedom: walk/roll/sprint) both.sh <script> <tag>: running esc.* over both trees
- placelib.ts: enter(fog) = real world fights via createWorldGame+passFog (51 fogs; works headless). wall.ts = cornered in the real places. sum.py <tag> compares trees.
- mounts: moot in boss fights (mountGroundAllowed refuses while engagedFights; BossEngaged dismounts).
- open-field escapes (esc) first 5 bosses: no traps.
- esc (ss_e1, 47/54): nobody held > 360 frames; outliers are knock-downs and rolling head-on into a colossus's foot (cthulhu f1857: 90 frames rolling on the spot, thick part). Was no trap: turn aside and he is out.
- rip.ts = riposte after a stance break (queued), pocket.ts = pockets (queued), jit.ts = shaking when pressed into the skin
- esc done on both trees (sum.py esc). dodge.ts (every blow rolled from 8 ways x 3 moments; d1/d0.jsonl: yig, outsider same as before) queued; jit.ts queued. queue.sh runs: pocket, rip, wall, dodge, jit -> *.done
- FOUND jit: pressed into a wedge of its parts he shivers: ~2 cm every frame, to and fro, for as long as he presses (hastur 1-3 of 16 sides, yig, azathoth): j0.jsonl
- FOUND (pocket.ts, hastur): in the hollow of his skirts (area .2-2.2 m2, d 0-.4 from his middle) whoever MASHES THE DODGE never gets out (420 frames = the cap), walking 54-73 frames, sprint 16-29. Cause: press() (solid.ts) sets h.pressed = 0 whenever actor.move !== null, so each roll restarts the 36 frames. Now checking how one gets in there in a live fight (rollin.ts).
- edges.ts: no boss arena has a fatal drop or void he could be pushed into (only curwen_pit_thing's own pit, not a solid boss). HELD.
- pocket (static pose): cthulhu (feelers .9, fall .9, stagger .9), hastur: roll-mash never out (420), walk 70-250. Poses are short in play: live numbers from esc / rollin / wall / gate count.
- rollin.ts hastur live: roll-mash up to 113 frames to get out of his hem after rolling through, walking 5-11.
- TO TEST: coop downed companion under the body (revive reach), fightActions reach vs body, pulls ending inside, teleports onto him, NG+ sizes, models=off, late/shed model, Dagon+Hydra.
- FOUND (acts.ts): the builders' measure takes its blows from brain.def.attacks (solidMeasure.ts actsOf; also tests/bossSolid.test.ts): 133 blows that only the later phases' scripts name (every vortex, yig_slither, dunwich_rush, cthulhu_wings/rise, hastur_stride ...) were NEVER measured or tested. My scripts now take the union (lib allActs).
- FOUND (jitlive.ts, live fights): he SHUDDERS when he presses into a horror: 4-6 % of the frames go back on the one before by ~3 cm, runs of 20-47 frames (outsider, hastur; yig less); before the rule 0. Trying a cure in a private copy (fair_play/tree: src+tests copied, rest linked): own step that gets him no further along stays at `from`.
- pull.ts: vortices hypnos, tsathoggua same as before (run / roll out).
  cure tried in fair_play/tree (hold(): a step whose result gains <= 2% along his press stays at `from`): longest run 47>8 (hastur sprint), 34>6, 19>3 (outsider); pct 6.5>3.9, 6.3>2.4. At 360p 3 cm = 1.5 px.
- FOUND (wall.ts/walltr.ts, real places): DUNWICH HORROR pins him to the wall of its hall with legL0 (r .69 > SOLID.thin .6): mashing the dodge he does not get out in 300 frames (f 2210-2510 of the fight; `TR=2205:2512 EV=10 FR=3600 node run2.mjs /home/user/ss_e1 walltr.ts x.jsonl dunwich_horror`). Same cause: each roll resets h.pressed. Checking walk/sprint from the same moment (ONLY=walk).
- wall/gate/dodge/rip/spots/idle/... run by q2.sh -> <tag>.done; sum.py, dsum.py, pk.py read them
  same moment (NTH=2 ONLY=walk|sprint FR=2520 wall.ts): walk 98 frames, sprint 118, roll-mash > 300. CURE tried in tree (press(): a roll counts as pressing, along actor.dir): dunwich roll 149; hastur's hollow 420 > 28-76.
- soak.ts (51 real places, restless player; within walls / off the floor / falls / fastest step) queued before spots
- corner.ts (the tightest corner of each real place, the horror on him): dunwich after>before: roll 42>169, walk 114>171. Queued first after wall (q2.sh).
- FOUND (coop.ts, cp1/cp0.jsonl): co-op: a horror that goes for the host cannot get past a companion who stands in its way: yig in 30 s goes .1 m (before 24 m, reached the host and struck him 13 times), hastur 2.5 m (10.9). stopped() takes back its step at ANY held player's skin. Queued for all (tag coop).
- the_hound wall T 210: my bot rolled along into the wall: no trap.
- wall DONE (sum.py wall): before was WORSE at the walls: dunwich walk/roll/sprint all held 300 frames, shoggoth walk 300; now only dunwich by roll-mash 300. All else free < 180.
- shudder traced (jltr.ts, `WAY=sprint TR=815:836 node run2.mjs /home/user/ss_e1 jltr.ts x.jsonl hastur`): the boss idle, he presses steadily (.30,.95): step +2.6,-2.7,-2.4,+3.2 cm in x, every 4 frames the same, for 47 frames; z (the way he presses) gains nothing. With the 2% cure the remaining ones are short (<=8).
- queue now q3.sh: corner, rollin, coop, rip, dead, jitlive, dodge, soak, spots, pull, gate, idle, shed
- CANDIDATE (corner.ts e1): TSATHOGGUA corner: walk 300,300,300 (cap), sprint 300,300, roll 253. unnamable walk 229, polyp walk 290 (91 hurt). Comparing with before.
- Tsathoggua corner TRACED (cornertr.ts ROW=8/3 on tree0 = e1 + log of press()): row 8 = one of its formless spawn stands in his way (an ordinary foe, not the body); row 3 = my bot presses only at angles past the toad; press() answers "IN, refused" (way out is past the boss -> never let through), before the same 300. Making a smarter bot (corner2.ts: tries every direction clear of walls) for those > 150.
- FOUND (corner2.ts, smart bot that tries every wall-clear direction; c2.jsonl after / c20.jsonl before): GHATANOTHOA pins him in a corner: walk 300(cap),300,149, sprint 209 (before 50,50,50 / 38-76). dunwich roll 257 (42). polyp walk 249-300 (before 118-300, as bad), tsathoggua as before (194-300 vs 194). cause: press() refuses "IN" (way out past the boss) whatever walls stand behind. 
  why: he is pinned between the mass and the veil at the arena's edge (floor -0.40: holdInVeil); solid.ts stands()/inOpen() know walls but NOT the arena's edge; press() refuses inward; and one who tries another way every 24 frames never fills the 36.
  cure tried in tree: press(): inward only refused if inOpen: ghat 300/300/149 > 281/140/61 (dunwich roll unchanged 256)
- HELD land.ts (land.jsonl): every teleport/stride/vanish of every boss, 76 arrivals: never in him, free in <= 45 frames.
- a stubborn walker (TURN=60) at ghatanothoa's corner: 300/154/155, rolling 23-80.
- corner DONE (42 places x 9): walk median 56>57.5 p90 131>149, at cap 4>4; roll p90 88>88; sprint p90 76>88, cap 0>3 (tsathoggua's = spawn in the way; rhan_tegoth sprint 46>300, smart bot 176). Only ghatanothoa (50>250 walk) and dunwich roll (42>169, 257 smart) clearly worse.
- rollin DONE (rollin.ss_e1.*.jsonl): 54 bosses, 1472 rolls at its middle in live fights, 143 end shut in; time out median 5 frames, p90 walk 17 sprint 23 roll-mash 53; > 60 frames 7 of 143 (ghatanothoa 131 roll, 83 walk, 77, 65; hastur 113 roll; cthulhu 83 roll; azathoth 77 sprint).
- coop DONE both (coop.*.jsonl, 30 s, companion keeps between host and horror pressing in): horrors' way in all 804 m > 468 m; rhan_tegoth & the_hound: blows 16,18 > 0 (stand frozen for 30 s), yig host struck 13>0, dunwich went 28.6>.1. 20 bosses held off. Check whether brain retargets on companion.
- waits 36>12 tried in tree: live rollin no better (hastur 119, ghat 179). Roll-counts cure: static pockets 420>28-76, live no clear gain (95,83,71).
- co-op with the companion STRIKING (STRIKE=1 coop.ts, cs.*.jsonl): horror stays on the host 100%, both trees; rhan_tegoth 0 blows in 30 s (before 15), never gets past: two players can freeze it while the host shoots. hound idle 358 f. yig/dunwich/nug/shoggoth go 0.1 m (before 26-40).
- rip DONE both -> analyse rip.*.jsonl
- rip DONE: ripostes after a stance break 1678 > 1668 of 1728 (54 bosses x 32 places); only martins_beach_horror loses (32 > 24, behind it). Checking with a bot that goes for the nearest flesh.
- CO-OP CURE shown: in gatherAll 'stops', stopped() only where brain.target === who: rhan 0>14 blows, yig host 0>11, dunwich .1>19 m.
- martins_beach riposte TRACED (rip3tr.ts ROW=8,24): not held off: its body folds away from him in `parried` (gap 1.0>3.4) and he starts at its skin 4-6 m from its middle: walking he is too late in 64 frames (8 of 32; yeb 3 of 32). Minor.
- dead DONE (dead.ss_e1.*): a dying horror: nobody trapped (walk 4 m: median 57, max 145; roll max 71). A stander under the fall is carried: polyp#boss 8.6 m (max .72 a frame), other_gods 6, cthulhu 4.5, wilbur 4.4; lies inside the corpse: shub 2.78 m deep 370 f, cthulhu 1.73, dagon 1.22, ghat .85.
- SHUDDER over ALL 54 (jitlive2.ts, jb.jsonl; direction of the press steady within 25 deg): pct of frames stepping back on the last: walk median 1.8 max 9.2, sprint 2.2 / 9.3; longest run >= 12 frames at 15 (walk) / 22 (sprint) bosses; worst whisperer 120-123 frames, shunned_house 62, hastur 47, outsider 34, umr 34. Before tree (jb0.jsonl, 10 bosses): 0. Cure over all: jbc.jsonl (running)
- dodge cut to 1 angle x 2 leads (16 ways); queue = q5.sh
- jbc: with the 2% cure runs >= 12 frames: 22 > 3 bosses (sprint), 15 > 2 (walk), longest 123 > 18.
- dodge DONE both: 183 blows x 16 ways: mean ways out 15.0 > 15.0; one who stands at its skin is struck by 180 > 179 of 183: haunter_stoop, whisperer_stoop (#eldritch) now miss him (before hit), orne_thrust now hits. Checking stoops by distance.
- FOUND (stoop.ts; x = struck, angles 0,.6,1.57,3.14 rad x gaps .3,1,2,4,7 m): HAUNTER's stoop xxxxx xxxxx xxxxx > .xxxx ..xxx .xxxx and WHISPERER#eldritch's > x.xxx ..xxx ..xxx: who hugs it is safe from its dive (before struck). Running all bosses' moving blows: stall.ss_e1/ss_check.jsonl
- stall DONE: 57 moving blows x 20 places: struck 12.37 > 12.0; only the two stoops lose >= 3 in front (haunter, whisperer#eldritch); colossus/yig lose only from behind.
  stoop TRACED (stooptr.ts TRA=haunter_stoop G=0.3): the lunge starts ~f40, hit window 47-57; it goes by over him at f43 (d 1.40>.04>2.29) before the window opens; before the circle bore him along at d 1.40. 
- soak DONE: 45 real places x 40 s restless: never in a wall, off the floor, fallen. Fastest step on his feet: colossus .43 m, cthulhu .41 (boss idle), dagon .40, ghat .39 a frame -> compare before (so0.jsonl)
- rollinc (no drawn model = ?models=off / loading): 1070 rolls 97 shut in, median 5, > 60: 5; ghatanothoa 251 walk, 221 roll, 215 walk, 77.
- CANDIDATE soak2.ts (so2.jsonl): bursts: he is carried 4.79 m in 12 frames at cthulhu (idle, f1701), 3.68 ghatanothoa (tremor), 3.56 dagon (wake), 2.5 colossus (idle); frames > .15 m: 123 in 2400 at cthulhu. Before: at most .07-.16 a frame. Tracing (TR=...).
- FOUND (soak2.ts, FR=2400 TR=1686:1704 cthulhu): a walking/turning CTHULHU (no blow) sweeps him .40 m a frame for 15+ frames (24 m/s, 6 m in a quarter second): part `head` / pawR .6-1.3 m in him; idle boss. Dagon's wake .2-.4 (chest), ghatanothoa tremor .2-.39 (rootL1). Limits in docs are .1 (give) and .2 (strides). Finding where .4 comes from (tree0 log).
  cause: push(): go = h.pace (give .1 x (1+deep) = .2) + comes (strides .2) = .40. tree3 = capped at .22: cthulhu 12-frame carry 4.79 > 2.85 m, frames deeper than .6 m 110 > 166 of 2400 (trade).
- gate DONE (queue: idle, spots, pull, shed left)
