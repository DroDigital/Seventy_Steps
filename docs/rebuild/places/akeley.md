# The Akeley Farmhouse (`akeley`)

Vermont. Tale: "The Whisperer in Darkness" (H. P. Lovecraft, written 1930, Weird Tales, August 1931), read whole at hplovecraft.com. Not in the demo.

**The frame.** Metres; the entrance's doorway is (0, 0, 0); x east, z south, y up, as the player's map has the winds (the world's point is `door − (x, z)`, a half turn: the code's own north is +z). The gap in the lawn's stones looks south, one goes in northward.

**The footprint.** Today's ground runs z −80 to 64 with the door in its middle. The south half is not needed: nothing here lies south of z 0. On the land only the farm stands: x −50 to 22, z −62 to 0. What is further north (z −62 to −154) is all under the hill that rises there (the land is +3 m at z −96, +11 at −112, +18 to 22 at −128, +28 at −144) and breaks its surface at one place: the hangar's mouth. Under the land the plan reaches z −154,
42 m beyond the footprint: the realm's border is 192 m from it. It needs that hill where it is: nobody may flatten or move it.

## 1. The tale's words

- “a white, two-and-a-half-story house of unusual size and elegance for the region, with a congeries of contiguous or arcade-linked barns, sheds, and windmill behind and to the right”; “a well-kept lawn which stretched to the road and flaunted a border of whitewashed stones”; “a tastefully carved Georgian doorway”
- “For some distance back of the house a level stretch of marshy and sparsely wooded land extended, beyond which soared a steep, thickly forested hillside ending in a jagged leafy crest.”
- “the living fungi from Yuggoth”; “at least three marks which stood out blasphemously among the surprising plethora of blurred footprints”
- “It was the total silence.”; “I noticed Akeley’s battered Ford in its capacious, unguarded shelter”
- “great pools of blood in the yard, beside pools of a green sticky stuff that had the worst odour I have ever smelled”; “raked all around the house with rifle”; “curious bullet-holes both on the house’s exterior and on some of the walls within”
- “I tried to save it in the woodshed to convince people of the whole thing, but it all evaporated in a few hours.”
- “certain caves of problematical depth in the sides of the hills; with mouths closed by boulders in a manner scarcely accidental”; “near the closed mouth of a cave where the wooded west slope of Dark Mountain rises out of Lee’s Swamp”; “a boulder of rounded regularity choking the aperture”
- “the graceful late-colonial hallway”; “the six-panelled, brass-latched white door on my left”; “the study at the left of the front hall—the room where the blinds were shut”
- “The dining-room was just beyond the study, and I saw that a kitchen ell extended still farther in the same direction.”; “sandwiches, cake, and cheese awaited me, and a Thermos-bottle beside a cup and saucer”
- “a great easy-chair in the farther, darker corner of the room”; “the ghostly bust of Milton”; “my phonograph on that corner stand”; “the great centre-table”
- “a high shelf on the farther side of the room. There, in a neat row, stood more than a dozen cylinders of a metal I had never seen before—cylinders about a foot high and somewhat less in diameter, with three curious sockets set in an isosceles triangle over the front convex surface of each”
- “That tall one with the two glass lenses in front—then the box with the vacuum tubes and sounding-board—and now the one with the metal disc on top.”
- “In the principal outpost inside Round Hill you’ll now and then find more cylinders and machines”; “my body is now resting safely under proper vitalising treatment inside Round Hill”; “a great black stone with unknown hieroglyphics half worn away”
- “From the seat to the floor there trailed voluminously the familiar old dressing-gown”; “the sleeper on the couch”; “the living-room I had not entered”

## 2. The great shape

A pretty white house with its front door barred. One asks at the back; and the back leads through the kitchen, under a trap, out below the marsh, and up inside the hill to a great mouth in its side, from which one sees, small, below, under the moon, the lawn, the well, the white house, and the one window one has come to look into. Then a lift of theirs, thirty-seven metres down; and from its foot a straight road runs, back the whole way one has come, beneath the marsh, beneath the barn, lined with the
heads of men. At its end is a small light. It is a pantry. One is in the house; and one unbars the front door from within, on the lawn one started from.

The numbers: 1 `porch`, 2 `barnyard`, 3 `barn`, 4 `woodshed`, 5 `kitchen`, 6 `dining`, 7 `hall`, 8 `study`, 9 `guest`, 10 `parlour`, 11 `buttery`, 12 `lift`, 13 `cellar`, 14 `root_cellar`, 15 `tunnel`, 16 `cave`, 17 `climb`, 18 `hangar`, 19 `shaft`, 20 `span`, 21 `vault`, 22 `outpost`, 23 `gallery`, 24 `cylinders`. A letter is 1.5 m, a line 3 m in the plans; both 2 m in the section.

```


-------------------
|      ||         |
|      ||    18   |
|   I ==___________                                       |     ||           |
|   I  |                                      ------------|     ||           |
|   I  |                                      |          ||     ||           |
|   I  |              ---------               |          ||     ||           |
|   I  |              |       |               |          ||     ||           |
|   I  |              |       |               |    3     ||  2  ||     1     |
|   I  |              |       |               ________________________________
|   I  |              |       |                        |I|
|   I  |              |   16  |                        |I|
|   I  |              _________                        |I|
| ==I= |                                               |I|
|   I  |                                               |I|
|   I  |--------------                                 |I|
|   I  ||            |                                 |I|
|   I  ||            |                                 |I|
|   I  ||            |       ------------------------- |I|
|   I  ||            |--------                       | |I|
|   I  ||            ||      |                       | |I|
|   19 ||      22    ||  23  |           24          | |12
____I_________________________________________________ _I_
```

South is right. The way goes: lawn, yard, barn, the kitchen (west of the barn), the cellar, `cave`, the sixty steps (not drawn; −7 to +11), `hangar`, down `shaft`, and south along the bottom to the little lift, and the house.

The farm (north is up; the guest chamber lies over the study, the study west of the hall):

```
                          #............#
            #########.....#............#
           #::::::::#.....#............#
  #........#::::::++++.4.+++...........#
  #........#::::5:::#.....#.....3......#
  #....6..++++::::::#######............#
  #........#:::++:::##=#==#+...........#
 ##............++..++++12+++....++++...#
 ##.............+++11#====......++++..............#
 ##..........+++.........#........................#
 ##.....8.......7........#...........2............#
 ##.............+++..10..#........................#
###............++++......#.........++++...........#
#..............++..................++++.......####
#.............................................#
#.............................................#
#............................................#
#.....................1......................#
#............................................#
#...........................................#
#................................+++....##
#................................+++.##
```

Under the marsh (−3.4 to −8; the kitchen's stair is the first of it, the hidden bridge and the collection are far in the north-east):

```
        ##########             ##.....#
       ########===#############.........#
       ########==19+.....20...++...21...#
       ########====.....................#
        ###########            #.......#
          #######                  #
####
#...#
#####
#####
#####
#####
#####
#####
#///# ##......##
#/17#............#
#/+++.............#
#...+.....16......#
   #++............#
###+++...........#
#..++ #.......##
#////
#//15/#
 #/////#
  #//++#
  #.:++.#
  #..14.#
  #.....#
#....++...#
#....++...#
#....13...#
#..++.....#
 #.++###.#
 #.#####.#
 #5#####.#
 #.#####.#
 #.#####.#
  ########
```

In the hill's brow (+11):

```
       ###======###
        ##==+19=##
       #....+++...##
#:::##...............#
#/17++................#
#///.+.......18........#
####..................##
#####.................#
######..............#
#####   ##......###
```

The road home (−26; the axis x −16.5 is dead straight, 109 m from the foot of the great lift to the foot of the small one):

```
      #......#
    #..........#
    #..........#
    #.....19...#
    #..........#
     ##.++++.##
  ##....++++....##
 #................#
#..................#
#..................##
#........~~........##
#........22........#
#..................#
 #................#
   ##....++....##
       #.++.#
       #....#
       #..23#
       #....#
      ##.++.##
      #..++..#
      #......#
      #......#
      #......#
      #......#
      #......#
      #......#
      #......#
      #...24.#
      #......#
      #......#
      #......#
      #......#
      #......#
      #......#
      #..++..#
      #..++..#
       #.++.#
       #..12#
        ####
```

**Vast and close.** Lawn; low arcade; a kitchen with a lamp; a hole one crawls out of a cellar by; a cave with a thread of moon; sixty steps; the open sky; thirty-seven metres of falling; a hall under a roof one's light does not find; a street; a cupboard; a dark room with the blinds shut, sixteen metres square, which is as large as one had feared and far too small.

**Three shapes tried.** (a) House above, mine below, up again by the lift: today's, and it could be skipped by the porch. (b) A siege: the house ringed by the hill's openings, defended room by room: it is the letters, not the visit, and the fight at its end has no surprise. (c) The loop hung under the farm. **Chosen: (c)**: in the tale the whole horror is in a tidy house, and what is under it is only told, in a whisper; here one has come through it, and knows what is on the shelf when one opens the white door.

## 3. The chambers

All sixteen old ids are kept. New: `barnyard`, `woodshed`, `dining`, `hall`, `guest`, `buttery`, `cave`, `climb`. (`kitchen`'s lowest floor is the foot of its cellar stair; its own floor is 0.)

- **`porch`** *court; poly, about 66 × 24 (x × z); high 12, roof sky; floor 0; middle (-18.4, -12.9).* Corners (x, z): (-50, -1); (2.5, -0.5); (14, -8); (16, -22); (13, -24.4); (-50, -24.4).
  the lawn: 64 by 23 m, mown once too few, whitewashed stones along the road and up the path; in the middle of the path, in the dust, prints like the dent of a big crab's nippers, going both ways. The house: white, two storeys and a half, seventeen windows, green shutters, a carved doorway with a fan over it and no answer. Splintered round holes in the clapboards, new putty in nine panes. One lit slit, at the left of the door, between closed blinds. Kennels, four, along the west side: chains
  run out to their ends and lie straight, with nothing on them. A **mi_go** goes backward down the path, sweeping out its own prints with a hemlock bough. Light: thin moon, east.
  From the road: a house one would like to be asked into.
  *Stands*: `doorway_georgian` at (−28, −24): in the house's front; `kennel_chain` × 4 at (−48.6, −10), (−48.6, −13.67), (−48.6, −17.33), (−48.6, −21): along the west side, chains run out; `fence_picket_a` × 2 at (−49.4, −3), (−49.4, −7): its west end; `fence_picket_a` × 2 at (15, −20), (14.4, −23): by the way to the yard.
  *Foes*: `mi_go` at (-20, -14, y 0): on the path, sweeping out its own prints with a hemlock bough.
- **`barnyard`** *court; poly, about 35 × 13 (x × z); high 12, roof sky; floor 0; middle (4.7, -32).* Corners (x, z): (-12.6, -25.6); (22, -25.6); (22, -38.4); (-12.6, -38.4).
  behind and to the right: hard earth between sheds and barn; the windmill, its vane off, clicking; the battered Ford in its open shelter, two tyres cut; a dark pool gone to leather, and beside it another, green, still wet. Two **mi_gos**: one at the Ford, taking something out of its engine, and one that stands against the windmill's dark side with its wings folded, very like part of it. No cackling, no grunting. The silence is the thing to hear.
  *Stands*: `windmill_farm` at (−9.6, −35.4): between house and barn, at the back; `car_battered_ford` at (18.6, −29): in the open shelter.
  *Foes*: `mi_go` at (-7, -31, y 0): stands against the windmill's dark side, its wings folded, very like part of it. `mi_go` at (15, -32, y 0): at the Ford, taking something out of its engine.
- **`barn`** *hall; rect 16 × 22; high 5, roof truss +5; floor 0; middle (-3, -51).*
  16 by 22 m, hay, ten empty tie-ups, a telephone lineman's reel, a crate of police-dog biscuit, cartridge cases in drifts under the loopholes sawn in the boards. A **martense_degenerate** goes through feed-bins. Against the west side one stall that has no chain and no dung, and no gap between its boards: the small lift comes up behind that: first shortcut, later.
  *Stands*: `hay_bale_a` × 6 at (3.8, −42.6), (3.8, −46.08), (3.8, −49.56), (3.8, −53.04), (3.8, −56.52), (3.8, −60): along the east wall; `crate_stack_a` at (−9.6, −59.6): dog biscuit; `mattress_window` at (−10.6, −50): under a loophole; `sacks_a` × 2 at (0, −61), (2, −61): at the bins.
  *Foes*: `martense_degenerate` at (1.6, -57, y 0): goes through the feed-bins.
- **`woodshed`** *hall; rect 7 × 8.4; high 2.8, roof slant +1.6; floor 0; middle (-16.9, -54.4).*
  neat cords of split maple on both sides; between, on the chopping floor, trestles with a tarpaulin, and under it only the shape of what lay there, a rim of dried green, a tape measure. A tripod with a folding camera; a developing tray with a print in it, showing the floor, the shed, and nothing. No foe.
  *Stands*: `woodpile_a` × 3 at (−19, −51), (−17, −51), (−15, −51): the south side; `woodpile_a` × 3 at (−19, −58), (−17, −58), (−15, −58): the north side; `table_plank_a` at (−17, −54.4): the trestles, the tarpaulin, the outline.
- **`kitchen`** (the sign, `vermont_farm`, "Akeley Farmhouse"; rest) *hall; rect 9 × 13; high 6.1, roof beams +0.3; floor -3.4; middle (-28, -50.6).* Decks: floor at 0 (solid under), corners (-32.5, -44.1); (-23.5, -44.1); (-23.5, -57.1); (-25.2, -57.1); (-25.2, -55.7); (-32.5, -55.7): the kitchen's own floor; flight 1.4 broad from (-25.2, -56.4) at 0 to (-30, -56.4) at -3.4 (35°): the cellar stair, under a trap along the north wall.
  a warm room: range, a lamp turned low, a scrubbed table with a rifle in pieces on newspaper, boxes of shells stacked by size, the telephone on the wall with its cord cut clean; every window with a mattress against it. Along the north wall a trap, propped open with a broom: down there a lamp burns too. South a green baize door that does not give. Nobody, ever: nothing comes in here.
  *Stands*: `range_iron_a` at (−24.2, −47), y 0: warm; `table_plank_a` at (−29, −49), y 0: the rifle in pieces on it; `chair_ladderback_a` × 3 at (−30.4, −49), (−29, −47.8), (−27.4, −49.6), y 0: at the table; `lamp_oil_a` at (−29.4, −49.2), y 0: on the table, turned low; `crate_stack_a` at (−31.6, −54.8), y 0: shells, by size; `mattress_window` × 4 at (−32.2, −51.4), (−32.2, −45.4), (−23.8, −50.6), (−23.8, −45), y 0: every window.
  *Finds*: the sign `vermont_farm`, "Akeley Farmhouse" (rest) at (-28, -51, y 0): by the table.
- **`dining`** *hall; rect 10.4 × 9; high 2.8, roof flat +0.2; floor 0; middle (-40.8, -47.6).*
  a table laid for one, white cloth: sandwiches, a cake, cheese, the thermos, a cup poured, cold, a skin on it. The chair pushed back. A **martense_degenerate** has got at the cake and lies under the table asleep, too soundly. (The coffee.) The window-panes are out here, and the holes go in at one wall and out at the other. A cache: rifle cartridges in the sideboard: small spoil.
  *Stands*: `table_laid_one` at (−40.8, −47.6): in the middle; `drawers_a` at (−45.6, −47.6): the sideboard.
  *Foes*: `martense_degenerate` at (-39.2, -45.6, y 0): under the table, asleep, too soundly.
  *Finds*: rifle cartridges: small spoil at (-45.4, -47.6, y 0): in the sideboard.
- **`cellar`** *hall; rect 11 × 9; high 2.6, roof beams +0.3; floor -3.8; middle (-28, -63.6).*
  dressed stone, jars, cider casks, a furnace that is out. In the earth of the floor a dozen of the prints, all from the north wall. A **rat_swarm** in the coal. The lamp stands on the bottom step.
  *Stands*: `barrel_oak_a` × 3 at (−23.4, −61), (−23.4, −62.2), (−23.4, −63.4): cider; `shelf_jars_a` at (−22.9, −66): the east wall; `lamp_oil_a` at (−30.4, −59.6): on the bottom step.
  *Foes*: `rat_swarm` at (-31.4, -66, y -3.8): in the coal.
- **`root_cellar`** *cave; rect 5 × 8; high 2, roof cave +0.8; floor -4; middle (-28, -73.6).*
  bins of sprouting potatoes, white shoots a metre long all leaning to the north, where there is no window: there the wall is gone, inward. A **rat_swarm** comes out of it and past one. It is not hunting.
  *Stands*: `sacks_a` × 2 at (−30, −71), (−26, −72): at the bins.
  *Foes*: `rat_swarm` at (-28, -75.6, y -4): comes out of the hole and past one; it is not hunting.
- **`tunnel`** *cave; poly, about 9 × 16 (x × z); high 5, roof cave +0.2; floor -6.4; middle (-30.9, -86.4).* Corners (x, z): (-26, -78.8); (-30, -78.8); (-31.6, -84); (-34.6, -88); (-34.6, -94.4); (-31, -94.4); (-31, -89); (-27.4, -84). Decks: floor at -4 (solid under), corners (-26, -78.8); (-30, -78.8); (-30.8, -81.4); (-26.7, -81.4): its mouth; ramp 4.6 broad from (-28.9, -81.4) at -4 to (-32.8, -90.6) at -6.4 (14°): the burrow falls.
  a burrow not dug by hands: walls dressed with short paired cuts like the marks of tongs, floor beaten, a drain down the middle, dripping: the marsh is over it. Trap: the arc, kept, "The Outer Ones' nozzles arc across the tunnels.": two nozzles, left and right, of a dull metal, a hum a full second before the flame. A **mi_go** in the bend mends the third.
  *Stands*: `nozzle_arc` at (−31.3, −92.6): the third, in the bend, under repair; `nozzle_arc` at (−31.6, −85.4), y −5.2: left of the way, 1.2 m up; `nozzle_arc` at (−29.4, −85.6), y −5.2: right of the way.
  *Foes*: `mi_go` at (-32.8, -91.6, y -6.4): in the bend, mending the third nozzle.
- **`cave`** *cave; oval 20 × 17; high 6, roof cave +6; floor -7; middle (-20.4, -102).* The stream: black water, shin-deep, out of the marsh along the north and east walls: about x -26.5 to -11.4, z -109.8 to -101.0.
  natural: 20 by 17 m, twelve high, a stream along its side out of the marsh. High up in the south wall its mouth, stopped by a rounded boulder as a bottle by a ball; round the ball a ring of moon. This is the one from the record: on a flat stone lies a wax cylinder in its box, and three rings of small stones about a trampled place. Two **mi_gos** at the stream, without a light: they need none. They speak: that is how one knows where they stand.
  *Stands*: `boulder_round` at (−16, −94.6): in the cave's mouth, high in the south wall: its middle 10.5 m over the floor; `stalagmite_cluster_a` × 3 at (−26.8, −106.8), (−15.6, −103), (−12.6, −99): by the stream.
  *Foes*: `mi_go` at (-22, -106.4, y -7): at the stream, speaking. `mi_go` at (-18.6, -105.6, y -7): at the stream, answering.
- **`climb`** *stair; rect 3 × 29; high 20, roof cave +1; floor -7; middle (-33.4, -118).* Decks: flight 3 broad from (-33.4, -105) at -7 to (-33.4, -116.9) at +2 (37°); floor at +2 (solid under), x -34.9 to -31.9, z -118.3 to -116.9: the landing with the slit; flight 3 broad from (-33.4, -118.3) at +2 to (-33.4, -130.2) at +11 (37°); floor at +11 (solid under), x -34.9 to -31.9, z -132.5 to -130.2: the head.
  sixty steps cut for no foot: each half a metre deep and thirty centimetres high, hollowed in two places instead of one. No foe. Half way a landing with a slit from which nothing is seen yet but leaves.
- **`hangar`** *cave; oval 26 × 20; high 4, roof cave +2.5; floor +11; middle (-16.5, -127).*
  a wide low hall open to the south along fourteen metres: the brow of the hill. There lies all of it under the moon: marsh, barn roof, the windmill, the white house with its one slit of light, the lawn, the road one came by; small enough for a hand to cover. On the floor, in rows, their burdens made ready to be flown: crates sewn in a sort of felt, a rack of wings, or of things grown like wings, drying; a scraped place by the edge where they let go. Two **mi_gos**, one at the edge with its
  back to one. Echo casket and cartridges at the west wall. The edge has a lip of rock, waist-high, and under it the crag and pines: no way down.
  *Stands*: `crates_felt` × 5 at (−18, −131), (−14.4, −131), (−10.8, −130), (−11, −126.6), (−8, −124): in rows; `rack_wings` × 3 at (−5.8, −131), (−5.4, −127.3), (−5, −123.6): along the east wall; `casket_echo_a` at (−27, −124.6): at the west wall; `cartridge_box_a` at (−27.4, −126.4): beside it.
  *Foes*: `mi_go` at (-14, -120, y 11): at the edge, its back to one. `mi_go` at (-22, -131, y 11): sewing felt.
  *Finds*: an Echo casket at (-27, -124.6, y 11): at the west wall. a box of cartridges at (-27.4, -126.4, y 11): beside it.
- **`shaft`** *shaft; round, r 7.2; high 41, roof cave +3; floor -26; middle (-16.5, -146.6).* Decks: floor at +11 (open under), corners (-18.36, -139.65); (-16.5, -139.4); (-14.64, -139.65); (-13, -140.319); (-13, -142.6); (-20, -142.6); (-20, -140.319): the sill at the hangar; floor at -8 (open under), corners (-9.55, -144.74); (-9.3, -146.6); (-9.55, -148.46); (-9.77034, -149); (-12.5, -149); (-12.5, -144); (-9.85195, -144): the hidden sill; lift at (-16.5, -146.6), stops -26, -8, +11: the great lift; it stands at the top.
  a well 14 m across and forty-four deep, smooth, dark; on it a disc of dull metal without rail or rope. One steps on; it sinks. At −8 it halts for a breath, before a plain wall, and goes on (to one who has seen enough, insight 14, the wall is a gate). Past the last halt one sees between one's feet, far down, a violet-grey glimmer on wet rock: their lamps, two, at the foot. At +18 the roof has a crack with pine roots in it.
  *Stands*: `disc_lift` at (−16.5, −146.6): 7.2 m broad, fills the middle; it stands at the top the first time; `lattice_globe` × 2 at (−21, −143), (−12, −143): two at its foot, weak, violet-grey; `crates_felt` at (−12.4, −150): by the disc's halt.
- **`span`** (hidden, insight 14) *passage; rect 17.4 × 5; high 5.5, roof cave +0.5; floor -8; middle (0.9, -146.6).* The cleft, no bottom seen: about x -7.8 to 9.6, z -149.1 to -147.8. The cleft, on the other side: about x -7.8 to 9.6, z -145.4 to -144.1.
  a beam of stone, no rail, 2.4 m broad and 17 long, over a cleft that goes down out of sight on both sides; in the air above it a slight thrill as over a wire.
- **`vault`** (hidden) *cave; round, r 6; high 4, roof cave +2.5; floor -8; middle (16.6, -146.6).*
  a round chamber set out with some care by a mind that collects: a doll, a sheriff's star, a mail-box, a crab's shell beside a child's shoe, each on its shelf; Akeley's record, "May Eve 1915, Dark Mountain" (the tome); the hoard (2,600 and one star-stone); and the keeper, a **mi_go** with a jeweller's eyeglass in its nippers.
  *Stands*: `shelf_curiosities` × 3 at (13, −142.2), (19.6, −142.2), (12.6, −150.4): round the wall; `lattice_globe` at (21.4, −148.6); `star_stone_a` at (20.8, −145): with the hoard.
  *Foes*: `mi_go` at (18.6, -148.4, y -8): the keeper, a jeweller's eyeglass in its nippers.
  *Finds*: the tome *Akeley's Phonograph Record* at (16.6, -151.6, y -8): on its own shelf. the hoard, 2,600 Echoes and one star-stone at (20.8, -145, y -8): at the keeper's back.
- **`outpost`** (words: THE OUTPOST) *cave; round, r 13.4; high 9, roof cave +5; floor -26; middle (-16.5, -124.6).* The mine: no bottom seen: about x -20.0 to -13.0, z -128.1 to -121.1.
  inside the hill: 27 m across and 14 high, once a cave, the walls trimmed. In its middle a pit 7 m broad, without a rail, that goes down farther than their lamps show: there they dig what they came for: a seam of dull metal in its wall, scaffolds of black rods, a hopper on a chain that sinks, and is long gone, and comes up full. East of it, upright on three feet of clamps, the great black stone with its worn signs, two thirds of a man high, taken back. West of it, in a row, seven troughs under a skin like isinglass, and in each a man, sleeping, breathing, with a neat seam round the crown: the bodies
  that rest “safely under proper vitalising treatment”. Two **mi_gos** at the pit's edge. Light: their lamps: two lattice globes, violet-grey, weak, on the pit's rods: they throw rod-shadows over everything; nothing else glows.
  *Stands*: `hopper_pit` at (−16.5, −129.2): over the pit in its middle; `clamps_stone` at (−7.6, −124.6): east of the pit; `stone_black` at (−7.6, −124.6): in them, upright; `lattice_globe` × 2 at (−20.6, −121.6), (−12.4, −127.6): on the pit's edge; `trough_sleeper` × 7 at (−26.6, −119), (−26.6, −120.9), …, (−26.6, −130.4): west of the pit, in a row, feet to the wall.
  *Foes*: `mi_go` at (-21.6, -126, y -26): at the pit's edge. `mi_go` at (-12, -121, y -26): at the hopper.
- **`gallery`** *passage; rect 4.4 × 13.4; high 4.4, roof corbel +0.8; floor -26; middle (-16.5, -103).*
  a squared passage, 4.4 by 13 m; trap: the arc again, in three pairs of nozzles, sounding one after another toward one, so that one runs with it or waits. One **mi_go** beyond the last.
  *Stands*: `nozzle_arc` × 6 at (−18.4, −107), (−14.6, −107), (−18.4, −103.4), (−14.6, −103.4), (−18.4, −99.8), (−14.6, −99.8): three pairs, 1.2 m up.
  *Foes*: `mi_go` at (-16.5, -97.6, y -26): beyond the last pair of nozzles.
- **`cylinders`** (words: THE BRAIN-CYLINDERS) *hall; rect 8 × 48; high 6, roof barrel +2; floor -26; middle (-16.5, -70.8).*
  the street: 48 m long, 8 broad, 8 high. On both sides from floor to springing, shelves cut in the rock; on the shelves the cylinders, each a foot high, each with its three sockets, hundreds; here and there a place kept, with a label in a neat New England hand, dated next month. Every tenth is joined to a tall thing with two glass lenses, and the lenses turn as one goes by. Not one of them says anything. Three **mi_gos**, far apart: one at a bench down the middle with
  small bright tools, one on the wall, shelving, one that walks. All the way, far ahead, one steady yellow point: oil light. It comes down through the small lift from a pantry.
  *Stands*: `shelf_cylinders` × 30 at (−20.1, −93.4), (−20.1, −90.17), …, (−12.9, −48.18): from end to end, a pier of rock between two and two; `cylinder_brain` × 40 at (−19.6, −81.38), (−19.6, −80.78), …, (−13.4, −66.66): the row at the height of the eye, 1.5 m up, before the shelves of the bays in the middle; `machine_lenses` × 6 at (−19.4, −90), (−13.6, −82), (−19.4, −74), (−13.6, −66), (−19.4, −58), (−13.6, −50): at every tenth, joined to a cylinder; its lenses turn as one goes by; `machine_tubes` × 3 at (−16.5, −87), (−16.5, −84), (−16.5, −72): on the bench down the middle; `machine_disc` × 2 at (−16.5, −85.4), (−16.5, −70.6): the same.
  *Foes*: `mi_go` at (-18, -88, y -26): at a bench down the middle, with small bright tools. `mi_go` at (-14, -74, y -26): shelving. `mi_go` at (-17, -58, y -26): walks.
- **`lift`** *shaft; round, r 2.6; high 28.8, roof flat +0.2; floor -26; middle (-16.5, -41.6).* Decks: floor at 0 (open under), corners (-18.34, -43.44); (-18.75, -42.9); (-19.01, -42.27); (-19.1, -41.6); (-19.01, -40.93); (-18.75, -40.3); (-18.34, -39.76); (-17.8, -39.35); (-17.17, -39.09); (-16.5, -39); (-15.83, -39.09); (-15.2, -39.35); (-14.66, -39.76); (-14.25, -40.3); (-13.99, -40.93); (-13.9, -41.6); (-13.99, -42.27); (-14.25, -42.9); (-14.66, -43.44); (-15, -43.6981); (-15, -40.7); (-18, -40.7); (-18, -43.6981): the sill at the top; lift at (-16.5, -42.2), stops -26, 0: the small lift.
  a tube 5 m across, a smaller disc: 26 m up. The smell changes: cold stone, damp earth, apples.
  *Stands*: `disc_lift` at (−16.5, −42.2): the smaller: the same disc at 2.8 m broad.
- **`buttery`** *passage; rect 3.4 × 4.4; high 2.7, roof flat +0.3; floor 0; middle (-23, -39.6).*
  a dark closet under the stairs, shelves of preserves and one oil lamp, left lit; the back wall swings. One has come out behind the jam.
  *Stands*: `shelf_jars_a` × 3 at (−21.7, −40.6), (−24.2, −41.4), (−22.6, −37.8): the first swings: the lift is behind it; `lamp_oil_a` at (−23.6, −41.4): left lit.
- **`hall`** *hall; rect 4.4 × 16; high 9.2, roof flat +0.4; floor 0; middle (-28, -33.6).* Decks: floor at +6.4 (open under), x -30.2 to -25.8, z -41.6 to -38.8: the upper landing; floor at +6.4 (open under), x -30.2 to -28, z -38.8 to -25.6: the gallery along the west wall; flight 1.6 broad from (-26.6, -29.6) at 0 to (-26.6, -38.8) at +6.4 (35°): the front stair, along the east wall.
  “the graceful late-colonial hallway”: white panelling, a scenic paper of ruins, a long clock that goes, a card tray, two valises that are not one's own; the stair with a slim rail, up to a gallery; the front door's fan, with the moon in it. Bar and lock on this side: take them off. The baize door's bolt: draw it. It is the quietest place there is. To the left of the front door, six-panelled, white, with a brass latch: a thread of mist beneath it. A faint thrill in the air, more in the teeth than in the ears.
  *Stands*: `clock_longcase_a` at (−29.8, −28): going; `trunk_steamer_a` at (−26.4, −26.4): the two valises on it; `rug_worn_a` at (−28.6, −31).
- **`parlour`** *hall; rect 9.6 × 10.4; high 3, roof flat +0.2; floor 0; middle (-19.8, -30.8).*
  the living-room “I had not entered”: a couch with the dent of a heavy sleeper, still warm; a city hat, a motorist's gloves; nobody. On the table letters, tied by date, and the string that tied them, cut. Under them a purse: small spoil.
  *Stands*: `settle_a` at (−19.6, −35.2): the couch; `table_round_a` at (−17, −32): the letters on it; `rug_worn_a` at (−19.8, −31); `bookcase_walnut_a` at (−15.4, −28): the east wall.
  *Finds*: a purse at (-17, -32, y 0): on the table, under the letters.
- **`guest`** *hall; rect 12 × 12; high 2.2, roof slant +1; floor +6.4; middle (-37.4, -33.6).*
  above the study: a pleasant room, no odour, a bed turned down; a valise, a flashlight, an electric torch's battery; the window over the low ell stands open, and the sash-cord has been let down from it: he got away. If one stands still on the rug, voices come up through the boards: two that buzz, one like a machine, one that whispers. (The sound `whisperer/wall`.)
  *Stands*: `bed_fourposter_a` at (−34, −37.6): turned down; `washstand_a` at (−42.8, −31); `trunk_steamer_a` at (−36.6, −28.4): his valise on it.
- **`study`** *hall; rect 16 × 16; high 5, roof flat +0.2; floor 0; middle (-39.4, -33.6).*
  see 6.
  *Stands*: `bookcase_walnut_a` × 4 at (−47.1, −40), (−47.1, −37), (−47.1, −34), (−47.1, −31): along the west wall; `bookcase_walnut_a` × 3 at (−45.6, −41.3), (−43.6, −41.3), (−41.6, −41.3): along the north wall; `cylinder_brain` × 20 at (−47.1, −40.4), (−47.1, −39.95), …, (−47.1, −31.85): in a neat row on the high shelf over the bookcases, 2.9 m up; the last is fresh and shiny; `machine_lenses` at (−47.2, −31.3): behind the fresh cylinder, on the high shelf, 2.9 m up; `machine_tubes` at (−47.2, −30.7): beside it, on the shelf; `machine_disc` at (−32, −27): in the near corner, among cords; `bust_poet_blind` at (−41.6, −41.2): on the last bookcase of the north wall; `lamp_oil_a` at (−42.2, −41.2): beside it, turned low; `phonograph_stand` at (−32.2, −40.8): the north-east corner; `chimneypiece_marble_a` at (−38.6, −41.3): the north wall, cold; `table_refectory_a` at (−35.2, −40.6): the great centre-table, pushed aside; letters and prints on it; `rug_worn_a` at (−39.4, −33.4): worn to its string from door to chair.
## 4. The ways

| from | to | at (x, z) | sill | broad × high, head | kind and leaf |
|---|---|---|---|---|---|
| `porch` | the open air | (0, -0.4) | 0 | 3.4 × 3, flat | the drive's gap in the white stones |
| `porch` | `barnyard` | (4, -25) | 0 | 5 × 4, flat | between two sheds |
| `hall` | `porch` | (-28, -25) | 0 | 1.5 × 2.6, fan | shortcut; the Georgian doorway, locked and barred within |
| `barnyard` | `barn` | (-1, -39.2) | 0 | 3.6 × 3.6, flat | the barn's great door, one leaf |
| `barn` | `woodshed` | (-12.2, -54.4) | 0 | 1.4 × 2.3, flat | open |
| `woodshed` | `kitchen` | (-21.9, -54.4) | 0 | 1.2 × 2.2, flat | the arcade: one goes dry-shod to the kitchen |
| `kitchen` | `dining` | (-34, -47.6) | 0 | 1.3 × 2.2, flat | open |
| `kitchen` | `hall` | (-28, -42.8) | 0 | 1.2 × 2.2, flat | shortcut; the baize door, bolted on the hall's side |
| `kitchen` | `cellar` | (-31, -58.1) | -3.4 | 1.3 × 2.2, flat | at the foot of the cellar stair, which goes down under a trap along the kitchen's end wall |
| `cellar` | `root_cellar` | (-28, -68.8) | -4 | 1.2 × 2.2, slab | open |
| `root_cellar` | `tunnel` | (-28, -78.2) | -4 | 1.6 × 2.4, broken | the back wall, broken in from outside |
| `tunnel` | `cave` | (-30.4, -96.4) | -6.6 | 2 × 2.6, broken | open |
| `cave` | the open air | (-16, -94) | +2.4 | 2.6 × 2.2, flat | window; high under the roof: its mouth, shut by a rounded boulder; the moon comes in round the boulder's edge |
| `cave` | `climb` | (-31.2, -104.4) | -7 | 1.8 × 2.6, broken | open |
| `climb` | `hangar` | (-30.2, -131.2) | +11 | 2.2 × 2.8, broken | open |
| `hangar` | the open air | (-16.5, -116.8) | +12.1 | 14 × 4, flat | balcony; the hill's open mouth, over all the farm |
| `hangar` | `shaft` | (-16.5, -138.2) | +11 | 3.6 × 4, trapezoid | open |
| `shaft` | `span` | (-8.9, -146.6) | -8 | 2 × 2.6, trapezoid | hidden (insight 14); a wall that is not one, at the lift's middle halt |
| `span` | `vault` | (10.1, -146.6) | -8 | 1.8 × 2.4, trapezoid | open |
| `shaft` | `outpost` | (-16.5, -138.7) | -26 | 4 × 5, trapezoid | open |
| `outpost` | `gallery` | (-16.5, -110.5) | -26 | 3.4 × 3.8, trapezoid | open |
| `gallery` | `cylinders` | (-16.5, -95.5) | -26 | 3.4 × 3.8, trapezoid | open |
| `cylinders` | `lift` | (-16.5, -45.5) | -26 | 2 × 2.8, trapezoid | the light at the end |
| `lift` | `barn` | (-12.4, -42.4) | 0 | 1.6 × 2.4, flat | shortcut; a stall's back wall, that slides |
| `lift` | `buttery` | (-20.2, -40.6) | 0 | 1.4 × 2.3, flat | behind the buttery's shelves |
| `buttery` | `hall` | (-25.4, -39.4) | 0 | 1.1 × 2.2, flat | under the stairs |
| `parlour` | `hall` | (-25.2, -27.6) | 0 | 1.2 × 2.3, flat | open |
| `hall` | `guest` | (-30.8, -30) | +6.4 | 1.2 × 2.2, flat | off the upper landing |
| `hall` | `study` | (-30.8, -36.4) | 0 | 1.3 × 2.3, flat | the mist; the six-panelled white door on the left |

## 5. The walk

1. The path, the prints, the sweeper, the bell-pull that does nothing, the light between the blinds.
2. Round by the yard; barn; dry-shod through the shed to the kitchen: a lamp, the sign, a trap. The laid table.
3. Down. The wall with no window. A burrow; two flames. The cave with the moon round a ball.
4. Sixty steps. One is standing in the sky, and there is the house.
5. The disc sinks. (Or halts, for the few: the beam and the collection.)
6. The hall in the hill; the seven who sleep; the arcs; and then the street, with the yellow point at its end that does not come nearer for a long time.
7. Up, among apples. A cupboard. The hall. The bar off the door: out there is the lawn. The bolt off the baize: there is the sign. The stall's back in the barn: that one opens from the lift.
8. If one likes: the living-room; upstairs, the voices.
9. The white door on the left.

367 m on foot by the main way, some 450 with the side ways, and two lifts: ten to twelve minutes the first time. By the front door: 38 m of lawn, 12 of hall: ten seconds at a run. From the sign: 25 m. **Side ways**: the dining-room; the hidden collection; parlour and guest chamber. **Rest**: the kitchen.

## 6. The fight

`study`: 16 by 16 m, 5.2 high. A gentleman's room grown a size too large; the darkness hides by how much.
- **Ring**: r 8, its middle (x −42, z −31), moved toward the seat as today's is, so that the seat lies well inside it; where its circle passes the south and west walls, the walls are its edge. Today's is 23. The whisperer sits through half of the fight: his needles and his scan (16 m) reach the whole of so small a room, his buzz all of it: to run is no help here, only to go round him; and his allies stoop 6.5 m, which is what the room gives. It has to be close: it is a call on a sick man.
- **Where he sits**: the great easy-chair in the farther, darker corner: from the door (the east wall) that is the south-west, by the shut blinds, (−45.9, −27.1), its back to both walls, 1.5 m from each, facing the room, with all the floor before it free. The chair, and at its side toward the wall the small table with one cylinder joined to its three instruments, are the horror's own model (`docs/creature_models/whisperer.md`): neither is set a second time. Dressing-gown, yellow scarf, bandaged feet, hands in the lap.
- **What stands**: along the west and north walls bookcases to a man's height and a half, nothing deeper than 50 cm; over them, on the farther (west) side, the high shelf with a dozen cylinders and more, in a neat row, and one fresh and shiny, joined to two instruments that stand behind it; on the bookcase by the north wall the bust of Milton; in the north-east corner the stand with the phonograph; a chimneypiece, cold, in the north wall. The great centre-table has been pushed aside to the north wall: its marks are left on
  the carpet's worn middle; on it the letters, the kodak prints, a lamp's clean ring in the dust. (In the tale it stands in the middle. In this fight it would be a wall to stand behind for ever.)
- **Floor**: broad painted boards, a turkey carpet of 7 by 9 m worn to its string in a path from door to chair.
- **The beam**: the blinds are shut, four tall windows, all in the south wall, at his side. One slat is broken in the second from him: a blade of moon falls past the arm of the chair and across the carpet to the middle; he is a pale blur beside it. And a small oil lamp, turned low, on the distant bookcase by Milton: the room's only warm thing. At the change of phase (`roused`, the mask down) the two blinds nearest the door are burst in: what comes brings the night with it, and then the room is lit from there, blue, low, through slats. After
  it: a dressing-gown, a scarf; and in the seat three objects.
- One way in, with its mist; the wall is thick enough for no other. The guest chamber's floor hears, and has no opening.

## 7. The outside

White clapboards, green shutters, two storeys and a half, a broad gable to east and west, a chimney at each end, the ell going north, low, joined by its shed to a red-brown barn and a shingled windmill 12 m high: the only farm in the book that is well kept, and the windows are dark but for one line of light. The study's height and the guest chamber's are the two storeys; half a storey of roof is over them. From the lawn, behind and over all of it, the hill, and in the hill, two thirds up between pines, a wide flat shadow under a brow of rock.
One does not know yet what it is. The house's outer body: x −48 to −14, z −58 to −25; barn x −12 to 6, z −63 to −39.

## 8. Kept

The name; all sixteen room ids; entrance; the sign `vermont_farm`, "Akeley Farmhouse", in the kitchen; boss in the study, his chair as the test has it (far corner, on the shutters' side, back to the walls, no other chair), cylinders once on the farther wall; the words THE OUTPOST and THE BRAIN-CYLINDERS; `span` hidden at insight 14, `vault` with the record and the hoard; the flames in `tunnel` and `gallery` with their sentence; the echoes and cartridges in `hangar`; the shortcut `lift` to `barn`; "The farmhouse is at the top of the road";
"wouldn't let me light a lamp"; the woodshed and its photograph; sounds `house`, `mine`, `wheel`, `machine`, `cylinders`, `pods`, `dogs`, `wings`, `claws`, `whisperer/*`. Lost: the porch's straight way to the study before the mine is walked.

## 9. Invented, fitting

- The outpost “inside Round Hill” is a mile and a half east of the farm in the tale; here its outer works lie under the farm's own hill, Dark Mountain's foot, which the tale calls haunted too, and which has the cave with the boulder.
- The road under the marsh, the pantry behind the jam. Bare fact: the voices were in the house, the prints led to it and from it, and nobody ever saw them cross the lawn.
- The seven sleepers and the kept places on the shelf; the collection; the tidy labels.
- Connected farm buildings (house, ell, shed, barn), as in half of Vermont; the baize door; the buttery under the stairs; New England's scenic wall-papers of 1820 to 1840.

## 10. Surfaces

House: white clapboard, green slat blinds, painted panelling, block-printed paper, wide boards, turkey carpet, brass. Barn: red-brown boards, whitewash inside. Cellar: dressed granite, lime-wash. Burrow: blue clay, tong-marked. Cave: mica schist, silver when wet. Their works: the same schist cut smooth with no tool-mark, joints without mortar; metal dull as pewter, never bright; felt, isinglass, black rod; no light but the two lamps' violet-grey. The street: the cut rock, darker, shelves as if pressed into it.

## 11. Sounds, and words

As today. `wheel` moves to the windmill and to the great disc; `dogs` is heard once, from the hangar, far off, on some other farm. Wanted: a disc that sinks without a sound but for the air; lenses turning; preserves chinking when the wall swings. Words: THE OUTPOST, THE BRAIN-CYLINDERS, as they are.
