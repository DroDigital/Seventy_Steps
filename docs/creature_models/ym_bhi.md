# 41. Y’m-bhi

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `ym_bhi` · lesser · `brute` · design for review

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
