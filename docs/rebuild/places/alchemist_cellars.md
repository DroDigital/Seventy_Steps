# The Cellars of the Castle (`alchemist_cellars`): Charles Le Sorcier

The tale: *The Alchemist*. 23 chambers, 12 foes, 33 ways; from the leads of the last tower, 23 m over the gate, to the laboratory, 24.6 m under it. One boss, `charles_le_sorcier`. It is in the demo.
Metres from the gate's doorway (0, 0, 0): x east, z south, y up. The entrance looks east, so the castle lies toward −x. Plans are drawn as printed maps, north at the top; if the engine's east lies the other way, mirror the whole plan and nothing else changes.

## 1. The tale's words
In the order of the place.
- "High up, crowning the grassy summit of a swelling mound whose sides are wooded near the base with the gnarled trees of the primeval forest, stands the old chateau of my ancestors."
- "These ancient turrets, stained by the storms of generations and crumbling under the slow yet mighty pressure of time, formed in the ages of feudalism one of the most dreaded and formidable fortresses in all France. From its machicolated parapets and mounted battlements Barons, Counts, and even Kings had been defied, yet never had its spacious halls resounded to the footsteps of the invader."
- "the falling stones of the walls, the overgrown vegetation in the parks, the dry and dusty moat, the ill-paved courtyards, and toppling towers without, as well as the sagging floors, the worm-eaten wainscots, and the faded tapestries within"
- "first one, then another of the four great turrets were left to ruin, until at last but a single tower housed the sadly reduced descendants of the once mighty lords of the estate."
- "the wild ravines and grottoes of the hillside below"; "the perpetual dusk of the spectral wood that clothes the side of the hill near its foot"
- "My father had been killed at the age of thirty-two, a month before I was born, by the fall of a stone somehow dislodged from one of the deserted parapets of the castle"
- "the ancient tomes that filled the shadow-haunted library of the chateau"; "each movement of the pendulum of the massive clock in the library told off so much more of my doomed existence"
- "Louis, son to Robert, was found drowned in the moat at the same fateful age" (so the moat, dry now, had water then)
- "Alone I buried him beneath the stones of the courtyard about which he had loved to wander in life." (Pierre)
- "the ruined and abandoned halls and towers of the old chateau, [...] some of which, old Pierre had once told me, had not been trodden by human foot for over four centuries"; "Furniture, covered by the dust of ages and crumbling with the rot of long dampness, met my eyes. Cobwebs in a profusion never before seen by me were spun everywhere, and huge bats flapped their bony and uncanny wings on all sides of the otherwise untenanted gloom."
- "climbing up and down half-ruined staircases in one of the most dilapidated of the ancient turrets. As the afternoon progressed, I sought the lower levels, descending into what appeared to be either a mediaeval place of confinement, or a more recently excavated storehouse for gunpowder."
- "As I slowly traversed the nitre-encrusted passageway at the foot of the last staircase, the paving became very damp, and soon I saw by the light of my flickering torch that a blank, water-stained wall impeded my journey."
- "a small trap-door with a ring, which lay directly beneath my feet"; "a black aperture, exhaling noxious fumes which caused my torch to sputter, and disclosing in the unsteady glare the top of a flight of stone steps"
- "The steps were many, and led to a narrow stone-flagged passage which I knew must be far underground. The passage proved of great length, and terminated in a massive oaken door, dripping with the moisture of the place"
- "I heard the heavy door behind me creak slowly open upon its rusted hinges"; "There in the ancient Gothic doorway stood a human figure."
- "established himself, unknown, in the even then deserted subterranean chamber whose doorway now framed the hideous narrator"
- "Here I found what seemed much like an alchemist’s laboratory. In one corner was an immense pile of a shining yellow metal that sparkled gorgeously in the light of the torch. It may have been gold"
- "At the farther end of the apartment was an opening leading out into one of the many wild ravines of the dark hillside forest."

## 2. The great shape
**Three were tried.** (a) *A screw down under one great keep*, as at Coucy: strong, but a stair with rooms on it, and Curwen's steps and the Outsider's tower already go straight down and up. (b) *Terraces*, each lower and older than the last, down the ravine's side: fine to look at, but it gives away the opening that the tale keeps for its end. (c) **The key.** Its bow is the ruined castle, a ring of towers and halls; its shank is the long passage, sixty-six metres of nothing, laid 24 m under the bow; its bit is the laboratory at the far end. **(c) is chosen: the tale is a riddle and this is its answer. One goes round the whole castle to find who comes and goes in it, then back beneath all of it in one straight line, and stands in the room that was under the great hall from the first.**

In four lines: a French fortress of the thirteenth century on a hilltop, one tower of four still roofed and one lamp in it. Three ways lead down through what the others left, all of them broken. Under the lowest cellar a trap-door; under the trap-door the longest passage in the game; and at its end a Gothic room one wall of which is open air.

```
SECTION, looking north   (1.5 m a letter across, 2 m a row, so heights look twice as tall; first column x -97.5)
   26 |           TTTTTTTT
   24 |           TTTTTTTT
   22 |           TTTTTTTT
   20 |           TTTTTTTT
   18 |           TTTTTTTT ccccccccccccccc
   16 |           Thhhhhhh ccccccccccccccc WWWWWWW  mmmmmm
   14 |           Thhhhhhh ccccccccccccccc WWWWWWW  mmmmmm
   12 | RRRRRRRR  Thhhhhhh ccccccccccccccc WWWWWWW  mmmmmm
   10 | RRRRRRRR  Thhhhhhh ccccccccccccccc gggggggg mmmmmm
    8 | RRRRRRRR  Thhhhhhh ccccccccccccccc gggDDDgg mmmmmm aaaaaaaaaaaaa
    6 | RRRRRRRR  Thhhhhhh ccccccccccccccc gggDDDgg mmmmmm aaaaaaaaaaaaa
    4 | RRRRRRRR                           WWWDDDW  mmmmmm aaaaaaaaaaaaa
    2 | RRRRRRRR                dddddddddddWWWDDDW  mmmmmm aaaaaaaaaaaaa
    0 | RRRRRRRR                dddddddddddWWWDDDW         aaaaaaaaaaaaa
   -2 | RRRRRRRR     rrrrrrrrllltttttttttddWWWDDDW
   -4 | RRRRRRRR     rrrrrrrrllltttttttttddWWWDDDW
   -6 | RRRRRRRR     rrrrrrrrllltttttttttddWWWDDDW
   -8 | RRRRRRRR                              DDD nnnnnnnnnnnnnnn
  -10 | RRRRRRRR                              DDD nnnnnnnnnnnnnnn ssssssssssss
  -12 | RRRRRRRR                                  nnnnnnnnnnnnnnn ssssssssssss
  -14 | RRRRRRRR  LLLLLLLLLLLLLLL                                 ssssssssssss
  -16 | RRRRRRRR  LLLLLLLLLLLLLLL                                 ssssssssssss
  -18 | RRRRRRRR  LLLLLLLLLLLLLLL                                 ssssssssssss
  -20 | RRRRRRRR  LLLLLLLLLLLLLLL                                 ssssssssssss
  -22 | RRRRRRRR  LLLLLLLLLLLLLLL xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  -24 | RRRRRRRR  LLLLLLLLLLLLLLL xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  -26 | RRRRRRRR
  -28 | RRRRRRRR
```
a causey · m moat · b breach · c court · h hall · T tower · p parapet · W well_stair · l cells · w cellarway · d dungeon · v vault · r armoury · B brink · t cistern · o well_house · g gate · D down · n nitre · s steps · x long_passage · L laboratory (. its ring) · R ravine. The moat, the bank stair and the ravine are cuts in the land; the breach and the brink are left out here.

```
AT +5 (and the moat at +1, the ravine at -29)   (1.5 m a letter across, 3 m a row; first column x -97.5; + a way, % a shortcut, v a drop, o a window)
z  -24 |  RRRR
z  -21 | RRRRRR        T                      WWW    mmmmm
z  -18 | RRRRRRR    TTTTTTT                 WWWWWWW  mmmmm
z  -15 | RRRRRRR   TTTTTTTTT                WWWWWWW  mmmmm
z  -12 | RRRRRRRR  TTTTTTTT    ccccccccccc   WWWWW   mmmmmm
z   -9 | RRRRRRRR    TTTTT  ccccccccccccccc          mmmmmm
z   -6 | RRRRRRRR     ++    ccccccccccccccc          mmmmmm
z   -3 | RRRRRRRRRohhhhhhhh ccccccccccccccc+gggggggg%mmmmmm+aaaaaaaaaaaaa
z    0 | RRRRRRRRRohhhhhhhh ccccccccccccccc+gggggggg%mmmmmm+aaaaaaaaaaaaa
z    3 | RRRRRRRRR hhhhhhhh ccccccccccccccc     D    mmmmmm
z    6 | RRRRRRRRRohhhhhhhh ccccccccccccccc    DDD   mmmmmm
z    9 |  RRRRRRRRohhhhhhhh+ccccccccccccccc          mmmmmm
z   12 |  RRRRRRR  hhhhhhhh+ccccccccccccccc          mmmmmm
z   15 |  RRRRRRRoohhhhhhhh ccccccccccccccc          mmmmmm
z   18 |  RRRRRRRoohhhhhhhh ccccccccccccccc          mmmmm
z   21 |  RRRRRRR     ++     cccccccccccccc          mmmmm
z   24 |  RRRRRRR    BBBBB          oo cccc  bbbbb   mmmmm
z   27 |  RRRRRRRoooBBBBBBB            cccc+bbbbbbb++mmmmm
z   30 |  RRRRRRRoooBBBBBBB            cccc bbbbbbb++mmmmmm
z   33 |  RRRRRRR    BBBB                     bbb    mmmmmm
z   36 |  RRRRRR
```

```
AT +11   (1.5 m a letter across, 3 m a row; first column x -82.5; + a way, % a shortcut, v a drop, o a window)
z  -21 |     T                      WWW
z  -18 |  TTTTTTT                 WWWWWWW
z  -15 | TTTTTTTTTppppppppppppppp+WWWWWWW
z  -12 | TTTTTTTT                  WWWWW
z   -9 |   TTTTT
```

```
AT -6   (1.5 m a letter across, 3 m a row; first column x -82.5; + a way, % a shortcut, v a drop, o a window)
z  -21 |                            WWW
z  -18 |             llllll ll ll WWWWWWW
z  -15 |            lllllllllllll+WWWWWWW
z  -12 |                 ww        WWWWW
z   -9 |                 ww
z   -6 |                 ww
z   -3 |    vvvvvvvv     +w
z    0 |    vvvvvvvv   ddddddddddd
z    3 |    vvvvvvvv+++ddddddddddd    D
z    6 |    vvvvvvvv   ddddddddddd+++DDD
z    9 |       ++          ++
z   12 |    rrrrrrrr    tttttt
z   15 |    rrrrrrrr+++ttttttttt
z   18 |    rrrrrrrr + ttttttttt
z   21 |    rrrrrrrr      tt
z   24 |   BBBBB          oo
z   27 |  BBBBBBB
z   30 |  BBBBBBB
z   33 |   BBBB
```

```
AT -10 (n, D) AND AT -24.6   (1.5 m a letter across, 3 m a row; first column x -97.5; + a way, % a shortcut, v a drop, o a window)
z  -24 |  RRRR
z  -21 | RRRRRR
z  -18 | RRRRRRR
z  -15 | RRRRRRR
z  -12 | RRRRRRRR
z   -9 | RRRRRRRR
z   -6 | RRRRRRRR    LL........LLL
z   -3 | RRRRRRRRR LL...........LL
z    0 | RRRRRRRRRoL.............L
z    3 | RRRRRRRRRoL..............+xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
z    6 | RRRRRRRRRoL.............L             DDD+nnnnnnnnnnnnnnn+ssssssssssss
z    9 |  RRRRRRRR  L...........LL
z   12 |  RRRRRRR     LL.....LLLLL
z   15 |  RRRRRRR
z   18 |  RRRRRRR
z   21 |  RRRRRRR
z   24 |  RRRRRRR
z   27 |  RRRRRRR
z   30 |  RRRRRRR
z   33 |  RRRRRRR
z   36 |  RRRRRR
```

**Seen from where.** From the causey, three broken towers and one with a yellow window, 23 m up. From the hall's three windows, 34 m of ravine straight down, and at its bottom a dull red breathing on wet rock (the laboratory's furnace: nobody can say yet what it is). From the parapet, the whole court and the block that killed the Comte lying in it. From the brink, the armoury's floor three storeys down through what is left of three floors. From the laboratory's open end, the same ravine from beneath.
**Vast and close.** Open castle under the sky (the hall 11 × 26 × 11), then a turret with half its stairs, then cellars 3 to 7 m high, then 2.3 m of passage for sixty-six metres, then the laboratory: 22 m broad, 10.5 high, and no wall at the end of it.

## 3. The chambers
The stone is one: a warm grey limestone in courses a foot high, blackened by rain above and white with nitre below. Everything under the open sky has grass in its joints.

**Above**
1. `causey` (was `gate`'s outer half). *court; 5 broad by 20 long, turned 270; middle (-10, 0); floor +0; walls 8.4 high, open to the sky; ramp +0 to +5, 4.4 broad, from (-1, 0) to (-17, 0), 17 degrees of cobbles, solid beneath; floor +5 the head of the ramp.* The road up to the gate between two parapet walls that widen outward; cobbles worn hollow by six hundred years of wheels, a gutter down the middle. At its foot two gateposts and half an arch. *What happened:* the wheel-ruts stop short at the drawbridge and turn; nobody has been let in for a long time. Two stone balls lie on the verge (shot, never carted away). *Light:* the moon. *From the door:* the drawbridge standing up black in its arch over a gap, and over it the one lit window.
2. `moat` (new). *court; irregular, 8.8 m across (x) by 57.0 (z); middle (-25.9, 7.9); floor +1; walls 14 high, open to the sky; corners (-30,-20.5) (-23,-20.5) (-21.3,-9) (-21.2,10) (-22.5,24) (-21.5,36.5) (-30,36.5); floor +5 the two stone arches that are left of the bridge, parapets broken; floor +5 the drawbridge, when it is down; flight +5 to +1, 2 broad, from (-22.5, 1.9) to (-22.5, 8.1), 33 degrees worn, against the outer bank.* **Foes:** 1 `rat_swarm`, in the dust under the bridge. Dry and dusty, its floor grey silt over cobble, walls battered and green-black to the old water line, which runs level round it 3.2 m up: over it lichen, under it slime dried to scales. *What happened:* Louis: under the bridge's shadow a rowing punt lies in the dust with its painter still tied to a ring, and beside it one buckled shoe. *Light:* moon on the outer wall only, the bridge arch black. *Sound:* dry leaves going round. *From the head of the stair:* the fallen tower lying across the far end like a ship.
3. `breach` (new; the south-east tower). *court; round, radius 5.4; middle (-38, 29.5); floor +1; walls 9 high, open to the sky; ramp +1 to +5, 5 broad, from (-33.2, 30) to (-42.6, 28.4), 23 degrees of fallen ashlar.* The tower fell outward: its drum lies in the moat in slices as they came down, and one climbs in over them. A fireplace hangs on the standing half, 6 m up, with its fire-irons still in it. *Light:* moon. *From its foot:* a ramp of blocks each as big as a chest, the court's night sky at the top.
4. `court` (new; "the ill-paved courtyards"). *court; irregular, 22.8 m across (x) by 44.2 (z); middle (-55.4, 7.6); floor +5; walls 12 high, open to the sky; corners (-67.6,-8) (-61,-11.2) (-46,-11.2) (-44.8,-4.6) (-44.8,33) (-51,33) (-51,22.5) (-66,22.5) (-67.6,18).* **Foes:** 2 `exham_troglodyte`, one digging with its hands at the old servant's grave, one watching the breach from the well-house step. Paving of every size, sunk and heaved. In the middle, one place paved again by one man's hands, neat and wrong: Pierre's grave, with his stick laid on it; a troglodyte has begun to lift the stones. Under the north wall a dressed block one metre long stands on its corner in a star of broken flags (it fell from the gap over it): there the last Comte's father died. The well-house against the south cellars' wall, a dog-kennel without a dog, a dead walnut tree in a tub-ring. *Light:* moon, and the tower window's yellow square lying on the paving. *Sound:* jackdaws shifting in the walls. *From the breach:* the whole castle at once, for the first time: gate left behind one, wall and turret on the right, hall ahead, tower beyond.
5. `hall` (new; "its spacious halls"). *hall; 11 broad by 26 long; middle (-74.6, 9); floor +5; walls 11 high, open to the sky.* **Foes:** 2 `exham_troglodyte`, one dragging a tapestry down for its nest under the hearth, one asleep in the nest. Roofless since a fire no one wrote of: the corbels of the roof stand along both walls at 8 m, each a bearded head worn blind. A hooded chimneypiece four metres broad in the east wall, north of the door; wainscot, worm-eaten, to 2.2 m, half of it down; two tapestries left of nine, faded to brown and blue (a hunt; the hunted thing is worn away). Three tall windows in the west wall with stone seats in the wall's depth. A long table broken in the middle, one end still laid for one. *Light:* moon through the empty roof, in three long shapes from the windows; no fire. *Finds:* one, on the table's laid end. *From the door:* the windows, bright, and nothing behind them but air.
6. `tower` (new; the "single tower"; three floors and the leads). *shaft; round, radius 6.2; middle (-74.5, -13); floor +5; walls 20 high, open to the sky; floor +11 the bedchamber; floor +17 the library; floor +23 the leads; winding stair +5 to +23 about (-78.4, -12), radius 0.25 to 1.75, 1800 degrees round, 30 degrees steep in its own cage of stone, a door on each floor.* **+5, the kitchen** where the last of the house lived: a small hearth built inside the great one, and the great one's back warm to the hand, two chairs, one of them small, a child's horn-book, strings of onions gone to paper. **+11, the bedchamber:** a four-post bed, a cradle under a sheet beside it; the door on to the wall-walk. **+17, the library:** shelves round the whole drum to the ceiling, tomes in vellum and black leather, and against the window *the massive clock*, three metres high, going. Before it an armchair turned to face the door, a lamp lit on the floor beside it, and a cup. It is not the Comte's chair and not his cup: someone who comes up once in a generation has been sitting here for the hour. A mould of a black sleeve is on the arm. **+23, the leads:** the whole land; the realm's lit town far off. *Light:* that one oil lamp, seen from everywhere. *Finds:* on the library's desk, one; on the leads, one. *Sound:* the clock, a slow iron tick heard from the bedchamber up, the only thing in the castle that keeps time. *No foe is here.*
7. `parapet` (new; "machicolated parapets"). *court; irregular, 22.8 m across (x) by 3.4 (z); middle (-55.8, -13.9); floor +11; walls 4 high, open to the sky; corners (-67.2,-15.6) (-44.4,-15.6) (-44.4,-12.2) (-67.2,-12.2).* The wall-walk over the court's north side. Outer merlons 1.8 m high with arrow-loops, the inner parapet breast high; between two inner merlons a clean gap, new mortar in it, a mason's crowbar standing in the joint of the next stone, already loosened. *Light:* moon from the front, the walk half in the merlons' shadows. *From the door:* a long bright ledge, and the dilapidated turret at its end with its top bitten off.

**The way down**
8. `well_stair` (old id). *stair; round, radius 5.2; middle (-38, -14.5); floor -6; walls 21 high, open to the sky; winding stair +11 to +3 about (-38, -14.5), radius 3.1 to 5.1, 200 degrees round, 29 degrees steep against the wall, its last steps gone; floor +0 what is left of the second floor; winding stair +0 to -6 about (-38, -14.5), radius 3.1 to 5.1, 151 degrees round, 29 degrees steep.* **Foes:** 1 `rat_swarm`, at the bottom, among the fallen stairs. "One of the most dilapidated of the ancient turrets": a drum 10 m across with nothing left in it but a stair against its wall. Half way the stair is gone; one drops three metres on to what the second floor has left, and there is no way back up. Beams stand out of the wall, burnt through. *Light:* moon down the open top as far as the drop; under it the lantern. *Sound:* bats, once, all together. *From the head:* a well with a crescent of floor in it, and dark under that.
9. `cells` (old id; "a mediaeval place of confinement"). *passage; irregular, 19.4 m across (x) by 6.2 (z); middle (-54, -15.2); floor -6; 2.8 high to the springing and 0.6 more of barrel vault; corners (-64,-15.5) (-62,-15.5) (-62,-18.6) (-58.8,-18.6) (-58.8,-15.5) (-57.4,-15.5) (-57.4,-18.6) (-54.2,-18.6) (-54.2,-15.5) (-52.8,-15.5) (-52.8,-18.6) (-49.6,-18.6) (-49.6,-15.5) (-48.2,-15.5) (-48.2,-18.6) (-45,-18.6) (-45,-15.5) (-44.6,-15.5) (-44.6,-12.4) (-64,-12.4).* **Foes:** 2 `reanimated_corpse`, lying in the second and the fourth cell until one is past them. Four cells off one side of a vaulted passage, each 3.2 by 3.1 with a stone shelf and a slit. Iron grilles; two open, one torn out. *What happened:* the four men in them were not the Counts' prisoners. Each has a pallet of the last century, a jug, and a mark on the door-post: a row of strokes in sevens. Charles tried what he made on men who would not be missed; two did not die. The gaoler's bench, his keys on their nail, his lantern. *Light:* none but one's own. *From the door:* four squares of deeper dark on the left.
10. `cellarway` (old id, old trap). *passage; 3 broad by 9.6 long; middle (-55, -6.3); floor -6; 3 high to the springing and 0.8 more of barrel vault.* A portcullis hangs in its slot in the middle of the vault by a rotten rope; its teeth have already bitten the paving once. *Light:* none.
11. `dungeon` (old id; "or a more recently excavated storehouse for gunpowder"). *hall; 10 broad by 16.8 long, turned 90; middle (-51.6, 5); floor -6; 4 high to the springing and 3 more of barrel vault.* **Foes:** 1 `reanimated_corpse`, sitting against a keg. Newer than the rest: brick lining to the springing, a double door with copper nails, a floor of planks pegged with wood so that nothing can strike a spark. Forty kegs in two rows on stillages, a third of them burst and their black spilt; a hoist-beam with an iron cage hung on it (the old `gibbet` sound is this). In the brick of the west end two flues have been let through from under, and round each the wall is scorched. The game's old line is true: the alchemist's furnace breathes through the walls. *Light:* one breath of dull red up the flue before each gust: that is the trap's warning. *From the door:* two ranks of barrels going away into the dark.
12. `vault` (old id). *hall; 11.4 broad by 13 long; middle (-70.2, 2.5); floor -6; 3.4 high to the springing and 1.4 more of groin vault on one pillar.* One round pillar, eight ribs coming down to it like a palm. The furniture of the dead towers was carried down here out of the rain and left: chests, a prie-dieu, a harpsichord with its lid stove in, portraits face to the wall, nine of them. Turned round, each is a man of about thirty-two; the last frame is empty. The third flue. *Light:* the flue. *Finds:* one, in the harpsichord.
13. `armoury` (old id). *hall; 13 broad by 11 long, its corners cut off by 1.5; middle (-70.5, 17.5); floor -6; 3.6 high to the springing and 1.2 more of groin vault.* **Foes:** 2 `exham_troglodyte`, one gnawing the leather off a brigandine, one at the way from the cistern. Rust. Racks of halberds rusted into one piece, a row of brigandines on poles like men with their backs turned, two bombards on sledges, a pyramid of stone shot, bolts in sheaves. The brink's daylight (moonlight) lies in its south-west corner. *Finds:* one, under the pyramid. *From the door:* the row of backs.
14. `brink` (new; the south-west tower). *shaft; round, radius 5.3; middle (-74.5, 29.8); floor -6; walls 18 high, open to the sky; floor +5 the ledge at the hall's door; floor +1.6 a third of the floor below it; floor -2.2 a tongue of the next.* Half of it went into the ravine. Of each floor a different third is left; one jumps from ledge to ledge (3.4 m, 3.8, 3.8) down to the armoury's level. A garderobe door opens on air. A bed stands on the first ledge with its foot over the edge. *Light:* moon, and the red breath from beneath. *From the hall's door:* half a round room, and the rest of it sky.
15. `cistern` (old id). *hall; oval, 14 by 9.4; middle (-53.6, 17.6); floor -6; 3.4 high to the springing and 1.4 more of groin vault on four pillars.* **Foes:** 1 `rat_swarm`, along the walk. Rain-water from every roof in the castle, four squat pillars in it, a walk 2.5 m broad all round. The water is clear, still, and 2 m deep, and at the bottom lies a silver dish with a hook through its rim, and a chain that goes from it up into the well: somebody drinks here. *Light:* a pale coin of moon on the water under the well. *Finds:* one on the walk's far side. *Sound:* one drop, very slow.
16. `well_house` (new; way back 1). *shaft; round, radius 1.5; middle (-53.8, 25.5); floor -6; 14.2 high to the springing and 1.5 more of small dome; ladder (iron) -6 to +5 at (-53.8, 26.5); floor +5 the well's curb.* Rungs cut and iron-shod up the side of the well to a door in the court.
17. `gate` (old id). *passage; 6.4 broad by 12 long, turned 270; middle (-37, 0); floor +5; 4.2 high to the springing and 1.6 more of barrel vault with murder-holes.* Two towers' breadth of vault with six murder-holes, stone benches, the windlass of the drawbridge with its chains taut. *What happened:* a table laid across the benches, a chalk score on the wall of tolls paid in eggs: the last porter let nobody in, and took what they brought. *Light:* a bar of moon under the drawbridge's lip. *Finds:* one behind the windlass.
18. `down` (old id; "the last staircase"). *stair; round, radius 2.7; middle (-36.5, 7.2); floor -10; 17.4 high to the springing and 0.8 more of umbrella vault; winding stair -10 to -6 about (-36.5, 7.2), radius 0.35 to 2.6, 540 degrees round, 16 degrees steep; winding stair -6 to +5 about (-36.5, 7.2), radius 0.35 to 2.6, 1170 degrees round, 20 degrees steep.* The best stair in the castle, made for a lady's use and never used: a carved newel in three twisted strands, steps a metre and a half broad. *Light:* none. *From the door:* a carved post going down into nothing.
19. `nitre` (new; "the nitre-encrusted passageway"). *passage; irregular, 22.6 m across (x) by 2.3 (z); middle (-21.3, 7.2); floor -12.6; 5.1 high, flat; corners (-32.6,6.05) (-10,6.05) (-10,8.35) (-32.6,8.35); floor -10 the paving, solid beneath; flight -10 to -12.6, 1.4 broad, from (-14, 7.2) to (-10.6, 7.2), 37 degrees under the trap.* White crusts hang from walls and vault like dirty wool; the paving goes from dull to wet to a film of water, and then a blank, water-stained wall. One stands there and turns; and what lay under one's feet is *a small trap-door with a ring*, a flag 1.1 m broad, thrown back already with the two flags behind it (somebody comes and goes), so that the hole is 1.4 by 3.2 m and a man goes down it upright; the ring is polished on one side by a hand. *Light:* one's own; over the hole it sputters and shrinks to 5 m for a breath (the engine's lantern dips; no gas, no harm: this is the last way). *Sound:* a sigh from the hole.

**Beneath**
20. `steps` (new). *stair; irregular, 17.6 m across (x) by 2.2 (z); middle (-0.2, 7.2); floor -24.6; 14.4 high, vault that slopes with the stair, 2.4 clear over it; corners (-9,6.1) (8.6,6.1) (8.6,8.3) (-9,8.3); flight -12.6 to -24.6, 2 broad, from (-8.4, 7.2) to (7.6, 7.2), 37 degrees.* "The steps were many": sixty of them, straight, wet, hollowed on the right-hand side only. *Light:* one's own. *From the head:* a slot going down past where the lantern gives out.
21. `long_passage` (new). *passage; irregular, 65.6 m across (x) by 3.8 (z); middle (-24.6, 4.3); floor -24.6; 2 high to the springing and 0.5 more of low barrel vault; corners (8.6,2.6) (8.6,4.9) (-14,4.9) (-32,6.4) (-57,5.2) (-57,2.8) (-32,4.1) (-14,2.7).* Stone flags, drops hanging from the crown. Nothing is in it, no foe, no find, no door, for sixty-six metres; it runs back under the ramp, the moat, the gate and the powder store. Under the moat the crown drips, though the moat has been dry a hundred years; under the powder store the drip is black. Two thirds of the way along, *the door at the far end creaks open*, slowly, once (`far_door`, old sound), and a line of furnace red stands in the dark ahead and widens. *Light:* that line. *From the foot of the steps:* nothing at all.
22. `laboratory` (old id; the boss). *hall; irregular, 22.8 m across (x) by 22.0 (z); middle (-69.3, 4); floor -24.6; 7 high to the springing and 3.5 more of ribbed Gothic vault over two thirds, living rock over the last; corners (-58.6,-4.5) (-61,-7) (-74,-7) (-78,-4) (-81.4,-0.5) (-81.4,8.5) (-78,12) (-74,15) (-61,15) (-58.6,12.5).* See section 6.
23. `ravine` (new; seen, never walked). *cave; cave, 12.1 m across (x) by 62.5 (z); middle (-89.6, 7.6); floor -29; walls 40 high, open to the sky; corners (-95.5,-22) (-88,-23) (-84.5,-12) (-83.4,-2) (-83.4,11) (-85,22) (-84,33) (-87,39.5) (-95,38) (-93.5,20) (-95.5,5).* Rock walls hung with ivy and roots, black pines leaning in from both lips, a stream one hears and does not see. A path of holds comes up from it to the laboratory's sill: his way in and out for six hundred years.

## 4. The ways
| From | To | At (x, z), sill | Broad × high, head | Kind, leaf | What it is |
|---|---|---|---|---|---|
| `causey` | the open air | (0, 0), +0 | 3.2 × 4, pointed | open | the outer gate, two posts and a broken arch, open |
| `causey` | `moat` | (-20.6, 0), +5 | 3.4 × 4, broken | open | on to the bridge |
| `moat` | `breach` | (-31.3, 29.8), +1 | 4 × 5, broken | open | where the fallen tower lies out into the moat (2.6 m through the solid) |
| `breach` | `court` | (-44, 28), +5 | 3 × 4, broken | open | over the last of the rubble |
| `court` | `hall` | (-68.3, 12), +5 | 2.6 × 3.8, pointed | open | the hall door, up from the court, its leaf fallen inward and walked over |
| `hall` | `tower` | (-74.5, -5.4), +5 | 1.6 × 2.6, pointed | open, oak, ajar | the door the last of the house used (2.8 m through the solid) |
| `tower` | `parapet` | (-67.8, -14), +11 | 1.3 × 2.3, flat | open | from the bedchamber on to the wall |
| `parapet` | `court` | (-56, -11.7), +11 | 17 × 3, flat | balcony | the inner parapet: the whole court under one |
| `parapet` | `well_stair` | (-43.8, -14.2), +11 | 1.3 × 2.3, pointed | open | into the dilapidated turret |
| `well_stair` | `cells` | (-43.9, -14), -6 | 2 × 2.4, round | open | at the turret's foot |
| `cells` | `cellarway` | (-55, -11.7), -6 | 2.4 × 2.6, round | open | past the gaoler's bench |
| `cellarway` | `dungeon` | (-55, -0.8), -6 | 2 × 2.4, round | open, a double door, copper-nailed, one leaf off | into the powder store |
| `dungeon` | `vault` | (-62.2, 5), -6 | 2.2 × 2.6, round | open | a passage (4.5 m through the solid) |
| `vault` | `armoury` | (-70.5, 10.5), -6 | 2.4 × 2.8, segment | open | two steps' breadth of wall (3.0 m through the solid) |
| `armoury` | `cistern` | (-62.2, 17.6), -6 | 1.8 × 2.3, slab | open | a drain one walks in stooping by the look of it, though one need not (3.4 m through the solid) |
| `cistern` | `dungeon` | (-52.5, 11.5), -6 | 2 × 2.4, round | open | the way round: out of the water-walk into the back of the powder store (3.0 m through the solid) |
| `hall` | `brink` | (-74.5, 23.2), +5 | 1.8 × 2.8, broken | open | the south-west tower's door, on to nothing much |
| `brink` | `armoury` | (-73, 23.8), -6 | 1.8 × 2.4, round | open | at the foot of the broken floors |
| `cistern` | `well_house` | (-53.8, 23.2), -6 | 1.2 × 2.2, round | open | through the well's side |
| `well_house` | `court` | (-53.8, 23.2), +5 | 1.3 × 2.3, pointed | shortcut, an oak door barred within | **way back 1**: up the well |
| `dungeon` | `down` | (-41.2, 6.6), -6 | 1.8 × 2.4, pointed | open | to the last staircase (4.0 m through the solid) |
| `down` | `gate` | (-36.6, 3.9), +5 | 1.3 × 2.3, pointed | shortcut, an oak door barred on the stair | **way back 2**: into the gatehouse |
| `gate` | `court` | (-44, 0), +5 | 3.2 × 4, pointed | open | the gatehouse's inner arch |
| `gate` | `moat` | (-30.5, 0), +5 | 3.2 × 4, pointed | shortcut, the drawbridge, let down by its windlass in the gate | **way back 3**: the front door, from within |
| `down` | `nitre` | (-33.2, 7.2), -10 | 1.6 × 2.3, round | open | at the foot of the last staircase |
| `nitre` | `steps` | (-9.5, 7.2), -12.6 | 1.5 × 2.2, flat | open | under the blank wall |
| `steps` | `long_passage` | (7.7, 5.5), -24.6 | 1.6 × 2.2, round | open | at the foot, turning back |
| `long_passage` | `laboratory` | (-57.8, 4), -24.6 | 2 × 2.5, pointed | open, the massive oak door, dripping; the mist stands in the arch | "the ancient Gothic doorway" |
| `laboratory` | `ravine` | (-82.4, 4), -24.6 | 7 × 7.5, broken | balcony | the farther end: open to the ravine over a sill of fallen rock breast high |
| `hall` | `ravine` | (-81.7, 0), +6 | 2.2 × 5, pointed | window | the first of three tall windows with seats in the wall's depth (3.3 m through the solid) |
| `hall` | `ravine` | (-81.7, 9), +6 | 2.2 × 5, pointed | window | the second (3.3 m through the solid) |
| `hall` | `ravine` | (-82, 18), +6 | 2.2 × 5, pointed | window | the third, its mullion out (4.3 m through the solid) |
| `brink` | `ravine` | (-82, 30), +5 | 5 × 5, broken | balcony | the whole outer side of the tower, fallen (4.5 m through the solid) |

## 5. The walk
1. *The front door is shut.* Up the causey, on to two arches of bridge that end in air; the drawbridge stands up on the other side. The only way is off the bridge, down a worn stair into the moat.
2. *In by the wound.* Along the dry moat under the walls to the tower that fell; up its ruins into the court, and the castle is there all at once, with its one lamp.
3. **The first great sight:** through the hall's empty door to its windows. One goes to look, as anyone would, and is standing over thirty-four metres of air with a red glimmer at the bottom.
4. *The lived-in tower.* Kitchen, bedchamber, and (if one climbs on) the library: the clock going, the chair facing the door, the lamp. One has the whole tale here without a word written. The main way leaves by the bedchamber, along the parapet, past the loosened stone.
5. *The turret.* Down half a stair, and a drop. Behind one, no way back; before one, the cells.
6. *The held cellars.* Cells, portcullis, powder; and from the powder store a ring of rooms (vault, armoury, cistern) for one who looks, with the well at the end of it as **way back 1**.
7. *The last staircase.* One finds it by its carving. Up it leads to a door into the gate (**way back 2**), and from there the drawbridge comes down with a noise heard over the whole hill (**way back 3**): from now on the door of the castle is a minute and a half from the trap.
8. *The blank wall*, the ring, the steps, the passage. No foe and no trap from the last staircase to the boss: 120 m of walking with nothing but the dark and one door that opens.
Side ways: the tower's upper floors; the brink (by three jumps from the hall to the armoury, for one who has seen it from the window: it cuts off the whole north side); the ring of vault, armoury and cistern. First visit eight to eleven minutes; by the drawbridge, a minute and a half. There is no Elder Sign here today and none is added: the way back is short.

## 6. The fight
`laboratory`: 22.8 by 22 m, its vault 10.5 m high; the ring 10.4 m about (−69.6, 4), not today's 23: it is a room, and Charles is a man. His phials fly 4 to 18 m, he leaps back 3.5 m, and his curse reaches 12: a ring of 10 keeps all of that in play and leaves him nowhere to throw from beyond reach. *Stone to put between:* four clustered piers .9 m thick at the ring's very edge, at (−63.6, −3.2), (−63.6, 11.2), (−75.6, −3.2), (−75.6, 11.2); behind each there are two metres to stand in.
- **The room.** Two thirds of it are a chapel's undercroft, finer than anything above: ribs on the four piers, a boss where they cross (a hand holding a phial, worn). The last third is living rock, and there the west wall is not: an opening seven metres broad and nine high on the ravine, its sill a tumble of rock breast high.
- **The corners.** North-east: *the yellow metal*, heaped to a man's shoulder and running out over the floor, bars, buttons and dribbles as they came from the crucible. It gives no light; it takes the furnace's. South-east: the furnace, a domed tower of brick and iron with three mouths, blown by an ox-hide bellows as long as a man. Its great flue climbs through the rock into the kitchen chimney of the lived-in tower, so that in six hundred years nobody asked about the smoke; two lesser ones breathe into the powder store and the vault. Along the north wall a bench seven metres long of alembics, pelicans, retorts and cucurbits, none of them alike. South-west: his bed, his six hundred years of shoes in a row, and on pegs six bundles, each with a coat of a different century: the Comtes' things. By the opening, the worn end of the path up from the stream.
- **Light.** The furnace's three mouths, low and red, from the south-east; the moon through the opening, cold, on the rock third. The two meet on the ring: that is the fight's one beam. Mean brightness .10 to .12. When he throws, his own phials light the room for a moment and nothing else does.
- **Behind and above him:** the opening. On entering, the player sees him black against the moon, *bent and almost lost within the voluminous folds*, with the ravine's pines behind him.
- **What the height is for:** the smoke. It stands under the vault as a brown level that the light of his fires shows from beneath and that is never lower than 6 m.
- **When he is dead** the fire in the furnace sinks to coals and the clock in the tower can be heard, very small, down the chimney. (Sound only; the old `alchemist_cellars/far_door` stays silent, as today, when he is not living.)
- The tome "Michel Mauvais's Notes" lies as today in this room, on the lectern by the bench.

## 7. The outside
In the present footprint (x −96 to 0, z −24 to 40). From a hundred metres: a hill with a jagged crown, three broken towers and one whole with a steep lead cap, one yellow window. Curtain walls 12 to 16 m over the moat; the drawbridge up. The moat is a cut in the land, 5 m deep. On the west the hill ends in the ravine: a true cut in the land from z −23 to 39, about 12 m broad; if the land cannot be cut so deep, its rim and the first ten metres are land and the rest is a chamber of the plan, seen from the windows. About the walls: the wood's edge, gnarled oaks, fallen ashlar, grass over everything. What is seen from its windows: the ravine (west), the court (east), the land and the far lit town (the leads).

## 8. Kept
- Dungeon id, name ("Cellars of the Castle"), region, map place and the side it faces; boss `charles_le_sorcier`; the tome "Michel Mauvais's Notes" with its insight.
- Room ids with heirs: `gate`, `cistern`, `cellarway`, `well_stair`, `cells`, `dungeon`, `vault`, `armoury`, `down`, `laboratory`. New: `causey`, `moat`, `breach`, `court`, `hall`, `tower`, `parapet`, `brink`, `well_house`, `nitre`, `steps`, `long_passage`, `ravine`.
- Traps: the furnace through the walls in `dungeon` and `vault`, the portcullis in `cellarway`, with their words. Sounds `alchemist_cellars/vaults`, `gibbet` (the hoist cage in `dungeon`), `far_door` (the oak door), `robe`.
- What the Comte says: "He is in the cellars of the castle", "sat under my house for six hundred years, coming up once in a generation to do the thing by HAND": the lamp and the chair in the library show it.
- In the demo: nothing here needs a creature or a word from outside it.

## 9. Invented, fitting
- The castle's plan: a square of four towers about a court, gatehouse in the east front, hall on the far side over the drop: Coucy, Bodiam and a hundred others. The tale gives four turrets, moat, courtyards, halls, parapets, cellars, ravine.
- That the drawbridge is up and the way in is the fallen tower. That the tower fell outward (undermined towers did).
- Charles's chair by the library clock, the loosened second stone, the bundles of the Comtes' clothes, the chain in the cistern, the men in the cells he tried his elixir on (the tale says only "deep alchemical studies" and that he killed one by one and by stealth). The creatures: `reanimated_corpse` are those men; `exham_troglodyte` and `rat_swarm` have come in from the hillside grottoes.
- The brick lining, copper nails and wooden pegs of the powder store: true of seventeenth-century magazines. The hoist cage. The portraits.
- The flues from the laboratory up into the cellars: it makes true what the game already says of its trap, and it is how he hears the house. The great flue into the kitchen chimney.

## 10. Surfaces
Walls: Lutetian limestone, coursed rubble with dressed quoins; inside the hall, plaster stains over it. Below −6: the same, white with saltpetre to a man's height. Powder store: thin old red brick, dull. Floors: cobble (causey, court), oak plank worn and gapped (tower), pegged elm plank (dungeon), limestone flags (cellars, passage: wet, nearly black), rammed silt (moat). Roofs: groined rubble with plaster fallen; lead (tower). The laboratory's last third: living limestone, weathered in beds. Wood: oak gone silver outside, black inside. Iron: brown rust, never orange.

## 11. Sounds
Kept: the four above. New, a few: `clock` (a slow iron tick, tower from +8 up; also down the flue when he is dead); `moat_leaves` (dry leaves turning in a corner); `stream` (far water in the ravine, at the windows, the brink and the laboratory); `drawbridge` (chains, then the fall of oak on stone); `flue` (a long breath drawn before each gust). No new words on screen.
