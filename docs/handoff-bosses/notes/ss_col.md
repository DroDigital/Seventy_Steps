# ss_col (fourth helper)
- 2027-01-01 09:05 taken up at 93b66aa9. Read brief, docs/BOSS_SOLID.md, prev notes. Next: merge claude/adoring-newton-mm0rmd, read the whole diff.
- merged claude/adoring-newton-mm0rmd (MAP.md, modelViews.ts kept both), typecheck clean.
- bake is 9.8 MB (most of it blows; later phases repeat most parts): storing a later phase's capsule as '0' = the same as in the phase before, q 0.01, tol .05 in blows. Adding marks (model, motion, moves hash) and a sampled stale test.
- solid.ts: a blow's windup limbs no longer push him past the blow's own reach (SOLID.keeps, nug_maw 0>8); 'ram' only for a body that carries itself; posted bodies' turn not held. tests/bossSolidPose.test.ts written. col/before is now the base branch with the measure laid in.
- 09:28 all baked anew (10 min at load 16, 7 min CPU; 7.0 MB), committed. "before" measured: col/b4.jsonl. Real-play measure: col/botdrawn.ts (a bot's fight against the DRAWN parts) -> bd_after.log: nearly all < 1-4 %; outliers colossus_pyramids (paws 21 %), dunwich_horror (legL0 12 %), the_unnamable (round 12.7 %).
- thought of running the living player inside the simulation (exact): costs 0.3-1.5 ms a step against 0.03 now: not done; the bake stays. Idea: picture's loose chains pushed out of his capsule (modelPose swing).
