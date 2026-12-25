# The scenes of the points of interest

Asked (2026-12-25): "Make every open-world POI and their props look significantly better in every way."

There are 146 points of interest (`data/pois.ts`): 88 secrets on the land and 58 monuments (`docs/MONUMENTS.md`). Before this a secret
was a name and a line read out over whatever the land's feature had there: a ring of stones, a ruin, bare ground. Now each secret has a
scene of its own, made for the line it tells; and the monuments' pieces were drawn again and dressed.

## How a secret's scene is set

1. `world/poiSpots.ts` finds the spot (the feature, the town's building, the strand, a cliff's brow, a clearing) and which way it looks.
2. `world/scenePlan.ts` `planScenes` runs once the monuments stand: it levels the ground softly, takes up what the feature had there, calls
   the scene, and stands the realm's own growth again about its rim. A scene that says `k.land = true` levels nothing (a strand, a street).
3. The scene is a function in `world/scenes/<realm>.ts`, by the secret's id in `SCENES` (`world/scenes/index.ts`).
4. `world/poiPlan.ts` puts the chest, the flask, the keepsake and the guards where the scene has them. A place set by hand need only leave a
   body's breadth about it (`planSpawns.ts` `laid`); anything found by chance keeps the wider margin, as before.

## What a scene is given

The frame is the monuments': `a` metres out of its front, `c` to its left; `face` 0 looks out of the front. `world/sceneKit.ts`:

| | |
| --- | --- |
| `put`, `group`, `row`, `house`, `model`, `built` | pieces: baked models, built ones (`sc_*`, the monuments', the halls'), the world's own |
| `pool`, `mound`, `ground`, `paved`, `radius` | the land under it: water in a bed, a rise, what it is laid with and how far |
| `strew` | things set by chance, clear of what stands and of the way in |
| `moon`, `glow` | a light with nothing about it: the realm's own moon, or one of the three hues. `wide` for a whole monument |
| `smoke`, `mist`, `embers`, `motes` | what its pieces give off |
| `fx`, `chest`, `flask`, `keep`, `post` | where its phenomenon rises, and what its row holds |

Set `chest`, `flask`, `keep` and `post` before what is strewn: a strewn stone keeps clear of what is already there.

## The pieces built for them

`render/scenes/*.ts`, their sizes in `data/sceneKits.ts` (`w` and `d` half extents, `h` the height; `walk`: no collider): graves and
lights, doors and tables, the country's, the cold's, the dream's, stone, and what grows over or banks against a wall. Made in code; no file was added.

## The monuments

- Their pieces are drawn with `render/workMasonry.ts` (courses, cornices, framed windows, slates, flutes, capitals) and the colossi in
  `render/workShapesColossi.ts`. Sizes and colliders are what they were.
- `world/monumentDress.ts` runs after each blueprint: the moon on its front and over its heart, a pair of lights on the way in, drifts and
  growth against its walls, fallen stone, the litter of its kind, mist. Each realm has its own (`REALMS`).

## The phenomena

`render/poiFx.ts` lays them and `poiFxShaders.ts` draws them; each thins where the world stands close behind it (`softParticles.ts`).

## Photographs

`node tools/poi_studio.mjs <out> [ids or regions]` (docs/TOOLS.md): the place alone on its own land, in seconds.

## What holds it

- `tests/poiScenes.test.ts`: every secret has a scene, of pieces that exist and draw, with a light, a place for all its row asks for, and
  nothing solid where a guard is posted or a hand reaches.
- `tests/sceneFights.test.ts` (an audit): no two surfaces of a scene in one plane, and nothing of it in the air but what `HUNG` names, with its
  reason. One scene alone: `PLACE=<id> npx vitest run --mode audit tests/sceneFights.test.ts`.
- `tests/pois.test.ts`, `tests/monuments.test.ts`, `tests/poiFx.test.ts`, `tests/poiHidden.test.ts` as before, and the world's audits.
