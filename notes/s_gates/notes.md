# s_gates: Beyond the Gate + the Gate of Spheres (worktree /home/user/w_a_four, started 09:57 UTC)
Ports: dev server 5194 (not mine). Viewer: cd s_gates/t; node run.mjs $PWD/view.mjs <realm> out.png land name=x,z,yaw[:back:up:down[:fov]] | alone 0a,1,2 1 <forms>. One run at a time (memory!).
## Done by 10:20
- engine: src/data/works.ts (Work/WorkPiece/WORK_FORMS, archAt), groves.ts `compose` (works along roads first, then per km2), plantings.ts `works`, render/outerForms.ts (pedestal seated stele arch archfoot fallen glass spawn tally), PropMat 'film' + SURF_FILM (surfaces.ts, GLOBE_OIL split out of GLOBE_FILM in globes.ts), kindsAhead, propLooks forms for beyond+spheres.
- relief: beyond r(10,138,.7,.32), spheres r(8,104,0,.34). MUST run terrain/gates/roads/arena tests.
- forms + plantings of both written, registered. First pictures good (b_alone1/2, s_alone1, b_land1/2, s_land1).
## To do
- turning: head turns before the foot (ways.ts wayTurn), check tests/plantWays
- studio pictures via slot.sh, rounds 2,3; row of frames; costs; running game once per place; docs/FLORA_OUTER.md; final tests; commits with trailer

## 10:48
- Commits: engine works+film (070b5f552), engine turning head first (96216b2d9), realms (e64ea7057, 14c92aed9, later). Test batch: only failure was 39 trees in beyond (now 50). tests/works.test.ts new, passes.
- Studio b1.png (beyond) good: crowd turned to him. s1 (spheres) under way in the queue.
- Left: terrain/gates/roads tests, motion rows, costs --unplanted --timed, plant_shots, doc.

## 11:10
- All committed up to the film light. s1/s2 studio pictures of spheres good; s3 = six frames of far2 (running). Left: terrain/gates/roads tests; beyond frames + walk; costs; plant_shots of both; merge newest engine; final tests.

## 11:58
- Batch B (s4 s5 b4 bu su) queued through batch.sh. Done: tests terrain gates roadBorders arenaBare arenaWays bossArena fogGates propsApart propSettle propLooks regionPlan surfaceRelief regionBlend works umrGateReach bossPlaces plantWays pass; kindsAhead timed out at 150 s (run with more).
- b3 timed: thrones whole 2456 ms without 1808, 1.30M triangles 186 draws; arch 2749/1847, 2.67M, 390 draws.
