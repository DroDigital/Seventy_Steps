# col_truth_code (hostile tester)
- 2027-01-02 00:05 started on c478ce959. Read docs/BOSS_SOLID.md, ss_col.md. Reading solid.ts next.
- read solid.ts, solidPose.ts, drawnPose.ts, livingBodies.ts, modelViews diff, tests bossSolid/bossSolidPose/solidMeasure. SUSPICIONS to prove (in order):
  A. builders' measure compares against CAPSULES as drawn, never the skinned MESH: measure mesh at his height vs capsules (holes / fat).
  B. determinism: render->sim feedback: gore.settle -> wound()/knockLoose() on live.player/chains (modelViews) at picture time; shown() takes body on by picture when far / cutscene; voice; modelOf async load; living.forget(seen) (seen = all entities with model: ok)
  C. hitstop: livingBodies.step clock = seaTime+TICK while g.frame; main.ts labs 
- built col/truth_code/mesh.ts (skinned MESH vs capsules, per boss idle/walk/blows/stagger; show with show.py mesh.a.jsonl [key]); running all in two halves 00:10
