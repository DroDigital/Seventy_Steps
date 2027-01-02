# 42. Gyaa-yothn

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `gyaa_yothn` · lesser · `brute` · built (Phase 15b)

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) gives “great floundering white things, with black
fur on their backs, a rudimentary horn in the centre of their foreheads”. The gait is “surprisingly even and regular”.
The loaded beast that bolts back to Tsath gives the rush its timing. These are riderless foes. Leave the player’s mounts alone.

| The tale says | The sprite says | The model does |
|---|---|---|
| Black dorsal fur on white bodies | The back reads as a single black dome, tapering down behind. Frames 580, 605, 595, 605m, 591, 592. | Break the contour into coarse tufts across the shoulders. Follow the spine with the nap. No shell seam. |
| One small central horn, flat nose and heavy lips, four pads | Pale compact face, blunt snout, broad feet and open mouth | One short dull boss on the brow, a soft lower lip and wide pads. Let the cheeks give at impact. |

## Body and motion

**H / R / aim** 1.650 / 0.900 / 0.990 m. 460 HP, 48 poise, damage 36, speed 3.8 m/s, aura 0.5, sanity damage 3.
Fit a low four-foot rig. Keep the weight over the forefeet, shoulder blades sliding under the dark patch. The pads
land evenly while the barrel moves sideways. At rest the nostrils work and the lower lip hangs. Turn on the inside
front pad. Validate the idle breadth in the pit and turn in red Yoth. The horn belongs to `brow`. The mouth, four
feet and both shoulders need separate anchors. Neck and upper legs sever on death, red blood.

## Proposed §10 attacks

Far bracket 2–10 m. Total power **2.40**. `gyaa_bolt` closes ground and counts only as melee. Limit the two far effects
to different responses to a startled animal. The old charge and bite remain available.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gyaa_nip` · bite | 20/4/24 | 0.35 | The lip curls at a small rose crescent. A short bark precedes the `jaw`. Guard it. |
| `gyaa_brow` · slam | 38/6/37 | 0.60 | Both front pads brace with a grunt. A wide downward mark follows the `brow`. Get off centre. |
| `gyaa_bolt` · charge | 39/15/42 | 0.55 | `chest` dips between the pads. A rolling footfall and two tracks warn of the straight run. Step across it. |
| `gyaa_lean` · combo | 26/6/9 | 0.30 | `shoulderL` heaves out with a low scrape and a curved streak. Expect the other end. |
| `gyaa_lean_2` · sweep | 21/7/36 | 0.35 | `hipR` swings across with a heavy shuffle and a fan of dust. Roll past the flank. |
| `gyaa_stamp` · quake | 48/1/43 | 0.25 | Both forepads lift. A double thump starts a slow wave (5 m/s, 0.9 m wide, 10 m reach) from `chest` as they land. Roll across it. |
| `gyaa_alarm` · roar | 57/21/39 | mind 0.35 | The jaw drops and the black ridge rises. A broken bellow from `mouth` opens a broad ring. Give it room. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gyaa_nip` | 0–2 | 1.18 | 0.34 | 0.48 | 18° to -6° | 0.25 |
| `gyaa_brow` | 0–2.3 | 1.25 | 0.65 | 0.60 | -8° to 8° | 0.32 |
| `gyaa_bolt` | 3–8 | 1.30 | 0.71 | 0.46 | 0° to 0° | 5.75 |
| `gyaa_lean` | 0–2.15 | 1.07 | 0.54 | 0.56 | -80° to 5° | 0.22 |
| `gyaa_lean_2` | link | 1.04 | 0.59 | 0.48 | 108° to 32° | 0.16 |

## Invented, fitting

The escorts call the beasts harmless. The game supplies their hostility. Derive blows from panic under a burden,
the bite from feeding and the alarm from the terror of seeing the creature. The stamp’s travelling shock is a game
effect. The field note calls them blind. The tale gives them a signalling role but makes no claim of blindness.
Suggest “White beasts of burden with black fur down the back. One went home with the gold still on it, and gave the
alarm.” Review the four texts together. No new horns, rider or harness.

## Page and paint

Reserve the broadest strip of the 256 px page for the change from coarse black fur to white flank.
Vary the bottom edge of the fur in the silhouette. Use softer greys under the jaw and pads so the leading
foot stays distinct from the chin. Fit the small horn and the shoulder tufts after the gait works.

Draft Tripo prompt for the animal

> One low, broad, white four-footed beast of burden. A thick black pelt follows the spine over its shoulders.
> Blunt pale face, flat nose, heavy lips and a single stub of horn midway across the forehead. Massive barrel,
> short legs, four broad soft pads planted apart. Relaxed stance, mouth slightly parted. No shell, saddle or rider.

## Built (Phase 15b, 2026-12-18; the triangles, the page and the paint of the feet overtaken by the last section)

Built and drawn under `?models` and `?spawn=gyaa_yothn`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page),
22 bones, 17 clips. The furred load animal (decided 3): the Tripo HD body below, unrigged, with our own four-footed skeleton,
weights and clips (`gyaa_yothn.py`, `_body`, `_clips`, `_blows`, `_fall`, `_paint`). One small central horn, owned by `brow`;
the black pelt runs down the spine over the shoulders and back, the face, flanks and legs bare white. Tripo modelled small
hooves on all three tries; the mesh draws each round into a broad soft pad, painted soft grey (`gyaa_yothn_body.py`). It walks
in the four-beat of a laden ox and hurries in an even rolling pace; it turns about its inside front pad, which barely lifts
while the other three step round it. Its staggers rock it back onto its haunches; it dies on its knees, the hind end after,
and rolls onto its right side, the upper legs held folded against the body as it goes over and then stretched out past the
lower, which are gathered: no leg passes into another. Severed on the killing cut: the head at the neck, or a leg at its upper
leg (the sheet's neck and upper legs). The field
notes proposed above wait for the author's review, now that the body is visible. `check.py` is clean.

### Tripo

Three generations of five. `a1` (model `01a2878b-9590-789e-882e-21166c6851ae`) grew two side horns and hooves; `a2` (model
`01a28790-f107-7534-9323-80b31c5b95cb`) a trunk and tusks. **Built: `s15-gyaa_yothn-a3-20261218`**, task
`01a2879f-1983-7e55-92d6-70b1a05a9e84`, model `01a287a1-0643-79af-9b3c-67df7c04d6b8` (`hd`, `v3.5-20261108`, textured).

> A gyaa-yothn, a beast of burden from Zealia Bishop and H. P. Lovecraft's "The Mound", full body, standing four-footed in a
> neutral relaxed stance, symmetric, facing straight ahead. One low, broad, great floundering white animal shaped like a heavy
> hornless ox or bison, larger than an ox. Its face is blunt and pale like an ox's: a short broad flat muzzle with wide
> nostrils, heavy soft hanging lips, small dull eyes, small rounded ears. ONE single short dull stub of horn sits in the exact
> centre of the forehead; there are no other horns. A thick coarse black pelt runs along the spine over the shoulders and back
> like a mane; the face, flanks, legs and belly are smooth bare white skin. Massive barrel body, short thick legs ending in
> four broad round soft padded feet, with no hooves. Grim realistic underground beast, not cartoon. No saddle, harness, rider
> or base.

Negative prompt: `trunk, elephant, tusks, side horns, two horns, cow horns, antlers, hooves, cloven hooves, claws, wool, sheep, saddle, harness, rider, glowing eyes, stone base, pedestal, cartoon, cute, toy`

## Proof sheets (`tools/creature_shots.mjs`)

- [gyaa_yothn_turn_moon.png](gyaa_yothn_turn_moon.png)
- [gyaa_yothn_strike.png](gyaa_yothn_strike.png) (`gyaa_brow`)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`gyaa_yothn`, 2048 px a side), on one sheet of 2432 × 2048: 551 texels
to the metre where the baked page had 56. The few triangles that no cut could put right, 5 % of its surface, wear a picture sampled anew from the original's
own colours (`gyaa_yothn_laid.jpg`). Cut along the picture's islands, its three levels have 15,391 / 7,566 / 4,214 triangles (they had 5,000 / 2,500 / 1,150);
shape, bones, clips and hurt shapes are as they were. The file is 1,514 kB (was 468). Put right on the generator's own picture, at its full size and no
further than this (`tools/creatures/mends/gyaa_yothn.py`): “great floundering white things, with black fur on their backs” (The Mound): the black came on the
neck alone. The same pelt, its own, runs on down the spine and over the rump, and ends in the points of its locks. And it goes on “wide pads” (its sheet):
where a hoof's horn and cleft came on them the white of its legs is grown over, greyed toward the ground.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted by code. The black on its back is its own mane laid again in laps (`MANE`, `_nap` in the mend): out from the spine, down either side
and straight down over the rump. Face, flanks and legs are the generator's white, and the horn is a pale bone. No eye light is given to it in
`src/data/eyeLights.ts`.

The mesh has round pads, and the generator's picture said hoof on them, dark grey with a cleft in front. The white of the legs is grown down over that and goes
a soft grey toward the ground (`_feet`). Where the white between the locks of its mane showed over the shoulders, more laps of the mane lie.
The pelt ends in locks that hang to a point, broad and narrow, along either flank and round over the rump (`_points`, `LOCKS`).
