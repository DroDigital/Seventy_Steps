# 77. Shub-Niggurath

[Phase 20 attack review](../CREATURE_REVIEWS.md#77-shub-niggurath) · `shub_niggurath` · horror · built (Phase 20b, 2026-12-24)

She is in no tale but as a name that is cried. [The Whisperer in
Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx) has it whole: “Iä! Shub-Niggurath! The Black Goat
of the Woods with a Thousand Young!” [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) gives her a
shrine, “the All-Mother and wife of the Not-to-Be-Named One”, and says that she was “a kind of sophisticated Astarte”;
[Out of the Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx) a “copper temple of the Goat with a
Thousand Young” and gods “friendly to man”. No tale says what she looks like. Lovecraft says it once, in a letter to
Willis Conover: an “evil cloud-like entity”, and “Yog-Sothoth’s wife is the hellish cloud-like entity Shub-Niggurath, in
whose honor nameless cults hold the rite of the Goat with a Thousand Young” (quoted with its source in Wikipedia’s
[Shub-Niggurath](https://en.wikipedia.org/wiki/Shub-Niggurath)).

The rite itself is shown in [The Thing on the Doorstep](https://www.hplovecraft.com/writings/texts/fiction/td.aspx), in
a pit in the Maine woods: “The shape rose up from the altar, and there were 500 that howled. . . . The Hooded Thing
bleated”. So there is a cloud, a goat, an altar, a bleating, a mother, and a great many young.

| The tale says | The sprite says | The model does |
|---|---|---|
| “cloud-like entity” (letter) | A brown cauliflower mass. Frames 2474, 2490, 2486, 2478–2481, 2565. | **A cloud first.** A black boiling mass with weight in it, thunderhead above, wet flesh where it comes near the ground, and no line where one becomes the other. |
| “The Black Goat” | Root-like legs, no goat | Cloven legs come down out of the cloud, never the same number twice. Two horns are in its outline from far away and are only cloud from near. |
| “of the Woods” | Root and bark | Keep. What hangs from her is like root, and the grove’s roots are hers. |
| “with a Thousand Young” | None; they are summoned | They are seen in her, turning over under the skin of the cloud, before one is let down. |
| “bleated” | Three toothed mouths | Goats’ mouths, soft and long-lipped, in the wrong places. They bleat, and they are not in time with each other. |
| “the All-Mother” | None | The heavy hanging underside of the mass, dark and full. Nothing human in it. |

## Body, contact and motion

**H / R / aim** 18.000 / 9.000 / 6.000 m, `k` 9.474 (√k 3.078). 7,650 HP, 3,000 poise, damage 22, speed 1.2, aura 9,
sanity damage 20; a mound with black gore. While a root of hers stands she takes a fifth, and each root bears a
`thousand_young` (`signatures/`). About 200 bones: eight legs of five, four ropes of twelve, seven mouths, twenty lobes
of the mass, two horns.

**The form’s machinery carries the cloud** (the brief, §4): solid parts from Tripo under it, and over them slow banks of
black vapour in the game’s own shader that thicken upward until there is nothing solid behind them. The legs are quite
solid. She moves as weather does: the top leans first, the middle rolls after it, and the legs are found under her when
she has already arrived. Connect `hoof_1`, `ropes`, `mouths`, `womb`, `belly` and `horns` to the blows in §77.

- **Solid to the ground.** Legs named `shin` or `foot` would give her a stance and let the investigator walk in under
  her (`systems/stance`). The cloud comes down between them, so name them `leg_*` and `hoof_*` and keep the 9 m closed.
- **She has no front.** Mouths and legs are all round. The note says that no one has seen her from the front, and
  walking round her must bear it out: from every side it is her side.
- One comes in under three root arches; she stands behind the altar then, and is the sky of it.
- Reachable: lobes and hanging roots come down to 1 m along the whole rim.

A killing blow bleeds black and thick, as today (`gore.ts` ‘black’), and it steams.

**How she is heard:** the whale and the slime stay, low and slow, for the mass. The troll goes. New: bleating, one
goat’s, near, quite ordinary; then others, further in; hooves on wet leaf; and her young under the skin. Her two
recorded lines do not change.

Current note ends: “The cry of the cloven, the cry of the forest; she gives; she devours; she has not been seen from the
front.” It says nothing false. Proposed all the same, for it can say what she is: “Shub-Niggurath, the Black Goat of the
Woods with a Thousand Young, whose name is cried at every rite and whose shape no one has set down. A cloud, one letter
says. It bleats.”

## Shots and phases

- `cutscenesBoss.ts` keeps its 3.4 and 2.8 s and its caption. The altar is empty and the closed cave behind it is black.
  At 0.2 a gust comes out of it that is a breath. At 1.0 “The forest is breathing.” The dark over the trees leans. At
  2.4 the whale and the ash, and the first cloven leg comes down beside the altar out of what we took for the sky. Named
  at 3.6.
- **At 50% the cloud comes down** (darkness). The mass above sinks and spreads until the crowns of the grove are in it.
  The mouths that were high are at the height of a face. One after another they stop bleating, and in the quiet the
  thousand turn over all at once. Then the first drops. Three seconds. She lets down what is ready and nothing is torn:
  black water, no blood.
- **The fall** stays: gust, whale and ash, motes, and she comes apart into her thousand young, which go off among the
  trees (`bossDeathsDeep.ts`). It is the one thing the name promises. Keep the epitaph.

## Invented, fitting

Nearly all of her, and the brief allows it where a tale gives nothing. The letter’s cloud and the name’s goat are his;
that the one has the parts of the other coming out of it is ours, and many painters’. The roots are the arena’s. The
hanging womb is the game’s own (`shub_womb`), kept dark and without likeness.

## Page and paint

(Her pictures and her triangles now: the last section.) Black with brown in it, as wet bark and burnt hair have; the hooves
like old horn, split; the lips grey. The hair is matted and goes off into vapour at its ends. Wet sheen low down, none
above. No eyes that shine: the sprite’s eight are taken out, and the bestiary’s `eyes: 8` with them.

## Reference synthesis (2026-12-23)

Looked for on two sites with six queries: 605 results, 457 kept to look through. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| Neriak | [Shub-Niggurath](https://www.deviantart.com/neriak/art/Shub-Niggurath-861839091) | a black ball of cloud and ropes over a field, in a red sky. The letter, painted |
| Satibalzane | [Shub-Niggurath](https://www.deviantart.com/satibalzane/art/Shub-Niggurath-720914696) | a storm that has a mouth, and another inside it |
| Kirati Sattayaphisut | [Shub-Nigurath](https://www.artstation.com/artwork/mD3vDv) | ropes and mouths on thick hoofed legs, a young one beside. This is the lower half |
| Acidea | [Shub-Niggurath](https://www.deviantart.com/acidea/art/Shub-Niggurath-482921264) | a black knot on goat’s legs, and what still reads of black on black |
| Loïc Muzy | [Shub-Niggurath and dark young](https://www.artstation.com/artwork/DxNYzy) | a horned tree with a heavy hanging cluster under it, a man for scale |
| Paul Ferry | [Shub Niggurath](https://www.artstation.com/artwork/28LlLY) | a sculpture: the same hanging cluster, in the round |
| BorjaPindado | [Shub Niggurath](https://www.deviantart.com/borjapindado/art/Shub-Niggurath-456740403) | a tower over the hills with lit mouths all the way up and no head |
| Oleg Vdovenko | [shub-niggurath concept](https://www.artstation.com/artwork/OoO5J) | a wet mass hanging low over lit ground, seen from hiding |
| Jason Engle | [Shub-Niggurath](https://www.deviantart.com/jasonengle/art/Shub-Niggurath-820809801) | standing over a forest in mist, a goat’s skull in a crown of ropes |
| Stephen Somers | [Shub Niggurath](https://www.artstation.com/artwork/04Gd8) | the pale swollen mother with her young about her, lightning above |
| Miguel Lacasta | [Shub-Niggurath](https://www.artstation.com/artwork/6b2X45) | black fur among bare trees, little cloven feet under it |
| Manzanedo | [Shub-Niggurath](https://www.deviantart.com/manzanedo/art/Shub-Niggurath-368052932) | mouths at the ends of limbs; wet black hide |
| Darya Abdulina | [Call of Myth: Shub-Niggurath](https://www.artstation.com/artwork/Z5EyeG) | the rite: fires in a wood, and she over them |
| Patrick Masson | [The Black Goat](https://www.artstation.com/artwork/RANYe) | a sculpture of a horned man; how goat’s legs bear a great weight |

**What they share, read against the tale:**

- **Goat below, storm above** (Neriak, Satibalzane, Kirati Sattayaphisut, Acidea). The nearer the ground, the more there
  is of an animal.
- **Mouths where there is no face** (BorjaPindado, Kirati Sattayaphisut, Satibalzane). They are fanged. A goat’s are
  not, and are worse.
- **Something heavy hangs under her** (Loïc Muzy, Paul Ferry): a mother, without a likeness of one.
- **A horned head on a body** is common (Darya Abdulina, Patrick Masson, Jason Engle). The letter has no body to put it
  on, and the “sophisticated Astarte” is a people’s idea of her; left out.
- **What makes it frightening.** You came to look for an animal in a wood, and the wood’s dark was the animal.

Draft Tripo prompt for Shub-Niggurath (nothing was generated until the author had decided)

> A colossal black cloud-like living mass, seen whole from the front, low and very wide: a boiling thunderhead shape
> made of wet matted black hair and dark flesh in heavy rounded lobes, sagging in the middle to a great dark hanging
> belly. Eight thick crooked goat legs with split cloven hooves come down out of its underside all round, uneven, spread
> apart. Four long root-like ropes hang from it. Several long soft goat mouths, closed or half open, set at random in
> the lobes, without fangs. Two broad curved horn shapes rise from the top, half lost in the mass. Brown-black, old,
> fertile, horrible, realistic. No head, no eyes, no face, no human parts, no trees, no glow, no base.
>
> Parts: one cloven goat leg, long, thick and crooked; one root-like rope with hair at its end; one goat’s mouth, half
> open.

## Tripo

Eight generations, and one more that was refused at the door and made nothing (`s20-shub-mass-a1-20261224`, stopped by Tripo AI’s
moderation; reworded as `a2`). All are settled. Text to model, family `hd`, `v3.5-20261108`, textured, none rigged. Each prompt was sent
exactly as it stands here.

**`s20-shub-mass-a3-20261224`**, **kept, the cloud**. Task `01a2a592-a407-7791-b581-0a7b09b5933b`, model `01a2a595-74c9-72b4-9b6b-f27726eb31a7`, GLB export `01a2a596-5f51-7293-ac93-22c5e2ac327c`.

> ONE COLOSSAL BLACK STORM CLOUD MADE OF MATTED GOAT HAIR, a single isolated mass, as wide as it is tall, seen whole. The top is a boiling thunderhead: many big heavy rounded billowing lobes of different sizes piled on each other like a cumulonimbus cloud. Every lobe on every side, front, back, left, right and top, is covered in the same long wet matted black hair in thick clotted curling locks, with deep black folds between the lobes. The underside sags in the middle into one huge heavy rounded hanging lobe, and all round the whole lower rim hang ragged curtains of long clotted hair and torn root-like strands down to the ground. Every side is the same, no front and no back. Brown-black like rain-soaked bark and burnt hair, ancient, menacing. Realistic, dark fantasy. No base.

Negative: horns, horn, antlers, tusks, bald patch, smooth skin, rock, grey stone, legs, feet, hooves, arms, hands, head, animal head, face, eyes, eye sockets, mouth, teeth, tongue, nose, ears, human, sheep, buffalo, bear, tail, wings, tentacles, suckers, tree, trunk, branches, leaves, moss, mushroom, smoke trail, white cloud, glow, lightning, red, skull, bone, stone base, pedestal, stand, ground, water, cartoon, cute, toy, plush, hat, wig

**`s20-shub-leg-a2-20261224`**, **kept, the legs**, laid eight times. Task `01a2a591-dc53-7e7a-a406-2bc7e0beeeeb`, model `01a2a593-7c54-78ad-a145-2b5c20190d13`, GLB export `01a2a594-6e1c-74fd-9607-bb536507dae9`.

> A single hind leg of a black goat, standing upright, cut off flat at the top of the thigh, seen from the side: the long thick thigh, the hock bent sharply backward, the straight bony shank, the pastern, and at the bottom ONE cloven goat hoof, a hard dark horn hoof split up the middle into two pointed halves, cracked and old. Tall and slender like a real goat's leg but thicker and more gnarled. Long wet matted black-brown goat hair hangs over the thigh and down the shank to the hoof. Realistic, dark fantasy. No base.

Negative: paw, claws, nails, toes, bird foot, dinosaur, lion, bear, elephant, dog, human foot, second leg, two legs, whole goat, body, belly, head, tail, horse hoof, round hoof, boot, shoe, trousers, tentacle, tentacles, worms, roots, metal, armour, horseshoe, eyes, mouth, teeth, glow, blood, gore, bone, skeleton, meat, white fur, stone base, pedestal, stand, ground, grass, cartoon, cute, toy, plush, statue

**`s20-shub-rope-a2-20261224`**, **kept, the ropes and the hanging roots**. Task `01a2a591-4701-7898-a641-e2e5b8a1e2a7`, model `01a2a592-4e79-73f9-bf1b-394a0a2d9aad`, GLB export `01a2a593-15a9-7009-aecf-80e4d981a42f`.

> One single very long thin hanging tree root, on its own, a single isolated part, perfectly straight and vertical, twenty times as long as it is wide: several dark wet black roots and strands of matted black goat hair twisted round each other all the way down, brown-black like rain-soaked bark, knotted, gnarled, slowly thinner from the top to the bottom, with small torn rootlets along it, and at the lower end it frays into a short ragged tip of clotted wet black hair. Old, heavy, wet, alive. Realistic, dark fantasy. No base.

Negative: broom, brush, handle, mop, tassel, ferrule, metal, ring, collar, hook, cable, wire, chain, whip, tentacle, suckers, snake, head, eyes, mouth, teeth, hand, claw, curled, coiled, bent, leaves, whole tree, tree trunk, bonsai, short, thick, wide, straw, yellow, clean, glow, blood, red, stone base, pedestal, stand, ground, cartoon, cute, toy

**`s20-shub-horn-a1-20261224`**, **kept, the horns**, laid twice. Task `01a2a591-4a7f-7d16-9769-848b0cfe9901`, model `01a2a594-0c08-73a7-bf88-ec6d3a03bb51`, GLB export `01a2a595-8a3e-71ba-b17b-6c9329ca8218`.

> One single huge curl of black storm cloud and long matted black goat hair, on its own, a single isolated part: a thick heavy billowing plume that rises from a broad base, bends outward in one great arc like the curved horn of a goat, and thins to a ragged wispy point of torn hair. It is made only of clotted locks of black hair and rounded billows, nothing hard. Brown-black like burnt hair and rain-soaked bark. Ancient, menacing. Realistic, dark fantasy. No base.

Negative: real horn, bone, ivory, keratin, ridges, tusk, claw, beige, pale, white, brown horn, two horns, head, skull, goat, animal, face, eyes, mouth, teeth, tentacle, suckers, tail, wig, wave of water, fire, glow, lightning, red, stone base, pedestal, stand, ground, cartoon, cute, toy, plush

**`s20-shub-mouth-a1-20261224`**, **kept, the mouths**, laid seven times: a whole head came, and only its muzzle was cut out. Task `01a2a58e-5f86-7986-97f2-07da3f59c179`, model `01a2a591-b189-702b-8e56-591b9083651b`, GLB export `01a2a593-6c5c-7ba6-aeb9-5acf24f128c7`.

> Only the muzzle tip of an old black goat, a single isolated part cut off flat behind the lips, seen from the front: long soft loose hanging grey lips, the upper lip split in the middle, half open as if bleating, a dark wet deep empty throat inside, a row of small flat worn blunt goat teeth only along the lower gum, a grey tongue lying low. Round the lips short coarse wet black hair, and a clotted beard of long black hair under the chin. Old, sad, wet, wrong. Realistic, dark fantasy. Nothing above the mouth, nothing behind it, no base.

Negative: eyes, eye sockets, ears, horns, whole head, whole goat, body, neck, legs, fangs, sharp teeth, canine, dog, wolf, bear, horse, cow, human lips, human mouth, red lips, long tongue sticking out, tentacle, collar, bell, glow, blood, gore, skull, bone, stone base, pedestal, stand, wall plaque, trophy mount, cartoon, cute, toy, plush

**`s20-shub-mass-a2-20261224`**, set aside: four real horns of bone, and one side bald. Task `01a2a58e-2bd0-74d7-b286-b3b592275fc4`, model `01a2a590-953d-79c9-9cc6-4086e7f4e31e`, GLB export `01a2a591-21c7-7641-bbdb-434f6a2989bb`.

> ONE COLOSSAL BLACK STORM CLOUD THAT IS A LIVING CREATURE, a single isolated mass, as wide as it is tall, seen whole. The top is a boiling thunderhead: many big heavy rounded billowing lobes piled on each other like a cumulonimbus cloud, but every lobe is covered in long matted black goat hair in thick clotted locks that all hang downward. Out of the top two broad blunt lobes rise and curl outward and back like the two great curved horns of a goat, made of the same hair and cloud, half lost in the mass. The underside sags in the middle into one huge heavy rounded lobe of dark cloud, like the low hanging base of a thunderstorm, and all round its lower rim hang ragged curtains of clotted hair and root-like strands. No front and no back: every side is the same. Brown-black like rain-soaked bark and burnt hair, ancient, menacing. Realistic, dark fantasy. No base.

Negative: legs, feet, hooves, arms, hands, head, goat head, animal head, face, eyes, eye sockets, mouth, teeth, tongue, nose, ears, human, sheep, buffalo, bear, tail, wings, tentacles, suckers, tree, trunk, branches, leaves, moss, mushroom, rock, stone, smoke trail, white cloud, glow, lightning, red, skull, bone, stone base, pedestal, stand, ground, water, cartoon, cute, toy, plush, hat, wig

**`s20-shub-leg-a1-20261224`**, set aside: a clawed paw, and a second leg. Task `01a2a58d-d2e4-75bc-803d-eb54a09ccfba`, model `01a2a591-1b73-7c5f-997b-2f073b83cb9c`, GLB export `01a2a591-a31d-7d2a-9308-1fc80a563d60`.

> One single hind leg of a colossal black goat, on its own, a single isolated part, standing upright: long, very thick and crooked, a massive shaggy thigh at the top cut off flat, a knee bent forward, a sharp hock bent backward, a thick knotted shank, and at the bottom ONE BIG SPLIT CLOVEN GOAT HOOF of two separate pointed toes spread apart, like old cracked horn, with two small dew claws behind. Long wet matted brown-black hair hangs in clotted locks over the thigh and the shank and down over the top of the hoof; the skin between is dark and wet like bark. Old, heavy, gnarled, horrible. Realistic, cosmic horror. No body, no base.

Negative: whole goat, animal body, head, second leg, two legs, four legs, human leg, foot, toes, claws, horse hoof, single round hoof, paw, tail, arm, hand, boot, shoe, trousers, tentacle, metal, armour, horseshoe, eyes, mouth, teeth, glow, blood, gore, bone, skeleton, cut meat, white fur, stone base, pedestal, stand, ground, grass, cartoon, cute, toy, plush, statue

**`s20-shub-rope-a1-20261224`**, set aside: a broom. Task `01a2a58e-5c3a-7993-8420-aea553bf73c0`, model `01a2a590-4a89-7d64-b206-28ec1a240eee`, GLB export `01a2a591-3369-77ec-b20b-9c2d093ed695`.

> One single long thick living root-like rope of a colossal black monster, on its own, a single isolated part, hanging perfectly straight down: a twisted cord of several dark wet roots and matted hair wound tightly round each other like an old ship's hawser, brown-black like rain-soaked bark, knotted and gnarled, thick at the top and slowly thinner downward, ending in one long hanging tassel of clotted wet black goat hair. The top cut off flat. Heavy, old, wet. Realistic, dark fantasy. No body, no base.

Negative: tentacle, suckers, octopus, snake, head, eyes, mouth, teeth, hand, claw, curled, coiled, bent, branches, leaves, tree, whole tree, broom, brush handle, metal, ring, hook, chain, knot of rope at top, straw, yellow, clean rope, glow, blood, red, stone base, pedestal, stand, ground, cartoon, cute, toy

## Built (Phase 20b, 2026-12-24)

Built and drawn under `?models` and `?spawn=shub_niggurath`: 29,996 / 13,946 / 5,034 triangles, one page of 2048 px at 37
texels to the metre, 209 bones, 40 clips, 9.9 MB (triangles, pictures and file now: the last section). Every piece of her is Tripo’s and was made alone, none rigged: the
storm of hair, one leg laid eight times, one root laid as four ropes and twelve hanging roots, one horn laid twice and one
goat’s muzzle laid seven times. They are joined, weighted, painted and moved in this repository
(`tools/creatures/creatures/shub_niggurath*.py`).

- **Her colours are the ones Tripo made her with** (2026-12-24): hair, horn and lip each their own, the light Tripo painted into them left
  in, its highlights with it. They were made a plain grey-black, which the game’s moon turns blue; so the middle of each piece leans to a burnt brown, and what
  differs in it differs still. Laid over: the dark of her folds and underside, and of the throats. (Since 2026-12-28 nothing is laid over: the last section.)
  She takes a fifth of her realm’s colour (`MODEL_TONE_SHARE`) and stays black-brown by moon and by lantern; and in the deep of her wood’s
  night she takes more of its sky and moon (`NIGHT_READ`), for no lantern reaches past her knees and she stood there a black lump.
- **She has no front.** Eight cloven legs stand round her, seven mouths look every way, and her horns are weather. She turns
  by stepping.
- **She boils.** What swells low in her goes up through her, lobe after lobe, and black vapour stands off her tops and
  thickens when she draws breath (`_weather.py`, `_veil.py`).
- **The ropes** gather to one side, and go round before her in the forty-two frames in which the blow does, where the blow
  is, outside of her legs; their first metres are lost in her hair (`_pose.rope`).
- **Her young** turn over under the hide of her belly; one after another they go down through her when she calls them.
- **From half her life** (`phase`) all her mouths shut, she sinks, and the womb is let down. Every clip of that half is her
  own, lower and wider (`@1`), and she bleats, sends out her young and drops the womb.
- **Her words** come out of one mouth and then another, opened by the voice’s own loudness (`speak`).
- **She falls** legs first; the cloud comes down over them, and the vapour lies on the heap.

She is solid to her rim (`SOLID`, `tests/hurtShapes.test.ts`): between her hoofs and roots there is a hand’s breadth at the
most, so a blade that reaches her finds her. Guard break and parried borrow the stagger. Her blows are in
`src/data/bossMovesLast.ts`; her power is not changed.

Looked at in the running game: in her own wood, standing; and in the arena, by moon and by lantern, from every side, the arrival, the ropes, the
hoof, the stampede, the birth, the musk, the roots, the change and the fall. **Not judged:** how she sounds (nine new
recordings, chosen by their lengths and levels, not by ear), her blows as a person fights them, her cost on a real GPU, and
her balance row, which `npm run audit` rewrites once after the list.

![In the Black Wood](shub_niggurath_game.png)
![Her ropes going round, by moon in the arena](shub_niggurath_ropes.png)

## Its weight and its sounds (2026-12-24)

Of its 17 blows (each phase's taken apart), 12 were quicker than a body of 18 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `shub_roots`
lands on frame 68 (was 32), `shub_young` lands on frame 68 (was 40), `shub_womb_burst` lands on frame 37 (was 20).

Heard: the young within her bleating, the drag of her roots and ropes, the creak of black wood, the stamp and the gallop, the
water she stands in.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`shub_niggurath`, 2048 px a side), on one sheet of 4096 × 3400: 48
texels to the metre where the baked page had 50. The pieces laid on it many times, and the triangles that no cut could put right, 72 % of its surface, wear a
picture sampled anew from the originals' own colours (`shub_niggurath_laid.jpg`). Cut along the picture's islands, its three levels have 66,586 / 47,213 /
15,834 triangles (they had 29,996 / 13,946 / 5,034); shape, bones, clips and hurt shapes are as they were. The file is 9,073 kB (was 9,063). Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/shub_niggurath.py`): Wet: the gleams on it are the brightest she
has, and white, for a wet light takes no colour from what is under it: by the moon they are all that is seen of the rope that hangs before her.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Her five originals, the mass, the leg, the horn, the rope and the mouth, had been brought in facing the wrong way (`originals.py` has the right one now,
`-y`). The colours could not be found again where they were looked for, and most of her had been painted by code. Turned, she wears them: nothing on her body
is painted any more, and her painter makes only the page of her vapour (`veils`). The darkness in her folds, under her and in her throats is the generator's.

All five are mended, not the rope alone. The generator took black at its word, and by the moon she was a hole in the sky; no lantern reaches past her knees,
so what her hair is like has to be in the picture. The light painted on it is made stronger, its folds stay black, and the grey, the olive and the blue the
five came in go part of the way to one burnt brown. The horns are laid anew like the legs, the ropes and the mouths: cut along the islands of their picture
they alone took more than a third of all her triangles. The mass is the one piece that is cut.
