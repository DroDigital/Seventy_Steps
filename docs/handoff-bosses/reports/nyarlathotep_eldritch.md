# nyarlathotep_eldritch: the unmasked form, tuned

**State:** finished and whole. Its tests pass (15, across bossMotion, Wounds, Smooth, Feet, Hands, Ground, Made, Trails, Sole, Air) and there is no type error in motion/bosses. I did not commit. It has been seen in the film strips only, not in the running game.

**File:** /home/user/Seventy_Steps/src/data/motion/bosses/nyarlathotep_eldritch.ts (the only repository file I changed).
**Films, all looked at:** /tmp/claude-0/s/943920240105/scratchpad/film/nyarlathotep_eldritch/final_life.png, final_acts.png, final_blows.png, final_blows_2.png, final_wounds.png (same folder).
**Report on disk:** /tmp/claude-0/s/943920240105/scratchpad/reports/nyarlathotep_eldritch.md

## What was wrong
- It waited with one slow lean and all its hands opening together: nobody in particular.
- Every wound, wherever it fell, was the same small stoop (5 to 9 %). A cut hand, cape and hood could not be told apart.
- Going aside, the whole body was hoisted about half a metre over its own hands, once in every stride.
- The sides of its four floor hands were the wrong way round in the rig (4 and 8 are its left).
- The two arms in the hollow were dead sticks in every blow, and every recovery was a plain way home. As it went, its free arms were carried like luggage.

## What it does now
It has the same calm courtesies as the Black Man and the Pharaoh, done by the wrong hands.
- **Waiting:**
  - the open palm, pray go on;
  - a hand out of the hollow sets straight a crown that is not there;
  - a hand is laid along a chin it has not got;
  - one is turned over as if to look at a ring.
  - Its weight goes plainly from one pair of hands to the other.
- **Going:** it is blind, so its free hands feel ahead by turns and the hollow goes from side to side. Hips and hollow stay on you whichever way it goes.
- **Blows:** I changed no wind-up pose of the hands or body, and no strike.
  - After the grip it looks to see what it caught.
  - It howls round about itself and not at you, then listens with its head on one side.
  - After the stars it holds its palms out to show you.
  - It shakes out the four hands that made the fist.
  - The two in the hollow sway or beckon in the howl, the maw and the grip.
- **Unmasking and death:** the face and the hole are laid to one side together, then "pray". Dying, it shows you through with an open hand.
- **Wounds, one answer to each place:**
  - robe: caves in, then four empty palms, "nobody here"
  - hood: knocked askew like a hat, set straight by the two hands that live in it
  - skirt: a curtsey
  - cape: turned half about, the place dusted
  - long arm (0): flung back, shaken like a burnt hand
  - offered arm (1): beaten down and offered again
  - breast arm (2): put to the hollow like a cut finger to a mouth
  - low arm (3): hidden behind it while another wags a finger at you
  - hollow arms (6, 7): swallowed, while the other looks out
  - front floor arms (4, 5): a missed stair
  - side floor arms (8, 9): it lists, the far arms flung up
  - floor hands: it looks at its trodden fingers
  - creepers: it bends to look under its own hem
  - face: held up out of your reach

## Tried and thrown away
- Fingers drumming on the floor: cannot be seen at the game's size.
- Hands rubbed together: looks like the beginning of nyar_fist.
- Arms flung wide for the robe: looked like the howl.
- A hitched hem for the creepers: not to be told from the curtsey.
- The hollow held on you through the wind-up of nyar_chaos: till frame 26 it hid the turning away that tells of the blow.
- `steps.any`: left more of the hop than letting the feet come round a little (`turn.feet` 0.4). Hips go 10.7 % with it, 5.7 % without.

## Numbers
Goes %. "First" is the sketch that stood before, "clips" the clips alone.

| | clips | first | now |
|---|---|---|---|
| stand:12 | 6.0 (dead bones 9 %) | 8.1 (7 %), snap 8 | 12.8 (7 %), snap 8 |
| ahead | 18.4 | 19.3, slid 0.03 m | 24.1, slid 0.02 m |
| aside | 13.4, slid 1.69 m | 19.4, hips 17.1, slid 0.11 | 18.3, hips 5.7, slid 0.13 |
| back | 13.9, slid 3.25 m | 14.0, slid 0.19 | 19.6, slid 0.18 |
| turn:own | 7.7, slid 2.85 m | 23.8, slid 0.07 | 22.8, slid 0.06 |
| dodge | 18.2, slid 1.70 m | 16.2 | 16.2, slid 0.01 |
| chaos | 62.2, snap 72 | 62.2 | 62.6, snap 30 |
| grip | 29.8 | 30.1 | 31.3 |
| howl | 21.4 | 22.7 | 24.8 |
| maw | 17.9 | 19.2 | 20.5 |
| maw_burst | 32.2 | 32.6 | 32.8 |
| stars | 30.8 | 29.5 | 29.7 |
| fist | 41.2 | 40.6 | 40.7 |
| unmask 130-210 | 50.0 | not measured apart (whole blow 68.7) | 49.5 |
| react:stagger | 19.7, snap 69 | 18.4 | 19.5, snap 42 |
| death | 124.9, snap 92 | 124.5 | 125.8, snap 23 |

Wounds from the front, in the game's pixels: the struck place soon / the whole body at most.

| part | first | now |
|---|---|---|
| robe | 6.0 / 8.8 | 11.5 / 17.7 |
| hood | 24.2 / 8.2 | 34.4 / 9.8 |
| skirt | 2.0 / 6.8 | 3.1 / 11.8 |
| cape | 9.3 / 7.1 | 6.1 / 6.7 |
| arm0 | 4.7 / 5.3 | 9.1 / 11.0 |
| arm1 | 16.1 / 6.5 | 17.0 / 5.9 |
| arm2 | 4.8 / 3.4 | 18.6 / 6.3 |
| arm3 | 20.9 / 7.3 | 12.0 / 8.4 |
| arm4 | 2.6 / 7.8 | 6.5 / 11.2 |
| arm5 | 2.6 / 7.1 | 2.6 / 12.3 |
| arm6 | 12.9 / 3.7 | 14.2 / 5.3 |
| arm7 | 12.8 / 4.4 | 21.8 / 4.7 |
| arm8 | 6.1 / 8.1 | 8.0 / 15.4 |
| arm9 | 5.5 / 7.4 | 8.9 / 14.9 |
| hand0 | 14.0 / 3.7 | 50.3 / 5.8 |
| hand1 | 25.4 / 4.4 | 33.9 / 4.7 |
| hand2 | 6.5 / 2.7 | 39.2 / 5.3 |
| hand3 | 26.8 / 5.0 | 50.0 / 10.5 |
| hand4 | 11.8 / 7.5 | 6.7 / 11.5 |
| creeps | 2.2 / 5.3 | 1.7 / 9.5 |
| face | 7.5 / 2.7 | 37.6 / 5.4 |

- Others now: robe heavy 15.7 / 22.8, arm9 heavy 12.2 / 20.6, robe from behind 9.4 / 16.6, cape from behind 9.2 / 5.5.
- Lower than the first version: cape, arm3, hand4 and creeps at the struck place; cape and arm1 in the whole body. In the pictures I judge them to tell more all the same.

## What still falls short
- **It rises once as it sets off aside** (`start:aside`, frames 23 to 36; hips 15.6 %). The first version did not (6.3 %): it hopped at every stride and at the stop instead. I found no setting that takes it away.
- **The hem test has little margin.** With the sides of the hands put right, bossTrails (the hem as it comes round on the spot) stood at 0.958 where 0.95 is allowed. Shifting more weight from side to side (`shift`) brought it to 0.935 in my trial. A change to `shift` or to the engine's feet can tip it.
- arm5, creeps and skirt hardly move at the very place struck (2 to 3 pixels).
- Dead bones stay at 7 % in the wait and are 6 to 8 % in most wounds. In the first version they were 1 % in the three wounds where I compared them (robe, skirt, arm1). I did not look up which bones they are.
- The waiting hands slide 0.17 m in twelve seconds, as in the clips alone.
- The casts use the common beast's stance; I wrote no poses of its own.

## For the engine (not touched)
- The rise on setting off aside: `node tools/motion_strips.mjs <out.png> nyarlathotep_eldritch start:aside --view front --per 14 --measure`.
- Four arms in `rig.arms` (0 to 3, no shoulder bone) made the body vanish in the casts, the posture coming out NaN. I saw it with `blow:nyar_howl`; the cause is not proven. They stand under `limbs` instead, so the file as it is does not show it.
- Upper arms 8 and 9 go 2 to 8 % under the floor in the blows: `node tools/motion_strips.mjs - nyarlathotep_eldritch blow:nyar_maw_burst --pair --measure` gives up_9 7.7 % at frame 43, against 4.9 % for the clip alone. In the heavy wounds it is up to 6.7 %.
- `size` only multiplies, so a bone of size 0 in the clip (`mask`) cannot be brought out by a habit. It cannot hold up its face as it waits.

## Its row for docs/BOSS_MOTION.md
| … unmasked | one stoop for every wound; hoisted over its own hands as it went aside; the arms in the hollow dead | the Pharaoh's courtesies by the wrong hands: pray go on, a crown set straight that is not there, a chin it has not got; blind, it feels its way with its free hands, and listens after it has howled | each place has its answer, and none of them is pain: four empty palms for the robe, the hood set straight like a hat, a curtsey for the skirt, a cut hand put to the hollow as to a mouth, the face held up out of reach |