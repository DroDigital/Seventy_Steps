# 67. Ghatanothoa

[Phase 17 attack review](../CREATURE_REVIEWS.md#67-ghatanothoa) · `ghatanothoa` · great old one · design for review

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
damage 18. The mound is about 12 m across and 11 m high, the trunk 15 m long. About 150 bones: seven to each tentacle,
eighteen in the trunk and its mouth, nine for the eyes and lids, the rest in the mass, which swells and sags.

It goes as a slug goes, and it waddles: the mass rolls over the skirt from side to side, the tentacles on one side hauling
while the others push, about 5.5 m of ground in 3.7 s, the natural time for a body of its size. Turning, the eyes reach you
first, then the face, and the skirt walks round after. At rest it breathes, the lids shut and open one at a time and the
trunk’s end feels at the air. Connect `eyes`, `skirt`, `mass`, `trunk` and `roots` to the blows in §67.

- **The eyes are where the game looks from.** The stare, and the slow turning to stone in its sight, are both measured from 6
  m up in the middle of its body. With the face slung low in front and the eyes at that height, whatever hides them from you
  hides you from them. The tomb’s five monoliths are 7 m tall.
- **Solid to its rim.** No part is named for a leg, so nobody stands inside it. The skirt must fill the whole 6 m of the
  capsule, and it joins `SOLID` in `tests/hurtShapes.test.ts`.
- **After each blow it sags** and stays down while it recovers: the trunk and the eyes come to between 2 and 4 m, a blade’s
  reach.

On a killing blow it severs dark matter (`gore.ts`): cap the trunk and four tentacles of the skirt.

**How it is heard:** the mountain’s rumble, as now. Under it the grind of coils over stone, the wet click of a lid, the suck
of the skirt leaving the floor, and in the second phase the trunk’s long breath before its roar.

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
a mountain; the eyes a wet yellowish white with black bars; the trunk’s mouth dark red.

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

Draft Tripo prompt for Ghatanothoa (nothing is generated until the author has decided)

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
