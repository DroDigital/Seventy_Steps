start: base 0eb40750e, was files in film/round2_3/was
- FILM TOOL FAULT (mended, committed): skinTexels are relative to place.y, so a hovering body (Haunter hover 2 m; others 1.2, .4) was filmed 2 m too low, half in the floor. The judge's "dives sink in the floor", "no claws seen", "lump" of the Haunter are mostly that. In the game mass 2.75 m at idle, 1.58 in strike: bottom just at the floor.
- Zann: stray motes stretch the lens: film with --fit frame,cur,case,shut
- helper scripts in film/round2_3: probe.mjs (lowest skin; subtract hover), info.mjs, bone.mjs (B=bone)
- First look done (films h3,h4 haunter; az1/az2; za2 (phase 0), za3 (@1: he is only to be seen from phase 1 on, so head/coat/viol wounds are to be filmed @1); po1; pb1; be1; ha1; an1; bm1).
  haunter: real pose fine, turn now led+banked. azathoth: wounds slow + alike. polyp boss turn: eye leads now, fine; wounds late peak at 72. beast: wounds far too small. hastur: hands/hem/tiers weak, tatters double kick. ancients: pillar/pedestals torso dead, nimbus late. black man: late strokes peak at 25, hand stays. 
- Deaths: data/bossDeaths*.ts dissolves each body over its death (Black Man diffuses, Azathoth slumbers, Hastur strips blow off, window goes from the rim): "stands still at the end" is half the film's (no effect drawn). Tell so.
- PLAN: helper `atOnce(stroke, rises)` in new src/data/motion/strokes.ts (chain of strokes whose sum rises in `rises` of the gesture and then holds: far() in gesture.ts rises only in 0.42*(1-hold)); use in wounds of black_man, beast, hastur, azathoth, polyps. Bigger + different per part. Blows: casts.blows / adds wind-ups before the strike.
  azathoth mouths: five sleeper's answers. ancients: idle@1 mitre over to one side; pillar/pedestals bigger casts. beast: martin_eye own cast, walk heaves, death rolls over. zann: one tell per blow.
- strokes.ts written (atOnce, allAtOnce). black_man edited: wounds + casts + hand gestures, film bm2.png GOOD. Left: his death. f.sh <out> <body> rows = was/now film.
- black_man committed 97df3712f. beast edited (struck(), HAUL, martin_eye, death): film be2; checking close be3
- beast committed. hastur edited: wounds good (ha2); next casts for sign/carcosa/mask, tatters less
- hastur committed. ancients: waking wounds good (an2), sleeping ones + pillar being raised (an4)
- ancients committed. azathoth being edited (az3)
- azathoth wounds good (az3); blows being filmed az4, close az5
- azathoth committed. polyps next
- polyps committed (po2,pb2,pb3,po3). zann next, then haunter, then tests
- zann edited (za5 wounds, za6 blows good); close look za7
- zann committed. haunter: wing wound of its own, haul bigger, gaze less down; h6
- haunter committed (h6-h8). Now tsc + tests, then report
