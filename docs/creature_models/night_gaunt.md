# 52. Night-gaunt

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `night_gaunt` · lesser · `flyer_swoop` · built (Phase 16a, 2026-12-21)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “shocking and uncouth black
beings with smooth, oily, whale-like surfaces, unpleasant horns that curved inward toward each other, bat-wings whose beating
made no sound, ugly prehensile paws, and barbed tails that lashed needlessly and disquietingly … no faces at all … only a
suggestive blankness where a face ought to be. All they ever did was clutch and fly and tickle.” They are “frightfully cold
and damp and slippery, and their paws kneaded one detestably”; sometimes they “would drop a toad-like prisoner from aloft”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Black, smooth, oily, whale-like; horns curving inward; no face | Black slender body, inward-curving horns, purple-tinted bat wings, faceless, clawed paws, barbed tail. Frames 323, 344, 338, 344m, 334, 335. | Keep the sprite: it is the tale’s. An oily black hide with a slow sheen, membranes a shade lighter, a smooth blank where the face should be. |
| Silent bat-wings; prehensile paws that knead | — | Wings move without any wing sound. Long fingered paws that close and knead. |
| A barbed tail that lashes needlessly | — | The tail never stops: it lashes on its own rhythm in every clip, idle included. |

## Body and motion

**H / R / aim** 1.960 / 0.700 / 1.176 m. 200 HP, 40 poise, damage 16, speed 5 m/s, aura 0.5, sanity damage 3, voice silent.
A lean winged biped that hovers (2.5 m): two arms with prehensile paws, two wings on their own chains, a long tail chain
with a barb, horns. Horns, wings and tail are parts generated with Tripo and joined in code. At rest it hangs in the air,
wings beating slowly and silently, the paws flexing, the tail lashing. The turn is a wing-tilt. Cap the shoulders, wing roots
and neck for a killing cut (`gore.ts`: sever, black). On death it folds and drops without a sound. The current note holds.

## Proposed §10 attacks

Far bracket 3.1–10.3 m (k 1.03). Total power **3.00**. Clutch, fly and tickle are its whole repertoire; the tail and the drop from aloft
are the tale’s too. It makes no sound, so each distant tell is the rush of air of a wing beat — the tale’s “whirring” flock
— never a voice.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gaunt_tickle` · sweep | 22/6/22 | 0.35 | `pawR` rakes across from its right, fingers trailing. Guard, or step through to its left. |
| `gaunt_lash` · tentacle_burst | 34/10/32 | 0.60 | The barbed `tail` swings a wide half-circle about it. Roll in under it, or leave the circle. |
| `gaunt_clutch` · grab | 30/6/12 | 0.70 | Both `paws` open and close on you; no guard holds them. Dodge. |
| `gaunt_knead` · combo_2 | 18/12/34 | 0.30 | If the clutch held, the `paws` knead. Roll free as soon as it lets go. |
| `gaunt_swoop` · dive | 32/10/40 | 0.90 | It rises, then stoops 6 m horns first without a sound but the air. Roll as its wings fold. |
| `gaunt_drop` · projectile | 48/1/40 | 0.15 | It climbs and lets a stone fall from `pawL` in a lob (7 m/s, radius 0.36). Watch the paw open and step off the mark. |
| `gaunt_blank` · gaze | 40/22/30 | 0 | It turns the blank of its `face` on you (mind 0.40). Break the sight. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gaunt_tickle` | 0–2.06 | 1.10 | 0.40 | 0.55 | 70° to −30° | 0.00 |
| `gaunt_lash` | 0–3.09 | 2.00 | 0.45 | 0.40 | 100° to −100° | 0.00 |
| `gaunt_clutch` | 0–1.86 | 1.05 | 0.50 | 0.60 | 25° to −25° | 0.00 |
| `gaunt_knead` | link | 0.90 | 0.50 | 0.60 | 20° to −20° | 0.00 |
| `gaunt_swoop` | 2.06–9.28 | 1.00 | 0.80 | 0.60 | 0° to 0° | 6.00 |

The lash’s 2.0 m reach stays under the 2.5 m segment threshold of `systems/combat.ts`; measure the barb on every active frame.

## Invented, fitting

The dropped stone stands in for the tale’s dropped prisoner. The knead after the clutch is the tale’s “kneaded one
detestably”, made a link because the engine has no carrying. The blank as a cry on the mind is the game’s reading of “a
suggestive blankness where a face ought to be”. The purple tint of the membranes is the sprite’s; keep it dark.

## Page and paint

On the 256 px page keep one black for the hide with a cool oily highlight band, and let the wing membranes take a deep
violet-black only where the light comes through. The blank face gets no features at all, only the sheen. (The plan; the webs are
blue-black now: the last section.)

Draft Tripo prompt for the night-gaunt

> One lean black humanoid flyer with smooth oily whale-like skin, two horns curving inward toward each other, large bat
> wings, long prehensile clawed hands, a long thin barbed tail. No face at all: a smooth blank where the face should be.
> Wings half open, arms slightly forward, tail curved. No eyes, mouth, clothing or base.

## Built (Phase 16a, 2026-12-21; the triangles and the page overtaken by the last section)

Built and drawn under `?models` and `?spawn=night_gaunt`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page,
83 texels to the metre), 40 bones, 18 clips. The Tripo body below, unrigged (`--ahead x`), on our own skeleton
(`night_gaunt.py`, `_body`, `_kit`, `_clips`, `_blows`, `_fall`, `_paint`): the trunk and neck, the inward horns on their own
bones, each arm from the collarbone to the clawed fingers, the legs, each wing as an arm, a forearm and three web fingers, and
six bones of tail. It always hovers (`flyer_swoop`, 2.5 m): its body hangs 1.6 m under the point the game holds aloft (`HANG`),
so the paws, the barb and the horns come down to where its blows land; `fly` is the loop seen in play, and idle, walk, run and
turn are kept airborne too. Every clip carries the silent wing-beat, the tail's lash and the paws' slow flexing. Its moves
`gaunt_tickle`, `_lash` (the whole body whirled round on the barb), `_clutch`, `_knead`, `_swoop` (horns first), `_drop`
(the fieldstone let go from the left paw on frame 48) and `_blank` (the stare, the wings spread and stilled) are in
`src/data/foeMovesLesser.ts`; the death falls through the hover to the ground and lies on its side. Severed: the neck, the
head, the shoulders and the wings' roots, each on the killing cut. `check.py` is clean but for the drop's loose point: it
measures where the stone leaves without the hover (it asks the paw 1.18 m above the ground, where the game, with no `at` on
the volley, looses it too); the paw lets go 2.43 m up.

### Tripo

Two generations of five. **Built: `s16-night_gaunt-a2-20261221`**, task `01a298f6-5ede-739f-aa42-e34288ba1f9c`, model
`01a298f7-ea8e-762e-b09d-111a9bae0cfa` (`hd`, `v3.5-20261108`, textured), brought unrigged. The first take
(`s16-night_gaunt-a1-20261221`, task `01a298f1-4e15-7c1b-8c4d-068aab49f298`) was refused: a skull for a face.

> A night-gaunt from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, standing upright facing straight
> ahead, symmetric. One lean, shocking, uncouth black humanoid flyer. Its whole skin is smooth, oily and seamless like a
> whale's, glossy black, with no ribs, veins, scales or wrinkles showing. Its head is a smooth featureless black egg-shaped
> dome with NO FACE AT ALL: no eyes, no eye sockets, no nose, no mouth, no beak, no teeth, only a blank smooth surface where
> a face ought to be. Two unpleasant horns grow from the top of the head and curve inward toward each other, their tips
> nearly meeting. Large black bat wings, half open and spread to the sides. Long thin arms held slightly forward end in ugly
> prehensile paws with long thin clawed fingers. Lean legs. A long thin tail ending in a barb curves out behind it. Grim
> realistic cosmic horror, not cartoon. No clothing, no base.

Negative prompt: `face, eyes, eye sockets, mouth, nose, beak, teeth, jaw, skull, skull face, gargoyle face, demon face, goat face, ribs, veins, wrinkles, scales, glowing eyes, feathers, fur, hair, clothing, armour, stone base, pedestal, cartoon, cute, toy`

## Proof sheets (`tools/creature_shots.mjs`)

Drawn at its hover, as the game draws it (the tool takes a body's brain away, and with it the hover: these were taken with
its brain kept for the lookups alone); the sprite floats above, as it does in play.

- [night_gaunt_turn_moon.png](night_gaunt_turn_moon.png) (front, left, back, quarter: the `fly` loop)
- [night_gaunt_strike.png](night_gaunt_strike.png) (`gaunt_tickle`, `gaunt_lash`, `gaunt_clutch`, `gaunt_swoop --volumes`)
- [night_gaunt_clips.png](night_gaunt_clips.png) (`gaunt_drop` 40 and 48, `gaunt_blank` 40, `death` 20, 40 and 79)

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`night_gaunt_paint.py`, `tripo_page.worn`): its own blue-black, its folds, ribs,
horns and webs, and the oily lights along its limbs ("smooth, oily, whale-like surfaces"). It is laid dark ("shocking and uncouth black") with the
light painted into it evened, so only the moon and the lantern light it. Put right for the tale: the webs keep a violet-black in their middles, and
the blank where a face ought to be is given no feature at all, the generator's included.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`night_gaunt`, 2048 px a side), on one sheet of 2048 × 2136: 785
texels to the metre where the baked page had 85. The few triangles that no cut could put right, 2 % of its surface, wear a picture sampled anew from the
original's own colours (`night_gaunt_laid.jpg`). Cut along the picture's islands, its three levels have 11,998 / 5,446 / 2,610 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 995 kB (was 471). Put right on the generator's own picture, at its full size
and no further than this (`tools/creatures/mends/night_gaunt.py`): “shocking and uncouth black beings with smooth, oily, whale-like surfaces”, “no faces at
all”, “only a suggestive blankness where a face ought to be” (The Dream-Quest of Unknown Kadath). Its back and its tail came pale grey; and on the blank there
stood the lights of two windows, one high and one low, that looked out of it like the eyes of a broken skull. The blank is one black, with a single broad
breath of a sheen on its brow, and the crown over it is no paler than the horns.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted by code. The blank is made in the mend, which finds it by its place on the head (`half`, `blank` in `_night_gaunt`) and ends it in a
point at the chin: if the head is ever drawn otherwise, those numbers have to follow, or what stood for a face comes back at the edge. The webs are the
generator's blue-black; the violet that was laid in their middles went with the old page. Ribs, sinews and folds stand out more than “smooth, oily, whale-like
surfaces” asks, and are left as Tripo AI made them.
