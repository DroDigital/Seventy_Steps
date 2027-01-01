# nyarlathotep_eldritch: the unmasked form, tuned

File: /home/user/Seventy_Steps/src/data/motion/bosses/nyarlathotep_eldritch.ts (the only file changed in the repository).
Films, all looked at: /tmp/claude-0/s/943920240105/scratchpad/film/nyarlathotep_eldritch/ final_life.png, final_acts.png, final_blows.png, final_blows_2.png, final_wounds.png.
State: whole. Its tests pass (15 of its own, in bossMotion, Wounds, Smooth, Feet, Hands, Ground, Made, Trails, Sole, Air), no type error in motion/bosses. Not committed by me.

## What was wrong
- It waited with one slow lean and all its hands opening together: nobody in particular.
- Every wound, wherever it fell, was one and the same small stoop (5 to 9 %); a cut hand, a cut cape and a cut hood could not be told apart.
- Going aside, the whole body was hoisted half a metre off the floor over its own crossed hands, once in every stride.
- The sides of its four floor hands were the wrong way round in the rig (4 and 8 are its left).
- The two arms in the hollow were dead sticks in every blow. Every recovery was a plain way home. As it went, its free arms were carried like luggage.

## What it does now
The same calm courtesies as the Black Man and the Pharaoh, done by the wrong hands.
- Waiting: the Pharaoh's open palm (pray go on); a hand out of the hollow goes up to set straight a crown that is not there; a hand is laid along a chin it has not got; one is turned over as if to look at a ring. Its weight goes plainly from one pair of hands to the other.
- Going: it is blind, so its free hands feel ahead by turns and the hollow goes from side to side. Hips and hollow stay on you whichever way it goes.
- Blows: wind-ups are the clips' own, and so are the strikes. Afterwards: it looks to see what is in the grip; howls round about itself and not at you, then listens with its head on one side; after the stars holds its palms out to show you; shakes out the four hands that made the fist. The two in the hollow sway and beckon in the howl, the maw and the grip.
- Unmasking and death: the face and the hole are laid to one side together, then "pray"; dying, it shows you through with an open hand.
- Wounds, one answer to each place. Robe: caves in, then four empty palms, "nobody here". Hood: knocked askew like a hat, and set straight by the two hands that live in it. Skirt: a curtsey. Cape: turned half about, the place dusted. Long arm: flung back, shaken like a burnt hand. Offered arm: beaten down and offered again. Breast arm: put to the hollow like a cut finger to a mouth. Low arm: hidden behind it while another wags a finger at you. Hollow arms: swallowed, while the other looks out. Front floor arms: a missed stair. Side floor arms: it lists, the far arms flung up. Floor hands: it looks at its trodden fingers. Creepers: it bends to look under its own hem. Face: held up out of your reach.

## Tried and thrown away
- Fingers drumming on the floor: cannot be seen at the game's size. Hands rubbed together: looks like the beginning of nyar_fist.
- Arms flung wide for the robe: looked like the howl. A hitched hem for the creepers: not to be told from the curtsey.
- The hollow held on you through the wind-up of nyar_chaos: it hid, till frame 26, the turning away that tells of the blow.
- `steps.any`: no better than its feet coming round a little (`turn.feet` 0.4), which has less of the hop (hips 5.7 against 10.7 %).

## Numbers (goes %; "first" is the sketch that stood before, "clips" the clips alone)
| | clips | first | now |
|---|---|---|---|
| stand:12 | 6.0 (dead bones 9 %) | 8.1 (7 %) | 12.8 (7 %), snap 8 |
| ahead | 18.4 | 19.3 | 24.1, feet slid 0.02 m |
| aside | 13.4, slid 1.69 m | 19.4, hips 17.1 | 18.3, hips 5.7, slid 0.13 m (first 0.11) |
| back | 13.9, slid 3.25 m | 14.0, slid 0.19 | 19.6, slid 0.18 |
| turn:own | 7.7, slid 2.85 m | 23.8 | 22.8, slid 0.06 |
| dodge | 18.2, slid 1.70 m | 16.2 | 16.2, slid 0.01 |
| chaos | 62.2, snap 72 | 62.2 | 62.6, snap 30 |
| grip | 29.8 | 30.1 | 31.3 |
| howl | 21.4 | 22.7 | 24.8 |
| maw | 17.9 | 19.2 | 20.5 |
| maw_burst | 32.2 | 32.6 | 32.8 |
| stars | 30.8 | 29.5 | 29.7 |
| fist | 41.2 | 40.6 | 40.7 |
| unmask 130-210 | 50.0 | (whole blow 68.7) | 49.5 |
| react:stagger | 19.7, snap 69 | 18.4 | 19.5, snap 42 |
| death | 124.9, snap 92 | 124.5 | 125.8, snap 23 |

Wounds from the front, in the game's pixels: the struck place soon / the whole body at most.
| part | first | now | | part | first | now |
|---|---|---|---|---|---|---|
| robe | 6.0 / 8.8 | 11.5 / 17.7 | | arm6 | 12.9 / 3.7 | 14.2 / 5.3 |
| hood | 24.2 / 8.2 | 34.4 / 9.8 | | arm7 | 12.8 / 4.4 | 21.8 / 4.7 |
| skirt | 2.0 / 6.8 | 3.1 / 11.8 | | arm8 | 6.1 / 8.1 | 8.0 / 15.4 |
| cape | 9.3 / 7.1 | 6.1 / 6.7 | | arm9 | 5.5 / 7.4 | 8.9 / 14.9 |
| arm0 | 4.7 / 5.3 | 9.1 / 11.0 | | hand0 | 14.0 / 3.7 | 50.3 / 5.8 |
| arm1 | 16.1 / 6.5 | 17.0 / 5.9 | | hand1 | 25.4 / 4.4 | 33.9 / 4.7 |
| arm2 | 4.8 / 3.4 | 18.6 / 6.3 | | hand2 | 6.5 / 2.7 | 39.2 / 5.3 |
| arm3 | 20.9 / 7.3 | 12.0 / 8.4 | | hand3 | 26.8 / 5.0 | 50.0 / 10.5 |
| arm4 | 2.6 / 7.8 | 6.5 / 11.2 | | hand4 | 11.8 / 7.5 | 6.7 / 11.5 |
| arm5 | 2.6 / 7.1 | 2.6 / 12.3 | | creeps | 2.2 / 5.3 | 1.7 / 9.5 |
| | | | | face | 7.5 / 2.7 | 37.6 / 5.4 |

Robe heavy 15.7 / 22.8, arm9 heavy 12.2 / 20.6, robe from behind 9.4 / 16.6, cape from behind 9.2 / 5.5.
Lower than the first version: cape, arm3 and hand4 at the struck place; the whole body for arm1. They tell more in the pictures all the same.

## What still falls short
- As it sets off aside it still rises once (`start:aside`, frames 23 to 36): hips go 15.6 %. It was not so in the first version (6.3 %), which had the hop at every stride and at the stop instead. I found no setting that takes it away.
- arm5, creeps and skirt hardly move at the very place struck (2 to 3 pixels): the floor hands are planted and the cloth hangs.
- Dead bones in the wait stay at 7 %, and are 6 to 8 % in most wounds (1 % in the first version where I measured it: robe, skirt, arm1). Which bones they are I did not look up.
- Waiting hands on the floor slide 0.17 m in twelve seconds, as in the clips alone.
- The casts use the common beast's stance: no poses of its own were written.
- bossTrails, the hem as it comes round on the spot: with the sides put right it stood at 0.958 where 0.95 is allowed. More weight shifted from side to side (`shift`) brought it under (0.935 in my trial). A small margin: a change to the shift or to the engine's feet can tip it.
- Seen only in the strips, not in the running game.

## For the engine (not touched)
- The rise on setting off aside: `node tools/motion_strips.mjs <out.png> nyarlathotep_eldritch start:aside --view front --per 14 --measure`.
- Four arms in `rig.arms` (0 to 3, no shoulder bone) made the body vanish in the casts (the posture came out NaN). Seen with `blow:nyar_howl`; the cause is not proven. They stand under `limbs` instead.
- Upper arms 8 and 9 go 2 to 8 % under the floor in the blows (`blow:nyar_maw_burst`, up_9 at 43: 7.7 %, the clip alone 4.9 %), and up_8/up_9 up to 6.7 % in the heavy wounds.
- A bone of size 0 in the clip (`mask`) cannot be brought out by a habit, `size` only multiplies: so it cannot hold up its face as it waits.

## Its row for docs/BOSS_MOTION.md
| … unmasked | one stoop for every wound; hoisted over its own hands as it went aside; the arms in the hollow dead | the Pharaoh's courtesies by the wrong hands: pray go on, a crown set straight that is not there, a chin it has not got; blind, it feels its way with its free hands, and listens after it has howled | each place has its answer, and none of them is pain: four empty palms for the robe, the hood set straight like a hat, a curtsey for the skirt, a cut hand put to the hollow as to a mouth, the face held up out of reach |
