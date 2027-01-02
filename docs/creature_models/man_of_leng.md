# 54. Man of Leng

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `man_of_leng` · lesser · `skirmisher` · built (Phase 16a, 2026-12-21)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “The mouths of the men who
came from it to trade were too wide, and the way their turbans were humped up in two points above their foreheads was in
especially bad taste. And their shoes were the shortest and queerest ever seen”. Under the turbans and shoes they are “the
horned and hooved almost-humans” that in Leng’s frescoes “danced evilly amidst forgotten cities” and “fought with the bloated
purple spiders”. On the moon they bear torches, and some heat “curious iron spears in the leaping flames” to apply “their
white-hot points” to prisoners.

| The tale says | The sprite says | The model does |
|---|---|---|
| Wide mouths; turbans humped in two points; short queer shoes | Squat grey-skinned figure in a rust hooded robe or turban with two horn points, a wide mouth, short legs. Frames 381, 405, 397, 405m, 390, 392. | Keep the turban humped over two horns and the too-wide mouth. Short hooves in short shoes. A merchant’s robe, dark and plain. |
| Horned and hooved almost-humans | — | The horns lift the turban’s cloth in two points; the shins end in hooves that clump. |
| Torches, iron spears heated white-hot | — | A torch in the left hand, an iron spear in the right, its point glowing only from the torch’s light. |

## Body and motion

**H / R / aim** 1.980 / 0.396 / 1.188 m. 180 HP, 40 poise, damage 24, speed 3.8 m/s, aura 0.3, sanity damage 2.
A human biped with a slight stoop and short hooved feet: the walk clumps (“short feet clumped stealthily ashore”). At rest
the wide mouth works, the spear tip dips toward the torch, the turban’s points shift as the head turns. The turn is three
short steps. Cap neck, shoulders and thighs for a killing cut (`gore.ts`: sever, red). On death the torch falls first. The
current note (“keep their mouths covered”) has no source: the tale stresses the mouths. Proposed: *The Men of Leng trade in
rubies and slaves, their turbans humped over two horns and their short shoes over hooves. Their mouths are too wide.*

## Proposed §10 attacks

Far bracket 3.1–10.4 m (k 1.04). Total power **5.40**. The spear and the torch are the tale’s; the dance and the butt are their horns
and hooves.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `leng_jab` · bite | 18/4/22 | 0.55 | The `spear` point darts straight out, a thin white streak. Guard, or turn aside. |
| `leng_torch` · sweep | 22/6/24 | 0.70 | The `torch` swings from its left in sparks. Guard, or step in past it. |
| `leng_butt` · slam | 38/5/32 | 1.00 | It ducks and drives the `horns` under the turban into you. Roll aside when the head drops. |
| `leng_rush` · lunge | 28/10/36 | 0.95 | A clumping rush, spear first, 4 m. Roll aside as the hooves start. |
| `leng_dance` · combo | 22/6/6 | 0.45 | The evil dance: the `torch` sweeps… |
| `leng_dance_2` · combo_2 | 16/6/10 | 0.45 | …the `spear` comes back the other way… |
| `leng_dance_3` · combo_3 | 32/5/38 | 0.75 | …and it leaps and stamps both hooves (`by: 'feet'`, the shod feet). Guard twice and roll the stamp. |
| `leng_javelin` · projectile | 50/1/40 | 0.30 | `armR` draws back and throws an iron javelin flat (11 m/s, radius 0.18) from `handR`. Turn to the draw and step aside. |
| `leng_brand` · spit | 48/1/40 | 0.25 | `armL` lobs the torch (8 m/s), which burns where it lands (radius 1.1, 3 s); it lights another. Leave the fire. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `leng_jab` | 0–1.98 | 1.50 | 0.30 | 0.60 | 4° to −4° | 0.50 |
| `leng_torch` | 0–2.29 | 1.25 | 0.45 | 0.65 | −70° to 50° | 0.00 |
| `leng_butt` | 0–1.98 | 0.90 | 0.60 | 0.85 | 0° to 0° | 0.60 |
| `leng_rush` | 2.08–5.73 | 1.40 | 0.40 | 0.60 | 6° to −6° | 4.00 |
| `leng_dance` | 0–3.13 | 1.25 | 0.45 | 0.65 | −80° to 50° | 1.60 |
| `leng_dance_2` | link | 1.45 | 0.35 | 0.60 | 60° to −60° | 0.60 |
| `leng_dance_3` | link | 1.10 | 0.75 | 0.25 | 0° to 0° | 1.00 |

## Invented, fitting

Spear and torch are the tale’s, carried by their kind on the moon; the javelin is among the moon’s “scattered spears and
javelins”. Throwing the torch and lighting another, and the horned butt, are the game’s. The dance chain is the frescoes’
evil dance made a blow. The High Priest’s summons are this body; they must read the same.

## Page and paint

On the 256 px page give the turban and robe one dull dark cloth with a rust edge, the skin grey, the mouth a long dark
line from cheek to cheek. The spear iron is dark grey; its tip takes the torch’s orange only as reflected light. (The plan; what
he wears is told in the last section.)

Draft Tripo prompt for the man of Leng

> One squat almost-human man with grey skin and a mouth far too wide, a cloth turban humped up in two points above the
> forehead by hidden horns, a plain dark robe, very short odd shoes. Neutral standing pose, arms slightly away from the
> body, hands open and empty, mouth closed.
>
> Parts: one iron spear with a long narrow point; one short wooden torch with a wrapped head.

## Built (Phase 16a, 2026-12-21; the triangles and the page overtaken by the last section)

Built and drawn under `?models` and `?spawn=man_of_leng`: the standard budget (5,000 / 2,500 / 1,148 triangles, 256 px page),
47 bones, 19 clips. The Tripo HD worker below (tall and lean, the wide mouth, the turban's two closed humps, the short black
shoes), rigged by Tripo as a biped, with our jaw under the mouth's line, the robe's skirts moved onto eight cloth columns, and
the spear and torch as two Tripo parts held rigid in the fists on bones of their own (`man_of_leng.py`, `_arms`, `_hold`,
`_clips`, `_blows`, `_throws`, `_fall`, `_paint`). Tripo's rig ran the finger bones down into the thighs and bound the robe's
sides under the hands to them: the hands' weight is taken off every point within the robe's girth. The carry: the torch up
before the left shoulder, its head at the turban's brim, the spear upright at the right side clear of the hem; the idle leans
the point toward the torch and away, as the tale's spears are heated. Its move list `leng_jab`, `_torch`, `_butt` (the hidden
horns' blow, struck through the turban), `_rush`, the dance chain `leng_dance`, `_2`, `_3` (the stamp lands with the right
hoof), `leng_javelin` (the carried spear drawn back high and thrown from the right fist, shrunk away as the arm drives, before
the forearm's turn would swing a shaft held across the fist down through him, the game drawing it flying; another grows
in the raised fist, `scale_spear`)
and `leng_brand` (the torch lobbed from the left; another drawn from the sash and breathed alight at the wide mouth) is in
`src/data/foeMovesLesser.ts`. Wrists stay within a man's: deviation −22° to +30°, twist ±80°, flexion ±65°
(`man_of_leng_hold.py`). On death the torch tips out of the opening fingers first, then the spear goes down with him.
Severed: the head, the shoulders, the forearms and the hands at the wrist (a hand takes what it holds); the robe keeps the
thighs. `check.py`: clean. Four brief touches are notes, not faults, the blows unbent for them (the author's rule, "a graze or
brief touch should never count as a hit": the gate's brief touch may lie 7.5 cm deep since, docs/DECISIONS.md): `leng_jab` the right fist and thigh 6.7 cm on 2 frames (the fist
dropping to the guard), `leng_dance` the head and the spear 6.8 cm on 3, `leng_dance_2` the head and the torch 6.9 cm on 5,
`leng_brand` the hips and the swung torch 5.4 cm on 1.

### Tripo

Four generations of five. a1 (`01a298f1-54f2-73e3-ba4f-b7993e76cdbf`) rejected: horns through the turban, bare toes, a beak
mouth; a2 (`01a298f6-6b60-7bf1-b66b-63bb168e77c9`) rejected: hollow-tube humps, a screaming mouth; a3
(`01a298fd-846c-794b-9773-7f42fa76eb22`, model `01a298ff-6b32-7d91-8b4d-88dca1df9c72`, rigged by task
`01a2990c-a699-70c4-a8b0-4aeaf0418ab9`) rejected once rigged as dwarfish. **Built: `s16-man_of_leng-a4-20261221`**, task
`01a29917-a85e-72f0-8af6-18598c4dba74`, model `01a29918-f13a-7bd9-9c7a-33e3d1bf7a4b` (`hd`, `v3.5-20261108`, textured),
rigged as a biped (task `01a2991e-76c7-7f40-be82-cb1940deb366`, model `01a29920-91e6-7dce-875e-7ae360d56a65`, export
`01a29922-4866-73bb-a30c-c54b1597059b`).

> A man of Leng from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, neutral A-pose, standing straight
> facing ahead. One tall, lean almost-human man with ordinary adult proportions: long legs, a normal-sized head, the hips at
> half his height. Dull grey skin. His face is human with an ordinary short nose, but his mouth is far too wide and CLOSED:
> the lips pressed shut in one thin, unnaturally long straight line that runs from cheek to cheek almost to the ears. On his
> head a solid wound dark cloth turban, smooth and closed all over; at its front the cloth swells in two low rounded bumps
> side by side, as if two short horn tips were hidden under it. The bumps are smooth cloth with no holes and no openings. A
> plain dark merchant's robe with a dull rust edge falls to the knees, loose trousers below it. On both feet short, blunt,
> rounded black leather shoes, oddly small and stubby. Arms held slightly away from the body, hands open and empty, fingers
> visible. Legs apart with a clear gap between them. Grim realistic cosmic horror, not cartoon. No props, weapons or base.

Negative prompt: `squat, dwarf, short legs, big head, chubby, fat, open mouth, screaming, yelling, teeth showing, beak, long nose, mask, visible horns, holes in turban, tubes, pipes, openings, goggles, bare feet, toes, sandals, long shoes, boots, beard, moustache, hair, glowing eyes, weapon, spear, torch, staff, armour, cape, hood, jewellery, legs together, stone base, pedestal, cartoon, cute, caricature`

Parts, each the first try (`hd`, `v3.5-20261108`, textured): the spear `s16-man_of_leng-spear-p1-20261221` (task
`01a298f2-2053-7ab1-b72e-a4ee39b84c2c`, model `01a298f3-20b7-7d12-9305-5ca92aab339f`), voxel-shelled and cut to 150
triangles; the torch `s16-man_of_leng-torch-p1-20261221` (task `01a298f2-23d4-7a86-b864-1edb067da061`, model
`01a298f3-4b8c-7630-869d-b67af55e1668`), to 110, its head painted as embers.

> One curious old iron spear from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", lying straight, seen whole: a long,
> thin, dark grey wrought-iron shaft about two metres long, wound with a short grip of dark cord near its middle, ending in a
> long narrow leaf-shaped iron point, plain and pitted. A single isolated weapon on its own. Grim realistic, not cartoon. No
> hand, no person, no stand or base.

Negative prompt: `hand, person, glowing, gold, ornate, gems, axe head, trident, flag, stand, stone base, pedestal, cartoon, toy`

> One short old wooden torch, unlit, seen whole and upright: a rough dark wooden haft about sixty centimetres long, its top
> wrapped thick in dark oil-soaked rags bound with cord into a rounded head, charred black at the top. A single isolated
> hand-held object on its own. Grim realistic, not cartoon. No flame, no fire, no hand, no stand or base.

Negative prompt: `flame, fire, glowing, metal cage, lantern, hand, person, stand, wall bracket, stone base, pedestal, cartoon, toy`

## Proof sheets (`tools/creatures/check.py`; the dev server was down for in-game shots)

- [man_of_leng_carry.png](man_of_leng_carry.png) (`idle` 0, 70, 200: the carry, the point leant toward the torch and away)
- [man_of_leng_jab.png](man_of_leng_jab.png) (`leng_jab` 10, 18, 22: the low guard beside the hip, the lunge, the reach)
- [man_of_leng_javelin.png](man_of_leng_javelin.png) (`leng_javelin` 26, 46, 50, 68, 78: drawn back, the drive, the release, the
  empty fist raised, the new spear grown in it)
- [man_of_leng_dance_3.png](man_of_leng_dance_3.png) (`leng_dance_3` 20, 31, 37, 45: the crouch, the leap, the stamp, held)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`man_of_leng`, `man_of_leng_spear_640` (640 px),
`man_of_leng_torch_512` (512 px); 2048 px a side where nothing else is said), on one sheet of 2048 × 2688: 829 texels to the metre where the baked page had
69. The few triangles that no cut could put right, 4 % of its surface, wear a picture sampled anew from the originals' own colours (`man_of_leng_laid.jpg`).
Cut along the pictures' islands, its three levels have 11,701 / 5,618 / 2,864 triangles (they had 5,000 / 2,500 / 1,148); shape, bones, clips and hurt shapes
are as they were. The file is 1,064 kB (was 461). What no generator made of it, 1 % of its surface, is painted by its painter, at the new grain and in the
colours of what it joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/man_of_leng.py`): “the
way their turbans were humped up in two points above their foreheads” (The Dream-Quest of Unknown Kadath): each point came as a dark hollow in a brown rim, a
pipe's mouth; over both lies the turban's own cloth, taken from the fold between them. “The mouths of the men who came from it to trade were too wide”: it
came a small opening, and is drawn on by half at either corner, a dark fold that goes to nothing in the cheek. His face came a healthy tan on a neck, arms and
shins that are grey: it has their grey now, and as much light as they have.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter makes only the embers in the torch's wrapped head, orange and lit of themselves, which smoulder whatever light there is. Body, spear and haft are
the generator's: the robe and the turban one dull dark grey, the robe edged in rust, the skin grey. The spear's iron is no longer
darkened. No eye light is given to him in `src/data/eyeLights.ts`; the white points in his eyes are the picture's.

Since 2027-01-02 the turban's own cloth lies closed over both its humps, which had come as dark hollows in brown rims. The mouth was made open, a small black
hole; the picture draws each corner of it on by half into the cheek, and a line from cheek to cheek, tried too, looked like a cut and was left. His face had
come a healthy tan over a neck, arms and shins that are grey, and by a lantern duller than they: it has their grey, and their light. Seen and left: there is a small dark scratch low on the
robe's back.
