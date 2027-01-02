# col_fair_play (hostile tester of BOSS_SOLID) started 2027-01-02 00:05
scripts: col/fair_play/. Read: BOSS_SOLID.md, solid.ts, solidPose.ts, solidTuning.ts, solidMeasure.ts.
Ideas to test: dodge-mash in a pocket resets h.pressed (press() wants move===null) => trapped while mashing; riposte reach vs skin; grabs; real halls + walls; mounts; coop; death bodies; NG+; phases.
- lib.ts esc.ts (fights with breaks for freedom: walk/roll/sprint) both.sh <script> <tag>: running esc.* over both trees
- placelib.ts: enter(fog) = real world fights via createWorldGame+passFog (51 fogs; works headless). wall.ts = cornered in the real places. sum.py <tag> compares trees.
- mounts: moot in boss fights (mountGroundAllowed refuses while engagedFights; BossEngaged dismounts).
- open-field escapes (esc) first 5 bosses: no traps.
