# 55. Cat from Saturn

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `cat_from_saturn` · lesser · `pack_hunter` · design for review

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
mind is the game’s; keep it without an eye light. Earth’s cats in the same battle “spit and yowled and roared”.

## Page and paint

On the 256 px page paint the fur a deep black with a cold blue-black sheen along the back, the eyes violet with a black
slit, the mouth’s inside purple-dark as the sprite has it.

Draft Tripo prompt for the cat from Saturn

> One very large black cat, longer-legged and leaner than any house cat, thick short fur, violet eyes with slit pupils,
> large ears, a long tail curled at the tip. Standing on all four paws, head level, mouth closed. No collar, glow or base.
