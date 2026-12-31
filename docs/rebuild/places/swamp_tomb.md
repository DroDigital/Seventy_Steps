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

z from -102 (left) to 1; one sign 1.5 m, one line 3.5 m
```
  5          -----------------------------------------------------------
  2          |            reeds            ||                          |
 -2          ===============================|          slab            |
 -6                     -------------|      |===========================
 -9                     |           || ste  |
-12          --vault I--|           |========
-16          ===========|           |
-20  -------------------|           |
-23  |                 ||   well    |
-26  |      cells      ||           |
-30  ===================|           |       ----------------------------
-34               ------|---------- |       |                          |
-37               |    flooded    |-|-------|                          |
-40               =================|=       |    the hollow again      |
-44                                |  pa    |                          |
-48                                =====================================
-51
```

South is right. The long stair (`steps`, not drawn) falls straight from the hollow's east bank (z −22, −3) to the water (z −79, −40.4); the shaft of iron staples (`rungs`) joins a mausoleum in the west bank to the pit of bones at −26.

On the land (`TTT` the trench with the three slabs; the wire runs to it from the gap in the south):

x -40 (left) to 14 (right), z -91 (top, north) to 2; one sign is 1.5 m across, one line 3.0 m
```
            ############
       #####............##
     ##...................##
    #.......................##
  ##..........................#
 #............................#
#............................#
#...........reeds............#
#..........................##
 #......................###
 #............##########
 #...........#
 #...........#
 #...........#
 #############
             +
              #####TTT#####
           ###.....TTT.....##
          #..................##
         #.....................#
 ######  #......................#
 #door#+ #.........slab.........#
         #......................#
         #......................#
          ##...................#
            #................###
             ##########.....#
                       #...#
                       ####
                         +
```

Between the hollows: the well and what opens off it (−12 to −40), and the pit; the two halls north of the well lie one under the other (`side_vault` −17.6, `cells` −28.8):

x -44 (left) to 19 (right), z -104 (top, north) to -18; one sign is 1.5 m across, one line 3.0 m
```
              ##########
              #........#
              #........#
              #........#
              #..cells.#
              #........#
              #........#
              #........#  ########## +##
              ##########  #........#  ##
                   +      #........#  ##
               ########   #.flooded#  ##
             ##........## #........#  ##
    ########+#...well...#+#........#  ##
  .#.......# #..........# #........#  ##
 ##........#  ####..####  ##########  ##
#..........#      #+                  ##
#....pit...#      ######              s#
#.........#            #              ##
#.........#           st              ##
 #........#            #              ##
 ##......#                            ##
   ######                             ##
      +                               ##
     #r                               ##
                                      ##
                                      ##
                                      ##
```

The last floor (−49, −46; `QQ` the second aperture):

x -26 (left) to 14 (right), z -58 (top, north) to 2; one sign is 1.5 m across, one line 3.0 m
```
                #
               pas
                #
           ##
            +
     ######TTT#####
   ##......TTT.....##
 ##..................##
#.....................#
#......................#
#........... ...........#
#..........QQ...........#
#......................#
 ##....................#
   #................###
    ##########.....#
              #...#
               ###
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

**The lantern before one.** From the trench one sees a lantern's glow on the wall of the stair, and it goes out abruptly, as round a turn. At the well's head it is there again, eighteen metres lower on the far side, passing a doorway. It is seen five times in all (below, 5), always one turn ahead, never nearer than fifteen metres, and
never with anybody. The sixth time it lies on its side at the brink of the second aperture, and burns, and that is the light the fight has.

**Vast and close.** The hollow, 37 by 40 m under the sky; the trench, 2.4; the stair, 2.4 by 2.6; the well, 18 m across and 34 deep; a brick vault one can cross in five steps; a hall of 14 by 27; a drowned one, low; the stair again; the hollow again, 15 m to the rock.

**Three shapes tried.** (a) A street of ever older tombs going down in one line: true to the "catacombs", but a line, with no picture of its own. (b) A tower built downward, a storey for every age of the dead: strong, kept as the middle of this one, but its foot was only a foot. (c) The well between two hollows. **Chosen: (c)**: the tale is of a man on the surface
and a voice beneath, at two ends of one wire; the place is now that wire, with the same stone at both its ends, and a tomb with no bottom, for the last opens on the next.

## 3. The chambers

| id | kind | outline (m) | middle (x, z) | turn | floor | springs | top | foes |
|---|---|---|---|---|---|---|---|---|
| `slab` | court | poly 2.2,−0.5 4,−7 10,−12 12.5,−22 9,−33 1,−40 −4,−41 −10,−41 −19,−38 −25,−30 −25,−17 −18,−8 −4,−6 −2.2,−0.5 | | 0 | −6 | 5 | 5 | 1 |
| `reeds` | court | poly −36,−44 −17.5,−42.3 −17,−53.5 −4,−55 6,−62 9,−76 −4,−88 −26,−86 −38,−70 | | 0 | −3.6 | 5 | 5 | 2 |
| `sunken_door` | hall | rect 7 × 9 | −31.6, −25 | 90 | −4.4 | −1.6 | −0.2 | 1 |
| `rungs` | shaft | rect 3 × 3 | −33.5, −31.6 | 0 | −26 | −2.2 | −1.9 | 0 |
| `drowned_steps` | stair | poly −5.8,−42.1 −5.8,−51.8 −15.2,−51.8 −15.2,−49.4 −8.2,−49.4 −8.2,−42.1 | | 0 | −12 | −3.6 | −3.4 | 0 |
| `well` | shaft | round 9 | −14, −63 | 0 | −40 | −9 | −6.5 | 2 |
| `side_vault` | hall | rect 8 × 14 | −14, −80.6 | 0 | −17.6 | −14.8 | −13.2 | 1 |
| `bone_pit` | cave | cave −36,−35.2 −29,−35.5 −26,−42 −25.3,−50 −24.6,−57 −25.2,−63.5 −30,−66 −37,−63 −42,−55 −42.5,−45 −40,−38 | | 0 | −29 | −22.5 | −20 | 2 |
| `cells` | hall | rect 14 × 27 | −14, −87.2 | 0 | −28.8 | −22.5 | −20.5 | 3 |
| `flooded` | hall | rect 15 × 24 | 4.6, −68 | 0 | −40.4 | −36 | −34.6 | 1 |
| `steps` | stair | rect 3.4 × 60 | 15.9, −50.5 | 0 | −40.4 | −0.4 | −0.2 | 0 |
| `passage` | stair | poly 1.2,−54.9 1.2,−44.9 −5.8,−44.9 −5.8,−42.1 −8.2,−42.1 −8.2,−47.3 −1.2,−47.3 −1.2,−54.9 | | 0 | −49 | −37.8 | −37.6 | 0 |
| `vault` | cave | poly 2.2,−0.5 4,−7 10,−12 12.5,−22 9,−33 1,−40 −4,−41 −10,−41 −19,−38 −25,−30 −25,−17 −18,−8 −4,−6 −2.2,−0.5 | | 0 | −49 | −38 | −31 | 0 |

Kept ids: `slab`, `reeds`, `sunken_door`, `drowned_steps`, `bone_pit`, `side_vault`, `passage`, `flooded`, `vault`, `steps`. New: `well`, `cells`, `rungs`.

- **`slab`**: the upper hollow. A bowl with banks 2 to 5 m high, floor at −3, its rank grass to the knee; a stench as of wet stone. Set out so that the lower one can repeat it: eleven flat slabs, nine leaning stones, four urns on pillars (one fallen), three cenotaphs (north-west, east, south-east), and in the banks five fronts of mausoleums: two west, one east, two
  north, columns and pediments half swallowed, bronze doors shut, creepers down over them. In the middle (x −6.5, z −20) one low discoloured gravestone, broad enough to sit on, the grass flattened round it. North of it the sepulchre: a trench 2.4 m broad with steps going down in it, and about it the three immense granite slabs: one lying to the west in its old place, one across the trench's far end, so that one goes in under its lip,
  one pried up and tipped over to the east. Two spades in the thrown sod. Near the third slab the ruin: two stumps, a lintel in two pieces. From the gap in the south wall to the trench, over grass and stones, the green wire.
  Light: the thin moon over the north rim, through vapour that lies in the bowl to the height of the knee, thickest at the trench. Foe: a **moon_bog_wraith** drifts from one mausoleum's door to the next along the west bank, as in a procession of one. Trap: none here. Sound: `swamp`; `line`, faint, from the trench.
  From the gap: the ramp down, the wire on it like a drawn line, the seat, the black mouth, the moon.
- **`reeds`**: the part of the burying-ground the swamp has had already. Through the broken bank on a plank: black water between hummocks, reeds higher than a man, a dead cypress with its knees about it, headstones showing to the shoulders, and the coffins that peat gives back, two of them, afloat on end. Boards on trestles lead round it in a loop. At the far north end, on the largest hummock, a table tomb: the Echo casket (`cache`).
  A **moon_bog_wraith** stands in the water among the reeds and is taken for one; a **rat_swarm** lives in the second coffin. Trap: the marsh gas, kept, in the narrowest part of the boards. A side way: nothing leads on. The wire does not come here, and that is how one learns to follow it.
- **`sunken_door`**: the mausoleum in the west bank whose door has fallen in: 7 by 9 m, four steps down, a barrel vault with the plaster off, six shelves of brass-plated coffins, a marble mourner with moss for a face. In the back wall an iron grate, and cold air through it (bolted on the other side). A **reanimated_corpse** lies on the third shelf, on the side away from the door, and gets down when one has the grate in hand.
- **`drowned_steps`**: “dripping with some detestable ichor of the inner earth”. Granite steps worn to a gutter, walls white with nitre like wet fur, a roof of slabs at 2.6 m. Something thicker than water comes from the joints and goes down with one. Ten steps from the turn the vapour still rises: here is the second gas trap (the tale's “effluence”), breathing out every few seconds; between two breaths one passes. Then the turn. No foe.
- **`well`**: a round shaft 18 m across, walled in granite blocks for the first turn, then in brown stone, then in stone with no joint to be found; corbelled over at the top, twelve metres under the grass. The stair is a shelf 3.2 m broad against the wall, clockwise, two turns and a half to the bottom, twenty-eight metres down, and it has no rail. In the middle nothing. Water falls through it in single drops, and one can count to three.
  The wire lies along the foot of the wall; at the head of the stair a loop of it hangs out over the edge and has been pulled tight. Openings go off at N −17.6, W −26, N −28.8; from each a different cold. Foes: a **reanimated_corpse** comes up the stair between the second opening and the third, slowly, one hand on the wall; a **ghoul** squats on the sill of the west one. A fall into the middle from above the second turn is death.
  Light: nothing but one's own, and the lantern ahead.
- **`side_vault`** (−17.6): the dead of the last two hundred years: a brick tunnel vault, iron shelves, lead coffins in the shape of men, some swollen, some split along the seam and empty. Low, warm, close. One **reanimated_corpse** lies in the split one on the left at the far end, behind which is what one came for: the cartridges (`box`). Light: the lantern passes outside the arch as one comes out (its third showing).
- **`bone_pit`** (−26 to −29): the dead who had no stone: a natural hollow 17 by 30 m, into which the wall of the well has fallen; a bank of bones goes down from the breach like scree, small ones on top. At its foot a floor of them, that gives. Two **rat_swarms** in it, which go round one, not at one, until one stops. In the north-east wall staples go up into a shaft, thirty metres on foot from the breach.
- **`rungs`**: the shaft: 3 m square, rough, twenty-two metres of iron staples in two lengths with a ledge between; at the top the grate of the mausoleum. It was made to get out by, and the bolt is on this side.
- **`cells`** (−28.8): the first great room, and the oldest that hands made. Two jambs lean toward each other; behind them a hall 14 m broad and 27 long, its corbelled roof 8 m up, and in both its long walls, in three tiers, sixty niches to a side, no higher than a man. In each stands one of the dead, wrapped to the neck. They are not dried; they are firm, and fat, and the linen is tight on them. A row of plain stone
  tables down the middle; on the last a coat, folded, and a book-strap (what was carried “in his pocket out of the world” is not here). Eleven niches of the lowest tier are empty. Foes: one **reanimated_corpse** walks the row of tables from end to end and back; two more stand in their niches, left and right of the fourth table, and step down when one has passed it (they are the two whose feet are dirty). Light: none but one's own: the lantern shows eight metres of them at a time.
- **`flooded`** (−40.4): at the foot of the well three steps go down into black water to the shin. A hall 15 by 24 m, four metres high, sixteen square piers without base or cap. Between them stand stone troughs 3 m long, in rows, each with its lid beside it, not on it; the lids are leaned up neatly, all to the same side. The wire goes in at one end and comes out at the other. A **moon_bog_wraith** passes from pier to pier. East, at the end of the second row, the foot of the long stair.
- **`steps`**: the way back: one stair, sixty metres long in the plan, thirty-seven high, 3.4 m broad, without a bend, slab-roofed, dry. From its foot one sees a line of moonlight no thicker than a thread, which is the joint of a stone door; from its head, afterwards, a black that one runs down into. No foe, no trap, no niche. The door is the back of the eastern cenotaph: it turns on a pin, and from outside it never did.
- **`passage`**: from the water another mouth, under another lip; steps going down, dripping; walls white with nitre; a turn, to the west. Tread for tread it is the stair one came in by. There is no gas in it. Nobody. At the turn, on the landing, lies an empty reel.
- **`vault`**: the hollow again. See 6.

## 4. The ways

| from | to | at (x, z) | sill | wide × high | state | what it is |
|---|---|---|---|---|---|---|
| `slab` | the open air | 0, −0.4 | 0 | 3 × 3, flat | open | a gap in the burying-ground's wall, between two stumps of gate-posts |
| `slab` | `reeds` | −17.3, −40.6 | −3 | 3 × 3, flat | open | a broken place in the north bank, a plank laid through it |
| `slab` | `sunken_door` | −26.1, −25 | −3 | 1.6 × 2.4, trapezoid | open | a mausoleum's front in the west bank, one bronze leaf fallen in |
| `slab` | `drowned_steps` | −7, −41.6 | −6 | 1.9 × 2.3, slab | open | the aperture, under the lip of the slab that was not moved |
| `sunken_door` | `rungs` | −33.5, −29.3 | −4.4 | 1.2 × 2.2, flat | shortcut | an iron grate, bolted from the shaft |
| `rungs` | `bone_pit` | −33.5, −34.2 | −26 | 1.2 × 2.2, broken | open | a hole through the wall of the pit |
| `drowned_steps` | `well` | −14, −52.9 | −12 | 2 × 2.5, round | open | an arch with no door |
| `well` | `side_vault` | −14, −72.8 | −17.6 | 1.6 × 2.4, segment | open | a brick arch, its iron door flat on the floor inside |
| `well` | `bone_pit` | −24.1, −62.6 | −26 | 1.8 × 2.4, broken | open | the wall of the well has fallen into the next room |
| `well` | `cells` | −14, −72.9 | −28.8 | 2 × 2.8, trapezoid | open | two leaning jambs |
| `well` | `flooded` | −4, −64.5 | −40.4 | 2.6 × 3, round | open | three steps down into water |
| `flooded` | `steps` | 13.2, −78.6 | −40.4 | 1.6 × 2.5, slab | open | the foot of the long stair |
| `steps` | `slab` | 13.4, −22 | −3 | 1.5 × 2.3, flat | shortcut | a cenotaph's false door in the east bank, stone, barred within |
| `flooded` | `passage` | 0, −55.4 | −40.4 | 1.9 × 2.3, slab | open | the same mouth, the same lip |
| `passage` | `vault` | −7, −41.6 | −49 | 1.9 × 2.3, slab | open, the mist | the aperture again, from beneath |

| chamber | climb | from | to | run (m) | what |
|---|---|---|---|---|---|
| `slab` | ramp | 0 | −3 | 8 | the path down into the hollow, 3.6 m broad, z −0.5 to −8.5 |
| `slab` | flight | −3 | −6 | 4.6 | the first steps of the tomb, in a trench 2.4 m broad cut in the hollow's floor up to its north wall (x −7, z −35 to −41) |
| `sunken_door` | flight | −3 | −4.4 | 2 | four steps down inside the door |
| `rungs` | ladder | −4.4 | −15.2 | | iron staples in the wall, to a ledge |
| `rungs` | ladder | −15.2 | −26 | | from the ledge, on the other wall |
| `drowned_steps` | flight | −6 | −10.2 | 6.4 | dripping steps, 2.4 m broad |
| `drowned_steps` | flight | −10.2 | −12 | 2.8 | round the turn, west |
| `well` | spiral | −12 | −40 | 117.8 | two turns and a half, clockwise, 3.2 m broad along the wall, no rail |
| `bone_pit` | ramp | −26 | −29 | 8 | down among the bones |
| `steps` | flight | −3 | −15.4 | 17 | the long stair, three flights of 17 m with a landing of 2 m between them |
| `steps` | flight | −15.4 | −27.9 | 17 | |
| `steps` | flight | −27.9 | −40.4 | 17 | |
| `passage` | flight | −40.4 | −46 | 8.4 | the first steps, as above |
| `passage` | flight | −46 | −49 | 4.4 | round the turn, west |
| `vault` | flight | −49 | −46 | 4.6 | up out of the trench |

## 5. The walk

1. The gap, the wire, the bowl. One may go wherever one likes here; everything is shut but one door and one hole. (Lantern, first: a glow on the stair's wall, seen from the trench's edge; gone at the first step.)
2. The steps, the breath of the thing, the turn: and then no more walls. (Second: eighteen metres beneath, across the well, it goes in at a doorway. It is the doorway of the brick vault; nobody is in it.)
3. Down, with the wall at one's left hand and nothing at the right. The brick vault; the breach and the bones. (Third: from the arch of the vault, lower, half a turn on.)
4. By the bones to the staples, up, and out by the grate into the mausoleum: first way back. Or on.
5. The hall of the standing dead: the wire does not go in there; whoever goes in goes for himself. (Fourth: from its door, straight down, small, on water.)
6. The foot. The water, the troughs. (Fifth: at the end of the hall between two piers, and it goes round a corner: the passage.) The stair to the right: first the long climb up to the thread of moonlight, the stone door, the hollow: second way back.
7. The passage: one knows this stair. One comes to its foot, and it goes up.
8. The hollow.

About 430 m on foot: eight to ten minutes the first time. By the stone door: 26 m of grass, 74 of stair, 25 of water, 20 of steps: under a minute at a run.
**Side ways**: the reeds; the brick vault; the pit; the hall of the dead. **Rest**: no Elder Sign of its own, today or now: the nearest is the road's; both ways back open into the first hollow.

## 6. The fight

`vault`: the upper hollow's outline, 37 by 40 m, floor −46, the rock over it 8 m high at its edge and 15 at the middle. Same trench, same slabs, same stones, whole.
- **Ring**: r 12, its middle (x −6.5, z −20). Today's is 23. The voice reaches 10 m and the gases 4: the ring leaves two metres of floor where neither comes, and the stones that stand just outside it (two cenotaphs, the stone doorway, four urns on pillars, at 12.6 to 14.5 m) are the stone one is told to put between. The horror is rooted; a wider ring was only a walk.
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
