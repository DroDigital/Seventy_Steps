# Heights: every question for the ground says from what height it asks

The seam: `src/world/storeys.ts` (`setStoreys(layout, Storeys)`); `terrain.ts` asks it; `CollisionWorld.tiers` (`tiers.ts`) tells the systems and the picture.

Decided:
- Everything that would change play is behind `tiers.at(x, z)`: places with one floor are exactly as they were.
- "Near" where floors lie over floors: `apartInHeight(w, a, b, ha, hb)`. Heard: `heardShare(w, a, b)` (1, a third, 0).
- A lens, a ray, a thing in the air asks with `floorUnder` (no step up); feet with `ground(x, z, y)`.
- Colliders gain `deck` (its top is a floor, stepped onto) and `edge` (open edge: the investigator goes over and falls to the floor beneath).

Steps:
- [x] the seam, terrain, colliders, openings, gloom, ground kinds
- [ ] systems: movement, falls, drops, camera; every other ground call
- [ ] systems: near rules, perception, sounds
- [ ] render, ui, main
- [ ] saves
- [ ] tests (tests/storeys*.test.ts, tests/groundCalls.test.ts)
- [ ] docs: CHAMBERS.md, MAP.md, DECISIONS.md
