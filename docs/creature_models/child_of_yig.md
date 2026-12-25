# 44. Child of Yig

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `child_of_yig` · lesser · `swarm` · built (Phase 15b)

In [The Curse of Yig](https://www.hplovecraft.com/writings/texts/fiction/cy.aspx) the brood appears as “one convoluted expanse”.
At the fire it is a “seething, brown-speckled mass of wriggling rattlesnakes”. The summon is this encounter in miniature.

| The tale says | The sprite says | The model does |
|---|---|---|
| Rattlers advancing over the floor | A tan knot with a head above it. Frames 896, 909, 905, 909m, 901, 902. | Four brown-speckled snakes, pale undersides. One high neck leads. The other heads turn outward at different times. |
| A horde bites at once | One head comes through the knot | Converge on one low contact. Let the raised head warn where it will be. |

## Body and motion

**H / R / aim** 0.490 / 0.560 / 0.294 m. 80 HP, 10 poise, damage 11, speed 4 m/s, aura 0.4, sanity damage 2.
Use the rat swarm’s single-creature treatment. Sweep a tapered mesh along a jawed spine in code. Keep the four snaking
paths on separate arcs with the lead head free to rise. Give each a different resting ripple and make the travelling
wave follow ground covered. Test the tight turn, the nearest camera and the 25 m outline with the knot intact. No
footfalls or prints. Keep `gore.ts`’s `none` break and red blood. Collapse the necks and uncoil on death, no severed pieces.

## Proposed §10 exception

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `brood_prick` · bite | 20/6/20 | 0.90 | `jaw` rises over a green tick. A dry tail rattle stops as the front head darts low to its right. Roll out of the cluster and strike the knot. |

Start with a 0–1.65 m bracket, contact at 0.84 m, height 0.30 m and radius 0.46 m, an arc of −12° to +46° and
0.50 m travel. Fit the lead fangs throughout frames [20,26). One bite event, one damage roll, no stacking poison.
Record the second swarm exception alongside `rat_swarm`. Granting it a heavy chain or ranged cast would change both the
brood’s threat and the job of [Yig’s summon](yig.md). Test it at the altar as well as under the father’s coils.

## Invented, fitting

Four is a staging choice from the earlier brood of “three or four separate units”. The later swarm has no fixed count.
The leading head follows the paint. The note’s scent trail already describes pursuit. Leave the field note and hiss intact.

## Page and paint

Build the member in code. Use the same strip of the 256 px page along all four backs. Offset the pattern
where the necks meet so the brown speckles break up at the edge of each snake. Put the widest pale scale
under the leading jaw. Stagger the resting ripples so the heads can be counted at the altar. In both lighter
meshes keep the angle of the open jaw, sacrificing individual rattle segments first.

## Built (Phase 15b, 2026-12-18)

Built in code and drawn under `?models` and `?spawn=child_of_yig`: one young rattler (1,200 / 600 / 280 triangles, a 128 px
page, 11 bones, 11 clips) drawn four times as the swarm's knot (`MEMBERS`: four, the lead's head raised over the others).
The same model serves both encounters (decided 4). It slides on its own S-curve (`walk`, `run`), the rattle buzzing only
in the tell; `brood_prick` raises the lead head over the knot, the rattle stops, and it darts low (`child_of_yig.py`,
`_clips`, `_paint`). Tan and brown blotches over a pale belly, the horn rings of the rattle, dark eyes. No part severs (a
swarm). `check.py` is clean.

**On the ground (2026-12-24).** Its slither had been written into the hips' place and not their turn, and it swam metres above and below
the ground; its raised tail and its fallen body went under it (docs/DECISIONS.md, "The Children of Yig on the ground"). All clips but
`hurt_left` and `hurt_right` were baked again on the same mesh and page: it lies on the ground on every frame, but for what it raises, and in its death each
length rolls about itself.

**Its head on its neck (2026-12-25).** The neck's last length, up to the skull, had never been laid in the clay, and the head stood 3 cm clear of
it. The mesh and the page were built again with it (as many triangles, the same paint); at death the neck now lies on its side, its bend flat on
the ground (docs/DECISIONS.md, "The Children of Yig's heads on their necks").

## Proof sheets (`tools/creature_shots.mjs`)

- [child_of_yig_turn_moon.png](child_of_yig_turn_moon.png): the brood at rest from six sides (2026-12-25, each head on its neck)
- [child_of_yig_strike.png](child_of_yig_strike.png): the bite, `brood_prick`, on frames 1, 12, 18, 20, 24 and 34 (2026-12-25; its hit sphere is held by `check.py`)
