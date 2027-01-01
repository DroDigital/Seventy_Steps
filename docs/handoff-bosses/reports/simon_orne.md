# simon_orne (and simon_orne@1)

File: /home/user/Seventy_Steps/src/data/motion/bosses/simon_orne.ts. Nothing else in the repository was touched. Nine rounds of film.

## What was wrong
- Waiting, he was a statue (still 86 % of the time). Running, the free left arm was a flail (that hand went 33.5 % of his height).
- Held dead: arrive 14-90 and 118-156, phase 54-95, all of speak, circle 30-65, summon 41-73, thrust 37-62, riposte_3 31-53, and the recovery of every throw.
- Death 62-79: the sword swung up off the ground and across his knees (it is in the clip).
- Every wound was one wound: the sword drifted out level. The satchel was not guarded; thigh, shin and foot were the same.

## What he does now
- Stands side-on, left hand on his hip, the point low on you. In haste, in the circle and in the second phase that hand goes up behind him as a fencer's does.
- While he waits: draws a figure on the ground with the point, looks at the back of his own hand, glances over both shoulders, eases the sword shoulder; in the second phase, the guard. Quicker and breathing deeper from there on.
- Arrives: reads what is in his palm, then gives you the duellist's salute. Phase: the salts are spoken over at his mouth, the sword kept out at you. Speaks with the point of the sword.
- Casts are thrown past the sword, which stays on you. In the vanish he draws himself in behind his arm first, the sword last.
- Death: old age comes over him trembling; the sword stays planted and he slumps over it.
- Struck: head, bowed into the hand at his hat brim; jaw, hand on it, point dropped; chest, gives ground with the hand on his breast and the sword level; hips, doubled up from in front, arched from behind with the hand at his back; satchel, that hip swung away, hand over the flap, and the only wound he looks down at; left arm, turned away behind the sword; right arm, hangs dead with the point dragging behind, then heaved up again; right forearm, flung wide; right hand, flung out, then drawn to his breast shaking; left forearm and hand, knocked off the hip, then taken in; sword, the wrist gives and answers; thigh, the sword is his stick; shin, the leg slipped back and the arm straight out at you; foot, snatched up, the arms out for balance.

## Tried and thrown away
- A habit of the hand going to the satchel: it is the start of five of his casts, so it lied to the player.
- The rear hand whipped behind his back for a left forearm or hand wound: it fought with the guard.
- A hips wound with the sword flung wide: too like the thigh. Looking at his palm as a habit: read as the arrival again.
- Turning the trunk in the thrust: took the point off the player's line.
- Flinching the sword hand backward, and turning the hips answer wholly with the blow: both put the blade into his coat (seen only from the side; mended; every kind of part was then filmed from the side, heavy, though not each from every direction).

## Numbers (clip alone -> sketch -> now; "goes", and how much of the time he is still)
| | clip | sketch | now |
|---|---|---|---|
| stand:12 | 0.2 %, still 100 | 4.9, 86 | 7.2, 70 |
| @1 stand:12 | 0.2, 100 | 4.9, 86 | 9.1, 67 |
| ahead (left hand) | 11.4 (12.7) | 16.1 (33.5) | 12.3 (12.6) |
| speak | 0.2, 100 | 2.0, 99 | 2.8, 20 |
| arrive | 2.6, 80 | 3.9, 75 | 10.9, 8 |
| phase | 7.1, 58 | 7.7, 46 | 12.2, 30 |
| stagger | 8.1, 42 | 7.6, 19 | 12.8, 8 |
| death | 29.5, 4 | 29.8, 0 | 30.7, 0 |
| salts / fan / flasks | 13.9 / 12.9 / 14.9, still 54 / 41 / 52 | 17.8 / 16.9 / 18.7, still 17 / 16 / 18 | 18.0 / 17.4 / 18.2, still 0 |
| circle / summon / vanish | 7.5 / 11.7 / 11.0, still 45 / 55 / 33 | 10.0 / 15.2 / 13.1 | 13.6 / 14.2 / 14.5, still 0 |
| thrust / riposte / _2 / _3 | 11.2 / 13.0 / 12.7 / 19.0 | 14.9 / 15.7 / 15.6 / 21.5 | 15.7 / 16.6 / 15.3 / 21.9, still 0 |

Heavy wounds from the front, in the game's pixels, struck place soon / whole body at most, sketch -> now:
head 11.8/6.9 -> 16.6/7.5; jaw 9.3/6.3 -> 11.6/5.3; chest 9.4/8.6 -> 13.1/10.6; hips 8.4/7.0 -> 13.4/12.6; satchel 8.2/7.4 -> 8.1/7.7; armL 3.8/3.7 -> 3.8/4.5; armR 5.9/3.5 -> 4.6/3.5; foreL 8.7/3.6 -> 9.1/4.2; foreR 9.3/3.4 -> 18.4/4.7; handL 12.0/3.7 -> 10.4/4.2; handR 9.8/3.4 -> 11.8/3.7; sword 32.7/3.5 -> 31.4/2.6; thighR 3.6/6.2 -> 5.6/12.4; shinR 4.0/6.2 -> 4.3/7.7; footR 8.5/6.2 -> 9.0/13.1.
Feet slide as in the sketch (0.00-0.07 m; 0.23 m walking backward, 1.68 in the clip).

## What falls short
- He is still 70 % of the time as he waits: meant (a fencer on guard), but he is a quiet one.
- The upper arms answer smallest in pixels (armL 3.8, armR 4.6, less than the sketch's 5.9): they read by the shape, not by the distance.
- From behind, a heavy satchel wound puts the blade up in front of his own face for a moment.
- Death slides 0.26 m; the clip alone does too. Snap of 64 on the sword at riposte_3 frame 27, and of 142-144 at the vanish, are the clip's cut and the leap.
- Judged on film strips only: not in the running game, and not in motion.

## The engine (not touched; limits, not faults)
- A loop's `adds` go on at 0.65 under an act (`HOLD.act`), so a hand on the hip has to be taken off again in each act: `freed()` in the file.
- An arm whose rig `swing` is under 0.5 counts as carrying (`HANDS.free`), and then the free hand never goes to a wound: hence `man([0.5, 0.3])`.

## Tests
`npx vitest run tests/boss{Motion,Wounds,Smooth,Feet,Hands,Ground,Made,Trails,Sole,Air}.test.ts -t "simon_orne|in a way of its own"`: 15 passed, 0 failed, on the file as it now is. Three of the ten files have no test that this name picks out, so they ran nothing (vitest counts them as skipped). `tsc --noEmit`: no error in this file. `npm run check` was not run, as told.

## Films
/tmp/claude-0/s/943920240105/scratchpad/film/simon_orne/: final_life.png, final_acts.png, final_blows.png, final_blows_2.png, final_wounds.png; r8_side.png (wounds and death from the side), r9.png (sword arm and thighs from front and back).

## Row for the table in docs/BOSS_MOTION.md
| Simon Orne | a statue on guard; the sword arm fixed, the left one a flail as he ran; every wound the same | a fencer side-on, left hand on his hip and the point low on you; in haste and in earnest that hand goes up behind him; he salutes you before he fights | gives ground behind the sword; looks down only for his satchel; slips the shin back with the arm out at you; the sword is a stick to him when the thigh goes |
