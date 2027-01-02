# ephraim_waite

File: /home/user/Seventy_Steps/src/data/motion/bosses/ephraim_waite.ts (the only file of the repository changed; not committed by me).
Films (each looked at): /tmp/claude-0/s/943920240105/scratchpad/film/ephraim_waite/ : final_life.png, final_acts.png, final_blows.png, final_wounds.png; the later phase's blows and wounds in final_blows_1.png and final_wounds_1.png (its life and acts are in the first two). Twelve rounds of film.
Tests: the eleven files of the brief with `-t "ephraim_waite"`: 16 passed, none failed (three files have no case of that name). The two tests over all bodies ("answered in a way of its own", "something of its own to say"): passed. `tsc | grep motion/bosses`: empty.

## What was wrong (first version, 6645db19)
- stand:12, speak, act:arrive: a statue (still 91, 100 and 99 % of the time).
- ahead: both arms flapped out like wings, over a clip whose hand gathers the coat.
- blow:ephraim_stare and ephraim_storm: the common cast poses made her crouch.
- Recoveries stood dead: ephraim_hold, ephraim_knock_5, ephraim_drawn_out, and act:phase from 100 to 150.
- Wounds: thigh, shin and foot one answer (arms out); breast and hips one answer; for head and arms a hand to the place, whichever it was. armR showed 2.3 px at the struck place.

## What it does now
- First phase: straight and still, her left hand holding the too big coat shut at the waist, in waiting, turning, walking and running.
- Habits (the arms' are one long habit, so that no two ever use one arm at once): the right hand strokes a beard that is not there and comes off it empty, and he looks at the palm; her left lets go of the coat and creeps to her throat, and his right takes it down by the wrist; the right held out level, palm down, goes round ("any dog howl by certain motions of her right hand"). Apart from them: for a breath the old man's stoop, and she is drawn up again. His face (the model's brow, glare, mouth, gaunt) comes up with each.
- Second phase: stooped, rocking from foot to foot, the left arm dragged, the right held before him; the beard with a chuckle; her own hand comes up at his face; quicker, heavier breath.
- arrive: hangs as a coat on a peg (2-96), is put on joint by joint (72-128), tries the right hand like a glove (96-150). phase: wrung by the head, then draws her about him by the lapels. speak: talks with the one hand. stagger: his face comes up in the first phase, hers comes back in the second. death: her own hand to her breast, and his face leaves hers.
- Casts: the stare with not a knee given, all of her coming forward behind the eyes; the storm from her whole height, pulled down with the back; drawn hand over hand, the left at the coat's breast. hold: her left pulls his right off. knock_3: listens. knock_5: hauled upright by the shoulders. drawn_out: a shiver, and a hand feels whose face it is. No stroke was laid over a wind-up.
- Wounds, fourteen entries: head (stays where it was knocked, is put back with a jerk), jaw (hangs, is shut), breast (folds, drawn up taller; later coughed out), hips (doubled up, arm across), coat (twitched away), left upper arm (he takes hold of it; later it hangs and he does not look), right upper arm (snatched behind her), left forearm (flaps back), right forearm (hugged), left hand (shaken), right hand (held before the eyes), thigh (goes from under her), shin (off it at once), foot (drawn in, looked at). His right goes to her wounds in the first phase; later he spares no hand, and only her own left goes to her head.

## Tried and thrown away
- The hands' habits as separate habits: two of them met in one arm and threw it over the shoulder.
- A constant right arm offset in speak and run: the hand went to the hair, or over the head.
- The coat's hold written into speak too: it lies over idle, so it was there twice.
- A right hand reach at the chin and the breast in the first phase: struck from behind it looked like a greeting. The engine's own hand does it now.
- The left upper arm falling behind the coat in the first phase: his right grasped air.
- The dog gesture low at her side: not to be seen at the game's size; raised to the waist.
- In the second phase, more sway and bob: the feet slid .34 m going back. In the death, a longer sinking of the trunk: a finger 2.9 % under the floor. Both found by the numbers and taken out.

## Numbers, first version -> now
| Row | goes % | still % | dead bones % | snap |
|---|---|---|---|---|
| stand:12 | 4.1 -> 9.8 | 91 -> 52 | 7 -> 7 | 1 -> 1 |
| stand:12 @1 | 4.1 -> 11.2 | 91 -> 59 | 11 -> 11 | 1 -> 1 |
| speak | 1.5 -> 6.7 | 100 -> 8 | 11 -> 11 | 3 -> 6 |
| arrive | 1.1 -> 8.0 | 99 -> 25 | 11 -> 7 | 1 -> 4 |
| phase | 12.7 -> 14.8 | 35 -> 11 | 7 -> 7 | 23 -> 24 |
| stagger | 7.9 -> 9.7 | 12 -> 17 | 7 -> 7 | 5 -> 9 |
| death | 35.2 -> 36.8 | 1 -> 1 | 2 -> 2 | 11 -> 11 |
| ahead | 18.9 -> 18.2 | 0 -> 0 | 2 -> 2 | 12 -> 12 |
| stare | 7.9 -> 8.0 | 25 -> 12 | 4 -> 7 | 12 -> 17 |
| storm | 13.9 -> 13.3 | 12 -> 3 | 7 -> 7 | 22 -> 23 |
| hold | 29.7 -> 32.7 | 4 -> 1 | 2 -> 2 | 39 -> 39 |
| drawn | 13.2 -> 11.1 | 6 -> 3 | 7 -> 7 | 10 -> 11 |
| drawn_out | 10.2 -> 11.8 | 30 -> 2 | 7 -> 7 | 44 -> 43 |
| knock_5 | 29.0 -> 29.6 | 8 -> 3 | 2 -> 2 | 41 -> 41 |
knock, _2, _3, _4: within .4 of what they were. Feet slid: as before within .02 m in every row (back @1 .27 -> .28).

Wounds, front, heavy, in the game's pixels: struck place soon / whole body at most
| Part | was | now | now @1 |
|---|---|---|---|
| head | 10.0 / 6.6 | 19.3 / 11.6 | 23.2 / 10.1 |
| jaw | 8.7 / 6.3 | 16.0 / 11.6 | 17.9 / 9.9 |
| chest | 7.2 / 8.9 | 13.1 / 10.0 | 10.6 / 9.9 |
| chest from behind | 8.8 / 7.8 | 9.4 / 8.5 | 10.0 / 9.0 |
| hips | 7.1 / 8.6 | 17.8 / 13.7 | 12.8 / 13.5 |
| coat | 5.2 / 3.8 | 5.2 / 3.4 | 6.8 / 2.1 |
| armL | 3.5 / 6.5 | 6.6 / 6.1 | 7.6 / 5.1 |
| armR | 2.3 / 6.5 | 8.5 / 5.2 | 5.2 / 5.2 |
| foreL | 10.6 / 3.8 | 10.8 / 5.5 | 12.1 / 3.5 |
| foreR | 11.5 / 5.5 | 12.8 / 4.5 | 5.9 / 4.0 |
| handL | 12.7 / 3.8 | 10.9 / 5.4 | 13.4 / 2.8 |
| handR | 14.1 / 3.3 | 15.5 / 4.2 | 8.7 / 3.9 |
| thighL | 7.7 / 6.5 | 7.3 / 11.2 | 8.7 / 11.7 |
| thighR | 3.5 / 6.8 | 6.6 / 11.0 | 4.5 / 12.0 |
| shinL | 7.5 / 6.5 | 7.2 / 12.8 | 7.7 / 13.2 |
| shinR | 3.9 / 6.6 | 4.1 / 13.9 | 4.7 / 13.7 |
| footL | 7.7 / 6.6 | 7.7 / 8.4 | 7.7 / 8.4 |
| footR | 7.7 / 6.6 | 7.7 / 8.7 | 7.7 / 8.4 |
In the second phase foreR and handR show less at the struck place than the first version did there (8.3 -> 5.9, 10.1 -> 8.7): they are drawn in to her instead of thrown out.

## What still falls short
- Left forearm and left hand look alike in both phases (first phase: both hands meet at the waist; second: both arms stand out). Right forearm and right hand are told apart only late, by where the hand ends.
- The coat's answer is small in the second phase (2.1 px of the body).
- Struck on the head from behind in the second phase, her hand hangs a little off the skull from 37 to 42.
- armL @1: her hand goes behind the coat's edge for some frames (31-52).
- Seen from the player's side the stare is still a small thing: head and shoulders, and one hand.
- At the run his beard stroke can begin, and then the right hand is at the face while she runs.
- Judged in the film tool only, not in the running game.

## Engine and tool faults
1. Going back in the second phase a foot snaps 44 (footL@141), 6 in the clips alone and 44 in the first version too; the first phase has 13. `node tools/motion_strips.mjs - ephraim_waite@1 back --pair --measure`. Not looked into further.
2. `act:phase` filmed as `@1` shows the stoop twice, in the row of the clips alone as well, for it is laid over idle@1; filmed in the first phase the exchange of bodies at 104 is missing, so after about 110 her left hand stands too high in that film only. I take this for the tool's, not the game's; it has not been seen in the game. `node tools/motion_strips.mjs out.png ephraim_waite act:phase -- ephraim_waite@1 act:phase --pair`.
3. A lack, no fault: a wound's answer cannot say "only for a blow from in front" of an arm. `along` turns a stroke about, which suits a trunk and not a reach.

## Row for docs/BOSS_MOTION.md
| Ephraim Waite | a statue that waited, came and spoke; arms like wings at the run | an old man's will in a young woman's body: she holds the coat shut, his hand strokes a beard that is not there, and her own left has to be taken down by the wrist. Once she is his he stoops in her and rocks | his right hand goes to her wounds, and is itself snatched behind her; the head is put back with a jerk. At the last he spares no hand for her, and for as long as it hurts the face is hers |
