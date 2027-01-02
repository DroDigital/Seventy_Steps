# 53. Moon-beast

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `moon_beast` · lesser · `brute` · built (Phase 16a, 2026-12-21)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “great greyish-white slippery
things which could expand and contract at will, and whose principal shape—though it often changed—was that of a sort of toad
without any eyes, but with a curiously vibrating mass of short pink tentacles on the end of its blunt, vague snout.” On the
moon they move bales “with preternatural strength” and row “with long oars in their fore paws”; at the wharf they send “a rain
of curious javelins” and “procured a great pole” to push off the ship. “Certain of the toad-things produced disgustingly carven
flutes of ivory and made loathsome sounds.” They are “jellyish”, and “made never a sound as their stinking green ichor oozed”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Greyish-white, slippery, toad-shaped, no eyes | Huge grey-white toad mass, no eyes, a pink tentacle mass on the snout. Frames 350, 375, 365, 375m, 361, 362. | Keep it: the sprite is the tale. A wet grey-white toad body, blunt vague snout, no eyes or eye sockets. |
| A vibrating mass of short pink tentacles on the snout | — | Twenty or so short pink feelers as one Tripo part, vibrating in every clip. |
| Expands and contracts at will; fore paws that hold oars, poles and javelins | — | Shape keys swell and shrink the trunk. Fore paws grip. Pole, javelin and flute are rigid props. |

## Body and motion

**H / R / aim** 1.560 / 0.936 / 0.936 m. 380 HP, 46 poise, damage 34, speed 2.4 m/s, aura 0.6, sanity damage 3.
A squat quadruped that rears on its hind legs to work with the fore paws. The trunk breathes visibly in and out (the
tale’s expanding), and the snout’s feelers never stop. It moves in heavy toad-hops. The turn is two paw placements. Cap the
neck and fore limbs for a killing cut. `gore.ts` gives it pale sap; the tale says green ichor (proposal: `ichor`). It dies
silently: the body contracts, then slumps. Current note “slug-bodied, its blunt feelers never still” — proposed: *A
greyish-white toad without eyes, a mass of pink feelers on its snout. It swells and shrinks at will, and it never makes a
sound. Its slaves come from Leng.*

## Proposed §10 attacks

Far bracket 2.4–10 m. Total power **2.80**. Everything it holds is the tale’s: oars, the great pole, javelins, the ivory
flute.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `moonbeast_cuff` · sweep | 22/6/24 | 0.30 | `forepawR` cuffs from its right with a wet slap. Guard. |
| `moonbeast_feelers` · tentacle_burst | 30/12/30 | 0.55 | The `snout` feelers whip out in a 120° fan, quivering. Back off past 1.4 m, or roll through. |
| `moonbeast_swell` · slam | 40/6/36 | 0.85 | The `body` swells and falls forward on you. Roll aside while it swells. |
| `moonbeast_pole` · combo | 24/6/8 | 0.25 | The `pole` thrusts… |
| `moonbeast_pole_2` · combo_2 | 16/6/10 | 0.25 | …thrusts again… |
| `moonbeast_pole_3` · combo_3 | 34/8/38 | 0.40 | …then heaves with all its weight, shoving you 2 m. Step off the line of the pole. |
| `moonbeast_javelin` · projectile | 52/1/42 | 0.20 | `forepawR` lifts a javelin over the head, then throws it flat (10 m/s, radius 0.25) from `pawR`. Step aside on the lift. |
| `moonbeast_flute` · roar | 44/36/30 | 0 | The `forepaws` raise the carven ivory `flute` (mind 0.50). Stop the piping: close in. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `moonbeast_cuff` | 0–2 | 1.20 | 0.40 | 0.45 | 60° to −50° | 0.00 |
| `moonbeast_feelers` | 0–2.6 | 1.40 | 0.55 | 0.55 | 60° to −60° | 0.00 |
| `moonbeast_swell` | 0–2.2 | 1.00 | 0.85 | 0.30 | 0° to 0° | 0.50 |
| `moonbeast_pole` | 0–2.8 | 1.90 | 0.35 | 0.50 | 10° to −10° | 0.40 |
| `moonbeast_pole_2` | link | 1.90 | 0.35 | 0.50 | −10° to 10° | 0.30 |
| `moonbeast_pole_3` | link | 1.70 | 0.60 | 0.45 | 0° to 0° | 1.10 |

## Invented, fitting

The tale’s moon-beasts hold their tools in the fore paws and never fight with them in the text but for the javelins and
the pole; the thrusts and the heave are what a pole does. The flute is the tale’s, piped in procession; as a cry on the
mind it is the game’s. The feelers as a striking fan are the existing blow’s, kept short (“short pink tentacles”).

## Page and paint

On the 256 px page paint the body a wet grey-white with a faint green under the skin where it folds, the feelers a
fleshy pink, darker at the roots. The pole is dark wood, the javelins iron, the flute yellowed ivory with carving.
(So it was planned and first painted. Now the pole and the javelin both wear the dark iron of the spear they are made from: the last section.)

Draft Tripo prompt for the moon-beast

> One large greyish-white slippery toad-like creature with no eyes at all, a blunt vague snout ending in a mass of short
> pink tentacles, soft swollen body, thick fore paws able to grip. Wet jelly-like skin. Sitting raised on its hind legs,
> fore paws empty and half open. No eyes, weapons, clothing or base.
>
> Part: one cluster of about twenty short pink fleshy tentacles, each finger-thick, radiating from a round base.

## Built (Phase 16a, 2026-12-21)

Built and drawn under `?models` and `?spawn=moon_beast`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page),
32 bones, 18 clips, five morphs. The Tripo HD body below, unrigged (`tripo_body.py --ahead x`), grown to 1.56 m and its two eye
mounds smoothed away (`moon_beast_body.py`: the tale's toad is "without any eyes"), weighted by region onto our own skeleton
(`moon_beast.py`, `_clips`, `_blows`, `_fall`, `_paint`). The snout's feelers are a Tripo part of their own, set on the snout's end
and carried by a fan of seven bones of ours (`moon_beast_parts.py`): they tremble in every clip. The trunk swells and shrinks by two
morphs (`swell`, `shrink`): it breathes in the idle, jiggles over the hop's landing, and blows out for the swell and the flute. The
pole and the javelin are the man of Leng's Tripo spear, read and never changed; the flute is a small pipe made in code (a prop, not
an organ). Each prop rides a bone under its paw and is put away into that paw by a morph while it is not in use (struck nowhere
then: `HIDES`). Its body sits up and its fore limbs end at the hip, so it goes upright in heavy hops of both hind paws, and the
turn's two paw placements are the hind paws'. The fore limbs are short and set wide: the pole is worked in the right paw alone, the
javelin is raised beside the head (the paw reaches the cheek, no higher), and the two paws meet only to hold the flute across
before the breast, under the snout, the head held up over it (bowed, its jowls sat on the paws). Its move list `moonbeast_cuff`, `_feelers`, `_swell`, `_pole` (then `_pole_2`,
`_pole_3`), `_javelin` (loosed from the right paw), `_flute` is in `src/data/foeMovesLesser.ts`. Severed: the head and the fore
paws, each on the killing cut. It makes no sound.

Seen by moon in the running game on 2026-12-22 (Phase 16b; its proofs of 16a were drawn offline) it glared like a lamp: its hide
is now laid at 0.70 of full (`_paint.py` `LEVEL`), greyish-white again, and toned less than the realm (0.2), or it went powder
blue. A pinhole and a small fold in the smooth of its belly, which the reduction left as a slit and a notch in every clip, are
smoothed away as the eye mounds are (`_body.py` `DIMPLES`); what Tripo had painted of the eyes' sockets and of those creases is
plain hide now (`_paint.py` `_forgotten`). The pole and the javelin were a broken line of scraps: the spear they are laid from
is closed under one skin first (`_parts.py` `SPEAR_VOXEL`). (How light the hide is, and the plain hide over the eyes, are the
mend's since 2026-12-28: the last section.)

### Tripo

Three generations of five, and the feelers' part in one try. **Built: `s16-moon_beast-a2-20261221`**, task
`01a298f6-6752-7496-b1cc-eabaa12c798c`, model `01a298f8-4984-7c38-bfcb-27875f236da7` (`hd`, `v3.5-20261108`, textured),
unrigged. Its eye mounds are smoothed away in code. Set aside: a1 (task `01a298f1-518d-7361-af0e-29688dfb99a6`: eyes, and
tentacles about the mouth) and a3 (task `01a298fd-8822-73b7-b085-f4ea0f387fe0`, model `01a298ff-34d9-70a8-b7f7-ad93173d9e9b`:
a lizard's tail, a turtle's shell, larger eyes).

> A moon-beast from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, facing straight ahead, symmetric. One great
> greyish-white slippery thing shaped like a huge squat toad. It is BLIND: its broad head is a smooth rounded dome with NO EYES at
> all, no eye bumps, no eye sockets, no brows, nothing on top of the head. The head runs forward into one blunt, vague, rounded
> snout, bare and smooth at its tip, with a closed wide mouth line beneath. A soft swollen jelly-like body, sitting raised on its
> hind legs, with thick blunt fore paws held half open and empty, short soft fingers able to grip, no claws. Wet, slick
> greyish-white skin, smooth and glistening, with a faint green under the skin where it folds. Grim realistic cosmic horror
> creature, not cartoon. No tentacles, no weapons, no clothing, no base.

Negative prompt: `eyes, eye bumps, eye sockets, brows, glowing eyes, tentacles, beard, whiskers, teeth, fangs, claws, talons, horns, tail, fur, hair, warts, spikes, weapons, clothing, saddle, stone base, pedestal, cartoon, cute, toy, frog toy`

The feelers, **`s16-moon_beast-feelers-p1-20261221`**, task `01a298f2-17d7-79d0-98be-92a286282345`, model
`01a298f4-2fe7-7bb3-ac33-c05e24de8be6` (`hd`, `v3.5-20261108`, textured), unrigged:

> One cluster of about twenty short, fleshy pink tentacles, each about as thick as a finger and as long as a hand, all radiating
> outward and forward from one round fleshy base, like a sea anemone's crown, the tips blunt and slightly curled, darker pink at
> the roots. Wet, slick organic flesh. A single isolated creature part on its own, the round base flat at the back. Grim
> realistic cosmic horror, not cartoon. No body, no eyes, no base or pedestal.

Negative prompt: `body, head, eyes, face, mouth, teeth, suckers, octopus, flower, plant, petals, stone base, pedestal, cartoon, cute, toy`

The pole and the javelin: the man of Leng's spear, model `01a298f3-20b7-7d12-9305-5ca92aab339f` (docs/creature_models/man_of_leng.md).

## Proof sheets (`tools/creatures/check.py`, drawn offline: the dev server was down)

- [moon_beast_turn.png](moon_beast_turn.png): the idle's first frame, front, left, back, three-quarter
- [moon_beast_paws.png](moon_beast_paws.png): the fore paws close, palms in and digits down at the hips
- [moon_beast_cuff.png](moon_beast_cuff.png): frames 12-40, the wind-up to the right, the swing across, the follow-through
- [moon_beast_pole.png](moon_beast_pole.png): frames 10-37, drawn, back, the thrust and the hold for `_pole_2`
- [moon_beast_javelin.png](moon_beast_javelin.png): frames 8-60, drawn out, raised by the cheek, the throw (loosed on 52)
- [moon_beast_flute.png](moon_beast_flute.png): frames 6-96, drawn out, held across the breast, filled, played, put away

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`moon_beast`, `moon_beast_feelers_512` (512 px),
`man_of_leng_spear_640` (640 px); 2048 px a side where nothing else is said), on one sheet of 2048 × 2688: 665 texels to the metre where the baked page had
78. The few triangles that no cut could put right, 9 % of its surface, wear a picture sampled anew from the originals' own colours (`moon_beast_laid.jpg`).
Cut along the pictures' islands, its three levels have 12,790 / 5,057 / 2,551 triangles (they had 5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes
are as they were. The file is 1,486 kB (was 542). What no generator made of it, 1 % of its surface, is painted by its painter, at the new grain and in the
colours of what it joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/moon_beast.py`): “a sort
of toad without any eyes” (The Dream-Quest of Unknown Kadath): it came with two, and with a seam on its belly.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The mend does two things. Where the two eyes and the fold of the belly were, it lays hide from a little way round the same body, wrinkles and all, not one
flat colour. And it leans the hide to a greyish white and lays it a little darker, for by the moon its even grey went a plain blue: “great greyish-white
slippery things”. The feelers, the pole and the javelin wear their own pictures as they came. The painter's only part is the flute: it is made in code, and
wears the ivory Tripo carved for the High Priest Not to Be Described, made less yellow. `HANDMADE` keeps it from being brought to the colour of the paw that
holds it. It has no eyes and nothing of it is lit. The feelers are told from the hide by the bones they hang on (`HUNG`): they droop at rest, far from where they were
generated, and until 2027-01-02 two of them wore the hide's picture at their ends and two went nearly black.
