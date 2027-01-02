# 50. Ghast

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `ghast` · lesser · `pack_hunter` · built (Phase 16a)

In [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) “something about the size of
a small horse hopped out into the grey twilight”: “that scabrous and unwholesome beast, whose face is so curiously human despite
the absence of a nose, a forehead, and other important particulars”. Ghasts “die in the light”, “leap on long hind legs like
kangaroos”, and fight the gug “nipping and tearing with their muzzles, and mauling murderously with their hard pointed hooves”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Small-horse size, scabrous, a face curiously human with no nose or forehead, two yellowish-red eyes | Pale bone-white quadruped on long legs, large flaps at the haunches, hooves, a rounded noseless face. Frames 263, 288, 278, 288m, 274, 275. | Keep the pale scabrous hide and the hooves. A low brow straight into the scalp, no nose, a wide lipped muzzle and two small yellowish-red eyes, which burn in the gloom since 2027-01-01 (docs/EYES.md). |
| Long hind legs, hops like a kangaroo, hard pointed hooves | Stands on four legs; the attack frames rear | Long digitigrade hind legs carry the weight; short forelegs with pointed hooves reach and maul. The body rides forward of the hips. |
| Coughing gutturals; they die in the light | — | The throat pumps on each cough. Light is the existing weakness; no glow but the eyes'. |

## Body and motion

**H / R / aim** 1.210 / 0.660 / 0.726 m. 250 HP, 46 poise, damage 28, speed 4.6 m/s, aura 0.4, sanity damage 2, weak to light.
Use a hopping quadruped rig: a long hind-leg chain with a long foot, a short foreleg pair, a forward neck and a jaw. The
walk is a forelimb shuffle; past a jog it hops on the hind legs with the forelegs tucked, as the tale has it. At rest the
head jerks between sounds and the forehooves paw. The turn is one hop and a pivot. Cap the neck, shoulders and hips for a
killing cut (`gore.ts`: sever, dark). On death it folds onto its forelegs, then the hind legs kick once. The current note
(“it barks when it laughs”) has no source: the tale’s ghasts cough. Proposed note: *A ghast leaps on its hind legs like a
kangaroo and dies in the light. It coughs as it comes. They eat one another.*

## Proposed §10 attacks

Far bracket 2.4–10 m. Total power **5.30**. Muzzle and hooves are the tale’s two weapons; the leap is its gait.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `ghast_nip` · bite | 18/4/20 | 0.65 | `muzzle` darts in low, a short pale snap and a wet click. Guard, or stand a pace off. |
| `ghast_hooves` · slam | 34/5/32 | 1.25 | It rears on the hind legs and drives both `forehooves` down: a hoof-shaped double dent and a dull crack. Roll aside as it rises. |
| `ghast_leap` · lunge | 30/10/34 | 1.15 | The hind legs coil, then it clears 4.8 m muzzle first. Roll aside as the feet leave the ground; it lands past you. |
| `ghast_maul` · combo | 22/6/6 | 0.50 | `muzzle` tears from its right… |
| `ghast_maul_2` · combo_2 | 16/6/8 | 0.50 | …back from its left… |
| `ghast_maul_3` · combo_3 | 36/5/36 | 0.85 | …then a short hop and both `hindhooves` stamp. Guard the two tears, roll the stamp, strike as it lands. |
| `ghast_cough` · roar | 40/40/30 | 0 | `throat` heaves a run of coughing gutturals from the `mouth` (mind 0.40). Put stone between you or strike it while it coughs. |
| `ghast_fling` · projectile | 46/1/40 | 0.40 | It turns its rump and the right hind hoof scrapes, then kicks back one shard of bone or stone (10 m/s, radius 0.22) from `hoofR`. Turn to the scrape and step off the line. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `ghast_nip` | 0–1.8 | 1.00 | 0.40 | 0.55 | 12° to −6° | 0.50 |
| `ghast_hooves` | 0–2.3 | 1.20 | 0.70 | 0.35 | 0° to 0° | 0.40 |
| `ghast_leap` | 2.2–6 | 1.00 | 0.50 | 0.50 | 0° to 0° | 4.80 |
| `ghast_maul` | 0–2.6 | 1.15 | 0.45 | 0.60 | 60° to −40° | 0.60 |
| `ghast_maul_2` | link | 1.15 | 0.45 | 0.55 | −50° to 60° | 0.50 |
| `ghast_maul_3` | link | 1.30 | 0.70 | 0.35 | 0° to 0° | 1.20 |

## Invented, fitting

The kicked shard is the game’s: the tale gives the hooves, the Vaults of Zin their stones and bones, and the ghasts no
missile. The rearing double stamp and the hop that ends the maul put the tale’s “hard pointed hooves” into reach. The
cough as a cry on the mind follows the tale’s “coughing gutturals” and the creature’s existing voice. The eyes are lit (2027-01-01, docs/EYES.md): they "glowed in the gloom" before the beast was seen.

## Page and paint

On the 256 px page give the face its own strip so the missing nose and brow read as smooth skin, not shadow. Paint the hide
scabrous in two near greys, warmer on the hind legs. The hooves are darker horn, the inside of the muzzle dull red. (So it was first painted; what it wears
today: the last section.)

Draft Tripo prompt for the ghast

> One pale scabrous beast the size of a small horse, standing on long powerful hind legs like a kangaroo, short forelegs
> ending in hard pointed hooves. A face curiously human but with no nose and no forehead, a wide lipped muzzle, two small
> yellowish-red eyes. Rough grey-white skin, lean ribs. Neutral crouch, forelegs slightly raised, mouth closed.

## Built (Phase 16a, 2026-12-21)

Built and drawn under `?models` and `?spawn=ghast`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page, 161
texels to the metre), 22 bones, 18 clips. The Tripo HD body below, not rigged by Tripo: its skeleton, weights by region (the
short forelegs and their hooves, the hind legs from haunch to hoof, a jaw and a throat cut from behind the lips), clips and
paint are this repository's (`ghast.py`, `_body`, `_clips`, `_blows`, `_fall`, `_paint`). It hops on both hind legs together,
each heel lifting about the ball of its hoof, the short forelegs carried up before the chest; the idle paws with one forehoof
then the other and settles itself with a small hop, and the turn is a pivoting hop. Its moves `ghast_nip`, `_hooves`, `_leap`,
`_maul`, `_maul_2`, `_maul_3`, `_cough`, `_fling` are in `src/data/foeMovesLesser.ts`: the hooves rear it up on its hind hooves and
stamp both forehooves down; the leap goes muzzle first and lands on the hind hooves; the third maul hops up and drives both hind
hooves forward, then springs back; the cough is five coughs with the head shaken; the fling turns its rump on two hops, scrapes
the ground twice with the right hind hoof, kicks the shard back past it and hops round again. Guard break and parried borrow the
stagger. Dying, it shudders, folds onto its forelegs and goes down, and one hind leg kicks once. Severed: the head, the forelegs
at the shoulder and the hind legs at the hip, each on the killing cut. `check.py` is clean but for the fling's launch point: the
shard leaves its default `[0, 0.726, 0.96]` while the right hind hoof is at `[0.21, 0.27, 0.6]` on frame 46, so the move's
volley needs that `at`.

### Tripo

Four generations of five. **Built: `s16-ghast-a4-20261221`**, task `01a298fe-9d89-7e2a-b107-69cfd8c69509`, model
`01a298ff-f517-78bc-80e9-c884d4231381` (`hd`, `v3.5-20261108`, textured), not rigged. Turned down: `a1` (task
`01a298f0-e3ce-7c91-9212-80b03dfdb140`: clawed feet, a lizard's muzzle), `a2` (task `01a298f3-3068-756a-9fe2-976ff0243d37`:
talons, hands, a tail, a dog's muzzle), `a3` (task `01a298f7-b6df-7130-b94e-e6b8ee23876d`: a lizard's face, a tail, spikes down
the back, hands).

> A ghast from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, symmetric neutral stance facing straight
> ahead. One scabrous, unwholesome, hairless pale beast the size of a small horse, its body held nearly upright over its hips.
> It stands on two long, powerful goat-like hind legs, bent back at the hock, each ending in a single black cloven hoof exactly
> like a goat's. Its two short thin forelegs are held raised before the chest like a goat's front legs, and each ends in a
> small hard pointed black hoof instead of a hand: no fingers at all. Its head is a bald, hairless, curiously HUMAN head, a
> man's face, but with NO NOSE, only smooth flat skin where the nose should be, and NO FOREHEAD, the skull sloping straight
> back from the brows; the jaw is pushed a little forward into a short, wide human muzzle with thick closed lips; two small
> yellowish-red eyes with no glow. Rough scabrous grey-white skin, lean ribs, a smooth back. The rump is round and bare like a
> man's. Grim realistic cosmic horror creature, not cartoon. No clothing, no base.

Negative prompt: `tail, dinosaur, lizard, reptile, crocodile, raptor, spikes, spines on back, scales, claws, talons, toes, bird feet, fingers, hands, paws, nose, nostrils, long snout, dog face, beak, horse head, forehead, horns, ears, fur, hair, wings, glowing eyes, clothing, stone base, pedestal, cartoon, cute, toy`

## Proof sheets (`tools/creature_shots.mjs`)

- [ghast_turn_moon.png](ghast_turn_moon.png) (the quarter view by moon, beside its sprite)
- [ghast_strike_hooves.png](ghast_strike_hooves.png) (`ghast_hooves --volumes`, frame 37: both forehooves in the hit sphere)
- [ghast_strike_maul_3.png](ghast_strike_maul_3.png) (`ghast_maul_3`, frame 36: the leap onto both hind hooves)
- [ghast_fling.png](ghast_fling.png) (drawn by `check.py --clip ghast_fling`, not the game: frames 12, 27, 38, 46, 52 and 80,
  from the side and the quarter; the game's clip shots crashed on a shared machine)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`ghast`, 2048 px a side), on one sheet of 2048 × 2120: 1529 texels to
the metre where the baked page had 177. The few triangles that no cut could put right, 4 % of its surface, wear a picture sampled anew from the original's own
colours (`ghast_laid.jpg`). Cut along the picture's islands, its three levels have 9,963 / 3,604 / 1,608 triangles (they had 5,000 / 2,500 / 1,150); shape,
bones, clips and hurt shapes are as they were. The file is 726 kB (was 385). Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/ghast.py`).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted by its painter any more: the hide is the generator's own pale grey, the hind hooves its own black and the eyes its own red. The light
in the eyes is the game's (docs/EYES.md), not the picture's. Two places are put right since 2027-01-02: the picture had two nostrils where the tale has no nose,
and the forehooves were painted finger by finger; they are one black horn now, paler toward the wrist.

Seen and left: the forehooves were modelled cleft to the wrist, with a spur behind like a thumb, and no picture can close that.
