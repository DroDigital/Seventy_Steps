# For the repair round (after the tuning workflows)
- curwen_pit_thing: in `death` its two arms stay propped, elbows up (grips.ts): they should give way as it dies, the elbows sinking out and down. Seen in root_pitblows.png.
- shoggoth_boss (and azathoth's rim): between two lobes of the foot that stand far apart the skin is drawn as flat smooth slabs lying on the floor (sole_z2_shoggoth_boss.png, ahead, side): give what is drawn between lobes some sag/roughness (narrow it as it is drawn out, as dough necks), or more lobes.

# The needs of the second sixteen (B), what is left of them
1. martins_beach: `lies: /^rope\d$/` for the rope (trial in fan/beach-and-priest/beach_trial_with_lies.ts.txt), bossGround to excuse a limb whose bearer itself goes underground (rope1 at martin_undertow 64); rope1 hung from the jaw; wounds in a stare or ray hardly show.
2. high_priest_eldritch: dodge 4-8 the silk is left behind like a plank; flute's tip into the floor when wounds bow the body; grey skull through the silk in strong bows; turn:own paws .80 m.
3. colossus: no gaze while still buried in an arrival (arrive 53-169); forepaws cross and stack in turn:own 51-62; snaps mass:left:heavy:turning shinR@70 34, dodge footL@4 28, lumber armL@109 23, jaws footR@67 19; dunes slides .42 m.
4. cthulhu@2 (sunk to the breast): planted hands let go in cthulhu_drown 13-44 and drown_burst 94-136; no steps for legs under the ground; snaps feelerR5_9@188 54, call @56 46, wings feelerL5_6@115 35, shinL:back:turning thighL@25 41.
5. father_dagon: clip snaps dagon_arms foreL@131 (30; 42 in phase 1), dagon_tide thL@105 (31); death feet .51 m.
6. mother_hydra: death slides 1.78 m, right claws 8.6 % under the floor at 99, handR@100; phase handR@76 25, hydra_hop st7_1@62 25; hydra_paws' trailing arm at head height in the blend 0-15 after its end; thread of skin wrist fin - skirt.
7. the_outsider: chest:left:heavy 24-40 the guarding arm's elbow stands up behind the back like a wing.
8. zkauba: trouser knee through the coat's front in leg wounds 2-40 and after rays; phase 68-136 the fallen mitten 10.2 % under the floor.
9. tsathoggua: hands slide .33 m in death; the right hand hangs off the ground in chest:front:heavy 19-66.
10. ghatanothoa: keep the trunk's end off the floor and off the face (tremor 94, lava 85, crush 128, ahead 209; lava 113-126); hold back the idle's own blink while a wound is answered; torn skin edge below the eyes when he bows.
11. rhan_tegoth: gill band crosses the cheek; front limbs' struck place only 5.6 px; snaps throne mR0@22 42, feast_2 jawBhR@32 29; strokes for the first half of rhan_throne.
12. yig: yig_slither 45-90 he charges bolt upright though the tip says low; nape@35 80 in yig_fangs, coil7@41 45 in yig_strike.
13. bokrug: death pawR@65 snap 37 (clip); tail weeds 7.3 % under the floor; feet .02-.20 m when struck.
14. hastur: dodge frame 6 rags (s007) 13.5 % under the floor; death@2 snap 26 at 80-82; springs for his rags in phase 2.
15. nug: nug_roll 57-97 a held pose in the hit frames: what hangs loose should go on moving through a long hit window.
16. yeb: lying.ts `down` (LIES.swings): a link coming down nearly upright flips to its other side, up to 96 degrees in a frame (lashL6@49 in cleft:back:heavy); trunk tip 6 % under the floor in death.
Seen by me on the sheets: zkauba leg wounds draw a big dark hole in the coat; ghatanothoa mass:front:heavy trunk's end on the floor.

# What the tuners of the last 24 found in the engine (2026-12-31), for the repair round
1. Two habits at once add up on the same arm: `layHabits` (life/habit.ts) lets a second begin whatever bones it turns, and while the body speaks. Let none begin whose bones another is using. (Charles le Sorcier's first version)
2. A loop's `adds` come on at their steepest as an act ends (`layLoops`, life/loops.ts, a first-order `near`): an eased start. (the Black Man, arrive to idle)
3. A guarding hand goes past the arm it should hold: hypnos@1 `armL:left`, `foreL:left`, frames 19-43, with no `own` at all (life/hold.ts or guard.ts).
4. `casts.blows` is found by the clip's exact name (life/cast.ts:302) and says nothing when a later phase's clip is called `name@1`: fall back to the base name as `layAdds` does; look at every boss with `later.casts`.
5. The Other Gods' right thigh turns over by 58 to 68 degrees in one frame when that foot is snatched up (footR:front:heavy 7-8, chest:left:heavy, legR:left:heavy): the knee's side chosen anew for a leg folded short (life/legs.ts, limb.ts). The left does not.
6. `side: 'far'` is said for the struck side and is not mirrored as `pair` is: motionTypes.ts does not say so; look for wrong signs in the files that use it.
7. The film tool's voice starts at once (`loud` in tools/motion/rows.mjs: .55 in one tick) where the game eases it in (bossPresence.ts `voiceAttack`).
8. Wilbur Whateley: his hide and the pink of the eyes on his hips show through the coat in the first phase (`stand:1 --view near,front --size 460`, in the clips too). See whether the game shows it.
9. `hurt.own` cannot be limited to the side a blow came from.

## Found by the tuners of 2027-01-01, second half
- DONE Yog-Sothoth in his last phase: a globe turned inside out as a move began (a hollow shell): the sizes are held in the blend (`BLEND.swells`, tests/bossSizes).
- DONE, no fault: after a move one dark globe covers most of him on the strips only (an after-image, `echo_0`, drawn there as a solid ball). Seen in the running game it is not there.
- NOT OURS (main's falls, render/physics/doll.ts): `tests/ragdoll.test.ts` "winged_hybrid falls, and is not thrown" fails by chance: in 10 of 363 falls with chances of their own, limb 7 (bone 11) goes 9.3 to 10.4 m/s in one picture, .38 s after the blow, as it meets the floor; the test lets it go 9.25. The middle of them is 3.8.
- OPEN hips moved in the `adds` of an act marked `whole` (arrival, phase) slide the feet, and nothing says so: Charles Le Sorcier .34 m, Keziah Mason .17 m. `node tools/motion_strips.mjs - <id> act:arrive --measure` shows it. To be run for every body.
- OPEN the film tool's rows `before` and `--was` take `bends` from the file as it now is (`chainsOf` keeps them by the model).
- KNOWN an arm whose rig `swing` is under 0.5 counts as carrying, and its free hand never goes to a wound (`HANDS.free`); a loop's `adds` go on at 0.65 under an act (`HOLD.act`).
- NOT OURS Umr at-Tawil: the end of a fold is hollow in the model, and shows as a dark ragged opening as it leaves the sphere.

## Found by the tuners of 2027-01-01, the last eight
- OPEN the Terrible Old Man's cane comes down in the wrong place after the first and second cutlass (planted before his belly; the arm stretched wide, hand at the shoulder's height, tip off the floor): the clips alone have it at his side in 8 frames. `blow:oldman_cutlass#36-65`, `blow:oldman_cutlass_2#24-52`, `--pair --view front`.
- OPEN the same: toeL@24 snaps 29 in `turn:own` (clips 15).
- OPEN Shub-Niggurath: the ropes' ends are thrown round as she turns on the spot (rope0_11@58 183, rope3_11@51 202): thought to be the hold that folds a rope to its limit and lets it over (dragged.ts `DRAGS.folds`). `turn:own turn:-90 turn:90 --measure`. Hooves set down at about 40 in shub_birth 20 and shub_hoof 18. chin1@91 4.7 % under the floor in death.
- OPEN the Great Ones: the bent left knee comes through the gown as a white sliver, in the clips too (modelDrape.ts, drapeLegs.ts): `thighL:front:heavy shinL:front:heavy --pair --view near,front --size 260 --fit thigh,shin,foot`.
- OPEN `bends` knows no greatest speed over a change of clip: a mantle that hangs in one clip and flies in the next goes over in 8 frames. `great_ones@1 'blow:greatones_dance#134-170' --view side`.
- OPEN the Daemon Pipers' `dodge` draws the foot out to 3.5 m under a body 1.2 m across (`POURS.trails/leads`, soleTuning.ts): a limit by the body's own width. Also shoggoth_boss.
- OPEN Dr Munoz: a small dip of the hips flips the trailing foot in one frame as he walks backward (`'walk@1'` `move: [0, -0.014, 0]`, from .42 to 1.42: footL@103 snap 40). A finger 1.9 % under the floor in death 50.
- OPEN Zkauba out of it: a finger of the upper left claw 2.7 % under the floor in `react:stagger` (f1L2@16).
- OPEN the gaze takes back part of a clip's own head pitch during a blow, and `gaze.keep` does next to nothing there (life/gaze.ts): a clip that looks up at something has to be given it again with `adds` (high_priest).
- KNOWN `still.share` scales `habits` too (modelLife.ts): hand poses in the habits of a still one come short.
- KNOWN the film tool starts every standing wound at the same tick of the idle: judge a wound on `<part>:<side>:ahead` too.
