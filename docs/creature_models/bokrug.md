# 64. Bokrug

[Phase 16 attack review](../CREATURE_REVIEWS.md#64-bokrug) · `bokrug` · great old one · built (Phase 16d)

[The Doom that Came to Sarnath](https://www.hplovecraft.com/writings/texts/fiction/ds.aspx) never shows Bokrug, only “a
sea-green stone idol chiselled in the likeness of Bokrug, the great water-lizard”. Sarnath takes it; “weird lights were seen
over the lake, and in the morning the people found the idol gone, and the high-priest Taran-Ish lying dead”, having scrawled
“the sign of DOOM”. A thousand years on, at the feast, there are “lights beneath the waters of the lake”, “the grey rock
Akurion was quite submerged”, and where Sarnath stood “now stretched only the marshy shore, and where once had dwelt fifty
millions of men now crawled only the detestable green water-lizard.” The idol is found “half buried in the rushes … an
exceedingly ancient idol coated with seaweed”.

| The tale says | The sprite says | The model does |
|---|---|---|
| A great water-lizard, sea-green like the idol | A dark green water-lizard, crouching. Frames 2266, 2291, 2281, 2291m, 2277, 2278. | Keep the crouching water-lizard, sea-green rather than dark green, the idol’s colour come to life. |
| The idol came up from the lake coated with seaweed | — | Lake-weed hangs from the jaw and the spine’s ridge (from the idol, not said of the god). |
| Lights beneath the water; the doom | — | No glow on the body: the lights are the doom’s effect, under the water. |

## Body, contact and motion

**H / R / aim** 4.950 / 2.700 / 2.970 m, `k` 2.61. 4,550 HP, 1,400 poise, damage 56, speed 3 m/s, aura 5, sanity damage
8. A low lizard rig: a broad head on a thick neck, four splayed legs, a long heavy tail of eight bones, a fin of ten. It crawls
(“crawled only the detestable green water-lizard”), belly near the ground, until he wakes and goes high on his forelegs.
The blows of §64 are struck with the muzzle, the mouth and the chin (`bokrug_jaws`), the breast and the muzzle (the rush),
the tail from its middle to its tip (the whirl) and the mouth, the throat and the breast (the doom’s burst): each within
15 cm of the blow’s own place on every frame it strikes. The turn is two placings of each foot and the tail swinging round.
On a killing blow it severs ichor (`gore.ts`).

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. “The lake of Ib has gone perfectly still.” at 0.1 s holds on the still
  water (“a vast still lake”); the 1.9 s splash and croak bring the head up through the weed; “Something very old is coming
  up through the green.” at 3.3 s; named at 5.7 s.
- His act (`arrive`) begins with the scene: he lies half in the marsh as the idol lay, and is not stone.
- At 50% the `flood` hook rises (Akurion submerged); the doom joins. No second body: `phase`, below, and what both phases
  play made twice.
- `bossDeathsDeep.ts` sets him into the sea-green stone of his idol and sinks him 0.8 m, with lake mist streaming: the idol
  in the rushes. Kept; the stone now takes him from the feet up (`sets`), and he falls as he lay when he came (`death`).

## Invented, fitting

Bokrug never acts in the tale; the beings of Ib are his worshippers, the doom is his. Every blow is a great lizard’s or the
lake’s. The weed is the idol’s. The arena, the Shores of Ib, is the tale’s marshy shore. What else was invented is said
below, under “Built”.

## Page and paint

Two skins, and he turns from the one to the other (`TURN`). `base`, the idol: one sea-green stone, worn and
smoothed most on the head, slime in its hollows, the eyes a statue’s, blank. `woken`, the god, in the generator's own picture,
mended (the last section): wet sea-green hide, darker along the back, the throat and the belly the pale of bone, the mouth red, the
web of the fin yellow-green between pale green spines, the eyes open, a dull green gold with a slit, unlit. The weed a dark
olive-brown on both.

## Reference synthesis (2026-12-22, Phase 16d)

About 400 candidates from DeviantArt and ArtStation were looked at (kept in the scratchpad, never committed). Twenty-one pieces by
nineteen hands clearly show the god or his idol: Borja Pindado (a lean lizard on a ruin under the moon, long back spines),
Jone Yuan (a vast lizard at a moonlit shore, water streaming from it), Jean Cruz (a heavy arched body plated with scutes, a sail),
Daniel Marco (a long body, one spined fin from nape to tail), Jaegan Wong (webbed splayed feet, a tall webbed sail), Daniel Bevan
(the idol cut in the rock, its head raised), Hubert Spala (propped on strong forelegs, a wrinkled belly), JSochart (a long neck, a
pale banded belly, a webbed fin from crown to tail), WandererOfBaator (a head lifted out of a still misty lake over drowned ruins,
weed hanging from its jaw, pale eyes: the nearest to the tale), DarthSparhawk twice (rearing on straight forelegs, pale belly
scutes; walking at the shore), purplerhino (a broad closed mouth, weed on the back), vetiverfox (the sea-green stone idol seated,
the moon behind it), snuurg and TentaclesandTeeth (the figure from *Cthulhu Wars*: a long wrinkled neck, a thick tail curled
round), Lengsel-Archetype (a crouched warty bulk, a sagging belly), KingsOfEvilArt twice (a crocodile's snout, a bristling ridge),
Beastrider9 (webbed sails, a finned tail held up), tohdraws (rearing from the water) and wildmanofwongo (weed hanging in strands
from the jaw as a beard would, pebbled scales, tall ridge spines). Left out: a frog god, other people's Cthulhus, pieces marked
as made by AI, blurs.

What they share: a spined or webbed ridge from nape to tail, a very wide mouth, a long heavy tail, webbed splayed feet, a paler
banded belly, something hanging from the jaw, sea-green, and the moon on still water. The design keeps:

- **The idol, walking.** The tale never shows the god: it shows "a sea-green stone idol chiselled in the likeness of Bokrug", and a
  morning when "the people found the idol gone". So what comes out of the lake is the idol: its hide worn and smoothed like
  chiselled stone long under water (Bevan, vetiverfox), its eyes blank as a statue's, its fin laid flat, belly to the ground.
- **What wakes.** At half his life the lake rises over the quay and he wakes in it: the stone colour goes out of him from the jaw
  back, wet living green and a pale banded belly under it (JSochart, DarthSparhawk), the fin stands up web by web (Marco, Wong),
  the throat fills, and he goes high on his forelegs with his tail sculling (Spala). At his death the game already sets him back
  into sea-green stone: idol, god, idol.
- **The mouth.** Wider than the skull, a grim straight line at rest (purplerhino), a pit when it opens. Its lips are thick and
  loose and its eyes bulge: the beings of Ib had "bulging eyes, pouting, flabby lips", and danced before their god.
- **The bulk.** A sagging deep-chested trunk between short thick legs, elbows out, broad webbed feet (Spala, Lengsel-Archetype,
  Wong). A god's size: his back is above a man's head as he lies on his belly.
- **The weed.** Five of them hang tentacles or feelers from his jaw. The tale gives him none: it gives an idol "coated with
  seaweed". So the beard is lake-weed (WandererOfBaator, wildmanofwongo), from the jaw and along the ridge, and it hangs and swings.

## Tripo

Seven generations, all settled: text to model, family `hd`, `v3.5-20261108`, textured; each prompt drawn from the synthesis
above and sent exactly as it stands here. Three of the five tries a body may have, all three of the fin's, one of the
weed's.

**Built, the body: `s16d-bokrug-a3-20261222`**, task `01a29e3d-802a-7237-ba1f-bdf69ab6abc7`, model
`01a29e3f-580c-7b5d-9ae2-233ff8e2afcd`, GLB export `01a29e40-b65f-7773-986d-156dfc9d2c0d`, not rigged (1,364,726 triangles):
the mouth as wide as the skull, the loose lips, the pillar legs, the bulk. Its own sail, half melted into the back, and the
feelers at its jaw were cut away; the muzzle was widened, the head grown 1.22 times, the tail made half as long again.

> A colossal, monstrous, primeval water-lizard beast, crawling low on all four legs, all four feet flat on the same
> level ground, the trunk horizontal, symmetric neutral stance, facing straight ahead. Its head is its most terrible
> part: enormous, very broad, flat and blunt like a giant salamander's or a monkfish's, wider than the shoulders and a
> third as long as the trunk, with a gigantic mouth as wide as the whole skull, hanging a little open, thick loose
> flabby lips drooping at the corners, a ragged row of blunt teeth and a dark throat; two big, bulging, blank, milky,
> lidless eyes set far apart; heavy folds of skin and a hanging pouch under the jaw. A short thick neck in deep wrinkled
> folds. A massive, deep, sagging barrel of a trunk, wide pale ridged bands across breast and belly. Four short legs as
> thick as pillars, splayed outward, elbows out, ending in huge, very broad webbed feet with five long blunt-clawed toes
> and skin stretched between them. One tall, continuous webbed sail-fin on long thick bony spines, like a Dimetrodon's
> sail, running in a single line from the back of the skull over the shoulders, along the whole back and onto the tail,
> highest over the shoulders, its edge torn and ragged between the spines. A long, very heavy tail, thick at the root,
> flattened from side to side, finned along the top, stretched out straight behind in line with the body. Skin like
> ancient sea-green stone worn and pitted by deep water, rows of large round knobs along the flanks, the head smooth and
> worn like an old carved idol; dull sea-green, darker on the back, paler on throat and belly. Grim, ancient,
> terrifying, realistic dark fantasy creature sculpture, highly detailed.

Negative prompt: `crocodile, alligator, long narrow snout, pointed snout, gharial, gecko, iguana, small head, standing upright, biped, two legs, sitting, rearing, godzilla, kaiju, dragon, theropod, lizardman, raised torso, wings, horns, tentacles, beard, whiskers, hair, fur, fire, long thin legs, legs lifted off the ground, extra legs, curled tail, bent tail, thin tail, head turned aside, glowing eyes, slit pupils, water, waves, rocks, plants, seaweed, moss, stone base, pedestal, plinth, rider, saddle, armour, cartoon, cute, toy`

**Built, the fin: `s16d-bokrug-fin-p1-20261222`**, task `01a29e43-6195-7469-b48c-85981b274908`, model
`01a29e46-8d47-752b-b03e-4c54f0c08d1a`, GLB export `01a29e4c-8ff3-75ea-b398-6a811d48eef9` (1,967,208 triangles): the right
spines, thick as planks, with a web like a net of strings between them. It was thinned, its web closed, its ten spines'
heights drawn again and its fore edge cut.

> A single long dorsal sail fin of a gigantic prehistoric sea creature, the fin alone, cut off along its base, standing
> upright on its straight flat bottom edge, seen exactly from the side, thin and flat, symmetric left and right. Twelve
> long, thick, slightly curved bony spines rise side by side in one single row out of a low fleshy ridge, all leaning a
> little backward: short at the front, tallest in the front third, then each one shorter than the last in a long even
> slope down to a low end. Between the spines an old leathery webbed membrane is stretched, sagging in scallops between
> the spine tips, its upper edge torn and ragged, with a few small holes and slits and fine branching veins. The spine
> tips stand free above the web, blunt and worn. The whole fin is about two and a half times as long as it is high.
> Spines dull pale stone green, membrane dark sea-green, worn and pitted like ancient stone that lay long under water.
> Realistic dark fantasy sculpture, highly detailed.

Negative prompt: `body, head, face, eyes, mouth, teeth, legs, feet, tail, whole creature, animal, fish, dragon, lizard, dinosaur, wing, bat wing, bird, feathers, hand, fingers, fan with a handle, circular shape, two fins, several rows, pedestal, base, stand, rock, plant, seaweed, water, waves, thick block, cartoon, cute, toy, glowing`

**Built, the lake-weed (its fronds cut apart, and laid two by two along the jaw and the ridge):
`s16d-bokrug-weed-p1-20261222`**, task `01a29e35-685b-720d-ad1c-81308488d2f8`, model `01a29e36-cd1e-7f02-b970-be92b8643318`,
GLB export `01a29e3a-41f5-786f-baed-287da1f2ba1d` (828,070 triangles).

> One single hanging bunch of dark lake-weed, as if just lifted wet out of still water: five or six long, separate,
> narrow, ribbon-like fronds of different lengths, all growing from one small knotted root at the top and hanging
> straight down side by side, each frond wavy at the edges, a little twisted, with a thin midrib and here and there a
> small oval float bladder, frayed at the lower end. Dark olive-brown, slimy. Long and narrow in shape, about four times
> as tall as wide. Nothing else: no rock, no water, no animal, no base. Realistic.

Negative prompt: `leaves, tree, flower, bush, grass tuft, coral, tentacles, hair, rope, pot, vase, rock, stone, base, stand, hook, bright green, glow, cartoon`

**Set aside, the first body: `s16d-bokrug-a1-20261222`**, task `01a29e35-13c8-752d-83c0-7ec85202ce44`, model
`01a29e37-8c93-7e46-b60f-9b69e1e01176`: it stood up like a toy monster on its hind legs, an animal in a costume and no idol.

> Bokrug, the great water-lizard god of H. P. Lovecraft's "The Doom That Came to Sarnath", full body, standing on all
> four legs, symmetric, facing straight ahead. One enormous, ancient, very heavy four-legged water-lizard, bigger than
> an elephant, like a sea-green stone idol that has come alive. A huge, broad, flat head, wider than the neck, held up
> and level on a thick, wrinkled neck: an extremely wide mouth that runs far back under the eyes, its thick loose flabby
> lips parted to show a dark throat, a broad tongue and rows of small blunt teeth; two large, bulging, blank, lidless
> pale eyes set far apart, with NO glow; a heavy hanging throat pouch. A long deep barrel of a trunk with a sagging
> belly crossed by broad bands, close above the ground. Four short, massively thick legs, splayed out to the sides with
> elbows and knees bent outward, clear of the body and of each other, each ending in a very broad webbed foot with five
> long spread toes and blunt claws, flat on the ground. One tall webbed fin, held up on thick blunt spines, runs in a
> single line from the back of the head down the whole back and on to the end of the tail, highest over the shoulders. A
> very long, heavy tail, thick at the root, flattened from side to side like a newt's, stretched out straight behind.
> Hide of worn pebbled scales with rows of round knobbed plates along the back and flanks, smoothed on the head like old
> carved stone long under water. Dull sea-green, darker on the back, paler on the throat and belly. Grim, terrible,
> realistic cosmic horror, not cartoon. No weed, no water, no rocks, no base.

Negative prompt: `wings, horns, tentacles, beard, feelers, whiskers, hair, fur, dragon, fire, long thin legs, standing upright on two legs, extra legs, six legs, curled tail, bent tail, thin tail, tail touching the body, head turned aside, glowing eyes, water, waves, rocks, plants, seaweed, moss, stone base, pedestal, plinth, rider, saddle, jewellery, armour, cartoon, cute, toy, frog`

**Set aside, the second body: `s16d-bokrug-a2-20261222`**, task `01a29e3a-345f-7b03-b6fe-c0b4ef766bfb`, model
`01a29e3c-0a80-77c8-935f-0958d080ad7a`, GLB export `01a29e3c-99cd-720e-bcbd-a60dc6ea6896`: a plain crocodile, narrow in the
snout, with low spikes for a fin, its hind feet off the ground and its tail bent. The brief wants a horror, never a plain
animal.

> A gigantic crawling water-lizard, a prehistoric amphibious reptile, full body, on all fours in the low sprawling
> walking stance of a crocodile or a Komodo dragon, symmetric, facing straight ahead. The body is stretched out long and
> HORIZONTAL: the back level with the ground, the belly just above the ground, the head carried forward in line with the
> back, the tail straight out behind; the whole animal is about five times as long as it is tall. Four short, very thick
> legs splayed out sideways, elbows and knees bent outward, all four very broad webbed feet flat on the ground with five
> long spread toes and blunt claws. A huge, broad, flat head like a giant salamander's, wider than the neck: an
> extremely wide mouth running far back under the eyes, thick loose flabby lips slightly parted on a dark throat and
> small blunt teeth; two large bulging blank pale lidless eyes set far apart on the sides of the skull. A thick wrinkled
> neck with a heavy hanging throat pouch. A massive, deep, sagging barrel of a trunk with broad pale bands across the
> belly. One tall webbed fin held up on blunt spines runs in a single line from the back of the head along the whole
> back and tail, highest over the shoulders. A very long heavy tail, thick at the root, flattened from side to side like
> a newt's. Worn pebbled scales, rows of round knobbed plates along the back and flanks, the head smoothed like old wet
> stone. Dull sea-green, darker on the back, paler on the throat and belly. Grim, ancient, terrible, realistic, museum
> reconstruction of an extinct animal.

Negative prompt: `standing upright, biped, two legs, sitting, rearing, arms, hands, godzilla, kaiju, dragon, dinosaur theropod, lizardman, vertical body, raised torso, wings, horns, tentacles, beard, whiskers, hair, fur, fire, long thin legs, extra legs, curled tail, bent tail, thin tail, head turned aside, glowing eyes, water, waves, rocks, plants, seaweed, moss, stone base, pedestal, plinth, rider, saddle, armour, cartoon, cute, toy, frog`

**Set aside, the second fin: `s16d-bokrug-fin-p2-20261222`**, task `01a29e4e-da3c-7e96-858f-c589dd0ef091`, model
`01a29e50-1725-7241-8832-d09bfc5b97c8`, GLB export `01a29e50-36f6-78cc-9d27-9c1c4ea124ac`: a skin folded like a boat, the
spines standing free of it.

> The spiny dorsal fin of a gigantic perch, the fin alone, cut from the fish along its base, standing upright on its
> long straight bottom edge, fully spread, seen exactly from the side. It is very thin and flat, like one stretched
> sheet of skin, no thicker than the spines that hold it. Twelve slender, round, separate, pointed spines stand in one
> single row, evenly spaced, leaning a little backward: the first short, the fourth and fifth the tallest, then each one
> shorter than the last in a long even slope down to a low end. One smooth, plain, leathery skin is stretched between
> the spines from the base nearly up to their tips; its upper edge dips in a smooth scallop between each pair of spines,
> with three or four small tears in the edge. The skin is closed and smooth, with only a few faint straight creases
> running from the base up to the edge. The spine tips stand a little free above the skin. The whole fin is about two
> and a half times as long as it is high. Spines dull pale stone green, skin dark sea-green, worn smooth like old wet
> stone. Realistic, clean, simple sculpture.

Negative prompt: `net, netting, lace, mesh, web of strings, roots, vines, branches, thick veins, large holes, thick block, thick slab, planks, boards, pillars, ribcage, comb, rail, beam, base, pedestal, stand, plinth, body, head, face, eyes, mouth, whole fish, whole creature, tail, wing, bat wing, bird, hand fan, handle, feather, leaves, seaweed, plant, water, waves, rock, two fins, several rows, cartoon, cute, toy, glowing`

**Set aside, the third fin: `s16d-bokrug-fin-p3-20261222`**, task `01a29e52-0743-7ccd-8bd0-367f25d5bd44`, model
`01a29e54-93ec-78b7-a130-8a6891ffeaa3`, GLB export `01a29e55-279f-7c19-b4aa-d3795e02e9bc`: one tall three-cornered sheet
hung from a mast, like a ship's sail, with no spines through it.

> The tall dorsal sail of a giant sailfish, the sail alone, taken off the fish, standing upright on its edge and
> perfectly flat, like an open paper fan or a ship's sail seen exactly from the side. One single thin, flat, straight,
> upright sheet of smooth leathery skin, longer than it is high, stiffened by twelve slender, rounded, upright spines
> that run through it from its straight, level bottom edge to its top edge, evenly spaced, leaning a little backward,
> each ending in a short free point just above the skin. Its outline is low at the front, rises quickly to its greatest
> height at the fourth spine and then falls in one long even slope to a low end at the back. The top edge dips in a
> shallow scallop between every two spines and is a little torn in three or four places. The skin is closed, smooth and
> plain, and both sides are alike. Spines dull pale stone green, skin dark sea-green, worn smooth like old wet stone.
> Realistic, clean, simple sculpture.

Negative prompt: `bent, folded, curled, rolled, curved sheet, boat, bowl, pod, leaf, shell, double wall, two sheets, hollow, net, netting, lace, web of strings, roots, vines, branches, thick veins, large holes, thick block, thick slab, planks, boards, pillars, ribcage, comb, rail, beam, base, pedestal, stand, plinth, body, head, face, eyes, whole fish, whole creature, tail, bat wing, bird, handle, feather, seaweed, plant, water, waves, rock, cartoon, cute, toy, glowing`

## Built (Phase 16d, 2026-12-22)

Built and drawn under `?models` and `?spawn=bokrug`: the horror's budget (13,989 / 6,800 / 2,999 triangles, two pages of 1024
px, 57 texels to the metre over the whole of him and near twice that on his head and his jaws), 79 bones, 32 clips (2,759
frames), four shapes of the skin, 3.5 MB. Three Tripo pieces, above, are made one here; how they are cut, laid and joined, and
the skeleton, weights, clips and paint, are this repository's (`bokrug.py` the tables and the rig, `_body` the joining, `_fin`
and `_weed` the two parts, `_skin` the weights, `_charts` how the hide is cut for its page, `_morphs` the shapes, `_paint` the
two pages, `_ways` how he is keyed, `_clips` the life, `_blows` the blows, `_fall` his staggers, his coming, his waking and
his end).

- **The body** (`bokrug_body.py`), eleven metres from the muzzle to the tail's tip. Tripo's stiff sail is cut off along the
  back and the feelers under the chin with it. The muzzle, as narrow from above as a crocodile's, is widened and blunted to
  the loose broad mouth of the beings that worshipped him; the head is grown 1.22 times, the blank eyes made to bulge, the
  tail made half as long again, deeper, and drawn to a point.
- **The fin** (`bokrug_fin.py`). Tripo's planks are thinned to a fin's thickness and the net of strings between them closed
  into one skin; the ten spines' heights are drawn again, so that it rises from the skull and stands highest over the
  shoulders, and its fore edge is cut back. Each spine is a bone: turned back they lie along him, stood up they stretch the
  web.
- **The lake-weed** (`bokrug_weed.py`): "an exceedingly ancient idol coated with seaweed". Four of the bunch's fronds are
  taken singly, straightened each on its own line, pressed as wet weed lies and cut to a ruffled strip, in Tripo's own
  colours. A beard of them along the jaw and a lock at the back of the skull hang free, on three bones each; the rest are
  thrown over the shoulders, the flanks and the root of the tail, two by two from one root, and only their ends swing.
- **The bones**: a sprawling quadruped (`jointed.py`: his forelegs are its arms); eight along the trunk and the head, eight in
  the tail, five to a foreleg and three to a hind leg, ten in the fin, thirty-seven in the weed.
- **The shapes** (`bokrug_morphs.py`): `pouch` (the throat filled, as a frog's is before it calls), `breath` (the flanks and
  the belly), `eyes` (drawn down into the head, as a frog draws its own to swallow) and `wake`, which is no shape at all: the
  page turns with it, from the jaws back over the length of him.
- **Two carriages.** *The idol*: flat along the ground, the elbows as high as his back, the fin laid, the tail dragging, the
  eyes blank. *Woken* (from half his life): high on his forelegs and their toes, the fin standing, the throat working, the
  tail off the ground and sculling. What both phases play is made twice (`<clip>@1`). Woken he stands 0.6 m further forward
  on the ground he keeps (`ONWARD`): the idol's head lies low over the front of it, but with the head lifted a blade swung
  from there fell short of his breast. His claws now stand at its edge.
- **Its motion, the idol.** It lies still and is not stone: the weight goes over from one side to the other, the throat works,
  once in the round the head comes about to look and once he swallows, the eyes going down. The walk (2.7 m a cycle) is a
  newt's: a hind foot, the forefoot of its side, the other hind, the other fore, the trunk bent from side to side between
  them. When he comes on he goes at a lizard's trot (3.2 m), the feet of a diagonal all but together: at his 3 m/s the game
  plays nothing else.
- **Its motion, woken.** He will not be still: he dips on his forelegs and heaves up again, twice, as a lizard does before
  another. The walk is 3.0 m a cycle and the trot 3.5, the belly clear of the ground and the tail swung behind. In both phases
  he turns in two placings of each foot to a quarter of the way, the trunk bent round after the head, the tail last.
- **Its blows.** *The jaws*: the head is drawn back over his right shoulder with the jaws open, and thrown across to his left;
  they shut on the last frame of 36–41, and he swallows. *The rush*: laid flat, the rump working as a cat's does, and then the
  whole of him over the ground at a belly-low crawl, two strides in a third of a second (47–63), each forefoot up and away
  before the hind foot of its own side lands. He digs his forefeet in, and that throws him into *the whirl*: once round to his
  left, and the tail comes round after him like a flail, level, at the height of a man (18–24). *The mire*, the idol's alone:
  the right forefoot is lifted high, slapped down flat on 35 and pressed, and "the marshy shore" wells up. *The flood*: he
  heaves himself up on his hind legs, the forefeet hanging and the throat filling, hangs there, and lets the whole weight of
  him fall (50). *The doom*, woken: he sinks flat and drinks the lake, his throat and his flanks swelling, the tail drawn
  round him and the fin shivering, while "weird lights" come in to him from all round, low over the water
  (`src/data/blowAir.ts`); and it *bursts* out of him, heaved up, the jaws wide, all of the throat let go (18–24).
- **His arrival** (`arrive`, 400 frames, begun with the scene; `bokrug_arrive.py`). He lies as his idol lay, "half buried in the rushes"
  and "coated with seaweed" (half of him is in the ground since 2026-12-23), his chin on it, and might be stone. At 99 the eyes come up
  out of the head; at 108 it croaks, the throat blown out twice; he looks to one side and to the other; on the long call at 192 he comes
  up out of the marsh on one foot after another, the fin half up; and he is down again with his face on you when he is named, at 336.
- **The change of phase** (`phase`, 164 frames, no blood: he has none yet to shed). He stops, all but stone again. From 18 it
  strains and shudders in him, the throat pumping three times and harder each; at 62 it breaks from the jaws, thrown open to
  the sky, and runs back over him, sea-green stone gone to wet green hide, until 118. The forefeet are stamped down under him
  and before him, one (82) and the other (96), the fin goes up spine by spine from the skull, each a little past where it will
  stand, the tail lifts and lashes, and the hind feet come up after him (108 and 121): he has gone forward 0.6 m at whoever
  stands there. What plays under it is the idol's until frame 122 (`swap`).
- **His death** (80 frames). The last cry stops in his throat, the forelegs go from under him and he is down on 32; the fin is
  laid, its hind end first, the tail falls, and he lies as his idol lay, the living colour drawn back up him to the jaws. Over
  the same frames the game sets him, sea-green stone from the feet up (`sets`, `src/data/bossDeathsDeep.ts`), all of him by
  44; then he wears away from the top and goes down 0.8 m: "half buried in the rushes". Idol, god, idol.
- **Invented, to fit**: every blow's staging and every act, for the tale shows him doing nothing; the trot; the mouth and the
  eyes of the beings of Ib; of the woken god, a newt's blotches, its clay-yellow belly and the rust along the web, and the
  eyes opened with a slit in them.
- `check.py` is clean. Said to be loose: the `weed`, which lies on the hide it is set in, and the `fin`, which is laid along
  the back in folds.

The pages are Tripo's textures found again on the joined skin, kept as light and dark only (its painted light taken out) and
coloured here. *The idol*: stone `#4e6c59`, worn to `#6c8671` where water would wear it, the veins `#859a80`, the cracks
`#1f2a24`, the slime of the lake `#39452a` on what faces up and in every hollow. *The god*: a back of `#1c332c`, flanks
`#3d6a52` blotched `#15241f`, limbs `#35594a`, throat and belly `#6d7251` with patches of `#836338`; the web `#76853e`, its
edge `#84502a`; the mouth `#7a2a2c`, the teeth `#b9ad84`; the eyes `#7c9040` with a slit, unlit. The weed `#181f12` to
`#434a20`. The palest were brought down after the first look in the game: by the investigator's lantern the stone and the
throat burnt to white. Nothing on him is lit: the lights are the doom's. (Since 2026-12-28 the idol alone is coloured so; of the god
only his eyes are.)

## Proof (drawn offline from the built model; without the game's light, its stone and its water)

- ![The idol and the god, from all round](bokrug_turn.png)
- ![His head in both phases, the jaws, the swallow, the croak; a forefoot from three sides](bokrug_face.png)
- ![What he does when he strikes nothing: lying, walking, running, turning, struck, staggered; the idol, then woken](bokrug_clips.png)
- ![Every blow, eight frames each](bokrug_blows.png)
- ![His coming and the change of phase](bokrug_phase.png)
- ![His fall](bokrug_death.png)

## Proof, from the running game

By moon and by lantern under the Dreamlands' sky, beside his sprite; each blow at the frame it strikes or looses on, with its
effects; the change of phase and his fall. (The dark blocks behind are the arena's own.)

![Bokrug in the running game](bokrug_game.png)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 11 blows (each phase's taken apart), 10 were quicker than a body of 5 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `bokrug_flood`
lands on frame 97 (was 50), `bokrug_lunge` lands on frame 86 (was 47), `bokrug_jaws` lands on frame 61 (was 36).

Heard: its breath; its bellow; the fin along its back; the water-lizard's limbs heard coming, and its weight on the lake's
shore.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`bokrug`, 2048 px a side), on one sheet of 3712 × 4064: 202 texels to
the metre where the baked page had 67. For the idol of stone it wears `bokrug_base` and `bokrug_laid_base` over them. The pieces laid on it many times, and
the triangles that no cut could put right, 32 % of its surface, wear a picture sampled anew from the originals' own colours (`bokrug_laid.jpg`). Cut along the
picture's islands, its three levels have 25,180 / 12,934 / 6,401 triangles (they had 13,989 / 6,800 / 2,999); shape, bones, clips and hurt shapes are as they
were. The file is 2,900 kB (was 3,507). Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/bokrug.py`): Where Sarnath had stood “now crawled only the detestable green water-lizard” (The Doom that Came to Sarnath), and his
idol was “sea-green”: he came a slate blue, grey at the legs and the tail. The hide goes sea-green, darker along the back; the belly, the claws and the teeth
stay what they are, the teeth a little lighter: they are what he strikes with. The mouth behind them, nearly black, is let up until its own dark red is seen.
The underside, which the generator had left in its own shade, is as light as a belly is, the jaw with it. The web of the fin is "yellow-green between pale
green spines" (docs/creature_models/bokrug.md); it came the dark teal of deep water, and as good as black in the game. The spines go a breath toward the hide
they grow out of. “an exceedingly ancient idol coated with seaweed” (The Doom that Came to Sarnath): "dark olive-brown" (docs/creature_models/bokrug.md), and
all of it; one frond came as pale as straw, with white crumbs at its end.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The generator made the living lizard, so its picture is the woken god's, and there the painter draws only the eyes, which the generator left blank: a dull green gold
with a slit (`EYES` in `bokrug_wear.py`). An idol's eyes may be blank. The idol is still the painter's: he cuts it out of that picture's own light and dark, wart by wart,
at its full grain, in the stone, the veins, the cracks and the slime told under "Built". The blotches, the clay-yellow on the belly and the rust along the web, which
were the old page's, are on neither now. Each strand of the weed is one of the generator's fronds straightened along its line, and the fin and the weed are laid anew
on their own uncut triangles (`ANEW`).
