# Progress: the mason's, carpenter's and smith's kit (`src/render/chambers/kit/`)

Begun 2026-12-31, 23:10 UTC. Branch `wip/kit`, dev server on 5182.

## Learned
- The world's UV: 2 m to the unit (`METRES` in `render/trueUv.ts`), a texture's tile is 4 m. Wood's grain runs along v.
- A world material multiplies its page by the vertex colour (vec3); `aGlow` etc. are optional.
- `tools/pois/studio.ts` draws a scene by the game's own pipeline without the game: the model for `tools/kit/studio.ts`.

## Decided
- One builder (`mesh.ts`): `Parts` holds a mesh to a slot (wall, trim, floor, web, core, timber, board, plaster, iron, lead, glass, roof, rope...).
- Local frame of what stands in a wall: x along it, y up, z out of it toward the eye; its face is at z = 0 and its body behind.
- One sweep (`sweep.ts`) makes mouldings, orders of an arch, ribs, drums, copings and rails: a profile along a line, cut into stones whose joints share a ring.
- `bend` wraps a flat part round a tower; `shade.ts` darkens corners, foot and soot over whatever has been composed.

## Steps
- [ ] references fetched and looked at
- [ ] mesh, profiles, sweep
- [ ] openings, windows, leaves
- [ ] vaults, roofs over
- [ ] piers
- [ ] stairs
- [ ] rails
- [ ] timber
- [ ] outside
- [ ] not men's work
- [ ] ruin
- [ ] studio and tool, pictures
- [ ] tests, triangle counts, hand-over
