# col_mend (rules+code, ss_e1 work/e1) started 2027-01-02 04:52
scripts: col/mend/ (places.ts: blows whose hint trial sets him inside a part; tr.ts <boss> <move> <gap> <n> <every> <way> <ang>: trace; gaze.ts = stoneGaze's case; herd.ts)
- blowHints is an AUDIT test: npx vitest run --mode audit tests/blowHints.test.ts
- stoneGaze cause: he stands behind Ghatanothoa; the god at rest turns to him, its root before it pushes him round and round (20 m in 8 s, never faces him), behind a monolith. A REAL fault: `stopped` herds at .07 m/frame for ever when he is not before it.
- blowHints: places.ts: 26 blows set him inside parts at their nearest distance (ghat .38, shub .76, azathoth dirge_2 .25 ...); also carried 4.6-5.7 m in 40 frames by ghatan_stare/lava as its roots sweep as it turns in the wind-up (.15-.24 m/frame).
- DONE (uncommitted->commit 1): solid.ts `stopped`: also in blows with no `hit` (gaze, marks); herds only SOLID.herdsFor 1.2 m then herdsOn .005/frame. herd.ts (54 bosses, 8 sides, 8 s): ghat mean 16 m (max 33.7) > 2.8 (4.5). hintLab: open ground (pillars shoved colossi 4 m in the trials) and he is set at the skin (partsPush).
- mend/before = copy of ss_check with the new hintLab (run.mjs root)
- hintLab now: open ground for bodies > 4 m radius (no colliders, contain 200, prop bodies gone), he is set at the skin, `leaves` does not go where a part lies. Left failing at that point: ghatan_lava 2.45 (shut in the V of its front roots).
- solid.ts press() REWRITTEN (item 4 too): rolls count; to-and-fro within SOLID.paces counts (paced); on marked/burning ground thin limbs let him by after waitsMarked 8 frames; inward allowed when not in the open; fight's floor edge (floors/floorGap) counts as wall; stage 3 = wayOut through the thinnest of anything, any direction. TRUNK is now kind bit 4.
- blowHints 13/13 pass (waitsMarked 4). shub_stampede's hint 'roll aside' was untrue on open ground before the rule too (body too broad): now "roll in under her at the last" (4 languages).
- mend/c2.a.jsonl = corner2 after: tsathoggua roll 148>113, dunwich roll 257 still (trace), ghat?
- martins_beach mended: solid.ts fightDistance fades with the gap from the skin (SOLID.leans 1.5), tactics.ts draws back by the true middle distance. strike.ts/stcmp.py (40 s standing, st0 before, st2 after): hits 1659 v 1640; fewer: ephraim_waite 15>8, whisperer#eldritch 9>1, azathoth 6>1, shub 9>5.
- v1.txt: stoneGaze, foesStrike, bossSolidPose, colossusStance all pass (276) after item 1's mends.
- item 3 written: stance.ts strikeAt(…, who, asks) keeps turned per body+player; solid.ts isAfter(): stopped only for whom it is after. To verify: truth_code/coop.ts, fair_play/coop.ts; tests to add.
- bossSolid "no way into it" had failed for 3 (hastur, ghat) since inward was allowed in a nook: now press() refuses inward unless a wall/floor edge shuts him in (`walledIn`, SOLID.asks 12). 54 pass.
- coop cure measured (mend/coop1.jsonl): rhan blows on host 15>0>12, yig 13>0>12, hound 12>0>13, dunwich 13>9>13, went .1>20 m.
- item 4: pacesFor 60; corner2: ghat w300 r28 s209 > w212 r28 s148 (bot walks along the edge, not held; before 50/25/76 clip-through); dunwich roll 257 = the bot keeps pressing a wall with 6 free ways open: no fault. rhan sprint 300/225: tracing ROW=2
- press(): toward his press by any kind first, then any direction (solid.ts loop `any`); corner ghat same. pocket.ts hastur roll 420>36 median; cthulhu frozen pockets to re-measure (mend/pk2.jsonl, pkcmp.py).
- item 2 plan: livingBodies.ts reads Hit itself (createBlowReader), resolves in goOn() before the pose against b.now.mats: player.wound + knockLoose; modelViews gives `met` only when !live. Extract met/facing of modelGore.ts to a shared file.
