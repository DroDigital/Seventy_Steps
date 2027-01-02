# 85. Cats of Ulthar

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `cats_of_ulthar` · ally · `ally` · built (Phase 21b, 2026-12-24)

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
- **The small-life cat** of the Dreamlands’ streets (`data/lifeModels.ts`; since 2026-12-31 a sculpt on his own rig, [FAUNA_MODELS.md](../FAUNA_MODELS.md)):
  slender, long-legged and half his size. He is thicker set, grizzled and scarred. The clan that answers him may be drawn with those same small cats, which costs nothing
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
| `ulthar_cuff` | 0–1.8 | 0.80 | 0.35 | 0.80 | −45° to 20° | 0.50 |
| `ulthar_cuff_2` | link | 0.80 | 0.35 | 0.80 | 45° to −20° | 0.40 |
| `ulthar_cuff_3` | link | 0.90 | 0.45 | 0.90 | 0° to 0° | 1.00 |
| `ulthar_spring` | 1.6–5.3 | 0.80 | 0.40 | 0.70 | 0° to 0° | 3.80 |
| `ulthar_leap` | 3–8.1 | 0.60 | 0.70 | 0.60 | 0° to 0° | 6.50 |

`ulthar_clan` picks 1.5–9, 7 marks within 1.8 m of the target, radius 0.75, falling 40 frames after, 6 apart. `k` is 1.
The clan needs a mark look of its own (`cats`): a leaping shape that comes in from outside the ring, not an eruption out
of the ground.

## Invented, fitting

His coat. That one cat stands for the clan. The cuffs. That the clan goes as it came. That he washes, treads before he springs, and yowls
sitting down.

## Page and paint

He wears the picture his body was generated with, as it was made (the last section); at half a metre high the far model is drawn
most. Fur is paint: broken dark bars on a warm brown, pale chin and chest, grey in the muzzle. Eyes green with a
slit, wet, with no light of their own: they give back what falls on them, as a cat's do (`src/data/eyeLights.ts`).

## Tripo

Two generations, both settled: text to model, family `hd`, `v3.5-20261108`, textured, unrigged; each prompt sent exactly
as it stands here. No part was made for him: his own ears and tail served.

**Built: `s21b-cat-a2-20261224`**, task `01a2a8a9-f01f-7d8d-a2fc-b5ea2c247e90`, model
`01a2a8ac-2843-71e3-ae46-f5d9f71c3aed`, GLB export task `01a2a8ad-45bb-7022-a68f-f78ee25e3e16`: thickset, grizzled, the
collar plain, the tail whole.

> A rigging reference model of one big old brown tabby tomcat, the old general of the cats of Ulthar, standing square
> on all four paws like an anatomical sculpture, perfectly left-right symmetric. Spine, neck, head and nose all lie on
> one single straight line: the nose points exactly the way the chest and the front paws point, as if walking straight
> ahead along a corridor. Front paws side by side, hind paws side by side. Thickset, low and broad: deep chest, short
> sturdy legs, heavy round head with full cheeks and upright ears. Short dense fur lying flat, warm brown with bold
> broken dark brown tabby stripes, pale chin and chest, the muzzle and brows grizzled silver-grey with age. Calm
> severe green-gold eyes with slit pupils, long white whiskers, mouth closed. One thick unbroken tail, joined to the
> body, stretched straight back behind the rump in line with the spine, level with the back. Around the neck one
> narrow plain smooth dark leather collar. Realistic domestic cat, not cartoon. No base.

Negative prompt: `head turned, head turned sideways, looking at camera, twisted neck, bent spine, curved body, three-quarter pose, sitting, lying, walking pose, tail hanging down, curled tail, broken tail, separate pieces, floating pieces, bell, tag, jewel, buckle, paw print, armour, clothes, hat, lion, tiger, lynx, ear tufts, long fur, shaggy, fluffy, kitten, thin, long legs, glowing eyes, wings, extra legs, two cats, cartoon, cute, toy, plush, stone base, pedestal`

**Not used for him: `s21b-cat-a1-20261224`** (since 2026-12-31 the cat of the streets and of his clan: [FAUNA_MODELS.md](../FAUNA_MODELS.md)), task `01a2a8a3-3fd2-7b8a-a174-bf9865c72dc7`, model
`01a2a8a5-5f11-7914-ae93-6543270a6bdc`: the tail broken off, the legs long, a paw print on the collar and no silver.

> The old general of the cats of Ulthar from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body,
> standing on all four paws in a neutral stance, symmetric. One big old brown tabby tomcat, thickset, broad in the
> chest, sleek and well fed, with a wide heavy head, full cheeks and upright ears. Its head and neck are held straight
> out in line with its spine, the face looking straight forward over its front paws in the same direction the body
> points; the head is NOT turned to either side. Short dense fur lying flat against the body, warm brown with broken
> dark brown tabby stripes, a pale chin and chest, the muzzle grizzled silver with age. Calm severe green-gold eyes
> with slit pupils, long bristling white whiskers, mouth closed. The four legs are straight, sturdy and clearly
> separate from each other. The thick tail is held straight out behind, level, and does not touch the legs. Around the
> neck one narrow plain dark leather collar. Realistic domestic cat proportions, grim realistic painting, not cartoon.
> No base.

Negative prompt: `head turned, looking sideways, looking at viewer, twisted neck, sitting, lying, tail between legs, curled tail, bell, tag, jewel, buckle ornament, armour, clothes, hat, cape, lion, tiger, lynx, ear tufts, long fur, shaggy fur, fluffy, kitten, glowing eyes, wings, extra legs, two cats, cartoon, cute, toy, plush, stone base, pedestal`

## Built (Phase 21b, 2026-12-24)

Drawn under `?models` and `?spawn=cats_of_ulthar`: the standard budget (4,990 / 2,500 / 1,150 triangles, one page of
256 px), 41 bones, 18 clips, one shape of the skin (`bristle`), 0.5 MB. The skeleton, weights and clips are this
repository’s (`tools/creatures/creatures/cats_of_ulthar*.py`).

- **The body.** Tripo stood him askew, 28 degrees round, with his head turned at the camera, and made his tail short. He
  is stood square, looks ahead, and the tail is grown by a half along its own line, so that it goes round his feet.
- **His skin is soft where limb meets trunk** (`tools/creatures/soft_skin.py`): the change from one bone to the next is
  spread over a few centimetres, or a paw lifted to his cheek dragged a sheet of his breast after it.
- **His whiskers** came as straws four millimetres thick. Each is found again on the body as it was made and laid back on
  its own line, fine as a whisker, on a bone a side.
- **His page is Tripo’s own texture**, baked with every highlight it was painted with. Laid over it: the muzzle silvered a
  little more, the inside of the mouth, which Tripo closed, and the whiskers, the grey of that silver (paler, the moon
  broke them into blue-white dashes). (Overtaken by the last section: of these only the mouth's inside is laid over it now.)
- **How it moves.** At rest he sits with his tail round his feet, looks past you, flicks an ear behind him, washes a paw and
  then his cheek. He walks slowly, tail up, its tip bent. Before every blow the ears go flat and the tail stands on end.
- **The clan** are the town’s own cats: the small cats the streets are drawn with (`src/render/clanCats.ts`; since 2026-12-31 in their 3D bodies,
  `src/render/models/clanBodies.ts`), in the coats the tale names. They come out of the dark round the mark, leap to it one after another and are gone.

What is not as the paper had it: the picks of the spring (1.6–5.3) and the leap (3–8.1) end where the blow does; the two
cuffs’ arcs are turned about, for by the game’s bearings a negative one is his own left, and the left paw comes from
there; and he has 41 bones, not 45.

## Proof pictures (photographed in the running game)

- [cats_of_ulthar_turn.png](cats_of_ulthar_turn.png): his four sides by moon and by lantern, and beside his sprite
- [cats_of_ulthar_clips.png](cats_of_ulthar_clips.png): sitting, washing, walking, running, struck, dying
- [cats_of_ulthar_blows.png](cats_of_ulthar_blows.png): the eight blows at the frames they strike, and the clan’s leap

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`cats_of_ulthar`, 2048 px a side), on one sheet of 2560 × 2048: 1465
texels to the metre where the baked page had 199. The triangles that no cut could put right, 22 % of its surface, wear a picture sampled anew from the
original's own colours (`cats_of_ulthar_laid.jpg`). Cut along the picture's islands, its three levels have 12,907 / 4,091 / 1,961 triangles (they had 4,987 /
2,499 / 1,149); shape, bones, clips and hurt shapes are as they were. The file is 1,042 kB (was 489).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter has the inside of the mouth and next to nothing else. The further silver on the muzzle is gone, and the whiskers are the generator's own near white, which the
baked page had greyed because the moon broke them into blue-white dashes; no mend was made. Many triangles are laid anew because, cut from the
generator's own unwrap alone, his flank had facets of the wrong fur on it.
