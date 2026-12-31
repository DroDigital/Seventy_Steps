# The Whateley Farmhouse (`whateley_farm`)

Dunwich. Tale: "The Dunwich Horror" (H. P. Lovecraft, written 1928, Weird Tales, April 1929), read whole at hplovecraft.com. Not in the demo.

**The frame.** Metres; the entrance's doorway is (0, 0, 0); x east, z south, y up, as the player's map has the winds (the world's point is `door − (x, z)`, a half turn: the code's own north is +z). The farm's gate looks south, one goes in northward: x −40 to 24, z −112 to 0. The hill it lies against is in the north-west.

## 1. The tale's words

- “a spacious, peaked-roofed affair whose rear end was buried entirely in the rocky hillside, and whose three least-ruined ground-floor rooms had always been sufficient for himself and his daughter”
- “one of the many tool-sheds had been put suddenly in order, clapboarded, and fitted with a stout fresh lock”; “tight boarding-up of all the windows in the reclaimed section”
- “This chamber he lined with tall, firm shelving; along which he began gradually to arrange, in apparently careful order, all the rotting ancient books and parts of books”; “he tried to mend a torn black-letter page with paste prepared on the rusty kitchen stove”
- “one of the upper windows had been made into a solid plank door. It was a window in the rear of the east gable end, close against the hill; and no one could imagine why a cleated wooden runway was built up to it from the ground.”
- “the old tool-house, tightly locked and windowlessly clapboarded since Wilbur’s birth, had been abandoned again. The door swung listlessly open”; “such a stench, he averred, as he had never before smelt in all his life”
- “thinking of the door and runway, and of the cattle that so swiftly disappeared”; “yet at no time did the ramshackle Whateley barn seem overcrowded with livestock”
- “the queer stench which now seemed to trickle down from the sealed upper spaces”
- “knocked out all the partitions and even removed the attic floor, leaving only one vast open void between the ground story and the peaked roof. They had torn down the great central chimney, too, and fitted the rusty range with a flimsy outside tin stovepipe.”
- “by the bedside, whilst from the vacant abyss overhead there came a disquieting suggestion of rhythmical surging or lapping, as of the waves on some level beach”
- “Wilbur was closing all the doors and windows on the ground floor, and seemed to be taking out partitions”; “He was living in one of the sheds”; “the old bureau which served as its owner’s desk”; “No trace of the ancient gold with which Wilbur and Old Whateley always paid their debts has yet been discovered.”
- “haouse is all blowed up, with the timbers scattered raound like they’d ben dynamite inside; only the bottom floor ain’t through, but is all covered with a kind o’ tar-like stuff that smells awful an’ drips daown offen the aidges onto the graoun’ whar the side timbers is blown away”
- “the numerous whippoorwills which grow vocal on warm nights”; “they time their eerie cries in unison with the sufferer’s struggling breath”

## 2. The great shape

A house that is a lid on three low rooms. From the yard it is the biggest thing in the valley, and it has no windows: every one is boarded, every lower door barred. Its one open door is where no door should be, high in the gable, close against the hill, at the top of a ramp with cleats for hooves; and one sees it in the first minute, through the bars of a gate that is locked from the other side.
What was driven up there was driven in from the sheds. One goes the way of the cattle, as far as the gap in the slats; then over all of it, by the hayloft and the field above the roof; then down through the torn lean-to into the rock, and from the rock up into the shut rooms, where the ceiling drips. Out of them one steps on the ramp's own ground.

x from -40 (left) to 24; one sign 1.5 m, one line 3.0 m
```
15     ---------------------------------
12     |                   ||          |
 9  ---|upstairs: one void ||          |-hay-
 6  |  |                   || landing  |=====
 3  lof|kitche===board=bh===|          |-pen-
 0  |  |=gold============== =================
-3  ============
-6
```

West is left. From north to south the ground goes: field +4.7 to +8.4, against the house's back; house; yard 0.

The ground (`kitch` the kitchen; `boa` the old man's room, `boo` the books, `b` the back hall; `lof` the lean-to; `landing` is the court of the runway):

x -40 (left) to 25 (right), z -102 (top, north) to 2; one sign is 1.5 m across, one line 3.0 m
```
                           ..##########
                           ###........#
                          hay#........#
                           #+#........#
                             #.stalls.#
                             #........#
                             #........#
                             ##########
                                     +
...          #########   ########### ####
###          #boo.##.#   #.........# #..#
lof+#######  #####+#.#   #.........# #..#
... #.....#  ##+####b#   #.........# #..#
    #kitch#+ #boa.##.#   #.landing.#=pen#
    #######  ######### + #.........# #..#
       +                 #.........# #..#
   ##################### ########### #..#
 ##....................#     +       ####
#.......................###########   +
#.................................# #####
#.................................# #...#
#.................................#+#she#
#.................................# #...#
#...............yard..............# #####
#####.............................#
     #............................#
#### #............................#
#too+#............................#
     ##...........................#
       ####.......................#
           ####..................##
               #######.......####
                      ###+###
```

Above (+4.5, +4.7; the field):

x -40 (left) to 25 (right), z -114 (top, north) to -24; one sign is 1.5 m across, one line 3.0 m
```
########################################
#......................................#
#........................###############
#.......................#      +
#.......................#    ##########
#...........pasture.....#    #........#
#.......................#    #........#
#.......................#    #........#
#.......................#    #..barn..#
#.......................#    #........#
#.......................#    #........#
#########################    ##########
                                      +
    ####################             ####
    #..................#             #..#
    #..................#             #..#
    #....upstairs......#             #..#
    #..................#             lof#
    ####################             #..#
                                     #..#
                                     #..#
                                     ####
                                      +
                                    #####
                                    #...#
                                    #gar#
                                    #...#
                                    #####
```

**Vast and close.** The yard, 50 m; a tool-house; a low cow-run; the byre, under three metres; the barn, eleven metres to its ridge; the field and the whole sky; a lean-to one goes down by ladder; a hole in the rock; three rooms where a tall man stoops, with twelve metres of black over them; the ramp; and then that black itself, thirty metres long.

**The high door is seen seven times**, each time nearer or from higher, before one stands in it: from the farm's gate over the yard wall; through the bars; between the slats of the cow-run, from below and at the ramp's foot; from the hay door, level with it; from the field, over the ridge, only the ramp's end; from the back hall between planks; and from the ramp.

**Three shapes tried.** (a) The farm as a ring of buildings round a yard, the house last: true to a New England farm, and any farm. (b) The house alone, entered by its door, three rooms and up: true, and over in three minutes. (c) The beasts' way: from the sheds to the runway, and between them the house to be gone round, over, under and through. **Chosen: (c)**: the one thing in the tale's farm that is no other farm's is that door, and everything here is where it is because of it.

## 3. The chambers

| id | kind | outline (m) | middle (x, z) | turn | floor | springs | top | foes |
|---|---|---|---|---|---|---|---|---|
| `yard` | court | poly −2.5,−0.5 2.5,−0.5 14,−6 14,−44.8 −2.4,−44.8 −2.6,−51 −33.8,−51 −38,−44 −38,−25 −31,−24 −31,−12 −18,−5 | | 0 | 0 | 14 | 14 | 1 |
| `toolhouse` | hall | rect 6 × 8 | −35.6, −18 | 0 | 0 | 2.6 | 4.4 | 1 |
| `shed` | hall | rect 8 × 14 | 19.2, −34 | 0 | 0 | 3 | 3.3 | 1 |
| `garret` | hall | rect 8 × 14 | 19.2, −34 | 0 | 4.7 | 6 | 8.2 | 0 |
| `penrow` | passage | rect 6 × 28.4 | 19.6, −58.6 | 0 | 0 | 3 | 3.3 | 1 |
| `hayloft` | hall | rect 6 × 28.4 | 19.6, −58.6 | 0 | 4.7 | 6 | 8.6 | 0 |
| `stalls` | hall | rect 15 × 24 | 13, −87 | 0 | 0 | 3 | 3.4 | 3 |
| `hay_stair` | stair | rect 2.8 × 11 | 2.8, −92 | 0 | 0 | 7.4 | 7.8 | 0 |
| `barn` | hall | rect 15 × 24 | 13, −87 | 0 | 4.7 | 10 | 15.5 | 2 |
| `pasture` | court | poly 22,−100.6 22,−111 −38.5,−111 −38.5,−73.6 −30,−75.6 −1,−75.6 −1,−100.6 | | 0 | 4.7 | 17 | 17 | 2 |
| `loft` | shaft | rect 4.6 × 9 | −36.4, −66 | 0 | −3.6 | 6 | 7.6 | 0 |
| `goldcellar` | cave | cave −32.5,−61 −32.5,−55.5 −29,−54.6 −22,−54.6 −21.5,−59 −25,−62 | | 0 | −3.6 | −1.6 | −1.1 | 1 |
| `kitchen` | hall | rect 11 × 12 | −27, −59.6 | 0 | 0 | 3.2 | 3.4 | 1 |
| `boarded` | hall | rect 9 × 8 | −15.4, −57.6 | 0 | 0 | 3.2 | 3.4 | 0 |
| `bookroom` | hall | rect 9 × 7.6 | −15.4, −66.8 | 0 | 0 | 3.2 | 3.4 | 1 |
| `backhall` | passage | rect 4.6 × 16 | −7.4, −62.6 | 0 | 0 | 3.2 | 3.4 | 0 |
| `landing` | court | poly −1.4,−46.6 14.8,−46.6 14.8,−72 −1.4,−72 | | 0 | 0 | 14 | 14 | 0 |
| `upstairs` | hall | rect 30 × 19 | −18, −62.6 | 0 | 4.5 | 8 | 15 | 0 |

All twelve old ids are kept; `landing` is now what one lands on: the runway's own court. New: `toolhouse`, `garret`, `penrow`, `pasture`, `bookroom`, `backhall`, `goldcellar`.

- **`yard`**: hard mud, dock and burdock, a well with a sweep; to the left the hill's foot and a tool-house, to the right a long grey shed, ahead the house: weathered clapboards, a roof with a back like an old horse's, a tin stovepipe wired to its corner. Its west end is burst: the gable gone, ribs of rafters standing against the sky, and the timbers scattered over the yard “like they’d ben dynamite inside”: beams, sheathing, a whole window with its
  boards still nailed on. Black tar has run down the clapboards from the edge. Between them round prints a man could sit in. The strip goes off over the wall to the west. Foe: a **martense_degenerate** goes along the front wall, trying boards. Light: the moon; one yellow window, high in the shed's gable, right: somebody is in. From the gate: lit window, barred gate, ramp, high door, burst roof, from right to left, and the birds loud on the ridge.
- **`toolhouse`**: windowless, sound, clapboarded tighter than the house: the first room it was kept in. The door swings; in the staple a stout lock, burst from inside. Scraped floor, polished boards to the height of a man's waist, all round, as a calf-pen's are; a ring in the wall; a trough; and marks of small teeth, not in rows. A **rat_swarm** under the trough. Nothing to take. The stench: here no more than a breath of it.
- **`shed`**: tools, a cutter sleigh, harness for beasts there are none of, a grindstone, a row of eleven cow-bells on nails, each with a dab of the same tar. A **martense_degenerate** sits in the sleigh. Over it the garret floor, with the lamp's light through the joints.
- **`penrow`**: the way to the slaughter: a run for cattle 28 m long under the hay, six stalls a side with chains, floor worn in one groove down the middle. Its west wall is slats, and between them stands, twelve steps off, the runway, its foot in the mud, its cleats black. It leads from the last stall: a door to it is nailed over. One **martense_degenerate** crouches in the fourth stall on the left, with a chain round its own ankle, long enough.
- **`stalls`**: the byre in the barn's stone foot: low beams on posts, 3 m; the walls field-stone. A thin red cow lies dead in the only bedded stall, with small sores set about its throat, a white one beside it. Two **rat_swarms** in the bedding; a **thousand_young** stands where the bull's box is, in the dark, taller than its rails, its back pressed to the beams. Light: the hatch over the manger, a grey square with straw in it.
- **`hay_stair`**: a boxed plank stair along the outside of the stone wall, slits of moon between the boards. Nobody.
- **`barn`**: after the byre, height: threshing floor, two mows, tie-beams, a swallows' ridge eleven metres above. It is here that he read aloud. In the middle a chopping block as a desk, with a candle end; the four mow posts carry chalk: angles and curves, a boy's hand low down, the same hand higher, the same hand higher than the door. A **martense_degenerate** forks old hay from one mow to the other, and then back; another sleeps in the hay it is moving.
  Great doors stand open north to a field that lies level with this floor.
- **`hayloft`**: loose hay to the knee under the slope of the roof, twenty-eight metres; barrels of nails, a hoist wheel. Trap: the boulder's, kept, "Something unseen shoves things down the loft.": barrels, one after another, down the middle; one stands aside in the bays. Half way the hay door, open, with its beam and rope: across from it, sixteen metres off, level with the eye, is the high plank door, ajar.
- **`garret`**: he “was living in one of the sheds”. Under the slope a room with a lamp lit. Two beds end to end, made up as one; under them a pair of boots that are not made for feet; clothes cut and let out and let out again, all with a fringe of coarse black hair inside the waist; on a nail, the coat. An old bureau for a desk, ruled ledgers, ink still wet. Birds' feathers on the sill. Nobody. He is over there, with the lamp burning here, as he has always gone. Echo casket (`cache`)
  beneath the bureau. A door on an outside stair to the yard, bolted within: first way back.
- **`pasture`**: out of the barn's upper doors into air: a stony field that climbs west behind the barn and along the back of the house, whose roof comes down into the hill there like an eyelid: one can lay a hand on the shingles. From its height (+8.4) one looks over ridge and yard to the gate; and at the west end down into the burst roof: black, and something in it goes in and out like a small sea on a beach. Two rows of hides on a fence, with holes. A **mi_go** stands on the wall at the top,
  looking at the house also; a **martense_degenerate** digs. Below, at the corner, the lean-to's roof is torn.
- **`loft`**: down through it: a lean-to between house and rock, three floors of a ladder: the torn top (+4.7), a deck (0), a cut in the rock (−3.6). Slab wood, old doors, eel-pots. From the deck a cupboard's back can be kicked through into the kitchen. If one does not see that, there is the cut.
- **`goldcellar`**: under the kitchen hearth, hacked out of the hill, 2 m high at the best: crocks, a cradle with the bottom out, and at the end four small chests, three empty, the fourth with the old gold: big thin coins, foreign, bitten: the spoil (`hoard` small: 600). A **rat_swarm** keeps it.
- **`kitchen`**: the first of the “three least-ruined ground-floor rooms”. 11 by 12 m, low, soot-brown; where the great chimney was, a square of raw floor, patched, and before it the rusty range, its tin pipe going out through a pane; on it a pot of paste with a skin on it. A black-letter leaf lies weighted with a spoon, half mended. The *Woodsman's Axe* (`weapon`) in the block by the wood-box. The ceiling is black, sags, and drops one drop in a while. The only door of the ground floor, with a timber across: take it off:
  second way back, on the yard. A **martense_degenerate** stands on the table with its ear against the ceiling.
- **`boarded`** (words: THE BOARDED ROOMS): where the old man died. A bed, a chair at each side: a high one, a low one; a doctor's bottle; the clock stopped; one window, planked. It is quiet enough here to hear it: right over the bed, a breath long, in; and out. No foe. The cartridges (`box`) in the drawer of the night-stand.
- **`bookroom`**: three walls of tall firm shelves, plank and square nails, and in them, in careful order, rotting books and parts of books; the fourth wall is the hill, living rock, sweating. Slips in two hands. On the reading-shelf at the height of a man's chest a place worn bright by elbows; and a second, at the height of a very tall man's. A **rat_swarm** in the lowest shelf, in a nest of black-letter. Behind the last case, not flush with the wall, a door.
- **`backhall`**: a passage 16 m long on the house's east side, all its doors and windows closed with planks from this side, one over another, by someone who did not know when to stop. Between two boards: the runway. A door with four planks to break.
- **`landing`** (words: THE BOARDED UPSTAIRS): the runway's court: mud between the back hall, the slats and the hill, 16 by 25 m. Nothing in it but the ramp: 2.6 m broad and 12 long, heavy planks on trestles, cleats, brown and polished in the middle by hooves going up. None ever came down: the cleats are worn on one side. At the south the barred gate: lift the bar: third way back, the short one. No foe, no trap; the birds are silent all at once as one sets foot on it.
- **`upstairs`**: see 6.

## 4. The ways

| from | to | at (x, z) | sill | wide × high | state | what it is |
|---|---|---|---|---|---|---|
| `yard` | the open air | 0, −0.4 | 0 | 4 × 3.4, flat | open | the farm's gate, off its hinges |
| `yard` | `toolhouse` | −31.8, −18 | 0 | 1.5 × 2.2, flat | open | a sound new door, its padlock burst outward |
| `yard` | `shed` | 14.6, −34 | 0 | 2.6 × 2.6, flat | open | a sliding door, half back |
| `garret` | `yard` | 14.6, −37.2 | 4.7 | 1.2 × 2.2, flat | shortcut | a door at the head of an outside stair, bolted within |
| `shed` | `penrow` | 19.2, −42.7 | 0 | 1.6 × 2.3, flat | open | |
| `penrow` | `stalls` | 18, −73.9 | 0 | 1.8 × 2.4, flat | open | |
| `penrow` | `landing` | 15.7, −58 | 1.1 | 3 × 1 | window | a slatted cattle-window |
| `stalls` | `hay_stair` | 4.8, −89 | 0 | 1.4 × 2.3, flat | open | the ground passage of the barn's west side |
| `hay_stair` | `barn` | 4.8, −96 | 4.7 | 1.6 × 2.4, flat | open | up on the threshing floor |
| `barn` | `hayloft` | 19.6, −73.8 | 4.7 | 1.6 × 2.4, flat | open | |
| `hayloft` | `garret` | 19.4, −42.7 | 4.7 | 1.4 × 2.2, flat | open | under the same roof, a plank door |
| `hayloft` | `landing` | 15.7, −66 | 5.6 | 1.8 × 1.8 | window | the hay door: hoist beam and empty air |
| `barn` | `pasture` | 9, −99.8 | 4.7 | 4 × 4, flat | open | the great doors, uphill side: a cart drives in from the field |
| `pasture` | `loft` | −36.4, −72.1 | 4.7 | 1.5 × 2.2, broken | open | where the lean-to roof is torn |
| `loft` | `goldcellar` | −33.3, −61.8 | −3.6 | 1.3 × 2.2, broken | open | behind a stack of boards |
| `loft` | `kitchen` | −33.3, −64.4 | 0 | 1.3 × 2.2, flat | shortcut | a cupboard's back, nailed from the kitchen, kicked out from the loft |
| `kitchen` | `yard` | −27, −52.3 | 0 | 1.5 × 2.3, flat | shortcut | the only ground-floor door: a timber across it, inside |
| `kitchen` | `boarded` | −20.7, −57.6 | 0 | 1.3 × 2.2, flat | open | |
| `boarded` | `bookroom` | −15.4, −62.3 | 0 | 1.3 × 2.2, flat | open | |
| `bookroom` | `backhall` | −10.3, −66 | 0 | 1.2 × 2.2, flat | open | behind the last bookcase |
| `backhall` | `landing` | −3.2, −57 | 0 | 1.2 × 2.2, flat | open | nailed up from inside with four planks (they break) |
| `landing` | `yard` | 5, −45.7 | 0 | 3 × 2.6 | shortcut | the barred gate of the runway's court |
| `landing` | `upstairs` | −2.2, −66 | 4.5 | 1.8 × 2.6, flat | open, the mist | the plank door in the rear of the east gable end |

| chamber | climb | from | to | run (m) | what |
|---|---|---|---|---|---|
| `yard` | flight | 0 | 4.7 | 6.8 | the outside stair of the shed, along its west wall, z −30.2 to −37 |
| `hay_stair` | flight | 0 | 4.7 | 7 | plank treads, one side open to the wall's cracks |
| `pasture` | ramp | 4.7 | 8.4 | 14 | the field, rising west behind the barn |
| `pasture` | ramp | 8.4 | 4.7 | 14 | and down again to the lean-to's roof at the house's north-west corner |
| `loft` | ladder wood | 4.7 | 0 | | from the torn roof to the deck at the kitchen's height |
| `loft` | ladder wood | 0 | −3.6 | | and into the cut in the rock |
| `landing` | ramp | 0 | 4.5 | 11.8 | the cleated runway, 2.6 m broad, up from the east, x 10.4 to −1.4 |

## 5. The walk

1. The gate, and the picture: a light, a ramp, a door, a burst roof. The gate of the runway is barred on its other side. The house's door does not give.
2. The tool-house, if one likes. The shed; steps overhead, and none. The cow-run with the ramp behind the slats. The byre.
3. Up, into height. The chalk. A choice: south through the hay with things coming down it, to the high window's view and the lit room (casket, a stair back to the yard); or north, out into the field.
4. The field: round behind the barn, up, along the roof; the look into the void from above; the torn lean-to.
5. Down the ladder. The cupboard's back, or the cut and the gold.
6. The three rooms, one after another, and the sound over them.
7. The planks of the back hall; the ramp from beneath; the bar off the gate.
8. Up the runway.

About 380 m on foot: seven to nine minutes the first time. By the gate: 46 m of yard, 9 of court, 12 of ramp: under half a minute. **Side ways**: tool-house; hayloft and garret; gold. **Rest**: no Elder Sign of its own, as today: the nearest is the hills' own, a hundred and fifty metres north-west.

## 6. The fight

`upstairs`: everything between the ground floor's ceiling and the roof: 30 by 19 m, floor at +4.5, eaves at 8, ridge at 15. Tie-beams were sawn off, and their stubs are left; there was an attic, whose joist-ends are left, a row of black teeth on the long walls at half height; in the middle a square hole's scar, planked, where the chimney was. Every window boarded, and in every board on the inside a clean round place, waist-high to shoulder-high, licked down to the grain.
- **Ring**: r 9, its middle (x −14, z −62.6): half of the void's length, all its breadth but a pace. His blows want it: hands and feelers are short, his words are thrown, the sabbath's marks fall within six metres, his bleat is to be answered with something between; for that three posts of the old frame still stand outside the ring's edge, and the bulk of the stair-head, planked over.
- **Floor**: broad old boards, black, tacky, with the great swirl of something that lay here ten years and turned in its sleep. Off one edge it drips. No disc.
- **The burst end**: the west third of the roof and the whole west gable are gone from 1.3 m above the floor upward: ribs, hanging boards, sky. The one beam is the moon's: in through it, low, along the whole length of the house, to the plank door, so that who comes in by the door stands in it, and he between one and the moon: too tall. (A gap one sees sky through, no way and no window on another place: a kerb of broken wall is left, and beyond it stand the ribs.)
- **What stands there**: his desk is in the shed. Here: at the far end, under the ribs, outside the ring, the only furniture of the void: a trough 4 m long made of doors; hooks; ropes; the bars of a pen broken outward. Chalk on the sound part of the roof's slope, taller than chalk is reached.
- **What it does**: at `roused` every whippoorwill outside begins, on the time of his breath; at `gable` boards fall from the west end; at `end` they stop, wait, and go off cheated.
- One way in, by the high door, with its mist. The vial rises on the boards, in the moon.

## 7. The outside

From a hundred metres: a long roof growing out of a hill, black, with a bite out of it on the left; a lit square on the right, low; a barn behind; birds. The house is as big as it looks: 36 by 19 m, clapboard gone silver, sills of dressed field-stone, its north side not there: the hill is. Barn: vertical boards, grey, stone foot, great doors on the hill side. Shed and cow-run in one line with the barn. No chimney: the tin pipe. The strip leaves over the west wall.

## 8. Kept

The name; all twelve room ids; entrance; boss and his vial, *Silver Vial of the Boarded Rooms*; the words THE BOARDED ROOMS in `boarded` and THE BOARDED UPSTAIRS in `landing`; the *Woodsman's Axe* in `kitchen`; the loft's trap with its sentence; the shortcut `loft` to `kitchen`; the echoes and cartridges of `boarded` (the casket is the garret's now, the cartridges stay); "somebody lights the lamp at the farm" and "he has left off his coat" (the diary's errand): it hangs in the garret;
"Whateley farm boarded up since the boy died"; the bestiary's reading aloud in the barn; sounds `farm`, `boarded`, `above`, `lapping`, `wilbur_whateley/*`.

## 9. Invented, fitting

- "Big house, little house, back house, barn": New England farms joined house, sheds and barn in one line so that a man need not go out in snow. Here the line has a gap where the ramp is.
- The bank barn: a cart drives in at the threshing floor from the hill, beasts go in under it from the yard. It gives the way up and over.
- The house is a third longer than any true one of its kind (theirs 14 m), because a thing the size of a barn grew in it; the tale calls it spacious.
- The gold's hole; the garret's bed of two beds; the chain; the hides; the licked boards; the chalk that climbs with the boy.

## 10. Surfaces

Clapboard, silver-grey, unpainted for a century, tar in long tears under the west edge; new pine boards over windows, yellow-grey; barn boards, vertical, with light between them; field-stone foundations; hewn oak posts, adze marks; plaster on split lath, brown with smoke, bellied and dripping; wide pine floors, scrubbed below, black and tacky above; living gneiss in the book room and the cut; sour field, stones; yard mud.

## 11. Sounds, and words

As today. `lapping` is the place's one sound: outside a doubt, in the three rooms right overhead and located, in the void itself all round and then not there. Wanted: cleats under boots; planks broken; one slow drip on a bed's quilt. Words: the two that are there.
