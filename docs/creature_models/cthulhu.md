# 68. Cthulhu

[Phase 17 attack review](../CREATURE_REVIEWS.md#68-cthulhu) · `cthulhu` · great old one · design for review

[The Call of Cthulhu](https://www.hplovecraft.com/writings/texts/fiction/cc.aspx) shows him three times. On the dreamer’s
clay: “A pulpy, tentacled head surmounted a grotesque and scaly body with rudimentary wings”, giving “simultaneous pictures of
an octopus, a dragon, and a human caricature”. As the idol taken in the swamp: “a monster of vaguely anthropoid outline, but
with an octopus-like head whose face was a mass of feelers, a scaly, rubbery-looking body, prodigious claws on hind and fore
feet, and long, narrow wings behind”, “of a somewhat bloated corpulence”, squatting on its block so that “The tips of the
wings touched the back edge” and “the ends of the facial feelers brushed the backs of huge fore paws which clasped the
croucher’s elevated knees”. And in the flesh: “It lumbered slobberingly into sight and gropingly squeezed Its gelatinous green
immensity through the black doorway”. “A mountain walked or stumbled.” “Three men were swept up by the flabby claws before
anybody turned.” He “flopped down the slimy stones”, “slavered and gibbered like Polypheme”, “slid greasily into the water and
began to pursue with vast wave-raising strokes of cosmic potency”; and when the ship went through “the pursuing jelly” there
was “a bursting as of an exploding bladder”, after which he was “nebulously recombining in its hateful original form”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “an octopus-like head whose face was a mass of feelers”, on the idol “bent forward” | A smooth peaked mantle, long green-ochre feelers. Frames 2053, 2070, 2064, 2076, 2060, 2061. | Keep both. No neck: the head hangs low before the shoulders and the feelers fall to the knees, twelve of them on chains of their own. |
| “shining eyes” in a swamp legend; no number | Two small amber eyes | Six small ringed eyes, three on each side, the front pair where the sprite has them. Lovecraft’s own drawing of the idol has three on the side he drew (decision 5). Amber, not lit. |
| “scaly, rubbery-looking”, “somewhat bloated corpulence”; in the flesh “gelatinous”, “sticky”, a “jelly” | A corpulent green giant, barnacled at the shoulders and arms | Keep the bulk, the green and the barnacles. Scales over sagging flesh that shivers after every step and settles late. |
| “prodigious claws on hind and fore feet”; “flabby claws” | Four ivory claws on each hand and foot | Keep the four ivory claws. The paw is 9 m across when it is spread, and soft in the palm. |
| “rudimentary wings” on the clay; “long, narrow wings” on the idol; “scaly wings” on another | Narrow torn plum bat wings | Both. Folded flat down the back, as small as a deformity, until 66%; then long and narrow, a claw at each wrist. |
| The idol squats, its paws on its knees | Stands; frame 2060 stoops with a claw reaching | The idol’s crouch is where every direct blow leaves him while he recovers. |

## Body, contact and motion

**H / R / aim** 40.000 / 12.000 / 6.000 m, `k` 21.05 (√k 4.59). 6,050 HP, 5,000 poise, damage 47, speed 2 m/s, aura 10, sanity
damage 20. About 205 bones: the spine and a belly that swells and sags, the head and eyes, twelve feelers of eight, arms and
legs with four claws each, two wings.

At rest he leans on one fore claw with the head thrust low and the mantle about 24 m up. He rises to his 40 m only when he
comes, at his changes of phase, and in the lift before his fall and his wing-beat. He walks as the tale has it: a claw
planted, a hind foot dragged after, the bulk slumping on behind, about 10 m of ground in five seconds, the natural time for a
body of his size. Everything on him arrives a little after he has stopped. Connect `feelers`, `pawL`, `pawR`, `paws`, `mass`,
`wings` and `head` to the blows in §68.

- **You may walk in under him.** Parts named `shin`, `foot` and `paw` give him a stance (`systems/stance.ts`), as Father Dagon
  has: his legs keep you out and the ground between them is open. `tests/colossusStance.test.ts` then asks that every opening
  blow reach one who stands there. All do but the surge, which starts 8.5 m out from his middle (§68).
- **What a blade can reach** is his feet, his shins, the paws, and in his recovery the head at 4.5 m or lower.
- **The blow brings the head down, not the stoop.** The game lays a giant’s `stoop` pose on in 0.3 s and lifts it off in 0.55
  s. From 24 m up that is a head falling at 65 m/s. So each direct blow’s own clip carries the head down and ends in the
  idol’s crouch, and the two times grow with his size (17c).
- **The lock** stands at 6 m: on the paw he leans on and the ends of the feelers.

On a killing blow he splits and pours ichor (`gore.ts`). **How he is heard:** the whale’s call and his recorded words stay as
they are. New: the “nasty, slopping sound” of his coming, the wet slap of a paw on stone and the flesh settling after it, the
strings parting as the wings peel off his back and the leather filling with air, foam in the last phase, the burst like a
bladder and the “venomous seething” as he draws together again. The field note holds.

## Shots and phases

- `cutscenesBoss.ts` gives 4.2 / 3.4 / 3 s. “The angles are wrong.” at 0.3 s; “The great door opens.” at 2.1 s with the boom,
  and he comes up out of the ground where he stands (the door itself is 63.6 m behind the middle of his court, outside the
  ring): a claw first, groping, then the feelers, then the bulk squeezed up after them (the model’s `arrive` act). The whale’s
  call is at 4.6 s; he stands to his full height as he is named at 5.4 s, over his recorded line. Keep every line.
- **At 66% the wings open** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). A shudder runs down his back, the folds
  there part in wet strings, and the wings unfold finger by finger to their full length while he rises. Then he leans forward,
  and two star-spawn come out from under him between his feet. The wings’ blow enters here, as in the data. The water rises to
  0.7 m.
- **At 33% he goes into the water** (decision 7). The court founders under him; he slides down to his breast, the claws
  dragging last down the stones, and the foam boils round him where he goes through the floor. The *Alert* comes in. From here
  the head and feelers are near a blade’s reach and he hauls himself on his arms. Clips `…@1` carry the wings half open, clips
  `…@2` the body sunk; the trunk’s part is named `stalk…`, so that it keeps you off only once it stands in the ground. One
  body for all three.
- **The Alert** (`signatures/cthulhu.ts`): taken at the helm she runs him down at 14 m/s, and for 150 frames he bursts and
  draws together again. Today that is his stagger. Give it a clip of its own, `burst`: the head splits like a bladder, the
  green cloud goes up, the pieces hang and creep back, and he is whole as R’lyeh sinks.
- No blood at either change: nothing has wounded him.
- The fall keeps its 5.4 / 3.4 s, his “I will dream you... again.” and the black from 6.4 s. `bossDeathsDeep.ts` boils him
  away from the feet up in green acrid cloud and foam, and he sinks. Sunk to the breast he should boil from the waterline:
  check it.

## Invented, fitting

Most of his blows are the tale’s own acts: the claws that swept up three men, the flop down the stones, the wave-raising
strokes, the call, the foam. The sweep of the feelers and the beat of the wings are ours, from “writhing feelers” and “the
faint beating of great wings”. The unfolding of the wings joins the tale’s two accounts of them. The arms that come up through
the paving are his hordes’, “hidden in green slimy vaults”. He goes down through the court’s own floor because the fight has
no shore; in the tale he slides into the sea.

## Page and paint

A colossus (§6): up to 30,000 / 14,000 / 6,000 triangles and ≤256 bones. A 1024 px page would give a body of 40 m about 12
texels a metre, against 33 on the 14 m Colossus. The brief allows a colossus two pages, but the game draws only the first page
of a skin. So one page of 2048 px: about 24 texels a metre, 4 MB of the model’s file, and no change to the engine. Spend most
of it on what comes near you: the paws, the ends of the feelers and the head. Dark slimy sea-green; the belly and throat paler
and yellower; small scales over the sagging folds, larger plates along the spine; barnacles and weed at the shoulders and
forearms; ivory claws; wing-skins a torn plum-brown; the eyes small and amber in a dark ring, unlit.

## Reference synthesis (2026-12-21)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with thirteen queries: 1,725 results. With
those labelled as AI, the toys, parodies, covers and small ones dropped, 1,139 were left; 819 were looked at small and 52
enlarged. All are kept in the scratchpad, never committed. Two of those pictures show **Lovecraft’s own drawings of the
idol**, and they weigh more than all the rest. Beside them, clear pictures by 51 artists were kept. The ones that settled the
design:

| artist | picture | what it shows |
|---|---|---|
| H. P. Lovecraft | the idol in profile, dated 11 May 1934, for R. H. Barlow; the idol in ink, signed “Cthulhu” (both seen in the next two pictures) | a round head low on the shoulders, no neck; three small ringed eyes on the side he drew; long straight feelers hanging below the knees; a round back and belly scribbled over with scales; a thin arm, its paw on the raised knee; one long narrow wing, hooked at the top, folded down the back to the block’s rear edge; the hind foot’s long claws hanging over the front edge |
| Edi-The-Mad | [Cthulhu statue W.I.P.](https://www.deviantart.com/edi-the-mad/art/Cthulhu-statue-W.I.P.-471783062) (DeviantArt, 2014, clay) | the profile drawing beside a figure made after it |
| FAB-dark | [Cthulhu sculpture](https://www.deviantart.com/fab-dark/art/Cthulhu-sculpture-561040625) (DeviantArt, 2015) | both drawings beside an idol made after them |
| Dan-Moran | [Cthulhu Idol, Print Version](https://www.deviantart.com/dan-moran/art/Cthulhu-Idol%2C-Print-Version-275581849) (DeviantArt, 2011, ink) | the crouch from the front: wings arched down to the block, feelers on the paws, hind claws over the edge |
| Ruslan Bocharov | [Cthulhu idol](https://www.artstation.com/artwork/qAlP5R) (ArtStation) | crouched, long claws on hands and feet, small extra eyes |
| Maarten Verhoeven | [-CTHULHU IDOL 2025-](https://www.artstation.com/artwork/nJx0xX) (ArtStation, 2025) | a swollen mantle, bulging yellow eyes in pairs, ivory claws, the whole body packed into one lump |
| Bruno Fazardo | [Cthulhu Statue](https://www.artstation.com/artwork/QrGAAZ) (ArtStation) | a lumpy hide, a long narrow wing folded down to the foot of the block |
| Samize | [Cthulhu Statuette](https://www.artstation.com/artwork/V0QxZ) (ArtStation, 2017) | the head bent right over the knees, the folded wing as long as the figure |
| Giorgio Palombi | [Cthulhu child](https://www.artstation.com/artwork/xY49wE) (ArtStation, 2022) | crouched on its fore claws, a pale wrinkled mantle, a hook at each wing’s wrist |
| xuanwei su | [Statue of Cthulhu](https://www.artstation.com/artwork/QnQxVl) (ArtStation) | a hunched, sagging heap of folds that is hardly a body |
| Pedro Biagi | [Cthulhu](https://www.artstation.com/artwork/8ewWEq) (ArtStation) | a heavy belly, deep folds, barnacled shoulders, clawed hands, torn wings; the nearest to the game’s sprite |
| TentaclesandTeeth | [Cthulhu Sculpt](https://www.deviantart.com/tentaclesandteeth/art/Cthulhu-Sculpt-477159069) (DeviantArt, 2014; design Richard Luong, sculpt Martin Canale) | bent forward, leaning on one huge fore claw |
| TomeuRiAm | [Cthulhu concept art](https://www.deviantart.com/tomeuriam/art/Cthulhu-concept-art-718926010) (DeviantArt, 2017) | a pale hulk with no neck, legs like trunks |
| Jones0da | [Fragment of Great Cthulhu](https://www.deviantart.com/jones0da/art/Fragment-of-Great-Cthulhu-596825651) (DeviantArt, 2016) | a bloated pale belly under a dark mantle like a hump, amber eyes |
| tomisaksen | [Cthulhu](https://www.deviantart.com/tomisaksen/art/Cthulhu-336004703) (DeviantArt, 2012) | squatting, heavy folded flesh, feelers like trunks |
| pmoodie | [Cthulhu Rising](https://www.deviantart.com/pmoodie/art/Cthulhu-Rising-47312176) (DeviantArt, 2007) | crouched above a great stair, one fore claw reaching down it |
| paintmofo | [Cthulhu Awakens](https://www.deviantart.com/paintmofo/art/Cthulhu-Awakens-18x24-Oil-Web-707756470) (DeviantArt, 2017, oil) | on all fours on the city’s blocks, plates down the spine |
| Roger Segarra | [Cthulhu has been awakened](https://www.artstation.com/artwork/qQgNVP) (ArtStation, 2022) | long narrow torn wings with great claws at the wrists |
| JoaquinAgreda | [Cthulhu awakens!](https://www.deviantart.com/joaquinagreda/art/Cthulhu-awakens%21-853409386) (DeviantArt, 2020, drawing) | flesh with no settled shape, the eyes out of line |
| Nottsuo | [Call of Cthulhu: R'lyeh Rising 100th Anniversary](https://www.deviantart.com/nottsuo/art/Call-of-Cthulhu%3A-R%27lyeh-Rising-100th-Anniversary-1165006938) (DeviantArt, 2025) | the *Alert* driven at him; he has risen to the waist in the foam and stoops over her |
| Neothera | [Cthulhu](https://www.deviantart.com/neothera/art/Cthulhu-112391348) (DeviantArt, 2009) | the steamer among the tilted monoliths, he to the waist, the wings spread |
| fiend-upon-my-back | [Cthulhu awakened](https://www.deviantart.com/fiend-upon-my-back/art/Cthulhu-awakened-1082595286) (DeviantArt, 2024) | a maggot-pale jelly of a head bowed over the ship, flabby hands on the stones |
| Valery Petelin | [Illustration for “The Call of Cthulhu”](https://www.artstation.com/artwork/lGomJV) (ArtStation) | wading to the waist after a steamer |
| Ozakuya | [Call of Cthulhu](https://www.deviantart.com/ozakuya/art/Call-of-Cthulhu-482752922) (DeviantArt, 2014, watercolour) | a green barnacled hill of a head in the storm |
| Ghislain Labarthe | [Call of Cthulhu - The Awakening](https://www.artstation.com/artwork/JrnrKn) (ArtStation) | a mountain of feelers over a ship |
| Disezno | [Cthulhu](https://www.deviantart.com/disezno/art/Cthulhu-985206337) (DeviantArt, 2023) | six amber eyes, long narrow wings, the sea at his breast |
| kimded | [Cthulhu Rises](https://www.deviantart.com/kimded/art/Cthulhu-Rises-638712879) (DeviantArt, 2016) | stooped on one fore claw in the surf |
| Eren ARIK | [Great Old Ones: Cthulhu](https://www.artstation.com/artwork/KrNw5R) (ArtStation, 2021) | bent right over on his claws above a harbour |

Also clear: Federico Basilio, Guilherme Pires, Fred Burdy, Philipe Kling David, Yan Belmont, Moderately-Radical, blewzen,
OrganicMaterial, TRXPICS, Robin Kwok, Nicolas Swijngedau, Dope Pope, Enigmus666, Odinoir, AnthonyChristou, Obrotowy, Omi
Remalante, Marco Mazza, Ricardo Segura Ramos (Imp3dsion), Darko Stojanovic, Pawel Kozera, Astanael, ikarow and Ito-Saith-Webb.

Left out: pictures labelled as AI, and more that I judged generated; jewellery, toys, emblems, parodies and humanised ones;
covers whose type hides him; pictures posted twice.

**What they share, read against the tale and his author’s own hand:**

- **The idol’s crouch** (Lovecraft; Dan-Moran, Ruslan Bocharov, Bruno Fazardo, Samize): bent head, feelers on the paws, paws
  on the knees. It is the most drawn pose of all and nobody mistakes it, so it is where each blow leaves him, low enough to
  strike.
- **No neck, a mantle like a hump, a bloated belly** (Lovecraft; Jones0da, TomeuRiAm, Maarten Verhoeven, Pedro Biagi).
- **Flesh that does not hold its shape** (xuanwei su, JoaquinAgreda, fiend-upon-my-back, tomisaksen). The tale’s last pages
  insist on it. This is what most of the muscular giants in the search leave out.
- **Six small eyes** (Lovecraft; Disezno; Maarten Verhoeven and Ruslan Bocharov have more than two).
- **A straight curtain of feelers to the knees** (Lovecraft; Dan-Moran, Ghislain Labarthe, Nicolas Swijngedau).
- **Long, narrow, folded wings with a claw at the wrist** (Lovecraft; Bruno Fazardo, Samize, Roger Segarra, Giorgio Palombi).
- **Prodigious ivory claws** (Lovecraft; Ruslan Bocharov, Maarten Verhoeven, Robin Kwok; the sprite).
- **His weight on one fore claw** (kimded, TentaclesandTeeth, pmoodie, Eren ARIK): his standing pose and his walk.
- **To the breast in the sea before the ship** (Nottsuo, Neothera, Valery Petelin, Disezno, Odinoir, Ozakuya): the last phase.
- **Colour.** Dark sea-green with a paler belly, barnacles (Pedro Biagi, Ozakuya; the sprite), wings plum-brown.
- **What makes him frightening.** After each blow a head as big as a house comes down to your height and stays there, six
  small eyes on you, before it is hauled up again. He is never quite still and never quite one shape. You can walk about
  beneath him. Whatever is done to him, he draws together again.

Draft Tripo prompt for Cthulhu (nothing is generated until the author has decided)

> Cthulhu of H. P. Lovecraft, a loathsome god as big as a mountain, seen whole from the front. A monster of vaguely human
> outline, bloated and corpulent, standing with the legs apart and a little bent, both huge arms held well away from the body,
> the hands open. An octopus’ head carried low and forward between the shoulders with no neck: a smooth heavy peaked mantle
> sagging back over the spine, three small round eyes on each side, and in place of a face a dense mass of short thick
> tentacle stumps. A vast sagging belly and breast, heavy gelatinous folds of flesh at the flanks, elbows and knees, all
> covered in small wet scales; barnacles crusting the shoulders and forearms; a low ridge of plates down the spine. Enormous
> hands and feet with four thick toes each, every one ending in a long curved ivory claw. Dark slimy sea-green, paler and
> yellower on the belly and throat. Symmetrical front-facing pose. Ancient, colossal, menacing, realistic. No wings, no long
> tentacles, no neck, no muscles, no tail, no clothing, no weapon, no base, no pedestal, no water.
>
> Parts: one long narrow dragon-like wing, half spread, a hooked claw at the wrist, a thin torn scaly membrane between long
> fingers; one long straight tapering feeler with small suckers, laid along each of the twelve chains.
