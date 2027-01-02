# 41. Y’m-bhi

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `ym_bhi` · lesser · `brute` · built (Phase 15a)

In [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) these are dead workers “mechanically reanimated
for industrial purposes by means of atomic energy and thought-power”. Only “some were wholly headless”. The last sentry’s
particular mutilations identify an individual. They need no repetition across every worker in the market.

| The tale says | The sprite says | The model does |
|---|---|---|
| The work continues after death | Stooped, bare, bald figure, long fists, torn waistcloth. Frames 555, 572, 566, 572m, 562, 563. | Keep the head, still and down. Show grey-pink muscle, a dark waist rag and an old graft seam round one forearm. |
| Mechanical motion, graftings and losses | A fist extends while the trunk stays bent. | The shoulder starts each action. The elbow locks late and the fingers close last. No mechanical fittings. |

## Body and motion

**H / R / aim** 1.785 / 0.378 / 1.071 m. 240 HP, 46 poise, damage 24, speed 2.2 m/s, aura 0.3, sanity damage 2.
Use a biped with a forward bend high in the spine. At rest an unfinished grasp repeats with a long uneven pause. Preserve
the dragging rear foot’s planted interval. The turn takes two deliberate steps. Hang the rag from the pelvis, off the
knees. Give the jaw no idle chatter. Cap neck, shoulders and thighs for a killing cut. Dark blood. On death let the
hand try once more as the legs fold. The current note about untiring dead labourers holds.

## Proposed §10 attacks

Far bracket 2–9 m. Total power **3.00**. Treat lifting, throwing and tamping as work continued past its purpose.
The distant throw and stamp use the ground available in the guardhouse as well as outside.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `bhi_check` · sweep | 21/5/27 | 0.40 | `armL` bars the path, one blue dash and a sleeve scrape. Block low. |
| `bhi_tamp` · slam | 40/7/38 | 0.90 | Both fists stack, a square of ash settles with a heavy thud. Leave the patch in front. |
| `bhi_take` · grab | 32/5/10 | 0.55 | Fingers open round an empty ring, joints crack. Dodge the unblockable `handR`. |
| `bhi_take_2` · slam | 24/5/35 | 0.50 | `handL` pounds the same place with a flat slap through a broken ring. Move again even if the grasp missed. |
| `bhi_cast` · projectile | 51/1/46 | 0.35 | `handR` scoops a piece of rubble. A stone scrape and a rising fleck precede the flat 9 m/s throw (shot radius 0.33 m) from `palmR`. Step aside. |
| `bhi_tread` · quake | 55/1/49 | 0.30 | `footL` hangs above a pale circle. A heel knock starts a narrow floor wave (6.5 m/s, 0.45 m wide, 9 m reach). Roll through it. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `bhi_check` | 0–2 | 1.12 | 0.32 | 0.52 | -52° to 30° | 0.25 |
| `bhi_tamp` | 0–2.25 | 1.05 | 0.70 | 0.38 | 0° to 0° | 0.35 |
| `bhi_take` | 0–2 | 1.18 | 0.44 | 0.60 | 20° to -8° | 0.32 |
| `bhi_take_2` | link | 1.13 | 0.53 | 0.42 | -15° to 0° | 0.00 |

## Invented, fitting

The graft’s site, rubble, stone shot shape and shock of the stamp are proposals. Keep the wave small and grounded.
The workers’ source of animation grants them no beam, mind control or power to call the dead. Use a distinct,
chipped piece of paving for the throw. Check the market group for overlapping floor warnings.

## Page and paint

On the 256 px page let the hand and forearm share one continuous strip. The graft reads by a slight
change of grey on either side of the seam. Carry warmer pink across the shoulder so its first movement
catches the light. Keep the rag matte and the hand’s shadow separate from its hem.

Draft Tripo prompt for the worker

> One stooped adult labourer with a bald bowed head, dull grey-pink skin, heavy shoulders and overlong arms.
> A ragged dark cloth wraps the waist and upper legs. Unfocused eyes, slack jaw, broad half-open hands.
> Both feet flat, elbows away from the ribs, fingers visible. Plain figure without tools, machinery or base.

## Built (Phase 15a, 2026-12-18; the triangles and the page overtaken by the last section)

Built and drawn under `?models` and `?spawn=ym_bhi`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page), 29
bones, 16 clips. The Tripo HD worker below, rigged by Tripo as a biped (the rag carried by the thighs' own weights), with our
jaw and clips (`ym_bhi.py`, `_clips`, `_blows`, `_fall`, `_paint`): the unfinished grasp at rest, the dragged right foot, the
graft's cooler side on the left forearm (since 2027-01-02 on the right one, where the seam is: the last section). Its move list `bhi_check`, `_tamp`, `_take`, `_take_2`, `_cast` (loosed from the right
palm), `_tread` is in `src/data/foeMovesLesser.ts`; the tread's narrow wave throws a grain of grit every fourth frame, not a
colossus's spray. Severed: the head, the shoulders, the hands at the wrist and the thighs, each on the killing cut. `check.py`
is clean.

### Tripo

One generation of five. **Built: `s15-ym_bhi-a1-20261218`**, task `01a286f5-c208-732a-ac87-c512bcbc8d4b`, model
`01a286f7-8509-7dc4-9c74-2e8efb84910f` (`hd`, `v3.5-20261108`, textured), rigged as a biped (task
`01a286f9-79a8-7ca9-9d7f-73b80cd34717`, model `01a286fc-f535-74d1-ba82-ca3c84ee472c`).

> A y'm-bhi, a dead labourer mechanically reanimated, from Zealia Bishop and H. P. Lovecraft's "The Mound", full body,
> standing facing straight ahead. One stooped adult labourer with a bald bowed head, dull grey-pink dead skin, heavy
> shoulders and overlong arms. A ragged dark cloth wraps the waist and upper legs. Unfocused dull eyes with NO glow, slack
> jaw, broad half-open hands. An old stitched graft seam rings one forearm. Both feet flat and apart, elbows away from the
> ribs, fingers visible. Grim realistic cosmic horror, not cartoon, not cute. Plain figure without tools, machinery or
> base.

Negative prompt: `glowing eyes, machinery, metal implants, cyborg, robot parts, tools, weapon, chains, clothing on torso, hair, armour, stone base, pedestal, cartoon, cute, zombie gore`

## Proof sheets (`tools/creature_shots.mjs`)

- [ym_bhi_turn_moon.png](ym_bhi_turn_moon.png)
- [ym_bhi_strike.png](ym_bhi_strike.png) (`bhi_check`, `bhi_take --volumes`)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`ym_bhi`, 2048 px a side), on one sheet of 2048 × 2144: 805 texels to
the metre where the baked page had 76. The few triangles that no cut could put right, 3 % of its surface, wear a picture sampled anew from the original's own
colours (`ym_bhi_laid.jpg`). Cut along the picture's islands, its three levels have 11,420 / 5,288 / 2,536 triangles (they had 5,000 / 2,500 / 1,150); shape,
bones, clips and hurt shapes are as they were. The file is 881 kB (was 401). Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/ym_bhi.py`): "an old graft seam round one forearm": the stitched ring was there, about the right one, and the skin of one colour
on both sides of it. "The graft reads by a slight change of grey on either side of the seam" (docs/creature_models/ym_bhi.md): past it forearm and hand are a
colder, greyer dead man's.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted by code, and only the graft was put right on its picture: dull grey-pink skin, a dark grey-green rag, dull brown eyes without a light (it
has none in `src/data/eyeLights.ts` either). The warmer pink over the shoulders went with the old page.

The graft is the generator's: a raised, stitched ring round the right forearm, a little below the elbow. The skin came of one colour on both sides of
it; since 2027-01-02 forearm and hand past the seam are greyer and colder (`tools/creatures/mends/ym_bhi.py`). The old page had that grey on the left forearm,
where there is no seam.
