# What the dungeons, the boss halls and the arenas sound of

Asked for on 2026-12-28: "significantly increase the sound design of all dungeons, boss rooms and arenas". Every one of the 28 dungeons (395
rooms), their 28 boss halls and the 20 open arenas has a sound of its own now. This file is the plan it was built to, what stands where, and how
to change it. The rest of the game's sound: [SOUND.md](SOUND.md). The places themselves: [LEVEL_DESIGN.md](LEVEL_DESIGN.md),
[BOSS_PLACES.md](BOSS_PLACES.md).

## What was wrong

Measured and read before anything was built:

- **A dungeon sounded of its building kit, not of itself** (`data/dungeonAmbience.ts`): two houses built of one kit had one air, and a dungeon with no
  roof had none, only the land's.
- **No boss hall and no arena had any sound of its own**, but Yig's temple. A hall sounded of its kit, an arena of the realm it stands in. Cthulhu's
  court, between the wind's gusts, came to −54 dBFS: silence.
- **Nothing sounded where it stands.** Muñoz's engine, the treadwheel at Ferenczy's castle, the thirteen balefires and the bell in the steeple were seen
  and not heard. The spots (a drip, a creak) came from no place in the room.
- **Every place answered alike.** One long echo and one short served a book-lined foyer, a steeple and an oubliette.
- **The place took no part in the fight.** A blow that shakes the camera shook nothing loose; the hall was the same before the horror woke, in its last
  phase and over its body.
- **The hush before a horror** (`render/audio/dread.ts`), which is right for the land, left nothing at all to hear in the one room that matters most.

## What was considered

1. *More beds and more spots in the kit tables.* Cheap, and it would have made the same places louder. A hall would still not be itself.
2. *One long recording for each place, with everything in it.* Rich at first, but it turns every half minute, nothing in it can be walked up to, and it
   cannot follow the fight.
3. **Each place built of parts: an air, the things that sound where they stand, what comes from the dark, what goes by, and the room's own echo, all
   driven by where the investigator stands and by how the fight goes.** This is what was built. It costs the most work and it is the only one
   in which what is heard is what is seen.

The made recordings are ElevenLabs sound effects (the author: "you can of course use my elevenlabs connector"), one clear sound to a prompt, written from the
tale's words and from what stands in the room.

## How a place is made

| Part | What it is | Where it is said |
| --- | --- | --- |
| **Air** (`bed`) | the place's own held sound, 20 s, read twice, one to either side at slightly different speeds, so that it is wide and never seems to turn. A dungeon with two natures has two or more *zones*: Akeley's house and the mine under it; the mansion and the coal cellar with the pit | `PlaceZone.bed`, `StageSound.bed` |
| **Roused air** (`roused`) | a boss place's second air. It rises from phase to phase of the fight, so the last phase does not sound as the first did | `StageSound.roused` |
| **Things** (`things`) | what sounds where it stands: held (an engine, a well, a fire) or taking its turn (a chain, a shutter). Most are tied to a set piece by its name, so moving the piece moves the sound. Some keep the time of what is seen to swing (`beat`: the library's clock) | `PlaceThing` |
| **What stands along the walls** | the casks, coffins, cases, chains and bones each hall is furnished with, and the roof of every room: seldom, one of them settles, ticks or stirs, where it is drawn | `data/placeFurnishing.ts`, `render/standing.ts`, `render/audio/furnishing.ts` |
| **Seen** (`seen`) | what is seen to happen in a court is heard as it does: each step of a chase of lights, an arc between two pylons, Azathoth's drums at the drummers' own strokes | `PlaceSeen`, `render/seenPlays.ts` |
| **From the dark** (`spots`) | now and then, from no one place: the watchdog on the campus, the gong of Tsath | `PlaceSpot` |
| **Haunts** (`haunts`) | something that goes by and is not seen: a tread overhead, rats keeping pace inside the wall, a thing swimming up from under the floor. Moving, seldom (minutes apart), never in a fight, and it is never an enemy: a real enemy still has its own sounds and its own warning | `PlaceHaunt`, `render/audio/haunts.ts` |
| **Matter** (`matter`, `also`) | what the place is built and furnished of: a heavy blow, the horror's landing or a wall struck shakes that loose: grit from a vault, glasses on Muñoz's shelves, books in Waite's library, sand down a pyramid's stair | `StageSound.matter`, `render/audio/hallAnswer.ts` |
| **Wake and end** | the place's answer as the fight closes, and as the horror falls | `StageSound.wake`, `.end` |
| **Afterwards** | a thing may sound only while the horror lives (`living`), only once it is dead (`after`), only in the fight or only out of it. Muñoz's engine stops with him, and his ice begins to drip | `When` |
| **Echo** | the tail of each room worked out from its size and what it is built and hung with, and for the places that do more than a box does, a voice of their own | `data/hallVoices.ts`, `render/audio/hallImpulse.ts`, `hallPlan.ts` |
| **Thresholds** | the next zone is heard at its doorway, dulled; the land at a dungeon's entrance; a hall through the fog at its gate; an arena from some way outside its ring | `PLACE.door`, `.fog`, `.ring` |

**What stands along the walls** (2026-12-29). Counted once the tables were written, only 73 of the 367 rooms that are no horror's hall had a thing in them that sounds: the others had their air
and what goes by. But every hall is lined with furniture and nearly every room has a roof. So the dressing, as it builds a dungeon, writes down what it stood where, and every 13 to 38 seconds one of those within earshot, or the roof,
is heard: a cask's staves, the lid of a coffin, a pipe that knocks as it cools, ice under strain, a stone settling. Never the one at the investigator's elbow, which would pass for a foe's step; never the same twice running; never in a fight.
What a roof sounds of is what hangs there (rafters, roots, pipes), else what the place is built of. A room open to the sky or to the void has none.

**The Stairs of Slumber** (2027-01-02; docs/SLUMBER.md). The stairs have a new air for each stretch, as their walls go: the temple's, the cavern's, then the gulf's own (`slumber/gulf`), which takes over as the vault comes apart, and last the wood's and what comes through the gate (`slumber/rift`, tied to the
gate and heard from sixty metres). From the dark come the stones of the vault as they leave it (`slumber/stones`) and the half-made dreams in their spheres (`slumber/sphere`). What flies there is heard where it is seen to throw its head back: a zone names such a sound in `shown`, and
it is fetched with the rest and never played of itself (`render/worldLife.ts` plays `slumber/laughter` at the one that laughs).

**How it plays.** What stands in a place helps to find the way and to read it: a wheel or a fire is heard round the corner before it is seen, a hall
is heard through its fog, and a hall where the engine has stopped is a hall that has been won. In a fight the place sinks back (its air to
half, its things to two fifths), so that the horror's own warnings stay the clearest thing in it; no haunt goes by, and none of the shaken things falls more than
about twice a second or uses a sound that is any horror's warning. With four voices in ten taken by cries and blows, whatever else the place would
say is left unsaid (`PLACE.voices`); only its waking and its end are always heard. A horror with no script of its own (the pit's thing, the shoggoth, the polyp, the voice in
the tomb) wakes its place as it begins to hunt, and not again until it has been still for twenty seconds. In a pause the place goes on
sounding and nothing new comes. Of a room's doorways only those that lead into another air are heard, the nearest three. Where a horror fights away from its own
ring (Hastur risen), its air goes with it and what stands in the ring stays there.

**The mix** (`PLACE` in `data/placeSound.ts`). The places have a bus of their own beside the ambience, under the same setting ("Ambience"). The hush before a horror takes a
quarter of it and not nearly all. Airs are cut to −24 LUFS and played at about three fifths; a thing's level is said at its place in the tables. The kit's bed stays beneath at
half, its spots come less often, and so nothing was taken away. No air is bright: what lies over 3 kHz is let down in the cutting where a take would
have been a hiss (rain "like white noise or static", and constant high buzzing, were both put to rest on the author's word before).

## The dungeons

Each zone: its air; *what stands in it*; what comes from the dark; what goes by.

| Dungeon | What it sounds of |
| --- | --- |
| Miskatonic's library | Above: a great shut room of paper; *the foyer's clock, a beat a second as its pendulum passes, the night at the broken window, a page*; the watchdog out on the campus; soft steps among the stacks. Below: old stone; *the book lift's wheel that no one stops, a well, hanging papers, chains*; rats in the wall |
| Muñoz's boarding house | A boarding house at night with the engine heard through its floors; *pans, the bell board, ammonia dripping*; knocking pipes; a slow tread overhead. The plant: *flywheel, boiler*. Once he is dead the engine is silent |
| The alchemist's cellars | Vault under vault; *the cistern's well, a gibbet turning on its chain, the shackles in the cells*; a door far down that no living hand shuts; a robe's hem passing |
| The outsider's crypt | Dry bones and a black well; above it the castle, with *the revel heard beyond the wall*, that stops when the mirror's horror is dead |
| The witch house | A leaning timber house; *the angles that hum where two walls meet wrongly*; the nest at its scratching; rats that keep pace in the wall; steps in the loft that is sealed. Beneath: earth and dripping |
| The hound's churchyard | Yard, catacomb and the two friends' museum: *the pipes that breathe the odours*, a faint deep baying over the moor, vast wings passing |
| The deserted house | A shut house with a wind at one pane; a sash tried upstairs, and claws crossing the floor overhead |
| The swamp tomb | *Warren's telephone line, singing where it runs*, reeds, marsh bubbles; far under the slab something moves |
| The shunned house | A house where nobody has died of anything nameable; a sigh in the cellar; a breath that goes round one |
| The Red Hook vaults | *The dance-hall's organ, wheezing by itself*; then the black canal: *the culvert, the nine bells*, a launch passing in the dark |
| The terrible old man's house | *The ship's bell, a kettle left on, cordage*; bottles that ring to no touch; a cane overhead |
| Whateley's farm | *A lantern, a hay pulley*, whippoorwills; and over the ceiling a weight that shifts. In the boarded rooms, lapping |
| Waite's house | *Three knocks and two at the door*, a bell board, steps above; in the cellar *a wet glub-glub behind the wall* |
| The sculptor's studio | A tower at night, a far clock, a thin note as from the stars; the garden's *fountain mask* |
| The Rue d'Auseil | A street too steep for traffic; a viol, far up, that stops when the window's horror is gone |
| Sentinel Hill | Wind over the round hill and *its standing stones*; the ground cracking; whippoorwills; the unseen thing going by, that flattens the grass |
| Y'ha-nthlei | Deep water in halls; *eggs, current, gratings*; a far song of many throats; something swimming overhead, and from beneath |
| Curwen's catacombs | *Jars, a well, bottles*; the dull whine from the pits; a chant passing two vaults off; rats |
| Starry Wisdom church | *Louvres, chains, a turned page*; the thing in the steeple stirring; wings above. The organ and the bell loft; the crypt |
| Akeley's farm | *Pans, pulley*; the dogs; claws on the roof and wings over it. The mine beneath: *the machines, the cylinders, the pods* |
| The Elder city | Ice and wind through star-cut doors; ice falling; far off, the piping. Below, *the gulf*, and something vast that slides |
| The archives | *Great shelves that answer to the wind*; a whistling where no wind can be; a gust that walks. *The shaft's updraught* |
| Tsath | Blue-lit city, a gong, a beast of burden going by; red Yoth and *its mires* |
| The steps of slumber | Light; *the cavern of flame*; the long stair, with the sleeper's own breath; then the dark between: *the wood's roots, the gate*, and nightgaunts that make no cry |
| Ulthar to Kadath | *The cats of Ulthar*; the quays, where *the black galley* lies and a flute is played; Leng; the vaults of Zin with a gug's tread; the snow under Kadath |
| Risen R'lyeh | Slime running from every joint; *slopping behind the stone*; the stone itself groaning, from the wrong side |
| The Mi-Go cities | *Spores and a black gulf*; buzzing speech; a flight passing. The works: *surgeon's arms, conduit, cylinders* |
| The ultimate void | *Slab, mirror, ring, spheres, lattice*; and a presence that goes round one |

## The boss halls

| Horror | Its hall | What a blow shakes |
| --- | --- | --- |
| Dr. Muñoz | *The ammonia engine and its frosted coil*, the bath; when he falls the engine runs down, and what is left drips | glass, ice |
| Charles le Sorcier | *Athanor and still*, chains overhead, a far door | glass, chains |
| The Outsider | *The one glass that sings*, chandeliers stirred by no draught | crystal, stone |
| Keziah Mason | *The seam where the angles meet*, Brown Jenkin's gnawing, old rope | timber |
| The Hound | *Bats, a coffin lid that is not still* | stone, bone |
| The Unnamable | *A shutter, the window, a rope* | timber |
| The voice in the tomb | *The telephone, its line still open*, bubbles in the flooded floor | stone, water |
| The shunned house's thing | *The Crookes tube, and the pit of what lies under it* | earth, glass |
| Lilith | *Black water at the pedestal, nine bells*, hangings | stone, water |
| The terrible old man | *His bottles, and what answers in them*; afterwards, only glass | glass, timber |
| Wilbur Whateley | *The burst gable*, whippoorwills that keep time with his breath | timber |
| Ephraim Waite | *The reef heard through the wall*; knocks at the door while it is quiet | timber, glass |
| Hypnos | *The ray*, marble, curtains | crystal, stone |
| The thing at Zann's window | *What lies outside the window*, sheets of music lifting | paper, glass |
| The Dunwich horror | *Pyre and embers*, the hills cracking, whippoorwills | earth, stone |
| Father Dagon | *The great drain, the grating* | water, stone |
| The pit's thing | *Rope and shackles*; the whine | iron, chains |
| Joseph Curwen | *The green kylix*, chain, a well | stone, glass |
| The haunter of the dark | *The Shining Trapezohedron, the bell, the louvres* | timber, glass |
| The whisperer | *The thing on the wall, the wax cylinder*, sparks | timber, glass |
| The shoggoth | *The tunnel it comes by*, its slime | ice, stone |
| The flying polyp | *Seams in the basalt, the trapdoor, the resonator* | stone, iron |
| Tsathoggua | *Black slime, and the slow heave of him asleep* | grit, flesh |
| The high priest | *Yellow silk*, chains, a flute | stone, grit |
| The great ones | *Snow on the onyx*, chains | stone, snow |
| Ghatanothoa | *The mountain's fire, and its hiss* | stone, grit |
| Rhan-Tegoth | *The museum's reeds, cables, cylinders* | glass, ice |
| 'Umr at-Tawil | *The gate, and its slow pulse* | crystal, the void |

## The arenas

| Horror | Its ground | What a blow shakes |
| --- | --- | --- |
| The Colour | A heath where nothing sings: *trees that move without wind, a well pail, and something down the shaft* | earth, leaves |
| The Black Man | *The Miskatonic round the island, the cauldron, a leaf of the book* | earth, leaves |
| Medusa's coil | *A house still smouldering, its roof giving, the hair* | timber, grit |
| Martin's Beach | *The lifeline drawn taut, the cradle, the wharf, pools*; the cliff hands the surf back | water, sand |
| Simon Orne | *Vapour, the gallows, a graveyard fence* | earth, stone |
| Edward Hutchinson | *Treadwheel, blower, vat, a flag* | stone, iron |
| The sphinx's hidden colossus | *The aperture's breath, sand, a censer*; the great stair chirps back at a clap | sand, stone |
| Yig | *Rattles, gourds, a drum, dry corn* | earth, leaves |
| Nug and Yeb | *The channel, its mist, a censer* | flesh, stone |
| Bokrug | *The lake, rushes, ripples that no wind makes* | water, stone |
| Cthulhu | *The lagoon and its drip, the angle that opens, the door while he fights* | stone, water |
| Hastur | *Cloud-waves, tatters, the curtain, an audience* | stone, crystal |
| Zkauba | *The light-beam envelope's engine, bholes beneath*; an arc heard as it leaps | iron, grit |
| The other gods | *Snow, a stamping that comes and goes*; the stones sound as they light | snow, stone |
| Shub-Niggurath | *The cave, her young, pods, hooves* | flesh, leaves |
| The ancient ones | *Shapes and spheres*; the chant steps from pedestal to pedestal with the light | crystal, the void |
| The daemon pipers | *Pipes, a drum, bones*; each note where its light is | bone, the void |
| Yog-Sothoth | *Rings, the key, a sphere*; the arches sound in turn | crystal, the void |
| Azathoth | *The thin flute, the dancers*; drums at the drummers' own strokes | the void, stone |
| Nyarlathotep | *The rod, the lamp; the trumpets, only when he fights* | stone, the void |

## The recordings

`tools/place_sounds.json` holds all of them: what was asked for, in full, how long, of which kind, and the takes kept. `tools/place_sounds.py` cuts them,
brings them to one loudness, finds where a held one turns, and writes `src/data/placeSets.ts` and `public/audio/places/CREDITS.md`. They lie in
`public/audio/places/<whose>/<what><take>.mp3` and are fetched only while the investigator is in the place that uses them; the demo ships only those of the
places it keeps (`tools/demo/rules/keep.ts` `hasPlaceSound`).

**How they were chosen.** Nobody here can hear. Most sounds were made twice, and every take was rated by two listening models run on this
machine: one (CLAP) says how well a sound fits its own description, and how it ranks among all the descriptions; the other (a sound tagger trained on
AudioSet) finds what must not be in it: speech, music, static. Of a thousand takes 660 are kept, for 522 sounds. A
sound's best take ranks ninth of the 522 descriptions at the middle, and in the first fifty for 87 in a hundred; what ranks lower is nearly all deep quiet air, which such a
model cannot tell apart. Those that ranked worst (fifty-eight of them, mixed and without their names) were then played to a third model that writes down what it hears. What ranked badly or was heard as something else (bellows as surf,
a flywheel as crumpled paper) was asked for again in other words, a dozen in all; airs it called hiss were made anew or darkened (`bright` in the manifest). It heard no voice in any of them.

**Made as large as what is seen** (2026-12-29). A generator makes most things small: bronze bells came out ringing at 10 kHz, slime at 6, a slide of grit as a hiss, and
a loudness match hides it. So every take whose middle lay well over where the thing itself would sound (134 of them) was tried at up to six speeds, each with its top left alone, let down a little and let
down much, and the first listening model said of each try whether it was still the thing described. Kept is the darkest that is. 105 takes are run slower, softened or both (`rate`, `bright` of a take in the
manifest). They lie a good half octave lower at the middle than they did, and fit their descriptions better for it (the middle one from sixth of 522 to fourth); running all of them down to a set pitch had lost what they were
(sixth to nineteenth).

**None of this is an ear**: a sound that is wrong for its place in a way no
description says will still be there, and the author's is the last word.

## Before and after

Recorded from the running game's own mixer (`tools/place_ab.mjs`) at the same spots, ten seconds each and twelve in a fight, the boss halls from before their gates, the arenas from the edge of the ring. Levels are of the beds and the place alone, weighed as the ear weighs a quiet sound.

| | Before: middle (quietest … loudest) | After |
|---|---|---|
| 28 boss halls | −34.3 (−57.9 … −28.1) | −32.4 (−36.7 … −26.1) |
| 20 arenas | −30.6 (−58.9 … −27.6) | −30.0 (−36.6 … −27.8) |
| 28 rooms, one to a dungeon | −34.7 (−37.9 … −28.1) | −33.0 (−36.1 … −28.8) |
| 6 halls in a fight | −33.5 (−35.4 … −31.2) | −35.4 (−37.1 … −31.2) |
| 6 arenas in a fight | −30.2 (−35.1 … −28.8) | −32.0 (−34.1 … −29.3) |

- **Nowhere is empty any more**, and nowhere is much louder: it is the places with next to nothing that rose, by about twenty decibels and more. In a fight the place lies a little lower than it did, so the horror is the clearer.
- **It lies about the listener** (the sides 8 dB under the middle, where they were 11) and lower in tone (the middle of a hall's sound at 680 Hz, where it was 915).
- **A place is better known by ear**: a listening model given half of a recording finds the other half of the same place among the 48 at its first guess 81 times in a hundred (73 before).
- **What did not grow**: by plain tone two places differ no more than they did (5.5 dB between their spectra, 6.1 before), and in ten seconds a hall or an arena moves about as much as it did (3.9 dB, 4.3 before; a room more, 5.5 for 3.8). The difference is in what is heard, not in how bright or restless it is.

An air's `gain` in the tables is there because the same loudness on paper lands anywhere within ten decibels once in the game: a deep air is faint to the ear. Set it by measure.

## Adding or changing one

1. The table: a line in `src/data/places/{lairs,waking,deep,arenas}.ts`. Give a thing a `piece` where one stands there; `off(degrees, metres)` in an arena,
   `inRoom(room, across, along, height)` or `here(...)` in a hall.
2. A new recording: a line in `tools/place_sounds.json` (`prompt`, `seconds`, `kind`), made with ElevenLabs sound effects at influence 0.5; the download, named by
   its id, into a folder; the id into `takes`; then `python3 -I tools/place_sounds.py <folder> --only <whose>`.
3. Hear and measure it: `node tools/place_ab.mjs <out dir> <place>`, with `--fight` or `--dead`. It writes a WAV of the running game's own mixer and a line of measures.
4. `npx vitest run tests/placeSounds.test.ts tests/placePlan.test.ts tests/hallVoices.test.ts`: every id has its recording and its credit, every `piece` stands in its place, every
   dungeon, hall and arena has its own.
