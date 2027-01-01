# The Tomb in the Swamp (`swamp_tomb`)

Arkham. Tale: "The Statement of Randolph Carter" (H. P. Lovecraft, written 1919, The Vagrant, May 1920), read whole at hplovecraft.com. In the demo, where the tale's title and its people's
names are not written on the screen: this book uses them, the game's words there do not.

**The frame.** Metres; the entrance's doorway is (0, 0, 0); x east, z south, y up, as the player's map has the winds (the world's point is `door − (x, z)`, a half turn: the code's own north is +z). The gap in the wall looks south, one goes in northward: the ground is x −40 to 24, z −96 to 0.
Under the ground nothing goes farther north than z −101 (the realm's border is 16 m beyond the footprint).

## 1. The tale's words

- “The place was an ancient cemetery; so ancient that I trembled at the manifold signs of immemorial years. It was in a deep, damp hollow, overgrown with rank grass, moss, and curious creeping weeds, and filled with a vague stench which my idle fancy associated absurdly with rotting stone.”
- “Over the valley’s rim a wan, waning crescent moon peered through the noisome vapours that seemed to emanate from unheard-of catacombs”
- “a repellent array of antique slabs, urns, cenotaphs, and mausolean facades; all crumbling, moss-grown, and moisture-stained, and partly concealed by the gross luxuriance of the unhealthy vegetation”
- “a certain half-obliterated sepulchre”; “the flat, archaic mortuary”; “the entire surface, which consisted of three immense granite slabs”
- “the slab lying nearest to a stony ruin which may have been a monument in its day”; “the stone, which we raised and tipped to one side”
- “a black aperture, from which rushed an effluence of miasmal gases so nauseous that we started back in horror”
- “the top of a flight of stone steps, dripping with some detestable ichor of the inner earth, and bordered by moist walls encrusted with nitre”
- “you see I’ve enough wire here to reach to the centre of the earth and back!”
- “seated myself upon an aged, discoloured gravestone close by the newly uncovered aperture”
- “For a moment I kept sight of the glow of his lantern, and heard the rustle of the wire as he laid it down after him; but the glow soon disappeared abruptly, as if a turn in the stone staircase had been encountered”
- “those magic strands whose insulated surface lay green beneath the struggling beams of that waning crescent moon”
- “that hoary and deserted city of the dead”; “the grotesque shrines and monoliths seemed to assume a hideous personality—a half-sentience”
- “Amorphous shadows seemed to lurk in the darker recesses of the weed-choked hollow and to flit as in some blasphemous ceremonial procession past the portals of the mouldering tombs in the hillside; shadows which could not have been cast by that pallid, peering crescent moon.”
- “why certain corpses never decay, but rest firm and fat in their tombs for a thousand years”; “Curse these hellish things—legions—”
- “God! If you could see what I am seeing!”; “It’s too utterly beyond thought”
- “Heard it well up from the innermost depths of that damnable open sepulchre”; “deep; hollow; gelatinous; remote; unearthly; inhuman; disembodied”

## 2. The great shape

A hollow with a burying-ground in it, and in the ground three slabs, one of them tipped aside. A stair, a turn, and then a well twelve paces broad with a stair along its wall and no sight of its foot. The green wire goes down before one all the way. At the
bottom, forty-nine metres under the grass, one climbs a few steps out of a trench, between three slabs, one of them tipped aside: into the hollow. The same hollow, stone for stone, under a black roof. And in the middle of it, where above there is only grass, there are three slabs, and one of them is tipped aside.

The numbers: 1 `slab`, 2 `reeds`, 3 `sunken_door`, 4 `rungs`, 5 `drowned_steps`, 6 `well`, 7 `side_vault`, 8 `bone_pit`, 9 `cells`, 10 `flooded`, 11 `steps`, 12 `passage`, 13 `vault`. A letter is 1.5 m, a line 3 m in the plans and 1.5 m in the section. Signs: `:` raised ground, `/` a flight or ramp, `@` a winding stair, `+` a way.

```


         |                             ||                          |
         |                             ||                          |
         |                             ||                          |
         |                             ||                          /
         |              2              ||                       ///|
         ________________________-------====/=================//====
                                 |     || //         1             |
                   ------------- |     /_/__________________________
                   |           | |    /|
                   |           | |  // |
                   |           | =:=5  |
                   |    % %  === _:_____
         ----------|    % %    |
         |        ||    % %    |
         |    7   ||    % %    |
         __________===  % %    |
                   |    % %    |
-------------------|    % %    |
|                 ||    % %    |
|                 ||    % %    |
===================|    ===    |
=========9=========|    % %    |
___________________===  % %    |
                   |    % %    |
                   |    % %    |        ----------------------------
                   |    % %    |        |                          |
              -----------------|        |                          |
              |               ||        |                          |
              |               |---------|                          |
              |       10 6    ||       ||                          |
              _________________\       ||                          |
                               |\      ||                          |
                               | \\    ||                          |
                               |   \   ||                          |
                               |    =: |===//=======================
                               |   12: || /          13            |
                               ______:___/__________________________
```

South is right. The long stair (`steps`, not drawn) falls straight from the hollow's east bank (z −22, −3) to the water (z −79, −40.4); the shaft of iron staples (`rungs`) joins a mausoleum in the west bank to the pit of bones at −26.

On the land (north is up; the trench with the three slabs is the `/` in the north; the wire runs to it from the gap in the south):

```
         #######.........#
       #...................#
     #........................#    #####
    #...........................# ######
  #..............................#######
 #...............................#######
#................................#######
#..............2................# ######
#...............................# ######
#..............................#  ######
#............................#    ######
#.........................##      ######
##.................######         ######
 #..............#########         ######
 #..............#  ######         ######
 #............++#  ##+5##         ######
        ######+++::::++::::::#    ######
            ::+++:::://::::::::#  ######
  #==##   #:::::::::://::::::::::#######
  #+4=#  :::::::::::::::::::::::::######
 #.++....:::::::::::::::::::::::::######
 #...3//+++::::::::::::::::::::::::#///#
 #.....:::::::::::::::1:::::::::::+++11#
 ########::::::::::::::::::::::::::#:::#
        #::::::::::::::::::::::::::#
          #:::::::::::::::::::::::#
           #::::::::::::::::::::::#
             #:::::::::::///:::##
                  #####::///::#
                       #:+++:#
                        #+++#
```

Between the hollows: the well and what opens off it (−12 to −40), and the pit; the two halls north of the well lie one under the other (`side_vault` −17.6, `cells` −28.8):

```
              #==.......==#
              #==.......==#
              #==.......==#
              #==.......==#
              #==.......==#
              #==...9...==#
              #==.......==#           ####
              #==...7...==#..........+++..#
              #==.......==#..........+++//#
              #==..++...==#...........#///#
               #@@@++@@@@##...........#///#
        ###  #@@@@@@@@@@@@#.....10....#///#
    #......::#+@@@.....@@++++.........#///#
  #.....////+++@@...6..@@++++.........#///#
 #.....//////:@@@@@@.@@@@@@...........#///#
#......///....#@@@@++@@@@@#..++.......#/11#
#.............# ##@++@@/#####++#     ##///#
#......8.....##   #++5//..######     ##///#
#....///.....#     #############     ##///#
#....///.....#        ##########     ##///#
#....///.....#         ####          ##///#
 #..:///:::.#                        ##///#
   #.:++:::#                         ##///#
     #+4=#                           ##///#
     #===#                           ######
                                     ######
                                     ##...#
                                     ##...#
```

The last floor (−49 in the trench, −46 in the hollow; the second aperture is at (−6.5, −20)):

```
           ######//##
           #../12//##
          ##++.#####
    ##::::::++/:::::#
   #::::::::///::::::::#
 #::::::::::///::::::::::#
#::::::::::::::::::::::::#
#:::::::::::::::::::::::::#
#::::::::::::::::::::::::::#
#::::::::::::13::::::::::::#
#::::::::::::::::::::::::::#
#:::::::::::::::::::::::::#
 #::::::::::::::::::::::::#
   #:::::::::::::::::::::#
    #:::::::::::::::::#
            ###::::::#
               #::::#
                ####
```

**What answers what.** Everything of the upper hollow has its fellow in the lower at the same (x, z), 43 m beneath, and each is altered in one way:

| above | beneath |
|---|---|
| stones sunk, mossed, sugared, their names rained away | the same stones upright, sharp, dry: they never had a name |
| the mausoleums' doors shut (all but one) | every door open |
| a ruin: two stumps and a broken lintel in the grass | the thing whole: a doorway of stone, 5 m high, standing by itself |
| grass, creepers, water, frogs | nothing that grows; no sound but the wire |
| the wan crescent over the northern rim | in the black roof, in the same quarter, a crescent of white nitre, which shows when a light is raised |
| a gravestone in the middle, where a man sat and listened | the voice |

**The lantern before one.** From the trench one sees a lantern's glow on the wall of the stair, and it goes out abruptly, as round a turn. At the well's head it is there again, across the well, eighteen metres off and half a turn lower, passing a doorway. It is seen five times in all (below, 5), always one turn ahead, never nearer than fifteen metres, and
never with anybody. The sixth time it lies on its side at the brink of the second aperture, and burns, and that is the light the fight has.

**Vast and close.** The hollow, 37 by 40 m under the sky; the trench, 2.4; the stair, 2.4 by 2.6; the well, 18 m across and 34 deep; a brick vault one can cross in five steps; a hall of 14 by 27; a drowned one, low; the stair again; the hollow again, 15 m to the rock.

**Three shapes tried.** (a) A street of ever older tombs going down in one line: true to the "catacombs", but a line, with no picture of its own. (b) A tower built downward, a storey for every age of the dead: strong, kept as the middle of this one, but its foot was only a foot. (c) The well between two hollows. **Chosen: (c)**: the tale is of a man on the surface
and a voice beneath, at two ends of one wire; the place is now that wire, with the same stone at both its ends, and a tomb with no bottom, for the last opens on the next.

## 3. The chambers

Kept ids: `slab`, `reeds`, `sunken_door`, `drowned_steps`, `bone_pit`, `side_vault`, `passage`, `flooded`, `vault`, `steps`. New: `well`, `cells`, `rungs`.

- **`slab`** *court; poly, about 38 × 40 (x × z); high 11, roof sky; floor -6; middle (-6.4, -22.6).* Corners (x, z): (2.2, -0.5); (4, -7); (10, -12); (12.5, -22); (9, -33); (1, -40); (-4, -41); (-10, -41); (-19, -38); (-25, -30); (-25, -17); (-18, -8); (-4, -6); (-2.2, -0.5). Decks: floor at -3 (solid under), corners (10, -12); (12.5, -22); (9, -33); (1, -40); (-4, -41); (-5.8, -41); (-5.8, -35); (-8.2, -35); (-8.2, -41); (-10, -41); (-19, -38); (-25, -30); (-25, -17); (-18, -8); (-4, -6); (-2.2, -0.5); (-1.8, -0.5); (-1.8, -8.5); (1.8, -8.5); (1.8, -0.5); (2.2, -0.5); (4, -7): the hollow's floor; ramp 3.6 broad from (0, -0.5) at 0 to (0, -8.5) at -3 (21°): the path down; flight 2.4 broad from (-7, -35) at -3 to (-7, -39.6) at -6 (33°): the first steps of the tomb, in their trench.
  the upper hollow. A bowl with banks 2 to 5 m high, floor at −3, its rank grass to the knee; a stench as of wet stone. Set out so that the lower one can repeat it: eleven flat slabs, nine leaning stones, four urns on pillars (one fallen), three cenotaphs (north-west, east, south-east), and in the banks five fronts of mausoleums: two west, one east, two
  north, columns and pediments half swallowed, bronze doors shut, creepers down over them. In the middle (x −6.5, z −20) one low discoloured gravestone, broad enough to sit on, the grass flattened round it. North of it the sepulchre: a trench 2.4 m broad with steps going down in it, and about it the three immense granite slabs: one lying to the west in its old place, one across the trench's north end, so that one goes in under its lip,
  one pried up and tipped over to the east. Two spades in the thrown sod. Near the third slab the ruin: two stumps, a lintel in two pieces. From the gap in the south wall to the trench, over grass and stones, the green wire.
  Light: the thin moon over the north rim, through vapour that lies in the bowl to the height of the knee, thickest at the trench. Foe: a **moon_bog_wraith** drifts from one mausoleum's door to the next along the west bank, as in a procession of one. Trap: none here. Sound: `swamp`; `line`, faint, from the trench.
  From the gap: the ramp down, the wire on it like a drawn line, the seat, the black mouth, the moon.
  *Stands*: `slab_granite_immense` × 2 at (−9.9, −38.2), (−4.1, −38), y −3: the three about the trench: the first in its old place, the second across the far end, the third pried up and tipped over; `slab_granite_immense` at (−7, −40.2): the lip one goes in under, 3 m over the steps; `front_mausoleum_worn` × 5 at (−24.3, −25), (−20.8, −13.4), (9.3, −30), (4.2, −36.4), (−13.1, −39.2), y −3: in the banks; the first has lost a leaf (`sunken_door`); `urn_pillar_worn` × 4 at (5.1, −26.7), (5.1, −13.3), (−18.1, −13.3), (−18.1, −26.7), y −3: one fallen; `cenotaph_worn` × 3 at (−19.8, −35), (11.3, −22), (8.4, −12.4), y −3: the second is the stone door of the long stair; `doorway_alone_ruin` at (1.4, −31.3), y −3: the stony ruin; `gravestone_seat` at (−6.5, −20), y −3: where a man sat; the second aperture lies beneath it; `grave_slate_skull_a` × 4 at (−13.6, −9.8), (−14.6, −29.4), (3.4, −11.2), (6.2, −20.8), y −3: leaning; `grave_tablet_a` × 3 at (−2, −32.6), (−19.4, −18.2), (7.4, −17), y −3: leaning; `grave_broken_a` × 2 at (−21.6, −29.2), (0.6, −35.6), y −3; `stone_flat_a` × 9 at (−10.6, −13.4), (−12.8, −22.6), …, (−20.6, −31.6), y −3: flat, sunk in the grass; `tools_a` at (−3, −35), y −3: the two spades in the sod; `planks_a` at (−16.6, −37.4), y −3: through the north bank; `wall_tumbled_a` × 7 at (−17.6, −9.2), (−14, −8.4), …, (9.6, −12.8), y −3: the burying-ground wall, along the top of the south bank.
  *Foes*: `moon_bog_wraith` at (-21, -20, y -3): drifts from one mausoleum's door to the next along the west bank.
- **`reeds`** *court; poly, about 47 × 46 (x × z); high 8.4, roof sky; floor -3.4; middle (-16.6, -66.9).* Corners (x, z): (-36, -44); (-17.5, -42.3); (-17, -53.5); (-4, -55); (6, -62); (9, -76); (-4, -88); (-26, -86); (-38, -70).
  the part of the burying-ground the swamp has had already. Through the broken bank on a plank: black water between hummocks, reeds higher than a man, a dead cypress with its knees about it, headstones showing to the shoulders, and the coffins that peat gives back, two of them, afloat on end. Boards on trestles lead round it in a loop. At the far north end, on the largest hummock, a table tomb: the Echo casket (`cache`).
  A **moon_bog_wraith** stands in the water among the reeds and is taken for one; a **rat_swarm** lives in the second coffin. Trap: the marsh gas, kept, in the narrowest part of the boards. A side way: nothing leads on. The wire does not come here, and that is how one learns to follow it.
  *Stands*: `cypress_dead` at (1, −74): dead, its knees about it; seen from the gap over the bank; `grave_slate_urn_a` × 4 at (−24, −52), (−31, −58), (−20, −66), (−27, −72): to the shoulders in water; `grave_tablet_a` × 2 at (−14, −60), (−6, −70): the same; `coffin_pine_a` × 2 at (−16, −74), (−30.6, −78.4): afloat on end; `stone_flat_a` × 2 at (−33, −50), (−2, −64); `planks_a` × 7 at (−21, −47), (−25, −56), …, (−13, −56.6): the boards round the pools; `log_rotten_a` × 2 at (−27, −62), (−4, −80): in the water; `grave_table_a` at (−8, −83.4): on the farthest hummock; `casket_echo_a` at (−8, −83.4): on it.
  *Foes*: `moon_bog_wraith` at (-12, -68, y -3.4): stands in the water among the reeds and is taken for one. `rat_swarm` at (-30, -77, y -3.4): in the second coffin.
  *Finds*: an Echo casket at (-8, -83.4, y -3.4): on the table tomb, on the farthest hummock.
- **`sunken_door`** *hall; rect 7 × 9; high 2.8, roof barrel +1.4; floor -4.4; middle (-31.6, -25); turn 90.* Decks: floor at -3 (solid under), x -28 to -27.1, z -26.4 to -23.6: the threshold; flight 1.8 broad from (-28, -25) at -3 to (-30, -25) at -4.4 (35°).
  the mausoleum in the west bank whose door has fallen in: 7 by 9 m, four steps down, a barrel vault with the plaster off, six shelves of brass-plated coffins, a marble mourner with moss for a face. In the back wall an iron grate, and cold air through it (bolted on the other side). A **reanimated_corpse** lies on the third shelf, on the side away from the door, and gets down when one has the grate in hand.
  *Stands*: `coffin_pine_a` × 2 at (−35.3, −23), (−35.3, −26.4): on the shelves of the west wall, two high; `coffin_pine_a` × 2 at (−31.6, −22), (−31.6, −27.9): on the side shelves, two high; `statue_hooded_a` at (−35.4, −24.8): the mourner, against the west wall; `gate_iron_a` at (−33.5, −28.2): the grate in the north wall, bolted beyond.
  *Foes*: `reanimated_corpse` at (-34, -22.5, y -4.4): on the third shelf, on the side away from the door; down when one has the grate in hand.
- **`drowned_steps`** *stair; poly, about 9 × 10 (x × z); high 8.4, roof slabs +0.2; floor -12; middle (-9, -48.5).* Corners (x, z): (-5.8, -42.1); (-5.8, -51.8); (-15.2, -51.8); (-15.2, -49.4); (-8.2, -49.4); (-8.2, -42.1). Decks: floor at -6 (solid under), x -8.2 to -5.8, z -42.6 to -42.1: the head; flight 2.4 broad from (-7, -42.6) at -6 to (-7, -49) at -10.2 (33°); floor at -10.2 (solid under), x -8.2 to -5.8, z -51.8 to -49: the turn; flight 2.4 broad from (-8.2, -50.6) at -10.2 to (-11, -50.6) at -12 (33°).
  “dripping with some detestable ichor of the inner earth”. Granite steps worn to a gutter, walls white with nitre like wet fur, a roof of slabs at 2.6 m. Something thicker than water comes from the joints and goes down with one. Ten steps from the turn the vapour still rises: here is the second gas trap (the tale's “effluence”), breathing out every few seconds; between two breaths one passes. Then the turn. No foe.
- **`well`** *shaft; round, r 9; high 31, roof corbel +2.5; floor -40; middle (-14, -63).* Decks: floor at -12 (open under), corners (-10.65, -54.7); (-12.29, -54.21); (-14, -54.05); (-14, -57.2); (-12.89, -57.31); (-11.83, -57.62): the head; spiral about (-14, -63), r 5.8 to 9, from -12 to -40, begins at bearing 180°, sweeps 900°: the stair along the wall, no rail; floor at -17.6 (open under), corners (-15.4, -71.84); (-14, -71.95); (-12.6, -71.84); (-13.09, -68.73); (-14, -68.8); (-14.91, -68.73): the brick vault's landing; floor at -26 (open under), corners (-22.84, -61.6); (-22.95, -63); (-22.84, -64.4); (-19.73, -63.91); (-19.8, -63); (-19.73, -62.09): the landing at the breach; floor at -28.8 (open under), corners (-15.4, -71.84); (-14, -71.95); (-12.6, -71.84); (-13.09, -68.73); (-14, -68.8); (-14.91, -68.73): the great hall's landing.
  a round shaft 18 m across, walled in granite blocks for the first turn, then in brown stone, then in stone with no joint to be found; corbelled over at the top, twelve metres under the grass. The stair is a shelf 3.2 m broad against the wall, clockwise, two turns and a half to the bottom, twenty-eight metres down, and it has no rail. In the middle nothing. Water falls through it in single drops, and one can count to three.
  The wire lies along the foot of the wall; at the head of the stair a loop of it hangs out over the edge and has been pulled tight. Openings go off at N −17.6, W −26, N −28.8; from each a different cold. Foes: a **ghoul** squats on the sill of the west one; a **reanimated_corpse** comes up the stair from the bottom, slowly, one hand on the wall. A fall into the middle from above the second turn is death.
  Light: nothing but one's own, and the lantern ahead.
  *Stands*: `rubble_ashlar_a` at (−22, −62), y −26: on the breach's sill.
  *Foes*: `ghoul` at (-21.4, -63, y -26): squats on the sill of the breach. `reanimated_corpse` at (-17, -60, y -40): comes up the stair from the bottom, slowly, one hand on the wall, once one is past the second turn.
- **`side_vault`** (−17.6) *hall; rect 8 × 14; high 2.8, roof barrel +1.6; floor -17.6; middle (-14, -80.6).*
  the dead of the last two hundred years: a brick tunnel vault, iron shelves, lead coffins in the shape of men, some swollen, some split along the seam and empty. Low, warm, close. One **reanimated_corpse** lies in the split one on the left at the far end; across from it, behind the last, is what one came for: the cartridges (`box`). Light: the lantern passes outside the arch as one comes out (its third showing).
  *Stands*: `coffin_lead_body` × 9 at (−17.3, −75), (−17.3, −77.25), …, (−10.7, −82): on the shelves, two high; `coffin_lead_split` × 4 at (−17.2, −85.4), (−15, −79), (−10.9, −84.6), (−13, −87): split; the first holds what lies in wait; `cartridge_box_a` at (−11.6, −86.8): behind the last.
  *Foes*: `reanimated_corpse` at (-16.9, -85.4, y -17.6): in the split coffin on the left at the far end.
  *Finds*: a box of cartridges at (-11.6, -86.8, y -17.6): at the far end, behind the split coffin.
- **`bone_pit`** (−26 to −29) *cave; cave, about 18 × 31 (x × z); high 6.5, roof cave +2.5; floor -29; middle (-33.2, -50.2).* Corners (x, z): (-36, -35.2); (-29, -35.5); (-26, -42); (-25.3, -50); (-24.6, -57); (-25.2, -63.5); (-30, -66); (-37, -63); (-42, -55); (-42.5, -45); (-40, -38). Decks: floor at -26 (solid under), corners (-24.6, -59.8); (-25.2, -63.5); (-27.4, -64.7); (-26.6, -60): under the breach; ramp 3 broad from (-26.6, -62) at -26 to (-33.4, -57.6) at -29 (20°); floor at -26 (solid under), corners (-36, -35.2); (-29, -35.5); (-29.4, -38.4); (-37.6, -38.4): before the shaft; ramp 3 broad from (-34, -38.4) at -26 to (-35.4, -46.4) at -29 (20°).
  the dead who had no stone: a natural hollow 17 by 30 m, into which the wall of the well has fallen; a bank of bones goes down from the breach like scree, small ones on top. At its foot a floor of them, that gives. Two **rat_swarms** in it, which go round one, not at one, until one stops. At its south end another bank goes up to a hole, and in the hole staples go up a shaft: thirty metres on foot from the breach.
  *Stands*: `bones_scree` × 2 at (−29.6, −57.4), (−31.4, −42): from the breach, and from the shaft; `bones_limb_a` × 8 at (−33, −53), (−36, −52), …, (−40, −44.6): on the floor; `bones_ribcage_a` × 5 at (−35, −55), (−39, −49.4), (−32, −46), (−40.6, −47), (−37, −60): on the floor; `bones_skulls_a` × 4 at (−41.6, −50), (−41.4, −45), (−38.6, −60), (−26.8, −50): along the wall; `rubble_ashlar_a` × 3 at (−26.8, −55.6), (−31, −62), (−34, −62.6): the wall of the well; `coffin_pine_a` × 2 at (−37.6, −42.6), (−30, −53): broken.
  *Foes*: `rat_swarm` at (-31, -51, y -29): goes round one, not at one, until one stops. `rat_swarm` at (-38, -50, y -29): the same.
- **`rungs`** *shaft; rect 3 × 3; high 23.8, roof slabs +0.3; floor -26; middle (-33.5, -31.6).* Decks: floor at -4.4 (open under), x -35 to -32, z -33.1 to -30.1: behind the grate; floor at -15.2 (open under), x -35 to -32, z -33.1 to -30.1: a ledge; ladder at (-32.4, -32.5) from -15.2 to -4.4; ladder at (-34.6, -32.5) from -26 to -15.2.
  the shaft: 3 m square, rough, twenty-two metres of iron staples in two lengths with a ledge between; at the top the grate of the mausoleum. It was made to get out by, and the bolt is on this side.
- **`cells`** (−28.8) *hall; rect 14 × 27; high 6.3, roof corbel +2; floor -28.8; middle (-14, -87.2).* Decks: floor at -26.7 (open under), x -21 to -20.4, z -100.4 to -74: a ledge two feet broad: the floor of the second tier of niches; floor at -26.7 (open under), x -7.6 to -7, z -100.4 to -74: a ledge two feet broad: the floor of the second tier of niches; floor at -24.6 (open under), x -21 to -20.4, z -100.4 to -74: the third tier; floor at -24.6 (open under), x -7.6 to -7, z -100.4 to -74: the third tier.
  the first great room, and the oldest that hands made. Two jambs lean toward each other; behind them a hall 14 m broad and 27 long, its corbelled roof 8 m up, and in both its long walls, in three tiers, fifty-four niches to a side, no higher than a man. In each stands one of the dead, wrapped to the neck. They are not dried; they are firm, and fat, and the linen is tight on them. A row of plain stone
  tables down the middle; on the last a coat, folded, and a book-strap (what was carried “in his pocket out of the world” is not here). Eleven niches of the lowest tier are empty. Foes: one **reanimated_corpse** walks the row of tables from end to end and back; two more stand in their niches, left and right of the fourth table, and step down when one has passed it (they are the two whose feet are dirty). Light: none but one's own: the lantern shows eight metres of them at a time.
  *Stands*: `dead_wrapped_b` × 10 at (−20.7, −75), (−20.7, −79.2), …, (−7.3, −97.4): in the niches of the two long walls, the lowest tier; eleven stand empty; `dead_wrapped_a` × 15 at (−20.7, −77.8), (−20.7, −84.8), …, (−7.3, −98.8): in the niches of the two long walls, the lowest tier; eleven stand empty; `dead_wrapped_b` × 12 at (−20.7, −75), (−20.7, −79.2), …, (−7.3, −97.4), y −26.7: in the niches of the two long walls, the second tier; `dead_wrapped_a` × 24 at (−20.7, −76.4), (−20.7, −77.8), …, (−7.3, −98.8), y −26.7: in the niches of the two long walls, the second tier; `dead_wrapped_b` × 12 at (−20.7, −75), (−20.7, −79.2), …, (−7.3, −97.4), y −24.6: in the niches of the two long walls, the third tier; `dead_wrapped_a` × 24 at (−20.7, −76.4), (−20.7, −77.8), …, (−7.3, −98.8), y −24.6: in the niches of the two long walls, the third tier; `coat_folded` at (−14, −98): on the last table.
  *Foes*: `reanimated_corpse` at (-12, -80, y -28.8): walks the row of tables from end to end and back. `reanimated_corpse` at (-20.05, -89, y -28.8): in its niche by the fourth table; steps down when one has passed it. `reanimated_corpse` at (-7.95, -89, y -28.8): in the niche across, the same.
- **`flooded`** (−40.4) *hall; rect 15 × 24; high 4.4, roof slabs +1.4; floor -40.4; middle (4.6, -68).*
  at the foot of the well three steps go down into black water to the shin. A hall 15 by 24 m, four metres high, sixteen square piers without base or cap, in two rows of eight. Between them stand stone troughs 3 m long, in rows, each with its lid beside it, not on it; the lids are leaned up neatly, all to the same side. The wire goes in at one end and comes out at the other. A **moon_bog_wraith** passes from pier to pier. East, at the end of the second row, the foot of the long stair.
  *Stands*: `trough_stone` × 12 at (−1, −77.6), (−1, −73.4), …, (9.8, −59.4): in three rows between the piers, every lid on the east side.
  *Foes*: `moon_bog_wraith` at (4.6, -68, y -40.4): passes from pier to pier.
- **`steps`** *stair; rect 3.4 × 60; high 40, roof slabs +0.2; floor -40.4; middle (15.9, -50.5).* Decks: flight 3.4 broad from (15.9, -77.5) at -40.4 to (15.9, -60.5) at -27.9 (36°); floor at -27.9 (solid under), x 14.2 to 17.6, z -60.5 to -58.5: a landing; flight 3.4 broad from (15.9, -58.5) at -27.9 to (15.9, -41.5) at -15.4 (36°); floor at -15.4 (solid under), x 14.2 to 17.6, z -41.5 to -39.5: a landing; flight 3.4 broad from (15.9, -39.5) at -15.4 to (15.9, -22.5) at -3 (36°); floor at -3 (solid under), x 14.2 to 17.6, z -22.5 to -20.5: the head, behind the stone door.
  the way back: one stair, sixty metres long in the plan, thirty-seven high, 3.4 m broad, without a bend, slab-roofed, dry. From its foot one sees a line of moonlight no thicker than a thread, which is the joint of a stone door; from its head, afterwards, a black that one runs down into. No foe, no trap, no niche. The door is the back of the eastern cenotaph: it turns on a pin, and from outside it never did.
- **`passage`** *stair; poly, about 9 × 13 (x × z); high 11.2, roof slabs +0.2; floor -49; middle (-2.7, -47.7).* Corners (x, z): (1.2, -54.9); (1.2, -44.9); (-5.8, -44.9); (-5.8, -42.1); (-8.2, -42.1); (-8.2, -47.3); (-1.2, -47.3); (-1.2, -54.9). Decks: floor at -40.4 (solid under), x -1.2 to 1.2, z -54.9 to -54.7: the head; flight 2.4 broad from (0, -54.7) at -40.4 to (0, -47.3) at -46 (37°); floor at -46 (solid under), x -1.2 to 1.2, z -47.3 to -44.9: the turn; flight 2.4 broad from (-1.2, -46.1) at -46 to (-5.4, -46.1) at -49 (36°).
  from the water another mouth, under another lip; steps going down, dripping; walls white with nitre; a turn, to the west. Tread for tread it is the stair one came in by. There is no gas in it. Nobody. At the turn, on the landing, lies an empty reel.
  *Stands*: `reel_wire_empty` at (0.7, −45.4), y −46: on the landing at the turn.
- **`vault`** *cave; poly, about 38 × 40 (x × z); high 11, roof cave +7; floor -49; middle (-6.4, -22.6).* Corners (x, z): (2.2, -0.5); (4, -7); (10, -12); (12.5, -22); (9, -33); (1, -40); (-4, -41); (-10, -41); (-19, -38); (-25, -30); (-25, -17); (-18, -8); (-4, -6); (-2.2, -0.5). Decks: floor at -46 (solid under), corners (4, -7); (10, -12); (12.5, -22); (9, -33); (1, -40); (-4, -41); (-5.8, -41); (-5.8, -35); (-8.2, -35); (-8.2, -41); (-10, -41); (-19, -38); (-25, -30); (-25, -17); (-18, -8); (-4, -6); (-2.2, -0.5); (2.2, -0.5): the hollow's floor; flight 2.4 broad from (-7, -39.6) at -49 to (-7, -35) at -46 (33°): up out of the trench.
  the hollow again. See 6.
  *Stands*: `slab_granite_immense` × 2 at (−9.9, −38.2), (−4.1, −38), y −46: as above; `slab_granite_immense` at (−7, −40.2): the lip one comes out from under; `front_mausoleum_whole` × 5 at (−24.3, −25), (−20.8, −13.4), (9.3, −30), (4.2, −36.4), (−13.1, −39.2), y −46: where the worn ones stand above, doors open; `urn_pillar_whole` × 4 at (5.1, −26.7), (5.1, −13.3), (−18.1, −13.3), (−18.1, −26.7), y −46: as above, 13.4 m from the middle; `cenotaph_whole` × 3 at (−19.8, −35), (11.3, −22), (8.4, −12.4), y −46: as above, open; `doorway_alone_whole` at (1.4, −31.3), y −46: in the ruin's place; `stone_blank_a` × 9 at (−13.6, −9.8), (−14.6, −29.4), …, (0.6, −35.6), y −46: where the leaning stones are, upright; `lantern_electric` at (−3.9, −17), y −46: on its side, burning; the one thing within the ring (a foot high, nothing to stumble on).
  *Finds*: the *Silver Vial of the Telephone Wire* at (-6.5, -20, y -46): between the slabs, after the silence.
## 4. The ways

| from | to | at (x, z) | sill | broad × high, head | kind and leaf |
|---|---|---|---|---|---|
| `slab` | the open air | (0, -0.4) | 0 | 3 × 3, flat | a gap in the burying-ground's wall, between two stumps of gate-posts |
| `slab` | `reeds` | (-17.3, -40.6) | -3 | 3 × 3, flat | a broken place in the north bank, a plank laid through it |
| `slab` | `sunken_door` | (-26.1, -25) | -3 | 1.6 × 2.4, trapezoid | a mausoleum's front in the west bank, one bronze leaf fallen in |
| `slab` | `drowned_steps` | (-7, -41.6) | -6 | 1.9 × 2.3, slab | the aperture, under the lip of the slab that was not moved |
| `sunken_door` | `rungs` | (-33.5, -29.3) | -4.4 | 1.2 × 2.2, flat | shortcut; an iron grate, bolted from the shaft |
| `rungs` | `bone_pit` | (-33.5, -34.2) | -26 | 1.2 × 2.2, broken | a hole through the wall of the pit |
| `drowned_steps` | `well` | (-14, -52.9) | -12 | 2 × 2.5, round | an arch with no door |
| `well` | `side_vault` | (-14, -72.8) | -17.6 | 1.6 × 2.4, segment | a brick arch, its iron door flat on the floor inside |
| `well` | `bone_pit` | (-24.1, -62.6) | -26 | 1.8 × 2.4, broken | the wall of the well has fallen into the next room |
| `well` | `cells` | (-14, -72.9) | -28.8 | 2 × 2.8, trapezoid | two leaning jambs |
| `well` | `flooded` | (-4, -64.5) | -40.4 | 2.6 × 3, round | three steps down into water |
| `flooded` | `steps` | (13.2, -78.6) | -40.4 | 1.6 × 2.5, slab | the foot of the long stair |
| `steps` | `slab` | (13.4, -22) | -3 | 1.5 × 2.3, flat | shortcut; a cenotaph's false door in the east bank, stone, barred within |
| `flooded` | `passage` | (0, -55.4) | -40.4 | 1.9 × 2.3, slab | the same mouth, the same lip |
| `passage` | `vault` | (-7, -41.6) | -49 | 1.9 × 2.3, slab | the mist; the aperture again, from beneath |

## 5. The walk

1. The gap, the wire, the bowl. One may go wherever one likes here; everything is shut but one door and one hole. (Lantern, first: a glow on the stair's wall, seen from the trench's edge; gone at the first step.)
2. The steps, the breath of the thing, the turn: and then no more walls. (Second: across the well, half a turn lower, it goes in at a doorway. It is the doorway of the brick vault; nobody is in it.)
3. Down, with the wall at one's left hand and nothing at the right. The brick vault; the breach and the bones. (Third: from the arch of the vault, lower, half a turn on.)
4. By the bones to the staples, up, and out by the grate into the mausoleum: first way back. Or on.
5. The hall of the standing dead: the wire does not go in there; whoever goes in goes for himself. (Fourth: from its door, straight down, small, on water.)
6. The foot. The water, the troughs. (Fifth: at the end of the hall between two piers, and it goes round a corner: the passage.) The stair to the right: first the long climb up to the thread of moonlight, the stone door, the hollow: second way back.
7. The passage: one knows this stair. One comes to its foot, and it goes up.
8. The hollow.

To the last hollow by the shortest way 203 m on foot, some 430 with the side ways: eight to ten minutes the first time. By the stone door: 26 m of grass, 74 of stair, 25 of water, 20 of steps: under a minute at a run.
**Side ways**: the reeds; the brick vault; the pit; the hall of the dead. **Rest**: no Elder Sign of its own, today or now: the nearest is the road's; both ways back open into the first hollow.

## 6. The fight

`vault`: the upper hollow's outline, 37 by 40 m, floor −46, the rock over it 8 m high at its edge and 15 at the middle. Same trench, same slabs, same stones, whole.
- **Ring**: r 12, its middle (x −6.5, z −20). Today's is 23. The voice reaches 10 m and the gases 4: the ring leaves two metres of floor where neither comes, and the stones that stand just outside it (the four urns on their pillars and the stone doorway, at 13.4 to 13.8 m, and the three cenotaphs behind them) are the stone one is told to put between. The horror is rooted; a wider ring was only a walk.
- **Floor**: bare black rock, level and swept, seams of nitre. No disc, no mark. The horror is what its model is: three slabs, the aperture, the gases over it, and the end of a wire: ours comes in by the trench, across the floor, and is joined to it (`wireEnd`, on its south side).
- **The beam**: the lantern, an electric one of its time, lying on its side four metres south-east of the aperture, just within the ring and no higher than a hand: an unsteady yellow cone along the floor and up through the gases, which take it and stand there lit from beneath, a column; past them it throws the slabs' shadows and one's own round the walls as big as houses. It dims at each word of the voice. It goes out when the voice does; and
  then one sees that the crescent in the roof is still faintly there.
- **Behind and above**: the mausoleums' open doors, five blacks in the black. Nothing comes out of them. They were opened from inside.
- One way in, up out of the trench, with its mist. The vial rises between the slabs.

## 7. The outside

From a hundred metres: a dip in the ground with vapour lying level in it like milk in a dish, a dead cypress over the far side, a broken field-stone wall, the caps of two urns and one pediment. From its gap: section 3. There is no building: what stands over the land is the wall, the bowl's own banks, the backs of the mausoleums as turfed humps. The land about it rises to the north and west (4 to 9 m): the banks are the land's own.

## 8. Kept

The name; all ten room ids; the place and side of the entrance; the boss, rooted, at the end, and its vial, *Silver Vial of the Telephone Wire*, risen after its silence; the gas traps (`reeds`, and the one of `passage` moved to `drowned_steps`, for the last way must be free); the shortcut `steps` to `slab`; what the exchange's girl says of it (a reel, two men, one who came back; "Go to that tomb in the swamp, please, and hang up for me"); the
instrument itself is on Hangman's Hill, as the errand has it: here there is only its wire, running out of the gap southward. The sounds `swamp`, `tomb`, `line`, `reeds`, `below`. The model's own slabs, aperture and wire.

## 9. Invented, fitting

- The lower hollow. No word of the tale says what he saw, only that it was past telling and that he told his friend to put back the slab. The book shows nothing either: only that the place is there twice, and that beneath, the doors are open. It does not say who made it.
- The lantern that goes before: the tale's own, “the glow soon disappeared abruptly”.
- The well: step-wells and the inverted "initiation" tower of the Quinta da Regaleira at Sintra (27 m, a stair along its wall); the hall of standing dead: the Capuchins' corridors at Palermo, where they stand in niches, dressed; here wrapped, for it is older. The troughs with lids: the Serapeum's. Coffins given back by wet ground: every swamp burying-ground in a flood.
- Lead coffins shaped to the body, iron shelves: English and colonial family vaults of 1680 to 1820.
- The nitre crescent; the stone doorway; the folded coat.

## 10. Surfaces

Upper hollow: field-stone wall, granite slabs, marble and brownstone gone green, bronze gone brown-green, black peat, grass. Steps, both: grey granite, wet, nitre in crusts at knee height and above. Well: grey granite ashlar in courses of 40 cm; under it brown sandstone, tight-jointed; from the second turn down a fine-grained dark stone with tool-marks as long as an arm and no joints. Side vault: old soft red brick in lime. Bone pit:
brown earth and limestone. Cells: the dark stone, oiled by hands. Flooded: the same, square-cut, under a hand's breadth of slime at the water line. Long stair: dry slabs, dust. Lower hollow: black rock, and pale unweathered granite, sharp-edged.

## 11. Sounds, and words

`swamp`, `reeds`, `tomb`, `line`, `below` as they are. Wanted: one drop falling thirty metres; the rustle of wire laid down on stone, always ahead; a clicking in the wire where it crosses a threshold. In the lower hollow, before the voice: nothing at all, not even the room's own hush. No words on entering.
