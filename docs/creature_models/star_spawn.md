# 66. Star-spawn

[Phase 17 review](../CREATURE_REVIEWS.md#phase-17-decisions) · `star_spawn` · greater · `brute` · built (Phase 17a, 2026-12-22)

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
turns with three plants of the great arms, the coil dragged round after. **It carries itself under 3.4 m at rest and on the
move**, because the doors of Risen R’lyeh are 3.2 m wide with a lintel at 3.4 m, and rears to its 4.18 m when it sees you and
in its blows. About 110 bones: ten to a front arm, eight to a side arm, seven to each hind arm, ten feelers of three, the
mantle, the head, eyes and lids, beak and siphon.

Cap both front arms and one side arm for a killing cut (`gore.ts`: sever, ichor). The cut piece falls limp and crawls back
to where the body lies before it goes (picture only). On death the pressure goes out of the mantle, the great arms slide apart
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
| `spawn_reach` · tentacle_rise | 46/1/118 | 0.35 | `armL` thins and pours itself down a joint of the stones. One mark (radius 1.63 m) follows your feet at 3.4 m/s, holds for 30 frames, and the arm swells up through it and closes round the spot. Roll as it holds, then go in and strike: the arm is still under the stones. |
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

A greater enemy is a standard body (§13), ≤128 bones; its triangles and its pictures are in the last section. One green all
over, wet in every fold; the cream stripe down the crown; the arms' undersides brown with cream suckers; the feelers cream to
ochre; the eyes amber with a black bar, unlit. The bands of the dream are the mantle’s ridges swelling and darkening in turn (morphs that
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

Draft Tripo prompt for the star-spawn (sent as `a1`; what was built came of a second, below)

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

## Tripo

Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged**. Two generations of the five allowed for the body, two of
the three for its one part.

- `s17-star_spawn-a1-20261221` (task `01a29acf-2441-709f-91e1-68f2eac694db`), the draft prompt above word for word: it came on
  thick clawed feet, with clawed hands. Set aside.
- `s17-star_spawn-a2-20261221` (task `01a29ad2-b1c1-75e2-911b-155826ccff4f`, model `01a29ad4-83fb-78ed-876d-18f45c2b8883`, GLB
  export `01a29ad4-a12a-7021-9321-c48472a96aa8`), reworded so that it is an octopus first and nothing else. **Kept.** The
  prompt, sent exactly:

> A gigantic monstrous octopus standing on dry land, the anatomy of a real octopus and of nothing else, seen whole from the
> front. An enormous swollen mantle, a great wrinkled sack with long raised ridges, is thrown up and back behind the head like a
> hump. In front of it and below it a broad heavy octopus head is carried low and forward, with two very large octopus eyes set
> wide apart at its sides under thick wrinkled lids, each eye amber with a black horizontal bar for a pupil. Smooth boneless
> tentacles grow from under the head. The two front tentacles are gigantic, as thick as tree trunks where they leave the head,
> held wide apart, coming straight down to the ground like two pillars and tapering all the way to a thin tip that lies curled
> flat on the ground in front, with two rows of pale round suckers down the inner side. Two thinner tentacles are held out at the
> left and right, clear of the body. Two short tentacles trail on the ground behind. A thick curtain of short thin feelers hangs
> down between the two front tentacles and hides a beak. Wet, sticky, wrinkled grey-green skin, a pale stripe down the middle of
> the crown, cream undersides and suckers. Symmetrical, front-facing, every tentacle clearly separated from the others with empty
> space between them. Dark, menacing, realistic.

  Negative prompt: `claws, talons, nails, fingers, toes, hands, feet, paws, hooves, legs, knees, elbows, human, humanoid, torso,
  chest, shoulders, neck, wings, teeth, fangs, horns, spikes, shell, extra eyes, stone base, pedestal, water, cartoon, cute, toy,
  chibi`

- **The arm** `p1` (`s17-star_spawn-arm-p1-20261221`, task `01a29ad2-dd29-71ba-b888-8def540e2844`): bent, with a great claw at
  its end. Set aside.
- **The arm** `p1r1` (`s17-star_spawn-arm-p1r1-20261221`, task `01a29ad6-51b8-749d-9ecf-9015cf5ba248`, model
  `01a29ad7-0fe0-7779-a832-260050d259b5`, export `01a29ad8-1a73-710f-9916-993c73c39e2d`). **Kept**; past two thirds of its
  length it wore a pale plate like a shell, which is not used. The prompt:

> A single long octopus arm laid out straight along its length, thick at the root and tapering steadily to a thin soft tip. Wet,
> wrinkled grey-green octopus skin with low warts along its upper side; smooth cream flesh along its underside with two even rows
> of round pale suckers, large near the root and tiny near the tip. Soft boneless muscle. The root end cut off flat. No base, no
> ground. Lovecraftian horror, realistic, isolated object.

  Negative prompt: `claw, talon, hook, nail, horn, tooth, bone, thorns, spikes, shell, armour plates, head, eyes, mouth, curled,
  coil, spiral, second tentacle, several tentacles, stone base, pedestal, stand, cartoon, cute, toy`

## Built (Phase 17a, 2026-12-22)

Built and drawn under `?models` and `?spawn=star_spawn`: 6,280 / 2,800 / 1,400 triangles on one 256 px page (the standard floor is
5,000: eight arms must stay round while they roll up), 28 texels to the metre, 108 bones, 18 clips, nine morphs, 1.08 MB. In the
game it stands beside its sprite as the tale's octopus beside a man in an octopus' mask, by moon and by lantern
([star_spawn_turn_moon.png](star_spawn_turn_moon.png)).

**Its body** is Tripo's `a2`: the head and the mantle are its own, its six arms are cut away where they leave it
(`star_spawn_source.py`), and the one arm made alone is laid eight times along lines of ours and joined to it as one skin with no
seam (`star_spawn_flesh.py`). The mantle came as a globe: it is drawn out behind, given long uneven ridges and hung, its end sunk,
heavy below and lolling to one side, so that from behind it is a wet sack and not a ball. The two eyes, which came unequal, are
evened and enlarged. The eyes, their lids, the beak and the ten feelers are made by hand (`star_spawn_body.py`). Each arm wears
even rings (`hose_mesh.py`) and is one strip of the page, with its two rows of suckers painted afresh so that they stay
round (`star_spawn_uv.py`, `star_spawn_paint.py`). The mantle, which came bluer and smoother than the arms, is brought to their
grey-green, mottled pale and dark, with broken wet lines along its ridges. (Since 2026-12-28 both wear Tripo's own pictures, brought to one
green there, and the suckers are the generator's: the last section.)

**Its skeleton** is its own: the knot of flesh the arms grow from, the head low before it, the mantle in three bones, the siphon's
two openings, eyes that turn, lids that shut, a beak, ten feelers of three bones, and eight arms: ten bones to each great arm, eight
to a side arm, seven to each of the four behind. An arm has no joint. It is posed as one curve of its own length that comes out of
the body, bows, meets the ground and lies along it with its suckers down, its end rolled up (`star_spawn_arms.py`).

**How it goes.** The great arms plant in turn and haul, 2.3 m a cycle at a walk and 3.2 m at a run; the side arms step between them
and the four behind drag. Its skin stands no higher than 3.33 m at rest or on the move. At
rest it is never still: the mantle breathes, the siphon opens and shuts, each eye goes its own way, and one after another the ends
of four arms uncurl along the stones, lift with their suckers to the air, and are laid down again. The first time it makes you out
it stops, rises to over four metres with both great arms off the stones and both eyes on you, breathes out, and only then comes
(`sight`, 84 frames; strike it and it stops). It rises once to a hunt: not again when it finds you after losing you.

**Where it is tight, it squeezes** (asked by the author, 2026-12-22: “octopuses can actually squeeze through tight passages
irl”; so the tale has its god, who “gropingly squeezed Its gelatinous green immensity through the black doorway”). Its body in
the game stands 4.18 m high and the lintels of Risen R’lyeh are at 3.4 m, so until then it was stopped at its own doorways. It
now goes wherever a body 1.5 m wide and 2.3 m high would, and is not slowed. It feels the walls about it: the great arms come in
and go through first, its crown bows, its bag is laid back and pressed, the other arms close behind it like a fan, and on the
far side each is drawn through to its end before it spreads again. What a blade can strike takes the same room as what is seen.
An arm it lifts to strike swings free, so it can stand in a doorway and coil out of it at you. From lane to lane of Risen
R’lyeh, wherever in the doorway it goes and at any step of its walk or its run, no arm passes more than a hand’s breadth into
the stone (9 cm at the most; [star_spawn_squeeze.png](star_spawn_squeeze.png); `systems/squeeze.ts`,
`render/models/modelSqueeze.ts`, `tests/squeeze.test.ts`).

**Its blows**, each held in the game’s hit sphere on every open frame (`check.py`): `spawn_lash` from the right arm; `spawn_fall`
the head and mantle let go from the full height onto the place before it, both great arms slapping down beside; `spawn_seize` both
great arms opened wide and shut like a pincer on what stands before the bared beak, as the blow lands; `spawn_coil` and
`spawn_coil_2` every arm thrown out in turn round it and back; `spawn_reach` the left arm laid along the paving, thinned and poured
down a joint, a swell running down it just before it comes up; `spawn_dream` gone still, four bands of ridges crawling dark over the
mantle and the head toward the brow. What comes up out of the paving is its own left arm in its own skin, 0.72 of its size: it
breaks the stones between you and it with the wound, closes round the spot in a coil with its suckers inward, and is gone before the
arm is drawn out at the body (`render/models/modelRisen.ts`).

**Struck**, the blow runs through it as through a full skin: the head is thrown back almost a metre (as far aside from a flank), the
bag quakes after it, the lids shut on that side, and the arms on the side it was hit tear loose and are set down again. By its own
shape every blow the investigator has meets it from all sixteen sides, at rest and through all its blows
(`tests/starSpawn.test.ts`).

**Its fall.** The siphon blows out, the eyes roll up, the great arms slide apart and it goes down over its own coil while the bag of
the mantle empties and spreads (the morph `sag`). A killing cut takes either great arm or the left side arm. What is cut does not
fall stiff as every other creature's limb does: it drops limp, lies along the stones, and when the body is all but gone it draws
itself back to where that lay, its cut end first, in pulls, winds itself up there and goes, three seconds or so after the cut
(`CREEPS` in `data/gore.ts`, `render/models/modelLimp.ts`).

**Its colours** are held to the tale’s green by moon (`MODEL_TONE_SHARE`), and its eyes give no light of their own (`EYE_LIGHTS`).
**Its sounds:** the arms’ ends coming down wet, the suckers letting go of the stone as an arm is lifted, the siphon’s breath, the
emptied bag coming down; no cry. **It is struck** by its own shape: 101 capsules in thirteen clips (`data/hurt/shapes/star_spawn.ts`).

`check.py` is clean. It notes one thing in the death alone, which may (advisory): the right hind arm lies up to 4 cm into the right
side arm as the body comes down on both. Guard break and parried borrow the stagger.

## What I could not judge

Its sounds by ear: they are the library's own, chosen and timed by its frames. Its fight in the hand: I have it from pictures,
the short videos and the tests, not at sixty frames a second with a controller; the same is true of being hunted by it from room
to room. Risen R’lyeh is so dark that I lit it for the photographs of the doorway. Where a doorway opens straight on a hall, an
arm may pass a little further into the jamb than it does from lane to lane: 14 cm, or 22 where it runs through 0.4 m to one side
of the middle; and in a test gap only 1.7 m wide, 18 cm at a walk and 37 at a run. In a photograph the game holds the picture
one whole frame ahead of the simulation (for every creature), so in the strike sheet an arm stands one frame past the wires
drawn over it.

## Proof sheets (in the running game)

- [star_spawn_turn_moon.png](star_spawn_turn_moon.png), [star_spawn_turn_lantern.png](star_spawn_turn_lantern.png): beside its
  sprite from six sides, by moonlight and by the lantern
- [star_spawn_motion.png](star_spawn_motion.png): the idle, the sighting (22, 44 and 66 of 84), the walk, the run, the turn, the
  stagger, the four hurts, the death (16, 34 and 52 of 80, and its last pose)
- [star_spawn_strike.png](star_spawn_strike.png): each blow at the frame it strikes, with its volumes: green, the shape it is struck
  by; red, what wounds
- [star_spawn_blows.png](star_spawn_blows.png): each blow as the investigator sees it, four frames of each
- [star_spawn_squeeze.png](star_spawn_squeeze.png): above, it comes through a doorway of Risen R’lyeh after the investigator, lit
  brighter than the game’s; below, through a test wall whose opening is 1.7 by 2.5 m, narrower and lower than itself
- [star_spawn_cut.png](star_spawn_cut.png): a killing cut takes the left great arm; it falls, lies, comes home and goes (frames from
  the blow, sixty a second)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 7 blows (each phase's taken apart), 1 were quicker than a body of 4.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `spawn_fall`
lands on frame 91 (was 44), `spawn_seize` lands on frame 39 (was 38).

Heard: the suck of a soft body peeling off the ground, its sigh, a limb heard coming, and wet weight on stone.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`star_spawn`, `star_spawn_arm_768` (768 px); 2048 px a side where
nothing else is said), on one sheet of 2816 × 4008: 263 texels to the metre where the baked page had 30. The pieces laid on it many times, and the triangles
that no cut could put right, 53 % of its surface, wear a picture sampled anew from the originals' own colours (`star_spawn_laid.jpg`). Cut along the pictures'
islands, its three levels have 10,010 / 4,394 / 2,174 triangles (they had 6,280 / 2,800 / 1,400); shape, bones, clips and hurt shapes are as they were. The
file is 1,891 kB (was 1,080). What no generator made of it, 10 % of its surface, is painted by its painter, at the new grain and in the colours of what it
joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/star_spawn.py`): “the green, sticky spawn
of the stars” (The Call of Cthulhu), of whose kin it is: every fold as wet as it came, the stripe down its crown cream. The hide beside the stripe and the
mantle behind came nearly white, and by any light were a stone's: they are held back a little, their gleams are not. The same green to its roots: its back
came a sea blue, and slate where it is cut off, which is as light now as the rest of it. What is black in it (a wart's shadow, a rag of black once it lies
along an arm) is a dark green. Its underside stays brown and its suckers cream.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its painter draws what was made by hand, and no more: the eyes, the beak, the edges of the lids and the ten feelers, these in the arm's own hide gone cream and
ochre. It takes that hide from the picture as it is mended (`wear_sheet.original`), so nothing is brought to another colour afterwards (`MATCHED`). The eyes are
dark, as before (`src/data/eyeLights.ts`).

The skin drawn in code over the feelers, where the generated body had feelers of its own, wears a stretch of the mantle's right side that has no folds (`_chin`
in `star_spawn_wear.py`). The one arm is worn eight times, and where an arm is longer than it, there and back again (`wear_relief.py`).
