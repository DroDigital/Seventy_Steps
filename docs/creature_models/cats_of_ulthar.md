# 85. Cats of Ulthar

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `cats_of_ulthar` · ally · `ally` · design for review

[The Cats of Ulthar](https://www.hplovecraft.com/writings/texts/fiction/cu.aspx) says why “no man may kill a cat” there.
The old cotter and his wife killed them; then one night every cat was gone, “cats large and small, black, grey, striped,
yellow, and white”, and little Atal saw them “pacing very slowly and solemnly in a circle around the cottage, two
abreast, as if in performance of some unheard-of rite of beasts”.

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) shows them at war. “The
call of the clan had been given”, and “a cloud of smothering fur and a phalanx of murderous claws” is on the
moon-beasts. “They would leap seven strong at the throat of an almost-human”, and “cats spit and yowled and roared”.
Their commander is Carter’s “venerable friend”, the “old field-marshal”, met again before Ulthar with “a collar of rank
around his sleek neck, and whiskers bristling at a martial angle”.

| The tale says | The sprite says | The model does |
|---|---|---|
| An old general at the head of Ulthar’s cats | One brown tabby | **One cat: the old general.** The tale gives him no coat, so he keeps the sprite’s tabby, silvered at the muzzle. |
| “A collar of rank around his sleek neck” | None | A plain narrow collar. The tale does not say more, and neither does the model: no bell, no jewel. |
| “Shapely, wholesome cats”; “sleek and fat” | A small cat, round-eyed | An earth cat, whole and well fed, a big tom. |
| All the cats of the town | One | **They come when he calls**: seven at a time, for the length of a leap (`ulthar_clan`). |

## Body and motion

**H / R / aim** 0.550 / 0.300 / 0.330 m. 300 HP, 20 poise, damage 14, speed 5.5 m/s, blood `red`, voice `meow`, dies to
`yelp`. About 45 bones: a cat’s own quadruped rig, seven in the tail, two in each ear, the whiskers one card a side on a
bone.

He is a cat first and a general second. At rest he sits, tail round his feet, looks past you and washes; close by he
purrs. He walks with the tail straight up, its tip bent. Before a blow the ears go flat and the tail thickens (one shape
key). Struck, he goes sideways with his back up. He dies curled, as if asleep.

Field note today: they “have stood between the town and its enemies since the cottager and his wife”. The tale has it
the other way: the cotter killed them. Proposed: *The cats of Ulthar, where no man may kill a cat. The old cotter and
his wife did, until the night there was not a cat to be found in the town. They remember a kindness as long as an
injury.*

## What it must not be taken for

- **The cat from Saturn** (§55), which fights him next door in `cats_lane`: lean, long-legged, violet-black, 0.66 m
  high. He is thickset, brown and grey, lower and wider, with a collar. None of its rig’s clips, and none of its blows:
  it pins, rakes three times and kicks; he takes the throat.
- **The small-life cat** of the Dreamlands’ streets (`data/fauna.ts`): a rigid-part cat. He moves on a skeleton, is
  thicker set and wears a collar. The clan that answers him may be drawn with those same small cats, which costs nothing
  and is right: they are the town’s.

## Proposed §10 attacks

A cat throws nothing, and his cry can only work on the investigator’s mind, so his far attacks are two leaps and one
call. That is one ranged blow where §10 asks for two: the written exception.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `ulthar_bite` · bite | 18/4/18 | 0.75 | `jaws`, low and quick. A tick of teeth. |
| `ulthar_throat` · seize | 30/8/32 | 1.05 | He goes up them with both `forepaws` and holds on an instant: “at the throat”. High for so small a body. |
| `ulthar_cuff` · combo | 18/4/6 | 0.35 | `forepawL`, claws out… |
| `ulthar_cuff_2` · combo_2 | 14/4/6 | 0.35 | …`forepawR`, faster than the first… |
| `ulthar_cuff_3` · combo_3 | 26/5/30 | 0.90 | …then all of him, a ball of fur and feet. |
| `ulthar_spring` · lunge | 30/12/32 | 1.30 | Belly down, the haunches treading, and 3.8 m flat along the ground. |
| `ulthar_leap` · dive | 36/14/34 | 1.50 | A high leap of 6.5 m on to them from above: “the leap of the cats through space was very swift”. |
| `ulthar_clan` · eruption | 48/1/40 | 0.30 | The `head` goes back in one long yowl, “the call of the clan”, and seven cats come out of the dark one after another at the same throat, and are gone. Each is a small mark; two or three of the seven land on something that moves. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `ulthar_bite` | 0–1.7 | 0.80 | 0.30 | 0.80 | 0° to 0° | 0.60 |
| `ulthar_throat` | 0–1.9 | 0.80 | 0.40 | 1.30 | 0° to 0° | 0.90 |
| `ulthar_cuff` | 0–1.8 | 0.80 | 0.35 | 0.80 | 45° to −20° | 0.50 |
| `ulthar_cuff_2` | link | 0.80 | 0.35 | 0.80 | −45° to 20° | 0.40 |
| `ulthar_cuff_3` | link | 0.90 | 0.45 | 0.90 | 0° to 0° | 1.00 |
| `ulthar_spring` | 1.6–5.5 | 0.80 | 0.40 | 0.70 | 0° to 0° | 3.80 |
| `ulthar_leap` | 3–8.5 | 0.60 | 0.70 | 0.60 | 0° to 0° | 6.50 |

`ulthar_clan` picks 1.5–9, 7 marks within 1.8 m of the target, radius 0.75, falling 40 frames after, 6 apart. `k` is 1.
The clan needs a mark look of its own (`cats`): a leaping shape that comes in from outside the ring, not an eruption out
of the ground.

## Invented, fitting

His coat. That one cat stands for the clan. The cuffs. That the clan goes as it came.

## Page and paint

Standard budget: 5,000 / 2,500 / 1,150 triangles, one 256 px page; at half a metre high the far model will be drawn
most. Fur is paint: broken dark bars on a warm brown, pale chin and chest, grey in the muzzle. Eyes green-gold with a
slit, wet, unlit. Two Tripo parts: the ears, and the tail if the body’s is poor.

Draft Tripo prompt for the general

> One big old brown tabby tomcat standing on four legs seen from the front and slightly to one side, thickset and
> sleek, short dense fur with broken dark stripes, grizzled muzzle, long bristling whiskers, upright ears, calm severe
> face, thick tail held up, a narrow plain leather collar. Realistic domestic cat proportions. No clothes, no armour,
> no bell, no jewel, no base.
