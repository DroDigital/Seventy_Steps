# 39. Serpent Man of Valusia

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `serpent_man` · lesser · `mind_thief` · built (Phase 15a)

In [The Haunter of the Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx), the Shining Trapezohedron was
“salvaged from their ruins by the serpent-men of Valusia”. That is the extent of the anatomical evidence here. Leave the stone
in its box. The two forms come from the game (`canonLooks: false`).

| The tale says | The sprite says | The model does |
|---|---|---|
| Serpent-men | Thin upright figure, long muzzle in profile, short dark wrap, splayed feet. Frames 492, 509, 503, 509m, 499, 500. | Old olive scales, pale belly, black claws. Lift the chin before a cast. The arms counterbalance a head-first strike. |
| No second body described | Heavy charcoal coil, flared hood, tail tip up on its left. Frames 515, 528, 524, 528m, 520, 521. | Separate `serpent_man_eldritch` asset. The pale throat expands as the hood opens. The coil feeds out under the neck. |

## Body and motion

`entities/lesser.ts` gives 200 HP, 32 poise, damage 26, speed 3.6 m/s, sanity aura 0.4 and sanity damage 3.
**H / R / aim** 1.980 / 0.264 / 1.188 m (`k` 1.042), then 1.650 / 0.550 / 0.660 m (`reachOf` 1.100, `k` 1).
Use §13’s variant asset route, as for the Whisperer. Use the standard budget for each, with the coil built in code. In the cloister,
change sanity during the wind-up. Check the same attack frame on the new body, recomputed hurt parts and projectile exit.

Fit a biped with a three-link neck, jaw, wrists and toes. Give the other body a continuous spine from tail to skull with
paired hood ribs. Keep the standing figure’s slight, quick circling step distinct from the snake’s sliding turns. The tongue
flicks between breaths. Both rigs need `jaw`, `throat`, `neck` and `brow`. The biped can lose limbs or head on the killing cut,
the serpent head or tail. Cap the joints and keep red blood. No leg prints for the coil.

## Proposed §10 attacks

Use one move list, independently keyed per body. Keep contact on shared parts, even in the biped’s painted claw gesture.
Far bracket 3–14 m before scaling. Total power **2.50**.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `valusia_nip` · bite | 18/4/21 | 0.40 | `jaw` tips left, a small green crescent and a click. Guard the short nip. |
| `valusia_butt` · slam | 33/6/32 | 0.70 | `brow` draws back above the spine, a broad ripple and a dull knock. Step out from under the chin. |
| `valusia_weave` · combo | 24/5/7 | 0.30 | `neck` cuts across from the right with a narrow swirl and a scale rasp. Wait for the return. |
| `valusia_weave_2` · sweep | 17/5/29 | 0.35 | `jaw` snaps up the other side through a forked flash, teeth clacking. Roll across it. |
| `valusia_drop` · spit | 46/1/39 | 0.35 | `jaw` opens over `mouth`. A wet hiss and falling bead warn of a venom lob at 8 m/s (shot radius 0.26 m). Leave its 0.85 m pool, which lasts 120 frames. |
| `valusia_fix` · projectile | 43/1/43 | 0.40 | `brow` levels, a whine gathers at `eyes`. The straight fang mark flies at 12 m/s (shot radius 0.18 m). Break the line. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `valusia_nip` | 0–2 | 0.95 | 0.32 | 0.56 | 15° to -8° | 0.45 |
| `valusia_butt` | 0–3 | 1.12 | 0.62 | 0.58 | -8° to 8° | 0.95 |
| `valusia_weave` | 0–3 | 1.15 | 0.48 | 0.53 | 78° to -25° | 1.05 |
| `valusia_weave_2` | link | 1.08 | 0.38 | 0.48 | -30° to 42° | 0.35 |

## Invented, fitting

The two silhouettes, the field note’s influence over minds, `foeBlows`’ mind bolt, and the `fang` and `venom` shot forms
are game evidence. The butt and neck weave use the anatomy both pictures share. The straight shot is the existing mind
bolt drawn as a fang. It costs no extra sanity. The note about wearing human faces describes deception. Keep it without
adding a third face, a mask prop or a new spell.

## Page and paint

The biped’s 256 px page needs space for the eye line, chin and belly. Group the scales in broad olive bands
that survive the first reduction. Keep the wrap duller than the claws. On the coil’s page run the pale throat
unbroken down to the inside of the first loop. Test the narrowest hood fold with the head turned. Build this
second surface along the spine in code. At rest let the hood settle a moment after each breath.

Draft Tripo prompt for the walking body alone

> One lean upright reptilian figure, long snake muzzle, close-set olive scales, pale throat and abdomen,
> narrow shoulders, long loose arms and splayed clawed feet. A short dark cloth wraps the hips. Neutral
> standing pose, arms clear of the sides, feet apart, jaw slightly open. Plain unlit materials, no props or base.

## Built (Phase 15a, 2026-12-18)

Both bodies are built and drawn under `?models`, `?spawn=serpent_man` and `?spawn=serpent_man&variant=eldritch`. Each is the
standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page) and carries the one move list in `src/data/foeMovesLesser.ts`
(`valusia_nip`, `_butt`, `_weave`, `_weave_2`, `_drop`, `_fix`), every blow keyed on each body. `check.py` is clean for both: each
strike's mouth, muzzle or brow within the hit sphere on every active frame, nothing through its own body in any clip.

- `serpent_man` (32 bones, 16 clips): the Tripo HD body below, rigged by Tripo as a biped and fitted with our own jaw, neck and
  clips (`serpent_man.py`, `_clips`, `_blows`, `_afar`, `_fall`, `_paint`). The neck is three links, Tripo's one neck bone's
  skin shared out along them; a blow's bend of the neck is shared by the three, and the head follows the chest (`FOLLOW`).
  `throat` is on the middle link. A forked tongue on its own bone in the jaw (`serpent_man_tongue.py`) flicks out past the
  snout between breaths at rest. `MODEL_TONE_SHARE` 0.14 (0.24 at first) keeps the olive from washing grey by moon. Blows by the jaw, head and neck (`by: 'brow'` is not a
  part: the butt and the fixing stare are the head's).
- `serpent_man_eldritch` (25 bones, 16 clips): built in code (`serpent_man_eldritch.py`), the continuous spine from the raised
  tip on its left through a broad ground loop and a smaller loop laid on it to the reared trunk, the hood on two pairs of ribs
  (the lower on the chest, the upper on the neck), widest beside the skull and joined behind the neck, the pale throat dull down its front. The loops lie still; the free end carries
  the slide's wave. `MODEL_TONE_SHARE` 0.22 keeps its green by moon. Severed on the killing cut: the neck, the tail, or the jaw
  on a cut across the face (the sheet's head or tail).

Open for the author's eye: the coil's trunk stands taller over the loops than the frames'. (The hood, narrow from the front,
and the biped's olive, grey by moon, were mended the same day.)

### Tripo

Five generations allowed; four used, all from the sheet's prompt made more exact. `a1` (task `01a286f5-ba4c-73fd-a2f7-14a0b4535c54`)
to `a3` (`01a286f7-2539-7059-8571-826c94155c43`, `01a286fa-1a97-70cd-9bec-34bd6cd62b88`) grew a tail or fused the legs, which the
tale and the frames do not give. **Built: `s15-serpent_man-a4-20261218`**, task `01a28700-bff9-76b3-a53d-fd879b15985e`, model
`01a28701-a345-7d6d-ae4b-a030300b01fb` (`hd`, `v3.5-20261108`, textured), rigged as a biped (task
`01a28703-11f0-7acb-bc07-214fc7ab338b`, model `01a28706-9e96-73d6-bd9a-22fd6bb71b30`, export `01a28709-c1f7-7c94-8f4f-96fdcfb7e21a`).

> A serpent-man of Valusia from H. P. Lovecraft's "The Haunter of the Dark", full body, neutral A-pose, standing straight
> facing ahead. The body is a thin man's body: a human torso, human hips and buttocks and two human legs standing apart
> with a clear gap between them, ending in splayed three-clawed feet flat on the ground. Nothing grows behind the hips.
> Only the head, the long slender neck and the skin are a snake's: a long snake muzzle, close-set old olive scales in
> broad bands, a pale cream throat and abdomen. Narrow shoulders, long loose arms with black claws held clear of the
> sides. A short dull dark cloth wraps the hips. Jaw slightly open, small dark eyes with NO glow. Grim realistic ancient
> cosmic horror, not cartoon. No props or base.

Negative prompt: `tail, lizard tail, reptile tail, snake tail, tail on the ground, digitigrade legs, glowing eyes, wings, horns, hood, armour, weapon, cape, crown, dragon, legs together, stone base, pedestal, cartoon, cute`

## Proof sheets (`tools/creature_shots.mjs`)

- [serpent_man_turn_moon.png](serpent_man_turn_moon.png), [serpent_man_strike.png](serpent_man_strike.png) (`valusia_nip`, `valusia_weave --volumes`)
- [serpent_man_eldritch_turn_moon.png](serpent_man_eldritch_turn_moon.png), [serpent_man_eldritch_strike.png](serpent_man_eldritch_strike.png)
  (`--variant eldritch`: `valusia_nip`, `valusia_butt --volumes`)

## Its own texture again (2026-12-24)

The page wears Tripo's own colours now, its painted-in light evened and its highlights held (by the lantern the throat and shins
burned white): the speckled scales, the plated pale throat and belly, the black claws, the grey wrap. Put right: the scales go under
half of the way to olive ("close-set olive scales"), for Tripo's lean to sand. Painted still: the tongue made in code. The coil
(`serpent_man_eldritch`), built in code, is as it was.
