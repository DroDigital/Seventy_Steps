# 45. Formless Spawn of Tsathoggua

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `formless_spawn` · greater · `ambusher` · built (Phase 15b)

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) calls them “amorphous lumps of viscous black
slime that took temporary shapes for various purposes”. They “oozed along stone channels” and worshipped the images.
Their lack of toad anatomy matters especially in the room where two appear beside [Tsathoggua](tsathoggua.md).

| The tale says | The sprite says | The model does |
|---|---|---|
| Black slime, temporary shapes | Flat, violet-black folded mass. Two high curls and two lower extensions. Frames 1219, 1240, 1232, 1240m, 1228, 1229. | Lift unequal ridges into the curls and let them disappear into the moving surface. Four working sites match the recipe. No fixed horns, face or eyes. |
| Oozes through channels | Four blunt lobes spread in attack | Pull volume out of the trailing edge to feed a striking lobe. Return it slowly after the strike. |

## Body and motion

**H / R / aim** 2.100 / 1.080 / 1.260 m (`k` 1.105). 700 HP, 100 poise, damage 30, speed 3 m/s, aura 2,
sanity damage 6. Keep slash and blunt resistance and fire weakness. Use a continuous `soft` surface with root,
four short chains, swell tracks and folding morphs. Test a code-built surface first. Give the near-black folds a
muted violet edge in the paint so that moving ridges separate under N’kai’s light. Keep the solid core at lock height
when revealed. Before ambush the mass settles. On a turn the leading edge changes first. Glide without prints.
Fit the hurt capsules to solid lobes. Tear at a fold with a black split on the killing cut. Flatten into the stone at death.

## Proposed §10 attacks

Far bracket 2–10 m. Total power **3.30**. Distinguish the two casts by the weight and angle of the lobe that forms.
Check the wind-ups against the boss’s darkness and the other Spawn’s attacks. Keep the current `ooze` projectile.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `nkai_flick` · tentacle_burst | 20/7/24 | 0.45 | `tipR` thins, a quick wet slap through a violet crescent. Block the narrow side. |
| `nkai_fold` · grab | 37/8/42 | 0.95 | `lobeL` curls under a broad hollow mark with a sucking sound. Roll out of the unblockable fold. |
| `nkai_crest` · combo | 25/6/8 | 0.50 | `lobeR` rolls across with a liquid rush and a rising seam. Keep moving. |
| `nkai_crest_2` · slam | 21/6/36 | 0.75 | `tipL` swells, then falls back through a wide splat with a deep plop. Step across the seam. |
| `nkai_glob` · spit | 50/1/44 | 0.30 | `lobeL` bells upward. A bubbling note and high bead leave `lipL` at 8 m/s (shot radius 0.41 m). Leave the 1.15 m pool, which lasts 150 frames. |
| `nkai_thread` · projectile | 43/1/40 | 0.35 | `lobeR` narrows in line with its prey. A tearing sound precedes a flat 11 m/s streak (shot radius 0.21 m) from `lipR`. Sidestep. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `nkai_flick` | 0–2.45 | 1.72 | 0.38 | 0.42 | 105° to -20° | 0.00 |
| `nkai_fold` | 0–2.55 | 1.53 | 0.70 | 0.48 | -44° to 8° | 0.18 |
| `nkai_crest` | 0–2.4 | 1.46 | 0.56 | 0.33 | 82° to -55° | 0.12 |
| `nkai_crest_2` | link | 1.55 | 0.64 | 0.40 | -15° to 0° | 0.00 |

## Invented, fitting

The lips are momentary nozzle shapes. The straight cast is a pinched-off thread of the same slime. The tale gives
no rule that the last meal dictates the shape. Suggest “Black slime moves in the channels of N’kai. It takes the shape
it needs and lets it go again. Fire makes it draw back.” Review all four languages together when the look is settled.

## Page and paint

Build the folds in code on one surface. Give each working lobe a continuous path into the centre of the
256 px page so a ridge can roll through the body without crossing a hard colour change. Use violet-grey
on a few high folds and keep the troughs black. At rest move one ridge into the next at irregular intervals.
Check for stretched texels when the lip narrows. Keep the same four roots through both mesh reductions.
(The plan for its first page; what it wears today: the last section.)

## Built (Phase 15b, 2026-12-18)

Built in code as the decision's temporary surface (decided 4) and drawn under `?models` and `?spawn=formless_spawn`: a soft
body (4,200 / 2,300 / 1,100 triangles, 256 px page, 13 bones, 16 clips): a low black mass with ridges, two unequal curls
rising from it and two lips at its foot that run out into the striking tips, four lobes in all. Its skin moves by bone and by
four morphs (`quiver`, `roll`, `gather`, `flatten`); each tip is aimed at the game's hit sphere frame by frame
(`formless_spawn.py`, `_clips`, `_blows`, `_paint`). Near-black with a violet sheen in the folds. The right lobe severs on the
killing cut. `check.py` is clean. The shape is to be replaced when the author settles the Spawn's look;
the field note above waits on that.

## Proof sheets (`tools/creature_shots.mjs`)

- [formless_spawn_turn_moon.png](formless_spawn_turn_moon.png)
- [formless_spawn_strike.png](formless_spawn_strike.png) (`nkai_fold`)

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), at 481 texels to the metre where there were 60: `formless_spawn_painted.jpg`, 2048 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What it lays is the slime of one of the Other Gods, the black wet hide of its breast that hangs in folds: down the mass, and drawn out along each of the
four shapes it puts forth. It is near-black all over, blacker in the troughs, with a muted violet on the high folds and along the backs of the curls. One
gleam before the mass lay as broad and as even as a rag; it has a slope in it now, bright at its rim and going down into the slime. Nothing of it is lit.

Seen and left: at the ends of the two lobes before it the folds lie in rings, and some of the gleams read as white blotches.
