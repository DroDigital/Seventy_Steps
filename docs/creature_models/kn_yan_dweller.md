# 40. K’n-yan Dweller

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `kn_yan_dweller` · lesser · `skirmisher` · built (Phase 15a)

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) gives the sentinel “a short sword or kindred weapon
at his side”. The party’s spokesman “pointed first to his own eyes, then to his forehead, and then to his eyes again”.
Their “unvocal radiations of thought” make an unusually readable attack possible without moving the lips.

| The tale says | The sprite says | The model does |
|---|---|---|
| Tall, lean, poised, dark patterned robe, filleted black hair, bright trappings | Black hair and a gold-edged coat narrow from the side. Frames 532, 549, 543, 549m, 539, 540. | Bound hair and narrow gilt edges on a dark blue robe (blue-black until 2026-12-28). Use bearing, clothing and gesture for identity. |
| Swords and partial dematerialisation | A blade crosses the waist in the attack. | Short sword low in the right hand, free left hand always visible against the robe. Leave a fading outline on the step. |

## Body and motion

**H / R / aim** 1.890 / 0.378 / 1.134 m. 160 HP, 34 poise, damage 22, speed 3.6 m/s, aura 0.2, sanity damage 2.
Biped, sword bound to `handR`, tip `point`, `handL` and `brow` aligned for the two thought gestures. The head almost
stands still as the feet cross. Give the bound hair its own delayed swing. Hang the continuous skirt on eight double
columns with `DRAPE`. Check both evasion directions and the stairs. The cold trim must still show the turn in the market.
Sever head and limbs on killing cuts, taking the sword with its hand. Red blood. Keep the field note on sensation and pain.

## Proposed §10 attacks

Far bracket 3–12 m. Total power **4.10**. Keep the old reposition as a non-damaging link after the long cut. Test the
landing against walls and allow the full recovery before a new tell. It counts as neither of the two distant attacks.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `tsathian_draw` · sweep | 19/4/22 | 0.70 | A short gold line from the right hip and a scrape. Guard `point` across the waist. |
| `tsathian_hilt` · slam | 36/6/33 | 1.25 | Both sleeves rise, brass rings through a wide flash. Sidestep the falling `handR`. |
| `tsathian_measure` · combo | 23/6/6 | 0.65 | `point` tests the left shoulder with a thin glint and a swish. Hold for the reverse. |
| `tsathian_measure_2` · combo_3 | 26/5/14 | 1.00 | The long diagonal cut runs down with a bright slash and a clang. Roll to the empty hand. |
| `tsathian_fade` · teleport | 25/1/32 | 0 | `chest` turns edge-on, a hollow chime and a vanishing swirl. Find the new outline before closing. |
| `tsathian_thought` · projectile | 48/1/42 | 0.50 | `handL` points from eyes to brow. A rising chord and a narrow gold lozenge at `brow` precede the straight 10 m/s shot (shot radius 0.24 m). Move across it. |
| `tsathian_command` · roar | 54/16/37 | mind 0.45 | The hand returns to the eyes and holds. A falling two-note call and an open ring from `brow` warn of pressure on the mind. Withdraw. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `tsathian_draw` | 0–2.2 | 1.35 | 0.32 | 0.58 | 72° to -48° | 0.30 |
| `tsathian_hilt` | 0–3 | 1.10 | 0.60 | 0.62 | 0° to 0° | 0.95 |
| `tsathian_measure` | 0–3 | 1.55 | 0.34 | 0.65 | -18° to 12° | 0.85 |
| `tsathian_measure_2` | link | 1.38 | 0.42 | 0.49 | 62° to -75° | 0.65 |

## Invented, fitting

The gestures are quoted. Making them hurt and giving thought a visible path are interpretations. The lozenge is a
telegraph in the shape of the robe trim. The hilt blow and fading after the second cut are proposed swordplay. Record
the teleport as a link in the old-job check (`tests/foeMovesets.test.ts` checks openers today). Keep proof that it is
reachable and non-damaging. Avoid a special-only opener that displaces either far attack.

## Page and paint

(As planned on paper; what it wears now is in the last section.)

Spend the 256 px page on the face, bare left hand, hem and fillet. Paint the blue-black cloth pattern
a little lighter at the sleeves so the eyes-to-brow gesture survives the blue light. Save the sharpest gilt
edge for the sword guard. Fit sword, bound hair and closed lower robe separately. At rest the thumb shifts
against the guard and one shoulder rises with a slow breath.

Draft Tripo prompt for the figure

> One tall lean adult with smooth black hair drawn back under a narrow gold band. Long dark blue patterned robe,
> narrow sleeves and bright gold edging. Calm expression, straight back. Stand square, hands empty and visible
> well clear of the hips, with both feet planted. No weapon, head ornament beyond the band, or base.

## Built (Phase 15a, 2026-12-18; its page and its triangles overtaken by the last section)

Built and drawn under `?models` and `?spawn=kn_yan_dweller`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page),
46 bones, 17 clips. The Tripo HD figure below, rigged by Tripo as a biped, with our own robe hung as cloth (`drape`, `CLOTH`), its
own `sword` part below the right hand built in code (`kn_yan_dweller_sword.py`: grip, gilt guard, diamond blade; severed with the
hand), and our clips (`kn_yan_dweller.py`, `_clips`, `_blows`, `_thought`, `_fall`, `_paint`). The hair is cropped close under
the fillet, so no chain. Its move list `tsathian_draw`, `_hilt`, `_measure`, `_measure_2`, `_fade` (the old teleport, a link
after the long cut), `_thought`, `_command` is in `src/data/foeMovesLesser.ts`. `check.py` is clean: the point and edge within the
hit sphere on every active frame, nothing through its own body in any clip.

### Tripo

One generation of five. **Built: `s15-kn_yan_dweller-a1-20261218`**, task `01a286f5-beda-70d3-bd36-f3f5b2cda77a`, model
`01a286f7-028f-7838-9b1a-50d7cd00a136` (`hd`, `v3.5-20261108`, textured), rigged as a biped (task
`01a286f9-75be-772a-b778-42b09c6820ae`, model `01a286fb-6f2a-7b28-9c91-6a2909b4a167`).

> A dweller of K'n-yan from Zealia Bishop and H. P. Lovecraft's "The Mound", full body, standing square in a neutral
> A-pose facing straight ahead. One tall lean poised adult with smooth black hair drawn back and bound under a narrow gold
> fillet band. Long closed dark blue-black patterned robe to the ankles, narrow sleeves and narrow bright gold edging.
> Calm still expression, straight back. Hands empty, bare and visible well clear of the hips, both feet planted apart.
> Grim realistic ancient underground civilisation, not cartoon, not anime. No weapon, no head ornament beyond the band, no
> base.

Negative prompt: `sword, weapon, staff, hat, crown, feathers, headdress, beard, glowing eyes, armour, cape, hood, open robe, stone base, pedestal, cartoon, anime, cute`

## Proof sheets (`tools/creature_shots.mjs`)

- [kn_yan_dweller_turn_moon.png](kn_yan_dweller_turn_moon.png)
- [kn_yan_dweller_strike.png](kn_yan_dweller_strike.png) (`tsathian_draw`, `tsathian_measure --volumes`)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so (the author's word of 2026-12-27 and what follows stand over this).

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`kn_yan_dweller`, 2048 px a side), on one sheet of 2048 × 2232: 869
texels to the metre where the baked page had 86. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the
original's own colours (`kn_yan_dweller_laid.jpg`). Cut along the picture's islands, its three levels have 9,716 / 4,366 / 2,130 triangles (they had 4,990 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 758 kB (was 400). What no generator made of it, 2 % of its surface, is
painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/kn_yan_dweller.py`): Its “long dark blue patterned robe” (its sheet): blue only before and at its left, black at its right and
down its back, and all of it so dark that by night neither the scrolls nor the folds were to be seen. One blue cloth all round, let up, most where it was
darkest; each scroll and fold stands as it was made, and the gold, the skin and the hair as they came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What its painter (`kn_yan_dweller_paint.py`) still makes is the short sword, built in code: a dull steel blade, a gilt guard and pommel, a grip of dark leather. It
is named in `HANDMADE` (`kn_yan_dweller_wear.py`), for the fist is closed about it, and guard and pommel had gone the colour of its skin. The painter's lighter
sleeves and drawn-in highlights are not worn: the mend lets the whole robe up, so the eyes-to-brow gesture is seen against it. The face, the hair and the gold are
the picture's as they came, and nothing is lit.
