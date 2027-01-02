# The lit doors and the side quests

Asked (2026-12-27): "Early-game navigation presents significant challenges, as players frequently enter high-level regions and
perish, indicating a need for improved directional guidance. Boss encounters are disproportionately difficult at lower levels,
necessitating excessive farming. Furthermore, the high density of enemies at points of interest (POIs) results in frustrating combat
encounters.

Proposed mechanical adjustments include increasing revolver damage and potentially introducing silver ammunition for enhanced damage
against specific enemies, as well as implementing critical strike probabilities for weapons. To facilitate faster progression and
reduce mindless grinding, the game should incorporate a diverse range of side quests (e.g., retrieval and elimination tasks).
Additionally, reducing the damage penalty applied when a player is over-leveled for a boss fight would improve balance. Implementing
sequential side quests for optional bosses would further provide clear direction.

Currently, the difficulty curve may alienate non-veteran players and frustrate veterans, potentially leading to refunds or
abandonment. Increasing soul acquisition from enemies is also recommended. These suggestions are intended as inspiration to
cultivate an exceptional experience across all player types and progression stages, maintaining a balance that avoids excessive ease
or frustration. Finally, consider adding new voice lines for these quests."

And after it, of who should ask them: "Note: Certain quests could incorporate a mechanic similar to Bloodborne, allowing players to
interact with unseen characters through windows or doors, thereby eliminating the requirement for 3D models." Of what may be seen of
them: "you cant see the people in any way only maybe very vaint sillouhettes". Of how they sound: "create custom voices for the new
questgiver voices".

This page is the side quests: who asks them, how a lit door is made, and how a new one is added. The rest of that request is written
elsewhere: silver, critical strikes and what counts past a horror's standing in [SPEC.md](SPEC.md) §3B and §3E, the guards at the
places in [LEVEL_DESIGN.md](LEVEL_DESIGN.md) ("How thick the enemies stand"), the horrors' measure in [REBALANCE.md](REBALANCE.md),
the voices in [VOICES.md](VOICES.md).

There are twenty-five quests. Twenty-one people behind doors ask one each; the other four are asked by people already met at an
Elder Sign (Willett, Wilmarth, Dyer, Nathaniel Peaslee). Twenty-three of the twenty-five are one chain, from the university to the
Dreamlands.

## A lit door

When the sleepers of these towns woke in the dream, those with a door went in and barred it. One is told by four things and never by
a face:

- **a voice**, through the wood;
- **a lantern** burning on an iron arm beside the door;
- **an Elder Sign in chalk** on the door;
- **a window with its curtains drawn** and a lamp beyond them. There may be a dimness in that light, of no shape anybody could name.

Nobody shut in is ever drawn: not at the door, not on the map, not in the journal or the field guide. That is the rule of the whole
thing, and it is the author's. Where a menu would show a portrait it shows their door. They have no model, no sprite and no portrait
to be found.

Who chalked the signs is not said outright. Señora Herrero saw them go: "They had a coat like yours." The night operator says it
plainly: "You chalked that sign on my door, the first night. Don't you remember?" The cats of Ulthar say that the investigator
always comes back. The same chalk is on the ground by each thing they send one to fetch.

### How it is found and built

| | |
| --- | --- |
| `data/shutIns.ts` | Who they are: name, title, realm, the place (`at`, metres from the realm's south-west corner), their quest, the front of their house, and what little of them dims the curtain (`dim`: broad or slight, how bent, a knot of hair or a hat, or `away` for one who keeps from the window) |
| `world/shutInPlan.ts` | Gives each the house nearest that place, laid last and with no draw from the plan's stream, so the rest of the town stands where it stood. Clears what is strewn in the way to the door and the window (`SHUT_IN.clear`), and takes out any foe's post within 14 m (`SHUT_IN.peace`): nobody is set upon while they talk |
| `world/shutInSight.ts` | Takes away what grows before the front and hides the lantern and the lit window from the land one comes over (up to 24 m off and 60 degrees to either side), and nothing else: a tree goes only while more than a fifth of the looks from there (`SHUT_SIGHT.hidden`) are lost to what grows. It took two, before Munroe's and the priest of Ilarnek's |
| `world/houseAddons.ts` `porticoColumns` | Before a lit door a hall's four columns stand in pairs at its ends (`PORTICO.lit`), so that none is before the window, or between the lens and whoever stands at the door |
| `world/shutInHouse.ts` | The front: its lower windows brought down to 1.95 m, where one can stand before them, laid out about the door as every front is (`world/houseFront.ts`), none nearer it than 1.7 m, and the lantern on the door's other side |
| `world/shutInAt.ts` | Where one of them is, for whatever else must know: the door, the step, the window; and the trodden ground before it, on which no grass grows |
| `world/stoops.ts` | The stone at the door is ground, so whoever knocks stands up on it. Where the land falls away more than 0.33 m before it, a second and lower stone is laid |

### How it looks

`render/shutInFront.ts` draws the front: the lantern, which sways and mends the mind as a street lamp does; the sign, 0.92 m tall,
drawn by `render/chalkSign.ts` as five strokes gone over twice; the light that comes under the door onto the stone, and through the
keyhole (a hovel's door has none). The rest of the ground floor is planked over, and most of the windows above it. Of all the
house's windows only the one by the door is lit, at any hour.

`render/shutPane.ts` is that window. The dimness goes to and fro and out of sight at either end, and takes 0.13 of the light's
strength; at its nearest, while they speak, 0.4. It has no edge to speak of: it is lost over 12 cm far off and over 5 cm near.
`render/shutInLife.ts` moves it. It stops when somebody comes within 6 m, comes to the side by the door once it is answering, stirs
with the voice, and goes back to its pacing when they are left. At Arthur Munroe's window there is never anything but light
(`dim.away`).

In the journal and the field guide `render/doorShown.ts` shows a piece of their own house front broken off, with its step, its sign,
its lantern and its window. A small picture of one shows the sign on the door. On the map a lit door is a sign of its own, called
only "A lit door" until they have been spoken with; after that it has their name.

### How one knocks (`systems/knock.ts`)

E at the door. The investigator goes up onto the step (2.6 m/s at most), and raps three times with his free hand. The voice answers
17 frames after the last. Six of the houses have a porch and two a row of columns: where a post or a column stands in the straight way
he goes round it, by the nearest place square before the door that he can walk to. If something still keeps him from the door for 200
frames he lets it be, and never raps on air. (Measured on 2026-12-28 from 7,190 starts, every 20 cm about all twenty-one doors: every
one ends on the step, the longest way in 112 frames. So do the starts from straight behind a post, tried at four of the eight.)

On the way up a fresh push of the stick or any other press breaks it off, and so does a stick turned away from the door; one still
held from the walk there does not, nor does E pressed again, which asks for the same, nor a choice of salt. A blow that lands breaks it
off at any time, whether or not it staggers him (the burn of a pool does not), and so does a journey begun from the map. In local co-op a
companion in his way makes room, and what befalls the companion calls nothing off. While they talk the camera turns a little to have the
window in the picture, and he turns toward it.

They mutter to themselves too, two lines each (`data/overheard.ts`), for whoever stands near and does not knock.

### How it sounds

- **The raps** are `RAPS` in `data/doorSounds.ts`: three, the last the firmest, each a crack over the hollow of the house behind it.
- **The voice** goes through `render/audio/throughDoor.ts`: nothing under 130 Hz or over 5,200 Hz, the edge taken off from 1,500 Hz
  up, a little of the hall behind it. A speaker is heard so if the cast says `door: true` (`data/speechCast.ts`): everyone of
  `data/shutIns.ts`, and nobody else.
- The first lines are made ready on the first rap, so that the answer is not late.

More of both in [SOUND.md](SOUND.md), and of the voices themselves in [VOICES.md](VOICES.md).

## The rules of a quest

A quest is data (`data/quests.ts`): stages, each with one goal and the journal's line for it, and a reward. The favours of the lit
doors are in `data/questsShutIns.ts` and all have the same bones:

1. **The knock.** The first word with them starts the quest and closes this stage. As a link of the chain begins, this is the stage
   that stands open, so the map leads to the next door.
2. **The favour.** Something to fetch, some creatures to put down, or, once, something handed over (and Dr. Willett has a letter read).
3. **The word that it is done.** They take it, give something for it, and say what they know of the horror behind it.
4. **The horror**, for those who know of one, and the reward as it falls. The next link begins with that, and its first note says whose
   door it is; they say so too, if they are called on again.

| Rule | How it is |
| --- | --- |
| **Fetch** (`fetch`, `data/errands.ts`, `systems/errands.ts`) | The thing lies at a place of interest from the start of the dream until it is taken up. One found before anybody asked is kept, and is had already when they do; its card says whose it is only once they have asked, not when the chain has merely named their door |
| **Hunt** (`hunt`, `systems/hunts.ts`) | Each of the creatures asked for that falls to the investigator while the stage is open counts, wherever it is met, once for every hunt that wants it. So does what falls to a fire of theirs, to a dungeon's trap or to a companion; what another creature fells does not. The map leads to the nearest of them still at its post on the open land, in the realm one stands in or else the hunt's own; never down into a dungeon. With every one of them down it leads nowhere until the next rest |
| **Give** (`give`) | Handed over at the door in the same word (the widow's laudanum) |
| **The gift on the way** (`gift`) | Given as a stage closes by its own goal; a stage the world passed over gives none. But work that was done is paid for: a thing fetched or a hunt finished whose horror falls before the word is had brings its gift as the horror does |
| **A horror already down** (`lenient`) | The later goals that are met close the stages before them, all at once. Whoever is behind the door is heard first all the same: the knock waits (`waits`), also where the chain had named the door and the horror fell on the way to it. They have a line of their own for it (`already`), and pay the reward, and the gift too if the thing they would have asked for had been found |
| **Two horrors** (Dr. Willett's) | The first waits for its own fall (`waits`): with Hutchinson down before him, Orne is still to be found, and both are paid for. Willett says which of the two is left, or that neither is, whether or not the chain had come to him |
| **The next link** (`next`) | Begun as this one is done. A link whose horrors are down already is passed over by the chain, but its door still pays when it is knocked at. One under way already is not passed over: nothing farther along begins until it is done. A save of the demo, whose chain ends in Arkham, goes on from there in the full game; and the demo's chain never leads into a realm it keeps shut |
| **What the map follows** | With nothing else followed, whatever was asked last, also at a door the chain had named. What is followed is not taken from anyone, but as it ends the map leads to the first link of its chain that stands open: never past one left open nearer by for a door farther along |
| **Out of order** | Nobody has to wait for the chain. Any lit door can be knocked at as soon as it is found, and its quest begins there |
| **Silver** | What a pocket has no room for (it holds 6, the cylinder counted) is paid for at 50 Echoes a round (`systems/questGifts.ts`) |
| **With a companion** | Its kills count for the host's hunts, as their Echoes do. It knocks at no door and takes nothing up ([COOP.md](COOP.md)) |
| **What is saved** | The quests and their stages as ever, the count of each open hunt (`hunted`), each thing taken up (among what has been read, as `Errand: <id>`), the silver and which kind is in the cylinder. A save from before any of it loads |

**What they pay.** The gifts and the reward of one quest together come to the price of the next level, or up to two and a half times
it, for whoever is where it is asked: at the deeper of the land's standing and the horror's. In the chain they are worth most at its
beginning (2.4 levels for the first), 1.3 to 1.5 in Providence and 1.0 to 1.3 past it. The older side quests that end in a horror
were brought up beside them on 2026-12-28 (0.7 to 1.0 of a level); they had paid between nothing and 2,000 Echoes.

**What silver is for.** It weighs 1.6 times lead on those the bestiary says it hurts, for the most part what has been a man and is
one no longer: ghouls, y'm-bhi, reanimated corpses, the Martense, the moon-bog wraiths, the hybrid mummies and the beast in the
cave; and of the horrors Keziah Mason and Brown Jenkin, Curwen, Orne and Hutchinson, the thing in Curwen's pits, Ephraim Waite, the
Hound, the Shunned House's entity, Lilith, the voice in the tomb, Dr. Muñoz, Charles le Sorcier, the Gorgon and the Outsider.

## The twenty-five

Pay is given on the way + at the end. "Level" is what all of it comes to against the price of the next level where it is asked,
silver at 50 Echoes a round, star-stones and insight not counted. The standing is the horror's (`data/bossStanding.ts`: Vigour and
Might bought), by which the chain is put in order inside a realm, to within a level. When the standings move, `tests/questPay.test.ts`
says which rows are to be mended.

| # | Quest (`id`) | Asked by | Realm, and the nearest Elder Sign | The favour | Leads to (standing) | Pays | Level |
| ---: | --- | --- | --- | --- | --- | --- | ---: |
| 1 | The Cold Room (`cold_room`) | Señora Herrero | University, Miskatonic Quad 13 m | The Doctor's Ammonia, at the Commencement Theatre | Dr. Muñoz (2) | 300 + 600 | 2.4 |
| 2 | Thirty-Two (`thirty_two`) | Antoine | University, Miskatonic Quad 91 m | The Old Count's Paper, at the Founders' Rotunda | Charles le Sorcier (5) | 500 + 1,000 | 1.7 |
| 3 | What West Left Walking (`wests_six`) | West's Assistant | University, Miskatonic Quad 81 m | Six reanimated corpses | The Outsider (8) | 600 and 6 silver + 1,500 | 1.9 |
| 4 | A Light on the Board (`light_on_the_board`) | The Night Operator | Arkham, Arkham Streets 21 m | Carter's Field Telephone, on Hangman's Hill | The Voice in the Tomb (9) | 800 + 1,800 | 1.6 |
| 5 | The Loom-Fixer's Rats (`loom_fixer`) | Joe Mazurewicz | Arkham, Witch House Stair 70 m | Five heaps of rats | none: names Brown Jenkin | 2,000 and 6 silver | 1.4 |
| 6 | What the Well Kept (`reservoir`) | Ammi Pierce | Arkham, Blasted Heath 43 m | Merwin's Lantern, at the Well on the Blasted Heath | The Colour Out of Space (11) | 900 + 2,200 and a star-stone | 1.5 |
| 7 | The Jade Hound (`jade_hound`) | St. John's Friend | Arkham, Witch House Stair 257 m | The Green Jade Amulet, in the Ghoul-Warren under Hill Street | The Hound (12) | 1,000 + 2,600 | 1.7 |
| 8 | Ward Two (`ward_two`) | Joel Manton | Arkham, Arkham Streets 61 m | Five ghouls | The Unnamable (14) | 1,000 + 2,800 | 1.4 |
| 9 | The Leaf He Signed (`black_book`) | Frank Elwood | Arkham, Arkham Streets 102 m | The Leaf from the Black Book, on Meadow Hill | The Black Man (15) | 1,200 + 3,200 and a star-stone | 1.4 |
| 10 | The Last Candle (`last_candle`) | Father Merluzzo | Providence, Belfry Stair 127 m | The Easter Candle, at the Ladd Observatory | The Haunter of the Dark (16) | 1,200 + 3,500 | 1.5 |
| 11 | The Third Man in the Car (`third_man`) | Joe Czanek | Providence, Kingsport Cliffs 60 m | Five winged hybrids | The Terrible Old Man (19) | 1,500 + 4,500 | 1.3 |
| 12 | The Correspondents (`correspondents`) | Dr. Willett, met at his sign | Providence, Benefit Street | Orne's Letter to Curwen, to be read | Simon Orne (20), then Edward Hutchinson (21) | 3,000 + 4,500 and 6 silver | 1.5 |
| 13 | The Sixth Carboy (`sixth_carboy`) | Dr. Whipple's Nephew | Providence, Benefit Street 69 m | The Sixth Carboy, at Curwen's Pawtuxet Farm | The Shunned House Entity (22) | 1,800 + 5,000 | 1.3 |
| 14 | The Singers of Red Hook (`red_hook`) | Thomas Malone | Providence, Belfry Stair 198 m | Eight Cthulhu cultists | Lilith (21) | 1,800 + 5,000 and a star-stone | 1.3 |
| 15 | The Frightened One (`doorstep`) | Edward Derby | Innsmouth, Innsmouth Square 22 m | Six Innsmouth hybrids | Ephraim Waite (10) | 2,000 + 5,000 | 1.2 |
| 16 | The Rope (`the_rope`) | The Captain's Widow | Innsmouth, Innsmouth Square 129 m | A dose of laudanum, given | The Horror at Martin's Beach (27) | 8,500 | 1.1 |
| 17 | The Portrait (`portrait`) | Antoine de Russy | Dunwich, Dark Mountain 249 m | Marsh's Canvas, at the Round Mountain Stones | The Gorgon of Medusa's Coil (18) | 1,500 + 5,500 | 1.0 |
| 18 | Wilbur's Diary (`cipher`) | Mamie Bishop | Dunwich, Dunwich Village 16 m | Wilbur's Diary, in the Tunnel of the Bridge | Wilbur Whateley (24) | 2,000 + 6,000 | 1.2 |
| 19 | Away from the Window (`the_window`) | Arthur Munroe | Vermont, Dark Mountain 179 m | Eight of the Martense | none | 7,500 and 6 silver | 1.1 |
| 20 | No Photographs (`no_photographs`) | Albert Wilmarth, met at his sign | Vermont, the foot of the road | Five Mi-Go | none | 7,500 and 1 insight | 1.1 |
| 21 | The Cats' Council (`kittens`) | Atal | Dreamlands, Ulthar 68 m | Eight zoogs | none | 10,000 and 2 star-stones | 1.0 |
| 22 | The Marble Head (`sleepless`) | The Sculptor | Dreamlands, Ulthar 99 m | The Marble Head, at the Edge of Leng | Hypnos (29) | 3,000 + 8,500 and 1 insight | 1.2 |
| 23 | Wet Feet (`wet_feet`) | A Priest of Ilarnek | Dreamlands, Shores of Ib 68 m | The Idol of Ib, in the Wamps' Fen | Bokrug (32) | 3,000 + 10,000 and a star-stone | 1.3 |
| – | The One on the End (`sledge_dogs`) | Professor Dyer, met at his sign | Mountains of Madness, the camp | Five gnoph-kehs | none | 9,000 and a star-stone | 1.0 |
| – | Low Ceilings (`low_ceilings`) | Nathaniel Peaslee, met at his sign | Pnakotus, the camp | Five nameless-city reptiles | none | 10,000 and a star-stone | 1.0 |

The last two stand by themselves: the camps are too far off for a door to send anyone to.

### The university

**The Cold Room.** Señora Herrero keeps the lodging-house of "Cool Air", and Dr. Muñoz has the rooms at the top; she has shut herself up
in a neighbour's. Her son Esteban was carrying the doctor ammonia for his cooling engine when the sleepers fell asleep. He saw him
without his coat, ran, and left the bottle at the Commencement Theatre. She is afraid that the doctor will come for it himself. Told
that it is found, she thinks again: he has been dead eighteen years, and the cold is all that keeps him on his feet, so he will have
no more. His engine has stopped; go up while he is warm. "Kindly, if you can." Next: "A Frenchman. He counts out loud."

**Thirty-Two.** Antoine is the last Comte of "The Alchemist". Every man of his house has died at thirty-two for six hundred years,
he will be thirty-two when it is light, and he has counted every hour since supper. He is dry about all of it. His father wrote down
what he suspected, and old Pierre hid the paper at the Founders' Rotunda. It says that they did not die of a curse, they died of a
man: Charles le Sorcier has sat in the cellars of the castle the whole time, coming up once in a generation to do it by hand. "He's
expecting me tonight. I'd much rather he had you." Next: a man behind the School of Medicine who washes his hands all night.

**What West Left Walking.** The nameless assistant of "Herbert West—Reanimator" was with West for seventeen years, and hears six of
their dead on the grounds. They have had West; he is who is left. He counts their footsteps and washes his hands. For the six he
pushes silver through the letter slot, which he had cast after Bolton and never dared to use. Then he tells of one below the castle
that is not theirs: "We never made anything that could WEEP." It saw itself in a mirror and went home to its crypt, and it will hold
out its hand. Next: the girl at the telephone exchange in Arkham.

### Arkham

**A Light on the Board.** The night operator has been forty hours at the switchboard. Every line out of Arkham is dead but one that
nobody put in, and on it there is wet breathing and then a laugh. It runs from the field telephone of "The Statement of Randolph
Carter", dropped on Hangman's Hill. With both ends of the line she answers it, and it knows her name. It says that Warren is dead,
and is she alone. The Voice is in the tomb in the swamp: "hang up for me." Next: a man by the Witch House who prays on the party
line.

**The Loom-Fixer's Rats.** Joe Mazurewicz had the ground floor of the house in "The Dreams in the Witch House", and prayed aloud to
keep the others awake. Now the rats sit under his window and listen, and carry it back to that house. He wants five heaps of them
killed. His pay is the silver that Father Iwanicki blessed for him, "fast", because he was not happy to bless such a thing. It is
meant for Brown Jenkin, who is in that house with the old woman; they are the matter of another quest (Gilman's, `witch_house`), so
this one ends here. If Brown Jenkin is down already he knows it by the quiet, and says so. Next: old Pierce, up by the heath.

**What the Well Kept.** Ammi Pierce was Nahum Gardner's neighbour in "The Colour Out of Space", and his mind wanders: he takes the
knock for Nahum's. The boy Merwin went out to the well with a lantern, and all that was found was the lantern, run like candle wax.
He buried it and it will not stay buried. He wants to know if it is still warm. The paint goes grey where it is set down; it is
warm. The thing never all left, and has had forty years to feed: "Keep moving, and don't stand where the light is." Next: a man by
the old churchyard, where something howls.

**The Jade Hound.** The survivor of "The Hound" robbed graves with St. John for a museum of their own, and they took a jade amulet
from a man who had been bitten through five hundred years before. St. John is dead, and he hears a dog all the time. He was bringing
it back when the ghouls took it from him, and it lies in their warren. He will only look at it through the glass. Whoever carries it
is scented: the Hound comes up in the old churchyard, and it is no hound. "Never mind the baying. Listen for WINGS." Silver hurts
it. Next: a schoolmaster at St. Mary's who laughed at every word of this.

**Ward Two.** Joel Manton of "The Unnamable" is a high-school principal in a hospital bed, stiff and exact, with two holes in his
chest. He told the doctors that it was a bull. The ghouls come by his window for what the hospital throws away and eat it where
he can hear them; with five of them gone he tells what he saw, which he has never said aloud: everywhere at once, a
jelly with a thousand shapes and eyes, and a blemish. "I have taught grammar for twenty years, and there is no NOUN." It is in the
deserted house by the old burying ground. Next: a student called Elwood.

**The Leaf He Signed.** Frank Elwood sat up with Walter Gilman so that he should not walk in his sleep, and fell asleep, and has not
put his lamp out since. Gilman signed the Black Man's book without knowing it. The wind has the leaf on Meadow Hill, where it goes
round and round and never comes down. Elwood burns it, though it does not want to burn, and somewhere a long way off somebody is
polite about it. The Black Man will want another signature: "He asked for me by name last night. I'd sooner he asked for YOU." Next:
a priest on Federal Hill. In the demo the chain ends here.

### Providence

**The Last Candle.** Father Merluzzo of "The Haunter of the Dark" had his people stand round the black church all night with
candles, when the lamps failed in the storm, to keep in what cannot bear a light. The candles are nearly gone. The great Easter
candle went up to the Observatory with old Tommaso, who did not come down. Lit in his window it does two things: nobody on the
street is taken tonight, and the thing in the steeple looks at it and hates it, and so does not look at whoever is going up. "Keep
your lamp lit." Next: a man near the water who wants to confess, but to nobody who is a priest.

**The Third Man in the Car.** Joe Czanek is the one who waited outside with the motor running in "The Terrible Old Man". He heard
the screams and thought that Manny was being hard on an old man. Then the gate opened. He would drive away, but for the things with
wings on the roofs. For five of them he tells of the table of bottles with bits of lead hung inside, which the Old Man talks to, and
which swing. There are two new ones. "I don't want the gold. Just go in there, and let Angelo and Manny quit." Next: Dr. Willett.

**The Correspondents.** Dr. Willett of "The Case of Charles Dexter Ward" stands at his Elder Sign on Benefit Street and is no
shut-in. He ought to have said at the start that Curwen had two friends he wrote to, as old as himself. A letter of Orne's lies
before Curwen's gate; if it says what Willett thinks, both are in the city. They are apart tonight: Orne first, then Hutchinson. Let
neither of them come to the end of a chant, and use silver. "They have been corpses longer than they were men." It is the one quest
with two horrors, and Willett pays 3,000 for the first of them. Next: Dr. Whipple's nephew, who has been ordering acid by the
carboy.

**The Sixth Carboy.** The nephew in "The Shunned House" sat up in its cellar with his uncle Elihu, saw him go into the thing, and
saw every face it had, his uncle's last, which smiled at him. He is urgent and exact, and he is ordering supplies. Of six carboys of
vitriol five came; the carter left the last at the old farm at Pawtuxet. The shape in the mould on the cellar floor is "only its
ELBOW". He will pour from the street and it will come up to see. As a mist, keep out of it; "when it puts on a face you know, strike
then." Next: an Irishman near the vaults who has boarded up everything above his ground floor.

**The Singers of Red Hook.** Thomas Malone of "The Horror at Red Hook" is a detective on sick leave, who cannot bear anything tall
since three houses came down on him. He asks how many storeys there are behind whoever knocks. The cellars have followed him to
Providence, and men go down in ones and twos to sing. Eight fewer leaves her short of a choir. For it he tells the one thing he ever
saw frighten Lilith: a dead man ran at her golden seat and pushed it into the water. "So she can be frightened. I've held on to
that." Next: a door by the square in Innsmouth, and be kind to the one who is frightened.

### Innsmouth

**The Frightened One.** Two speak behind this door with one mouth. Edward Derby of "The Thing on the Doorstep" says his own name
often, to be sure of it; what wants his body is old Ephraim Waite, who is cold and bored and says that nothing is the matter. Six
men of the town walk him back each time he runs. With those six down he could go, and his hand will not turn the handle. "Kill him
whatever face he's wearing. Don't stop because it's hers." Ephraim is far weaker than his town; what the quest asks is the walk
through it. Next: a widow at the end of the town with a rope under her bed.

**The Rope.** The captain in "The Horror at Martin's Beach" caught a young thing fifty feet long and showed it for a quarter. Its
mother came. Twelve men took hold of a line and could not let go, and walked into the water in step. His widow does not open when
the tide is in, and has not slept since. For a dose of laudanum through the letter slot she tells how it is done: "It's her eye."
Look at her teeth, the foam, your own feet. It is the only favour that is handed over at the door, so this quest has a stage less
than the others that end in a horror, and pays all at the end. Next: an old gentleman near Dunwich who talks through his door about
a picture.

### Dunwich

**The Portrait.** Antoine de Russy of "Medusa's Coil" buried his son, his son's wife and their friend himself, with lime, and burned
the house down over them; her hair would not burn. The friend had painted her as she was. Now somebody has hung the picture on the
stones on Round Mountain, where it can see. It is to be brought rolled, with the paint inside. He puts it on the fire, and "Paint
doesn't HISS like that." She will have felt it, and is up and walking. "Don't look her in the face. Watch the hair." Next: Mamie
Bishop, in the village.

**Wilbur's Diary.** Mamie Bishop of "The Dunwich Horror" is brisk and afraid of nothing much. Wilbur Whateley is said to have died
in the library at Arkham, so who lights the lamp up at the farm? A deputy took his diary off the place and got as far as the covered
bridge. She kept his mother company long enough to learn the cipher, and reads it by a lamp held up to the glass. He is not dead but
not finished, and has no coat on now to hide it. "The dogs always went for him low. I'd do the same." Next: a man in Vermont who
will not come to his window. "Don't you ask him to."

### Vermont

**Away from the Window.** Everybody asks Arthur Munroe to come to the window. He wrote for the papers, and in "The Lurking Fear" he
is the one who stood at a window and was found with no face. He does not say so; he says that he is not fit to be seen, and his
window is the one where nothing ever shows. The Martense went indoors two hundred years ago and then down. One blue eye and one
brown is how they are known. Eight of them, and he pays with what the paper sent him for expenses. There is no horror behind it.
Next: Wilmarth.

**No Photographs.** Albert Wilmarth of "The Whisperer in Darkness" stands at his sign at the foot of the road. Akeley's dogs killed
one of the Outer Ones and he photographed it, and there was his woodshed on the film and nothing else; in a few hours it was gone.
Wilmarth would like to know what they do with their dead, so five are to be put down, and he sits up with a notebook to see who
comes. Nobody does. They go soft, and then they go. He will write a paper that nobody will print. Next: an old priest in Ulthar,
whose door belongs to a cat.

### The Dreamlands

**The Cats' Council.** Atal climbed Hatheg-Kla with Barzai the Wise ("The Other Gods") and came down alone, and is patriarch of
Ulthar now. He would open, but a cat is asleep against the door and in Ulthar one does not move them. The zoogs have been taking
kittens, and the cats have voted for war, which would burn the wood; eight dead zoogs might be taken as an apology. The cats know
before he is told. They leave two star-stones on the step, and he has lived too long to ask. Next: a sculptor on the lower road who
will not sleep.

**The Marble Head.** The sculptor of "Hypnos" asks to be talked to, about anything, so that he stays awake. He had one friend, who
told him that they must never sleep again, and slept; and the neighbours said that he had always lived alone, and showed him a
marble head that he had made. Men of Leng bought it. Held up to his window it is himself at twenty-five, and the Greek on its base
says Hypnos. "I gave him a face, and he's been going about in it." Hypnos is in the tower where he used to work. "He's very
beautiful, and you will want to lie down. Don't." Next: a priest by the lake who looks at people's feet.

**Wet Feet.** The priest of Ilarnek, from "The Doom That Came to Sarnath", asks everybody whether their feet are wet, and is sorry
about it. His temple keeps the sea-green idol of Ib, out of good manners. This week it got down off its pedestal and started for
home, on very short legs. Set on his step facing the lake, it turns round. Then it is awake, and he has no words for that. Bokrug
comes up when the mist is green. "He won't hurry. That's the only good thing I can tell you about him." Afterwards there is a potted
fern on the pedestal, and he likes it better. The chain ends here.

### The far camps

**The One on the End.** Professor Dyer of "At the Mountains of Madness" lost fifty-five dogs on the first expedition and told
everyone it was the wind. This time it is gnoph-kehs, which bring their own blizzard and take the dog on the end of the line, every
time. Five of them down, and the whole line lies down and sleeps.

**Low Ceilings.** Nathaniel Peaslee's diggers ("The Shadow Out of Time") have put down their tools. The city under the sand has
ceilings four feet high, and it was a while before anybody thought to ask what shape its builders were ("The Nameless City"). They
crawl, and they have had three of his men. He tells the others that it was ten and not five, and they go back down, singing.

## The things to fetch

Twelve (`data/errands.ts`). Each lies at a place of interest that was there before it, clear of the chest, the flask and the
keepsake there, on a flat stone or on the ground, in a ring of chalk with the same sign, with a pale candle's light about it
(`render/errandFigures.ts`); from farther off the same sign stands in light over it, and sinks into the flame as one comes up to
it. The grass is trodden down about the ring, or the idol and the marble head would lie hidden in it (`world/shutInAt.ts`).
Laying them moves nothing else at the place (`world/poiPlan.ts`). Taken up, one is shown on a card
(`ui/findCard.ts`) with its line, and with whose door it is wanted at if anybody has asked. The things themselves are modelled in
`render/errandCurios.ts`; three of them are sculptures (`render/carve.ts`): the hound, the head and the idol.

| Thing (`id`) | Lies at | What is seen of it |
| --- | --- | --- |
| The Doctor's Ammonia (`ammonia`) | The Commencement Theatre | Glass, in a basket of straw. Frost has grown on the outside of it |
| The Old Count's Paper (`counts_paper`) | The Founders' Rotunda | Folded small and sealed in black. Somebody has broken the seal, read it, and closed it again |
| Carter's Field Telephone (`field_telephone`) | Hangman's Hill | A box with a crank, and a wire that goes off through the grass. The box is warm |
| Merwin's Lantern (`merwins_lantern`) | The Well on the Blasted Heath | Iron, and it has run like wax. The grass is grey in the shape of it |
| The Green Jade Amulet (`jade_amulet`) | The Ghoul-Warren under Hill Street | A winged hound, sitting. A long way off, a dog begins to bark |
| The Leaf from the Black Book (`signed_leaf`) | Meadow Hill | One name on it, in a student's hand. It pulls a little, like a kite |
| The Easter Candle (`easter_candle`) | The Ladd Observatory | As long as an arm, and hardly burned. Old Tommaso's hat is beside it |
| The Sixth Carboy (`vitriol`) | Curwen's Pawtuxet Farm | Oil of vitriol, in green glass. The crate has gone black where it leaked |
| Marsh's Canvas (`marshs_canvas`) | The Round Mountain Stones | Rolled, with the paint inside. It is heavier than a canvas should be, and it is not quite still |
| Wilbur's Diary (`wilburs_diary`) | The Tunnel of the Bridge | A ledger, all in cipher, in a hand that was never a child's |
| The Marble Head (`marble_head`) | The Edge of Leng | A young man with his eyes closed. There are Greek letters round the base |
| The Idol of Ib (`green_idol`) | The Wamps' Fen | Sea-green, and no longer than a hand. It was facing the other way a moment ago |

In the demo the telephone is only "The Field Telephone": it has no Carter.

## How they give direction (`systems/guidance.ts`)

When what the investigator follows, or the land ahead, asks more than they have, the game says so and names something nearer their
strength. It names something to do before it names a land:

1. **a favour begun** that pays in Echoes and whose next step is within their strength: the one followed first, else the one nearest
   what they have;
2. else **someone behind a lit door** in the realm they stand in and have not spoken with, in the order of what their horrors ask;
3. else **the realm** that asks least of those with a seal still whole or such a door in it.

A favour or a door that asks more than five less than they have (`GUIDE.outgrown`) is not named. It is said:

- **at the border of a deep land**, within 70 m and headed for it for the better part of a second (a swerve about a tree says nothing):
  the HUD keeps a line of it, which stands three seconds more once they turn away, so that it does not flicker for one who walks along
  the border; and a notice says it twice in a sitting at most. Nothing is said in a horror's fight, under a roof, at a door, or on the
  way to what they follow when that lies on this side of the border: the first errand of the game ends forty metres short of
  Providence;
- **at a gate into a realm beyond them**, which holds them at the first step and lets them through if they press on for some three
  seconds or come back within the minute. Whoever has been in that realm once is not held again;
- **on first coming into such a realm**, and **after a fall** there or to a horror beyond them;
- **under the minimap** for as long as what they follow ends in a horror past them (`ui/questTracker.ts`).

The warning and what to turn to instead are two notices, one after the other: a single one of both was too long to be read in the
four seconds a notice stands. When a favour begins or ends, that line is always shown: whatever else a horror's fall has to say, and once
the screen can be read again where a talk, a menu, the veil or a death covers it (`must`, `ui/noticeFade.ts`). The notices' clock stands
while any screen is open over the world, so what is asked and given at a door is read when the talk is over, and what a horror left is
still read after the card of its relic, which opens by itself.

Walter Gilman does it in person: to whoever is not ready for Keziah he says so, and sends them to the people with a lamp by the
door, who "know where the lesser things live".

## A new person behind a door

1. **Choose the horror first**, from those nobody leads to, and its place in the chain: realms in the order of the journey, and
   inside one the horrors in the order of their standing. A favour with no horror goes last in its realm.
2. **Who.** A line in `data/shutIns.ts`, in the array of their realm: `id`, `name`, `title`, `region`, `at`, `quest`, `front`,
   `dim`. Take somebody the tales already have. `at` must have a house of the town within 12 m; `front` must say what that house is;
   `tests/shutIns.test.ts` holds the two together and shows what it found where they differ.
3. **What they say.** An entry in `data/speechShutIns.ts` (or `speechShutInsFar.ts` past Providence): `ask`, `wait`, `back`, `done`,
   and `already` if there is a horror that may be down before anyone knocks (it takes the place of `ask`, so it must stand alone);
   `after` and `backSlain` where they are wanted, and `still`: how many lines of `back` hold when the horror fell while the favour was
   under way (the rest send one against it). No line
   may name a point of the compass: a recorded line cannot be turned with the map. Two lines to mutter in `data/overheard.ts`.
4. **The quest.** In `data/questsShutIns.ts`, by `favour(title, next, done, reward, knock, ..., back, slay)`. Point the link before
   it at it (`next`), and have the one before send people on in `done`. The first note says whose door it is and how to know it.
5. **The thing**, for a retrieval: an entry in `data/errands.ts` (a place of interest that has none yet), and its figure in `FORMS`
   of `render/errandCurios.ts`.
6. **The pay**: a level, or a little more, at the deeper of the land's standing and the horror's. `tests/questPay.test.ts` has the
   bounds.
7. **The languages**: the quest, the person's lines, the thing and the overheard lines in German, French and Spanish:
   `data/lang/story/<lang>/questsShutIns.ts`, `peopleShutIns.ts`, `errands.ts`, `overheard.ts` ([LOCALIZATION.md](LOCALIZATION.md)).
8. **The voice**: a line in `CAST` (`data/speechCast.ts`) with `door: true`, a voice designed for them, and the recordings
   ([VOICES.md](VOICES.md)).
9. **The demo**: if they are in its two realms, add their id, quest, thing and voice (`npc:<id>`) to `data/demoContent.ts`; if not,
   nothing. Its rules cut whoever is not on the list.
10. **Look at it**: `node tools/poi_studio.mjs <out> --doors <id>` for the house, `node tools/door_shots.mjs <out> <id>` for the
    knock and the talk, `node tools/menu_shots.mjs <out> people_doors curios_errands` for the menus ([TOOLS.md](TOOLS.md)).

## What holds it

| Test | What it keeps |
| --- | --- |
| `tests/shutIns.test.ts` | Everyone has a house of their own near where they are said to be, with a window beside the door; the way to it is clear and close enough to knock from; the door is where the knuckles find it; the journal's front is the town's; no tree hides its lights from the land before it; no foe has its post near; the name is not told before they are met; no wind in a recorded line |
| `tests/sideQuests.test.ts` | The chain runs from first to last in the order of the realms and of the horrors; each thing is asked for once and can be reached; a favour played through step by step; hunts and whose kills count in them, a horror's fall however it comes, things found early, horrors down early, doors knocked at out of their order, the laudanum, silver past the pocket; every quest can be finished; old saves load. At the end every one of them is done in a hundred and fifty orders drawn at random, each twice, once with nights between: nobody's asking is passed over, each ends once and is paid once for all that was done for it, the chain waits for a link left open, the map never leads past one, and a night changes nothing |
| `tests/questPay.test.ts` | What each pays, against a level; the older side quests; that the chain pays more as it goes; that the table above has the standings, the pay and the levels as they are |
| `tests/knock.test.ts` | The walk up, round a porch's posts too, the three raps, the answer; what breaks it off (a blow, a death, a journey, a change of mind) and what does not; that a companion is not in his way; that he lets it be where he cannot come to the door; the stone as ground |
| `tests/winds.test.ts` | Every wind said of a place, in four languages, is the map's as it is drawn. A new line with a wind in it is listed there by hand |
| `tests/guidance.test.ts` | What is named in place of a horror or a land past one's strength; when a border or a gate warns of what lies beyond it, and when it keeps quiet |
| `tests/speech.test.ts` | Each line is said exactly as it is performed, and each speaker has a voice |
| `tests/storyI18n.test.ts` | Each line is in every language |
| `tests/demo/shutIns.test.ts` | (`npm run check:demo`) The demo has its nine and their chain, and nothing of the others |
