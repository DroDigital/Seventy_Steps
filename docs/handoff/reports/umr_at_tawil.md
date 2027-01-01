# umr_at_tawil ('Umr at-Tawil): done

File: /home/user/Seventy_Steps/src/data/motion/bosses/umr_at_tawil.ts. Tests of the brief pass for it (with the two that go over all bodies, "in a way of its own", "something of its own"); no type error.

WHAT WAS WRONG (first version, 6645db19)
- stand:12: a nod of a few degrees in 12 s, no more (still 100 %). @1 the same, though "a suggestion of chanting" is the tale's for that phase (still 94 %).
- arrive 20-170: a length of cloth hung dead still; 340-430: a statue with its name over it.
- umr_veil, umr_light, umr_arch, summon, umr_seals, umr_yield: only folds and sphere moved, the cloth above them was a post.
- dodge 4-25: the folds flew off and left the sphere hanging in the air.
- Wounds: head, breast, skirt, fold and sphere all gave the same little ripple (whole body 0.9 to 3 px); hardly seen at the game's size.
- @2 ("petrifiedly fixed") he still rippled as soft cloth does when struck.

And in the work I took up: dodge 4-13, the hem folded up flat on the floor like feet (the clips alone do it too); head struck, the crown drawn to a point (a pointed white hood: taken out); fold struck on the right, the sphere dropped to knee height and hung under the cloth's end; the raised fold of the "sign" was a wide paw at the height of his head.

WHAT IT DOES NOW
- Waits: a courtesy (the whole length of him bowed, head last, sphere let down with it); the sign ("certain motions of his robe which may or may not have involved the lifting of an arm or some homologous member": the left fold leaves the sphere, is raised as if an arm were in it, its end hanging); a shoulder that comes up while the other goes ("not exactly permanent in outline"); a hand's breadth of rising, the skirt drawn in. Phase 1: all of the cloth sways to a chant, 4.3 s. Phase 2: nothing.
- Going: no step, no lean, as the tale has it; only the cloth. Stepping aside, the hem swings as one cloth (`bends`) and the sphere stays in the folds (`holds`).
- Acts: as he is met, the empty cloth turns in the air like a thing on a thread; there, he bows to you. Chant in the ritual before the light comes, and on until it stops. Death: he bows, holds the veil out, and it falls.
- Blows: veil, bowed to you, head aside. Light: bowed over the sphere first, then upright and pressed back from it, skirt blown. Arch: leans from the sphere's weight. Companion: head back after the sphere, then a bow to who has come. Seals: down after it. Yield: a bow, and gone.
- Wounds. Head: nobody there; the crown falls in, hangs over the way the blow went, is filled again from below. Breast/back: the middle goes in like a curtain, a shoulder comes up elsewhere. Skirt: swings like a bell, he above it is as he was. Left fold: beaten off the sphere, hangs as an empty sleeve, is laid about it again. Right fold: driven out with the sphere in it, sinks, is raised. Sphere: metal; swings in both folds, and he bows his head to it.
- Phase 2 struck: the cloth gives nowhere; all of him swings slowly in one piece like hanging stone (head: tips back; low: foot swept away, head comes the other way), the sphere staying where it is in the air.

TRIED AND THROWN AWAY
- Air lifting the fallen cloth once in death: blocky, extruded; out.
- Crown shrunk in girth: pointed hood; out. Crown thrown back 34+16 degrees: a horn; now 15+14.
- Fold struck turned straight back (x only): went into the skirt. Ends turned by x alone: clawed like a hand; now with z, hangs.
- Poses in `casts`: over clips that move the sphere they hardly showed; the movement is in `adds`.

NUMBERS, was -> now
- stand:12 goes 3.8 -> 7.9 % (still 100 -> 76); @1 4.3 -> 12.2 % (94 -> 28); @2 0.6 % (69 % of bones dead, on purpose)
- speak 5.6 -> 9.9; arrive 16.2 -> 18.9 (still 25 -> 9); phase 10.7 -> 13.4; phase@2 4.8 -> 9.3
- veil 5.2 -> 8.9; light 4.7 -> 8.9; arch 9.9 -> 14.1; summon 7.1 -> 9.6; seals 9.1 -> 12.3; yield 11.3 -> 15.0
- dead bones 0 (but @2); dodge snap 8 -> 4. The sharp ones are the clips' own: umr_yield foldL7@37 128 (as before), umr_step foldR6@29 140, both at the vanishing.
- wounds, px struck place / whole body: head 8.1/1.4 -> 16.2/3.0; breast 5.6/3.0 -> 18.6/9.6; skirt 7.5/1.4 -> 15.3/5.7; left fold 3.8/1.2 -> 8.5/3.4; sphere 6.0/0.9 -> 14.1/3.4; @2 head heavy 8.2/3.3 -> 17.8/10.4, @2 skirt heavy 8.1/1.6 -> 6.9/7.3
- sphere against its clip where it strikes (umr_sphere 43-49): 3 to 7 cm; umr_light as it goes off: 2 cm; umr_arch 46-90: 16 cm down to 4; umr_seals at 34: 23 cm lower/ahead (still 16 cm clear of the floor).

WHAT FALLS SHORT
- Going ahead, back and aside is nearly the clips' own (1.9, 1.6, 1.7 %): the tale forbids step and lean.
- The end of a fold is hollow in the model: for some frames as it leaves the sphere (folds struck 13-18 and 74) the player looks into a dark ragged opening.
- The idle clip's "head a little too long" (about 700-780) is rather pointed; it is the clip's own clock, not touched.
- After frame 50 of death the heap lies still.

ENGINE FAULTS: none that is needed. To know of: `--pair`'s `before` row takes `bends` from the file too, so the flat hem of the dodge is no longer seen in it.

ROW FOR docs/BOSS_MOTION.md
| 'Umr at-Tawil | veiled, glides; a post of cloth over moving folds | no step and no lean; he bows to you, raises a fold as if an arm were in it, has a shoulder where there was none; from the ritual on all of the cloth goes to a chant, and at the last nothing of him moves | the head: nobody is in it, the crown falls in and is filled again; the breast goes in like a curtain's middle; the skirt swings like a bell; a fold is beaten off the sphere and hangs as an empty sleeve; the sphere swings, and he bows to it. Stopped, he swings in one piece, as hung stone does |

FILMS (/tmp/claude-0/s/943920240105/scratchpad/film/umr_at_tawil/): final_was.png (first version and now: look at this first), final_life.png, final_acts.png, final_blows.png, final_wounds.png
