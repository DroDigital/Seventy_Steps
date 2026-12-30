# The portals (the gates between the realms)

Asked for on 2026-12-24: "make every portal look significantly better". There are twenty-six gates, in thirteen pairs, and nineteen looks of frame
(`src/data/gateFrames.ts` says which gate wears which: the look of the realm it leads to). A boss's fog is not a portal and is not touched by any of this.

## What is seen

- **A window onto the land beyond.** Each gate shows the land its twin stands in, as one would see it stepping out: a picture of the true place, taken in the
  game, with how far off everything in it is. The shader walks each pixel's own ray into that picture, so near things pass before far ones as one moves in
  front of it, and it is a place and not a poster. Its colours are its own realm's, not those of the realm the gate stands in.
- **It fills its frame.** The opening's own outline is cut to each frame (`src/render/gateOpenings.ts`): a Gothic arch, a five-sided door of the Old Ones, a cleft
  in a peak, an oval of drifting stones. A field of how far each point is from the stone (`src/render/portalOutline.ts`) is what the shader burns the edge by.
- **It is asleep, awake or taking someone.** From afar it is a dim veil that turns on itself; as one comes near the land clears in it, the rim burns, threads
  of light run in from the stone, and it bends about whoever stands before it. Stepping in, its rim blazes; coming through, the twin throws its light outward.
- **Nothing is ever laid over the land seen in it** (2026-12-29, asked: "the portals should still have the cool lookthrough effect and your bright starburst covers the cool effect", "when walking up to it i mean"):
  not on the way up to it, not as one steps in, and not in the dark between, where the same window hangs until one goes through it. `tests/portalWebGL.test.ts` holds it for the gate in the world.
- **Whoever goes in is seen in it** (`src/render/stepThrough.ts`): cut by the pane, and walking on in the land beyond, whole, with their lantern lighting it. They walk on in it while the far side is made, to the place
  where they stand once it is (2026-12-30: docs/VEIL.md, "They walk on in the window").
- **A gate that is shut holds them at its veil**: a fight about it, or the demo's edge. One too strong for them holds them a moment and says so (`gateWalk.ts`).
- **A fight that takes hold of them on the way in draws them back out** (2026-12-30, `GATE_WALK.back`), to where a step on is a step into it again, and the gate says that it is held. Nothing can reach them until they are out. If the horror's own scene begins with it they stand before the gate already.
- **A mount steps through** at the walk's own pace, hoof by hoof; the pace it came at is kept for the far side (`mountPortal.ts` `pacing`).
- **Its air comes through** (`src/render/portalAir.ts`): what drifts in the far realm's air (snow, spores, sand, ash) blows out over the sill, and its mist.
- **It lights what is about it.** One lamp in the far land's colour stands before the veil on the side one looks from.
- **The frames** are built in code, whole on both faces, each from the tale of where it leads: `gateFramesEarth.ts` (nine) and `gateFramesDream.ts` (ten) from the
  pieces of `gateFrameKit.ts` (worn blocks, arches of true wedges, mouldings, turned and swept bodies, bark, crystal, horns, carving that follows the face
  it is cut in). What floats in the Void's, the Lattice's, the Spheres' and the Court's moves (`Frame.add(..., { move })`, `render/motion.ts`).

## The files

| What | Where |
|---|---|
| the numbers (light, reach, waking, the burst) and the eye the far view is taken by | `src/data/portalTuning.ts` |
| the window, wherever it is drawn; the veil in the world; and the same window in the dark between two places | `src/render/shaders/gateWindow.ts`; `src/render/shaders/portal.ts`; `src/render/deep/pane.ts` |
| whoever goes through, seen in it; and in the dark between, pictured on their way in and walking by a clock of their own | `src/render/stepThrough.ts`; `src/render/walkSheet.ts`, `src/render/deep/walker.ts` |
| the veils in the world, their light, motes and flares | `src/render/portalViews.ts` |
| the pictures, loaded as a gate is neared | `src/render/portalWindow.ts`, `public/gates/<gate id>.webp` |
| what of each frame stops a body, in blocks to either side of the way through | `GATE_SOLID` in `src/data/gateFrames.ts`, laid by `src/world/placements.ts` |
| the frames, built off the picture as their gate is neared (`PORTAL.ahead`): a fifth of a second's work each | `src/render/gateFrameAhead.ts`, `gateFrameWorker.ts`, asked by `actorViews.ts` |

A gate with no picture (the demo ships none, and a test has none) is a veil in the far realm's colours, with the same rim, waking and flare.

## The two skies made with them

Reported the same day, of two of these windows: "both of those skies look crude (the lattice and the other green one)". What a window shows is the realm's own sky,
so the skies were made anew (`src/render/shaders/skyCosmos.ts`), and the windows onto them taken again:

- **The Pale Lattice** (`lattice()`): a roof of glass in two layers of tilted panes, joined by hairlines of light, and long six-sided spires of quartz hanging
  from its joints, each cast by a ray and lit by facet, going off into a pale air at the horizon. It was flat pale polygons.
- **The Piping Dark** (`staff()`): the open end of a vast pipe, its bore ringed and black, and out of it ribbons of vibrating strings that sweep the whole sky,
  with notes that ride along them. It was five hoops and some dots.

Their lines are never thinner than a pixel (`skyPx`, taken once at the top of the sky's `main`): what is too fine to draw fades and does not crawl.

## The pictures

`public/gates/<gate id>.webp`: the upper two thirds the colour, the lower third the nearness (white at the veil, black at the sky). All are pictures of this
game, taken by its own renderer: there is nothing to credit. Take a realm's again when its land, sky or light is changed:

    PLAYWRIGHT_MODULE=… node tools/gates/capture_views.mjs <raw dir> <gate id> ... | all      (npm run dev; about half a minute a gate)
    python3 -I tools/gates/finish_views.py <raw dir> public/gates [gate id ...] [--sheet all.png]   (needs: pip install pillow numpy)

`finish_views.py` brings every picture to one light and holds its loudest hues in (`FULL`; `TAME` for a land that needs more).
A gate is named by its own id, and its picture is of the land about its twin. No edit to the source while they are taken: Vite reloads the page.

## Working on one

    node tools/gate_studio.mjs <out.png> [--views front,near,far,side,back] [--flare in|out] [--me 30:0] <frame or gate id> ... | frames | all

stands the gates one after another on a flat of their realm's ground under its sky, mist and grade, drawn by the game's own pipeline: some ten seconds for the
first and two for each more. `node tools/gate_shots.mjs <out dir> [--views far,front,near,side,back] <id> ... | frames | all` photographs them where they stand in the running game.

## The rules of a frame

- Nothing stands in the way through: 1.45 m to either side of the middle is walked through (`GATE_WALK`), and no piece comes within it below the lintel.
- What is lit at rest is a glyph, an eye or a rim, in one of the three anomaly colours; it wakes with the gate (`Frame.glow`). Nothing else glows past a trace.
- Its opening is a row of `GATE_OPENING`, anticlockwise from the right foot, and the frame's stones reach a hand's breadth over it, so no light shows between.
- Its row of `GATE_SOLID` is what of it stops a body, no nearer the middle than `GATE_CLEAR`.
- `tests/gateFrames.test.ts`, `gateOpenings.test.ts` (the opening closed by its frame, the way through clear), `portalViews.test.ts`, `portalWebGL.test.ts` (the veil and the two skies
  drawn) and, in the audit, `assetAudit.test.ts` hold all of it.
