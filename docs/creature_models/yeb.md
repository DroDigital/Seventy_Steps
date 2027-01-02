# 49. Yeb

[Phase 15 attack review](../CREATURE_REVIEWS.md#49-yeb) · `yeb` · great old one · built (Phase 15d, 2026-12-21)

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) lists “the temples of Yig, Tulu, Nug, Yeb,
and the Not-to-Be-Named One”. The ceremonies go undescribed. Neither that passage nor the list of gods in
[Out of the Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx) supplies an anatomy or a fire attack.
Read [the pair together](../CREATURE_REVIEWS.md#the-black-ziggurat-as-one-fight).

| The tale says | The sprite says | The model does |
|---|---|---|
| No shape given | Tall, divided upper body, dark ridges around a warm cleft. Frames 2314, 2327, 2323, 2327m, 2319, 2320. | Keep the narrow, high stance. Separate two ridged plates over the red interior, with one small eye per recipe. |
| No limb count | Tapering limbs splay below the opening in the front strike. | Six flexible members per recipe. Four support the body and two hang loose. The front pair of supports can briefly lift to help the sweep. |

## Body, contact and motion

**H / R / aim** 5.460 / 1.680 / 2.940 m. Attack height 4.900 m, `k` 2.579. 4,200 HP, 1,100 poise,
damage 69, speed 2.4 m/s, aura 5, sanity damage 12. Keep the note on sweeping before the door.

Fit a narrow generated centre to six individually keyed chains. Give `lashL` and `lashR` enough folded length to
unwind without scaling the trunk. At rest one tip searches while the ridges move apart by a finger’s breadth.
Walk across two diagonal pairs. A turn plants the rear pair and brings the free limbs around late. Anchor `cleft`
between the plates and `lip` just inside it for both volleys. Keep the opening visible between the two casting limbs.
Black blood. Split at the dorsal seam on a killing cut. Preserve all attacking limbs through the live phases.

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s from the opposite side to Nug. Lift on the 0.1 s rumble. The cleft
  opens at the 1.4 s bellow, then the 2.0 s embers rise. Check the 3.6 s twin caption and the name at 5.8 s.
- At half health let both inside edges fold down over the eye for the darkness hook. Reopen low to warn of the bog,
  high to throw embers. Retain the five-line tell for flame in both phases.
- `bossDeathsDeep.ts` drains from the rim inward. Withdraw the six ends in sequence, lowering the core last as
  the black drops fall from 0.10 to 0.90 of the fall. Keep the floor and Nug visible. Check both kill orders.

## Invented, fitting

The arrangement of the six limbs and the plates channelling the fire are interpretations of the current paint
and fight. The hand-shaped projectiles repeat the game’s `hand` motif. Give the limbs tips that briefly fork on a
cast and relax. Avoid adding permanent human hands, a torch or another light source.

## Page and paint

(As planned. It wears the pictures of its four generated pieces since 2026-12-28: the last section.)
Run the dark ridges down the 1024 px page, preserving a thin warm edge where each plate opens onto
the red interior. Keep the tip of each working limb readable against the floor through the veil. Build
all six limbs separately, with the same ridge spacing at the joins. Test the cleft from behind Nug.

Draft Tripo prompt for the centre

> One tall narrow organic trunk divided into two tapering dark plates. Rough raised ridges run up the
> outside. A warm red inner surface is just visible between the parted halves. Taper the lower body to a
> compact root for attaching limbs. Upright quiet pose. No attached limbs, human face, flame, glow or base.

## Reference synthesis (2026-12-21, Phase 15d)

The same study as Nug's ([its sheet](nug.md#reference-synthesis-2026-12-21-phase-15d)), and the same five black-and-white pieces
the author chose as the best: hubertspala's *DD#7*, IronImage's pair, Tillinghast23's *Nug* and *Yeb*, and jsantiagogutierrez's
pair. The author kept Yeb's generated body (`a2`, the black pod) and asked for more: "both could need some extra parts like
tentacles/appendages". The design keeps:

- **The black twin.** Dark where Nug is pale (Astanael, GameOverDarkside, Hartemission's black and red pair). The body is a
  tall black pod of two thorned plates, ridged like wet insect shell, rising into two hooked crests. Between the plates a red
  cleft holds one great lidless eye and rows of small teeth: the painted frames' plates and warm cleft.
- **The hanging mass.** A skirt of ringed tentacles hangs from under the pod (Tillinghast23's *Yeb*, KoTnoneKoT's crimson mass).
- **Clawed limbs.** Segmented limbs end in long hooked talons (Tillinghast23's *Yeb*): the sheet's six members, four supports
  and two lashes (`lashL`, `lashR`), each dressed in a tendril generated alone (the part `p1`, black ridged rings with thorns and
  a hooked claw).
- **The trunk.** One thick ringed trunk hangs from the middle of the underside and curls at its end (Tillinghast23's *Yeb*),
  dressed in a trunk generated alone (the part `p2`'s retry `r1`); the skirt's six whips are dressed in a whip of their own
  (the part `p3`).
- **What makes it frightening.** Its height and narrowness, the cleft opening on the eye, and limbs that never stop searching.

Every added part is generated with Tripo, as always (the author, 2026-12-21); only its chains are code.

## Tripo

Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own skeleton, the body brought with `tripo_body.py --ahead`),
our own decimation to 19,000 / 9,000 / 3,600 triangles (a horror's budget raised as Mother Hydra's was, for the thirteen chains its
parts are laid on) on a 1024 px page. Two generations of the five allowed for the body:

- `s15-yeb-a1-20261221` (task `01a29663-f656-7479-b325-169ea1c4b068`), the sheet's draft prompt made fuller: a tall closed pod
  standing on little feet. Set aside.
- `s15-yeb-a2-20261221` (task `01a29666-fb8f-796f-8339-334791c1a0fb`, GLB export `01a2966a-01e5-76c9-82f3-1d10b225cb95`). **Kept.**
  The prompt, sent exactly:

> Yeb, one of the twin blasphemies of K'n-yan, the black twin: one tall narrow upright organic trunk like a monstrous seed pod or a
> pair of closed beetle wing-cases standing on end, divided down the front into two tall tapering black chitinous plates. Heavy
> raised bony ridges run up the outside of each plate, each ridge set with a row of short thorns, and the tops of the two plates
> rise past the body into two uneven hooked crests that curl forward like claws. Between the parted plates a narrow vertical cleft
> shows wet dark red inner flesh, a single large round lidless eye deep inside it at two thirds of its height, and rows of small
> sharp teeth along the inner edges of both plates. The lower body tapers to one blunt knotted stump cut off flat, with nothing
> under it. Upright quiet pose. Natural organic surface, glossy black like wet insect shell. Dark, menacing, realistic creature
> design. No attached limbs, no legs, no feet, no arms, no tentacles.

  Negative prompt: `cartoon, cute, toy, pedestal, stone base, stand, statue, carving, engraved pattern, glyphs, limbs, legs, feet,
  toes, arms, tentacles, human face, flame, glow, spread wings, flower, plant, extra creatures, jewellery`

Its parts, each generated on its own (a first try and up to two retries a part, §13), each laid on chains in code:

- **The tendril** `p1` (`s15-yeb-tendril-p1-20261221`, task `01a29671-2114-7d49-b81d-7b447a6634bb`), first try, kept: "A single long
  monstrous tendril limb laid out straight along its length, thick at the root and tapering steadily to a thin end, made of glossy
  black chitin-like hide in ridged ring segments like wet insect shell, short black thorns along the ridges, and ending in one long
  hooked black claw at the tip. The root end cut off flat. No base, no ground. Lovecraftian horror, realistic, isolated object."
  It dresses the four supports and the two lashes.
- **The trunk** `p2` (`s15-yeb-trunk-p2-20261221`, task `01a29672-190d-7719-9397-57c4d71dfff8`): a ringed trunk, but hollow, an
  open hose at its tip. Its retry `r1` (`s15-yeb-trunk-p2r1-20261221`, task `01a29675-a626-76ad-b524-3d4386e374ca`) asked the same
  "solid flesh all the way through … the tip is closed and rounded", with `hollow, tube, hose, pipe, open end` refused: kept.
- **The whip** `p3` (`s15-yeb-skirt-p3-20261221`, task `01a2967d-cb3c-72d5-9666-de8fe0995ebe`), first try, kept: "A single long thin
  monstrous whip tentacle … glossy wet black hide in narrow ring segments, a row of small dark red sucker mouths along its underside
  and a few short black hooked barbs along its upper side." It dresses the skirt's six whips.

## Built (2026-12-21, Phase 15d)

**It floats.** The author asked "Should yeb float with just moving tendrils hanging down which also attack?"; floating was
recommended and built (docs/DECISIONS.md): the pod is lifted off the ground (`yeb_body.py`), held up on its four supports, which
touch down and step (`OWN_STEP`: clicks, two fore and two hind), and lift in its big blows; the two lashes hang free and do the
striking; the trunk and the six whips of the skirt hang from the root under it and sway (the game's springs). The body stays within
the cane's light reach (`tests/hurtShapes.test.ts`).

**Its skeleton** is its own, 85 bones: the pod in three (the low half over the root, the upper half with the cleft and eye, the crown
between the crests), each plate on its hinge in two (shell, then pincer), each crest in two, the red cleft, the root (`bulb`), and the
chains of `yeb_limbs.py`: four supports and two lashes laid as one even bend each to their claws (`chain_arc.py`; a support's bow
leans back off its line, `TURN`, so it never folds into the plates' hooks; a lash's bow is by the world's up, `lash_pole`, and may be
turned to its inner side, `way_<lash>`), the trunk and six whips. 31,598 triangles over three levels, 19 clips.

**Its paint** (`yeb_paint.py`) is mostly Tripo's: the baked highlights softened, each part drawn toward the shell's black so the
tendrils, whips and trunk read as one body, the talons horn, the cleft's inside a deep red lining with a thin ember edge where the
plates open, and the eye gold with a dark pupil and a wet light, painted where Tripo's eye ball lies (4.3 m up). (Overtaken by the last section: none of this is laid over its pictures now, and the eye is the generator's.)

**Its blows** are those of the game's data (§49's reshapes were already in `bossMovesDeep.ts`): `yeb_tendrils` swept by `lashR` round
the whole body with the rear supports folded and planted; `yeb_grope` fanned by `lashL` across the front only (the pod turns through
most of the sweep, so the lash stays in the front gap, `lashR` held low under it); `yeb_ichor` and `yeb_embers` thrown from `lip`
(their `at` is the lip's solved place on the volley frame: 3.13 and 3.42 m up); `yeb_veil` folds both plates over the eye before the
dark; `yeb_flames` sets four supports and the low cleft down as the five lines open; `yeb_bog` drives `lashR` into the ground on its
inner side. The change of phase folds the plates down over the eye and opens them again (`snd_fold`, `snd_open`); in its arrival the crown lifts on
the bellow (`snd_lift`). Its sounds are the library's (`chitinUnfold`, `membraneSnap`, `hookclack`): no new recording.

**Its arrival** (`arrive`, 460 frames, begun with the scene; remade 2026-12-23, `yeb_arrive.py`) is Nug's (docs/creature_models/nug.md) on the
same beats and otherwise: not hauled out by its weight but felt for. The two lashes come up and go over the ground; the crown stands up
between them; the limbs come over the edge one after another and lift it; it turns to its twin, on the other hand from Nug's turning, and
answers; and it opens on you. All of it invented to fit.

**Proof.** `check.py yeb` is clean: nothing passes into the body on any clip; its phase and death are said (advisory). Left as brief
touches by the author's rule (a graze is never a hit, 2026-12-21): in `yeb_tendrils` the swept lash grazes a support for one frame
(7 cm) and the supports touch by 2 to 5 cm; in `yeb_bog` `lashL` by 2. The skirt and trunk are loose parts (`LOOSE_PARTS`).

## What I could not judge

Its stiffness only in small pictures (the clips' frames at 512 px), never in the running game; its fight against Nug only by the bot.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. (It was left so until 2026-12-28, when every body made with Tripo was given its own pictures
unbaked, highlights and all.)

## Its weight and its sounds (2026-12-24)

Of its 7 blows (each phase's taken apart), 2 were quicker than a body of 5.5 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `yeb_flames`
lands on frame 45 (was 40), `yeb_tendrils` lands on frame 38 (was 36).

Heard: chitin folding and opening, the ropes drawn out, the tar gathered before it is spat.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`yeb`, `yeb_trunk_896` (896 px); 2048 px a side where nothing
else is said), on one sheet of 4096 × 3952: 284 texels to the metre where the baked page had 73. The pieces laid on it many times, and the triangles that no
cut could put right, 41 % of its surface, wear a picture sampled anew from the originals' own colours (`yeb_laid.jpg`). Cut along the pictures' islands, its
three levels have 37,674 / 19,011 / 8,752 triangles (they had 19,000 / 8,999 / 3,599); shape, bones, clips and hurt shapes are as they were. The file is 2,957
kB (was 2,386). Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/yeb.py`): “Keep the opening
visible between the two casting limbs”, "preserving a thin warm edge where each plate opens onto the red interior": in the dark the generator's cleft was one
black line more on a black thing. Its wet flesh goes from the red of old blood to that of an ember, twice as light, with every vein, tooth and gleam it has;
and the inner edge of either plate has caught the glow. It came as a piece of its own, a brown black with olive and gold under its plates, on a body that is
blue-black all over: it is turned to the pod's own colour, and let up by a fifth, for a limb that strikes is to be seen; its gleams are left as they are. Its
hooks are "horn", so that "the tip of each working limb" is "readable against the floor".

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Its painter paints next to nothing of it now. The eye is the generator's own, pale and wet in its red ring, and not the painter's gold one with a dark pupil,
whose mark is dropped; it is lit of itself, and the wet red between the plates, with their warm edges, smoulders with it (`_cleft` in `yeb_wear.py`), so that by
night a player finds the place both volleys come from. It has no light in `src/data/eyeLights.ts`. The hooks are horn in the picture, and keep the faint light
the painter gives them.

The limbs and the skirt wear a picture laid anew, since one tendril dresses six limbs and one whip the six of the skirt. When the pod was brought in again for
its picture it came facing the wrong way, and was turned. Which way each of the four pieces is brought in stands in `tools/creatures/originals.py`.
