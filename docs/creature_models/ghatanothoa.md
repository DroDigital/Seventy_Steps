# 67. Ghatanothoa

[Phase 17 attack review](../CREATURE_REVIEWS.md#67-ghatanothoa) · `ghatanothoa` · great old one · built (Phase 17b, 2026-12-22)

[Out of the Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx), by H. P. Lovecraft and Hazel Heald, gives it
in one line, from a man who saw its image: “gigantic—tentacled—proboscidian—octopus-eyed—semi-amorphous—plastic—partly
squamous and partly rugose—ugh!” In the dead man’s eye it is seen “Oozing and surging up out of that yawning trap-door in the
Cyclopean crypt”, “such an unbelievable behemothic monstrosity”. It “lowered and brooded eternally though unseen in the crypts
beneath that fortress on Yaddith-Gho”, “wallowing and burrowing in unsuspected abysses beneath the megalithic walls”. Men
feared that it might “ooze up to the light of day and lumber down the basalt cliffs”, “slither up from the depths”, or “crawl
out of its hidden abysses and waddle horribly through the world of men”. “No human eyes, it was said, had ever glimpsed
Ghatanothoa”, for sight of it or of its image “meant paralysis and petrifaction of a singularly shocking sort, in which the
victim was turned to stone and leather on the outside, while the brain within remained perpetually alive”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “semi-amorphous”, “plastic”; it oozes, slithers, waddles | A plum-magenta mound of wound ropes with a peaked crown and no feet. Frames 2196, 2212, 2208, 2216, 2201, 2203. | Keep the footless mound and its plum. Broader than it is high, on a skirt of root-like tentacles. Nothing it has is a leg. |
| “proboscidian” | No trunk | One great trunk above the eyes, ringed and wrinkled, with a round toothed end. In the first phase it lies coiled down the front; in the second it rears to the full 20 m (decision 4). |
| “octopus-eyed” | Two or three white eyes, off the middle | Three huge octopus’ eyes low in front, about 6 m up, with heavy lids and bars for pupils. Wet, not lit. |
| “partly squamous and partly rugose” | Bare ropes; long tapering spikes at both sides | Scales on the skirt and along the back of the trunk, deep wrinkles over the mound. The spikes become the skirt’s tapering ends. |
| “tentacled” | White specks in a dark hollow | Sixteen tentacles in the skirt. The specks become their pale suckers and the teeth at the trunk’s end. |

## Body, contact and motion

**H / R / aim** 20.000 / 6.000 / 6.000 m, `k` 10.53 (√k 3.24). 6,050 HP, 3,000 poise, damage 56, speed 1.5 m/s, aura 9, sanity
damage 18. As built, the mound is about 12 m across and 10.6 m high and the trunk 18.5 m long, on 173 bones: eight to each
tentacle, eighteen in the trunk and its lip, twelve for the eyes, their bars and their lids, the rest in the mass, which swells
and sags.

It goes as a slug goes, and it waddles: the mass rolls over the skirt from side to side, the tentacles on one side hauling
while the others push, about 5.5 m of ground in 3.7 s, the natural time for a body of its size. Turning, the eyes reach you
first, then the face, and the skirt walks round after. At rest it breathes, the lids shut and open one at a time and the
trunk’s end feels at the air. Connect `eyes`, `skirt`, `mass`, `trunk` and `roots` to the blows in §67.

- **The eyes are where the game looks from.** The stare, and the slow turning to stone in its sight, are both measured from 6
  m up in the middle of its body. With the face slung low in front and the eyes at that height, whatever hides them from you
  hides you from them. The tomb’s five monoliths are 7 m tall.
- **Solid to its rim.** No part is named for a leg, so nobody stands inside it. The skirt must fill the whole 6 m of the
  capsule, and it is in `SOLID` in `tests/hurtShapes.test.ts`.
- **After each blow it sags** and stays down while it recovers: the trunk and the eyes come to between 2 and 4 m, a blade’s
  reach.

Nothing is cut from it. Its death is its own (`bossDeathsDeep.ts`), and a blade parts only those whose tale has a blade or a tearing in it;
the draft of this sheet had the trunk and four tentacles capped for a cut.

**How it is heard:** the mountain’s rumble, as now. Under it the grind of its hide over stone, the wet click of a lid, the suck
of the skirt leaving the floor, the whole heap of it coming down, and in the second phase the trunk’s long breath before its
roar.

Current note: “Priests hid in the mountain’s cave to cover their faces” is not in the tale, where the temple stands “near the
mountain’s base, for none dared climb”. Proposed: *Ghatanothoa, the Dark God in the crypts under the fortress on Yaddith-Gho.
Sight of it, or of its image, turns the flesh to stone and leather and leaves the brain alive within. None dared climb: its
priests kept their altars near the mountain’s base.*

## Shots and phases

- `cutscenesBoss.ts` gives 4.2 / 3.2 / 3.2 s. “The mountain is looking at you.” at 0.3 s: the ends of the skirt come up
  through the floor and spread, and the mass wells up between them, the lids shut (the model’s `arrive` act). “Keep the stone
  between you and its eyes.” at 4.5 s: the lids draw back one after another. The white flash at 6.9 s is the look. Named at 8
  s.
- **At 50% it opens** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). The front of the skirt plunges down through
  the floor, and from then on its arms come up under you (`ghatan_rise`). The trunk unrolls from the face and rears, and it
  can roar (`ghatan_roar`). The mass surges up and spreads, and the stones crack round it (`ghatan_vents`). Nothing has
  wounded it, so there is no blood. The clips of the second phase (`…@1`) carry the trunk raised. One body.
- The fall keeps its 3.8 / 3.2 s. On “The mountain’s eyes close.” at 1.4 s the three lids shut, one after another; the trunk
  drops slack across the front at the second rumble. `bossDeathsDeep.ts` then takes it down into the fortress under the
  mountain in rubble and grey dust. Keep it.

## Invented, fitting

The tale gives its body one line of words and never a blow. The skirt as feet, three eyes and not two, the lids, and the
trunk’s round toothed mouth are ours or the artists’. The arms under the floor are its “unknown burrows”. The lava and the
vents follow from the island “evidently of volcanic origin”. The gaze is the tale’s whole horror and stays the fight’s rule.

## Page and paint

One 1024 px page and, for sixteen chains and the trunk, 20,000 / 9,500 / 4,000 triangles, the top of a horror’s range (§6; the
twins have 19,000 for the same reason). At 20 m a page gives about 23 texels a metre, against 33 on the 14 m Colossus: spend
most of it on the eyes, the lids, the trunk’s end and the front of the skirt, and let the back repeat. Slate grey and dark
plum, mauve at the tentacles’ ends; the scales a colder grey; stone dust in the wrinkles, as on something that has lain under
a mountain; the eyes a wet yellowish white with black bars; the trunk’s mouth dark red. (The plan, and the page of 2026-12-22. Since
2026-12-28 it wears the pictures of its pieces, at the grain and with the triangles the last section gives. The colours hold; the stone
dust was the painter’s, and is gone.)

## Reference synthesis (2026-12-21)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with six queries: 378 results, 161 of them
named for it, 100 downloaded and looked at. All are kept in the scratchpad, never committed. Clear pictures by 30 artists were
kept. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| Nottsuo | [Ghatanothoa](https://www.deviantart.com/nottsuo/art/Ghatanothoa-798099343) (DeviantArt, 2019) | a domed slate-grey mound on a skirt of root-like tentacles; one long ringed, spined trunk reared over it, ending in a round toothed mouth; a green eye low in front; plum pits and tips |
| benisuke | [Ghatanothoa](https://www.deviantart.com/benisuke/art/Ghatanothoa-348806137) (DeviantArt, 2013) | a heap under one huge ridged trunk, curled over it and flared at the end; white lidded eyes with slit pupils; scales on the flanks, wrinkles on the trunk |
| Thierry Masson | [Death May Die - Ghatanothoa](https://www.artstation.com/artwork/3EvexY) (ArtStation, a sculpted figure) | a pile of wrinkled coils with eyes and mouths in it, a reared neck crowned with tentacles, a second trunk like a tube, a man beside it for scale |
| Daniel Marco | [Ghatanothoa](https://www.artstation.com/artwork/PoDAOB) (ArtStation, 2021) | a plum mass of twisted ropes with clusters of pale eyes, the nearest to the game’s sprite |
| KingsOfEvilArt | [Lovecraft - Ghatanothoa, Dark God](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Ghatanothoa%2C-Dark-God-784444044) (DeviantArt, 2019, ink) | an elephant’s trunk from the brow to the ground, eyes one above the other, warts and folds |
| jsantiagogutierrez | [Ghatanothoa](https://www.deviantart.com/jsantiagogutierrez/art/Ghatanothoa-895413253) (DeviantArt, 2021, ink) | a heavy seated mound, two snouted necks, lidded eyes at the crown |
| TentaclesandTeeth | [Ghatanothoa - Cthulhu Wars](https://www.deviantart.com/tentaclesandteeth/art/Ghatanothoa---Cthulhu-Wars-378869804) (DeviantArt, 2013, a figure’s design) | coils heaped on a broad spreading base, a great gape, mouths on stalks |
| BorjaPindado | [Ghatanothoa](https://www.deviantart.com/borjapindado/art/Ghatanothoa-346239279) (DeviantArt, 2013) | a lumpy brown mound coming down the temple’s steps on thick tentacles |
| João Sergio (ja0) | [Ghatanothoa (The Dark God)](https://www.artstation.com/artwork/wJ34Aw) (ArtStation, 2022; [another](https://www.deviantart.com/jaosergio/art/Ghatanothoa-1203678339), DeviantArt, 2025) | a low violet heap of knotted tentacles with pink ends, many lidded eyes |
| Disezno | [Ghatanothoa](https://www.deviantart.com/disezno/art/Ghatanothoa-985008994) (DeviantArt, 2023) | in the glowing throat of the volcano: a grey-green warty hide, amber eyes, a wide maw |
| Astanael | [Gatanothoa](https://www.deviantart.com/astanael/art/Gatanothoa-707874976) (DeviantArt, 2017, ink) | octopus’ eyes with bars for pupils strewn along the arms, the volcano smoking behind |
| kosh.isreal | [Ghatanothoa](https://www.artstation.com/artwork/eR6866) (ArtStation, 2025) | a red-brown pile of thick, finely scaled coils in a ruined hall, a horned crown on a thick neck |
| Passer-in-the-Storm | [Ghatanothoa](https://www.deviantart.com/passer-in-the-storm/art/Ghatanothoa-285581164) (DeviantArt, 2012, line) | oozing up out of a square trap-door set in carved blocks; barred eyes; patches of scales on its trunks |
| Hartemission | [170 Ghatanothoa](https://www.deviantart.com/hartemission/art/170-Ghatanothoa-972106570) (DeviantArt, 2023) | red tentacles, yellow slit eyes, one pale segmented trunk |
| ActualBarrel | [Ghatanothoa, the Dark God](https://www.deviantart.com/actualbarrel/art/Ghatanothoa%2C-the-Dark-God-1014742779) (DeviantArt, 2024) | amber eyes with the octopus’ bar, a pillar and a brazier beside it |
| koyotenahual | [Ghatanothoa](https://www.deviantart.com/koyotenahual/art/Ghatanothoa-751605026) (DeviantArt, 2018) | a column of mouths rooted in tentacles in a cave of lava |
| silentbobstrikesback | [Ghatanothoa](https://www.deviantart.com/silentbobstrikesback/art/Ghatanothoa-873073446) (DeviantArt, 2021) | a domed face with rows of eyes, a round toothed maw, banded tentacles |
| Markus Manson | [Ghatonothoa](https://www.deviantart.com/markusmanson/art/Ghatonothoa-852696457) (DeviantArt, 2020) | round toothed maws, orange eyes, lit by lava |
| siulziradnemra | [Ghatanothoa](https://www.deviantart.com/siulziradnemra/art/Ghatanothoa-254439294) (DeviantArt, 2011, ink) | a twined column of suckered tentacles on a spreading base |
| ValdemarReBorned | [Ghatanothoa](https://www.deviantart.com/valdemarreborned/art/Ghatanothoa-297293957) (DeviantArt, 2012, clay) | a teal column with eyes down its side |

Also clear: Hubert Spala, jackrezz, Beastrider9, InsaneSamantha, ArteOscuro, boscopenciller, Jone Yuan, XeniaStar,
FernandoCifuentes and Quiscula.

Left out: pictures labelled or judged as made with AI; the Gatanothor of the Ultraman films and its shelled look-alikes;
humanised ones; emblems, a cover, its priests; grimoire pages whose text hides it; faint sketches and cartoons.

**What they share, read against the tale:**

- **A mound on a skirt of roots.** Most give it no legs. The heap is broad and low and runs out into thick tentacles on the
  ground (Nottsuo, BorjaPindado, João Sergio, TentaclesandTeeth, jsantiagogutierrez, kosh.isreal).
- **One great trunk.** The tale’s “proboscidian”, ringed like an elephant’s and reared over the body (Nottsuo, benisuke,
  Thierry Masson, KingsOfEvilArt, Hartemission). It is what makes the outline its own and no other god’s, and it saves it from
  being one more pile of tentacles.
- **Octopus’ eyes, low in front,** large, lidded, with bars or slits (Astanael, ActualBarrel, Passer-in-the-Storm, benisuke;
  Nottsuo’s one eye low in the mass).
- **Scales here, wrinkles there** (benisuke, Passer-in-the-Storm, kosh.isreal; Thierry Masson’s wrinkled coils).
- **The trap-door, the temple and the volcano** about it (Passer-in-the-Storm, BorjaPindado, Disezno, Astanael, koyotenahual).
- **Colour.** Slate grey and plum (Nottsuo, Daniel Marco, João Sergio), which keeps the sprite’s.
- **Left out of the design.** The mouths that about two in three strew over it: the tale has none, so only the trunk’s end
  keeps one (Nottsuo). Horns, faces, wings and legs.
- **What makes it frightening.** It is a hill, and it is looking at you. All of it moves slowly but the eyes. The lids draw
  back one after another, and that is how long you have to reach the stone. You never see the whole of it: some part is always
  still under the floor.

Draft Tripo prompt for Ghatanothoa (nothing was generated until the author had decided)

> Ghatanothoa, a gigantic loathsome god like a living hill, seen whole from the front. A vast heavy footless mound, much
> broader than it is high, of sagging, folded, half shapeless flesh like the mantle of an enormous octopus, running out at the
> ground into a thick skirt of root-like tentacles. Low in the middle of the front a broad brow with three huge bulging
> octopus eyes under heavy lids, with black horizontal bar pupils. Above the eyes the thick wrinkled stump of one great ringed
> trunk, cut off short. Patches of overlapping scales on the tentacles and round the trunk, deep wrinkles everywhere else.
> Colour: slate grey and dark plum, paler mauve at the ends of the tentacles. Symmetrical front-facing pose. Ancient, dark,
> menacing, realistic. No legs, no feet, no arms, no hands, no wings, no horns, no mouth, no teeth, no base.
>
> Parts: one very long tapering trunk, straight, ringed and wrinkled, scaled along its back, flaring at the end into a round
> mouth of small teeth; one thick root-like tentacle, straight, with small scales above and pale suckers below, laid along
> each chain of the skirt.

  Negative prompt: `legs, feet, paws, claws, talons, toes, arms, hands, fingers, wings, horns, spikes, antlers, ears, tusks,
  mouth, teeth, fangs, tongue, beak, neck, human, humanoid, elephant, fur, hair, armour, stone base, pedestal, ground, water,
  cartoon, cute, toy, chibi`

## Tripo

Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged**. Two generations of the five allowed for the mound; of the
three allowed for each part, one for the trunk and two for the tentacle.

- `s17-ghatanothoa-a1-20261222` (task `01a29db7-48dc-7377-8d13-e0e481d9dd9e`), the draft prompt above word for word: an octopus
  standing up on its arms, with a small round head on a pinched neck, two eyes high in it and no trunk. Set aside.
- `s17-ghatanothoa-a2-20261222` (task `01a29dbb-ff9c-7973-a9a6-8333270c1cf7`, model `01a29dbe-11d6-78a9-9cf0-e45d32d7887e`, GLB
  export `01a29dbf-6e61-775c-a253-62b5b2acf7eb`), reworded so that it is a hill first. **Kept**: a broad heap with no head and no
  neck, three heavy-lidded eyes in a row low in front, a short trunk above the middle one, some three dozen scaled root ends. The
  prompt, sent exactly:

> A monstrous living hill of flesh, seen whole from the front: one huge low dome-shaped heap, twice as wide as it is tall,
> sagging and slumping under its own weight, its grey hide hanging in thick heavy folds and covered all over with deep wrinkles
> like the skin of an ancient elephant. It has no head and no neck: the heap is all of it. Low down in the front of the heap, side
> by side in one row, three enormous round bulging eyes sit deep in heavy wrinkled eyelids, each eye yellowish white with one
> black horizontal bar for a pupil. Directly above the middle eye one single enormous ringed and wrinkled trunk juts out forward,
> cut off short and flat like a tree stump. All round the bottom edge of the heap a thick fringe of fat tapering root-like
> tentacles spreads out flat over the ground in every direction, their upper sides covered with small overlapping scales. Slate
> grey and dark plum, the ends of the tentacles paler mauve. Symmetrical. Ancient, dark, menacing, realistic.

  Negative prompt: `round skull, separate head, neck, tall cone, tower, two eyes, small eyes, squid, standing upright, legs,
  feet, paws, claws, talons, toes, arms, hands, fingers, wings, horns, spikes, antlers, ears, tusks, mouth, teeth, fangs, tongue,
  beak, human, humanoid, fur, hair, armour, stone base, pedestal, water, cartoon, cute, toy, chibi`

- **The trunk** `p1` (`s17-ghatanothoa-trunk-p1-20261222`, task `01a29db7-4c41-72b7-8e6e-80795f6604c2`, model
  `01a29db8-1265-7435-ba96-5042f392344d`, export `01a29db8-3002-7d25-97eb-a0c09c1f1e47`). **Kept**: straight, ringed and wrinkled.
  The prompt:

> One very long tapering monstrous trunk laid out perfectly straight along its length, like the trunk of a gigantic ancient
> beast: a thick heavy tube of flesh, ringed all the way along with deep uneven folds and wrinkles, thick at the root and
> narrowing steadily, then flaring at the far end into a round open mouth set with a ring of small blunt teeth, dark red inside. A
> band of small overlapping scales runs along the whole length of its back; the underside is bare and wrinkled. The root end cut
> off flat. Colour: slate grey and dark plum. No base, no ground. Lovecraftian horror, realistic, isolated object.

  Negative prompt: `head, eyes, face, body, legs, claws, fins, horns, spikes, thorns, tusks, elephant, snake, worm coil, curled,
  coil, spiral, second trunk, several tentacles, suckers, tongue, long fangs, stone base, pedestal, stand, cartoon, cute, toy`

- **The tentacle** `p1` (`s17-ghatanothoa-root-p1-20261222`, task `01a29db8-31a9-7c01-909c-bc0596cc2850`): bent, with a slug's
  head at its end, knobs and no suckers. Set aside. The prompt:

> One single thick root-like tentacle of a gigantic ancient sea monster, laid out perfectly straight along its length, very
> thick and heavy at the root and tapering steadily to a blunt soft tip. Small overlapping reptile scales cover its upper side,
> with deep wrinkled folds of skin between them; the smooth pale underside carries two even rows of round pale suckers, large near
> the root and small near the tip. Soft boneless muscle. The root end cut off flat. Colour: slate grey and dark plum, paler mauve
> toward the tip. No base, no ground. Lovecraftian horror, realistic, isolated object.

  Negative prompt: `claw, talon, hook, nail, horn, tooth, bone, thorns, spikes, shell, armour plates, head, eyes, mouth, snake,
  curled, coil, spiral, second tentacle, several tentacles, stone base, pedestal, stand, cartoon, cute, toy`

- **The tentacle** `p1r1` (`s17-ghatanothoa-root-p1r1-20261222`, task `01a29dbc-0569-79e3-85fc-9336b0fbd891`, model
  `01a29dbd-3ee7-7884-98ce-d08c00743993`, export `01a29dbd-66f6-785d-8ed9-051145cc76f6`). **Kept**: straight, overlapping scales
  above, two rows of round pale suckers below. The prompt:

> A single long octopus arm laid out straight along its length, very thick at the root and tapering steadily to a blunt soft
> tip. Its upper side is covered with rows of small flat overlapping scales, dark slate grey and plum, with a few deep wrinkles
> across it; smooth pale mauve flesh along its underside with two even rows of round pale suckers, large near the root and small
> near the tip. Soft boneless muscle. The root end cut off flat. No base, no ground. Lovecraftian horror, realistic, isolated
> object.

  Negative prompt: `claw, talon, hook, nail, horn, tooth, bone, thorns, spikes, warts, pustules, beads, shell, armour plates,
  head, eyes, mouth, curled, bent, coil, spiral, second tentacle, several tentacles, stone base, pedestal, stand, cartoon, cute,
  toy`


## Built (Phase 17b, 2026-12-22; the page, the triangles and the bytes overtaken by the last section)

Built and drawn under `?models` and `?spawn=ghatanothoa`: 20,202 / 9,500 / 3,999 triangles on one 1024 px page, 24 texels to
the metre, 173 bones, 31 clips, 4.3 MB. In the game it stands beside its sprite as the tale's “gigantic—tentacled—
proboscidian—octopus-eyed” heap, by moon and by lantern ([ghatanothoa_turn_moon.png](ghatanothoa_turn_moon.png)).

**Its body** is Tripo's `a2`: the heap, its folds and its three sockets are its own. Its stump of a trunk, two orange lumps
beside it and its fringe of short root ends are cut away (`ghatanothoa_source.py`), and one trunk and one tentacle, each made
alone, are laid where they were: the trunk once, the tentacle sixteen times, a tentacle to every 22.5 degrees, the front four the
thickest. All of it is joined as one skin with no seam (`ghatanothoa_flesh.py`). The three balls, the bars of their pupils, their
heavy lids, and the trunk's lip, throat and blunt teeth are made by hand (`ghatanothoa_pieces.py`). The heap's page is Tripo's
own hide with the baked light taken out of it; its cracks, the tentacles' scales and suckers and the trunk's rings are painted
afresh, so that they keep their shape at any girth (`ghatanothoa_paint.py`). (Overtaken by the last section: cracks, scales, suckers and
rings are the generator’s own now.)

**Its skeleton** is its own: five masses one on another that lean, slide, swell and sag; eight lobes in the flanks; the face with
the eyes; and seventeen hoses with no joint in them. Each tentacle is posed as one curve of its own length that comes out from
under the heap, bears on the ground with its suckers down and runs on, curling (`tools/creatures/hose.py`). The trunk is laid in
a shape, along a line from its root to its mouth. Every frame of every clip then goes through one more pass that keeps all
seventeen off one another and off the heap, each on its own side of its neighbours (`tools/creatures/hose_apart.py`).

**How it is carried.** Until half its life is gone the trunk lies coiled from its brow round one eye and across the front, its
mouth near the ground. After that it stands reared to the full twenty metres, bowed over at the end, and the four tentacles in
front are down through the floor. They never come out again for long: it walks with them by drawing each up its own hole, over, and
in again. At rest it breathes from the ground up, the lids shut and open one at a time, each eye goes its own way, one tentacle
after another uncurls and feels about, and the trunk's end feels at the air.

**How it goes.** It waddles: the heap rolls over its skirt from side to side, and the tentacles of the side it has come off are
peeled up, carried on and laid down ahead while those it lies on haul. 5.5 m to a cycle of 3.7 s at a walk. The tentacles turn it
round on the spot one after another, and the heap is dragged after them.

**Its blows**, each on its move's frames, what strikes held in the game's hit sphere on every open frame (`check.py`):

- `ghatan_stare`: everything stops. The lids sink, then draw back past their rims, the left, the right and the middle one last;
  the bars widen; nothing of it moves while it looks.
- `ghatan_tentacles`: the skirt lets go of the ground all round and rolls up against the heap, the trunk swung aside and wound
  about its brow out of the way; then the sixteen are flung out in turn round it, from behind by its right, 24 frames for the round.
- `ghatan_crush`: the front of it is heaved four metres off the ground, six tentacles hanging from it like a curtain; it hangs;
  it is let go.
- `ghatan_tremor`: lifted a metre on the whole skirt and dropped where it stands.
- `ghatan_lava`: the skirt goes out straight all round and takes hold, and it bears down, shuddering, until the rock runs.
- `ghatan_rise` (second phase): the four that are down through the floor are hauled up by half and rammed down again, and two of
  them come up under you in their own skin, six and a half metres high, one to a mark (`RISEN_ARMS`).
- `ghatan_roar` (second phase): the trunk is drawn down on itself as the heap fills, thrown up straight, and sounds.
- `ghatan_vents` (second phase): a short heave and a slam, and the stones break about it.

After each it sags, and the game mixes in its slump: the eyes come down from 5.8 m to 3.2 and the trunk's mouth
to 2.2 (1.4 to 2.0 in the second phase), a blade's reach. It goes down in 0.7 s and rises in 1.0, where every other colossus takes 0.3 and 0.55: its face has more than two metres to
fall (`stoop`'s own marks, `render/models/modelPlayer.ts` `stoopSeconds`).

**It comes up out of the floor.** Its scene opens on black. The ends of the skirt come up out of the paving one after another, feel
about and lay hold; the heap wells up between them, blind, its trunk wound about its brow; it settles, the trunk slips down its
flank and round to the front; and the lids are drawn back, the left, the right, the middle one last, before the white flash. The
model does all of it, so the game's own rising and fading in are not laid over it (`rises`).

**At half its life** (214 frames, docs/PHASE_CHANGES.md) it draws itself in, shut-eyed, and a shudder climbs it and grows; the trunk
is torn from about its eye and swung up aside; the four arms in front rear up before its face and are driven down through the floor
one after another; as they go in the trunk goes up over it with its long breath and its roar, and the lids are dragged wide. Nothing
wounds it, so it does not bleed. The act has the whole body to itself (`whole`), and the blow it was in is broken off as the phase
begins (`breaksOff`), so no arm is in two places at once and none strikes that is not drawn.

**Its fall.** It heaves up once, wide-eyed. The left eye shuts, the right, and the middle one last; the heap goes down into itself;
the trunk leans, comes over, and falls the length of itself across the front of it on the scene's second rumble. The scene then
takes it down into the fortress in rubble and dust, as before. No blow parts it: its death is its own.

**Its sounds.** Five were made for it with ElevenLabs (`public/audio/CREDITS.md`): the whole heap coming down, its hide dragged
over stone, a wet lid, the trunk's long breath, and its roar. The rest are the library's. They are marked on its clips' own frames.

**It is struck** by its own shape: 162 capsules in 25 clips (`data/hurt/shapes/ghatanothoa.ts`), solid to its rim: nobody
stands inside it.

**Weight** (docs/BOSS_WEIGHT.md). The heap itself never moves faster than 25 m/s (in the change of phase; 23 in the crush, 10 in the
lash) but in the dark before it has come up; a body of its height may go at 33.6. The ends of the tentacles go faster than that in
the lash (81 to 87 m/s), the crush of the second phase (109), the stagger (95) and the change (119), and so does the trunk's mouth as it
is swung aside: whips' ends, which the rule lets go.

**Its standing.** Health 5800 (it was 6050), damage as it was: the balance bot spends 0.80 lives and 219 seconds on it at the level it is
first met (0.75 and 231 before Phase 17b), above its floor of 0.502.

## His gaze and his hall (2026-12-22, both asked by the author)

**The gaze** (“make the gaze effect look way better”). It was a grey sheet over the whole picture with black lines wandering on it, thicker
the nearer to stone. The rule stands as it was (`systems/reality.ts` `petrify`: stone after eight seconds in his sight, and it wears off out
of it). What is seen is now the rule itself (`data/stoneGaze.ts`, `render/stoneGaze.ts`, `render/shaders/stoneGaze.ts`):

- **His sight is a light** with one source, the very point the rule looks from. It falls over all that he can see and stops at whatever
  stands in its way, so the long shadows of the standing stones are the safe ground, and one can read it on the floor. What lies in it
  goes pale as ash; the shadows keep their colours, and so does fire. The dust shows it as shafts between the stones.
- **His stare** is three beams, one from each eye as its lid lifts, that meet on the investigator. Behind a stone they stop at the stone and
  feel about for whoever went there. The flash, the ring and the sparks of every other creature's gaze are not laid over his.
- **The investigator turns to stone** from the boots up, grey and cracked, shedding flakes, and out of his sight the stone goes down again.
- **Their own sight sets.** From a sixth of the way on, a skin of cracked stone closes in from the edges of the picture; the middle stays
  open until the last.
- **Wholly stone**, the skin shuts, and opens again on what is left: the investigator on their knees, claw-like hands before the face, as
  the mummy of the tale was found.

`tests/stoneGaze.test.ts` holds the light to the rule: over the whole hall, from four of his places, the two disagree on fewer than one
place in eighty, all of them at a shadow's soft edge. It is the same under the sprite, whose eyes are taken to stand before the picture.

**The hall** (“make the whole boss room look better as well”). It was the realm's common hall with a stepped pyramid in the middle and
two fire bowls. It is now the crypt of the tale (`data/yaddithGho.ts` has its measures and the tale's own words, `render/yaddithGho/` draws it):

- **The walls** are the “prehistoric Cyclopean masonry found on certain Pacific islands”: basalt prisms laid crosswise, course on course,
  as at Nan Madol (below), broken at the top. Between their piers hang eleven panels (“on the walls were carvings so hideous”) of three
  subjects: the god over the people of K'naa, his looks falling on them; the mountain with the fortress on it and the trap-door under it;
  T'yog climbing with his scroll. The signs about them are in no hand anyone reads.
- **The floor** is flags of every shape about the ring he burst up through, and the fire of the mountain burns in the joints. It is roused
  as he is: it flares for the lava, the vents and the tremor, and sinks when he falls.
- **What his lines of fire and his vents leave burning** is lava, drawn with the fire under the floor: a crust that parts over white heat,
  its front the hottest, going black as it is spent. It was burning oil, which takes the lantern's light on top of its own, and on pale
  flags about the investigator it was beige.
- **The trap-door of stone, “pushed upward to permit the emergence of some object from below”**, leans where it was thrown, its carved face to
  the hall, on a heap of broken prisms. It hides one as the standing stones do.
- **The five standing stones** are basalt too, carved, bleached on the side he has looked at and dark on the side one hides behind.
- **Those he has looked at** stand about the walls in five postures, and T'yog crouches in the far corner with the cylinder of the scroll,
  “a sort of dull neutral grey”.
- **The light** is the fire's, warm and from below, against a cold sky; the hall never lies in more than 0.62 of the night's dark, so the
  fight can be read at any hour. Ash comes down and embers rise; the sea's bubbles, which the realm has in its air, stay out.

What one bumps into is what one sees: `tests/yaddithGho.test.ts` walks a body against every stone of it.

References for the masonry: [Nan Madol, National Park Service](https://www.nps.gov/places/nan-madol.htm);
[Nan Madol, Smithsonian Magazine](https://www.smithsonianmag.com/history/nan-madol-the-city-built-on-coral-reefs-147288758/);
[Nan Madol, Smarthistory](https://smarthistory.org/?p=31902);
[Nan Madol, University of Oregon](https://darkwing.uoregon.edu/~mspp/crrduck/FSM-arch/NanMa.htm).

## What I could not judge

His sounds by ear: five were made for him and I chose among the takes by their measured level, length and spectrum, not by hearing them. His
fight in the hand: I have it from pictures, short films, the tests and the balance bot, not at sixty frames a second with a
controller. How the gaze feels over a whole fight belongs with that: whether eight seconds in a light one can see is still
the dread it was when nothing said where he looked. In the game's own camera, close to him, his crown and at times his eyes are
above the picture, as with every body of his height. Of his roar one then sees only the heap fill and sink: the trunk
that sounds is over the picture, and the ear must tell it. The frame's cost I know by count alone: the hall with him in it is 122 draw
calls (the spec allows 150) and 704,000 triangles, shadows included. I have no graphics card to time it on.

## Proof sheets (in the running game)

- [ghatanothoa_turn_moon.png](ghatanothoa_turn_moon.png), [ghatanothoa_turn_lantern.png](ghatanothoa_turn_lantern.png): beside his
  sprite from six sides, by moonlight and by the lantern, which lights little more than the ground at his foot (what it does to him close to is
  in the gaze's and the hall's sheets)
- [ghatanothoa_motion.png](ghatanothoa_motion.png): the arrival (150, 230 and 330 of 470), the idle and the walk in each phase, the run,
  the turn, the stoop, the stagger, two of the four hurts, the change (60 and 96), the death (16, 34 and 52 of 80, and its last pose), lit
  brighter than the game's
- [ghatanothoa_strike.png](ghatanothoa_strike.png): each blow at the frame it strikes, with its volumes: green, the shape he is struck by;
  red, what wounds
- [ghatanothoa_blows.png](ghatanothoa_blows.png): each blow as the investigator sees it, four frames of each
- [ghatanothoa_phase.png](ghatanothoa_phase.png): the change at half his life, and his fall
- [ghatanothoa_arrive.png](ghatanothoa_arrive.png): he comes up through the floor
- [ghatanothoa_gaze.png](ghatanothoa_gaze.png): the gaze as it was and as it is
- [ghatanothoa_hall.png](ghatanothoa_hall.png): the hall as it was and as it is

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 12 blows (each phase's taken apart), 5 were quicker than a body of 20 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `ghatan_vents`
lands on frame 72 (was 30), `ghatan_tremor` lands on frame 72 (was 38), `ghatan_rise` lands on frame 72 (was 40).

Heard: the mound: a grinding as it shifts, the suck of its foot, the crush of it coming down, its trunk's breath and its roar,
the lids drawn over its eyes.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`ghatanothoa`, `ghatanothoa_root_384` (384 px),
`ghatanothoa_trunk_832` (832 px); 2048 px a side where nothing else is said), on one sheet of 3840 × 4096: 64 texels to the metre where the baked page had 26.
The pieces laid on it many times, and the triangles that no cut could put right, 53 % of its surface, wear a picture sampled anew from the originals' own
colours (`ghatanothoa_laid.jpg`). Cut along the pictures' islands, its three levels have 32,541 / 20,406 / 9,683 triangles (they had 20,202 / 9,500 / 3,999);
shape, bones, clips and hurt shapes are as they were. The file is 5,990 kB (was 4,275). What no generator made of it, 7 % of its surface, is painted by its
painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/ghatanothoa.py`): “partly squamous and partly rugose” (Out of the Aeons). Beside the trunk that was cut from it stood two lumps the
colour of horn, and their rims are left: they go as grey as the hide. The generator had painted it as if the light came from its left alone, warm there and
cold on its right, half as light: the edge ran down the middle of the face. And its three eyes, which lie behind the balls that move in the game, were seen
white at the rims of the lids: there is hide in their place. So there is at its foot, where the generator had made it black beneath and nothing but folds:
that is what is seen between the roots. It is slate grey and dark plum (its sheet): the plum lies in its folds, in clouds over its hide, and all about its
foot. “gigantic—tentacled—proboscidian—octopus-eyed” (Out of the Aeons): its scales came as blue as a mackerel and its belly the pink of salmon, on a grey
heap. The scales go the heap's grey, a little colder, and nearly as light; the flesh plum, and all of it mauve toward the end; the suckers keep their bone.
“Partly squamous and partly rugose”: where each grows out of the heap its scales thin out and go over into the heap's hide, scale by scale. The same: its
violet blue goes the heap's slate, with plum in its folds and in clouds over it, and it is let up a little, for it came a third darker than what it grows
from: no more than that, for it is reared into the light. Its mouth stays the dark red it came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter makes only what was made by hand: the three balls and their bars, the lids, and the trunk's lip, throat and teeth. The lids wear the hide of the
heap's left flank, in folds that run along their edge. The lip and the throat wear the mouth Tripo AI gave the trunk, laid along the outline of this one; its
own teeth are painted over there, for the teeth of the model stand elsewhere. The whites keep a wet ball's sheen in the dark and no more: no light of its eyes
is told of, and `src/data/eyeLights.ts` gives them none.

In front, where the stump of a trunk and the two lumps were cut from the heap, the generator's hide is missing. The hide of the right flank is turned round to
the front and laid there (`_flank` in `ghatanothoa_wear.py`, and `SCAR` and `WIDE` for the place). The balls are larger than the generator's eyes, and the
skin stands further out than it was generated, so a change to the face or to the sagging of the heap has to be looked at from before it, low down between the
front roots, where a hole showed at first.

Seen and left: from its side one sees through its throat.
