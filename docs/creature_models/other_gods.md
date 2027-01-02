# 76. The Other Gods

[Phase 20 attack review](../CREATURE_REVIEWS.md#76-the-other-gods) · `other_gods` · horror · built (Phase 20a, 2026-12-24)

In [The Other Gods](https://www.hplovecraft.com/writings/texts/fiction/og.aspx) nobody sees them. Barzai the Wise climbs
Hatheg-Kla to look on the gods of earth, and those he hears dancing are not the gods of earth. Atal, below him, learns
it from the cry alone: “The other gods! The other gods! The gods of the outer hells that guard the feeble gods of
earth!” There is a “loathsome laughing” in the dark, “an eclipse foretold in no books of men or of earth’s gods”, slopes
that “shoot up endlessly into the black heavens”, and then “Merciful gods of earth, I am falling into the sky!” What is
left is “a curious and Cyclopean symbol fifty cubits wide, as if the rock had been riven by some titanic chisel”.

What they are is said in two other places. [The Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx)
has them at Azathoth’s flutes and drums, “to which detestable pounding and piping dance slowly, awkwardly, and absurdly
the gigantic ultimate gods, the blind, voiceless, tenebrous, mindless Other Gods whose soul and messenger is the
crawling chaos Nyarlathotep”, and says that they “have grunted as they rolled and tumbled mindlessly”.
[Nyarlathotep](https://www.hplovecraft.com/writings/texts/fiction/n.aspx) calls them “gargoyles”. Their young, “the
nameless larvae of the Other Gods”, are “shapeless black things” that “lurk and caper and flounder”, “feeling about with
slimy paws”, “and like them are blind and without mind”. Falling through the same dark Carter meets “sightless feelers”
and “slimy snouts”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “tenebrous” | Pink-grey, wet sinew. Frames 2396, 2409, 2405, 2401, 2402, 2403. | **Nearly black.** It is made out by its wet edge against the sky. The pink-grey stays only in the soles, the palms and the inside of the snout. |
| “blind” | No eyes, but a red open middle like one | No eyes and no sockets. It turns to a sound a moment late, and turns too far. |
| “gigantic” | 5.4 m, on two swollen feet | Keep both. The feet are too large and the legs too short: that is why the dance is awkward. |
| “slimy paws” (the larvae) | Four hooked tentacles | Four long arms that end in blunt wet paws, never quite the same length. |
| “sightless feelers”, “slimy snouts” | A crown of feelers | Keep the crown. Under it a blunt snout without a mouth. |
| “voiceless” | A red hollow | No mouth. What is heard is their weight, and the flutes. |
| “dance slowly, awkwardly, and absurdly” | None | **It never stops dancing.** Every blow is a step of it. |
| “gods”, always many | One | One is fought. From 50% the others of the dance are seen in the dark (decision 3). |

## Body, contact and motion

**H / R / aim** 5.400 / 1.320 / 3.240 m, `k` 2.842 (√k 1.686). 3,700 HP (4,600 proposed), 800 poise, damage 60, speed
2.6, aura 7, sanity damage 16. Gore `none`. About 90 bones: two legs of four each with a broad foot, a trunk of six that
bends the wrong way at one joint, four arms of six with a paw, a snout, twelve feelers of three.

It is too heavy for its legs and it does not know it. The weight goes over one foot, the trunk comes after it a beat
late, the arms last, and the head goes round once more when all the rest has stopped. The time is the flutes’, which are
not its own, and it is always a little behind. Seen alone, in silence, it would be funny. That is the tale’s “absurdly”,
and it has to be in the clips. Connect `paw_r`, `paw_l`, `paw_rr`, `paw_ll`, `foot_r`, `foot_l`, `trunk` and `snout` to
the blows in §76.

- **One step, one blow.** The two paws are one step, the two feet the next. Nothing begins from a stand.
- **The size must show.** At 5.4 m a blow needs 38 frames before it lands (docs/BOSS_WEIGHT.md). Today the first paw has
  33.
- **Reachable all round**: the feet fill the 1.32 m, and an arm hanging at rest comes down to 1.2 m.
- **No footholds for a walk beneath.** The legs are short and close; the body stays solid.
- It must read against the black sky of the summit: a cold rim from the eclipse, never a glow from inside.

A killing blow leaves no blood. It leaves a wet print of a paw, too large.

**How they are heard:** they are voiceless. Take the choral, the wail and the shriek off them. The feet are heard, the
slap and drag of the paws, a breath through a snout with no throat behind it, and far off, out of time, the flutes. One
shriek is kept, and it is not theirs: Barzai’s, a man’s, going upward (`othergods_scream`).

Current note: “The Other Gods, who guard the gods of Earth on Kadath. They are above all gods; they are not at all
gods.” They guard them, and the tale calls them gods throughout. New note: “The blind, voiceless, mindless gods of the
outer hells, who guard the feeble gods of earth. They dance, and it is not to any music of their own. Barzai the Wise
went up to look.”

## Shots and phases

- `cutscenesDeep.ts` keeps its 3.2 / 2.8 / 2.4 s and its captions. At 0.1 the cloud on Hatheg-Kla dances, and a part of
  the cloud is a leg. At 1.8 the thunder, the runes in the floor, and it stands in the riven symbol, one foot lifted. At
  3.4 the pipes, “out of time”, and it puts the foot down late. Named at 5.7.
- **At 50% the eclipse is whole.** The dance stops on a lifted foot. The rim of light goes round the summit and closes,
  and on every side, out beyond the crags where nothing can stand, the tops of others can be seen that have stopped on
  the same foot. Then all of them step together. Two seconds and a half; nothing wounds it: no blood.
- Those others are **shapes of the dark, not bodies**: drawn in the sky’s own shader, no collision, no blow, twice as
  tall as this one, never lit. They keep the time from then on. When a tremor comes, they have stamped too.
- **The fall** (`bossDeathsDeep.ts`) stays: the shadow sweeps across, the thunder, and the moon comes back. It rolls
  over its own feet, once, and does not get up because it is no longer there. Keep the epitaph.

## Invented, fitting

No tale draws one of them. The paws, the feelers and the snouts are the larvae’s and the void’s, which Lovecraft says
are like them; that the grown gods keep them is ours. So are the two legs (it dances, so it stands), the number of arms,
which is the sprite’s, and the 5.4 m. That the eclipse shows the others is ours; that they are many is his.

## Page and paint

One 1024 px page and 17,000 / 8,200 / 3,500 triangles. Hide like a wet slug’s, near black with a little violet in it,
folded at the joints; the soles and palms a dead pink-grey, worn smooth; grit of the summit pressed into the feet. No
light of its own, no eyes, no teeth, no red. (The plan. The colours hold; the grit was never laid on; the picture and the
triangles of today are in the last section.)

## Reference synthesis (2026-12-23)

Looked for on DeviantArt and ArtStation with eleven queries, and eleven more for the court they dance in: 513 results.
Clear pictures of them, of their larvae or of the dance were kept in the scratchpad, never committed. The ones that
settled the design:

| artist | picture | what it shows |
|---|---|---|
| Clone-Artist | [The Court of Azathoth](https://www.deviantart.com/clone-artist/art/The-Court-of-Azathoth-174134079) | “Lesser Other Gods”: a crowd of leaning trunk-like giants, so close that they are one wall. This is what 50% shows |
| HarlequinBlood | [In The Court of Azathoth](https://www.deviantart.com/harlequinblood/art/In-The-Court-of-Azathoth-350289983) | an upright body on one foot, the other leg thrown up over its head, too many little hands: this is the dance |
| GutsnGore13 | [Dance of the Three Deities](https://www.deviantart.com/gutsngore13/art/Dance-of-the-Three-Deities-904576351) | three dancers and the moon going out behind them |
| Le-caide | [larva of the other gods](https://www.deviantart.com/le-caide/art/larva-of-the-other-gods-706850915) | long jointed limbs with small paws; the head only a lump |
| KingsOfEvilArt | [Lovecraft - Nameless Larva of an Other God](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Nameless-Larva-of-an-Other-God-395540894) | a larva without eyes, all feelers, sprawling |
| KingsOfEvilArt | [Lovecraft - Other Gods](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Other-Gods-594036102) | two of them, and no two alike |
| Brainwronged | [Larvae of the outer gods](https://www.deviantart.com/brainwronged/art/Larvae-of-the-outer-gods-186361155) | a closed husk hanging in space |
| MaestroMorte | [The Other Gods](https://www.deviantart.com/maestromorte/art/The-Other-Gods-864150140) | the climber on the peak, very small, and the whole black sky open over him |
| Phantasm-D-Lagosa | [The Other Gods WIP2](https://www.deviantart.com/phantasm-d-lagosa/art/The-Other-Gods-WIP2-133151895) | a man on a ledge under a pale moon; the dark round it is all bodies |
| TheVaultsofMcTavish | [Necronomicon Page 143](https://www.deviantart.com/thevaultsofmctavish/art/Necronomicon-Page-143-438370043) | a blunt head with no eyes at all: how much is lost when they are |
| jackrezz | [Random Outer God I](https://www.deviantart.com/jackrezz/art/Random-Outer-God-I-404192116) | a body of swollen lumps nothing could stand up on |
| jsantiagogutierrez | [Court Of Azathoth](https://www.deviantart.com/jsantiagogutierrez/art/Court-Of-Azathoth-896404246) | a courtier all folds and tubes |
| hubertspala | [Cajoler of Azathoth](https://www.deviantart.com/hubertspala/art/INKTOBER-13---Cajoler-of-Azathoth-640468719) | a courtier in ink, bent, dripping |

**What they share, read against the tale:**

- **They lean, and they are crowded** (Clone-Artist, HarlequinBlood, GutsnGore13). None stands straight. A god that
  floats is not this one; a god that treads is.
- **A lump for a head** (Le-caide, KingsOfEvilArt’s larva). Many of the others have one great eye or a mouth full of
  teeth. The tale’s are “blind” and “voiceless”; left out.
- **A very small man under them** (MaestroMorte, Phantasm-D-Lagosa). The sky is not behind them. It is made of them.
- **What makes it frightening.** It is dancing, badly, and it has not noticed you. Then it steps your way because the
  dance does.

Draft Tripo prompt for the Other Gods (nothing was generated until the author had decided)

> A gigantic blind mindless dancing god, seen whole from the front, standing: a heavy sagging trunk on two very short
> thick legs with enormous swollen flat feet, four long heavy arms of slightly different lengths hanging clear of the
> body and ending in blunt wet paws without claws, a small lowered head that is only a blunt snout under a crown of
> thick short feelers. No eyes, no eye sockets, no mouth, no teeth. Near-black wet slug-like hide in deep folds, pale
> dead pink-grey only on the palms and soles. Clumsy, enormous, absurd and horrible, realistic. Neutral stance, feet
> apart, arms away from the sides. No horns, no wings, no tentacles, no clothes, no glow, no base.

## Tripo

Nine generations, all settled, none left to spend: text to model, family `hd`, `v3.5-20261108`, textured, none rigged. Each
prompt was sent exactly as it stands here.

**`s20-othergods-a5-20261223`**, **kept, the body**. Task `01a2a4e7-777d-76c4-9c17-1780fa5bed11`, model `01a2a4e9-65fe-7910-b129-2543b087fd92`, GLB export `01a2a4ea-03c8-727e-88b7-c36204f20b9f`.

> ONE GIGANTIC UPRIGHT BLACK SLUG, seen whole, standing on its swollen hind end. The lower two thirds is a huge bloated sagging sack of slug flesh, as wide as two thirds of its height, drooping in deep, melted, overlapping folds almost down to the ground. Above that the slug narrows into one very thick smooth neck that curls FORWARD AND DOWN over the sack like a breaking wave, and ends there in the plain blunt rounded end of a slug: thick, closed, smooth, blank, like the end of a thumb, with nothing on it at all. Beneath the sack the flesh rests on TWO SHORT THICK STUMPS set side by side, and each stump spreads into a HUGE FLAT ROUND PAD of flesh like a melted elephant's foot, its edge a row of low, soft, blunt, dead pink-grey lobes half covered by the dripping black hide. No limbs of any other kind. Near-black wet glistening hide with a little violet in it, everywhere in long soft hanging strands and folds like melted wax. Top-heavy, clumsy, enormous, absurd and horrible. Realistic, cosmic horror. No base.

Negative: arms, hands, fingers, shoulders, head, animal head, bird, vulture, elephant trunk, plague doctor, human, man, humanoid, costume, face, eyes, eye sockets, holes, nose, nostrils, beak, pointed beak, mouth, lips, teeth, tongue, ears, horns, antennae, slug eye stalks, tusks, wings, tail, claws, talons, toenails, separate toes, tentacles, suckers, long legs, thin legs, thin body, muscles, fur, hair, clothing, cloak, armour, scales, shell, glow, red, blood, skull, bone, stone base, pedestal, ground, water, cartoon, cute, toy, chibi, wood bark, roots

**`s20-othergods-arm-p1-20261223`**, **kept, the arms** (their relief and colour). Task `01a2a4dd-c0e2-7155-89a7-69193092c0f3`, model `01a2a4df-2233-772c-ad6e-666b1caf2892`, GLB export `01a2a4df-fa0b-724b-917e-1f60f3033654`.

> One single long heavy boneless arm of a gigantic slug-like monster, on its own, hanging straight down, very long and thick: a tube of wet near-black hide wrinkled across in deep soft folds like a walrus's neck, thick at the shoulder end, a little narrower in the middle and swelling again toward the wrist. It ends in ONE ENORMOUS BLUNT PAW, wider than the arm, like the forepaw of a giant mole or a seal: a thick swollen slab with five short stubby fused rounded toes that are hardly separate, no claws and no nails, and a broad bare palm of dead pale pink-grey flesh with thick soft pads. Wet, glistening, slimy. The shoulder end cut off flat. A single isolated creature part. Realistic, cosmic horror. No body, no base.

Negative: human hand, long fingers, thumb, fist, claws, talons, nails, body, head, shoulder, second arm, foot, leg, tentacle tip, suckers, muscles, bone, fur, hair, scales, glove, sleeve, bracelet, eyes, mouth, teeth, bent elbow, curled, blood, gore, glow, stone base, pedestal, stand, cartoon, cute, toy, plush

**`s20-othergods-paw-q3-20261223`**, **kept, the paws**. Task `01a2a4e6-b6da-736a-b593-73f6a061ddbd`, model `01a2a4e8-8caa-7e8d-baf5-ee2860374a29`, GLB export `01a2a4e9-40d9-7d87-9266-0da36453d30b`.

> The end of one limb of a gigantic slug-like alien monster, a single isolated part, hanging straight down: a thick short stump of near-black wet glistening hide in long melted hanging folds like dripping wax, which widens at its lower end into ONE BROAD THICK PADDLE OF FLESH, like the front flipper of a sea lion or a swollen catcher's mitt: one single undivided slab, as thick as a mattress, broader than the stump, slightly cupped, its lower rim only softly SCALLOPED into five shallow blunt bulges that are webbed and melted together all the way to their ends. The whole outer side is the same near-black wet slug hide with a little violet, dripping down over the rim. The hollow inner side of the paddle is bare, smooth, dead pale pink-grey flesh in thick soft wrinkled cushions. Slimy, heavy, boneless. Realistic, cosmic horror. The top cut off flat. No body, no base.

Negative: fingers, toes, separate toes, human hand, human foot, hand, palm lines, thumb, knuckles, fist, claws, talons, nails, fingernails, toenails, hoof, bird foot, body, head, tentacle, suckers, muscles, bone, fur, hair, scales, glove, sleeve, cloth, boot, shoe, bracelet, cuff, eyes, mouth, teeth, blood, gore, glow, stone base, pedestal, stand, cartoon, cute, toy, plush

**`s20-othergods-a1-20261223`**, set aside: a pot-bellied two-armed man with a beak. Task `01a2a4da-995b-75cd-864b-21fb02198e84`, model `01a2a4dc-9866-7613-b3d2-9ef8d9bf672a`, GLB export `01a2a4dc-ba54-7c54-9c35-42519f8bb29a`.

> A gigantic blind mindless dancing god, seen whole from the front, standing: a heavy sagging trunk on two very short thick legs with enormous swollen flat feet, four long heavy arms of slightly different lengths hanging clear of the body and ending in blunt wet paws without claws, a small lowered head that is only a blunt snout under a crown of thick short feelers. No eyes, no eye sockets, no mouth, no teeth. Near-black wet slug-like hide in deep folds, pale dead pink-grey only on the palms and soles. Clumsy, enormous, absurd and horrible, realistic. Neutral stance, feet apart, arms away from the sides. No horns, no wings, no tentacles, no clothes, no glow, no base.

Negative: eyes, eye sockets, mouth, teeth, fangs, tongue, face, human, humanoid head, nose, ears, horns, antlers, wings, tail, claws, talons, nails, tentacles, suckers, fur, hair, clothing, armour, weapon, glow, red, blood, skull, bone, muscular, stone base, pedestal, ground, water, cartoon, cute, toy, chibi

**`s20-othergods-a2-20261223`**, set aside: eye sockets, a man’s arms and toes. Task `01a2a4dd-bd81-7567-97a9-070a417ce921`, model `01a2a4df-26b8-7193-87da-65603989ad6c`, GLB export `01a2a4df-f881-7034-89da-2e9af0f93f6f`.

> One gigantic shapeless monster standing upright, seen whole from the front, like a huge wet sack of black slug flesh that has learned to stand. Its lower half is an enormously fat, sagging, pear-shaped belly that hangs in deep heavy overlapping folds nearly down to the ground. It stands on TWO VERY SHORT, VERY THICK legs like an elephant's, each leg as wide as it is long, set well apart, each ending in ONE ENORMOUS SWOLLEN FLAT FOOT, broad as a table, a rounded slab of flesh with only faint blunt lobes along its front edge. Upward the body narrows like a thick leaning tree trunk, without any shoulders, into one blunt rounded drooping snout, bent over forward like the front end of a giant slug: smooth, closed and blank, with no face at all. It has NO ARMS: its sides are plain folded hide. The whole skin is near-black, wet and glistening, wrinkled in deep soft folds like a slug or a walrus, with a faint violet tinge; only the edges of the soles are dead pale pink-grey. Clumsy, enormous, absurd and horrible. Realistic, cosmic horror. No base.

Negative: arms, hands, fingers, shoulders, human, man, humanoid, person in a costume, face, eyes, eye sockets, nose, beak, mouth, lips, teeth, tongue, ears, horns, antlers, tusks, elephant trunk, wings, tail, claws, talons, toenails, tentacles, suckers, long legs, thin legs, knees, muscles, fur, hair, clothing, cloak, armour, scales, glow, red, blood, skull, bone, stone base, pedestal, ground, water, cartoon, cute, toy, chibi

**`s20-othergods-a3-20261223`**, set aside: faceless, and good hide, but thin and long in the leg. Task `01a2a4e0-c12b-7ad3-9ce7-6d9801d4637a`, model `01a2a4e2-a396-707d-8782-c9cbc899a034`, GLB export `01a2a4e2-ead3-74f2-ac2a-2fbc252b2fe2`.

> A faceless alien colossus, seen whole: ONE THICK LEANING COLUMN OF SAGGING BLACK SLUG FLESH, like a melted candle or a rotten tree trunk, very wide and bulging at the bottom, narrowing upward, bent over to one side in its middle, its top end simply rounding off into the blunt drooping front end of a giant slug: smooth, closed, blank skin with no features of any kind. There are no arms and no shoulders. At the bottom the column splits into TWO STUMPS so short that the hanging belly almost touches the ground, and each stump stands on ONE HUGE ROUNDED FLAT PAD OF A FOOT, like a swollen slab, as long as half the height of the body, its front edge only faintly scalloped, without separate toes and without nails. Near-black wet glistening hide with a little violet in it, hanging everywhere in deep soft heavy overlapping folds like a walrus, dead pale pink-grey only along the lower edges of the feet. Top-heavy, off balance, clumsy, enormous, absurd and horrible. Realistic, cosmic horror. No base.

Negative: arms, hands, fingers, shoulders, elephant, mammal, animal head, human, man, humanoid, costume, face, eyes, eye sockets, holes, nose, nostrils, beak, mouth, lips, teeth, tongue, ears, horns, antennae, tusks, proboscis, wings, tail, claws, toes, toenails, tentacles, suckers, long legs, thin legs, muscles, fur, hair, clothing, cloak, armour, scales, glow, red, blood, skull, bone, stone base, pedestal, ground, water, cartoon, cute, toy, chibi, candle flame, wood bark

**`s20-othergods-a4-20261223`**, set aside: the right mass, but a beak, eye sockets, claws and two arms. Task `01a2a4e3-86b3-70e6-a9da-6d0ca3fe50c5`, model `01a2a4e5-5d40-7f06-b349-6b2931627c36`, GLB export `01a2a4e5-bc6f-7b81-b150-c1c800a5a4e2`.

> A faceless alien colossus, seen whole from the front, standing on two feet set side by side: ONE HUGE BLOATED SAGGING SACK OF BLACK SLUG FLESH, very fat and heavy at the bottom, two thirds as wide as it is tall, its enormous belly hanging down in drooping, melted, overlapping folds ALMOST TO THE GROUND, so that nothing is seen of its two legs but two very short thick stumps, and under them TWO ENORMOUS SPLAYED FLAT FEET, side by side, broad swollen slabs with melted hide hanging over them and a row of blunt pale pink-grey lobes along their front edge. There are no arms and no shoulders. Above the belly the body narrows into one very thick column that bends FORWARD over its own belly like a breaking wave, and simply ends there in the smooth, blunt, closed, drooping front end of a giant slug, hanging down in front: blank skin with no features of any kind. Near-black wet glistening hide with a little violet in it, everywhere in long soft hanging strands and folds like melted wax. Top-heavy, clumsy, enormous, absurd and horrible. Realistic, cosmic horror. No base.

Negative: long legs, thin legs, wide gap between the legs, thin body, arms, hands, fingers, shoulders, elephant, mammal, animal head, human, man, humanoid, costume, face, eyes, eye sockets, holes, nose, nostrils, beak, mouth, lips, teeth, tongue, ears, horns, antennae, tusks, wings, tail, claws, toenails, tentacles, suckers, muscles, fur, hair, clothing, cloak, armour, scales, glow, red, blood, skull, bone, stone base, pedestal, ground, water, cartoon, cute, toy, chibi, wood bark, roots

**`s20-othergods-paw-q1-20261223`**, set aside: a human hand. Task `01a2a4e0-c7b5-77ba-9527-e11ccc7911b1`, model `01a2a4e2-79f7-7595-ace2-2733752bd9cb`, GLB export `01a2a4e2-a7ea-71d0-a417-307206cd6c0a`.

> One single enormous blunt paw of a giant slug-like monster, cut off flat at the wrist, seen from its open palm side, the paw pointing down: a thick swollen rounded slab of flesh, broader than it is long, like a boxing glove or a walrus's flipper, its lower edge divided only into FIVE SHORT FAT ROUNDED LOBES, each no longer than it is wide, soft, puffy and pressed close together like a mitten. NO CLAWS, NO NAILS, no joints, no knuckles. The back of the paw is near-black wet glistening slug hide in deep soft folds, with a faint violet tinge. The broad palm is bare dead pale pink-grey flesh, worn smooth, slightly hollow, with thick soft wrinkled pads. Short thick wrinkled wrist. Slimy, heavy, half open. A single isolated part. Realistic, cosmic horror. No arm, no body, no base.

Negative: human hand, fingers, long fingers, thumb, knuckles, fist, claws, talons, nails, fingernails, hoof, foot, toes, arm, forearm, body, head, tentacle, suckers, muscles, bone, fur, hair, scales, glove, sleeve, cloth, stitches, bracelet, eyes, mouth, teeth, blood, gore, glow, stone base, pedestal, stand, cartoon, cute, toy, plush

**`s20-othergods-paw-q2-20261223`**, set aside: human toes under a sleeve. Task `01a2a4e3-8a16-7cdc-80a9-2f17a3345d9a`, model `01a2a4e4-e8ef-75ab-a333-03f4bd18f2f1`, GLB export `01a2a4e5-b18c-7750-9024-038b686b389e`.

> The end of one limb of a gigantic slug-like alien monster, a single isolated part, hanging straight down: a thick short stump of near-black wet glistening slug hide in long soft melted folds, which swells at its lower end into ONE BROAD BLUNT FLAT CLUB, like the foot of a hippopotamus or the flipper of a walrus: a swollen rounded slab of flesh, broader than it is long and half as thick, the melted black hide hanging down over it like wax. Along its lower edge it is only faintly divided into six blunt fat round lobes, all alike, all in one row, melted together, none of them set apart from the others. One flat side is a bare smooth sole of dead pale pink-grey flesh with thick soft wrinkled pads. No claws, no nails. Slimy, heavy, shapeless. Realistic, cosmic horror. The top cut off flat. No body, no base.

Negative: human hand, human foot, hand, palm, fingers, thumb, knuckles, fist, separate toes, claws, talons, nails, fingernails, toenails, hoof, bird foot, body, head, tentacle, suckers, muscles, bone, fur, hair, scales, glove, sleeve, cloth, boot, shoe, bracelet, cuff, eyes, mouth, teeth, blood, gore, glow, stone base, pedestal, stand, cartoon, cute, toy, plush

## Built (Phase 20a, 2026-12-23 and 24; the page, the triangles and the bytes overtaken by the last section)

Built and drawn under `?models` and `?spawn=other_gods`: 28,755 triangles over three levels, 90 bones, 20 clips, one page of
1024 px, 2.4 MB. One body, one arm laid four times and one paw set four times are joined here, with the feelers, skeleton,
weights, paint and clips made in this repository (`tools/creatures/creatures/other_gods*.py`; the arms hang as ropes that are
kept out of the body’s own posed skin, `_rope` and `_touch`). No limb passes into another but for grazes the check allows.

- **It dances nearer to where it stands than first keyed.** The game holds a standing body in one place, so a wide sway let
  a blow pass through hide that was seen. The feet still lift, wait and stamp; the hips and arms go less far.
- **The others** (`data/darkDancers.ts`, `render/darkDancers.ts`): eleven of the same body, twice as tall, 72 m out, in the
  sky’s dark, drawn before the world so the crags hide what they stand behind. Only their tops are seen. They stop with it,
  step with it and stamp with its tremors. A cold rim closes round the summit behind them in 32 frames.
- **Its sounds** are recordings the game already had. Nothing was generated.
- **Its colours are the ones Tripo made it with** (2026-12-24): the black of the hide with its wet lights left bright, the flesh’s pink
  drained to a dead one. A third of the broad light painted into them is evened, no more, and body, sleeve and paw are brought to one brightness and one cast,
  a trace warm, of which the moon makes the sheet’s little violet. It takes a fifth of its realm’s colour, as other black bodies do
  (`MODEL_TONE_SHARE`): before, it went teal by moon and purple by lantern. Shape, weights and clips did not change. (Overtaken by
  the last section: the evening is done in the picture now, and the three are no longer brought to one cast by the painter.)
- To build it again: the three GLBs through `glb_plain.mjs`, then `tripo_body.py … --ahead=x` for each of the three (body, `_arm`,
  `_paw`). Any other turn gives a body that faces aside and stands on its own feet.

Looked at in the running game on its own summit: standing, and with the others up; and in the arena by moon and by lantern.
**Not judged:** its blows and its fall in play, how it sounds, its cost on a real GPU, and its balance row, which
`npm run audit` rewrites once after the list.

![On its summit by moon](other_gods_game.png)
![From half its life: the others beyond the crags, in the colours it had before](other_gods_phase.png)

## Its weight and its sounds (2026-12-24)

Of its 8 blows (each phase's taken apart), 4 were quicker than a body of 5.4 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`othergods_fall` lands on frame 79 (was 45), `othergods_tremor` lands on frame 51 (was 38), `othergods_tremor_2` lands on frame
41 (was 30).

Heard: the slop of their dragging, a paw's slap, a stamp, the breath of the trunks, and the whole heap tumbling over.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`other_gods`, `other_gods_arm_896` (896 px); 2048 px a side where
nothing else is said), on one sheet of 3456 × 2944: 232 texels to the metre where the baked page had 93. The pieces laid on it many times, and the triangles
that no cut could put right, 26 % of its surface, wear a picture sampled anew from the originals' own colours (`other_gods_laid.jpg`). Cut along the pictures'
islands, its three levels have 26,747 / 13,536 / 6,699 triangles (they had 17,056 / 8,200 / 3,499); shape, bones, clips and hurt shapes are as they were. The
file is 2,448 kB (was 2,412). What no generator made of it, 3 % of its surface, is painted by its painter, at the new grain and in the colours of what it
joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/other_gods.py`): Its left breast came as
asked, near black and wet, its back and its right flank the dull grey of a dry elephant: that light is brought down to the breast's, and what gleamed still
gleams. Its toes came the red of a sore foot, and redder between: “the soles and palms a dead pink-grey”, no red. They are given the pink-grey its paws are
made of, weaker by a third, their creases left. The arms, made alone, came blue; they are the trunk's black.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter makes only the feelers of the crown, which have no piece of their own: violet-grey, ringed, paler toward the tip. Body, arms and paws are the
pictures', and what has to be one on them is made one there: a change to the black of the body (`_hide` in the mend) has to be looked at beside the arms and
the paws (`_arm`).

The left heel wears the right heel's hide. Behind the left leg a string of hide hung down to the ground on the generated body and was cut off, and under it
the generator had made nothing: one triangle there was pure black. The hide of the other foot is turned round to that place and laid on it (`_sack` in
`other_gods_wear.py`; `STRING`, `HEEL`, `ROUND` and `OTHER` say where and from where). If the feet are moved or the string is cut otherwise, these numbers
have to follow.

Seen and left: unlit, the feelers are evenly striped beside the wet black of the head. Against the sky they are black, and no stripe is seen.
