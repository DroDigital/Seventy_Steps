# The places rebuilt: every dungeon, boss hall and arena

2026-12-31. The author: "Enhance dungeons and boss arenas to be more monumental and lore-accurate, incorporating imposing and dramatic designs (e.g.,
authentic castles, colossal Lovecraftian structures, or other architecture, etc.) while maintaining strict adherence to the lore. [...] These environments must be
fully explorable with sometimes even multiple floors, and populated with lore-appropriate enemies, requiring players to navigate the complex before reaching the
boss. Furthermore, address instances where boss arenas appear isolated or empty; integrate surrounding elements to support the narrative. Expand dungeons as well to
include additional floors (accessible via elevators or ladders) and a greater variety of rooms and hallways, with varying dimensions. Transition from strictly
rectangular or square layouts to irregular shapes to improve realism and thematic consistency." And: "The goal is to make every dungeon and boss housing as good as
possible, in terms of design, layout, macro/micro design, lore-accuracy, atmosphere, realism and more."

The engine is in [CHAMBERS.md](CHAMBERS.md), the models and surfaces in [FINISH.md](FINISH.md), how a level folds in [LEVEL_DESIGN.md](LEVEL_DESIGN.md), how a place is lit in
[BOSS_PLACES.md](BOSS_PLACES.md). Each place's own design is in `docs/places/<id>.md`.

## 1. The bar

A place is done when all of this is true of it, seen in the game:

1. **The tale.** One who knows the tale knows the place without being told. Its plan, its order of rooms, its materials and its things are the tale's words; what the tale leaves unsaid is
   built as such a place truly was (a Providence house of 1764, an English abbey, a Dutch churchyard, a New York brownstone), and is listed as "Invented, fitting" in its design.
2. **The macro form.** It has one great shape that can be drawn in four lines and is no other place's: a well with a stair about it, a nave with a tower over it, a street that climbs, a
   hill hollow within. One sees from one part of it into another that one has not reached. Somewhere it is much larger than one thought it would be; somewhere it is much too narrow.
3. **The way through.** Six to twenty-four chambers, no two alike in size, height and outline. Two to five floors where the tale allows. The way winds forward and folds back: a door barred
   from the far side, a ladder kicked down, a lift that wakes at the bottom and opens by the entrance. It may be walked in more than one order, with side ways that pay: a secret, a
   cache, a sight, a page. The boss is reached through it, never beside its door.
4. **Its people.** The foes the tale puts there, each with a reason to stand where it stands and doing what it would do. Two at the most in a passage, a stair or a shaft, three in a hall; a
   quiet room after two held ones. No trap on the last way to a boss.
5. **The micro form.** Every chamber tells one thing that happened in it. Things stand where people left them, lean on what holds them, wear where hands and feet went. Nothing floats, clips,
   repeats in a row by a rule one can see, or stands because a room must be filled. Bare is allowed where bare is what the tale says, and then the walls, the light and the sound carry it.
6. **The light.** Dark, with a reason for each light: a hall .07 to .15 of mean brightness; the way read by light at its end; one beam on the fight. No rim light, no neon, no glowing sigils, no
   self-lit goods, no ring of mist.
7. **The sound and the air.** Each chamber sounds of its size and its matter; each dungeon has its own few sounds that belong to its things.
8. **The fight.** The boss's floor is clear, level where its blows need it, large enough for its reach and no larger than its tale (a garret is not a temple); what stands round it is worth looking at
   from the middle and from the door; its height is used.
9. **The outside.** What stands over the land shows what it is from a hundred metres: a house, a ruined keep, a hill with a mouth in it.
10. **It runs.** What is not seen is not drawn. The frame's cost is measured before and after.

And what must not change: the ids of dungeons, bosses, signs, gates, tomes, vials, weapons, reliquaries; what a person in the game says of a place (`tests/levelDesign.test.ts`); the tale's names; the entrance
carvings that wake; the see-through portals; nothing over Azathoth's court; the Stairs of Slumber's count of steps and foes; Ghatanothoa's hall, which the author likes.

## 2. The dungeons

What each is to be, in a line or two, for its designer to deepen from the tale itself. "Now" is how many rooms it has today.

| Place (boss) | Tale | Now | The great shape |
|---|---|---|---|
| `library` | The Dunwich Horror, The Festival, Dreams in the Witch House | 15 | The University's library of grey granite: a foyer with a double stair, a reading room two storeys high with iron galleries and spiral stairs, cast-iron stacks of many low floors one inside the other, a book lift that is ridden, the locked room of the Necronomicon, and under it steam tunnels and older vaults |
| `munoz_rooms` (Muñoz) | Cool Air | 12 | A brownstone of the forties gone to lodgings, whole, from coal cellar to top floor: marble and rot, a narrow stair about a well, a dumb waiter, a fire ladder; each landing colder; his rooms the width of the house, the ammonia engine, the bath |
| `alchemist_cellars` (Charles Le Sorcier) | The Alchemist | 10 | The ruined château of the Counts of C—: a broken court under the sky, four towers of which one stands, a great hall without its roof; then down by the trap-door the tale tells of: nitrous steps, a long low passage, and the vaulted Gothic laboratory with its yellow metal in the corner |
| `outsider_crypt` (the Outsider) | The Outsider | 12 | The castle "infinitely old and infinitely horrible" at the bottom of the world, high ceilings full of cobweb, books in mouldering rows, black endless trees about it in the dark; the one black tower climbed by its broken stair and then by holds in the wall; the trap-door, the chapel and its graves; the second castle, its windows lit, and the mirror in its frame |
| `witch_house` (Keziah, Brown Jenkin) | Dreams in the Witch House | 17 | The whole house: hall, Mazurewicz's and Desrochers' floors, the stair, Gilman's garret with its slant wall, the sealed loft over it, the triangle of dark between the slant and the old wall with its bones; and where the angles are wrong, the twilight abyss itself, prisms and planes hung in it |
| `hound_churchyard` (the Hound) | The Hound | 10 | The Dutch churchyard under its pale moon, crooked trees, ivied church pointing a finger at the sky; the nine-foot grave; and the friends' museum "far, far underground": winged daemons of basalt and onyx, niches of mummies, headstones, the pipes that breathe |
| `deserted_house` (the Unnamable) | The Unnamable | 12 | A gambrel house of the 1690s by the old burying ground: great chimney, lean-to, narrow boxed stair, the attic with its window that kept the face, the tomb the house is joined to |
| `swamp_tomb` (the voice) | The Statement of Randolph Carter | 10 | The hollow of rank grass and sepulchres in the cypress swamp; the slab drawn aside; and then only down: the wet steps, the wire that runs before one, galleries of the older dead, a depth without a bottom, Warren's lamp and the telephone |
| `sentinel_hill` (the Horror) | The Dunwich Horror | 16 | The round hill climbed: glens and brooks at its foot, the rings of stones on its terraces, the hollow places in it where it cracks and rumbles, the table-rock on the top under the open sky |
| `whateley_farm` (Wilbur) | The Dunwich Horror | 12 | The farmhouse half in the hillside: the boarded sheds, the ramp of new planks, the lower floor where men still live, and over it all partitions torn out to one great stinking chamber |
| `yhanthlei` (Dagon, Hydra) | The Shadow over Innsmouth | 15 | "Cyclopean and many-columned Y'ha-nthlei": down through the reef by drowned stairs, terraces over terraces, gardens of strange coral, phosphorescent palaces that are entered, the temple at the bottom |
| `waite_house` (Ephraim) | The Thing on the Doorstep | 12 | The Waite house, its shutters nailed: the parlour kept for callers, the library that is locked, the cellar with its circles; and the pit under the Maine woods, "down the six thousand steps", at the end of a stair that is longer than any house |
| `curwen_catacombs` (Curwen, the thing in the pit) | The Case of Charles Dexter Ward | 17 | The bungalow's cellar, the trap under the wash-tubs, the iron ladder down the well; corridors with Gothic doors; the great vault of pillars like the monoliths of a circle, its pierced slabs and what is under them; the laboratory, its shelves of *Custodes* and *Materia*, the oubliettes, the river gate |
| `starry_wisdom` (the Haunter) | The Haunter of the Dark | 18 | The black church on Federal Hill: broken cellar window, vaulted undercroft, nave of galleries and clouded glass, vestry of rotting books, the tower stair, the lancet-lit chamber of seven chairs and seven images, the ladder, the trap, and the lightless steeple |
| `shunned_cellar` (the entity) | The Shunned House | 11 | 135 Benefit Street on its steep hill: rooms no one would let, attic, the nursery of pale faces; the cellar at the level of the street with its mould in the shape of a man; and the pit dug there, down past the first elbow of what lies under |
| `red_hook_vaults` (Lilith) | The Horror at Red Hook | 12 | The dance-hall church, the basements joined house to house, the smugglers' canal that floods with the tide, the crypt of the barred door, arcades "of limitless night", the organ, the golden pedestal |
| `old_man_house` (the Terrible Old Man) | The Terrible Old Man, The Strange High House | 9 | The oldest house on Water Street: gnarled trees and painted stones in its yard, low rooms with ships' timbers, the table of bottles each with its bit of lead; and what a sea-captain who paid in Spanish gold keeps under his floor, down to the tide |
| `akeley` (the Whisperer) | The Whisperer in Darkness | 16 | The white farmhouse at bay: dogs' kennels, shot-out panes, the study with its shaded lamp and its chair; the hill behind it hollow: the cave of the black stone, the Outer Ones' mine, a shaft with their lift, the galleries of cylinders |
| `elder_city` (the shoggoth) | At the Mountains of Madness | 16 | The dead city: star-shaped halls banded with carving, bridges of stone at a height, Danforth's glass-choked streets; the cylinder two hundred feet across with the titanic ramp winding up its wall; the tunnel down past the blind penguins to the sunless sea |
| `archives` (the flying polyp) | The Shadow out of Time | 16 | The Great Race's city under the desert: halls whose groins are lost in dusk, round windows, tables as high as a room, inclined planes and no stairs; the vaults of the metal cases; and the trap-doors, unsealed, with the older basalt and the wind below them |
| `tsath` (Tsathoggua) | The Mound | 16 | Three worlds one under the other: blue-lit K'n-yan and its temple of gold gone dead; the red vaults of Yoth; and black N'kai, where the lamp is the only light and the channels run |
| `slumber` (none) | The Dream-Quest | 24 | As it is: seventy steps and seven hundred. Its stone, its flame and its things made as fine as the rest |
| `ulthar_kadath` (the high priest, the Great Ones) | The Dream-Quest, The Cats of Ulthar | 20 | From the ivied tower of Ulthar; the windowless monastery of Leng, a labyrinth of painted corridors to the domed room and the pit; and Kadath, a castle of onyx past the size of mountains, towers on towers, gates and halls for gods who are not at home |
| `sculptor_studio` (Hypnos) | Hypnos | 11 | The tower of the friends: carved ivory and marble below, a stair that winds up out of the world, the studio with its glass roof under the one star that watches |
| `risen_rlyeh` (Ghatanothoa) | The Call of Cthulhu, Out of the Aeons | 20 | The slime-green city whose angles are wrong: stairs no man could climb, a door that cannot be told from the floor, planes that seem hollow and are solid; and the hall on Yaddith-Gho, as it is |
| `migo_cities` (Rhan-Tegoth) | The Whisperer in Darkness, The Horror in the Museum | 16 | Yuggoth: black rivers of pitch under bridges older than the Outer Ones, tiers of windowless terraced towers climbed by ramp and lift, gardens of pale fungi, the hall of cylinders, the ivory throne |
| `ultimate_void` ('Umr at-Tawil) | Through the Gates of the Silver Key | 10 | The cave of the First Gate; then no place: the sea that is not a sea, the hexagonal pedestals in their curved line and those who sit on them, gate beyond gate, each larger |
| `rue_dauseil` (what is at the window) | The Music of Erich Zann | 10 | The dark river, its warehouses and its bridge of black stone; the street that is a flight of steps between houses that lean and all but meet; Blandot's house of five floors; the garret, the viols, the curtained window, and beyond it no city |

## 3. The arenas

The twenty horrors met under the open sky (or what does for one). Today each has one court with a wall and a gate, and nothing to walk through: no foe inside it, no second room, no floor over another. Each now gets **its place whole**: a
complex of chambers and courts one goes through to come to it (six to sixteen of them, its own floors, foes, ways back, things to find), so that the court is the heart of something. The court's own floor and its
fight stay fair and clear, and may be reshaped. Where the tale gives open ground and no building, what is built is the ground: the wood, the island, the summit, the lattice.

| Horror, realm | Tale | What stands before and about its court |
|---|---|---|
| `colour_out_of_space`, Arkham | The Colour Out of Space | The Gardner farm walked through: the house where Nabby was, stair and attic; the barn; the well and what is under it; the blasted heath spreading |
| `black_man`, Arkham | Dreams in the Witch House | The dark valley beyond the Meadow Hill, the ford, the island's rows of grey stones; the white path; the ravine where the coven comes and goes |
| `shub_niggurath`, the Black Wood | The Whisperer in Darkness, The Dunwich Horror | The wood closing to a wall; warrens under the roots; the mouth of the cave open; the grove of the Goat within it, open to the sky |
| `martins_beach_horror`, Innsmouth | The Horror at Martin's Beach | The Wavecrest Inn on its cliff, its verandas and stairs, the wharf, the captain's floating museum with the thing he took, the beach and the rope |
| `medusa_gorgon`, Dunwich | Medusa's Coil | Riverside: the drive of oaks, the great pillared house, its rooms, the attic studio with the covered picture, the kitchen where old Sophonisba sat, the lime cellar |
| `edward_hutchinson`, Providence | The Case of Charles Dexter Ward | Castle Ferenczy, whole, on its crag over the pines: the causeway, gatehouse, wards, chapel, keep with its floors and stairs, what is dug under it; the horror met on its height |
| `simon_orne`, Providence | The Case of Charles Dexter Ward | The burying ground robbed by night, the tomb-houses joined beneath, Orne's house in the old town, vaults of those called up |
| `colossus_pyramids`, Pnakotus | Under the Pyramids | Khephren's gateway temple, the shaft and the rope, the hall of columns past all measure, the giant stairs, and out before the black aperture |
| `yig`, K'n-yan | The Curse of Yig, The Mound | The great mound and the snake-temple in it: ribs and vertebrae of passages, pits of the living, the drums; the coil opened to the red light |
| `nug` (and Yeb), K'n-yan | The Mound | The two temples, entered and climbed, joined under the ground by the gallery of slime; the court between them |
| `bokrug`, the Dreamlands | The Doom That Came to Sarnath | Sarnath after its doom: the wall of the thousand miles' road, Zokkar's gardens under rushes, the drowned palace and its banquet hall, the temple where the sea-green idol came back; the still lake, and grey Ib over it |
| `cthulhu`, R'lyeh | The Call of Cthulhu | The coast of mingled mud and ooze and the climb over the corpse-city: blocks no mortal staircase was, the bas-relief door, the pit behind it; the citadel under its monolith |
| `hastur`, Yuggoth | The King in Yellow, The Whisperer in Darkness | Carcosa on Lake Hali: streets of masks, the foyer, the boxes, the passages behind the scene; and the stage, where the second act is played |
| `nyarlathotep`, the court of the centre | The Dream-Quest, Nyarlathotep, The Haunter of the Dark | The pharaoh's hall: a pylon walked through, columns past counting, the lane between two rows of giant slaves, the throne |
| `daemon_pipers`, the piping dark | Nyarlathotep (the prose poem), Azathoth | "Half-seen columns of unsanctified temples that rest on nameless rocks beneath space": temple within temple, organ lofts, drums whose skins are floors, vertiginous |
| `azathoth`, the court of the centre | The Dream-Quest | The spiral inward: chambers without a light and without a roof, each vaster, the dancers' ring, the throne; the black star over all, and nothing before it |
| `yog_sothoth`, the spheres | The Dunwich Horror, Through the Gates | Gate within gate: each arch opens on a court that is larger than what holds it, seen through one another |
| `ancient_ones`, the pale lattice | Through the Gates of the Silver Key | The colonnade of the First Gate's far side, the terraces of pedestals, the curved line, the titan arch |
| `zkauba`, beyond | Through the Gates of the Silver Key | Yaddith of the triple sun: labyrinths of metal, Zkauba's own workshop of light-envelopes, the bholes' tunnels beneath it all |
| `other_gods`, the cloud summit | The Other Gods | Hatheg-Kla climbed: Barzai's camp, ledges, the rock-hewn stair, the ice, the mist, the eclipse, the graven cliff at the top |

## 4. How it is done

1. **The engine** (chambers) and **the finish** (props, surfaces) first, each proved on something small.
2. **The designs**: each place's book, `docs/places/<id>.md`: the tale's words with their sources, the plan of each floor, chamber by chamber, the ways, the foes, the finds, the light, the sounds, what is invented; and the
   list of things it needs, merged into one library so that a chair is made once and a throne is made for its owner.
3. **The library**: every model made by Tripo from words written for it, looked at, made again if it is not right, brought to true size, credited.
4. **The building**: place after place, each by one hand, seen in the game at least three times over, then gone over by another eye that has not built it, against section 1.
5. **The whole**: the ways that join them, the frame's cost, the tests, the demo, the words in four languages, the saves.
