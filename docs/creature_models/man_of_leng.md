# 54. Man of Leng

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `man_of_leng` · lesser · `skirmisher` · design for review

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
| `leng_dance_3` · combo_3 | 32/5/38 | 0.75 | …and it leaps and stamps both `hooves`. Guard twice and roll the stamp. |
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
line from cheek to cheek. The spear iron is dark grey; its tip takes the torch’s orange only as reflected light.

Draft Tripo prompt for the man of Leng

> One squat almost-human man with grey skin and a mouth far too wide, a cloth turban humped up in two points above the
> forehead by hidden horns, a plain dark robe, very short odd shoes. Neutral standing pose, arms slightly away from the
> body, hands open and empty, mouth closed.
>
> Parts: one iron spear with a long narrow point; one short wooden torch with a wrapped head.
