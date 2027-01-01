# Sentinel Hill (`sentinel_hill`)

Dunwich. Tale: "The Dunwich Horror" (H. P. Lovecraft, written 1928, Weird Tales, April 1929), read whole at hplovecraft.com. Not in the demo.

**The frame.** Metres; the entrance's doorway is (0, 0, 0); x east, z south, y up, as the player's map has the winds (the world's point is `door − (x, z)`, a half turn: the code's own north is +z). The gap in the wall looks south, one goes in northward: x −40 to 40, z −112 to 0.

**More land is needed, as slope only.** A hill of thirty metres on eighty metres of ground is a tower. The rooms below keep to the footprint; the hill they are cut into needs a skirt of 24 m more to the west, east and north (x −64 to 64, z −136 to 0): grass and rock at 25 to 40 degrees from the outer terraces down to the land, nothing on it, nobody's road or place within 60 m of it
(nearest: a stone with papers at (−130, 24), the well-house court at (−128, −160)). Its height by the share of the way out from the middle (0, −62) to the foot: 0 to .35, 30 m, flat as a table; .5, 27; .62, 21; .75, 12; .88, 4.5; 1, 0. South it breaks off: from z −30 to −42 it is a cliff. If the skirt cannot be had, the outer terraces end in crags: worse, and still a hill.

## 1. The tale's words

- “The summits are too rounded and symmetrical to give a sense of comfort and naturalness, and sometimes the sky silhouettes with especial clearness the queer circles of tall stone pillars with which most of them are crowned.”
- “the great rings of rough-hewn stone columns on the hill-tops”; “Deposits of skulls and bones, found within these circles and around the sizeable table-like rock on Sentinel Hill”
- “the top of Sentinel Hill where the old table-like stone stands amidst its tumulus of ancient bones”
- “loud crackings and rumblings from the ground below”; “a Rattling and Rolling, Groaning, Screeching, and Hissing, such as no Things of this Earth cou’d raise up, and which must needs have come from those Caves that only black Magick can discover, and only the Divell unlock”
- “foul odours near the hill-crowning circles of stone pillars, and of rushing airy presences to be heard faintly at certain hours from stated points at the bottom of the great ravines”
- “the crude wooden bridges always seem of dubious safety”; “all the stun walls tumbled every whichway wherever it goes”; “great raound marks bigger raound than a hogshead”
- “At the base of the hill a thirty-foot swath of crushed shrubbery saplings led steeply upward, and the seekers gasped when they saw that even the most perpendicular places did not deflect the inexorable trail. Whatever the horror was, it could scale a sheer stony cliff of almost complete verticality; and as the investigators climbed around to the hill’s summit by safer routes they saw that the trail ended—or rather, reversed—there.”
- “It was here that the Whateleys used to build their hellish fires and chant their hellish rituals by the table-like stone on May-Eve and Hallowmass. Now that very stone formed the centre of a vast space thrashed around by the mountainous horror, whilst upon its slightly concave surface was a thick and foetid deposit of the same tarry stickiness”
- “It was hard going, and Armitage had to be helped more than once.”; “a subordinate peak which overlooked the swath at a point considerably ahead of where the shrubbery was now bending”
- “a metal sprayer of the sort used in combating insects”; “the three figures as standing on the topmost ridge, virtually level with the altar-stone”
- “The whippoorwills were piping wildly, and in a singularly curious irregular rhythm”; “To this day there is something queer and unholy about the growths on and around that fearsome hill.”

## 2. The great shape

One round hill, too round, with a ring of stones on it like a crown, and up its face, from the road to the ring, a strip thirty feet broad where every bush lies pressed flat and pointing upward: over the bank, over the cliff, straight. That is the way it went. One's own way goes round: once about the hill, in and out of it, through its hollow heart twice
(first along the bottom, looking up; then along the gallery, looking down), and comes out over the cliff one stood under.

The numbers: 1 `path`, 2 `terrace`, 3 `hollow`, 4 `circle`, 5 `barrow`, 6 `scarp`, 7 `ledge`, 8 `lookout`, 9 `cleft`, 10 `altar`, 11 `standing`, 12 `climb`, 13 `stones`, 14 `ascent`, 15 `crown`, 16 `sheer`, 17 `summit`. A letter is 1.5 m, a line 3 m in the plans and 1.5 m in the sections.

```

 |                               |
 |                               |
 |                               |
 |                               |
 |                               |
 |                               |
 |                               |
 |                               |
 |                               ||     ||        |
 |               17              ||     ||        |
 _________________________________H===  ||        |
        ------------------        H     ||        |
        |                |        H     ||        |
        |                |        H     ||        |
        |                |        H     ||        |
        |                |        H     ||        |
--------|                |        HH    ||        |
|      ||                |        |H    ||        |
|      ||                |        |H    ||        |
|   10 ||                |        |H    ||        |
________|==           H==|        |H    ||        |
        |             H  |        |H    ||        |
        |             H  |        =H=H  ||        |
        |             H  |        |  H  ||        |
        |             H  |---------------|        | |       |
        |             H  ||             ||        | |       |
        |             H  ||             ||        | |       |
        |        4    H  ||      3   16 ||   2    | |       |
        ______________H____________________________ \\      |
                                                    | \\1   |
                                                    _____\___
```

South is right. And from west to east through the middle:

```

             |                          |
             |                          |
             |                          |
             |                          |
             |                          |
             |                          |
             |                          |
             |                          |
             |                          |
             |            17            |
             ____________________________
                  ------------------|                |
                  |                ||                |
                  |                ||                |
                  |                ||       13       |
                  |                |__________________
                  |                |----------
|         |       |                ||        |
|         |       |                ||        |
|         |       |                ||    11  |
| ======= |       |==       H    ==|__________
|    7    |       |         H      |
____:______       |         H      |
                  |         H      |
         -------- |         H      |
         |      | |         H      |
         |      | |         H      |
         |  5   | |       4 H      |
         ________ __________H_______
```

The lower half (0 to 14; north is up; the way runs sunwise: `terrace`, `hollow`, `circle`'s floor, `barrow`, `scarp`, `ledge`, `lookout`, `cleft`, `circle`'s gallery `=`, `standing`, `climb`; `~` the rent):

```
     #.......#
   #...........#
  #.............#
  #......8......#
  #.............#
  #..++.....+++#         #####         #...#
  ###++++...+++..#     #.......#       #...#
 ////++++#  #.....#   #....10..##      #.#.#
#///////#     #..9..# #........#       #12.#
#///////#       #.....##..++..#        #/++#
#.......#        #..+++===++=====#    #..++.#
#.......#          #+++============# #.......#
#.......# #.....# #=====......======#.........#
#.......#........#=====.........===+++........##
#....7..#....5..++++==.....4.....==+++...11....#
#.......##..++...#=====.........====#.........##
#.......# #/++##  #======....=======#.........#
#.........#///#    #===============# #.......#
#........../6/#      #=+++======##     ##.##
#.........+++/#   #....+++.#
 #........+++/# #.........#
 #.........#   .........#
         ##  #.....3...::::::::#
            #..........::::::::#
            #..........::::16::#
             #...++...#.+++++++##########
           #.....++.....+++++++...........#
         #.................................#
        #.................2..................
        #....................................#
         #...............+++++..............#
         #...............+++++.............#
                #........+++++........#
                #........//1//.......#
                 #......./////......##
                 #........+++.......#
                      ##..+++..##
```

The upper half (22 to 30):

```
                       #####.......#
                      #..............#
                      #................#
                      #..................
                      #..................#
                      #.....++...........#
         #.........#      #/+12#.........#
      #...............#   #////##........#
    #....................####### #.13....##
  #.......................###### #.......##
 #.........................##### #.......##
 #..........................#    #.......##
#...........................#    #.......##
#...........................##   #.......##
#.............17.............#   #.......##
#...........................##   #.......##
#...........................#    #.......#
#...........................#    #.......#
 #.........................#     #.......#
  #.......................#      #..++..##
   #.....................#   ##   ##++/##
     #..............++++..........##///#
        #.........../+++............/14#
          #::::16==...............+++//#
          ######=+++.......15.....+++::#
          ########..................#
          ########..................#
```

**Vast and close.** The terrace under a cliff of twenty-seven metres; the split in the rock, two metres; the heart, 26 m across and 24 high, black; the creep-way into the barrow, on bent knees; the west ledge, with the whole country beneath; a crack; the gallery; a shaped hall; a wet stair; the east shoulder; the crown; the sky.

**Seen from where.** From the gap in the wall: hill, ring, strip. From the heart's floor: a rim of gallery eleven metres up, and pale light at one place on it. From the gallery: the floor, one's own way, the hole in the floor. From the ledge and the look-out: village, river, the round hills one behind another, each with its ring. From the crown: straight down the strip to the terrace, the sign, the gap.

**Three shapes tried.** (a) The hill climbed outside only, by terraces: honest, open, and a staircase; the hill's noises stay noises. (b) The hill entered at the foot and climbed within by one shaft to the altar: then it is another tower, the view and the swath are lost. (c) Round and through: a path that winds, and twice crosses a hollow the hill was always said to have. **Chosen: (c)**: it is the
investigators' own detour ("climbed around … by safer routes"), beside the monster's straight line, and what the parson heard is where he said it was.

## 3. The chambers

All sixteen old ids are kept in their order but for two: `altar` opens off the heart's gallery, `sheer` is the cliff itself. New: `cleft`. `terrace`'s height of 33 m is its north side only (the hill's face); its other sides are banks and boulders 1.1 m high, and so are the outer sides of `ledge`, `lookout`, `stones` and `crown`: open to the land, closed to a fall.

- **`path`** *court; poly, about 30 × 13 (x × z); high 8, roof sky; floor 0; middle (-0.3, -7.8).* Corners (x, z): (-3, -0.5); (3, -0.5); (12, -4); (15, -13.5); (-15, -13.5); (-13, -4). Decks: ramp 6 broad from (0, -5.5) at 0 to (0, -13.5) at +3 (21°): the bank, trodden down by it. The brook: water a foot deep between grass banks: about x -12.9 to -3.4, z -5.1 to -3.9. The brook: water a foot deep, east of the strip; under the strip it runs beneath trodden mud: about x 3.4 to 11.9, z -5.1 to -3.9.
  low meadow by the brook. The wall along the road is down for thirty feet, its stones thrown forward; from there the strip runs over the grass, over the brook (a plank bridge of dubious safety stands beside it, untouched) and up the bank. In the mud round prints, each broader than a hogshead, half filled with water, with lines raying out from the middle. A **martense_degenerate** stoops in the brook with its arms to the elbows in
  it, washing something. Light: moon, west. From the gap: prints, strip, cliff, ring, one over another in one look: the whole place in its first picture.
  *Stands*: `sapling_crushed` at (−2, −4.2): along the strip, every stem pointing up the hill; `sapling_crushed` × 2 at (1.6, −7.6, y 0.8), (−1.4, −11, y 2.06): the same; `bridge_plank_brook` at (4.9, −6): over the brook, beside the strip, untouched: its length north to south; `log_rotten_a` at (−9.4, −6.6): by the brook; `rubble_fieldstone_a` × 4 at (−4.4, −3), (−1.6, −2.4), (3.4, −2.8), (5.4, −3): the wall, thrown forward; `wall_tumbled_a` × 4 at (−6.4, −2.4), (−9.2, −3.2), (6.4, −2.1), (9, −3.2): to both sides of the gap.
  *Foes*: `martense_degenerate` at (8.6, -6, y 0): stoops in the brook, its arms in it to the elbows, washing something.
- **`terrace`** (the sign, `dunwich_sentinel`, "Sentinel Terrace", at the west end, by the bank; rest on the flat stone before it) *court; poly, about 52 × 14 (x × z); high 30, roof sky; floor +3; middle (-0.9, -22.8).* Corners (x, z): (-25, -16); (23, -16); (25, -22); (20, -30); (-20, -30); (-27, -24).
  an old mowing 50 m long under the cliff. Here they stood who would not go up: a brass telescope on three legs, trained up the hill; a wagon with one shaft; a cold fire; hats. The strip crosses it in the middle and stands up on end against the hill. Saplings crushed into the clefts of the cliff mark its way, and something black has run
  down. Nobody. West, where the bank meets the rock: a mouth under a fallen boulder.
  *Stands*: `telescope_tripod` at (6.4, −22): beside the strip, trained on the cliff's brink; `wagon_farm_shaft` at (17, −21): its east end; `firepit_a` at (10.6, −20): cold; `sapling_crushed` × 4 at (−2.4, −18), (2, −21), (−1.6, −24.6), (2.4, −28): along the strip; `rock_granite_erratic_a` at (−15.6, −29): over the mouth in the bank; `rock_granite_cluster_a` × 2 at (−25, −22), (23, −20): its west and east edges; `rubble_fieldstone_a` × 2 at (−12, −17.4), (12, −17.4): on the bank; `wall_tumbled_a` × 2 at (−18, −17), (19, −17.4): along the bank.
  *Finds*: the sign `dunwich_sentinel`, "Sentinel Terrace" (rest) at (-20, -21, y 3): at the west end, a flat stone before it.
- **`hollow`** *cave; cave, about 18 × 20 (x × z); high 3, roof cave +2; floor +3; middle (-11.7, -41.1).* Corners (x, z): (-18, -32); (-9.5, -31.3); (-7.5, -38); (-6.5, -46); (-2.5, -49); (-2, -51.5); (-8, -51.6); (-12, -49); (-17, -43); (-20, -37).
  a wet cave going in crookedly, 2.4 to 9 m broad, 5 at the highest. Rock like cold fat. The floor smokes at three cracks: the trap, kept (gas, and the mind), "The hill breathes something not of earth.", in the narrow place, on a count: the heart's breath. A **martense_degenerate** sits in the widening with its back to one, rocking. Sound: each time before it smokes, a groan a long way in.
  *Foes*: `martense_degenerate` at (-13.6, -40, y 3): sits in the widening with its back to one, rocking.
- **`circle`** (the heart) *cave; round, r 13; high 19, roof cave +5.5; floor +3; middle (0, -66).* Decks: gallery at +14, 4 deep: the gallery; ladder at (1.6, -57.35) from +3 to +14: the notched trunk: it lies on the gallery till it is pushed over the edge. The rent, no bottom found: about x -9.6 to 6.4, z -71.0 to -65.8.
  a cavern nobody shaped, round as the hill is round, 26 m broad and 24.5 high, its wall in horizontal ribs like a throat. Across its floor (+3), from west-north-west to east, a rent sixteen metres long and up to three broad, whose bottom has not been found; one goes along its south side. Out of it, three times in a minute: a rolling of stones a long way down, coming nearer; a groan; then the hiss, and a wind that lifts the hair, and the stench. At +14
  a natural gallery 4 m broad goes all the way round (rail: boulders, knee-high, set there by men; a gap in them at the south, and by the gap a notched pine-trunk lies ready).
  First crossing, on the floor: a **martense_degenerate** lies on its belly at the rent with its head over the edge, listening. Second, on the gallery: a **thousand_young** stands at the south-eastern arc, black on black, and is taken for a pillar of the rock until it lifts a foot. Light: one's own; the cleft's end on the gallery, grey; now and then, from deep in the rent, no light at all but a paleness.
  *Stands*: `ladder_notched` at (0, −54.4), y 14: on the gallery at the gap in the south; `cartridge_box_a` at (8, −66.6): at the east end of the rent.
  *Foes*: `martense_degenerate` at (3, -64.6, y 3): lies on its belly at the rent, its head over the edge, listening. `thousand_young` at (8, -58.4, y 14): stands on the gallery, south-east, black on black, taken for a pillar of the rock till it lifts a foot.
  *Finds*: a box of cartridges at (8, -66.6, y 3): at the east end of the rent, behind the listener.
- **`barrow`** *hall; oval 11 × 9; high 2.6, roof corbel +3; floor +3.4; middle (-21, -66).*
  through a creep-way of three lintels into a beehive of dry stone, 11 by 9 m and 5 high, each ring of slabs a hand's breadth further in than the last, one great flat stone on top: such as stand in these hills, and no one knows whose. Bones in the wall-niches, sorted long ago by kind; and sorted again, lately, by size. Two **martense_degenerates** gnaw at what is newer. Finds: ordinary spoil in a stone box.
  Light: a stub of tallow in a skull-less niche (theirs); a blade of moon from the south creep-way.
  *Stands*: `barrow_mouth` × 2 at (−16, −66), (−22, −62): about its two ways; `stone_box` × 2 at (−17.6, −68), (−18.4, −63.2): against the north wall and by the south way; `bone_mound` at (−21.8, −68.8): by the gnawers, against the north wall; `bones_ribcage_a` × 2 at (−25, −64.4), (−24, −63.2): cattle, by the west wall; `bones_limb_a` × 3 at (−25.9, −66.4), (−16.9, −64.6), (−19.6, −62.6): in the niches, sorted.
  *Foes*: `martense_degenerate` at (-23, -66.4, y 3.4): gnaws, at the edge of the heap. `martense_degenerate` at (-20.4, -66.2, y 3.4): gnaws beside it.
  *Finds*: ordinary spoil at (-18.4, -63.4, y 3.4): in the stone box by the south way.
- **`scarp`** *stair; rect 2.6 × 13; high 11.2, roof night +0.4; floor +3.4; middle (-22, -54).* Decks: flight 2.6 broad from (-22, -59.7) at +3.4 to (-22, -48.5) at +12 (38°); floor at +12 (solid under), x -23.3 to -20.7, z -48.5 to -47.5: the head.
  a stair hacked in the living rock, 2.6 m broad, up eight metres between raw walls, open to the night above its last steps. At its head, to one side, a calf's bones. Nobody. The wind comes down it, clean, after the heart.
  *Stands*: `bones_limb_a` at (−21.2, −48), y 12: at the head, to one side.
- **`ledge`** *court; poly, about 14 × 44 (x × z); high 7, roof sky; floor +12; middle (-33.4, -64.2).* Corners (x, z): (-25, -44); (-25, -52.5); (-29.5, -57); (-30, -84); (-28, -87.6); (-36, -87.6); (-39.4, -78); (-39.4, -58); (-37, -45). Decks: ramp 9 broad from (-34, -80) at +12 to (-34, -85) at +14 (22°): its last metres rise; floor at +14 (solid under), corners (-28, -87.6); (-36, -87.6); (-36.9208, -85); (-29.4444, -85): the north end.
  the west shoulder, 44 m of grass shelf 6 to 9 m broad under a leaning face, twelve metres above the land. Blue-grey growths that are not quite grass. Along its foot a line of small standing stones, some down. Half way a **martense_degenerate**, on watch over the valley, behind the only big boulder. Trap: the boulders, kept, from the slope over the north end, down the length of it; three hollows in the rock wall to stand in. To the left, over the
  boulders: the river, a covered bridge, one lamp in a village, hills.
  *Stands*: `standing_stone_small` × 8 at (−37, −49), (−37.06, −53.2), …, (−37.42, −78.4): in a line along its foot; `growth_bluegrey` × 10 at (−31.4, −58), (−32.1, −60.2), …, (−31.4, −77.8): under the rock wall; `rock_granite_erratic_a` at (−36.4, −63.6): the watcher sits behind it; `rock_granite_ledge_a` × 3 at (−31, −64), (−31, −74), (−28, −52.6): in the leaning face; `rock_granite_cluster_a` × 2 at (−38.8, −62), (−38.8, −72): its outer edge.
  *Foes*: `martense_degenerate` at (-36, -66, y 12): on watch over the valley, behind the only big boulder.
- **`lookout`** (words: THE ROUND HILLS) *court; round, r 9; high 7, roof sky; floor +14; middle (-27, -98).*
  a round bastion of rock at the north-west corner, 18 m across. From here all of them are seen, each as round as this one. In the middle one leaning column, with a scaffold of new poles about it: an Outer One (**mi_go**) works on it with its claws, cutting something loose; a **martense_degenerate** holds the ladder for it. Echo casket (`cache`) in the lee of the column.
  *Stands*: `column_rough_b` at (−27, −98): the leaning one in the middle; `scaffold_poles` at (−27, −98): about it; `standing_stone_small` × 3 at (−33, −94), (−34, −100), (−22, −104); `casket_echo_a` at (−29.8, −101).
  *Foes*: `mi_go` at (-27, -100.4, y 14): at work on the leaning column, cutting something loose. `martense_degenerate` at (-24.4, -97, y 14): holds the ladder for it.
  *Finds*: an Echo casket at (-29.8, -101, y 14): in the lee of the leaning column.
- **`cleft`** *passage; rect 2.6 × 17.5; high 3.4, roof cave +0.6; floor +14; middle (-14.8, -83.5); turn 139.8.*
  a crack 2.6 m broad and 17 long, back into the hill, the stars closing over one. Silent, empty; at its end the wind comes and goes.
- **`altar`** (hidden; insight 8) *cave; round, r 5.2; high 3.5, roof cave +3.5; floor +14; middle (0, -85.5).*
  behind a slab of the gallery's north side: a bubble in the rock ten metres across, right under the table-rock. From a crack in its roof the tarry stuff has come through and hangs, and has made a heap. The Whateleys knew it: soot on the wall as high as a tall man's hand and as high as a much taller one's; pitch-torches in a barrel; a great iron kettle; sacks, with a bone through one; a bench where a book was read. On it the tome,
  *Old Whateley's Ledger*; under it the hoard (1,400). Light: none, till one brings it.
  *Stands*: `altar_rock_a` at (2, −88): a bench, the tome on it; `barrel_oak_a` at (−3, −88): pitch-torches in it; `sacks_a` × 2 at (−4, −85), (−3.6, −83.4); `bones_limb_a` at (−3.4, −84.4): through a sack.
  *Finds*: the tome *Old Whateley's Ledger* at (1.6, -87.6, y 14): on the bench. the hoard, 1,400 Echoes at (2.6, -88, y 14): under the bench.
- **`standing`** *cave; oval 13 × 22; high 5, roof cave +2; floor +14; middle (21.5, -66).*
  here they were made. A hall cut square into the hill, 13 by 22 m: the quarry of the rings. Rough columns five and six metres long lie on their beds with wedges of stone still under them; one lies in the middle of the floor, so that one goes round it; three stand, leaning on the wall; one is half freed from the rock face, and in the face are the empty beds of forty more. Antler picks, hammer-stones, chips to the ankle. Among the three that stand is a fourth: a **thousand_young**,
  in wait. It moves when one has gone by. Light: the stair's end, high on the left.
  *Stands*: `column_on_bed` × 5 at (19, −59.6), (19, −72.4), (24.2, −71.8), (23.8, −59.4), (21.6, −65.4): in two rows, their length north to south; `quarry_face` × 4 at (16.6, −60.2), (16.6, −71.8), (26.8, −61.6), (26.8, −69.6): along the two long walls; `menhir_granite_a` × 3 at (26.9, −65.6), (25, −74), (21.4, −55.8): leaning on the wall, made and not carried.
  *Foes*: `thousand_young` at (24.8, -64.6, y 14): among the three that stand: the fourth; it moves when one has gone by.
- **`climb`** *stair; rect 3 × 13; high 11, roof cave +0.4; floor +14; middle (21.5, -85).* Decks: flight 3 broad from (21.5, -79.5) at +14 to (21.5, -90.5) at +22 (36°); floor at +22 (solid under), x 20 to 23, z -91.5 to -90.5: the head.
  up eight metres in a wet slot, water down the steps, roots through the roof: near the top the first whippoorwill.
- **`stones`** *court; poly, about 25 × 58 (x × z); high 6, roof sky; floor +22; middle (30.4, -84.5).* Corners (x, z): (14, -94); (14, -106); (28, -108); (38, -98); (39.4, -80); (39.4, -64); (37.5, -50.5); (30.5, -50.5); (30.5, -86); (27, -93).
  the north-east and east shoulder, +22, a bent shelf 14 m broad at the corner and 8 along the side, 70 m of it, with a fallen row of columns lying like felled trees, over and under which the way goes. Mist lies in the glen beneath, and something calls from its bottom, not loud. A **mi_go** has settled on the farthest column with its wings half open; a **martense_degenerate** drags a calf's leg along the shelf. Trap: boulders, kept, from the summit's rim, at the
  bend. South end: two columns lean together; from here nothing hunts one.
  *Stands*: `menhir_granite_b` × 4 at (32, −99), (33.6, −90), (36.4, −72), (33, −60): fallen, over and under them; `column_broken_knee` at (35.4, −81): among the fallen; `rock_granite_erratic_a` × 2 at (30, −103.6), (24.6, −97): at the bend; `rock_granite_cluster_a` × 2 at (38, −92), (38.6, −70): its outer edge; `rock_granite_ledge_a` × 2 at (31, −84), (31, −66): at the summit's foot; `growth_bluegrey` × 8 at (34, −54), (36.24, −59), …, (36.2, −89): among the fallen columns; `log_rotten_a` at (31.6, −52.2): drawn aside at the foot.
  *Foes*: `mi_go` at (34.6, -72, y 22): settled on a fallen column, its wings half open. `martense_degenerate` at (26, -101, y 22): drags a calf's leg along the shelf.
- **`ascent`** *stair; rect 3 × 12; high 10, roof night +0.5; floor +22; middle (34, -42.8).* Decks: flight 3 broad from (34, -48) at +22 to (34, -38.4) at +29 (36°); floor at +29 (solid under), x 32.5 to 35.5, z -38.4 to -36.8: the head.
  “hard going”: blocks, roots, a rope left by someone, ten metres up to the crown. No foe, no trap.
  *Stands*: `rope_coil_a` at (35, −37.4), y 29: let down.
- **`crown`** (words: THE CROWN OF THE HILL) *court; poly, about 25 × 14 (x × z); high 6, roof sky; floor +29; middle (18.7, -38.3).* Corners (x, z): (6.3, -32); (31, -32); (31, -42); (24, -46); (14, -45.3); (6.3, -42.1). Decks: flight 3 broad from (11, -42.4) at +29 to (11, -43.9) at +29.7 (25°): two steps of rock up to the ring.
  the “subordinate peak”, +29: a knob of rock level with the ring and twenty steps from it. The three from Arkham stood here: a big-game rifle's case, a page weighted with stones, the sprayer, empty, its nozzle still grey. West: the brink, and all of the strip from above, down to the sign; coils of rope tied round a boulder. North: two pillars taller than the rest, two steps, mist between them. Every bird in the glen begins at once.
  *Stands*: `sprayer_insect` at (20.6, −39): empty; `rifle_case` at (19.4, −40.2): open; `rope_coil_a` at (7.4, −34.6): tied to the boulder; `rock_granite_cluster_a` × 2 at (7.2, −33), (22, −33): at the brink; along the south edge; `growth_bluegrey` × 4 at (9, −32.8), (13.4, −33), (17, −32.8), (27, −33.4): at the brink.
- **`sheer`** *shaft; rect 10 × 9; high 30, roof sky; floor +3; middle (0, -36).* Decks: floor at +11.5 (solid under), x -5 to 5, z -40.5 to -36.5: the first shelf; floor at +20 (solid under), x -5 to 5, z -40.5 to -38.3: the second shelf; floor at +29 (open under), x 2.6 to 5, z -40.5 to -35.8: the brink; ladder at (-2, -36.2) from +3 to +11.5: rope, thrown down from the crown; one faces north on it; ladder at (0, -38) from +11.5 to +20: rope; one faces north on it; ladder at (2.3, -39.4) from +20 to +29: rope; one faces east on it, and steps off on the brink.
  the cliff: the hill's south face where the strip goes over it, ten metres broad, 27 high, with two shelves (+11.5 and +20). Three rope ladders, thrown down from the crown; from the terrace one sees all three hang. Black tar in the cracks, a sapling pressed into the rock like a flower in a book.
  *Stands*: `sapling_crushed` at (3.6, −37.4), y 11.5: pressed into the rock; `sapling_crushed` at (−3.4, −39.4), y 20: the same; `rope_coil_a` at (−3.6, −37.4), y 11.5: on the first shelf.
- **`summit`** *court; oval 40 × 48; high 14, roof sky; floor +30; middle (0, -66).*
  see 6.
  *Stands*: `table_rock` at (0, −84.5): on the axis, outside the ring; `bone_mound` × 3 at (−4.6, −84.8), (4.6, −84.8), (0, −88): about it on three sides; `bones_ribcage_a` at (3.4, −83): on the mound; `pyre_burned` at (−9.5, −80.5): west of the stone; the fire on it; `column_rough_a` × 7 at (6.67, −87.99), (17.22, −76.99), …, (−6.67, −87.99): round the rim; `column_rough_b` × 4 at (12.79, −83.66), (19.43, −68.04), (−16.89, −54.3), (−16.89, −77.7): round the rim, between; `column_broken_knee` at (−2.7, −42.95): where the strip comes up; it lies along the rim.
## 4. The ways

| from | to | at (x, z) | sill | broad × high, head | kind and leaf |
|---|---|---|---|---|---|
| `path` | the open air | (0, -0.4) | 0 | 4 × 3, flat | a gap in a tumbled stone wall, thirty feet of it gone |
| `path` | `terrace` | (0, -14.8) | +3 | 6 × 4, flat | the bank, trodden down |
| `terrace` | `hollow` | (-14, -30.8) | +3 | 3 × 3, broken | a mouth in the hill under a fallen boulder |
| `terrace` | `sheer` | (0, -30.7) | +3 | 9.6 × 29, flat | no wall at all: the swath's cliff, seen from the terrace to its brink |
| `hollow` | `circle` | (-4.4, -52.4) | +3 | 2.2 × 2.6, broken | a split between two rocks |
| `circle` | `barrow` | (-14.2, -66) | +3.4 | 1.4 × 2.2, slab | a low lintelled creep-way |
| `barrow` | `scarp` | (-22, -60.9) | +3.4 | 1.4 × 2.2, slab | the same, on the south |
| `scarp` | `ledge` | (-24.2, -49) | +12 | 2 × 2.6, broken | out into the wind |
| `ledge` | `lookout` | (-31, -88.2) | +14 | 5 × 4, flat | between two boulders |
| `lookout` | `cleft` | (-20.8, -90.8) | +14 | 2 × 2.8, broken | a crack that goes in |
| `cleft` | `circle` | (-8.9, -76) | +14 | 2 × 2.8, broken | on to the gallery |
| `circle` | `altar` | (0, -79.6) | +14 | 1.2 × 2.2, broken | hidden (insight 8); a slab like the wall |
| `circle` | `standing` | (14, -66) | +14 | 3 × 3.4, trapezoid | squared by hands |
| `standing` | `climb` | (21.5, -77.8) | +14 | 2 × 2.6, slab | open |
| `climb` | `stones` | (21.5, -92.3) | +22 | 2 × 2.8, broken | out again |
| `stones` | `ascent` | (34, -49.7) | +22 | 2.4 × 3, flat | between two leaning columns |
| `ascent` | `crown` | (31.7, -38) | +29 | 2 × 3, flat | open |
| `crown` | `sheer` | (5.6, -37) | +29 | 2 × 3, flat | shortcut; the ropes lie coiled here, tied to a boulder: thrown down from above |
| `crown` | `summit` | (11, -45.2) | +29.7 | 3 × 5, flat | the mist; between the two southern pillars of the ring |

## 5. The walk

1. The gap, and the whole of it in one picture. The bank; the sign; the telescope: look through it and it is trained on the brink.
2. The mouth in the west. A breath, a groan, a breath. Then the first hall, bigger than the hill should hold, crossed on its floor beside the rent, with somebody listening at it.
3. On bent knees among the sorted bones. The stair; wind; and the country lies there. The long ledge, with stones coming down it.
4. The look-out, and the round hills. The crack back in: and one stands in the first hall again, eleven metres higher, and looks down on where one went. The trunk by the gap: push it, and it falls and stands: the first way back (terrace to gallery in forty metres).
5. The quarry. One of these is not a stone. Up the wet slot to the birds.
6. The east shoulder over the glen. The rocks. The crown: ropes over the brink: the second way back. One sees one's own footprints on the terrace.
7. Between two pillars.

From the gap to the ring 317 m on foot by the main way (the trunk still up), some 400 with the side ways, and 30 up: nine to eleven minutes the first time. Once the trunk is down, 219 m. By the ropes: 27 m of ladder, 40 m of floor, forty seconds. **Side ways**: the hidden bubble; the look-out's far side with the casket; the rent's end behind the listener (cartridges, `box`). **Rest**: on the terrace, where it is today.

## 6. The fight

`summit`: a bald oval 40 by 48 m, +30, under the open sky; round its edge eleven rough-hewn columns 5 to 7 m high and the stump of a twelfth, broken off at the knee; where the strip comes up two more are gone, outward, and between their feet a kerb of tumbled boulders 1.1 m high: nobody falls from here, and nobody who is pushed.
- **Ring**: r 17.5, its middle (0, −61.5). Today's is 23. The horror is nine metres high and as broad as a barn; its furrow runs 13 m, its cry reaches 14, its charge 7. It needs room as no other here does, and the hill's top is all the room there is.
- **Floor**: turf thrashed to mud and stone, beaten flat outward from the middle in one great swirl: where it lay. No disc. Its unseen feet are to be read in this ground: the round prints come one after another, and the grass goes down.
- **The altar**: at the north end, on the axis, outside the ring (0, −84.5): the table-like rock, five metres long, slightly hollow on top, black and sticky, amid its mound of old bones, among which cattle are new. (In the tale the stone is the middle of the trampled space. A rock of that size in the ring's middle would be the fight's one unfair thing: so the trampled space lies before it.)
- **The fires**: west of the stone the Whateleys' pyre, burned down to a bank of embers a metre high, one end still flaming: red, low, from the side; it draws every column's shadow across the ring like the spokes of a wheel, and the unseen thing is seen where the shadows bend over nothing. The one beam: the moon, on the stone and the space before it. When the horror takes shape it stands between the two lights.
- **Above and behind**: sky; the far rings on the far hills; the birds, which keep time with it. When it falls, lightning strikes the stone (`end`), and after it no bird is heard.
- One way in, from the south-east, with its mist. The brink of the cliff is behind the kerb at the south: the strip comes up through it, where two columns are missing: there one sees what one fought, by where it came in.

## 7. The outside

From a hundred metres: a dome with a ring on it, against the sky; down its front a pale straight scar; above all this no tree. Smoke, thin, from the top. The hill is land: turf and ledges, its cliff grey, its shoulders cut by two level lines (the west shelf low, the east shelf high). Nothing built is seen but the stones. From the ledges one sees out for as far as the land is drawn: here the author's land is the wall-paper of the place, and must stand up to it.

## 8. Kept

The name; all sixteen room ids; the entrance; the sign `dunwich_sentinel`, "Sentinel Terrace", on the terrace; the words THE ROUND HILLS and THE CROWN OF THE HILL, at the look-out and the crown; the tome and the hoard in `altar`, hidden at insight 8; the traps: boulders on `ledge` and `stones`, the hill's breath in `hollow`, with its sentence; the shortcut `sheer` to `terrace` (the ropes are let down at the top); the boss, unseen at first, on the
open top; "Sentinel Hill's to the east. Listen for the whippoorwills." and "It went up Sentinel Hill last night."; sounds `hill`, `crown`, `cracking`, `passing`, `dunwich_horror/*`, `whippoorwills`.

## 9. Invented, fitting

- The heart of the hill, on the parson's word (“those Caves”). Its noises are the true ones of Moodus, Connecticut, that Hoadley's sermon was written after: air and stone under Cave Hill, reported since the 1700s.
- The barrow: the stone chambers of New England hills; the one at Upton, Massachusetts, has such a creep-way and beehive (a passage 4 m long, a dome 3.5 m high). Bigger here.
- The quarry of the columns: every ring was quarried somewhere; the beds with half-freed stones are Easter Island's and Brittany's.
- The hidden bubble under the stone; the scaffold; the ropes; the notched trunk (the oldest ladder of all). What the watchers left on the terrace, and the three on the crown, is the tale's; that it lies there still is ours.

## 10. Surfaces

Outside: sour thin turf, blue-grey at the top; grey gneiss in ledges, lichened; the strip: crushed alder and birch, mud, tar. Cave and heart: dark gneiss, wet, ribbed. Barrow: dry-laid flat schist. Scarp, climb, ascent: raw rock, tool-marked, water-stained. Quarry: pale fresh-broken gneiss, chips. The columns: the same, weathered to pewter, one face hammered flat.

## 11. Sounds, and words

As today. Wanted: the hill's breath in its three parts (roll, groan, hiss), placed in the rent and heard through every opening of the hill at the same moment, so that on the ledge one hears it behind the rock; ropes against stone. Words: the two that are there.
