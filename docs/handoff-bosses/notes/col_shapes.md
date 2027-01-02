# col_shapes notes (started 2027-01-02)
- no earlier notes found: start fresh. Tree ss_col at 1f8ba443b, clean.
- read: BOSS_SOLID, report, fair_play notes, hurt_bake.mjs, shape.ts, livingBodies, solidPose. CAUSE: capsules are written by hand per part in the model (part.capsules in .s7m), nothing ever compared them with the skin; parts w/o capsules (hem, wing bones) get none; big ones too fat.
- PLAN: hurt_bake fits capsules to the drawn skin itself (adds where skin at his height is bare, splits fat ones), stored in shape file with bone + part; livingBodies.capsOf reads the same list; blade + solid keep one shape (rule 9).
