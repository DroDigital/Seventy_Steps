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

z from -92 (left) to 1; one sign 1.5 m, one line 3.0 m
```
44  ---------------------------------
41  |                               |
38  |                               |
35  |            summit             |
32  |                               |-----------------
29  =================================|     ||        |
26         -------------------       |     ||        |
23         |                 |       |     ||        |
20  -------|                 |       |     ||        |
17  |altar||                 |       |sheer||terrace |
14  =======|circle: the heart|       |     ||        |
11         |                 |       |     ||        |
 8         |                 |-------|-----||        | ----------
 5         |                 ||  hollow    ||        | |        |
 2         =========================================== | path   |
-1                                                     ==========
```

South is right. And from west to east through the middle:

x from -41 (left) to 41; one sign 1.5 m, one line 3.0 m
```
44              ----------------------------
41              |                          |
38              |                          |
35              |         summit           |
32              |                          |
29              ============================-------------
26                   ------------------|    stones      |
23                   |                |==================
20  ----------       |                | ---------
17  |        |       |                | |standin|
14  | ledge  |       |    circle      | =========
11  ==========       |                |
 8          barrow-- |                |
 5          ======== |                |
 2                   ==================
```

The lower half (0 to 14; the way runs sunwise: `terrace`, `hollow`, `circle`'s floor, `barrow`, `sca` the stair, `ledge`, `lookout`, `cleft`, `circle`'s gallery, `standing`, `cli` the next stair):

x -41 (left) to 30 (right), z -110 (top, north) to 2; one sign is 1.5 m across, one line 3.0 m
```
     #######
   ##.......#
  #..lookout.#
  #..........#
   ##.......#
     #######+#           ##             ##
  ###+##     ##        ##..##           ##
  #..#        cleft    #.alt##         cli
 #...#          ###     ####            ##
#....#            ##    ##+##           +.
#....#              +###.....###      #####
#....#             #............##   #.....#
#....#    #####   #...............#  #......#
#....#   #barro#+ #....circle.....#+#standi.#
#ledge#  ######   #...............# #.......#
#.....#    +      ##.............#   #.....#
#.....#    #        ##........###     #####
#......#  sca         ########
 #......## #         ##+#
 #.......#+#      ###.##
  ########      ##...#
               hollow#
              #.....#  #######
             #......#  #shee.#
              ######   #######
                +         +
           ##############################
         ##..............................#
         #............terrace.............#
         #################################
                          +
                ####################
                 #................#
                 ##.....path.....##
                   ##############
                        ..+.
```

The upper half (22 to 30):

x -22 (left) to 41 (right), z -111 (top, north) to -28; one sign is 1.5 m across, one line 3.0 m
```
                         ########
                       ##........##
                       #...........##
                       #.............##
                       #########......#
                                #.....#
         #########               #....#
      ###.........###             #...#
    ##...............##           #...#
  ##...................#          #....#
 #......................#         #....#
 #.......................#        #....#
#........................#        #sto.#
#.........................#       #....#
#.........summit..........#       #....#
#........................#        #...#
 #.......................#        #...#
 #......................#         #...#
  ##...................#          #####
    ##...............##             +
      ###.........##+              ##
         #########  ############   asc
          ....... ##............## ##
          #######+#....crown.....#+##
          #shee## ################
          .......
```

**Vast and close.** The terrace under a cliff of twenty-seven metres; the split in the rock, two metres; the heart, 26 m across and 24 high, black; the creep-way into the barrow, on bent knees; the west ledge, with the whole country beneath; a crack; the gallery; a shaped hall; a wet stair; the east shoulder; the crown; the sky.

**Seen from where.** From the gap in the wall: hill, ring, strip. From the heart's floor: a rim of gallery eleven metres up, and pale light at one place on it. From the gallery: the floor, one's own way, the hole in the floor. From the ledge and the look-out: village, river, the round hills one behind another, each with its ring. From the crown: straight down the strip to the terrace, the sign, the gap.

**Three shapes tried.** (a) The hill climbed outside only, by terraces: honest, open, and a staircase; the hill's noises stay noises. (b) The hill entered at the foot and climbed within by one shaft to the altar: then it is another tower, the view and the swath are lost. (c) Round and through: a path that winds, and twice crosses a hollow the hill was always said to have. **Chosen: (c)**: it is the
investigators' own detour ("climbed around … by safer routes"), beside the monster's straight line, and what the parson heard is where he said it was.

## 3. The chambers

| id | kind | outline (m) | middle (x, z) | turn | floor | springs | top | foes |
|---|---|---|---|---|---|---|---|---|
| `path` | court | poly −3,−0.5 3,−0.5 12,−4 15,−13.5 −15,−13.5 −13,−4 | | 0 | 0 | 8 | 8 | 1 |
| `terrace` | court | poly −25,−16 23,−16 25,−22 20,−30 −20,−30 −27,−24 | | 0 | 3 | 33 | 33 | 0 |
| `hollow` | cave | cave −18,−32 −9.5,−31.3 −7.5,−38 −6.5,−46 −2.5,−49 −2,−51.5 −8,−51.6 −12,−49 −17,−43 −20,−37 | | 0 | 3 | 6 | 8 | 1 |
| `circle` | cave | round 13 | 0, −66 | 0 | 3 | 22 | 27.5 | 2 |
| `barrow` | hall | oval 11 × 9 | −21, −66 | 0 | 4 | 6 | 9 | 2 |
| `scarp` | stair | rect 2.6 × 13 | −22, −54 | 0 | 4 | 14.6 | 15 | 0 |
| `ledge` | court | poly −25,−44 −25,−52.5 −29.5,−57 −30,−84 −28,−87.6 −36,−87.6 −39.4,−78 −39.4,−58 −37,−45 | | 0 | 12 | 19 | 19 | 1 |
| `lookout` | court | round 9 | −27, −98 | 0 | 14 | 21 | 21 | 2 |
| `cleft` | passage | rect 2.6 × 17.5 | −14.8, −83.5 | 139.8 | 14 | 17.4 | 18 | 0 |
| `altar` | cave | round 5.2 | 0, −85.5 | 0 | 14 | 17.5 | 21 | 0 |
| `standing` | cave | oval 13 × 22 | 21.5, −66 | 0 | 14 | 19 | 21 | 1 |
| `climb` | stair | rect 3 × 13 | 21.5, −85 | 0 | 14 | 25 | 25.4 | 0 |
| `stones` | court | poly 14,−94 14,−106 28,−108 38,−98 39.4,−80 39.4,−64 37.5,−50.5 30.5,−50.5 30.5,−86 27,−93 | | 0 | 22 | 28 | 28 | 2 |
| `ascent` | stair | rect 3 × 12 | 34, −42.8 | 0 | 22 | 32 | 32.5 | 0 |
| `crown` | court | poly 6.3,−32 31,−32 31,−42 24,−46 14,−45.3 6.3,−42.1 | | 0 | 29 | 35 | 35 | 0 |
| `sheer` | shaft | rect 10 × 9 | 0, −36 | 0 | 3 | 33 | 33 | 0 |
| `summit` | court | oval 40 × 48 | 0, −66 | 0 | 30 | 44 | 44 | 0 |

All sixteen old ids are kept in their order but for two: `altar` opens off the heart's gallery, `sheer` is the cliff itself. New: `cleft`. `terrace`'s height of 33 m is its north side only (the hill's face); its other sides are banks and boulders 1.1 m high, and so are the outer sides of `ledge`, `lookout`, `stones` and `crown`: open to the land, closed to a fall.

- **`path`**: low meadow by the brook. The wall along the road is down for thirty feet, its stones thrown forward; from there the strip runs over the grass, over the brook (a plank bridge of dubious safety stands beside it, untouched) and up the bank. In the mud round prints, each broader than a hogshead, half filled with water, with lines raying out from the middle. A **martense_degenerate** stoops in the brook with its arms to the elbows in
  it, washing something. Light: moon, west. From the gap: prints, strip, cliff, ring, one over another in one look: the whole place in its first picture.
- **`terrace`** (the sign, `dunwich_sentinel`, "Sentinel Terrace", at the west end, by the bank; rest on the flat stone before it): an old mowing 50 m long under the cliff. Here they stood who would not go up: a brass telescope on three legs, trained up the hill; a wagon with one shaft; a cold fire; hats. The strip crosses it in the middle and stands up on end against the hill. Saplings crushed into the clefts of the cliff mark its way, and something black has run
  down. Nobody. West, where the bank meets the rock: a mouth under a fallen boulder.
- **`hollow`**: a wet cave going in crookedly, 2.4 to 9 m broad, 5 at the highest. Rock like cold fat. The floor smokes at three cracks: the trap, kept (gas, and the mind), "The hill breathes something not of earth.", in the narrow place, on a count: the heart's breath. A **martense_degenerate** sits in the widening with its back to one, rocking. Sound: each time before it smokes, a groan a long way in.
- **`circle`** (the heart): a cavern nobody shaped, round as the hill is round, 26 m broad and 24.5 high, its wall in horizontal ribs like a throat. Across its floor (+3), from west-north-west to east, a rent sixteen metres long and up to three broad, whose bottom has not been found; one goes along its south side. Out of it, three times in a minute: a rolling of stones a long way down, coming nearer; a groan; then the hiss, and a wind that lifts the hair, and the stench. At +14
  a natural gallery 4 m broad goes all the way round (rail: boulders, knee-high, set there by men; a gap in them at the south, and by the gap a notched pine-trunk lies ready).
  First crossing, on the floor: a **martense_degenerate** lies on its belly at the rent with its head over the edge, listening. Second, on the gallery: a **thousand_young** stands at the eastern arc, black on black, and is taken for a pillar of the rock until it lifts a foot. Light: one's own; the cleft's end on the gallery, grey; now and then, from deep in the rent, no light at all but a paleness.
- **`barrow`**: through a creep-way of three lintels into a beehive of dry stone, 11 by 9 m and 5 high, each ring of slabs a hand's breadth further in than the last, one great flat stone on top: such as stand in these hills, and no one knows whose. Bones in the wall-niches, sorted long ago by kind; and sorted again, lately, by size. Two **martense_degenerates** gnaw at what is newer. Finds: ordinary spoil in a stone box.
  Light: a stub of tallow in a skull-less niche (theirs); a blade of moon from the south creep-way.
- **`scarp`**: a stair hacked in the living rock, 2.6 m broad, up eight metres between raw walls, open to the night above its last steps. Cattle bones on the treads. Nobody. The wind comes down it, clean, after the heart.
- **`ledge`**: the west shoulder, 44 m of grass shelf 6 to 9 m broad under a leaning face, twelve metres above the land. Blue-grey growths that are not quite grass. Along its foot a line of small standing stones, some down. Half way a **martense_degenerate**, on watch over the valley, behind the only big boulder. Trap: the boulders, kept, from the slope over the north end, down the length of it; three hollows in the rock wall to stand in. To the left, over the
  boulders: the river, a covered bridge, one lamp in a village, hills.
- **`lookout`** (words: THE ROUND HILLS): a round bastion of rock at the north-west corner, 18 m across. From here all of them are seen, each as round as this one. In the middle one leaning column, with a scaffold of new poles about it: an Outer One (**mi_go**) works on it with its claws, cutting something loose; a **martense_degenerate** holds the ladder for it. Echo casket (`cache`) in the lee of the column.
- **`cleft`**: a crack 2.6 m broad and 17 long, back into the hill, the stars closing over one. Silent, empty; at its end the wind comes and goes.
- **`altar`** (hidden; insight 8): behind a slab of the gallery's north side: a bubble in the rock ten metres across, right under the table-rock. From a crack in its roof the tarry stuff has come through and hangs, and has made a heap. The Whateleys knew it: soot on the wall as high as a tall man's hand and as high as a much taller one's; pitch-torches in a barrel; a great iron kettle; sacks, with a bone through one; a bench where a book was read. On it the tome,
  *Old Whateley's Ledger*; under it the hoard (1,400). Light: none, till one brings it.
- **`standing`**: here they were made. A hall cut square into the hill, 13 by 22 m: the quarry of the rings. Rough columns five and six metres long lie on their beds with wedges of stone still under them; three stand, leaning on the wall; one is half freed from the rock face, and in the face are the empty beds of forty more. Antler picks, hammer-stones, chips to the ankle. Among the three that stand is a fourth: a **thousand_young**,
  in wait. It moves when one has gone by. Light: the stair's end, high on the left.
- **`climb`**: up eight metres in a wet slot, water down the steps, roots through the roof: near the top the first whippoorwill.
- **`stones`**: the north-east and east shoulder, +22, a bent shelf 14 m broad at the corner and 8 along the side, 70 m of it, with a fallen row of columns lying like felled trees, over and under which the way goes. Mist lies in the glen beneath, and something calls from its bottom, not loud. A **mi_go** has settled on the farthest column with its wings half open; a **martense_degenerate** drags a calf's leg along the shelf. Trap: boulders, kept, from the summit's rim, at the
  bend. South end: two columns lean together; from here nothing hunts one.
- **`ascent`**: “hard going”: blocks, roots, a rope left by someone, ten metres up to the crown. No foe, no trap.
- **`crown`** (words: THE CROWN OF THE HILL): the “subordinate peak”, +29: a knob of rock level with the ring and twenty steps from it. The three from Arkham stood here: a big-game rifle's case, a page weighted with stones, the sprayer, empty, its nozzle still grey. West: the brink, and all of the strip from above, down to the sign; coils of rope tied round a boulder. North: two pillars taller than the rest, two steps, mist between them. Every bird in the glen begins at once.
- **`sheer`**: the cliff: the hill's south face where the strip goes over it, ten metres broad, 27 high, with two shelves (+11.5 and +20). Three rope ladders, thrown down from the crown; from the terrace one sees all three hang. Black tar in the cracks, a sapling pressed into the rock like a flower in a book.
- **`summit`**: see 6.

## 4. The ways

| from | to | at (x, z) | sill | wide × high | state | what it is |
|---|---|---|---|---|---|---|
| `path` | the open air | 0, −0.4 | 0 | 4 × 3 | open | a gap in a tumbled stone wall, thirty feet of it gone |
| `path` | `terrace` | 0, −14.8 | 3 | 6 × 4 | open | the bank, trodden down |
| `terrace` | `hollow` | −14, −30.8 | 3 | 3 × 3, broken | open | a mouth in the hill under a fallen boulder |
| `terrace` | `sheer` | 0, −30.7 | 3 | 9.6 × 29 | open | no wall at all: the swath's cliff, seen from the terrace to its brink |
| `hollow` | `circle` | −4.4, −52.4 | 3 | 2.2 × 2.6, broken | open | a split between two rocks |
| `circle` | `barrow` | −14.2, −66 | 4 | 1.4 × 2.2, slab | open | a low lintelled creep-way |
| `barrow` | `scarp` | −22, −60.9 | 4 | 1.4 × 2.2, slab | open | the same, on the south |
| `scarp` | `ledge` | −24.2, −49 | 12 | 2 × 2.6, broken | open | out into the wind |
| `ledge` | `lookout` | −31, −88.2 | 14 | 5 × 4 | open | between two boulders |
| `lookout` | `cleft` | −20.8, −90.8 | 14 | 2 × 2.8, broken | open | a crack that goes in |
| `cleft` | `circle` | −8.9, −76 | 14 | 2 × 2.8, broken | open | on to the gallery |
| `circle` | `altar` | 0, −79.6 | 14 | 1.2 × 2.2, broken | hidden (insight 8) | a slab like the wall |
| `circle` | `standing` | 14, −66 | 14 | 3 × 3.4, trapezoid | open | squared by hands |
| `standing` | `climb` | 21.5, −77.8 | 14 | 2 × 2.6, slab | open | |
| `climb` | `stones` | 21.5, −92.3 | 22 | 2 × 2.8, broken | open | out again |
| `stones` | `ascent` | 34, −49.7 | 22 | 2.4 × 3 | open | between two leaning columns |
| `ascent` | `crown` | 31.7, −38 | 29 | 2 × 3 | open | |
| `crown` | `sheer` | 5.6, −37 | 29 | 2 × 3 | shortcut | the ropes lie coiled here, tied to a boulder: thrown down from above |
| `crown` | `summit` | 11, −45.2 | 29.7 | 3 × 5 | open, the mist | between the two southern pillars of the ring |

| chamber | climb | from | to | run (m) | what |
|---|---|---|---|---|---|
| `path` | ramp | 0 | 3 | 8 | the trodden bank, 6 m broad |
| `hollow` | floor | 3 | 3 | 0 | level, wet |
| `circle` | ladder | 3 | 14 | | a notched pine-trunk 11.5 m long: it lies on the gallery and is pushed down from there |
| `scarp` | flight | 4 | 12 | 11 | steps hacked in living rock |
| `ledge` | ramp | 12 | 14 | 5 | its last metres, at the north end |
| `climb` | flight | 14 | 22 | 11 | worn, wet |
| `ascent` | flight | 22 | 29 | 10 | "hard going": blocks and roots |
| `crown` | flight | 29 | 29.7 | 1.5 | two rock steps up into the ring |
| `sheer` | rope ladder | 3 | 11.5 | | to a first shelf, 1.6 m deep |
| `sheer` | rope ladder | 11.5 | 20 | | to a second |
| `sheer` | rope ladder | 20 | 29 | | to the brink |

## 5. The walk

1. The gap, and the whole of it in one picture. The bank; the sign; the telescope: look through it and it is trained on the brink.
2. The mouth in the west. A breath, a groan, a breath. Then the first hall, bigger than the hill should hold, crossed on its floor beside the rent, with somebody listening at it.
3. On bent knees among the sorted bones. The stair; wind; and the country lies there. The long ledge, with stones coming down it.
4. The look-out, and the round hills. The crack back in: and one stands in the first hall again, eleven metres higher, and looks down on where one went. The trunk by the gap: push it, and it falls and stands: the first way back (terrace to gallery in forty metres).
5. The quarry. One of these is not a stone. Up the wet slot to the birds.
6. The east shoulder over the glen. The rocks. The crown: ropes over the brink: the second way back. One sees one's own footprints on the terrace.
7. Between two pillars.

About 400 m on foot and 30 up: nine to eleven minutes the first time. By the ropes: 27 m of ladder, 40 m of floor, forty seconds. **Side ways**: the hidden bubble; the look-out's far side with the casket; the rent's end behind the listener (cartridges, `box`). **Rest**: on the terrace, where it is today.

## 6. The fight

`summit`: a bald oval 40 by 48 m, +30, under the open sky; round its edge fourteen rough-hewn columns 4.5 to 7 m high, of which two are down outward and one is broken off at the knee, and between their feet a kerb of tumbled boulders 1.1 m high: nobody falls from here, and nobody who is pushed.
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
