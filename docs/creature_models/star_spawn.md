# 66. Star-spawn

[Phase 17 review](../CREATURE_REVIEWS.md#phase-17-decisions) · `star_spawn` · greater · `brute` · design for review

[At the Mountains of Madness](https://www.hplovecraft.com/writings/texts/fiction/mm.aspx): “Another race—a land race of beings
shaped like octopi and probably corresponding to the fabulous pre-human spawn of Cthulhu—soon began filtering down from cosmic
infinity and precipitated a monstrous war which for a time drove the Old Ones wholly back to the sea”. With peace “the new
lands were given to the Cthulhu spawn”, until “suddenly the lands of the Pacific sank again, taking with them the frightful
stone city of R’lyeh and all the cosmic octopi”. They were “composed of matter more widely different from that which we know
than was the substance of the Old Ones”, and “able to undergo transformations and reintegrations impossible for their
adversaries”. [The Call of Cthulhu](https://www.hplovecraft.com/writings/texts/fiction/cc.aspx) lays “great Cthulhu and his
hordes” in “green slimy vaults” and calls him “the green, sticky spawn of the stars”. Of the Great Old Ones it says that “none
might say whether or not the others were precisely like him” and that “Their mode of speech was transmitted thought”. A dream
of the city is heard as “a voice that was not a voice; a chaotic sensation which only fancy could transmute into sound”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “a land race of beings shaped like octopi” | A squat green man with an octopus’ head, big clawed hands and feet. Frames 1066, 1083, 1077, 1083m, 1073, 1074. | An octopus that walks on land: eight boneless arms, no hands, no claws, no feet (decision 2). The two in front are thick as trunks and bear its weight; the four behind trail in a coil. |
| Nothing of wings; they are Cthulhu’s (“rudimentary wings”, “long, narrow wings”) | Small plum-brown bat wings | None. Wings and claws are kept for Cthulhu, so that nobody takes the lesser thing for him. |
| Cthulhu’s kin; “green, sticky” | Grey-green, a pale stripe down the crown, cream feelers to the belly, two small amber eyes | Keep the colours, the stripe and the feelers. The eyes are an octopus’: large, lidded, a dark bar for a pupil. |
| “transformations and reintegrations” | Raises its arms; stoops on them | Flesh that will not keep its shape: the mantle swells and sinks, an arm thins into the joints of the paving, what is cut off creeps back toward it. |

## Body and motion

**H / R / aim** 4.180 / 1.144 / 2.508 m. 1,000 HP, 150 poise, damage 40, speed 3 m/s, aura 2.5, sanity damage 8. The two great
arms plant in turn and haul, and the coil rolls after them: about 3.2 m a stride, 64 frames a cycle at 3 m/s, the planted ends
still on the stone. At rest the mantle breathes, the siphon opens and shuts, the feelers stir and each eye turns by itself. It
turns with three plants of the great arms, the coil dragged round after. **It carries itself under 3.3 m at rest and on the
move**, because the doors of Risen R’lyeh are 3.2 m wide with a lintel at 3.4 m, and rears to its 4.18 m when it sees you and
in its blows. About 110 bones: ten to a front arm, eight to a side arm, seven to each hind arm, ten feelers of three, the
mantle, the head, eyes and lids, beak and siphon.

Cap both front arms and one side arm for a killing cut (`gore.ts`: sever, ichor). The cut piece crawls a little way back
toward the body before it lies still (picture only). On death the pressure goes out of the mantle, the great arms slide apart
and it settles flat over its own coil. **How it is heard:** no cry. Suckers leaving wet stone, the drag of the coil, the
breath of the siphon, the slap of the mantle; and for the dream a pulse so low that it is felt before it is heard.

Current note: “Octopus-headed, winged, and large enough to make a man think of mountains” takes its wings and its mountain
from Cthulhu. Proposed: *Star-spawn of Cthulhu: a race shaped like octopi that came down from the stars and fought the Elder
Things for the new lands, until R’lyeh sank and took them with it. What is cut from them creeps back.*

## Proposed §10 attacks

Far bracket 4.4–19.8 m (k 2.2). Total power **4.20**. Every opening wind-up is at least the 33 frames its size asks
(`docs/BOSS_WEIGHT.md`). Two from afar: an arm sent under the paving, and a thought. Only those two are warned
(`docs/FX_FIDELITY.md`, rule 3: what comes out of the ground, and the mind struck). The rest must read from the body.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `spawn_lash` · sweep | 34/6/26 | 0.60 | The right front arm, `armR`, whips across from its right, waist high. The quick blow. Guard, or roll in under it. |
| `spawn_fall` · slam | 44/6/40 | 1.25 | It rears on the coil to its full height and lets the whole `mantle` fall forward. The heavy blow. Roll aside as it tips. |
| `spawn_seize` · grab | 38/6/42 | 0.95 | Both front `arms` open wide and close on you, toward the beak. No guard stops it: be gone as they open. |
| `spawn_coil` · tentacle_burst | 36/10/10 | 0.50 | The side and hind `arms` uncoil one after another round it, from its left to its right… |
| `spawn_coil_2` · tentacle_burst (link) | 20/12/34 | 0.55 | …and all come back the other way, reaching further. Roll through the first, be outside the second. |
| `spawn_reach` · tentacle_rise | 46/1/40 | 0.35 | `armL` thins and pours itself down a joint of the stones. One mark (radius 1.63 m) follows your feet at 3.4 m/s, holds for 30 frames, and the arm swells up through it. Walk on, then roll as it holds. |
| `spawn_dream` · roar | 54/24/34 | 0 | It goes still. Dark bands crawl over the mantle, the bars of its eyes widen, and a thought leaves the `brow` (mind 0.45). A wall only dulls it. Get out of its reach, or strike. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `spawn_lash` | 0–4.40 | 1.50 | 0.42 | 0.40 | 85° to −45° | 0.00 |
| `spawn_fall` | 0–4.84 | 1.10 | 0.95 | 0.25 | 0° to 0° | 0.60 |
| `spawn_seize` | 0–3.96 | 1.15 | 0.50 | 0.35 | 40° to −40° | 0.00 |
| `spawn_coil` | 0–4.95 | 1.55 | 0.55 | 0.30 | −130° to 130° | 0.00 |
| `spawn_coil_2` | link | 1.75 | 0.60 | 0.30 | 150° to −150° | 0.00 |

Reach and radius are the data’s; the game multiplies them by k = 2.2 (the lash lands 3.30 m out, the fall covers 4.2 m across)
and travel by √k = 1.48. Height is a share of the body’s, held to 0.3–1.3 m. Every blow here but the fall reaches past 2.5 m,
where the game also strikes along the line from the body to the tip: the arm must lie along that line while it is out.

## Invented, fitting

The tale gives a shape, a war and a substance, and never shows one. The two arms that carry it and the coil behind are how
such a shape might walk (about a dozen of the artists below draw it so). The arm through the paving is one of its
“transformations”, put to use in a city of ill-fitting stones. The dream gives the spawn the speech the tale gives the Great
Old Ones. The skin that darkens in bands is an octopus’. Slam, grab and burst keep the jobs it has today.

## Page and paint

A greater enemy is a standard body (§13): 5,000 / 2,500 / 1,150 triangles, one 256 px page, ≤128 bones. Grey-green, darker and
wetter along the ridges of the mantle; the pale stripe down the crown; the undersides, suckers and feelers cream to ochre; the
eyes amber with a black bar, unlit. The bands of the dream are the mantle’s ridges swelling and darkening in turn (morphs that
shade the skin they move, as Dr Muñoz’s do), not light.

## Reference synthesis (2026-12-21)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with eleven queries: 610 results, 365 of
them named for it, 153 downloaded and looked at, 44 enlarged. All are kept in the scratchpad, never committed. Clear pictures
by 37 artists were kept. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| Ares Dragonis (DragonisAris) | [THE SHORE - Star spawn of Cthulhu](https://www.deviantart.com/dragonisaris/art/THE-SHORE---Star-spawn-of-Cthulhu-844707281) (DeviantArt, 2020); [Cthulhu's spawn](https://www.artstation.com/artwork/5BEBRE) (ArtStation) | a tall mantle carried high on two great front arms, small green eyes; the second a man’s body under a huge mantle that flows down its back, no wings |
| Leonardo Silva Carvalho (shademeadows) | [The Shore - Fanart: Star Spawn of Cthulhu](https://www.artstation.com/artwork/3d1wqY) (ArtStation, 2020) | a study from the front: a wide ridged mantle, two large dark eyes with small ones between, thick suckered outer arms, thin inner ones |
| Eclectixx | [Star Spawn of Cthulhu](https://www.deviantart.com/eclectixx/art/Star-Spawn-of-Cthulhu-290317045) (DeviantArt, 2012) | an octopus’ head striding on thick arms, a beard of feelers, small wings |
| AeoN-OxidE (Miguel c) | [Star Spawn of Cthulhu](https://www.artstation.com/artwork/9NNm6q) (ArtStation; DeviantArt, 2021) | a hooded octopus, long suckered arms, clawed shell legs, a jointed tail |
| CHMing | [The star-spawn of Cthulhu](https://www.deviantart.com/chming/art/The-star-spawn-of-Cthulhu-595758942) (DeviantArt, 2016) | the mantle as the whole bowed back, the head low in front of it, an amber eye with a bar for a pupil |
| JeffRussell | [Star Spawn Watcher](https://www.deviantart.com/jeffrussell/art/Star-Spawn-Watcher-519273049), [Star Spawn Soldier](https://www.deviantart.com/jeffrussell/art/Star-Spawn-Soldier-555164486) (DeviantArt, 2015) | limbs without bones that end in coils on the ground |
| Beastrider9 | [Star Spawn of Cthuhu](https://www.deviantart.com/beastrider9/art/Star-Spawn-of-Cthuhu-726507555) (DeviantArt, 2018) | three shapes of one species, the third a heap of tentacles |
| HrvojeSilic | [Spawn of Cthulhu](https://www.deviantart.com/hrvojesilic/art/Spawn-of-Cthulhu-1223751477) (DeviantArt, 2025; another 2021) | a pale octopus’ head sunk between huge knuckled forelimbs, tentacles rising from its back, a hall too small for it |
| Cerebr4l | [Star Spawn](https://www.deviantart.com/cerebr4l/art/Star-Spawn-565994836) (DeviantArt, 2015) | a ribbed octopus’ head as big as a house, held low, feelers reaching out at a man |
| KingsOfEvilArt | [Lovecraft - Great Cthulhu/ Spawn of Cthulhu](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Great-Cthulhu-Spawn-of-Cthulhu-452238308) (DeviantArt, 2014, ink) | a bowed octopus’ head, suckered feelers, webs between tentacles for wings |
| Roy XVI (sixteenj) | [Star Spawn of Cthulhu](https://www.artstation.com/artwork/Zn2aN) (ArtStation) | hunched, its fists and feet bundles of tentacles, fins where wings would be |
| tohdraws | [Star Spawn On Deck](https://www.deviantart.com/tohdraws/art/Star-Spawn-On-Deck-755098480) (DeviantArt, 2018) | a swollen many-eyed head low before a warty bulk, thick mauve feelers, wedged into a ship’s passage |
| snuurg | [Starspawn](https://www.deviantart.com/snuurg/art/Starspawn-369482680) (DeviantArt, 2013, a Cthulhu Wars figure) | a knobbed head bowed to the ground, two arms bearing the weight, a grub’s body trailing behind |
| slave1tk421 | [Star Spawn](https://www.deviantart.com/slave1tk421/art/Star-Spawn-834829233) (DeviantArt, 2020, a painted game figure) | crouched on its knuckles, mauve feelers thrust forward |
| lmerlo72 | [Elder Sign: Star Spawn of Cthulhu](https://www.deviantart.com/lmerlo72/art/Elder-Sign%3A-Star-Spawn-of-Cthulhu-526810724) (DeviantArt, 2015) | tentacles down the back in place of wings, a thick coil trailing behind |
| ProdigyDuck | [Cthulhi](https://www.deviantart.com/prodigyduck/art/Cthulhi-861908877) (DeviantArt, 2020) | hunched forward on its fists |
| Pachycrocuta | [Summon Star-Spawn of Cthulhu](https://www.deviantart.com/pachycrocuta/art/Summon-Star-Spawn-of-Cthulhu-493505547) (DeviantArt, 2014) | on all fours, the head thrust down at a priest |
| ianllanas | [Cthulhu Spawn](https://www.deviantart.com/ianllanas/art/Cthulhu-Spawn-145792391) (DeviantArt, 2009) | arms that end in bundles of tentacles, one of them on the ground |
| Jone Yuan | [Star-Spawn of Cthulhu](https://www.deviantart.com/joneyuan/art/Star-Spawn-of-Cthulhu-1161556865) (DeviantArt, 2025) | a heavy bulk leaning on a fist indoors, a thick curtain of feelers |
| calebcleveland | [The Star-Spawn](https://www.deviantart.com/calebcleveland/art/The-Star-Spawn-369603347) (DeviantArt, 2013) | squeezing out of a great doorway over its worshippers |

Also clear, and counted below: Stuart Dall, RussellSmeaton, hawanja, darksandman66, JSochart, Maxsaeli, McSlackerton, McGibs,
verreaux, RyugaBoumera, Dragonthunders, Brithulhu, Dutch-Mogul, Fafnirx, DevinMorse, MichaelJaecks and Matueuszu.

Left out: a set of over a hundred Midjourney pictures by one account and the others labelled or judged as made with AI; covers
and cards; scenes where it is a speck; Cthulhu himself under its name.

**What they share, read against the tale.** Two camps. About two in three draw a lesser Cthulhu, a man’s build with clawed
hands, as the sprite is; the rest keep nearer to an octopus. Wings of some kind are on 22 of the 37. Both camps agree on the
head carried low and forward, the swollen mantle behind it and the curtain of feelers, and about a dozen, from both, put its
weight on two huge forelimbs. The tale says “shaped like octopi” and gives the wings and claws to Cthulhu, so the second
camp’s body wins, in the posture both share (decision 2 puts the choice to the author):

- **An octopus on land.** Arms and no legs, boneless from the shoulder to the tip (AeoN-OxidE, Leonardo Silva Carvalho,
  Eclectixx, JeffRussell).
- **Its weight on two great arms.** They are thick as trunks and end in coils on the ground (Ares Dragonis, HrvojeSilic, Roy
  XVI, tohdraws, snuurg, slave1tk421, ProdigyDuck, Pachycrocuta).
- **The head low, the mantle a hump.** The bag of the mantle is thrown up and back over the brow, as high as the creature is
  (CHMing, tohdraws, Ares Dragonis’ second, Cerebr4l).
- **A curtain of feelers** round a beak that shows only in the grab (all of them).
- **A trailing coil** for a hind quarter (lmerlo72, snuurg, JeffRussell).
- **Two large eyes with bars for pupils**, set wide (CHMing, Leonardo Silva Carvalho). Others give four or six; the sprite has
  two.
- **Colour.** The sprite’s grey-green over cream, wet and sticky. Most of those in colour are green too.
- **What makes it frightening.** It is as big as a lorry, and it lets itself through a doorway it should not fit
  (calebcleveland, tohdraws, HrvojeSilic). It makes no cry. All of it keeps moving and changing but the two eyes, which hold
  still on you.

Draft Tripo prompt for the star-spawn (nothing is generated until the author has chosen the body)

> One huge octopus-like monster that walks on land, hulking, seen whole from the front. An enormous swollen ridged mantle
> thrown up and back like a hump behind a broad heavy brow carried low and forward, no neck. Two very large lidded octopus
> eyes with black horizontal bar pupils, set wide apart. A thick curtain of short feelers hanging round a closed beak. Two
> gigantic boneless octopus arms in front, thick as tree trunks, held apart and straight down, their coiled ends pressed to
> the ground and bearing its weight; two thinner arms at the sides held out and clear of the body; a short thick stump low
> behind. Wet, sticky, wrinkled grey-green skin, a pale stripe down the crown, cream undersides with pale suckers. Symmetrical
> front-facing pose. Dark, menacing, realistic. No wings, no hands, no claws, no legs, no human body, no base.
>
> Parts: one long tapering octopus arm with two rows of suckers, straight, laid along each of the four hind arms and the
> feelers.
