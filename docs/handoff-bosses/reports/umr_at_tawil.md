# umr_at_tawil ('Umr at-Tawil): done

File: /home/user/Seventy_Steps/src/data/motion/bosses/umr_at_tawil.ts. I took up the cut-off helper's work and finished it. The brief's tests pass for this body, and so do the two that go over all bodies ("in a way of its own", "something of its own"). `tsc` shows no error under motion/bosses. The same report is saved at /tmp/claude-0/s/943920240105/scratchpad/reports/umr_at_tawil.md.

## What was wrong (first version, 6645db19)
- **Waiting:** a nod of a few degrees in 12 s (still 100 %). @1 was the same (94 %), though "a suggestion of chanting" is the tale's for that phase.
- **Arrival:** in frames 20-170 a length of cloth hung nearly dead still; in 340-430 he was a statue.
- **Blows** (umr_veil, umr_light, umr_arch, summon, umr_seals, umr_yield): folds and sphere moved, the cloth above them was a post.
- **Dodge 4-25:** the folds flew off and left the sphere hanging in the air.
- **Wounds:** head, breast, skirt, fold and sphere all gave much the same small ripple (whole body 0.9 to 3 px).
- **@2** ("petrifiedly fixed"): he still rippled like soft cloth when struck.

Faults in the work I took up, all mended:
- In the dodge (4-13) the hem folded flat on the floor like feet.
- A head wound drew the crown to a point, a pointed white hood.
- A blow on the right fold dropped the sphere low, and it hung under the cloth's end.
- The raised fold of the sign looked like a wide paw at the height of his shoulder.

## What it does now
- **Waits:**
  - A courtesy: the whole length of him bows, the head last, the sphere let down with it.
  - The sign ("certain motions of his robe which may or may not have involved the lifting of an arm or some homologous member"): the left fold leaves the sphere and is raised as if an arm were in it, its end hanging.
  - One shoulder comes up as the other goes ("not exactly permanent in outline").
  - He rises a little, the skirt drawn in.
  - In phase 1 all the cloth sways to a chant; in phase 2 nothing moves.
- **Going:** no step and no lean, as the tale has it. In the dodge the hem swings as one cloth (`bends`) and the sphere stays in the folds (`holds`).
- **Acts:**
  - Arrival: the empty cloth turns in the air as on a thread, then he bows to you.
  - Ritual: he sways to the chant until it stops.
  - Death: he bows, holds out the veil, and it falls.
- **Blows:**
  - Veil: bowed to you, head aside.
  - Light: bowed over the sphere first, then pressed back from it, the skirt blown.
  - Arch: he leans away from the sphere's weight.
  - Summon: the head goes back after the sphere, then he bows to who has come.
  - Seals: he goes down after it.
  - Yield: a bow, and gone.
- **Wounds:**
  - Head: nobody is there; the crown falls in, hangs the way the blow went, and is filled again from below.
  - Breast and back: the middle goes in like a curtain's, and a shoulder comes up elsewhere.
  - Skirt: swings like a bell, and he above it is as he was.
  - Left fold: beaten off the sphere, hangs as an empty sleeve, is laid about it again.
  - Right fold: driven out with the sphere in it, sinks, is raised.
  - Sphere: it is metal; it swings in both folds and he bows his head to it.
- **@2 struck:** the cloth gives nowhere. All of him swings slowly in one piece like hung stone. Struck high he tips back; struck low his foot is swept away and his head comes the other way. The sphere stays in the air.

## Tried and thrown away
- Air lifting the fallen cloth once in death: blocky.
- The crown shrunk in girth: a pointed hood. The crown thrown back 34+16 degrees: a horn (now 15+14).
- The struck left fold turned straight back: it went into the skirt. Its ends turned about x alone: a claw.
- Own poses in `casts`: the helper before me had taken these out. I kept it so; the movement is in `adds`.

## Numbers

"Goes" in % of height, first version to now:

| Row | was | now |
|---|---|---|
| stand:12 (still) | 3.8 (100 %) | 7.9 (76 %) |
| @1 stand:12 (still) | 4.3 (94 %) | 12.2 (28 %) |
| @2 stand:8 | not measured | 0.6 (69 % of bones dead, on purpose) |
| speak | 5.6 | 9.9 |
| arrive (still) | 16.2 (25 %) | 18.9 (9 %) |
| phase | 10.7 | 13.4 |
| phase@2 | 4.8 | 9.3 |
| umr_veil | 5.2 | 8.9 |
| umr_light | 4.7 | 8.9 |
| umr_arch | 9.9 | 14.1 |
| summon | 7.1 | 9.6 |
| umr_seals | 9.1 | 12.3 |
| umr_yield | 11.3 | 15.0 |

Wounds from the front (left fold from its left), pixels of the struck place soon / whole body at most:

| Struck | was | now |
|---|---|---|
| head | 8.1 / 1.4 | 16.2 / 3.0 |
| breast | 5.6 / 3.0 | 18.6 / 9.6 |
| skirt | 7.5 / 1.4 | 15.3 / 5.7 |
| left fold | 3.8 / 1.2 | 8.5 / 3.4 |
| sphere | 6.0 / 0.9 | 14.1 / 3.4 |
| @2 head, heavy | 8.2 / 3.3 | 17.8 / 10.4 |
| @2 skirt, heavy | 8.1 / 1.6 | 6.9 / 7.3 |

- **Dead bones:** 0 % in phases 0 and 1; in phase 2 there are 2 % in phase@2 and the wounds.
- **Snap:** dodge 8 to 4. The sharp ones are at the vanishings: umr_yield foldL7@37 128 (128 before too) and umr_step foldR6@29 140 (I did not measure its first version).
- **The sphere against its clip:** 3 to 7 cm off while umr_sphere strikes (43-49), 2 cm as umr_light goes off, 16 down to 4 cm in umr_arch (46-90). In umr_seals at 34 it is 23 cm off over the whole blow's way, 9 cm of it lower, and still clear of the floor.

## What still falls short
- Going ahead, back and aside is nearly the clips' own (1.9, 1.6, 1.7 %), since the tale forbids step and lean.
- The end of a fold is hollow in the model. As a struck fold leaves the sphere (13-18) and comes back (74), and through most of a wound to the right fold, the player sees a dark ragged opening.
- The idle clip's "head a little too long" (about 700-780) is rather pointed. That is the clip's own shape, and I left it.
- The heap lies still after about frame 50 of the death.

## Engine faults
None that needs mending. One thing to know: the `before` row of `--pair` takes `bends` from the file too, so the dodge's flat hem no longer shows there (`node tools/motion_strips.mjs out.png umr_at_tawil dodge --pair`). The same row of the older film e2.png or f1.png shows it.

## Row for docs/BOSS_MOTION.md
| 'Umr at-Tawil | veiled, glides; a post of cloth over moving folds | no step and no lean; he bows to you, raises a fold as if an arm were in it, has a shoulder where there was none; from the ritual on all of the cloth goes to a chant, and at the last nothing of him moves | the head: nobody is in it, the crown falls in and is filled again; the breast goes in like a curtain's middle; the skirt swings like a bell; a fold is beaten off the sphere and hangs as an empty sleeve; the sphere swings, and he bows to it. Stopped, he swings in one piece, as hung stone does |

## Films
- /tmp/claude-0/s/943920240105/scratchpad/film/umr_at_tawil/final_was.png (first version against now; look at this first)
- /tmp/claude-0/s/943920240105/scratchpad/film/umr_at_tawil/final_life.png
- /tmp/claude-0/s/943920240105/scratchpad/film/umr_at_tawil/final_acts.png
- /tmp/claude-0/s/943920240105/scratchpad/film/umr_at_tawil/final_blows.png
- /tmp/claude-0/s/943920240105/scratchpad/film/umr_at_tawil/final_wounds.png

I filmed final_blows.png and final_wounds.png once more after my last small changes (the bow in umr_seals from 26 to 22, the @2 skirt answer). I did not open those last prints. I had looked at the same rows just before, and at the @2 skirt answer in a film of its own (j1.png).