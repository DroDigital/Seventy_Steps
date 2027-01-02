# 68. Cthulhu

[Phase 17 attack review](../CREATURE_REVIEWS.md#68-cthulhu) · `cthulhu` · great old one · built 2026-12-23 (“Built” below)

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

**The sprite is no reference** (the author, 2026-12-23: “dont take reference from the 2d sprite”). The look is the tale’s, by
way of a concept picture made from it that the author liked, “especially the overgrown details and long tentacles” (“How the
body was made”).

| The tale says | The model does |
|---|---|
| “an octopus-like head whose face was a mass of feelers”, on the idol “bent forward” | A long bald mantle swept back into the hump of his shoulders. No neck: the head hangs before him, lower than his back, and twelve feelers of 13 to 20 m fall from it nearly to his ankles, their ends curled. |
| “shining eyes” in a swamp legend; no number | Six small eyes, three on each side, sunk under one heavy brow. Lovecraft’s own drawing of the idol has three on the side he drew (decision 5). Amber with a black bar; lit since 2027-01-01 (docs/EYES.md), as the legend has them, each as far as its lids are open. |
| “scaly, rubbery-looking”, “somewhat bloated corpulence”; in the flesh “gelatinous”, “sticky”, a “jelly” | A stooping mountain, broad and heavy but not a fat man: drowned hide in slack folds over a barrel of ribs, which shivers after every step and settles late. |
| Dead and dreaming in a drowned city since before men | He is overgrown: barnacles in crusts on his shoulders and forearms, moss between them, and weed hanging from his arms, his flanks and his back in long torn curtains that swing behind his moves. |
| “prodigious claws on hind and fore feet”; “flabby claws” | Five long digits on each hand and the claws of four toes on each foot, pale horn from root to tip. The paw is 9 m across when it is spread. |
| “rudimentary wings” on the clay; “long, narrow wings” on the idol; “scaly wings” on another | Rotten bat’s wings, a hooked claw at each wrist. Until 66% they hang folded down his back; then they are opened finger by finger. |
| The idol squats, its paws on its knees | The idol’s crouch is where every direct blow leaves him while he recovers. |

## Body, contact and motion

**H / R / aim** 40.000 / 12.000 / 6.000 m, `k` 21.05 (√k 4.59). 2,800 HP (6,050 before he had a body: “Built”), 5,000 poise, damage 47, speed 2 m/s, aura 10, sanity
damage 20. 244 bones: the spine and a belly that swells and sags, the head, its lids and eyes, twelve feelers of eight, arms
with five digits and legs with four toes, two wings of four fingers, and the weed.

At rest he stands hunched with the head thrust low, 32 m to the crown of his back. Only a claw thrown up or his wings come
near 40. He walks as the tale has it: a claw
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
- **The Alert** (`signatures/cthulhu.ts`; since 2026-12-23 `signatures/alert.ts`: she is steered, and must take him head on at
  8.5 m/s or more): taken at the helm she runs him down at 14 m/s, and for 150 frames he bursts and draws together again. Today that is his stagger. Give it a clip of its own, `burst`: the head splits like a bladder, the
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

244 bones. His flesh wears Tripo AI's own picture; what was made in code (feelers, wings, weed, eyes) keeps the page of 2048
px he was built with, about 21 texels to the metre: the last section has the numbers. Dark sea-green hide, darker in the folds
and toward the feet, paler on belly and face; bone-pale barnacles; olive moss and weed; the feelers dark at the root and going
to a bruised flesh colour at their ends, with pale suckers under them; claws of bone-pale horn; wing-skins a rotten
plum-brown.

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
| Pedro Biagi | [Cthulhu](https://www.artstation.com/artwork/8ewWEq) (ArtStation) | a heavy belly, deep folds, barnacled shoulders, clawed hands, torn wings |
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
- **Prodigious ivory claws** (Lovecraft; Ruslan Bocharov, Maarten Verhoeven, Robin Kwok).
- **His weight on one fore claw** (kimded, TentaclesandTeeth, pmoodie, Eren ARIK): his standing pose and his walk.
- **To the breast in the sea before the ship** (Nottsuo, Neothera, Valery Petelin, Disezno, Odinoir, Ozakuya): the last phase.
- **Colour.** Dark sea-green with a paler belly, barnacles (Pedro Biagi, Ozakuya; the sprite), wings plum-brown.
- **What makes him frightening.** After each blow a head as big as a house comes down to your height and stays there, six
  small eyes on you, before it is hauled up again. He is never quite still and never quite one shape. You can walk about
  beneath him. Whatever is done to him, he draws together again.

Draft Tripo prompt for Cthulhu (nothing was generated until the author had decided)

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

## How the body was made

**The look comes from a picture, not from words.** Four bodies asked of Tripo in words (`a1` to `a4`) each came back a
fat man, or a toad. The author, on `a3`: “This looks bad and not like a menacing Cthulhu at all”; and: “dont take reference
from the 2d sprite”. So a concept picture was made first from the tale, and the author said of it: “the elevenlabs image is
really good especially the overgrown details and long tentacles”. It is what everything here is made after.

- **The concept, `c1`** (ElevenLabs, `gpt-image-2.5-sunburst`, flow `B7hv1n43rswSIgBTMX5O`, node `uCcdeIMUBAg2TsNtFGQe`,
  generation `ajekkiNj0JibSUOZGEg0`). It came with a tail, which the tale does not give him and the model has not. The prompt:

> Creature design sheet for a video game's 3D sculptor. Plain mid-grey studio background, even soft light from above, no
> ground, no text, no labels. The same creature is shown twice at the same scale, whole body in frame: on the left seen
> straight from the front, on the right seen in exact side profile.
>
> Subject: Great Cthulhu as H. P. Lovecraft wrote him, a forty-metre god that has lain drowned for aeons. He must be
> frightening: ancient, cruel, patient, enormous. Nothing comic, nothing cute, nothing like a frog or an ape or a fat man.
>
> Silhouette: a stooping mountain. The bowed back and massive sloping shoulders rise higher than the head. The head hangs
> low and thrust forward from between the shoulders, with no neck. The arms are immensely long, so that the hands hang below
> the knees. The legs are bent and powerful, short beside the arms, on broad clawed feet planted wide apart.
>
> Head: an octopus's mantle, long and swept back, its skin like wet, veined, scarred leather drawn tight over ridges and
> collapsing into deep folds at the sides. A thick heavy brow overhangs the face and throws it into shadow. Under it, sunk
> deep, three small narrow slit-pupilled eyes on each side in a slanting row, dull sulphur yellow, glaring forward with cold
> attention. No nose, no mouth. The whole lower face is a dense curtain of about twelve long, thick, tapering tentacles that
> hang straight down past the belly to the knees, their ends just curling.
>
> Body: huge and heavy but not round, a deep barrel of a rib cage with drowned, rubbery hide hanging from it in long slack
> folds and torn flaps, a sagging belly half hidden behind the tentacles, the same dark colour as the rest. Small
> overlapping scales, larger broken plates down the ridge of the spine, crusts of barnacles and hanging weed on the
> shoulders and forearms.
>
> Hands and feet: enormous, bony knuckles under loose webbed skin, four long hooked claws on each, dark horn at the root and
> worn pale at the point.
>
> Wings: two long, narrow, ragged bat wings rising from behind the shoulders, half folded, a great hooked claw at each
> wrist, the membrane rotted into holes and strips.
>
> Colour: black-green and grave grey, slick with slime, bruised plum on the wing membrane, no bright colours, nothing
> glowing.
>
> Medium: photographed clay-and-silicone creature maquette, crisp sculpted detail, matte and wet surfaces. The arms are held
> a little away from the body so that the outline is clear.

- **The turnaround, `c2`** (an edit of `c1`: node `wqR2qarfY5rqLtYCyPJ7`, generation `P4Xjh4aXX8lcgz0I4r33`; 21:9, 2K): bare of
  all that the model carries as pieces of its own (wings, weed, the long tentacles), for Tripo to see the body under them.
  The prompt:

> Make a turnaround sheet of this same creature for a 3D sculptor: three views in one row, all at exactly the same scale and
> the same height, standing in the same symmetrical pose on the same ground line, whole body in frame, wide empty grey space
> between them. Left: seen straight from the front. Middle: seen in exact side profile, facing left. Right: seen straight
> from behind.
>
> Change:
> - Remove the wings completely; the back is whole and bare where they stood.
> - Remove the tail completely; the back ends in a low, heavy, plated rump that runs into the thighs as one mass of hanging
>   folds, with no cleft and no human anatomy.
> - Remove the hanging weed, rags and strips, so that the outline of every limb is clean. Keep the barnacle crusts.
> - Cut the long face tentacles short: in their place a ring of thick tentacle roots, each ending bluntly just below the
>   head, so that the chest, the belly and the throat behind them are plain to see.
> - Hold both arms well away from the sides, hanging down, with daylight between the arms and the body and between the legs.
>   Four spread fingers on each hand, each with one long hooked claw.
>
> Preserve: the head and its long swept-back mantle with the heavy brow, the three small narrow yellow eyes on each side, no
> neck, the hunched back rising above the head, the ridge of broken plates down the spine, the massive shoulders, the
> immensely long arms, the bent powerful legs, the broad clawed feet, the scaled wet hide with its folds, the black-green
> and grey colour, the clay maquette look, the plain grey background, the even light.
>
> Constraints: no text, no labels, no extra creatures, no redesign.

- **The body, `a5`** (Tripo, views to model, family `hd`, `v3.5-20261108`, textured, delighted, **unrigged**;
  `s17-cthulhu-a5-20261223-views`, task `01a2a0f4-4d4d-7bdd-9974-5a813d0a17c3`, model `01a2a0f6-58a9-7b37-b490-f58057ca7641`,
  GLB export `01a2a0f6-aa9b-7d7a-b025-e7c35e5ac463`). **Kept**: made from the turnaround's front, left and back; it takes no
  prompt. It is the last of the five generations a body is allowed.
- **The wing, `w1`** (an edit of `c1`: node `GW3MdGbGHnUtnBkqrMZR`, generation `anPxyixSfy18JQoRJjVE`; 3:2, 2K). **Kept** as a
  picture, not as a body: the web is cut out along its torn edge and its paint is the web's. The prompt:

> Show only one wing of this creature, alone, taken off the body: its left wing, fully opened and laid flat, seen straight
> on like a specimen pinned to a board, for a 3D sculptor and texture painter.
>
> The wing is a drowned bat's: a scaled, gnarled arm from the shoulder joint at the lower left, up to a wrist with one great
> hooked claw, and from the wrist four long thin jointed bony fingers fanning out to the right and down, each ending in a
> small hooked tip. Long and narrow: about twice as long as it is deep. Between the fingers and back to the arm, one thin
> leathery membrane, bruised plum and grey-brown, veined, stained with green slime, rotted into many holes and hanging in
> torn strips along its lower edge.
>
> Preserve: the materials, colours, light and clay maquette look of the creature's own wings in the input picture.
>
> Constraints: the whole wing in frame with an empty margin all round, plain mid-grey background, even light, no body, no
> hand at the shoulder, no shadow, no text.

Set aside, all Tripo text to model, family `hd`, `v3.5-20261108`, textured (their prompts are not worth keeping: none of them
gave him):

| what | key | task | why |
|---|---|---|---|
| body `a1` | `s17-cthulhu-a1-20261223` | `01a2a0e3-122d-71af-8fdd-c0d472682364` | a muscular pot-bellied man, a man's back and buttocks behind |
| body `a2` | `s17-cthulhu-a2-20261223` | `01a2a0e6-910f-791e-a5ea-522dbe60760e` | a fat man with rags about his hips |
| body `a3` | `s17-cthulhu-a3-20261223-plain` | `01a2a0ea-5e42-7de6-8bac-9879999f8190` | a toad's face with two great eyes, and a tail; refused by the author |
| body `a4` | `s17-cthulhu-a4-20261223` | `01a2a0ed-8855-74f3-8ca7-72dfdbd5f12f` | a pot-bellied hunchback with a man's hindquarters |
| head `p1` | `s17-cthulhu-head-p1-20261223` | `01a2a0ed-83a1-7cdb-892a-4d300c2e50b2` | two great round eyes in place of six small ones |
| wing `p1` | `s17-cthulhu-wing-p1-20261223` | `01a2a0e5-4c0b-782f-a188-64c21c912c8d` | a clawed hand grew at its shoulder |
| feeler `p1` | `s17-cthulhu-feeler-p1-20261223` | `01a2a0e5-4f46-7e67-b693-ba764312e4a5` | bent round into a ring |

## Built (Phase 17c, 2026-12-23)

Built and drawn under `?models` and `?spawn=cthulhu`: 34,000 / 20,000 / 14,000 triangles on one 2048 px page, 21 texels to the metre,
244 bones, 56 clips, 10.0 MB; his struck shape (`data/hurt/shapes/cthulhu.ts`) 1.2 MB more.

**His body** is Tripo's `a5`, made from the turnaround. Its own blunt root-ends of feelers are cut away (`cthulhu_source.py`), a heavy
brow and a fold of hide about each of six eyes are joined to it as one skin (`cthulhu_flesh.py`), and laid beside that skin are the
twelve feelers, the wings, the weed, the balls and lids of the eyes, and the six flaps he bursts into. His hide's page is Tripo's with
its light and dark drawn apart; the feelers with their suckers, the weed and the eyes are painted here (`cthulhu_paint.py`). (Since
2026-12-28 his hide wears Tripo's picture itself, turned from grey to green: the last section.)

**His wings** are read off a picture of one (`w1`): cut out along its torn edge, laid flat, its arm and four fingers' bones laid where
the picture has them. They fold and open as a bat's do, finger by finger (`cthulhu_fold.py`).

**His feelers** are twelve hoses of 13 to 20 m, each posed as one curve of its own length. They hang from the face with their ends
hooked, no two alike, stand a little out from one another, lie along whatever ground they meet, and are thrown out along one sweep in
the lash and the seizing (`cthulhu_feel.py`).

**What never rests** (`cthulhu_life.py`). “A gelatinous green immensity”: his flesh comes after his bones. Where a clip carries the bone
under a heap of it, the heap is left behind, comes up, goes past and shivers down again. The feelers swing as long ropes do and the
weed as short ones. Over that go a slow breath from the belly to the mantle, a wave down the feelers, the claws worked, and the
lids shut one at a time.

**How he is carried.** He is 32 m to the crown of his back, stooped as he always is; a claw thrown up to strike reaches 38, and the wings
hauled back 39. The 40 m of his sheet are his body with its reach, and no pose stands him straight. In his first phase he stands hunched, the hands hung before his knees and the wings folded down his back. From
two thirds of his life the wings stay half open. From one third he is sunk in the court to the bottom of his breast, a claw on the
stones either side of him.

**How he goes.** “A mountain walked or stumbled”: on his claws as much as on his feet, one set down ahead of him and leaned on, a foot
dragged up after it, the left side's fall always the heavier. Ten metres in five seconds.

**His blows**, each on its move's frames, what strikes held in the game's hit sphere on every open frame (`check.py`):

- `cthulhu_feelers`: gathered up to his right, then lashed across before him to his left one after another.
- `cthulhu_claw`, `cthulhu_claw_2`: the left let fall from over his head, and the right raked across the stones after it.
- `cthulhu_seize`: both claws held wide and closed; what they have is lifted toward what is under the feelers.
- `cthulhu_call`: his head goes back, the mantle fills, every feeler stands out from it, and it is let go.
- `cthulhu_surge`: both claws hauled back through the water and thrown forward with all his weight behind them.
- `cthulhu_fall`: he rises, hangs, and lets himself fall on his breast.
- `cthulhu_wings` (from 66%): both wings hauled back and beaten forward and down, the left four frames after the right.
- `cthulhu_rise` (from 66%): his claws driven down through the court, and his hordes answer: six arms of star-spawn break the
  stones round each mark and close on it.
- `cthulhu_drown`, `cthulhu_drown_burst` (from 33%): both arms swept round over the water toward him, over and over, while the
  mantle fills; and all of it let go at once.

After each he comes down in the idol's crouch, his claws on the stones and his face over them, his mouth 1.4 to 2 m from the ground.

**He gropes up out of his own court.** Before his scene has shown him there is only the court. A claw comes over the edge, the feelers feel
over it, the other claw takes hold, and the bulk is hauled up between them until it stands and looks.

**At 66%** (228 frames, docs/PHASE_CHANGES.md) a shudder runs down his back, the wings come away from it and are let out finger by
finger, and he leans over the two star-spawn that come out from between his feet (`calls`, frame 176). **At 33%** (198 frames) the court
goes from under him and he is drawn down through it, catching at the stones.

**The *Alert*** (`burst`, 150 frames). Her bows go through his head: it bursts like a bladder into six flaps, raw within, over a crater; and
the pieces stir, creep in, and close one over another until he is whole. “The scattered plasticity of that nameless sky-spawn was
nebulously recombining.”

**His end** is his own: he goes back, his arms out over the stones that are going down with him, and is drawn under looking at who did
it, one wing the last of him. Nothing is cut from him and he does not pour ichor, though the design said so: he is not killed, only sunk, and says so.

**He is held to the self-hit gate in his own measure** (docs/CREATURE_MODELS.md §12, `OWN_MEASURE`): its limits are a man's, and he is
measured brought down from 40 m to a man's 1.75. So 2.5 cm in the gate is 57 cm on him, seen from as many times further off. No clip but
his death passes them. What a feeler, a flap or the weed goes through is said and not counted, as the author has it.

**His weight** (docs/BOSS_WEIGHT.md, 47 m/s at the most for a mass his size). Each fall is one fall, from the top, gathering speed. His trunk
comes down at 30 m/s in the claw, 36 in the fall, 31 in the seizing, 35 in the burst from the water, and under 26 in the rest; the
feelers' ends go faster, as a whip's end may.

**His standing.** Health 2800 (it was 6050), damage and poise the review's. A blade finds him where his body is, not in a cylinder 24 m
across, so far fewer of its swings tell; at 6050 he cost the balance bot 276 seconds and 1.7 lives. Now it is 117 seconds and 0.63 lives (his floor is
0.498), and 52 seconds and 0.19 for one well above his standing (docs/BALANCE.md).

**In his court** (seen in the running game, `cthulhu_court.png`). The open world's night is dark by the author's wish and he stands far
beyond the lantern, so he, and his spawn beside him, take more of its sky and moon than the stones do (`NIGHT_READ`,
`data/creatureFx.ts`): all of it in the deep of the night, less at dusk and before dawn, none in an arena's full light. The mist about his feet is the court's own; sunk to the breast he looms up out of it.

**His sounds.** Eleven were made for him with ElevenLabs (`public/audio/CREDITS.md`): a great paw coming down, wet weight dragged and
let fall, the wings peeling off his back, the burst, and the flesh seething together again. The rest are the library's.

## What I could not judge

His sounds by ear: eleven were made for him, and I chose among the takes by their measured level, length and spectrum, not by hearing them.
His fight in the hand: I have it from pictures, films, the tests and the balance bot, not at sixty frames a second with a controller. In
the game's own camera, close to him, his head and the whole of his arms are above the picture, as with every body of his height; whether
his longer warnings are read from the feet, the shins and the marks on the ground is for a player to say. The frame's cost I know by count
alone (at most 141 draw calls
and some 620,000 triangles with him, his two star-spawn and the *Alert* in the court; the spec allows 150 calls); I have no graphics card to time it on. The water he sinks into hardly reads as water under the court's mist. It is the same
flood four other fights stand in, and I left it as it was. (Mended with the boats, 2026-12-23; since 2026-12-24 it is the look of every water, `render/waterSheet.ts`, docs/WATER.md.)

## Proof sheets (in the running game)

- [cthulhu_turn_moon.png](cthulhu_turn_moon.png), [cthulhu_turn_lantern.png](cthulhu_turn_lantern.png): from six sides, by moonlight and by
  the lantern, without the sprite, which is no reference for him
- [cthulhu_motion.png](cthulhu_motion.png): the idle and the walk in each of his three phases, the run, the turn, the crouch after a blow, the
  stagger, one of the four hurts, the bursting of his head, the call and the death
- [cthulhu_strike.png](cthulhu_strike.png): each blow at the frame it strikes, with its volumes: green, the shape he is struck by; red, what
  wounds. When a blow is spent he counts as crouched at once, as every colossus does, and is drawn coming down into it over the next moment
- [cthulhu_court.png](cthulhu_court.png): his court in the open world, in each of his phases, at the game's own light
- [cthulhu_arrive.png](cthulhu_arrive.png): he gropes up over the edge of it
- [cthulhu_blows.png](cthulhu_blows.png): his blows as they play there, five frames of each
- [cthulhu_phase.png](cthulhu_phase.png): the change at two thirds of his life with the two star-spawn, the change at one third, the *Alert*'s
  bows through his head, and his end
- [cthulhu_alert.png](cthulhu_alert.png): the *Alert* as she is since 2026-12-23: lying to, under way, her stem in him, and his head bursting

## Its weight and its sounds (2026-12-24)

Of its 26 blows (each phase's taken apart), 18 were quicker than a body of 40 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `cthulhu_fall`
lands on frame 200 (was 120), `cthulhu_drown_burst` lands on frame 94 (was 22), `cthulhu_rise` lands on frame 102 (was 40).

Heard: "slobberingly": the wet drag of him along the ground, the slap of his paws, the feelers' lash, the wings' thump, the
water he throws aside; his mass is heard under all of it.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`cthulhu`, 2048 px a side), on one sheet of 3544 × 2776: 29 texels to
the metre where the baked page had 22. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the original's own
colours (`cthulhu_laid.jpg`). Cut along the picture's islands, its three levels have 42,920 / 26,482 / 19,306 triangles (they had 34,000 / 20,000 / 14,000);
shape, bones, clips and hurt shapes are as they were. The file is 9,605 kB (was 10,181). What no generator made of it, 56 % of its surface, keeps the page its
painter had made for it, at its old grain. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/cthulhu.py`): “the green, sticky spawn of the stars”, “its gelatinous green immensity” (The Call of Cthulhu): it came grey, and dull.
The generator's two tones stay two, a paler green on belly and face and a darker on the hide, and the broken lights on them are let up. What the sea has grown
on him is none of his hide: olive moss on shoulders and forearms and bone-pale barnacles (his sheet), these a little lighter: broken lights on the dark of
him; and the “prodigious claws” are horn from root to tip.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

**What keeps the old page.** More than half of his surface is not the generator's: the wings, the feelers, the weed, the eyes with their lids and the flaps he
bursts into. It is not painted anew, as is said above of every such surface: it keeps the page he was built with, at its old grain, so these parts are coarser
than his hide (`wear_kept.py`, `KEPT` in `cthulhu_wear.py`). His painter cannot be run again, for his wings are read off a picture (`w1`) that is not kept with
the repository. Whoever wants them finer must first bring that picture back: its node and its generation stand in "How the body was made".

That page had his hide grey. What of it is his hide (the lids, the outside of the flaps, the feelers where they leave his face, the flesh close about each eye)
is turned as green as the picture is (`greened` in `mends/cthulhu.py`). The weed, the wings and the feelers' lower ends keep their colours (`MATCHED`). On the
picture itself the slits the generator had painted for eyes are taken out, and it is darker about each place, for his six eyes are balls set in there.
