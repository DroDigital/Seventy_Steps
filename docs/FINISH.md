# Finish: how a Tripo model and a wall wear a true surface

2026-12-31. The author: "Replace all generic open-world props (excluding trees and houses), dungeon and boss room assets, arena props, quest items,
keepsakes, relics, and purchasable or lootable items with Tripo-generated assets. Ensure that destructible objects retain their functionality, utilizing
Tripo's 'split into parts' feature where necessary." And: "significantly enhance all textures when keeping current code-generated assets and applying
realistic finishes, and preserving the high-quality textures of Tripo assets without degrading them to a retro aesthetic."

Two things carry a finish: a **prop** (a model from Tripo, `public/props/<id>.s7m`) and a **surface** (stone, board, plaster, earth: `public/surfaces/<id>`), and both are
drawn by one path, `src/render/finish/`, in the world's own light.

## 1. What a finish is

Two pages: **colour** (display sRGB, as Tripo or the photograph has it: nothing evened out, repainted or cut to a palette) and **form** (the lean of its fine relief in two
channels, the hollows' dark in the third, its gloss in the fourth). Filtered smoothly, with smaller copies for the distance; no texel warp and no snapping of its corners.

- **In the world shader** (`shaders/world.ts`): the block `FINISH` takes the colour from the page, leans the normal by the form page for the lantern, the lamps and the moon, darkens the
  hollows in the ambient light, and takes the gloss, metal catching what light there is. Snow, sand, brine, wet, moss and grime still settle on it, by place. `uCharacter` stays 0.
- **In the last pass** (`shaders/post.ts`): a finished surface marks its pixels (the picture's alpha, about 1.085; `render/grounding.ts` knows it), and those pixels keep their own hue: a
  lighter share of the realm's grade, fine steps of brightness and no palette. The rest of the picture is as it was. Pages are measured at the bake for the three hues that mean
  an anomaly (magenta .911, purple .764, green .425 of the wheel, saturation over .3), which the pass would make glow: such texels are turned by the least that will do, and the change is
  written into the asset's record.

## 2. A prop

**From Tripo to the game** (`tools/props/`): a line in `tools/props/sources/<family>.json` (its words, its negative words, its true size, its uses, the ids of what was made) →
`fetch.mjs` (the export, by its signed link, never written down) → `bake.py`:

- the model stood on its feet, its front to +z, at its true size in metres;
- three or four levels of detail that keep Tripo's own unwrap (meshoptimizer, `simplifyWithAttributes`: no vertex moves), each under 65,536 corners, the nearest light enough to be
  drawn by the hundred, and dense enough that its outline is Tripo's;
- its pages as WebP: 1024 for a common thing, 512 for a small one, 2048 for a great piece; form at half the breadth unless its relief needs it;
- where it can be broken, or has a lid, a stopper or a leaf that moves: Tripo's **parts**. The whole model's triangles are named by the part they belong to, so the picture stays the
  whole's own; what a part shows when it comes away is closed and given the material's inside;
- its solids (what stops a foot), its standing places (a shelf's top, a lamp's wick, a table's board) and its box, into `src/data/propModels.ts` (generated: never by hand).

**In the world** (`src/render/finish/`): `library.ts` (reads what a realm, a town, a dungeon or a menu asks for, ahead of need, and lets go what is far), `batch.ts` (all the copies of all
the kinds in a few draws, each at the level its distance asks for, culled for the eye and for each light), `material.ts`. A piece reaches it by the ways props already go: `propPieces`,
`setPieces`, the halls' sets, the rooms' furniture, so that the audits see it and nothing is built twice. Until its file has come, the code's own piece stands in.

- **Colliders, places and saves do not change** for a thing that takes the place of another: the model is fitted to the box the planner knows.
- **Breaking** (`render/breaks/`): the copy is hidden and its own parts fly, wearing its own page.
- **One kind, many looks.** What recurs has several models, and each realm its own family of stone and wood (`data/propLooks.ts`): no realm loses variety.
- **Nothing shines of itself** but a flame, a lit pane, and what the tale says glows.

## 3. A surface

CC0 photographs of real stone, brick, board, plaster, earth and metal (Poly Haven, ambientCG), chosen for the tale's own words, laid at true size (a brick is 21 cm long), dirtied and
darkened by our own hand where the tale says so, and what no camera has seen (the green stone of R'lyeh, the onyx of Kadath, the Old Ones' carved bands) worked from such photographs
and our own relief. `tools/surfaces/` makes them, `src/data/surfaces.ts` names them, `public/surfaces/CREDITS.md` credits them. They take the place of the generated pages of what is
built (the walls, floors, roofs and joinery of dungeons, halls, arenas, towns and monuments), under the same names, so that every piece of code that asks for "brick" gets it.

## 4. What must hold

- Side by side with what it replaces, from the same eye and in the same light, it is better; else the old one stays.
- The realm's mood stays: a hall at .07 to .15 of mean light, dungeons dark, one beam on the fight. A paler or glossier surface is darkened, not lit less.
- Every new thing casts and is seated on its floor.
- The frame's cost is measured and said (`?perf`, `?bench`).
- Every asset is credited, and nothing ships whose licence forbids it (`docs/ASSETS.md`).
