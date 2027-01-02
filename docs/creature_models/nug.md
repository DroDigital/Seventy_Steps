# 48. Nug

[Phase 15 attack review](../CREATURE_REVIEWS.md#48-nug) · `nug` · great old one · built (Phase 15d, 2026-12-21)

In [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) “The ceremonies of Nug and Yeb sickened him
especially” and Zamacona withheld a description. This is evidence for the cult, with no anatomical detail to override
the current paint. Judge Nug in the [same fight as Yeb](../CREATURE_REVIEWS.md#the-black-ziggurat-as-one-fight).

| The tale says | The sprite says | The model does |
|---|---|---|
| A temple and rites | Low, wide-set limbs, pale folds and a dark vertical cleft. Frames 2297, 2310, 2306, 2310m, 2302, 2303. | Give the ivory-pink hide weight. A vertical maw opens along the front. Preserve the dark red interior against the black ziggurat. |
| No count of eyes or limbs | Two bent projections rise above the back. One arm comes up beside the open maw. | Flexible feelers, three small inset eyes per recipe, two weight-bearing forelimbs and short rear supports. The far silhouette reads by stance and cleft. |

## Body, contact and motion

**H / R / aim** 5.810 / 1.960 / 2.940 m. Attack height 4.900 m, `k` 2.579. 4,500 HP, 1,100 poise,
damage 49, speed 2.4 m/s, aura 5, sanity damage 12. Keep the note about sleeping in the dark.

Fit a generated trunk around a lined vertical mouth. Two independent lips meet at `maw`. Give each forelimb a wrist,
`fistL` and `fistR`, and the haunches a low `rump`. Let the crown feelers lag the head, curving in separately on
the roll. Use side-fold swell for the burst and `throat` for the drone. The mouth breathes in uneven pulses. The forefeet
bury their weight before the hind legs follow. The turn is a three-point pivot. Make the roll travel with the root,
keeping the mouth protected and the contact on the shoulder. Keep killing splits in the side folds, black blood.

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. The low shot catches the first breath at 0.1 s, the rise at 1.2 s and
  the croak at 1.8 s. Leave room for the second silhouette as the caption names the pair at 3.5 s. Name at 5.8 s.
- At half health the maw folds almost shut and both feelers retract as darkness comes. Show a large pale back in the
  roll and a broad chest for the burst. Keep the partner’s warnings readable beneath the forelegs.
- `bossDeathsDeep.ts` divides the body into cells. Let the first cleft split again. Use the existing pale brood
  from 0.20 to 0.85 and squeak at 0.50 of the fall. The falling pieces confer no new targets. Check the death with Yeb
  still attacking and with Nug last.

## Invented, fitting

The attack uses of the feelers, folding mouth, split and brood follow the game’s paint, moves and death. The
back’s pale knots swell in order to cue the boils. No new organs or progeny attack. The old cloud-like prompt
cannot explain the current forelimbs, maw or double pound.

## Page and paint

On the 1024 px page group the pink-ivory skin into large folds. The deep red cleft needs a dark lip
on either side so it still reads during the burst. Keep the pale knuckles distinct against the belly in
the first pound. Fit the eyes, mobile lips and feelers separately. Check the underside during the roll. (The plan; what it wears is
told in the last section.)

Draft Tripo prompt for the trunk and supports

> One squat, wide, pale creature bearing its weight on two heavy bent forelimbs and short rear supports.
> Irregular ivory-pink folds cover a low rounded trunk. A deep vertical mouth with a dark red lining divides
> the front from top to bottom. Relaxed low stance, forelimbs separated from the belly. No human face,
> horizontal jaw, smoke, pedestal or second creature.

## Reference synthesis (2026-12-21, Phase 15d)

Before the first generation, 46 pieces about the twins from DeviantArt and ArtStation were studied (kept in the scratchpad, never
committed). AI pieces, humanised, cartoon and parody pairs, abstract emblems, temple scenes and blurred thumbnails were left out. Fourteen
pieces by thirteen hands clearly show the twins: Hartemission's *183 Nug and Yeb*, Astanael's black and red twins, Loneanimator's
and ObscurelyLit's yin-yang pairs, jsantiagogutierrez's hoofed pair, HenryTeh8th's pencil pair, hubertspala's *DD#7* and his 2018
pair (shown on two sites), IronImage's ribbed beasts, markusmanson, KejnaArtwork, Tillinghast23's *Nug* and *Yeb*,
GameOverDarkside's twins and KoTnoneKoT's *Yeb*. The text the RPG gives them, quoted in one: "Two horrid nebulous masses of
shape-changing vapour from which eyes, tentacles, maws and hooves emerge; somewhat like Shub-Niggurath". The settled form is a
complementary pair, one pale and one dark, but no single shape.

The first build (`a2`, a headless pale ape with a vertical maw) was not weird enough for the author: "it should look more weird
like yeb and in the references, both could need some extra parts like tentacles/appendages". The author chose five black-and-white
pieces as the best (2026-12-21): hubertspala's *DD#7*, IronImage's pair, Tillinghast23's *Nug* and *Yeb*, and
jsantiagogutierrez's pair. The design keeps what they share:

- **A mass, not an animal.** No head and no face. The body is a heaving lumpy mass in swollen lobes and deep folds (hubertspala,
  Tillinghast23, IronImage), low on its limbs.
- **The vertical maw.** A dark slit opening down the front of the mass itself (hubertspala's *DD#7*, the painted frames), with
  long uneven teeth (Astanael, KejnaArtwork) and a wet red inside.
- **The crown.** Ringed, segmented tentacles rising from the top among hooked horns curving forward (Tillinghast23's *Nug*;
  tentacles out of the back in IronImage and jsantiagogutierrez). They are built in code on chains, so they move, and dressed in
  a tentacle generated alone (the part `p1`): six crown feelers in place of the sheet's two.
- **The eyes.** Clusters of big glossy black globe eyes (Tillinghast23), and eyes on stalks (hubertspala): seven over the maw
  in the body, and two stalked eyes on the crown, an eye stalk generated alone (the part `p2`) laid on chains.
- **The hanging tentacles.** Short tentacles hanging off the flanks and under the belly (hubertspala, KoTnoneKoT), dressed in
  the same part `p1` on chains of their own.
- **Claws and hooves.** Heavy forelimbs ending in hooked black claws (Tillinghast23's crab claws, IronImage); short hind legs on
  cloven hooves (jsantiagogutierrez, Hartemission; Shub-Niggurath's line).
- **The hide.** Pale ivory-pink, warty and bumpy (Tillinghast23), swollen pale knots along the back for the boils, gill-like
  slits along the flanks for the burst.
- **What makes it frightening.** Size and weight, the maw opening down a body with no face, and the crown never still.

Every added part is generated with Tripo, as always (the author, 2026-12-21: "extra parts should be generated with tripo like
always"); only its chains are code. The sheet's "two crown feelers" and "three small inset eyes" are overridden by the author's
word above (docs/DECISIONS.md).

## Tripo

Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own skeleton, the body brought with `tripo_body.py --ahead`),
our own decimation to 19,000 / 9,000 / 3,600 triangles (a horror's budget raised as Mother Hydra's was, for the twelve chains its
parts are laid on) on a 1024 px page (triangles and page: overtaken by the last section). Three generations of the five allowed for the body:

- `s15-nug-a1-20261221` (task `01a29663-e871-7922-91fc-e729ddfd7766`), the sheet's draft prompt made fuller: a gorilla with a head.
  Set aside.
- `s15-nug-a2-20261221` (task `01a29666-e727-75f2-9418-05f4b85232b5`), the head and the ape refused: a headless pale ape with a
  vertical maw. Built first, then set aside at the author's word ("it should look more weird like yeb and in the references").
- `s15-nug-a3-20261221` (task `01a29671-0af6-7dba-9db1-8938c16431fa`, GLB export `01a29675-aa11-7640-9004-c3736288d282`), from the
  Reference synthesis above. **Kept.** The prompt, sent exactly:

> Nug, one of the twin blasphemies of K'n-yan, spawn of Shub-Niggurath: a headless nightmare god-beast, a heaving shapeless mass of
> pale ivory-pink flesh crouched low on four limbs, wider than it is tall, its lumpy hide bulging in irregular swollen lobes and deep
> folds like something half melted. It has no head and no face. The front of the mass is split from top to bottom by one enormous
> vertical mouth, a tall upright slit held slightly open, two thick dark fleshy lips on the left and the right lined with long uneven
> teeth, the inside wet dark red. Clusters of glossy black globe eyes of many sizes bulge from the flesh all over it: a great cluster
> of seven above the top of the mouth and smaller clusters on the shoulders and flanks. A crown of curved bony horns hooking forward
> rises from the top of the mass, with round wet fleshy sockets between them. Long gill-like slits and folds run down both flanks;
> rows of swollen pale knots and boils along the back. Two massive bent forelimbs set wide apart, well clear of the mouth, ending in
> heavy knuckled hands with long hooked black claws planted on the ground; two short thick hind legs ending in cloven hooves.
> Symmetrical front-facing low stance. Alien flesh, nothing like an ape or any known animal. Dark, menacing, realistic creature
> design.

  Negative prompt: `head, face, skull, neck, nose, ears, chin, gorilla, ape, monkey, bear, frog, human, horizontal mouth, jaw, tongue,
  tentacles, cartoon, cute, toy, pedestal, stone base, statue, wings, tail, fur, smoke, slime puddle, extra creatures, glowing eyes,
  jewellery` (tentacles refused in the body: they are its parts, below)

Its parts, each generated on its own (a first try and up to two retries a part, §13), each kept at its first try and laid on chains
in code:

- **The tentacle** `p1` (`s15-nug-tentacle-p1-20261221`, task `01a29671-1601-7505-bacd-a0cedd80dd57`): "A single long monstrous
  tentacle laid out straight along its length, thick at the root and tapering steadily to a thin pointed tip. Pale ivory-pink lumpy
  flesh in swollen ring segments with darker pink creases between them, warty, slightly wet, with a few small glossy black globe eyes
  set along its upper side and two rows of small pale suckers along its underside. The root end cut off flat. No base, no ground.
  Lovecraftian horror, realistic, isolated object." It dresses the six crown feelers and the four hung tentacles.
- **The eye stalk** `p2` (`s15-nug-eyestalk-p2-20261221`, task `01a29672-0dfe-718d-a88b-2573902b8224`): "A single long fleshy eye
  stalk laid out straight along its length, a thin ringed stalk of pale ivory-pink warty flesh, thick at the root and narrowing,
  ending in one large round glossy black globe eye set in a swollen fleshy socket at its tip. The root end cut off flat. No base, no
  ground. Lovecraftian horror, realistic, isolated object." It dresses the two stalks on the crown.

## Built (2026-12-21, Phase 15d)

**Its skeleton** is its own, 95 bones: a trunk of four (the low hips, the back, the chest, the domed crown with the eye cluster),
the maw's two lips on hinges at its sides and its red inside (`throat`), the ridge hanging before the maw in three (`beak0`–`beak2`,
swung forward at its root only as far as keeps its tip 0.18 m off the ground, eased from one way of clearing it to the other where
two cost alike), a fold in each flank and four knots down the back (these swell), each forelimb from collar to clawed hand, each hind
leg from hip to hoof, and the chains of `nug_tentacles.py`: six crown feelers (the crown's two tallest leant out and curled over, so
no tip stands above the 7 m its sprite's frames allow), two eye stalks, four hung tentacles. The bulk is carried 0.3 m lower than it
was made, so its limbs stand bent with slack to bear it; a hand turns off its forearm by 75 degrees and about it by 30 at most, the
author's wrist rule. 20 clips.

**Its blows** are those of the game's data (§48's reshapes were already in `bossMovesDeep.ts`), each from the part the review named
(`check.py` holds it in the hit sphere on every active frame): `nug_maw` from the lips' meeting at the foot of the slit, the forelegs
folding and the mass pitched down onto the prey, the lips closing slowly from the sides; `nug_pound` from the left knuckles, the
fist raised above its own shoulder in the hold (the right arm bearing it, open) and coming down palm first before the left foot;
`nug_pound_2` from the right knuckles, rolled through behind the fist with the elbow bent; `nug_roll` led by the right shoulder,
the feelers tucked and the ridge folded over the shut maw; `nug_burst` from the side folds thrown open after the flanks are crushed
in; `nug_rumble` the rump dropped between the hind feet; `nug_drone` the throat pulsing in a narrow opening while the feelers rise;
`nug_boils` the back's knots swelling one after another and bursting in pale flecks. The change of phase is a convulsion up the mass,
the maw folded almost shut and the feelers drawn in (`snd_clench`, `snd_out`); its arrival heaves as the ground breaks (`snd_heave`).
Its sounds are the library's (`fleshStrain`, `deepHeave`): no new recording.

**Its arrival** (`arrive`, 460 frames, begun with the scene; remade 2026-12-23, `nug_arrive.py`). No tale shows Nug or Yeb; both are worshipped
under the ground, at "the underground shrines of Nug and Yeb", and are never named apart. So the mound is its back, and breathes; the ground
breaks; the fists come over the edge one after the other and haul the rest out; it turns its head to where its twin is coming up and calls
to it; and only then brings the maw round and opens it. All of it invented to fit.

**Proof.** `check.py nug` is clean: nothing passes into the body on any clip; its phase and death are said (advisory). Its feelers
and hung tentacles are loose parts (`LOOSE_PARTS`). The first pound's flank web, the skin drawn between the raised left forelimb and
the flank in the hold, is still there: weighted as well as it could be (`SOFTEN`), it is for the author's eye.

## What I could not judge

Its stiffness only in small pictures (the clips' frames at 512 px), never in the running game; its fight beside Yeb only by the bot.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 8 blows (each phase's taken apart), 6 were quicker than a body of 5.8 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `nug_roll`
lands on frame 62 (was 47), `nug_pound` lands on frame 45 (was 35), `nug_rumble` lands on frame 39 (was 30).

Heard: flesh clenching before each blow, the breath let out after it, and the weight of him as he rolls and pounds.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`nug`, 2048 px a side), on one sheet of 3840 × 4024: 190 texels to the
metre where the baked page had 57. The pieces laid on it many times, and the triangles that no cut could put right, 21 % of its surface, wear a picture
sampled anew from the originals' own colours (`nug_laid.jpg`). Cut along the picture's islands, its three levels have 36,416 / 18,346 / 8,880 triangles (they
had 19,000 / 9,000 / 3,599); shape, bones, clips and hurt shapes are as they were. The file is 2,919 kB (was 2,443). What no generator made of it, 1 % of its
surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no
further than this (`tools/creatures/mends/nug.py`): The wet red lining within its two long slits of a maw is there in the generator's picture, but so dark
that by moon and lantern both slits stood black. "Preserve the dark red interior": that lining alone is lit, and its red with it, every fold of it as it was;
the lips, the teeth and the pale hide stay.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The feelers, the hung tentacles and the eye stalks wear their own originals, sampled anew along their chains. They are no longer drawn to the colour of the
body's hide: the tentacles are rose with dark creases and small black eyes, and leave the ivory-pink body as a darker thing. The dark lip that was painted
down either side of the cleft, and the flat red over the whole throat, are gone with the old page.

The painter lays only the eyes on the flat ends of the two stalks: the generator's own, lid, white and iris, as it made it on that stalk (`_seeing` in
`nug_paint.py`, since 2027-01-02). None of it is lit of itself. No eye light is given to it in `src/data/eyeLights.ts`.

Seen and left: each stalk has two eyes, for the one Tripo AI modelled on it looks out of its side and back. That lies in how the stalk was cut and set
(`nug_tentacles.py`), which left a flat disc ahead, black until now. If the stalks are laid again, turn them so that the modelled eye looks ahead. From straight ahead by moon the two slits of the maw are still dark; the red is seen best from a quarter.
