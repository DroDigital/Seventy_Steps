# 71. Rhan-Tegoth

[Phase 18 attack review](../CREATURE_REVIEWS.md#71-rhan-tegoth) · `rhan_tegoth` · great old one · built (Phase 18b)

[The Horror in the Museum](https://www.hplovecraft.com/writings/texts/fiction/hm.aspx), by H. P. Lovecraft for Hazel Heald,
has a photograph of it, and at the end the thing itself. “There was an almost globular torso, with six long, sinuous limbs
terminating in crab-like claws. From the upper end a subsidiary globe bulged forward bubble-like; its triangle of three
staring, fishy eyes, its foot-long and evidently flexible proboscis, and a distended lateral system analogous to gills,
suggesting that it was a head. Most of the body was covered with what at first appeared to be fur, but which on closer
examination proved to be a dense growth of dark, slender tentacles or sucking filaments, each tipped with a mouth suggesting
the head of an asp. On the head and below the proboscis the tentacles tended to be longer and thicker, and marked with spiral
stripes—suggesting the traditional serpent-locks of Medusa.” It is “Fully ten feet high despite a shambling, crouching
attitude”, “starting forward from a Cyclopean ivory throne covered with grotesque carvings”, and “In the central pair of its
six legs it bore a crushed, flattened, distorted, bloodless thing, riddled with a million punctures”. “It came to the earth
from lead-grey Yuggoth, where the cities are under the warm deep sea.” Behind a door it is a splashing, “a padding or
shuffling, as of great wet paws”, “a sniffing or snorting”, “a sudden baying, trumpeting noise”, then “a malign, determined
pounding like the strokes of a battering-ram” and “a black paw ending in a crab-like claw”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “an almost globular torso”, “dark, slender tentacles or sucking filaments, each tipped with a mouth” | A squat tan-brown globe set with thorns, 2.6 m high and 3.9 m wide as drawn. Frames 2220, 2241, 2233, 2241m, 2229, 2230. | A dark globe under a living fur of small mouths that turn toward whatever is nearest. No thorns; the tan stays in the skin under the fur. |
| “six long, sinuous limbs”, “black paws and crab-like claws” | Two raised arms with black pincers, four clawed legs, suckers down the flanks | Six alike, long and bending all their length, each a wet black paw with a crab’s claw at the end. |
| “a subsidiary globe bulged forward bubble-like”, a “triangle of three staring, fishy eyes” | Three dark eyes in the globe itself | A second globe pushed out in front of the first, on no neck. Three bulging fish’s eyes, one above two, pale and wet. No light of their own; since 2027-01-01 they throw the lantern’s back (`shine`, docs/EYES.md). |
| “its foot-long and evidently flexible proboscis” | A trunk down to the floor | Half a metre at rest, on a body this size, and never still. It stretches to a metre in the stab. |
| “a distended lateral system analogous to gills” | None | Add them: three swollen folds at each side of the head, dark red inside, that fill before it trumpets. |
| “serpent-locks”, “spiral stripes” | None | Add eight about the head and under the proboscis, as thick as a wrist, striped in spirals, each with an asp’s blind mouth. |
| “In the central pair of its six legs it bore a crushed, flattened, distorted, bloodless thing” | None | In the first half it is still at its meal, and carries it (decision 6): a flat pale hide full of holes, folded small. Nothing tells you whose it was. |

## Body, contact and motion

**H / R / aim** 3.000 / 1.500 / 1.800 m, `k` 1.579 (√k 1.257). 5,100 HP, 1,000 poise, damage 54, speed 3 m/s, aura 5, sanity
damage 12. Three metres is the tale’s ten feet, crouched. The torso is about 1.9 m through, the head 0.9 m, each limb 2.6 m
from shoulder to claw. 107 bones: five and three for the claw in each of six limbs, eight locks of four, five in the
proboscis, six in the gills, three eyes, the torso and head, four fields of fur, five for the hide.

It shambles. In the first half the hind pair and the knuckles of the front pair carry it while the central pair holds its
meal against the belly; in the second all six carry it, and it goes lower, longer and quicker. About 2.5 m a stride, 50
frames a cycle at 3 m/s, each paw set down flat with a slap and the globe swinging from side to side over them. The head
turns first, then the globe, and the limbs step round after. At rest the fur breathes in patches, the locks wind and unwind,
the proboscis sniffs at you, and the three eyes do not blink. The palms of the front paws go in toward its breast in the
embrace, lead the claws in a sweep and are flat on the floor in the pounding. Connect `foreclaws`, `foreclawR`, `foreclawL`,
`limbs`, `proboscis`, `head`, `forepaws` and `body` to the blows in §71.

- **Solid to its rim.** The globe hangs low between the limbs, so nobody stands under it. It joins `SOLID` in
  `tests/hurtShapes.test.ts`.
- **After each blow it sits back** on its haunches and the front comes down to 1.2 m: the head and the proboscis are where a
  blade can have them.

A killing blow was to sever dark matter (`gore.ts`): the proboscis, one front limb at its second joint and three of the
locks. Not made: his recorded death keeps him whole (below).

**How it is heard:** wet paws on stone; the sniffing; under everything a very small sucking from everywhere at once; the
claws snapping shut; and for a voice only the tale’s baying trumpet, low and cracked. The library’s troll and its bellow go.

The note was: “a pallid, six-limbed, ruffed thing on a black throne in a wax museum, fed on blood” has the colour of both the
thing and the throne wrong. It is now: *Rhan-Tegoth, the Horror in the Museum: ten feet high even crouched, six-limbed, its
whole dark hide a fur of little mouths. It came from the warm seas of Yuggoth, and it starts forward from an ivory throne
when it has been fed.*

## Shots and phases

- **The throne.** Today the hall’s far wall carries the same throne as the High Priest’s, cut from the wall’s own dark stone,
  with a seat 1.6 m wide. It stands about 22 m behind the place where the fight begins. Give Rhan-Tegoth a piece of his own
  on that wall (decision 7): ivory gone yellow, about 4 m wide and 5 m high under a 6 m roof, carved all over with things
  that have too many limbs. It is made in code, as the seat there now is.
- `cutscenesMore.ts` gives 3.4 / 2.6 / 2.6 s. “It has sat on its ivory throne since before the ice.” at 0.1 s: the model’s
  `arrive` act begins sunk over the hide, the fur flat, the eyes filmed, the throne straight behind it in the picture. On the
  croak at 2.8 s the eyes come up, one, then two. On “It has waited a long time to be fed.” at 3.9 s the proboscis draws out
  of the hide and points at you, and the fur turns to follow it. Named at 6 s.
- **At 50% it has fed** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). The front pair close on the hide beside the
  central pair; every mouth on its breast fastens on it; it is wrung, three times, tighter each time, and something in it
  cracks. The gills fill. Then it is flung aside, the head goes up and the trumpet breaks out of it. The fur stands up from
  the head to the haunches, the locks lift, and it heaves itself forward on to all six. The charge, the trumpet and the
  pounding belong to this half. The hide is “bloodless” by the tale’s own word, so nothing bleeds: dust, and dry pieces. It
  comes apart where it lands. One body; the clips of the second half (`…@1`) carry the central pair free.
- **The fall.** It sits back, the limbs fold in, the eyes set. `bossDeathsDeep.ts` then turns it to the wax it was taken for,
  from the head down, and the wax sags in drips. Keep it, and the epitaph, “Back on its ivory throne, it waits for a feeding
  that will not come.”

## Invented, fitting

The tale never lets it be seen moving, so how it fights is ours, out of what was heard through the door: the pounding, the
trumpet, the claw through the plank. That it is still at its meal when you come is from the last figure in the museum. That
its voice wears at the mind is the man’s fright at that voice. The tale leaves a mangled head hanging from what it holds; the
model leaves that out. How the six limbs share the work, the three folds of gill and the eight locks are ours.

## Page and paint

(The colours hold. The page and the triangles are the ones he was built with: what he wears now is in the last section.)

One 1024 px page and 17,000 / 8,200 / 3,500 triangles, in the upper half of a horror’s range (§6): about 9,600 for the body
and its limbs, 7,000 for the 702 hairs of fur laid over it. Near black, wet, blue in the lights and brown in the shadows;
the skin between the tufts a dull tan; the claws black and polished; the locks striped dark and paler in spirals; the eyes a
yellowish fish’s white with black pupils; the insides of the gills and the little mouths dark red. The hide is the colour of
old paper.

## Reference synthesis (2026-12-22)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with five queries on each: 248 different
results. Clear pictures by 20 artists were kept. ArtStation’s own pages answer with a check for browsers, which was not gone
round, so its pictures were read from the search’s covers and are marked “cover”. All are kept in the scratchpad, never
committed. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| Orm-Z-Gor | [Rhan-Tegoth](https://www.deviantart.com/orm-z-gor/art/Rhan-Tegoth-352569915) (ink) | on its throne: a shaggy dome, three small eyes in a triangle, pale striped locks for a beard, long jointed limbs, a drained body held by the central pair |
| Loneanimator | [Rhan-Tegoth](https://www.deviantart.com/loneanimator/art/Rhan-Tegoth-403087449) (a stop-motion puppet) | a blue-black globe, three yellow eyes in a triangle, a short wrinkled proboscis, frills of gill, six thin limbs with black crab’s claws, a white carved throne |
| SaReeNaShiNNoK | [Rhan-Tegoth](https://www.deviantart.com/sareenashinnok/art/Rhan-Tegoth-887976844) | three great yellow fish’s eyes, folds of red gill at the neck, a beard of suckers, a fur of small ones, a slab of carved ivory |
| Torpishev | [Rhan-Tegoth](https://www.deviantart.com/torpishev/art/Rhan-Tegoth-1000906622), [Horror in the museum](https://www.deviantart.com/torpishev/art/horror-in-the-museum-1002892930) | pale and long-limbed on a seat in the dark, red gills spread at the neck; then bursting the planks, a mass of red suckers, a body in its central limbs |
| Kleuren | [Rhan-Tegoth](https://www.deviantart.com/kleuren/art/Rhan-Tegoth-435236154) (ink) | a black shaggy bulk filling its throne, six heavy claws, a man beside it for size |
| EyelessEntity | [Rhan-Tegoth](https://www.deviantart.com/eyelessentity/art/Rhan-Tegoth-1064169408) (ink) | on its feet: a great furred globe, locks with snakes’ heads, a long striped proboscis, pincers to walk on |
| KingsOfEvilArt | [Lovecraft - Rhan-Tegoth](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Rhan-Tegoth-354452312) (pencil; two more) | from the side: gills in rings behind the head, a long beard of suckers, a curled proboscis, thin hooked limbs |
| TCBaldwin | [Rhan-Tegoth](https://www.deviantart.com/tcbaldwin/art/Rhan-Tegoth-601416978) (ink) | three huge black fish’s eyes, a ringed trunk, a mane of curling suckers, spined fins for gills |
| Giulliadella | [Rhan-Tegoth](https://www.deviantart.com/giulliadella/art/Rhan-Tegoth-1365352580) (ink) | limbs like ringed hoses ending in pincers, a victim held low by the central pair |
| BWH-Twilightdrifter | [Rhan-Tegoth](https://www.deviantart.com/bwh-twilightdrifter/art/Rhan-Tegoth-1190971597) (ink) | a shaggy globe on jointed limbs in the snow, a beast in each claw of the central pair |
| BrianSoriano | [Rhan-Tegoth Sketch](https://www.deviantart.com/briansoriano/art/Rhan-Tegoth-Sketch-175329145) | the walk: low, humped, on all its limbs, the skin nothing but suckers, the trunk to the floor |
| Mediocre-Grimm | [Rhan-Tegoth of the Ivory Throne](https://www.deviantart.com/mediocre-grimm/art/Rhan-Tegoth-Of-The-Ivory-Throne-793742897) (pencil) | square to the front: six crab’s claws, a ruff of suckers under the proboscis |
| Daniel Marco | [Rhan-Tegoth](https://www.artstation.com/artwork/v2KrR6) (cover) | the face close to: three eyes in a triangle on a dark, spined head, pale sickles of gill, ropes for a beard |
| Teos Ulanti | [Rhan-Tegoth](https://www.artstation.com/artwork/rKODE) (cover) | round black eyes, six limbs like hoses with red claws, a carved seat |

Also clear: Disezno, jsantiagogutierrez, gogmangog, superasente, and on ArtStation Borja Pindado and Daniel Gorringe.

Left out: pictures made with AI; figures for games; humanised ones; jokes; one too dark to read.

**What they share, read against the tale:**

- **A globe with a globe on it.** The head is pushed out in front of the body and there is no neck (Loneanimator, Kleuren,
  EyelessEntity, SaReeNaShiNNoK, BWH-Twilightdrifter). It should look as though it could be drawn back in.
- **Three great round eyes in a triangle,** with nothing behind them (Loneanimator, TCBaldwin, SaReeNaShiNNoK, Orm-Z-Gor,
  Daniel Marco, Teos Ulanti). The tale does not say which way up. Most put one above two, and so does the model.
- **A beard of thick locks,** the rest a fur (Orm-Z-Gor, EyelessEntity, KingsOfEvilArt, Mediocre-Grimm). Striped in spirals,
  as the tale says and few draw.
- **Six thin limbs with heavy black claws,** all alike (Loneanimator, Mediocre-Grimm, Giulliadella, Teos Ulanti). Bending
  along all their length, not like a crab’s at three joints: the word is “sinuous”.
- **Something in the central pair** (Orm-Z-Gor, Giulliadella, Torpishev, BWH-Twilightdrifter), and the **ivory throne**
  carved all over (Loneanimator, SaReeNaShiNNoK, Orm-Z-Gor, Kleuren).
- **Colour.** Black, blue-black or dark brown, with red inside. The pale ones follow no word of the tale.
- **What makes it frightening.** It is greedy. It has not finished with the last one and it is already looking at you; and
  the whole of its skin is looking too, every hair of it a mouth, all of them turning as you walk round it.

## Built (Phase 18b, 2026-12-22; his page, his colours and his triangles overtaken by the last section)

Built and drawn under `?models` and `?spawn=rhan_tegoth`: 16,618 / 8,199 / 3,499 triangles, one 1024 px page at 169 texels to
the metre, 107 bones, ten shapes of the skin, 32 clips. Every piece of him is Tripo’s and was made alone, none rigged. The
torso is the great warty globe of the first body it made; that body’s own small head is left behind, and where it stood the
globe is closed with the relief of its underside (`rhan_tegoth_pieces.py`). The head came with one great fold of gill a side,
so the fold is cut off and laid twice more behind it on the globe, leant in so that the cut is inside him; its three eyes are
taken out of their folds and made balls that turn and sink. A limb is two pieces (`_limbs.py`): the shaft, drawn out straight
on its own middle line, and a claw of its own, for the limb came with a paw of three fingers. Eight locks are one piece laid
eight times, and the coat is 702 filaments, each one of those in the tuft Tripo made, its root in his hide and its mouth out
(`_fur.py`). What is laid many times has one place on the page (`mesh_alt.shared`), so the page goes to his face, his body
and one good limb.

**The colours were found by two lights.** At the words’ own colours the proboscis, the crown and the locks burnt white by the
lantern, striped like a zebra, and the eyes were a toy’s. Made near black, he could not be made out in his own hall, the
darkest in the realm. So the skin is a wet brown, the locks’ paler stripe a tan one, the brightest of Tripo’s own lights are
held down (`_paint.py`), and each eye is a clouded yellow about a great black pupil, sunk a third under the rim of
its socket. By moon he takes 0.2 of the realm’s blue (`MODEL_TONE_SHARE`).

**He is a bag of water carried on six ropes.** A limb is five bones of one length bent as a rope with a spine in it bends,
never at an elbow (`_arc.py`). The globe hangs between them and arrives late: what goes through him goes on through the head,
the coat and the locks, one after another (`_life.py`). A claw keeps its place on the ground while the game carries him over
it (`_ways.py` `borne`), in the blows as in the walk. In the first half he goes on four, the front pair wide of the central
pair, which hold his meal under his breast; in the second on all six, each limb a sixth of a cycle after the one behind it.

- **Still at his meal.** Standing, he drinks: the proboscis goes down to one place and then another, four swallows a time go
  up it, and between them the head comes up and all three eyes are on you.
- **Fed** (`phase`, 186 frames): both front claws close on the hide beside the central pair; it is wrung three times, tighter
  each time, and something in it cracks; the gills fill; it is flung away, his head goes up, the trumpet breaks out of him on
  frame 104, and he heaves himself on to all six. The hide falls light and dry, folds, and comes to pieces. Nothing bleeds.
- **After each blow he sits back** with the head and the proboscis down before him.
- **The fall** is his own weight: the limbs fold in one after another, he settles on his haunches, the eyes sink, and the
  game turns him to wax.

His blows are in `src/data/bossMovesDeep.ts`, no damage changed. Guard break and parried borrow the stagger. He is solid to
his rim (`SOLID`, `tests/hurtShapes.test.ts`). A killing blow takes nothing off him: his recorded death turns him whole to
the wax he was taken for, and decision 10 keeps the deaths, so this sheet’s cuts were not made. His step is a slap of a wet
paw of his own (`creatureSteps.ts`), and nineteen sounds are his alone (`public/audio/CREDITS.md`).

**The ivory throne** is on the far wall of his hall (`src/render/ivoryThrone.ts`): 4 m wide and 5 m high, a back of nine
tusks and one for each arm, yellowed, and over all of it, in relief, things of too many limbs climbing toward a globe. It is
made in code, as the dark seat it stands in for is, and that seat stays the High Priest’s. A dark block before the wall,
which hid it, is gone (`arenaStyles.ts`).

### Tripo

Eight generations (all `hd`, `v3.5-20261108`, text to model, textured): two bodies and six parts, none of them rigged by
Tripo. The body, **`s18b-rhan-body-a1-20261222`**, task `01a29fc0-360f-780a-be4d-66d140657b95`, model
`01a29fc1-57d9-784f-88e8-ed81797cb6a7`, of which the great warty globe is kept, its own small head left behind:

> The body and head of a loathsome crouching alien god, WITHOUT ANY LIMBS, seen whole, facing straight ahead, symmetric. One
> big round GLOBE for a torso, a little wider than it is high, like a huge bloated ball of wet flesh. A SMALLER GLOBE for a
> head bulges straight out of the upper front of the big globe like a bubble, half as wide as the torso, joined to it
> directly with no neck. On the front of the head THREE staring round BULGING FISH EYES as big as fists set wide apart in a
> triangle, ONE ABOVE TWO, pale yellowish white with round black pupils and no eyelids. Right below the eyes ONE SHORT thick
> wrinkled fleshy PROBOSCIS like a stubby hose, pointing forward and down, only as long as the head is wide, open at the tip.
> On each side of the head THREE swollen overlapping folds of GILL like a shark's or a fish's, dark red inside. Wet,
> wrinkled, leathery hide, rough with small soft warts, near black, blue-black and dark brown. Ancient, greedy, cruel. Grim
> realistic creature, not cartoon. No arms, no legs, no claws, no mouth, no teeth, no base.

Negative prompt: `arms, legs, limbs, hands, feet, claws, tentacles, octopus, squid, spider, crab, insect, elephant, ears,
tusks, mouth, lips, teeth, tongue, nose, nostrils, neck, two eyes, one eye, eyelids, horns, crest, spikes, thorns, long fur,
hair, wings, fins, tail, human face, skull, clothing, throne, stone base, pedestal, ground, cartoon, cute, toy`

The second body, `a2` (task `01a29fc3-0d1d-7ab7-9e13-a8529e075109`), came with a man’s arms and shoulders and was set aside.
The head, **`s18b-rhan-head-p1-20261222`**, task `01a29fc5-3cfa-7747-9c51-a28a62c533e1`, model
`01a29fc6-e47f-7621-adca-3229c2dce4a5`: its eyes are taken out of their folds and made balls that turn and sink, and the one
great fold of gill it has a side is cut off and laid twice more behind it:

> ONLY A HEAD, cut off behind, on its own, seen whole, facing straight ahead, symmetric: the head of a loathsome alien god
> from a deep warm sea. It is one smooth swollen GLOBE like a bubble of wet flesh, a little wider than high. On its front
> THREE FISH EYES in a TRIANGLE: two set far apart, one high above them in the middle of the brow; each a big wet bulging
> ball like the eye of a dead deep-sea fish, cloudy yellowish white with a round black pupil, sunk in a ring of thick
> wrinkled folds. Low in the middle under the eyes ONE SHORT thick wrinkled flexible PROBOSCIS like a tapir's snout or a
> leech, dark as the skin, as long as half the head, pointing forward and a little down, with a round open sucking hole at
> its end. Behind the eyes, on EACH SIDE of the head, THREE long swollen curved GILL SLITS one behind another, like the gill
> slits of a shark, standing half open, dark red in their depths. Wet, wrinkled, leathery skin, near black, blue-black and
> dark brown. Malign, starving, ancient. Grim realistic creature, not cartoon. No body, no neck, no mouth.

Negative prompt: `body, torso, shoulders, arms, legs, hands, neck, whole animal, human head, man, skull, ears, elephant,
trunk with tusks, tusks, bird, beak, owl, muppet, puppet, googly eyes, funny, eyelashes, two eyes only, one eye, four eyes,
eyes in a row, mouth, lips, teeth, tongue, nose, nostrils, horns, spikes, tentacles, octopus, hair, fins, collar, frill,
helmet, gas mask, clothing, stone base, pedestal, stand, bust, cartoon, cute, toy`

The limb, **`s18b-rhan-limb-p1-20261222`**, task `01a29fc0-5500-71e1-bc92-358a0753b0a1`, model
`01a29fc1-259b-79b1-9425-71e39415c6cc`, set six times; it came with a paw of three fingers, which is cut away for the claw
below:

> One single long LIMB of a loathsome alien god, on its own, seen whole, hanging perfectly STRAIGHT DOWN, cut off flat at the
> top. It is a long, slender, muscular, SINUOUS limb without any joint, elbow or knee, round in section like a thick wrinkled
> hose or an elephant's trunk, thickest at the top and narrowing evenly all the way down, ten times as long as it is thick.
> At its lower end it swells a little into ONE wet black fleshy PAW, and out of the paw grows ONE BIG heavy black CRAB CLAW:
> a pincer of two thick curved polished jaws, one large and one smaller, a little open, pointing down. Wet, wrinkled,
> leathery hide with small soft warts, near black, blue-black and dark brown; the claw hard, black and shiny. Grim realistic
> creature part, not cartoon. Nothing else: no body, no shoulder, no fingers, no second limb, no base.

Negative prompt: `body, torso, head, eyes, mouth, whole animal, whole crab, lobster, spider, insect leg, segmented leg,
joints, elbow, knee, bent, curled, spiral, human arm, hand, fingers, toes, suckers, octopus, tentacle tip, thorns, spikes,
hair, fur, two limbs, many legs, metal, robot, stone base, pedestal, ground, cartoon, cute, toy`

The claw, **`s18b-rhan-claw-p1-20261222`**, task `01a29fc2-e539-7140-abd3-e84d23723128`, model
`01a29fc4-129c-7052-886b-23103801db2d`, set six times, its collar cut away:

> One single huge black CRAB PINCER, on its own, seen whole, pointing straight down, cut off flat at the wrist at the top. A
> CRAB'S CLAW: one swollen heavy rounded palm, and out of it exactly TWO thick curved JAWS of hard black polished shell, one
> fixed and longer, one shorter that hinges against it, a hand's breadth open, their inner edges knobbed with blunt teeth,
> their tips hooked and crossing. The wrist and the back of the palm are wrinkled wet leathery skin with small warts, like
> the paw of a beast, which grips the hard shell like a cuff. Near black, blue-black and dark brown. Grim realistic creature
> part, not cartoon. Nothing else: no arm, no fingers, no whole crab, no base.

Negative prompt: `fingers, toes, five claws, four claws, three claws, talons, human hand, bird foot, paw with claws, whole
crab, lobster body, legs, eyes, arm, body, red, orange, spikes, thorns, hair, metal, robot, tool, stone base, pedestal,
ground, cartoon, cute, toy`

The lock, **`s18b-rhan-lock-p1-20261222`**, task `01a29fc1-e871-769f-8a22-e7debecf6408`, model
`01a29fc2-c7b7-775b-adf7-2a78d5f8487d`, set eight times:

> One single thick fleshy TENTACLE of a loathsome alien god, on its own, seen whole, standing perfectly STRAIGHT UP, cut off
> flat at the bottom. A smooth round flexible tube as thick as a wrist, eight times as long as it is thick, thickest at the
> bottom and narrowing only a little toward the top. SPIRAL STRIPES wind round its whole length, dark blue-black and dull
> tan, like the bands of a snake. The top end is blunt and rounded like the head of a small BLIND snake, with NO eyes, and at
> the very tip a small round OPEN MOUTH like a leech's, dark red inside. Wet leathery skin. Grim realistic creature part, not
> cartoon. Nothing else: no body, no base, no second tentacle.

Negative prompt: `eyes, fangs, teeth, forked tongue, cobra hood, snake head with eyes, scales, suckers, octopus, coiled,
curled, bent, spiral shape, body, whole animal, several tentacles, bunch, spikes, hair, stone base, pedestal, ground, plant,
candy cane, horn, unicorn horn, cartoon, cute, toy`

The tuft, **`s18b-rhan-tuft-p1-20261222`**, task `01a29fc1-ebf2-77c7-b784-e50fc5602f45`, model
`01a29fc3-029f-76fe-8b93-cca5159355eb`. Its single filaments, each with its mouth, are what the fur is laid from:

> One small TUFT of SEVEN short slender dark TENTACLES or sucking tubes growing close together out of one small round patch
> of wet leathery skin, like a tuft of coarse living fur on the hide of a loathsome alien god, seen whole, standing upright.
> Each tentacle is a soft thin tube, about ten times as long as it is thick, gently curved, each leaning a different way,
> parted from one another toward their tips. Each ends in a tiny round OPEN SUCKING MOUTH like the mouth of an asp or a
> leech, dark red inside. Near black, blue-black and dark brown, wet. Grim realistic creature part, not cartoon. Nothing
> else: no body, no eyes, no base but the small patch of skin.

Negative prompt: `eyes, teeth, fangs, tongue, snake heads with eyes, suckers, octopus, squid, sea anemone, coral, plant,
flower, mushroom, grass, hair strands, whole animal, face, thick tentacles, long tentacles, knotted, tangled, fused together,
flat, stone base, rock, pedestal, pot, ground, cartoon, cute, toy`

The hide he feeds on, **`s18b-rhan-hide-p1-20261222`**, task `01a29fc3-3ec3-749d-9907-35882b9a50b4`, model
`01a29fc4-d352-76fd-a643-1459ef40e2be`:

> One flat, dry, crumpled, folded sheet of old pale LEATHER, like a cured hide or a big piece of old parchment that has been
> pressed flat, folded over on itself twice and crushed, seen whole, standing upright. Stiff deep creases, curling torn
> ragged edges, shrunken and brittle, thin as card, taller than it is wide. Its whole surface is riddled with hundreds of
> small round pin holes. The colour of old paper: yellowish grey, dull, dusty, a little brown along the creases. No picture
> and no writing on it. Realistic prop, not cartoon. Nothing else: no base.

Negative prompt: `face, eyes, mouth, head, person, human, body, hands, feet, limbs, skeleton, bones, mask, blood, red, gore,
wet, animal, fur, hair, tail, clothing, book, pages, writing, letters, map, bag, cloth curtain, rope, wood, stone base,
pedestal, stand, frame, ground, cartoon, cute, toy`

## What I could not judge

His sounds by ear: the nineteen recordings were chosen from their pictures and timed by his frames. His fight in the hand: I
have it from pictures, tests and the tests’ own fighters, not at sixty frames a second with a controller. Whether the hide is
read as what it is: the note and the beat at his arrival say it is his meal, and nothing on it does.

## Proof pictures (photographed in the running game)

- [rhan_tegoth_turn.png](rhan_tegoth_turn.png): his sides by moon, and by lantern, beside his sprite
- [rhan_tegoth_close.png](rhan_tegoth_close.png): close to, by lantern: drinking, and looking up; and fed, on all six
- [rhan_tegoth_far.png](rhan_tegoth_far.png): at 5, 10 and 25 m beside his sprite
- [rhan_tegoth_hall.png](rhan_tegoth_hall.png): in his own hall, the ivory throne on the wall behind him
- [rhan_tegoth_arrive.png](rhan_tegoth_arrive.png): his arrival: he is at his meal, and then he is not
- [rhan_tegoth_gait.png](rhan_tegoth_gait.png): the walk on four, the walk on six, the run
- [rhan_tegoth_first.png](rhan_tegoth_first.png): the embrace (live 35-45), the sweep (32-46) and the stab (34-39), each with
  the game’s own volumes in the last picture
- [rhan_tegoth_feast.png](rhan_tegoth_feast.png): the three in a row: claw (35-45), claw (18-28), proboscis (30-35)
- [rhan_tegoth_second.png](rhan_tegoth_second.png): fed: the embrace, the charge (44-74), the trumpet and the pounding
- [rhan_tegoth_change.png](rhan_tegoth_change.png): the change of phase: the hide wrung, seen from before him, and flung away
- [rhan_tegoth_fall.png](rhan_tegoth_fall.png): the flinches, the stagger and the fall

## Its own texture again (2026-12-24; overtaken by the last section)

The page wears Tripo's own colours now, each piece's found where it was laid: the warts of the globe and the head, the red gills,
the wrinkled limbs, the claws, each filament of the fur, the paper of the hide; their painted-in light evened, their highlights
held. Put right: the pieces came grey, blue-black and a strong blue, and are brought to one wet brown, the shadows browner, for a
blue one the moon turned ultramarine; the limbs' rust flecks go with it. What the texture has in hair lines is drawn broad enough to
be seen: the locks' spiral, dark and tan, the wrinkles round the proboscis, the rings of the limbs. Painted still: the three eyes,
the holes in the hide.

## Its weight and its sounds (2026-12-24)

Of its 11 blows (each phase's taken apart), 5 were quicker than a body of 3 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `rhan_stomp`
lands on frame 53 (was 40), `rhan_throne` lands on frame 53 (was 44), `rhan_proboscis` lands on frame 41 (was 34).

Heard: its suckers taking hold and letting go, the proboscis that sniffs and drinks, the claws wrung, and the squat weight of it
stamping.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`rhan_tegoth`, `rhan_head_1216` (1216 px), `rhan_hide_1024` (1024
px); 2048 px a side where nothing else is said), on one sheet of 3072 × 3264: 359 texels to the metre where the baked page had 178. The pieces laid on it many
times, and the triangles that no cut could put right, 72 % of its surface, wear a picture sampled anew from the originals' own colours
(`rhan_tegoth_laid.jpg`). Cut along the pictures' islands, its three levels have 29,698 / 12,757 / 5,605 triangles (they had 16,618 / 8,199 / 3,499); shape,
bones, clips and hurt shapes are as they were. The file is 4,320 kB (was 3,940). Put right on the generator's own picture, at its full size and no further
than this (`tools/creatures/mends/rhan_tegoth.py`): “an almost globular torso”, "the skin between the tufts a dull tan" (docs/creature_models/rhan_tegoth.md).
The crown and the backs of the gills, which the generator left nearly white, go into the globe's skin; the face keeps the blue it came in, a third less of it,
for the game's moon and lantern made it a kingfisher's on a black beast. What he feeds on is "riddled with a million punctures" (The Horror in the Museum);
the hide came whole. “a black paw ending in a crab-like claw”: it came a pale grey blue, like a mitten at the end of a black arm. It is a fifth darker and
goes toward the limb's hue; its polish, the orange of its joints and the bone of its teeth stay. “a black paw” on “six long, sinuous limbs” (The Horror in the
Museum): "near black, wet, blue in the lights and brown in the shadows" (docs/creature_models/rhan_tegoth.md). It came ultramarine, and lit from one side
alone: three of its four sides were a hole in the dark, in the darkest hall of the realm. The light is evened round it, so that its folds are seen ring on
ring from every side; its deepest creases stay black and its gleams blue. The locks are "longer and thicker, and marked with spiral stripes—suggesting the
traditional serpent-locks of Medusa" (the same). The generator wound a tan cord about them, as thin as a thread by the time it is on him: the stripe is made
three times as broad, on the skin's own wrinkles to both sides of the cord, and paler; the skin between goes from ultramarine to the limbs' black.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of his painter's (`rhan_tegoth_paint.py`) is seen on him any more. The three eyes are the generator's own, a cloudy white with a ring of rust about a
black pupil, where the painter had made them a clouded yellow. The locks' stripe and the holes in the hide, which the painter drew, are in the pictures
themselves now (`_lock` and `_rhan_hide` in the mends).

Seen and left: the claws are smoother and greyer than the limbs, with a clean edge at the wrist, which helps to find them in a fight; the lower half of his left
foreleg is darker than it was on the old page, but its folds are seen in the colours of his own hall too.
