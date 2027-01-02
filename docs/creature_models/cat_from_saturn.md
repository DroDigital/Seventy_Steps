# 55. Cat from Saturn

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `cat_from_saturn` · lesser · `pack_hunter` · built (Phase 16a)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) says only this: earth’s cats
post a watch for “the one foe which earth’s cats fear; the very large and peculiar cats from Saturn, who for some reason have
not been oblivious of the charm of our moon’s dark side. They are leagued by treaty with the evil toad-things, and are
notoriously hostile to our earthly cats.” Their look beyond “very large and peculiar” is not given.

| The tale says | The sprite says | The model does |
|---|---|---|
| Very large and peculiar cats | A large black cat with violet eyes and a purple tongue or glow, curled tail. Frames 415, 432, 426, 432m, 422, 423. | Keep the sprite’s black cat, a size up from any earth cat, longer in the leg. The violet stays in the eyes’ paint, unlit. |
| Leagued with the moon-beasts; hostile to earth’s cats | — | It fights as a cat fights: claws, spring and bite. |

## Body and motion

**H / R / aim** 0.660 / 0.360 / 0.396 m. 90 HP, 12 poise, damage 12, speed 5 m/s, aura 0.3, sanity damage 2, voice meow.
A cat’s quadruped rig with a long tail chain. At rest it sits, the tail tip flicking, the ears turning apart. It stalks low
and runs in bounds. The turn is a pivot on the forepaws. Cap the neck and haunches for a killing cut (`gore.ts`: sever,
black). On death it rolls onto its side. The current note’s “unfriendly to a stranger who has never been kind to one” has
no source; its ring hunt is the game’s `pack_hunter`. Proposed: *Larger than any cat of earth, out of Saturn, and leagued with the moon-beasts. It hunts with others
of its kind, and the ring closes from behind.*

## Proposed §10 attacks

Far bracket 2.4–10 m. Total power **2.20**. A cat’s blows only. Nothing is thrown; the far attacks are the yowl and the
stare.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `saturn_bite` · bite | 18/4/20 | 0.35 | `jaws` snap at the leg. Guard. |
| `saturn_pin` · slam | 34/5/30 | 0.60 | It rears and brings both `forepaws` down. Step back as it rears. |
| `saturn_spring` · lunge | 28/10/34 | 0.55 | A low spring of 4.4 m, forepaws first. Roll aside as the haunches tense. |
| `saturn_rake` · combo | 20/5/6 | 0.20 | `forepawR` rakes… |
| `saturn_rake_2` · combo_2 | 14/5/8 | 0.20 | …`forepawL` rakes… |
| `saturn_rake_3` · combo_3 | 28/6/34 | 0.30 | …it clutches and kicks with both `hindpaws`. Guard the rakes, roll the kick. |
| `saturn_yowl` · roar | 52/30/30 | 0 | The `head` lifts in a long yowl from the `mouth` (mind 0.50). Close in. |
| `saturn_stare` · gaze | 46/20/30 | 0 | The violet `eyes` fix you (mind 0.35). Break the sight. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `saturn_bite` | 0–1.8 | 0.90 | 0.35 | 0.60 | 24° to −24° | 0.70 |
| `saturn_pin` | 0–2 | 1.00 | 0.60 | 0.45 | 10° to −10° | 0.80 |
| `saturn_spring` | 1.9–5.5 | 0.90 | 0.45 | 0.50 | 10° to −10° | 4.40 |
| `saturn_rake` | 0–2.4 | 1.00 | 0.40 | 0.55 | 70° to −40° | 0.70 |
| `saturn_rake_2` | link | 1.00 | 0.40 | 0.55 | −60° to 70° | 0.50 |
| `saturn_rake_3` | link | 1.10 | 0.55 | 0.35 | 0° to 0° | 1.30 |

## Invented, fitting

The tale gives these cats no body beyond size and strangeness, so all of it is the sprite’s and a cat’s. The stare on the
mind is the game’s; it has no light of its own (the eyes only give back what falls on them, as a cat’s do: `src/data/eyeLights.ts`). Earth’s cats in the same battle “spit and yowled and roared”.

## Page and paint

It wears the picture its body was generated with, mended (the last section): the fur black with a cold blue-black sheen, slate where
the light was painted on it, the eyes a greyed violet with a black slit.

Draft Tripo prompt for the cat from Saturn

> One very large black cat, longer-legged and leaner than any house cat, thick short fur, violet eyes with slit pupils,
> large ears, a long tail curled at the tip. Standing on all four paws, head level, mouth closed. No collar, glow or base.

## Built (Phase 16a, 2026-12-21)

Built and drawn under `?models` and `?spawn=cat_from_saturn`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page), 32
bones, 18 clips. The Tripo HD body below on our own quadruped skeleton (`cat_from_saturn.py`, `_body`, `_paint`, `_clips`, `_blows`,
`_fall`): the trunk from the hips to the head with the jaw and both ears, four-bone legs (shoulder blade, arm, forearm, paw; thigh,
shin, cannon, paw) and a tail of seven bones that waves, lifts and flicks on its own chain. The scan's head, turned 55°, is set
straight and its forequarters' kink sheared out. It stands at rest (breath, a weight shift, the ears turning apart, the tail tip
flicking), prowls low, gallops in bounds and turns on spread paws. Its move list `saturn_bite`, `_pin`, `_spring`, `_rake`, `_rake_2`,
`_rake_3` (it springs, clings with the fore paws and kicks with both hind), `_yowl` (from the `mouth`) and `_stare` (from the `eyes`)
is in `src/data/foeMovesLesser.ts`; `guardBreak` and `parried` borrow the stagger. It dies thrown over onto its right side. Severed:
the head, the neck and the hind legs, each on the killing cut. `check.py` is clean.

### Tripo

Three generations of five. **Built: `s16-cat_from_saturn-a3-20261221`**, task `01a298fe-a12a-7c97-9530-249caf384b09`, model
`01a29900-3fa6-71a3-89c3-2207c32662a9` (`hd`, `v3.5-20261108`, textured). Set aside: a1 (white legs, shaggy fur) and a2 (the head
turned to the lens).

> A cat from Saturn from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, standing on all four paws in a neutral
> stance, symmetric. One very large and peculiar black cat, longer-legged and leaner than any house cat. Its head and neck are held
> straight out in line with its spine, the face looking straight forward over its front paws in the same direction the body points;
> the head is NOT turned to either side. Its fur is short, sleek and smooth, lying flat against the body like a panther's, and it is
> entirely black all over, the legs, paws, chest and belly as black as the back, with a cold blue-black sheen along the spine. Violet
> eyes with black slit pupils and no glow, large upright ears, a long thin tail curled at the tip. Mouth closed. Grim realistic
> dark-fantasy animal, not cartoon. No collar, glow or base.

Negative prompt: `head turned, looking sideways, looking at viewer, twisted neck, white paws, white socks, white chest, white markings, shaggy fur, long fur, fluffy, glowing eyes, collar, wings, horns, extra legs, cartoon, cute, kitten, toy, plush, stone base, pedestal`

## Proof sheets (`tools/creature_shots.mjs`)

- [cat_from_saturn_turn_moon.png](cat_from_saturn_turn_moon.png): front, left, quarter; back, right, the other quarter, by moonlight,
  the model beside its sprite
- [cat_from_saturn_clips.png](cat_from_saturn_clips.png): the prowl (`walk` 0, 20, quarter) and the gallop (`run` 0, 4, 9, 13, left)
- [cat_from_saturn_strike.png](cat_from_saturn_strike.png): `saturn_pin` 22, 34, 37; `saturn_rake` 12, 20, 23; `saturn_spring` 18, 36
- [cat_from_saturn_poses.png](cat_from_saturn_poses.png) (`check.py`, brightened): `saturn_yowl` 16–82, `saturn_stare` 22–80, `death`
  8–79 (front, then left), `stagger` 5–25

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`cat_from_saturn_paint.py`, `tripo_page.worn`): the blue-black fur with its sheen, the
violet eyes with their slits, as it painted them. Its light is evened, its middle held at .095, so the fur is told from the night and not lost in
it. Painted still: the tip of the tail black, where Tripo left it pale, and the lips and the mouth's inside half gone to the sprite's purple-dark.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`cat_from_saturn`, 2048 px a side), on one sheet of 2048 × 2104: 1977
texels to the metre where the baked page had 221. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the
original's own colours (`cat_from_saturn_laid.jpg`). Cut along the picture's islands, its three levels have 10,814 / 3,628 / 1,876 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 862 kB (was 441). Put right on the generator's own picture, at its full size
and no further than this (`tools/creatures/mends/cat_from_saturn.py`): “the very large and peculiar cats from Saturn” (The Dream-Quest of Unknown Kadath), of
whom the tale gives no colour and the sheet a deep black: the tail's tip came white, as a house cat's may. “The violet stays in the eyes' paint, unlit” (the
sheet): it was so strong that a lantern turned it to a hot magenta and drowned the slits; it is greyer and bluer, as light as it was, and the slits are black.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter has only a few single triangles left about the muzzle. The fur's light is no longer evened nor held dark: it is as it was generated, lighter and greyer
behind, along the back of the head, the rump and the hind legs, than before. The purple-dark on the lips is gone with the old page.
