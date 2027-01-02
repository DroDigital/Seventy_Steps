# col_join started 2027-01-02 11:24
- merged work/col into work/e1, clashes: livingBodies.ts (imports, capsulesOf), solid.ts (solidShapeOf), docs; committed. My scripts/logs: col/join/
- t1.log = bossSolid, Pose, Fair, fightRates, stoneGaze, foesStrike, colossusStance, bossPlace. bossSolidFair red: "in a hollow within its rim": Azathoth's fitted rim leaves only 2 hollows; test now looks for them (tests/bossSolidFair.test.ts, uncommitted)
- sk.jsonl = drawn skin of all over joined tree (skin.sh); next all.sh (solid measure) -> join/v.jsonl, then mend scripts, then bands 24 fights
- to check: wounds on gown etc: `meets` (modelMeets.ts) uses the maker's own capsules, not the fitted
- t1 mended + committed (bossSolid thin limb, bossSolidFair hollow by fence). running: sk.jsonl, v.a/v.b (all.sh measure)
- FOUND: wounds (modelMeets/partNear) were found on the maker's own capsules: blood 1.6 m off Azathoth's skin, 1.0 Martin's Beach. Mended: shapesOf() in bodyCapsules.ts, used by modelParts.partNear + modelSever (uncommitted; test to write in tests/bossWounds; script join/wound.ts: aza .33, martins .11, gown's hem struck)
- wounds committed (bossBlood.test.ts)
- queues q1.sh (fps herd strike jit soak), q2.sh (coop corner2 pocket stoop dead) running -> join/*.log/jsonl
- bands all learner,masher standing 12 fights -> join/bd1.log
