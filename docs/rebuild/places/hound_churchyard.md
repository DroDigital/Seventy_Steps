# The Old Churchyard (`hound_churchyard`)

Arkham. Tale: "The Hound" (H. P. Lovecraft, written 1922, Weird Tales, February 1924), read whole at hplovecraft.com. In the demo: no title of a tale and no
name out of one may be written on its screen beyond what stands there today.

**The frame.** Metres; the entrance's doorway is (0, 0, 0); x east, z south, y up, as the player's own map has the winds. (The code's `DIRS` has north on +z and draws +x to
the left: a point of this plan is the world's `door − (x, z)`, a plain half turn, nothing mirrored.) The gate looks north, one goes in southward: the ground is x −40 to 24, z 0 to 96.

## 1. The tale's words

The churchyard (the game has one place for the tale's two, the churchyard and the house with its museum, and has had since the beginning):
- “the dark rumour and legendry, the tales of one buried for five centuries, who had himself been a ghoul in his time and had stolen a potent thing from a mighty sepulchre”
- “the pale autumnal moon over the graves, casting long horrible shadows; the grotesque trees, drooping sullenly to meet the neglected grass and the crumbling slabs; the vast legions of strangely colossal bats that flew against the moon”
- “the antique ivied church pointing a huge spectral finger at the livid sky; the phosphorescent insects that danced like death-fires under the yews in a distant corner”
- “the odours of mould, vegetation, and less explicable things that mingled feebly with the night-wind”; “the gently moaning night-wind, and the strange, half-heard, directionless baying”
- “he whom we sought had centuries before been found in this selfsame spot, torn and mangled by the claws and teeth of some unspeakable beast”
- “we delved in this ghoul’s grave with our spades”; “a rotting oblong box crusted with mineral deposits from the long undisturbed ground. It was incredibly tough and thick”

The house over the museum:
- “the great stone house where we jointly dwelt, alone and servantless”; “a few rooms of an ancient manor-house on a bleak and unfrequented moor”
- “a large, opaque body darkened the library window when the moon was shining against it”; “we found in the soft earth underneath the library window a series of footprints utterly impossible to describe”
- “the hordes of great bats which haunted the old manor-house in unprecedented and increasing numbers”

The museum:
- “It was a secret room, far, far underground; where huge winged daemons carven of basalt and onyx vomited from wide grinning mouths weird green and orange light, and hidden pneumatic pipes ruffled into kaleidoscopic dances of death the lines of red charnel things hand in hand woven in voluminous black hangings.”
- “sometimes the scent of pale funeral lilies, sometimes the narcotic incense of imagined Eastern shrines of the kingly dead”
- “Around the walls of this repellent chamber were cases of antique mummies alternating with comely, life-like bodies perfectly stuffed and cured by the taxidermist’s art, and with headstones snatched from the oldest churchyards of the world. Niches here and there contained skulls of all shapes, and heads preserved in various stages of dissolution.”
- “Statues and paintings there were, all of fiendish subjects”; “A locked portfolio, bound in tanned human skin”; “nauseous musical instruments, stringed, brass, and wood-wind”; “a multitude of inlaid ebony cabinets”
- “The jade amulet now reposed in a niche in our museum, and sometimes we burned strangely scented candles before it.”
- “there came a low, cautious scratching at the single door which led to the secret library staircase”
- “after destroying by fire and burial the rest of the impious collection in the museum”

The amulet, and what is under the grave:
- “the oddly conventionalised figure of a crouching winged hound, or sphinx with a semi-canine face … exquisitely carved in antique Oriental fashion from a small piece of green jade”; “the ghastly soul-symbol of the corpse-eating cult of inaccessible Leng”
- “I attacked the half-frozen sod with a desperation partly mine and partly that of a dominating will outside myself. Excavation was much easier than I expected”
- “crouched within that centuried coffin, embraced by a close-packed nightmare retinue of huge, sinewy, sleeping bats, was the bony thing my friend and I had robbed”
- “Madness rides the star-wind … claws and teeth sharpened on centuries of corpses … dripping death astride a Bacchanale of bats from night-black ruins of buried temples of Belial.”

## 2. The great shape

A churchyard with one opened grave in it, and the grave has fallen through. In the first minute one stands at its rail and looks down through the earth on a moonlit
floor and a black coffin, twenty-five metres beneath one's boots. The whole way after that is the way round to that floor: through the church, behind the books, down
a stair as deep as the spire is high, through the museum, along the dead, and back under one's own first steps to where the moon comes in by the grave.

**What answers what.** Above, the spire, “a huge spectral finger”; under the church, the stair-well, the same finger pointing down. Above, the ring of trees round the grave;
beneath it, the ring of black piers. The museum lies under the choir, and the catacomb under the nave, as long as the church is.

The numbers: 1 `lychgate`, 2 `tombs`, 3 `church`, 4 `tower`, 5 `mausoleum`, 6 `library`, 7 `vault_steps`, 8 `museum`, 9 `charnel`, 10 `catacomb`, 11 `catafalque`, 12 `ossuary`, 13 `delving`, 14 `robbers`, 15 `grave`, 16 `dromos`, 17 `coffin`. A letter is 1.5 m, a line 3 m in the plans and 1.5 m in the section.

```

                                            ---------
                                            |       |
                                            |       |
                                            |       |
      |                                    ||       |
      |                                    ||       |
      |                                    ||       |---------
      |                                    ||       ||       |
      |                  2                 ||   3   ||   6   |
      ________________________________________________________

               ------------------------
               |                      |
               |                      |
               |                      |
               |                      |
               |                      |             -----------
               |                      |             |         |
               |                      |             |         |
               |                      |             |         |
               |                      |       ----- |         |-----
       ---------                      |       | 10| |    8    || 9 |
       |       |                      |       _____ ________________
-------|       |                      |
|     ||       |                      |
|  14 ||   16  |           17         |
_______________________________________
```

The section is cut north to south (the gate is left of it); the stair-well (`vault_steps`) stands east of the library and joins 0 to −20, the bier-house shaft (`grave`) north of the
temple and joins −25 to 0, the lift behind the altar joins −20 to 0. The temple's crown opens into the yard at x −8, z 40.

Above the ground (north is up; `~` the fallen grave, `+` a way, `=` a deck, `@` a winding stair):

```
                       #..++..#
                   ##===..++..#
                   #==15++.1..#
            ########====..++..#####
      ##..................++............##
 #.......................................#
#........................................##
#.........................................#
#.........................................#
#.........................................#
#..........................................#
#.........................................##
#....................2....................##
#....................~....................##
#....................~~...................#
#.........................................#
#.........................................#
#.........................................#
##.......................................##
 #.......................................#
 #......................................#
 #.....................................#
    ###................++.........####
     #.....#...........++...........######
     #..4.+++..........3...........++11###
     #....+++......................++++###
      ######....++........++........#
            #...++...##...++...######
            #...5....##........@@@#####
            #........##....6.+++7@#####
            #........##........########
                      #........# ###
```

Beneath (floors at −20 in the south, at −25 in the north):

```
            #........####
        #...+++....+++...#
      #.....+++..14+++.15#
      #..........++..####
      #....#   #.++..#
     ##...#    #.....#
     ##...#     #..16.#
      #....#    #.+++..####
      #.13.#   #..+++.........#
     #.....##...................#
    #.....##.....................#
    #.....#.......................#
   ##...###........................#
    #....#............17...........#
    #....##........................#
    ##...##........................#
   ##@++..#.......................#
 #@@@@++.........................#
#@@@@@@::......................#
#@@@.::12:....###...........##
#@@@@:::::....#       ##
#@@@@@@@@::..#
  #@@@@@++:.#
     #..++...........................#....#
     #...............10............+++++11#
     #........++.....................#....#
         #....++................#
         #......................#.....#
         #....................++++.....#
         #...........8........++++@7...#
         #......................#.....#
         #..............++......#
                     #..++...#
                     #...9...#
                     #.......
```

**Vast and close.** Gate (5.6 m high, 7 broad), then the yard (62 by 55 m of sky); the church (13 m high, 36 long), then the library (one can touch its vault); the well (20 m
of eye), then the museum (9.5 m high); then the catacomb, 44 m long and 3.8 high; the bone-drum (13 m); the crooked tunnel (under 3 m); and then the temple, 21 m from floor to grave.

**Seen from where.** From the grave's rail, looking south at the lens's steepest (60 degrees): the floor from seven to fourteen metres south of the middle, the coffin before the far wall, now and
then a bat. From the ringers' floor: the whole yard, the way one came, the hole with its fence like an eye. From the well's head: a faint green and a faint orange, twenty metres down. From the catacomb's middle: a small
lamp at the far east end, which is the lift. From the temple: the sky, a leaning headstone at the brink, the place where one stood.

**Three shapes tried.** (a) The manor on its moor with the churchyard behind it: two buildings side by side, and nothing to pull the eye through the ground; it gives up the church. (b) A church turned
upside down: a buried nave under the nave, spire down: a strong picture, but no word of the tale, and its floors are ceilings nobody could walk. (c) The fallen grave with the way round to it. **Chosen: (c)**, for the
tale is of one grave opened, closed and opened again, and here the player sees the last room first, and is drawn down to it as its robbers were.

## 3. The chambers

Kept ids: `lychgate`, `tombs`, `mausoleum`, `vault_steps`, `catacomb`, `robbers`, `ossuary`, `charnel`, `coffin`, `grave`. New: `church`, `tower`, `library`, `museum`, `catafalque`, `delving`, `dromos`.

- **`lychgate`** *hall; rect 7 × 8; high 3.2, roof truss +2.4; floor 0; middle (0, 4.5).*
  a roofed corpse-gate of the 1600s. Four oak posts a side on brick plinths, tie-beams, a steep hipped roof of worn tiles open to its rafters. Two stone benches along the sides, and between them, on the axis, the long
  low coffin-stone where bearers set their burden down; the parish bier stands on it, wheels rusted, its straps cut. West side: the plank door of the bier-house, shut; a line of light under it (the lantern in the shaft). No foe.
  From the outer door one sees through the inner posts, as in a frame: the grave's fence and a leaning stone, black against a pale patch of grass, and to the right and behind it the spire.
  *Stands*: `bier_parish` at (0, 4.6): on the coffin-stone, in the middle; `bench_stone_a` × 2 at (−2.9, 6.8), (2.9, 4.6): along both sides.
- **`tombs`** *court; poly, about 61 × 55 (x × z); high 8, roof sky; floor 0; middle (-8.1, 37.3).* Corners (x, z): (-6, 9.6); (7, 9.6); (20, 13); (22.5, 30); (21.5, 50); (17, 62); (3, 64.8); (-24, 64.8); (-36, 62); (-38.5, 44); (-37.5, 16); (-22, 10.5). The fallen grave: a hole down into `coffin`: about x -11.0 to -5.0, z 35.5 to 44.5.
  the yard. Walls of field stone 2 m high under ivy; grass to the shin, sunk paths of brick. The ground falls a hand's breadth toward the hole from every side, and the stones lean with it: the nearer, the further.
  *The grave* (x −8, z 40; an oval 6 by 9 m, long side north to south): torn sod for a rim, black earth cut clean by spades on its north end and slumped everywhere else, roots hanging, the edge of a broken dome a metre beneath the turf. A fence of
  iron rails 1.1 m high all round, set in fresh mortar, lower than a man and higher than a stumble; one spade stands in the heap of thrown earth at the north end, a second lies snapped. The dead ghoul's own slab, a thick dark ledger 2.6 m long, has tipped at the south
  brink and hangs half over it. Round it, eight to twelve metres off, four drooping trees whose boughs reach the grass.
  *East half*: rows of slates and sandstones, box tombs with a side fallen in; a dead vulture's feathers by the earth-heap (“a lean vulture darted down”; feathers only). *South-west corner* (x −30, z 55): two old yews grown into one roof, under it table tombs
  and the only moving lights of the yard, the insects “that danced like death-fires”: twenty specks, dim, none higher than a metre.
  Light: the moon, low in the south-west behind the spire, so that every stone's shadow runs long toward the gate and the east wall. Foes: a **ghoul** in the east half with its arms in a box tomb, back to the path; a second going from slab to slab along the west wall, listening with its
  head on the stone; a third lying in wait under the yews. The path from the gate to the grave and on to the church door is free of them unless one makes a noise. Sound: `hound_churchyard/yard`; now and then the baying, from no side.
  *Stands*: `fence_iron_a` × 10 at (−6.27, 34.67), (−3.47, 36.71), …, (−9.73, 34.67): round the fallen grave, lower than a man; `tree_drooping_a` × 4 at (−1.25, 31.96), (0.04, 46.75), (−14.02, 48.6), (−16.04, 33.25): about the grave, each turned otherwise; `ledger_ghoul` at (−8.2, 45.1): tipped over the south brink; `yew_double` at (−30, 56.5): two grown into one roof; `grave_table_a` × 4 at (−32.4, 53), (−27.4, 58.4), (3.4, 20), (4.6, 52): under the yews and by the path; `grave_slate_skull_a` × 7 at (9, 18), (9, 23), …, (9, 48): the first row of the east half; `grave_slate_skull_a` × 7 at (12.4, 20), (12.4, 25), …, (12.4, 50): the second row; `grave_slate_urn_a` × 10 at (18, 17), (18.09, 20.67), …, (18.8, 50): along the east wall; `grave_tablet_a` × 9 at (−18, 18), (−24, 24), …, (−33, 40): scattered; `grave_broken_a` × 7 at (−1, 34), (−14.6, 36), …, (−35.8, 45): near the hole, leaning to it; `grave_box_a` × 3 at (15.4, 24), (14.6, 30.2), (15.6, 41): the ghoul's is the middle one; `cross_stone_a` × 4 at (−30, 17), (−33.4, 21.6), (−26.4, 14.6), (−22, 20): north-west; `statue_hooded_a` at (0, 62.6): by the church door; `tools_a` at (−6.4, 32.8): at the heap of thrown earth, north of the hole.
  *Foes*: `ghoul` at (13, 29, y 0): its arms in a box tomb, back to the path. `ghoul` at (-35, 27, y 0): going from slab to slab along the west wall, its head on the stone, listening. `ghoul` at (-30, 55, y 0): lying in wait under the yews.
- **`church`** *hall; apse 11 × 36; high 8, roof barrel +5; floor 0; middle (-4, 72); turn 90.*
  a brick village church of the old Dutch kind: one aisle, a timber barrel vault (13 m) whose boards have come down over the east bays, the ground a pavement of nothing but grave slabs, cheek by cheek, from wall to wall. Tall pointed windows, four a side,
  their lead sagging, ivy in through the south ones. Brass chandelier fallen in the crossing, one still hanging and turning. A pulpit with its sounding-board on the south side; box pews thrown to the walls to clear a lane from the north door to the altar: something heavy was carried along here,
  often. Death-boards (black lozenges with bare fields) on both walls. Eleven floor slabs have been lifted and laid on their neighbours; under each a square of dark no deeper than a coffin.
  Foes: a **reanimated_corpse** in the front pew, sitting with its hands on the rail as at a service, and up when one is past the pulpit; a **ghoul** half in an opened floor-grave by the tower arch. Light: moon through the south windows in five long bars across the lane. East, behind the altar table: an iron grille, a
  black shaft with a hanging chain, and a lantern far down in it. From the door: the bars of moonlight, one beyond another, to the grille.
  *Stands*: `pulpit_dutch` at (−6, 76.2): south wall, second window to third; `kroon_brass` × 2 at (−13, 72), (−3.4, 73.6): one hanging in the third bay, turning; one fallen before the pulpit; `deathboard` × 2 at (−18, 67.2), (6, 67.2): high on the north wall, 4 m up; `deathboard` × 2 at (−12, 76.8), (4, 76.8): high on the south wall; `pew_a` × 5 at (−20, 67.6), (−17, 67.6), (−14, 67.6), (−11, 67.6), (−8, 67.6): thrown to the north wall; `pew_a` × 3 at (−17, 76.4), (−13.2, 76.4), (−9.4, 76.4): thrown to the south wall; `pew_a` × 4 at (−2.4, 74.4), (−0.6, 74.4), (1.2, 74.4), (3, 74.4): still in place before the pulpit; `rubble_brick_a` × 2 at (7, 69), (9, 75): under the fallen boards.
  *Foes*: `reanimated_corpse` at (-2.4, 75, y 0): in the front pew, its hands on the rail; up when one is past the pulpit. `ghoul` at (-19.6, 74.6, y 0): half in an opened floor-grave by the tower arch.
- **`tower`** *shaft; rect 6 × 6; high 16, roof flat +1; floor 0; middle (-27.4, 72).* Decks: floor at +9 (open under), x -30.4 to -24.4, z 69 to 75: the ringers' floor; ladder at (-29.6, 72) from 0 to +9.
  6 m square and 17 m high inside, bare brick, bell-ropes' ends still knotted up out of reach; oak ladder on the west wall to the ringing floor (a deck at +9 over the whole tower but for the ladder's hatch and a 1.4 m well for the ropes). Up there: the ringers' bench, a row of
  leather mufflers on pegs, bats asleep in the beams over it by the hundred (dressing, and they go out by the louvres when one comes up). The look-out opens north over the yard: this is where one sees the hole whole, with the moon lying in it. Find: the Echo casket (`cache`), on the bench. No foe.
  *Stands*: `ladder_wood_a` at (−25, 70): spare, against the wall; `casket_echo_a` at (−25.4, 74.3), y 9: on the ringers' bench.
  *Finds*: an Echo casket at (-25.4, 74.3, y 9): on the ringers' bench.
- **`mausoleum`** *hall; rect 10 × 8.5; high 4.5, roof groin +1.9; floor 0; middle (-15.5, 84).*
  the burial chapel of the church's patrons, a brick groin vault on corbels. In its middle the “mighty sepulchre” itself: a Netherlandish tomb in two storeys, above on a slab the lord in his winding-sheet with his feet to the east, beneath him between the balusters the same man as the worms have
  him. Its lower grille is wrenched out, from the inside. Two **ghouls** eat at the far side of it, off the steps, and do not look up until one is by the sepulchre or strikes. Three wall-tombs in shallow niches; a rusted funeral helm. Light: one small round window west, moon on the marble sheet. Find: the
  ordinary spoil of the parish strong-box, broken open. A dead end, worth it for the thing in its middle.
  *Stands*: `tomb_transi` at (−15.5, 84): in the middle, feet to the east; `gate_iron_a` at (−14.2, 80.3): the wrought gate, open; `deathboard` × 2 at (−10.8, 82), (−10.8, 86): on the east wall, 3 m up; `statue_hooded_a` at (−19.6, 80.8): in the corner; `chest_iron_a` at (−19.7, 87.4): the parish strong-box.
  *Foes*: `ghoul` at (-12.4, 82.6, y 0): eating at the far side of the sepulchre. `ghoul` at (-12.4, 85.6, y 0): eating beside it.
  *Finds*: the parish strong-box: ordinary spoil at (-19.7, 87.4, y 0): broken open.
- **`library`** *hall; rect 9 × 13; high 2.6, roof groin +1.7; floor 0; middle (0, 85.5).*
  the parish's chained library, two low aisles of brick groins on two round piers, vault at 2.6 to 4.3 m, whitewash gone brown. Six reading-presses, sloping desks with a rod and chained books; “We read much in Alhazred’s Necronomicon” at the fourth: its chain has been filed through, the place on the desk is empty and
  clean. The friends' own things among it: two wing chairs at a cold hearth, a decanter, a phonograph horn, a violin case. The floor is of old red tiles, and across nine of them, from under the south window to the swung-out press, go prints pressed into the clay before it was ever fired: a dog's, larger than any dog's.
  South window: broken from without; earth and the same prints below it. East wall: one press stands out from the wall on an iron pivot, and behind it a stair begins. Light: the moon in the south window, on the tiles; the faintest green on the edge of the swung press. No foe: the quiet room. Sound: one chain, swinging.
  *Stands*: `press_chained` × 3 at (−2.6, 81.6), (−2.6, 84.5), (−2.6, 87.4): in the west aisle; `press_chained` × 2 at (2, 81.6), (2, 89.6): in the east aisle; `press_chained` at (3.4, 86.9): swung out from the wall before the stair; `tile_prints` × 2 at (0.2, 90.6), (1.4, 88.4): end to end from the south window toward the swung press; `chair_wing_a` × 2 at (−3.2, 89.2), (−2.2, 91): at the hearth; `chimneypiece_marble_a` at (−4.2, 90.2): west wall, cold; `candlestick_brass_a` × 2 at (−2.4, 84.4), (2, 81.4): on the desks; `table_round_a` at (−1.4, 89.8): the decanter on it.
- **`vault_steps`** *stair; round, r 4.3; high 23, roof truss +2; floor -20; middle (11.4, 85.5).* Decks: floor at 0 (open under), x 7.2 to 9.8, z 85.5 to 87: the head; spiral about (11.4, 85.5), r 1.6 to 4.1, from 0 to -20, begins at bearing 270°, sweeps 1440°.
  a brick well 8.6 m across with an open eye of 3.2 m and a stair of blue stone round it, four turns clockwise to −20, a rope for a hand-rail through iron rings, a low kerb at the eye. The brick is the church's for one turn; then older, rough, yellow-black stone with no mortar at all. Four niches with dead candle-ends; in the third
  turn the wall is scored by four parallel cuts at the height of a man's chest, going down. The light comes up from the bottom, green on one side of the steps and orange on the other, and grows. No foe. Sound: `pipes`: a breath in the wall, long, then none.
- **`museum`** *hall; rect 14 × 30; high 6.5, roof barrel +3; floor -20; middle (-10.5, 85.5); turn 90.*
  the secret room. A barrel vault of black-painted plaster 14 m broad, 30 long and 9.5 high on engaged half-columns of black marble. Down each side, between the columns, by turns: a case, a headstone, a niche. Six daemons in pairs stand out from the walls at x 0.5, −8 and −15.5, 3.4 m high on their haunches, wings up, chins on the vault's springing: three of
  basalt, three of banded onyx; the first two pairs still give their light, low, one green, one orange each; the third pair is dead and one of it lies on its face. Between the pairs hang the black hangings with the lines of red things hand in hand, and the pipes behind lift them one after another, the length of the room, about once in a quarter of a minute.
  The east half is whole: ebony cabinets, their drawers pulled out and empty (“thank God I had the courage to destroy it”); a table with the instruments; the portfolio, locked, on its stand; a mummy in every second case. The west half is what the fire and the burial left: charred hanging-rods, glass run down into tears, plaster off the vault in one great scab, and at x −19 in the north wall the breach.
  Four of the cases never held mummies: iron stands with straps, made to keep a body upright. Two are empty. In the two nearest the breach the straps hold **reanimated_corpses**, “perfectly stuffed and cured”: they stand as exhibits until one has gone by, then step down. Middle floor clear, 7 m broad. Light: the daemons' only. From the door: two rows of wings, green, orange, green, orange, and then black.
  *Stands*: `daemon_basalt` × 3 at (0.5, 80.2), (−8, 80.2), (−15.5, 80.2): north side; the light of the western one is dead, and it lies on its face; `daemon_onyx` × 3 at (0.5, 90.8), (−8, 90.8), (−15.5, 90.8): south side; the western one is dead; `hanging_charnel` × 2 at (−2.6, 79), (−10.7, 79): on the north wall between the daemons, whole; `hanging_charnel` × 2 at (−4, 92), (−10.7, 92): on the south wall, whole; the first, at x -4, hides the inmost room's door and never lifts; `hanging_charnel` × 5 at (−23.6, 79), (−18.4, 92), (−23.6, 92), (−25.1, 83.6), (−25.1, 87.6): west of the third pair, charred to half their length; `case_mummy` × 6 at (3, 79.3), (−5.7, 79.3), (−12.9, 79.3), (3, 91.7), (−6.2, 91.7), (−12.9, 91.7): between the columns; `case_empty` × 4 at (−21.4, 79.4), (−21.2, 91.6), (−24.7, 81.2), (−24.7, 89.9): the two nearest the breach hold those who step down; `cabinet_ebony` × 3 at (4, 80.6), (4, 88.2), (4, 90.6): against the east wall; `instruments_charnel` at (−2.2, 88.6): south side; `portfolio_stand` at (3.8, 83.4): beside the single door; `candelabrum_floor_a` × 2 at (2.4, 82), (2.4, 89): unlit, beside the first pair; `bones_skulls_a` × 3 at (−4.6, 78.9), (−1.6, 92.1), (−13.9, 78.9): in the niches; `rubble_ashlar_a` × 2 at (−17, 79.4), (−18.4, 82): in the breach; `rubble_brick_a` at (−22.8, 85.6): the west end.
  *Foes*: `reanimated_corpse` at (-21.4, 80.1, y -20): in the case nearest the breach, held by its straps until one has gone by. `reanimated_corpse` at (-21.2, 90.9, y -20): in the case across from it, the same.
- **`charnel`** (hidden; insight 4) *hall; rect 8 × 6; high 3, roof groin +0.8; floor -20; middle (-4, 97.5).*
  behind the first hanging on the south side, the only one the pipes never lift, a door of the wall's own plaster. The inner cabinet where the thing itself was kept: 8 by 6 m, ribbed low vault, walls of dark green tile. In the south wall the niche, an ebony tabernacle with its doors open, a dint in black velvet the size of a palm; forty stubs of candles before it, run together. Prie-dieu for two. On it the
  tome, *St John's Diary*; at the niche's foot the hoard (700 Echoes). Light: one candle still burns; who lit it is not said. No foe.
  *Stands*: `shrine_amulet` at (−4, 99.9): the south niche; `lectern_a` at (−4, 98.4): the prie-dieu; `tome_a` at (−4, 98.4): on it; `candelabrum_floor_a` × 2 at (−6, 99.4), (−2, 99.4): to both sides; `candlestick_brass_a` at (−4.9, 99.4): the one that burns; `cabinet_ebony` at (−7.2, 95.4): by the door.
  *Finds*: the tome *St John's Diary* at (-4, 98.4, y -20): on the prie-dieu. the hoard, 700 Echoes at (-4, 99.8, y -20): at the niche's foot.
- **`catacomb`** *passage; rect 5 × 44; high 2.2, roof barrel +1.6; floor -20; middle (-9.5, 72); turn 90.*
  older than the church above it, and as long. A tunnel vault of rough stone 5 m broad; four tiers of loculi each side, cut in the rock, 2 m long, half of them walled shut with one slab, half open. The floor has a gutter down its middle. The breach comes in near its west end; to the right hand (east) it runs off 31 m to a small lamp. Coffins older and older toward the west, until there is no wood,
  only a dark shape in the dust. A **ghoul** lies in a loculus of the second tier at x −4, among the dead, and comes out feet first behind whoever has passed; a **rat_swarm** pours from the gutter by the lift. Trap: the robbers' spikes, at x −13, between two loculi whose edges are freshly splintered.
  *Stands*: `skeleton_lying_a` × 4 at (−24, 70), (−16, 74), (−8, 70), (2, 74): in the open loculi; `bones_limb_a` × 2 at (−27, 72), (−14, 72.4): in the gutter; `coffin_pine_a` × 2 at (9.4, 70.4), (11.6, 70.4): stacked at the east end; `coffin_pine_a` × 2 at (9.4, 73.8), (11.6, 73.8): the same.
  *Foes*: `ghoul` at (-4, 70.6, y -20): in a loculus of the second tier; out feet first behind whoever has passed. `rat_swarm` at (7, 72, y -20): pours from the gutter by the lift.
- **`catafalque`** *shaft; rect 4.4 × 3.8; high 23.4, roof flat +0.6; floor -20; middle (18.2, 72).* Decks: floor at 0 (open under), x 16 to 16.9, z 70.1 to 73.9: the sill behind the altar; lift at (18.6, 72), stops -20, 0: the coffin-lift; it stands at the bottom.
  a coffin-lift such as the great London cemeteries had: a table 2.6 by 3.4 m under a black pall, on one iron ram as thick as a thigh, in a brick shaft; four lamps' brackets, one lamp burning. It carried their trophies down. It stands at the bottom. Lever on its post. Up: eight seconds, the bricks going by, then the grille, and beyond it the altar's back and the church, from behind.
  *Stands*: `catafalque_lift` at (18.6, 72): the lift's car; `lantern_hanging_a` at (19.8, 70.6): lit.
- **`ossuary`** *hall; round, r 9; high 10, roof dome +3; floor -25; middle (-31, 58).* Decks: floor at -20 (solid under), corners (-26, 65.42); (-27.43, 66.21); (-28.99, 66.72); (-29.7, 63.65); (-28.69, 63.32); (-27.76, 62.81): the threshold; spiral about (-31, 58), r 5.8 to 9, from -20 to -25, begins at bearing 166°, sweeps 196°: the ramp of trodden earth; floor at -21.2 (solid under), corners (-31, 54.8); (-29.78, 55.04); (-28.74, 55.74); (-28.04, 56.78); (-27.8, 58); (-28.04, 59.22); (-28.74, 60.26); (-29.78, 60.96); (-31, 61.2); (-32.22, 60.96); (-33.26, 60.26); (-33.96, 59.22); (-34.2, 58); (-33.96, 56.78); (-33.26, 55.74); (-32.22, 55.04): the hill of bones, heaped to 4 m.
  a drum of rough stone 18 m across, 13 high to a shallow dome with a stopped hole in it, down which the yard's old bones were shot for three hundred years. They made a hill, 6.5 m across at its foot and 4 m high, and what would not lie on the hill was stacked: the wall itself is long bones laid end outward to the height of the arm, with a course of skulls for a string. The way goes round the
  hill and down, clockwise, on a ramp of trodden earth 3.2 m broad. A **ghoul** squats at the foot of the hill, sorting; a **reanimated_corpse** is in the hill, at the west side, to its armpits. Light: a robber's carbide lamp on the kerb at the foot of the ramp, north, throwing the hill's shadow round the wall. The fallen way out: a hole through the bones, neat, the thickness of a man.
  *Stands*: `bones_skulls_a` × 3 at (−28, 54.4), (−33.6, 54.2), (−35.6, 58): about the hill; `bones_limb_a` × 8 at (−31, 54.1), (−28.24, 55.24), …, (−33.76, 55.24): at the foot of the hill; `bones_ribcage_a` × 4 at (−29.53, 53.96), (−26.96, 59.47), (−32.47, 62.04), (−35.04, 56.53): at the foot of the hill; `lantern_hanging_a` at (−29.2, 52.8): on the kerb at the foot of the ramp, lit.
  *Foes*: `ghoul` at (-26.6, 57.2, y -25): squatting at the foot of the hill, sorting. `reanimated_corpse` at (-35.2, 60, y -25): against the hill, to its armpits in bones.
- **`delving`** *cave; cave, about 11 × 45 (x × z); high 2.2, roof cave +0.8; floor -25; middle (-29.5, 24.2).* Corners (x, z): (-29.4, 47.8); (-29.6, 41); (-30.6, 35); (-27.4, 30); (-26.4, 24); (-28, 17); (-26.6, 10); (-23.2, 6.8); (-23.2, 3); (-27.4, 3.2); (-30.4, 8); (-31.4, 17); (-30.6, 24); (-32.6, 30); (-34.4, 36); (-33, 42); (-32.6, 47.8).
  the robbers' road. 45 m of tunnel 3 m broad, props and caps of new pine, bent three times round something it did not want to meet (on its east side, at the second bend, a corner of smooth black stone stands out of the clay, and the spades have gone round it). A barrow, sacks, a dead man's coat on a nail; spikes set in the floor by those who came first (the trap, between the first bend and the second, its
  boards scraped bare). A **reanimated_corpse** comes and goes between the bends with an empty sack over its shoulder: he is one of them. Light: a second lamp at the end.
  *Stands*: `sacks_a` × 2 at (−31.9, 45.4), (−28, 29): by the barrow; `planks_a` × 2 at (−32.4, 32.4), (−27.2, 22): at the bends; `tools_a` at (−29.6, 10): on the wall; `lantern_hanging_a` at (−24, 5.8): the second lamp, at the end.
  *Foes*: `reanimated_corpse` at (-29.4, 20, y -25): comes and goes between the bends with an empty sack over its shoulder.
- **`robbers`** *hall; rect 10 × 8.5; high 3.2, roof slabs +0.6; floor -25; middle (-16.5, 4.5).*
  their room: a square chamber of the older masonry they broke into, cleared and propped, right under the gate. Trestle, two cots, a brazier gone cold, bread; spades by size; on the wall in chalk a plan of the yard with one cross. South: two black jambs leaning toward each other, and the clay fallen from them only lately: they opened that door, and the bread is still there. Find: cartridges (`box`).
  No foe, no trap, from here on. West light: the lamp; east: a cold thread of air from the shaft.
  *Stands*: `table_plank_a` at (−17, 2): the trestle: bread, the chalk; `bedroll_a` × 2 at (−19.8, 2.2), (−14, 1.6): the two cots; `brazier_a` at (−18.4, 4.6): cold; `tools_a` × 2 at (−20.8, 6), (−13, 1): spades by size; `sacks_a` × 2 at (−12.4, 7.6), (−20.6, 7.6); `rope_coil_a` × 2 at (−12.2, 2.4), (−19.4, 8); `lantern_hanging_a` at (−21, 3.6): on the west wall; `planks_a` at (−17.4, 8.2); `cartridge_box_a` at (−19.8, 2.2): on a cot.
  *Finds*: a box of cartridges at (-19.8, 2.2, y -25): on a cot.
- **`grave`** *shaft; rect 4.4 × 4.4; high 27.6, roof truss +1.2; floor -25; middle (-7.7, 4.5).* Decks: floor at 0 (open under), x -9.9 to -5.5, z 2.3 to 6.7: the bier-house; floor at -8.4 (open under), x -9.9 to -5.5, z 2.3 to 6.7: a landing; floor at -16.8 (open under), x -9.9 to -5.5, z 2.3 to 6.7: a landing; ladder at (-9.4, 5.8) from -25 to -16.8; ladder at (-6, 5.8) from -16.8 to -8.4; ladder at (-9.4, 3.2) from -8.4 to +0.
  the shaft up to the bier-house: 4.4 m square, sheeted with coffin-boards, three oak ladders and two landings, a windlass and bucket at the head. At the top a brick hut under a pantile roof, 3.8 m high: the parish bier-house, its shelves of lowering-ropes, its door barred with a spade through the staples. It is taken out from this side, and the gate is there.
  *Stands*: `coffin_pine_a` at (−6.6, 3): broken up into sheeting; `rope_coil_a` × 2 at (−6, 6.2), (−6, 2.8), y 0: the lowering-ropes.
- **`dromos`** *passage; rect 5 × 11.2; high 5.5, roof corbel +2; floor -25; middle (-13.67, 16.37); turn 166.5.*
  the avenue. Black stone, so smooth that the lantern slides on it; walls that lean in; a corbelled roof lost over the light. Two and two, on low blocks at either side, four crouching winged hounds, the amulet's own figure at the height of a horse, their half-dog faces turned inward so that one goes between four stares. They are carving, and stay carving: only as one steps between the last two does the eye believe
  that a head has turned (the game's own waking carvings, as at other thresholds). Eleven metres long. At its end the door, and in the door moonlight. Nothing is heard but wings folding.
  *Stands*: `hound_winged` × 4 at (−12.72, 13.47), (−11.51, 18.52), (−15.83, 14.22), (−14.62, 19.27): two and two, turned inward.
- **`coffin`** *hall; round, r 17.5; high 9.5, roof dome +12; floor -25; middle (-8, 40).*
  the buried temple. See 6.
  *Stands*: `coffin_ghoul` at (−8, 54): under the broken arch, before the south wall; `lintel_hound` at (−12, 23.6): over the door, inside, 4.5 m up; `rubble_ashlar_a` × 3 at (6.4, 47.6), (−22.6, 47), (5.4, 31): under the snapped piers, outward.
  *Finds*: the *Silver Vial of the Jade Amulet* at (-8, 51.5, y -25): when the hound is dead.
## 4. The ways

| from | to | at (x, z) | sill | broad × high, head | kind and leaf |
|---|---|---|---|---|---|
| `lychgate` | the open air | (0, 0.2) | 0 | 2.8 × 2.8, flat | the entrance: oak posts, no leaf |
| `lychgate` | `tombs` | (0, 9) | 0 | 2.8 × 2.8, flat | posts and a tie-beam |
| `grave` | `lychgate` | (-4.5, 4.5) | 0 | 1.3 × 2.2, flat | shortcut; the bier-house door, plank, barred within |
| `tombs` | `church` | (-4, 65.7) | 0 | 2 × 3.6, pointed | the north door; one leaf hangs, one lies |
| `church` | `tower` | (-23.2, 72) | 0 | 2 × 3.4, pointed | the tower arch, a rood of rope behind it |
| `tower` | the open air | (-27.4, 68.4) | +9 | 1.4 × 2.2, pointed | window; the ringers' look-out, north over the yard |
| `church` | `mausoleum` | (-15.5, 78.6) | 0 | 2.4 × 3.2, round | a wrought gate stands open |
| `church` | `library` | (0, 78.3) | 0 | 1.4 × 2.4, segment | iron-bound oak, ajar |
| `library` | `vault_steps` | (5.8, 85.5) | 0 | 1.2 × 2.3, flat | a book-press swung out on a pivot |
| `vault_steps` | `museum` | (5.8, 85.5) | -20 | 1.4 × 2.4, pointed | "the single door": scored near its foot |
| `museum` | `charnel` | (-4, 93.5) | -20 | 1.3 × 2.4, flat | hidden (insight 4); behind the one hanging that does not lift when the others do |
| `museum` | `catacomb` | (-19, 76.5) | -20 | 2.4 × 2.6, broken | the breach, 4 m through fallen stone |
| `catacomb` | `catafalque` | (14.2, 72) | -20 | 2.6 × 2.8, segment | an iron grille folded back |
| `catafalque` | `church` | (15, 72) | 0 | 2.6 × 2.8, segment | shortcut; the grille behind the altar, latched on the lift's side |
| `catacomb` | `ossuary` | (-28.5, 68.1) | -20 | 1.8 × 2.4, round | two worn steps |
| `ossuary` | `delving` | (-31, 48.4) | -25 | 1.8 × 2.4, broken | knocked through a wall of bones |
| `delving` | `robbers` | (-22.3, 4.9) | -25 | 2 × 2.4, flat | two props and a cap |
| `robbers` | `grave` | (-10.7, 4.5) | -25 | 1.4 × 2.3, flat | two props and a cap |
| `robbers` | `dromos` | (-15.1, 9.5) | -25 | 2.8 × 3.2, trapezoid | black jambs leaning in |
| `dromos` | `coffin` | (-12.22, 22.4) | -25 | 3 × 4.4, trapezoid | the mist; the temple's door |

## 5. The walk

1. Through the gate. The fence and the leaning slab are framed before one; the baying comes once. One goes to the rail and looks down: a floor, a coffin, far beneath, in the same moonlight.
2. On to the church door, thirty metres in the grass, with something under the yews. The lane between the thrown pews; the grille behind the altar and the lamp down in the shaft: a second promise, and a second thing that does not open from here.
3. The library, and nobody in it. Whoever looks for the prints on the tiles is led by them to the press that stands out from the wall.
4. The well. Green and orange come up to meet one. Seventy metres of stair, and no enemy: let it work.
5. The museum, seen from its one door down its length. The hangings lift. The fire's end, the two who step down from their cases, the hole.
6. The catacomb: left is dark, right is a lamp. Right, thirty metres among the dead, to the lift: one rides up through the floor of the church, unlatches the grille from behind, and has the first way back. Then west.
7. Round the hill of bones and down; the robbers' road, bent about a black corner; their room, and the chalk cross.
8. The ladders, twenty-five metres, up through the bier-house, and one stands in the gate where one began: the second way back.
9. Down again; between the hounds; and there is the moon, and the slab on the brink, up there, where one stood.

From the gate to the temple's door by the shortest way 287 m, some 420 with the side ways, and 45 m up or down by ladder, lift and stair: nine to eleven minutes the first time. By the bier-house: 25 m of ladder and 30 m of floor, under a minute. By the lift: some three minutes, past the bones.
**Side ways**: the tower (casket, the view); the mausoleum; the hidden cabinet; the lift's arm of the catacomb. **Rest**: this place has no Elder Sign of its own today and is given none: its sign is the one on the road, and the bier-house is thirty paces from the gate.

## 6. The fight

`coffin`: a round temple, 35 m across (r 17.5), walls 9.5 m high, then a dome of black corbelled stone to 21.5 m, broken through at its crown by an oval 6 by 9 m: the grave. Twelve piers of night-black stone 1.1 m thick, tapering upward, stand round at r 14.4; three are snapped at four, two and six metres and lie outward against the wall, not in the ring.
Behind them a dark aisle 2.5 m broad runs all round.
- **Ring**: r 12.5, its middle the room's (x −8, z 40). Today's is 23. The hound's longest rushes are the low sweep (10 m) and the pounce (6 m); its bay takes the mind out to 18 m, which the piers and the dark aisle are there to answer ("put stone between you"); twenty-five metres of clear floor let it sweep and turn once. In 46 m it was lost in the dark between two blows.
- **Floor**: flags of the same black stone in rings, worn to a dish by many feet; under the hole a thin spill of turf and clay, no thicker than a hand, that rounds the middle off. No mark, no sign, no disc.
- **The beam**: the moon, down through the grave, leaning to the south: one pale oval, 6 by 9 m, from z 43 to 52, between the middle and the coffin: there the lens at the rail can find it (the shaft is drawn 18 degrees off the upright, whatever the yard's own moon does: no one sees the two at once). Beyond it the piers are cut out black, one behind another. No fire. The hound is seen when it crosses the light, as an outline when it crosses in front of it, and as two green points when it does not.
- **The coffin**: before the south wall (z 54), under a broken arch: the “rotting oblong box”, 2.4 m long, mineral-crusted, on the black block that was here before it; its cover is on. `the_hound/lid` at its waking. The hound stands before it (`bossAt`: 9.5 m south of the middle). The vial rises there when it is dead.
- **Above**: the bats, in the dome's dark, asleep as one brown pelt until the fight begins; then they go up through the grave, and one sees from beneath what one saw from above. Twenty metres of height are for `hound_dive`: it goes up out of the light, and comes down through it.
- **Behind**: over the door, inside, the fifth hound, wings spread for a lintel. One way in, with its mist.

## 7. The outside

From a hundred metres: the spire, 38 m, brick and then slate, slightly out of true, wrapped in ivy to the bells: a finger. A steep roof beside it with a broken ridge, trees that hang instead of standing, a wall, a small roofed gate. Bats round the tower, and a thinner smoke of them that goes in and out of the ground.
From the door: the frame of the gate, the fence, the slab. From the look-out: all of it, with the road beyond the wall. The chamber engine's outer faces: church and tower (small yellow-brown brick, a stone water-table, stepped gables), library (lower, its own slate roof), the round stair-head beside it with a cone of slates, the lift's housing
as a small brick apse behind the choir, the bier-house and the gate. Nothing else of the site rises over the wall; what is beneath the footprint's edge (`charnel`, 5 m south of it) is 16 m down.

## 8. Kept

The name; all ten room ids (above); the gate's place and side; the boss and its vial, *Silver Vial of the Jade Amulet*, risen after its death; the tome *St John's Diary* (insight 1), the hoard of 700, both in `charnel`, which stays hidden at insight 4; the shortcut `grave` to `lychgate`, barred from within, which now begins beside the boss's door as it did; the traps' words ("The grave-robbers spiked their way.") and their kind, moved with the robbers;
the sounds (11); "the old churchyard, just down the road", and that it waits there (the friend by the road, the quest of the jade). `charnel` was the museum: it is now the museum's own inmost room, and the museum stands before it under its own id; `hound_churchyard/museum` is heard in both. The demo's list of room sets names `charnel`: it stays valid.

## 9. Invented, fitting

- The fallen grave over a buried temple. The tale has the bats come “from night-black ruins of buried temples of Belial” in its last raving, and the second digging go strangely easily: here is why. No idol, no name, no writing in it.
- A Dutch church in Arkham's country, and the friends' library in it: the tale's Holland and England are two; the game has always had one place. The chained library is the Librije of St Walburga's at Zutphen (1561 to 1564): two low vaulted aisles, desks with rods and chains, and in its floor-tiles the prints of a dog, which the town calls the Devil's (librije-zutphen.nl).
- The two-storeyed tomb: Reinoud van Brederode's at Vianen (about 1556), the lord above and what is left of him beneath. The floor all of grave slabs, the timber vault, the black death-boards, the brass crowns: any old church of Holland. The bier-house: the *baarhuisje* by a Dutch churchyard's gate.
- The coffin-lift: Kensal Green's and West Norwood's hydraulic catafalques (1837 to 1839), which lowered coffins from the chapel to the catacombs. The friends had their pipes; they had this too.
- The daemons' fire: country houses of 1900 made their own gas in the yard; green and orange are copper and lime in the burner. It has not quite run out.
- The robbers: the game's (their spikes were here). Their room, lamp and bread.

## 10. Surfaces

Gate: oak gone silver, red clay tiles, small brick. Yard walls: field stone in lime, ivy. Church and tower: Dutch yellow-brown brick in cross bond outside, limewash over brick within, blue-black Belgian limestone for floors, steps and jambs; oak boards for the vault. Library: limewash, red-brown fired tiles 20 cm square. Well: brick, then dry rough sandstone. Museum: black
plaster, black marble with grey veins, a floor of black and white lozenges, soot over all in the west. Catacomb, ossuary: soft yellow-grey tuff, tool-marked; bone. Delving: blue clay, pine. Dromos and temple: fine-grained black basalt, dressed to a dull polish, laid without mortar; where it is broken, broken like glass.

## 11. Sounds, and words

`yard`, `catacomb`, `museum`, `pipes`, `baying`, `wings`, `branch_creak`, `bats` are here. Wanted: the hangings lifting in turn (cloth, heavy); the lift's ram (water under pressure, a groan at the start and the stop); a chain on a book-press; air through a hole in the ground, heard at the rail and, the same note, in the temple. No words on entering: none today, none added.
