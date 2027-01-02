# terrible_old_man

File: /home/user/Seventy_Steps/src/data/motion/bosses/terrible_old_man.ts (the only file of the game I changed; I committed nothing, the autosave has it).
"Before" below is the first sketch I was handed, unless it says "clips alone".

## What was wrong
- He waited like a statue (4.2% of movement in 12 s, still 80% of the time; tall, still 100%), and nothing of him but the jaw seemed to speak.
- The arrival was frozen from frame 96 to 150, the change of phase from 88 to 120, his death from 40 to 80.
- Going, his left arm flailed (29 to 35% of his height), which no tottering man's does.
- Wounds: upper arm, forearm and hand had one answer between them; thigh, shin and foot another (the left arm flung back); head and chest were alike. Tall, no wound moved his whole body more than 0.9 to 1.6 pixels: nobody would have seen it.
- The three taps of the cane in the fog could not be seen in his body.

## What it does now
- **Bent:** he sags on the cane at every other step and his left hand trembles in two near rhythms that swell and die. Waiting, one long routine: both hands on the cane, head up and aside, smiling; a cough with a hand on his breast; a bottle held low, then a hand to his ear for what it says. He mumbles between.
- **Tall:** his left hand lies behind his back as on a quarterdeck, standing, going and turning. He shades his eyes, looks over his shoulder at his crew and nods, and rides the ground like a deck.
- **Speaking:** the head goes side to side and the free hand counts it out.
- **Acts:** he arrives talking to a bottle, listens, then cackles over the cane. The change rocks him and throws his shoulders back. Staggered, a hand claws for the wall. Dying, he sags on the cane and his head comes up once more, smiling.
- **Blows** (all after the strike, wind-ups left alone): bottle to the ear after the summons; a hand that shows the way after the tread; he points at you after the shipmates; the hand swings with the pendulums; he dips at each tap in the fog; after the third cutlass a hand goes to the small of his back (tall, he only looks along the cane).
- **Wounds, bent:** head, hand to the face; jaw, to the beard; chest, a cough; hips, folded over the cane; coat, plucked at; upper arm, turned to it, shaking; forearm, drawn in to the breast; left hand, flung out and wrung; right forearm and hand, the other hand seizes the cane; cane, he pitches after it; left thigh, hand to the knee; right thigh, down on the cane with both hands; shin, a hop; foot, bowed over the cane.
- **Wounds, tall:** cold. The head is turned and stays so; the back of the hand across the beard; shoulders thrown back; a stiff bow; the forearm held up before his eyes; the hand shaken out at his side; shin, he rides it with an arm out; foot, he looks down at it, then at you.

## Tried and thrown away
- Several left-hand habits on separate timers: two at once added up and the hand flew over his head. Now one routine to a phase.
- A cough into the fist, a bottle held up to the face, and (tall) a look at his hand: too like the wind-ups of the summons and the pendulums. Replaced by gestures that are not.
- Arm offsets for the walk (they spoilt both hands on the cane); a stronger tremor (the hand leapt: 18 against the test's limit of 14, which failed; cut by half or so, it passes).
- A deeper sag of the hips at each step: it made a foot snap as he goes back (18, against the sketch's 5). Halved, that is gone.
- Deep bows in the wounds (only the crown of his head showed); arms flung to the sky for cane and shin; a hand to the back with the elbow by his ear.

## Numbers
| | goes % before > now | dead bones % | still % | snap now |
|---|---|---|---|---|
| stand:12 | 4.2 > 8.4 | 7 > 7 | 80 > 28 | 8 |
| stand:12 tall | 4.1 > 10.2 | 7 > 7 | 100 > 86 | 1 |
| ahead / back / aside | 14.7 / 10.2 / 10.0 > 13.5 / 9.8 / 9.7 | 2 now | 0 now | 8 / 7 / 6 |
| ahead / back / aside, tall (less: the arm no longer flails) | 14.6 / 10.9 / 11.3 > 11.7 / 8.9 / 9.7 | 2 | 0 | 6 / 9 / 9 |
| turn:own | 9.3 > 9.3 | 2 now | 0 now | 29 (a toe; the sketch had it too) |
| turn:own, tall | 10.1 > 9.8 | 2 now | 1 now | 28 (a toe; the sketch too) |
| dodge | 28.7 > 28.9 | 2 now | 0 now | 22 (a toe) |
| speak | 1.6 > 4.6 | 11 > 11 | 100 > 1 | 9 |
| speak, tall | 2.1 > 5.0 | 11 > 9 | 100 > 7 | 4 |
| arrive | 3.6 > 8.5 | 11 now | 81 > 8 | 20 (left hand) |
| phase | 11.5 > 13.5 | 7 now | 9 now | 13 |
| stagger | 5.6 > 10.1 | 11 now | 2 now | 10 |
| death | 10.9 > 11.5 | 2 now | 49 > 11 | 10 |
| summon | 10.9 > 8.2 | 11 now | 6 now | 9 |
| tread | 11.2 > 13.6 | 4 now | 3 now | 19 |
| cutlass, _2, _3 | 19.1, 20.6, 21.2 > 19.1, 20.7, 24.0 | 2 now | 0 now | 37, 42, 68 (feet, and the cane in the strike) |
| fog, tall | 9.4 > 8.5 | 7 now | 4 now | 137 (he passes elsewhere) |
| shipmates, tall | 12.0 > 15.7 | 4 now | 5 now | 34 |
| pendulums, tall | 15.4 > 13.0 | 4 now | 3 now | 16 |

Light wounds from the front, pixels at 640x360: struck place soon / whole body at most.
| | bent before | bent now | tall before | tall now |
|---|---|---|---|---|
| head | 9.2/4.0 | 16.1/5.8 | 6.5/1.3 | 11.3/2.2 |
| jaw | 6.7/3.7 | 10.2/4.1 | 4.3/1.2 | 6.2/2.0 |
| chest | 5.8/3.7 | 6.5/4.0 | 2.5/1.1 | 5.3/3.6 |
| hips | 1.9/3.4 | 4.4/5.7 | 1.3/1.0 | 3.7/3.0 |
| coat | 7.6/2.3 | 7.6/2.2 | 5.2/1.0 | 5.8/1.4 |
| armL | 3.1/2.9 | 6.9/4.2 | 2.7/0.9 | 4.4/2.3 |
| armR | 4.6/5.3 | 3.4/7.9 | 4.3/1.4 | 7.0/2.6 |
| foreL | 5.8/2.9 | 8.8/3.3 | 3.9/0.9 | 4.5/1.7 |
| foreR | 0.2/5.3 | 0.1/5.4 | 0.4/0.9 | 0.5/2.6 |
| handL | 6.8/2.9 | 17.4/2.8 | 3.8/0.9 | 7.5/2.5 |
| handR | 0.5/4.9 | 0.4/5.2 | 0.5/0.9 | 0.5/2.6 |
| cane | 12.7/4.4 | 12.3/5.5 | 3.2/1.6 | 3.8/2.9 |
| thighL | 2.9/4.5 | 4.4/5.7 | 3.5/1.2 | 3.1/5.7 |
| thighR | 2.7/3.8 | 4.4/8.3 | 1.9/1.4 | 2.3/5.0 |
| shinL | 6.6/4.4 | 6.3/7.0 | 4.3/1.2 | 4.9/4.8 |
| shinR | 5.2/3.8 | 5.1/6.8 | 2.8/1.4 | 3.6/5.8 |
| footL | 7.6/4.4 | 7.6/5.6 | 3.2/1.2 | 3.5/2.8 |
| footR | 7.8/3.7 | 7.8/6.1 | 3.5/1.4 | 3.8/3.6 |

## Checks
- Ten boss test files (Motion, Wounds, Smooth, Feet, Hands, Ground, Made, Trails, Sole, Air) with -t "terrible_old_man|in a way of its own", on the file as it stands: 14 passed, none failed. Four of the ten files have no test by that name, so they said nothing about him.
- The typecheck shows nothing under motion/bosses.
- Not run: npm run check, and the running game. All I judged was strips of stills from the film tool.

## What still falls short
- Tall, a light wound to the coat, head, jaw, either arm, forearm or hand, or the left foot still moves the whole body less than 3 pixels (1.4 to 2.9). The struck part itself shows, but not the right forearm and hand.
- The right forearm and hand do not move when struck (0.1 to 0.5 pixels): they hold the cane. The rest of him answers, and those two look the same as each other.
- Tall he is still 86% of a wait, between gestures. I left it: it is the captain's bearing.
- From his left side, the sleeve covers his eyes while he shades them; from the front the hand is at the brow.
- Bent and struck hard on the head, jaw or upper arm, his face is partly hidden for about half a second.
- A habit may still begin over the end of a wound, and both move the left arm. I put the first one off by 3 to 7 s, which makes it rarer, not impossible.

## Engine faults
1. **The cane comes down in the wrong place after the first and second cutlass.** After the first he ends with it planted in front of his belly; after the second with the arm stretched wide, the hand at shoulder height and the tip off the floor. The clips alone have it at his side within about 8 frames. The sketch's file does just the same, so it is not this body's data. I did not trace it to a line, and my films end 20 frames after the blow, so I cannot say how long it lasts.
   `node tools/motion_strips.mjs <out.png> terrible_old_man 'blow:oldman_cutlass#36-65' 'blow:oldman_cutlass_2#24-52' --pair --view front --size 260 --per 8`
   Seen in q3.png (sketch against now) and q7.png (the two in a chain, clips against now).
2. **A toe snaps as he comes round** (toeL 29 at frame 24; clips alone 15, and his right foot). It is the same with the sketch's file, and I did not trace it. It did not trouble the eye in the strips.
   `node tools/motion_strips.mjs - terrible_old_man turn:own --pair --measure`

## Row for docs/BOSS_MOTION.md
| The Terrible Old Man | a statue on a cane, and one answer to every wound; tall, none that could be seen | he sags upon the cane at every other step, and his free hand shakes; he coughs, and listens to a bottle; then both hands lie still on the cane and he smiles. Tall, that hand is behind his back as on a quarterdeck, and he looks for the weather from under it | it goes through him into the cane, and his free hand goes where it hurts, or to the cane. Tall, he rides it as he would a sea: his head stays where it was turned, he wipes his beard, he looks to see who is standing on his foot |

## Films (/tmp/claude-0/s/943920240105/scratchpad/film/terrible_old_man/)
final_life.png, final_acts.png, final_blows.png, final_blows_2.png (tall), final_wounds.png, final_wounds_2.png (tall). All opened and looked at. final_blows_2.png was taken before the last edits, and the acts, wounds and blows before the very last one (the sag in the bent walk); none of those edits touched what these show.
