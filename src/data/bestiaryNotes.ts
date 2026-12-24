/**
 * A field note for every creature in the roster (round 34): what the investigator may write of it once
 * it has been beheld (the Bestiary page of the journal, ui/bestiaryPage.ts). Each is a line or two in the
 * voice of someone who has looked, grounded in the story it is from (`source` in its entry). Data only.
 */

export const FIELD_NOTES: Readonly<Record<string, string>> = {
  // The lesser
  deep_one: 'They come up from Devil Reef in packs and keep to the dark side of every street. The old men of Innsmouth say they will not cross a fire; fire is no more than a nuisance to them.',
  innsmouth_hybrid: 'A man to the waist and something else about the eyes: the Innsmouth look, the wide unblinking stare, the skin gone rough. Quicker than they seem, and they know the lanes better than you do.',
  dagon_priest: "The Order's priests wear the tiara from the church on New Church Green and chant from behind a screen of others. Kill the singer and the song goes on.",
  cthulhu_cultist: 'A worshipper from the ring that leaps about the swamp-fire: naked, caked grey with the morass\'s mud and blackened by the fire\'s soot, bare-fisted, with a chant he cannot pronounce. Brave in a crowd; the crowd is not usually far.',
  ghoul: __DEMO__ ? "Their own kind: rubbery, doglike, crouching, fond of graveyards and good paintings. They are not mindless. They simply do not share your opinion of the dead." : "Pickman's friends: rubbery, doglike, crouching, fond of graveyards and good paintings. They are not mindless. They simply do not share your opinion of the dead.",
  ghast: 'A ghast leaps on its hind legs like a kangaroo and dies in the light. It coughs as it comes. They eat one another.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  zoog: 'Small, brown and everywhere in the Enchanted Wood. Gentle if their mushrooms are left alone; quick, and many, if they are not.',
  night_gaunt: 'Faceless, horned, silent, with a barbed tail. They carry sleepers off through the dark, tickle them, and set them down in strange places. They do not speak. They never have.',
  moon_beast: 'A greyish-white toad without eyes, a mass of pink feelers on its snout. It swells and shrinks at will, and it never makes a sound. Its slaves come from Leng.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  man_of_leng: 'The Men of Leng trade in rubies and slaves, their turbans humped over two horns and their short shoes over hooves. Their mouths are too wide.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  cat_from_saturn: 'Larger than any cat of earth, out of Saturn, and leagued with the moon-beasts. It hunts with others of its kind, and the ring closes from behind.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  wamp: 'Web-footed, spawned in dead cities. The ghouls of the waking world leave the graveyards of upper dreamland to the wamps. No one who describes one agrees on its shape.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  gnorri: 'The bearded and finny Gnorri build their singular labyrinths in the twilight sea under the glass cliffs of Ilek-Vad. The ones that wander ashore want something.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  serpent_man: 'The serpent people ruled the Earth before there were men. The ones that remain wear human faces badly, and rule from behind the eyes of the weak.',
  kn_yan_dweller: 'The people of blue-litten K\'n-yan have no use for the surface and little for each other. They are scholars of sensation, and pain is one of the arts.',
  ym_bhi: "Y'm-bhi: the dead of K'n-yan, brought back from their tombs with the fire in the flesh and none of the mind. They are made to labour and they do not tire.",
  gyaa_yothn: 'Hulking things bred in Yoth to carry loads: blind, strong, and loyal to nobody in particular.',
  reanimated_corpse: "West's work: a dead man brought back when not quite fresh enough. White and stooped like a malformed ape, it is voiceless, savage, and sometimes hungry. Fire ends it.",
  martense_degenerate: 'The Martense line went under the mountain when the house fell and took on the habits of the place. They hunt on all fours in the dark, and thunder wakes them.',
  exham_troglodyte: 'Beneath Exham Priory the cellars and the rats are one tale. These are what the rats were guarding: men gone on all fours, fattened in the pens, pale and fungous, grey-eyed, and long since unable to say what they descend from.',
  rat_swarm: 'Gigantic rats, lean, filthy and ravenous, milling over one another and pouring at whatever stands. Their army devoured fowl, cats, dogs, hogs and sheep, and men besides.',
  winged_hybrid: 'At the Festival in Kingsport they come up out of the crypt on beaten wings in the shape of men, and nobody in the town will say why the old church bell is so slow.',
  moon_bog_wraith: 'The wraiths of the Moon-Bog: airy shapes in white, half-indeterminate, their translucent arms beckoning to the piping of unseen flutes; those who follow go down into the bog. They take the mind before the body.',
  being_of_ib: 'Green as the lake of Ib, with bulging eyes, pouting flabby lips and curious ears, and without voice. They came down from the moon in a mist. Sarnath was built where they lived.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  nameless_city_reptile: 'A crawling thing of the Nameless City, scaly, patient, as old as the desert. It lies in the low passages and moves only when you have gone in too far to turn.',
  hybrid_mummy: "Under the pyramid, in the black chambers: a man's body and a beast's head, wrapped, rising from a niche. Not dead, not alive, and not stopped by a door.",
  venusian_man_lizard: 'A man-lizard of Venus: a flat head, green skin like a frog\'s, stumps that end in suckers. They build, they pray to crystals, and they fight with swords and poison darts. When the tentacles on its breast sway, it is laughing.', // (2026-12-22, Phase 18 decision 11: the tale's note)
  beast_in_the_cave: "What a guide led a boy toward in the dark of the great cave: white, blind, human in its gait. It is, in its way, still a man.",
  child_of_yig: 'Yig\'s children are many, and small, and they follow the scent of anyone who has hurt a snake. They are far better than you at finding you.',
  albino_penguin: 'A blind white bird that wanders the dark galleries beneath the ice, going toward the sound of its own feet. Miserable things. Their ancestors were bred.',
  gnoph_keh: 'The hairy, many-limbed horror of the northern ice. It came down with the glaciers and hunted men, and it has not left off.',
  // The greater
  mi_go: 'The Fungi from Yuggoth: pinkish, crustaceous, winged, with a cluster of waving feelers where a head should be. Careful, quiet and unhurried. They take brains out and never quite finish.',
  elder_thing: 'Barrel-bodied, star-headed, with membranous wings and tubular feelers. Not our enemy by temperament: they built a world and were undone by their own servants. Sometimes they are gentle.',
  shoggoth: 'A protoplasmic mass that makes eyes and mouths at will. They obeyed once. They remember obeying. They say one thing, over and over, and it is not a word you want to hear near.',
  star_spawn: "Star-spawn of Cthulhu: a race shaped like octopi that came down from the stars and fought the Elder Things for the new lands, until R'lyeh sank and took them with it. What is cut from them creeps back.", // (2026-12-21, Phase 17 decision 10: the tale's note)
  yithian: 'The Great Race of Yith: rugose cones with claws and a trumpet-eyed head. They take what they need of other minds, and they put it back, mostly.',
  flying_polyp: 'Half-visible, made of whistling, they keep to windowless towers and are seen only when they wish. The wind that comes before them is what you hear first.',
  gug: 'The gugs, hairy and gigantic, once reared stone circles in the enchanted wood, until an abomination of theirs reached the ears of earth\'s gods and they were banished to the caverns below. Their mouths open from crown to chin. They have no voice.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  dhole: 'No one has seen a bhole or guessed what it may be like. It is known by the rustling it makes among the bones of Pnath and the slimy touch it has when it wriggles past: a great slippery length, bleached and viscous.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  shantak: 'Larger than elephants, scaly, with heads like a horse\'s, and the rime and nitre of the nether pits still cling to their wings. They nest on the peaks between Leng and Inganok. They fear the night-gaunts.', // (2026-12-21, Phase 16 decision 4: the tale's note)
  formless_spawn: "Tsathoggua's spawn: a black mass that spreads and draws back, taking its shape from the last thing it ate. Fire is the one thing it prefers not to swallow.",
  yekubian: 'A worm of Yekub, grey, man-thick and twice a man\'s length, that sends crystal cubes across the stars to trade its mind for whatever looks into them. It speaks with the red spikes about its neck. It never could manage a man\'s body.', // (2026-12-22, Phase 18 decision 11: the tale's note)
  being_from_beyond: 'What Tillinghast\'s resonator brought into sight: an inky jelly afloat at a man\'s chest, never still, quivering, launching its whole mass at what it devours. It is seen only by a mind that cannot rest.',
  thousand_young: "The Thousand Young of the Black Goat: black, rubbery, cloven-footed, ropy with tentacles. They are the Goat's brood, and the woods' answer to the farmer who cuts a tree.",
  // The named
  colour_out_of_space: 'Not a monster so much as a stain on the idea of colour. It drinks the life out of the land, and paints the dying in a shade that does not exist.',
  wilbur_whateley: "Wilbur Whateley came to his growth in a year and a half, stood seven feet tall at ten, and read the Necronomicon aloud in the barn in his grandfather's voice. He is not entirely his mother's son.",
  dunwich_horror: "Wilbur's twin brother, if the word is allowed: it grew in the farmhouse on cattle, and cannot be seen without the Powder of Ibn Ghazi. It leaves tracks like a hogshead rolled through mud.",
  keziah_mason: 'A witch of 1692 who passed through the wall of a Salem gaol cell, and who keeps a rat with a human face to carry her messages. She knows where the corners lead.',
  brown_jenkin: 'The rat with the little man\'s hands and the sharp yellow teeth. It runs between the walls of the Witch House, and it prefers the sleeping.',
  black_man: 'The Black Man of the witch-cult: a tall, lean man of a dead black, hairless, in a shapeless black robe. In the dream he did not speak; he pointed to the book to be signed. One of the thousand masks of ' + (__DEMO__ ? 'the dark.' : 'the crawling chaos.'), // (2026-12-05: his look is the tale's, docs/CREATURE_REVIEWS.md §6: no pen and no ice in it)
  joseph_curwen: 'Curwen of Providence, who never aged, who sent for the Essential Saltes, and who killed the boy he had made himself resemble. He said the dead might be consulted. It was the dead who consulted him.',
  simon_orne: 'Simon Orne of Salem, who lived by the Saltes a hundred and fifty years, and wrote letters to Curwen in a hand that was the same at both ends of them.',
  edward_hutchinson: 'Hutchinson, of Salem, known for his skill with a pendulum and his place at Curwen\'s table. Not on your side: simply the sort of man who can be reasoned with.',
  curwen_pit_thing: "Down in the pits beneath Pawtuxet the failed answers to Curwen's questions are kept in the dark. One of them is not a failure, which is why it is chained.",
  ephraim_waite: 'Ephraim Waite, of Innsmouth blood, who died and did not stop: he changed bodies as other men change coats, and his last was a young woman\'s.',
  haunter_of_the_dark: 'The thing that sleeps in the Starry Wisdom church, in the stone and the dark. It cannot abide light, and it is always in the room where the light has just gone out.',
  whisperer: "Something has sat down in Henry Akeley's chair; its hands are wax and its face is a mask. It will talk for hours about the stars, in a voice made of buzzing.",
  the_hound: 'The Hound of the amulet: it bays on the moor and in the mind. It will follow a thief across the sea for a stolen jade charm, and it has the patience of the grave.',
  the_unnamable: __DEMO__ ? "A thing that cannot be named is only a thing nobody has dared to name. The attic in Arkham had one. Manton was wrong." : "A thing that cannot be named is, in Carter's phrase, only a thing nobody has dared to name. The attic in Arkham had one. Manton was wrong.",
  shunned_house_entity: 'In the cellar of the shunned house, a yellowish vapour with a human shape, and beneath it a mass that fed on whatever lived above. Fire and acid were not wasted.',
  lilith: 'Lilith of the Red Hook ritual, bride of the Devil, in the shape of a woman who is not quite alive, whom Suydam brought from the East to marry on the night of the ceremony.',
  zann_window_thing: 'A chaos of music-fed darkness beyond a gable window in the Rue d’Auseil, at the end of a street no one has found since. A viol held it back for years. The player is dead, and still playing.',
  voice_in_the_tomb: 'From the open tomb a voice wells up: deep, hollow, gelatinous, remote, unearthly, inhuman, disembodied. It says one thing: "YOU FOOL, WARREN IS DEAD!" It is, I think, the worst voice.',
  high_priest: 'The High Priest Not to Be Described wears a yellow silk mask over a face no one has seen, and sits in a stone monastery on the cold waste of Leng, and plays a flute. One does not look at the hands.',
  colossus_pyramids: 'Under the pyramids, in the shaft below the Sphinx, the many-headed colossus that the mummies serve. Houdini saw its hands and fainted; the Egyptian priests are not surprised.',
  martins_beach_horror: 'Its young, killed at sea, was fifty feet long: a gilled fish with rudimentary forelegs, six-toed feet and a single deep-set eye. Of the adult the men on the rope saw only the sea.',
  dr_munoz: 'Dr. Muñoz keeps his rooms at fifty-five degrees, and an ammonia engine to cool his own flesh, and holds that life runs on will alone. It is a very good will.',
  charles_le_sorcier: 'Charles le Sorcier, of the house of C—, who took the elixir of Michel Mauvais and kept alive six hundred years, killing every heir who might have found him out. The last of the line.',
  medusa_gorgon: 'A Gorgon of Medusa\'s Coil: a woman whose hair is a living thing and whose husband painted her. She looks at him as though from a long way back.',
  hypnos: 'Hypnos, the god of sleep, who haunts a sculptor and his friend. The friend died of the dreams, and the sculptor will not say who he was. There is a face in the marble that is the sculptor\'s.',
  the_outsider: 'A thing out of a vault beneath a decayed castle, rotted, ghoulish, climbed up at last to the lit world. It is what the mirror shows when the mirror is true.',
  terrible_old_man: 'The Terrible Old Man of Kingsport keeps a shelf of bottles with lead pendulums that swing without wind. Three burglars tried his house. The bottles had not been swinging for fun.',
  zkauba: 'Zkauba of Yaddith, clawed and tapir-snouted, a wizard whose spells keep the bholes in their burrows. Randolph Carter woke one day inside him, and neither has forgiven it. Among men he wears a waxen mask.',
  // The great old ones
  cthulhu: 'Cthulhu waits in R\'lyeh, in the house of the dead one. Dreaming; not dead. The stars come right every so often, and it is easier than anyone expects to wake it.',
  father_dagon: 'Father Dagon: the vast thing from the deeps that the Marshes worship, who will rise out of Devil Reef when the stars are right to raise the sleepers.',
  mother_hydra: "Mother Hydra. Old Zadok named her once: the children 'shud never die, but go back to the Mother Hydra an' Father Dagon what we all come from onct.' She is of their kind, and vast.",
  hastur: 'Hastur the Unspeakable, He Who Is Not To Be Named, in the black lake beside Carcosa. His name must not be said three times. It is easy to hear it said twice.',
  tsathoggua: 'The toad-god of Zhothaqquah, dozing in black N\'kai beneath K\'n-yan. He is not cruel, and he is not kind, and the ones he eats have not asked for kindness.',
  ghatanothoa: 'Ghatanothoa, the Dark God in the crypts under the fortress on Yaddith-Gho. Sight of it, or of its image, turns the flesh to stone and leather and leaves the brain alive within. None dared climb: its priests kept their altars near the mountain\'s base.',
  rhan_tegoth: 'Rhan-Tegoth, the Horror in the Museum: ten feet high even crouched, six-limbed, its whole dark hide a fur of little mouths. It came from the warm seas of Yuggoth, and it starts forward from an ivory throne when it has been fed.',
  yig: 'Yig, the Father of Serpents, merciful to snakes and unkind to those who harm them. The plains tribes say he is the god of the grass, and he does not forget.',
  bokrug: 'Bokrug, the great water-lizard, whose sea-green idol the beings of Ib danced before. Sarnath slew them, took the idol, and kept a rite in detestation of Bokrug a thousand years, until DOOM came to Sarnath.', // (2026-12-22, Phase 16 decision 4: the tale's note)
  nug: 'Nug and Yeb, twin gods from the pits of Yoth, spawned of Yog-Sothoth. Nug wears the dark. All it asks is that its sleep go undisturbed.',
  yeb: "Yeb is Nug's brother, or something larger than a brother. The people of Tsath do not pray to him. They sweep before his door.",
  great_ones: 'The gods of Earth, who dwell on Kadath: weak, and mild, and gone, who left a few strange things to guard the door.',
  // The outer gods
  azathoth: 'The blind idiot god Azathoth, at the centre of ultimate chaos in a black void. The piping of the flutes is what keeps its dreaming in time. It gnaws, and mutters what it dreamed and could not understand.',
  daemon_pipers: 'The two amorphous idiot flute-players who pipe at the centre of Chaos. The flute is cracked, the paw that clutches it was never meant to, and out of the tune, by chance, come worlds.',
  other_gods: 'The blind, voiceless, mindless gods of the outer hells, who guard the feeble gods of earth. They dance, and it is not to any music of their own. Barzai the Wise went up to look.',
  yog_sothoth: 'Yog-Sothoth is the gate. Yog-Sothoth is the key and the guardian of the gate. Past, present and future are one in Yog-Sothoth, which knows where the Old Ones broke through. Seen once, or nearly: only a congeries of iridescent globes.',
  umr_at_tawil: "'Umr at-Tawil, the Prolonged of Life, Guardian of the Gate, the one the Silver Key is for: ancient beyond comfort. He opens the last door for those who have paid.",
  ancient_ones: 'The Ancient Ones, cloaked and mitred on their pedestals beyond the First Gate. They nod and sway, and what they dream opens the way to the Ultimate one. One pedestal is empty.',
  shub_niggurath: 'Shub-Niggurath, the Black Goat of the Woods with a Thousand Young, whose name is cried at every rite and whose shape no one has set down. A cloud, one letter says. It bleats.',
  nyarlathotep: 'Nyarlathotep, the Crawling Chaos, soul and messenger of the Other Gods: a tall, slim man with the young face of an antique Pharaoh, who buys instruments of glass and metal and shows people things. He has a thousand other forms. He is laughing at all of it.',
  // Those who do not wish you harm
  nodens: "Nodens, hoary and primal, Lord of the Great Abyss, who rides in a great shell balanced on the backs of dolphins. The night-gaunts bow to him, and not to Nyarlathotep. He once held out a wizened hand to a philosopher at a high window.", // (2026-12-24, Phase 21 decision 10: the shell balanced, not drawn, and no smile)
  tritons: "The sportive tritons of Nodens' train. Their conches gave weird blasts when he came to the strange high house in the mist, and the tunes, they say, were learned from the Elder Ones.", // (2026-12-24, Phase 21 decision 10: the tale's words)
  cats_of_ulthar: 'The cats of Ulthar, where no man may kill a cat. The old cotter and his wife did, until the night there was not a cat to be found in the town. They remember a kindness as long as an injury.',
  pickman: 'Richard Upton Pickman, painter of Boston, who is now one of the things he painted. He sits on a gravestone stolen from the Granary Burying Ground, commands a good many ghouls, and still remembers a little English.',
  nasht_kaman_thah: 'Nasht and Kaman-Thah, the bearded priests of the cavern of flame, at the foot of the seventy steps. They will tell you that no man knows where unknown Kadath lies, and that to look for it will be the death of your soul.',
  algol_light_being: 'The Brother of Light comes to sleepers in their deepest dreams, a being of liquid light, with no malice. If anything it is curious about the human mind.',
  yithian_archivist: 'An archivist of the Great Race, set to keep the Archives, with the gentle manner of one who has seen every age of the Earth and found them equally interesting.',
};
