# 86. Richard Upton Pickman

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `pickman` · ally · `ally` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) finds him in the vale of
ghouls. “There, on a tombstone of 1768 stolen from the Granary Burying Ground in Boston, sat the ghoul which was once
the artist Richard Upton Pickman. It was naked and rubbery, and had acquired so much of the ghoulish physiognomy that
its human origin was already obscure. But it still remembered a little English, and was able to converse with Carter in
grunts and monosyllables, helped out now and then by the glibbering of ghouls.” He becomes “that proud and influential
ghoul”, a chief: “at a brisk meep from Pickman the whole shocking army rose”. “The scattered spears and javelins he
collected, and with Pickman’s approval distributed among the ghouls”; then “javelins began to fly from both sides”. He
keeps the galley waiting while he “dressed the wounds of the injured men”.

[Pickman’s Model](https://www.hplovecraft.com/writings/texts/fiction/pm.aspx) gives the kind he joined: “roughly
bipedal”, “a forward slumping, and a vaguely canine cast”, “a kind of unpleasant rubberiness”, and the famous one, with
“the dog face with its pointed ears, bloodshot eyes, flat nose, and drooling lips”, “the scaly claws”, “the mould-caked
body”, “the half-hooved feet”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “Its human origin was already obscure” | A thick olive ghoul | **A ghoul, and only then a man.** A dog’s face on which the brow and the set of the eyes are still somebody’s. |
| “Naked and rubbery”, “mould-caked” | Naked, olive, stained down the chest | Keep the olive, the mould and the stains. No rag, no smock, no palette. |
| “Bloodshot eyes” | Bright white eyes | Bloodshot, wet, **not lit**. |
| “Slumping”; “proud and influential” | Hunched | The slump is there, and he straightens out of it to give an order. |
| “Scaly claws”; an artist | Clawed hands | Claws on hands that still hold a thing between finger and thumb. |
| “Spears and javelins” shared out “with Pickman’s approval” | Empty hands | **He carries a javelin**, one of the moon-beasts’ iron ones. |

## Body and motion

**H / R / aim** 1.870 / 0.484 / 1.122 m. 900 HP, 80 poise, damage 26, speed 4 m/s, blood `dark`, voice `meep`. About 62
bones: a biped of his own proportions, a jaw, two ears of two bones, every finger, the javelin on `handR` with
`spearTip`.

At rest he squats as on his gravestone, the javelin across his knees, and looks at things: head on one side, then the
other, one claw drawing a line in the dust. He walks upright for three steps and then forgets and slumps. At a run he
goes on three limbs, the javelin held clear. Struck, he barks. He dies trying to sit.

Field note today: “Good company, in his way, and keeps a fine studio.” The studio was in the North End, before.
Proposed: *Richard Upton Pickman, painter of Boston, who is now one of the things he painted. He sits on a gravestone
stolen from the Granary Burying Ground, commands a good many ghouls, and still remembers a little English.*

## What he must not be taken for

**The ghoul** (`ghoul`) walks the same Dreamlands and is an enemy. Its model is grey, gaunt, folded almost double, arms
to the ground, with a long muzzle. The tale makes them one kind, so the kinship stays and the differences must be large:
Pickman is broader and olive, holds himself straighter, has a short flat-nosed face, and has an iron javelin in his
hand, which no ghoul in the game has. His mesh, page, skeleton and clips are his own; nothing of
`tools/creatures/creatures/ghoul*.py` is changed. His blows share no shape with `ghoul_snap`, its rake, its worry, its
bound or its bone.

The javelin is the man of Leng’s Tripo spear, read and never changed, as the moon-beast’s is: the tale has the ghouls
armed out of that very garrison. When it is thrown his hand is empty through the recovery and he takes the next from the
ground behind him.

## Proposed §10 attacks

He keeps his bite, now the end of a chain, and his sweep, now the javelin’s butt.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `pickman_butt` · sweep | 20/5/20 | 0.75 | He clubs across with the `spear`’s butt end. A wooden knock. |
| `pickman_lever` · slam | 40/5/34 | 1.20 | Both hands high on the `spear` and down, as three ghouls worked “a tombstone lever”. An iron clang and a split in the ground. |
| `pickman_gnaw` · combo | 24/6/6 | 0.45 | A short jab of the `spear`… |
| `pickman_gnaw_2` · combo_2 | 16/6/8 | 0.45 | …`clawL` hooks round behind it… |
| `pickman_gnaw_3` · combo_3 | 34/5/36 | 1.00 | …and he remembers what he is, and bites: `jaw`. Drool, a wet snap. |
| `pickman_thrust` · lunge | 30/8/32 | 1.00 | Two running steps and the `spear` at full length, 2.4 m. |
| `pickman_javelin` · projectile | 48/1/40 | 0.90 | He draws back `handR`, sights along it like a man measuring with a pencil, and throws from `spearTip`. A whistle. |
| `pickman_meep` · eruption | 46/1/38 | 0.40 | “A brisk meep from Pickman”: the `head` snaps up, and three javelins come down one after another out of the dark, from ghouls nobody sees. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `pickman_butt` | 0–2.4 | 1.40 | 0.35 | 0.50 | −70° to 45° | — |
| `pickman_lever` | 0–2.6 | 1.60 | 0.50 | 0.35 | 0° to 0° | 0.30 |
| `pickman_gnaw` | 0–2.4 | 1.50 | 0.30 | 0.55 | 20° to −20° | 0.50 |
| `pickman_gnaw_2` | link | 1.10 | 0.45 | 0.60 | −60° to 40° | 0.50 |
| `pickman_gnaw_3` | link | 1.00 | 0.45 | 0.65 | 0° to 0° | 0.90 |
| `pickman_thrust` | 1.8–4.6 | 1.80 | 0.30 | 0.55 | 0° to 0° | 2.40 |

The data’s own reach; the game scales it by `k`. `pickman_javelin` picks 4–17, 12 m/s, radius 0.28; `pickman_meep` picks
2.4–14, 3 marks within 1.1 m of the target, radius 0.6, falling 42 frames after, 10 apart. `k` is 1. The volley needs a
mark look of its own (`javelin`): it falls from above and stands in the ground a moment. The bolt’s form `javelin`
exists already.

## Invented, fitting

That he carries the javelin himself. The way he sights along it, and the line he draws in the dust. That his ghouls
throw unseen.

## Page and paint

Standard budget: 5,000 / 2,500 / 1,150 triangles, one 256 px page. Olive going to grey-green, mould in soft pale blooms
on the shoulders and thighs, brown-red down the jaw and breast; rubber’s dull shine, no gloss. The face takes a quarter
of the page. Two Tripo parts: the ears, and the hands if the body’s are poor.

Draft Tripo prompt for Pickman

> One naked rubbery ghoul seen whole from the front, forward-slumping but upright, broad-shouldered, heavy, olive-grey
> mould-stained skin, short flat-nosed dog-like face with something human left in the brow and eyes, pointed ears,
> drooling lips, long arms with scaly clawed fingers held a little away from the body, half-hooved feet. No hair, no
> clothes, no weapon, no tail, no base.
