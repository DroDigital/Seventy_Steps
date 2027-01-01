# azathoth (src/data/motion/bosses/azathoth.ts): done. 15 of its tests pass and the typecheck is clean (bossFeet, bossHands, bossGround and bossTrails have nothing on him and are skipped)

## What was wrong
- stand: a pile on which five ropes waved a little, the pile itself as still as a rock: no sign of the piping he is lulled by.
- arrive: dead for its first 48 frames, and never more than the wait after that. phase@3: a statue from 20 to 84.
- All blows: only ropes and blisters moved. dirge, drumbeat, seethe, miasma, crescendo could not be told from the wait.
- Wounds: the whole body moved 1 to 7 of the game's pixels, the same small quiver wherever he was struck. The mouths (1.6 to 2.1) and ropes (1.1) not at all.
- Front mouth: in miasma, maelstrom, phase@1 (97-104) and phase@2 (30-45) the clip drops its jaw so far that the white blister behind it fills the throat.

## What he does now
- Waits: what is heaped on him lolls from side to side twice in 8 s, sinks at the end of each way, and the standing ropes flop over after it (three times from @2, five at @3: "too fast"). Habits: a blister swells and breaks, the front mouth chews, its neighbours chew, a rope gropes up and falls, the heap slides too far and is hauled up.
- Speaks: four mouths work, no two together.
- Blows: rays wring the heap round with them and it is dragged back; dirges: he sinks under the note and is wrung up out of it; dance: he rolls round on himself; drumbeat: thrown up at the first beat to one side and at the last to the other (the one in the middle is hushed, the blow goes off there); miasma: fills, then sinks on himself; rift_tentacles: dragged down after his ropes; cascade: heaved over at each swell; maelstrom: dragged round into his own middle; crescendo: thrown up higher each time.
- Acts: the heap moves and rolls over as he arrives; phase@1 he turns over in the dark and is driven nearer by three drums; phase@2 strains, then is wrung open; phase@3 hangs where he was left, then begins again too fast; death: breathes in, rolls over, what stood falls and lies.
- Struck, each its own: bulk (pressed in, then the lobes of that side heave up and boil over), rim (pressed flat, drawn in; every mouth feels for it, the heap pours down over the place), crown (knocked over as a sleeper's head, hangs, lolls back past), blister (breaks at once, is long in rising, its contents go to the others), rope (the others lash about for it, nowhere near), each of the 8 mouths (shuts on what cut it and chews, its neighbours open).

## This turn (over what the helper left)
- Drumbeat could hardly be seen: 1.6 times, the two beats that are seen now to opposite sides, and less height (1.6 times the height made slabs of his lobes at 71, since the sizes of bones in a chain multiply).
- Wounds began late: a quick press of the struck side first (rim, bulk), the blister breaks by about frame 12 where it took some 45, the crown goes over sooner, dent .05 to .08.
- The blister in the throat of the front mouth in phase@1 and phase@2: gone in phase@2, in phase@1 a thin pale edge is left at 104.

## Thrown away
- clears() at full strength in the phases: it shut the mouth that is to gape. Half of it is used.
- The death rolled the other way: 12.9 % under the floor against 7.7.

## Numbers (clips alone -> now; goes %, sharpest jerk)
stand 5.7 -> 15.2 (2 -> 1) | @3 7.5 -> 13.4 (3, 3) | speak 7.8 -> 15.3 (18, 17) | arrive 5.4 -> 16.1 (2, 2) | phase@1 9.6 -> 20.4 (20, 16) | phase@2 8.3 -> 14.0 (8, 5) | phase@3 9.2 -> 17.0 (30, 24), still 23 % -> 0 | death 23.2 -> 25.7 (162, 61)
blind_rays 10.7 -> 15.5 (59, 24) | rift_tentacles 16.9 -> 21.9 (95, 44) | dirge 5.5 -> 13.7 (10, 13) | dirge_2 4.7 -> 9.3 | dirge_3 8.1 -> 14.7 | dance 7.5 -> 13.1 | drumbeat 5.2 -> about 12 (18, 23) | seethe 5.5 -> 9.4 | miasma 5.6 -> 12.5 (8, 4) | chaos_rays 11.2 -> 16.7 (48, 25) | cascade 7.9 -> 14.4 | maelstrom 12.6 -> 15.8 (86, 42) | burst 12.0 -> 15.1 (128, 66) | crescendo 6.1 -> 13.3 (14, 16)
Dead bones: 1 % in the clips alone, 6 % with the life on, before this tuning as after it (I did not look into which those are).
Wounds, pixels (first sketch -> now), struck place soon / whole body at most: bulk 3.0 / 3.7 -> 4.5 / 14.2; rim 4.0 / 3.2 -> 7.1 / 21.3; crown 9.9 / 4.8 -> 23.4 / 34.5; blister 13.6 / 6.4 -> 29.4 / 18.4; rope 13.0 / 1.1 -> 23.6 / 12.9; mouth_0 4.8 / 2.1 -> 5.9 / 8.7; mouth_1 4.1 / 1.8 -> 5.2 / 9.9; mouth_2 24.4 / 1.7 -> 22.4 / 13.3; mouth_7 13.4 / 1.6 -> 28.9 / 9.1; crown from behind 26.5 / 7.1 -> 69.6 / 37.0; blister from behind 16.3 / 4.3 -> 21.8 / 8.6

## What falls short
- The bulk itself shows its blow at 4.5 pixels in the first frames, under the 5 asked for: he is 30 m, and that dent is a metre or so.
- The clip's own first jolt of a rope's tip remains (maelstrom 42 at 50, burst 66 at 14, rift_tentacles 44 at 157, death 61 at 32): each about half of what the clip has, or less, and in or by the blow's own frames.
- phase@2: where the heap is wrung open its skin is drawn in strands. That is in the clip.
- rift_tentacles: ropes 16 % under the floor: they go down through it on purpose. crescendo: the blister dome_3 4.6 % under it at frame 9 (the clip 1.0), low on him, which I did not notice in the films.

## Engine
- The flat slabs of skin at his rim as he turns (turn:own, 7 to 50) and after a step aside (dodge, 8 to 25: lobes stand up as boards). `node tools/motion_strips.mjs out.png azathoth dodge turn:own --view near,front --size 260 --per 9`. His data says `mobile: false`, so the step aside is a matter for the film only, as far as I can see (not run in the game).

## Row for docs/BOSS_MOTION.md
| Azathoth | a pile with waving ropes on it, and one quiver wherever it was struck | lolls to the pipes like the head of a sleeper, over and heaved up again, faster from phase to phase; blisters swell and break, mouths chew on nothing | the bulk goes in and boils over; at the rim every mouth feels for the place; the crown is knocked over and lolls back; a blister breaks and is long in rising; a mouth shuts on the blade and chews; the ropes lash about for it, nowhere near |

## Films (/tmp/claude-0/s/943920240105/scratchpad/film/azathoth/)
final_life.png, final_acts.png, final_blows.png, final_blows_2.png, final_wounds.png (that one against the first sketch, `--was`, not `--pair`)
