# Rain, and the water it leaves

2026-12-31. The author: "Please enhance the rain effects to achieve greater realism and rectify the inconsistencies in puddle rendering. Currently, puddles
occasionally appear beneath paving stones—with wave effects visible only through cracks—or manifest invisibly on grass. Ensure these improvements maintain
optimal performance while maximizing visual fidelity."

Photographed by `node tools/rain_shots.mjs <out dir>` (the same puddles in any build of the game: `--url`).

## What was wrong, and why

1. **Waves in the cracks.** In the wet every joint between two stones was handed the whole of a puddle's drawing (`hollowWater`, 2026-12-21): the mirror, the
   moving waves, the drops' rings. A ring is wider than a joint, so it was seen only where it crossed one: water under the paving.
2. **Rings with no water.** Where the noise laid a real puddle, the stones kept their own relief, their lit sides and their shadows, and up close their true
   depth (the displaced faces), and grey rings were drawn over them. Nothing was level, so nothing read as water.
3. **Puddles nobody can see.** The mask never asked what the ground is. On turf the pool lay under the blades with a mirror too faint to show, and only its
   rings came through. It also lay on slopes of up to thirty degrees, where no water stands.
4. **Rings that shine by themselves.** A ring was a constant grey added to the picture: as bright in a black field as under a lamp.
5. **Rain nobody can see.** The streaks were drawn into the world's picture, and the mist is laid over that by the depth of whatever stands *behind* each pixel.
   A drop two metres from the eye before a misty street was covered by a hundred metres of mist. What was left was thin, of one colour, lit by nothing.
6. **Rain that falls through things.** Only a dungeon's roof stopped it: not an eave, a bridge, a porch or a bough.
7. **Landings that know nothing.** A spark leapt up at one place while a ring opened at another, on water, turf and stone alike.

## The water: one water, with one level

Everything that asks whether water stands somewhere asks one thing (`shaders/puddle.ts`; in TypeScript `world/puddles.ts`; the numbers in `data/rainTuning.ts`):

- **The basin** is a broad noise over the land, of whole numbers (`cellHash`), so that every graphics card, either stage of a shader and the game's own code lay the puddles
  at the very same places. (The noise there was is in floats, whose rounding turned its answer about a few hundred metres from the world's middle.) **The level** is how far the water stands up the ground's form
  there: 0 none, 1 the crests just drowned. It rises with the rain, falls as the ground dries, and is lower where the ground drinks (`pool` in
  `data/surfaceRelief.ts`, now for every kind of ground: laid stone and mud hold it, earth less, turf and leaves only in their deepest dips, sand and snow never).
- **Only level ground holds it**: whole below 4°, none from 10°. (Half the roads lie within 3°.)
- **At a puddle's rim the joints fill, then the stones stand out of it as islands, then all is under one sheet**, within a foot of ground (`rim`; at twice that, most
  of a puddle was wet joints and no water: the second round of pictures). Away from a puddle a joint is dark and damp,
  and that is all: no mirror, no wave, no ring.
- **Waves and rings are on open water only**, so none is ever cut up by the stones.
- **A floor whose stones stand each by itself** (the courts of `render/floors/lay.ts`: blocks with the ground between them) is one floor to the water: it rises in the gaps, over the
  worn edges and over the tops. The edges had been left dry, and cut a pool on such a floor into as many pieces as it had stones (`STONES` in `render/worldMaterial.ts`, `rim` in the world shader).
- **It is flat.** Up close the displaced faces stop at the water's level; the relief's light, its shadow and its hollows leave off under it.
- **It has depth**: the bed darkens as it goes down, brown and cloudy over earth and mud.
- **In turf the grass goes under**: its blades sink and only their tips stand out, while the water stands and no longer. Dry, the field is as it was.
- A drowned hall's floor, a realm's standing damp (R'lyeh, Innsmouth) and a road's ruts are the same water by the same rule.

**What it gives back.** The sky's haze, bright low down and dark overhead, so a ring shows a light side and a dark one and needs no colour of its own. The moon
and every lamp by the sea's own glitter (`shaders/water.ts`), drawn out toward the eye by the waves too small to see. What stands over it, by the post pass's
mirror, broken by the same rings (`shaders/wetReflect.ts` had sines of its own).
**And the mist over it** (`shaders/mistMirror.ts`). On a dark night the sky gives a pool next to nothing: what the eye sees of a street is the mist, lit by its lamps, and that is
laid on in the post pass, after the water has been drawn. A brim-full pool four metres across lay there and looked like dark stones. So the post pass gives a pool the mist along the way
its light comes, worked out and not marched (its banks are not in it), and every lamp's halo. A ring's flanks catch the low sky and the lantern (`crest`), or a dark pool's rings are not seen.

**The rings.** A drop's ring is a few waves that widen and die, in four sizes, on turned grids, never clipped by the edge of its cell. As they become smaller than a
pixel they turn into roughness and not into noise.

## The rain

- **A picture of its own** (`render/rainPass.ts`), as large as the world's, laid over the mist by the post pass: each drop is dimmed by the mist before it and
  no more. It never touches the marks the world's picture carries in its alpha.
- **Drawn by the graphics card**: the drops are placed by the vertex shader from the time and the wind. The processor does nothing for each of them.
- **Three depths**: a few near and quick, many in the middle, a far curtain. The curtains thicken and thin as gusts carry them.
- **Lit by what is there**: the lantern, the lamps, the windows, the moon, the lightning; most where the light is behind the drop, as rain is.
- **Never so bright that it hides who stands behind it** (`bright`): a drop before a lamp in a black court shone like a wire, and the horror was lost behind a curtain of them.
- **It lands on what it meets.** A map of what stands under the sky, drawn along the rain's own slant (`render/rainShelter.ts`), stops the drops at eaves, bridges
  and roofs. It is drawn again only as one walks on. The ground under a roof is drier, and no ring opens there. (The post pass's mirror alone does not know of the shelter:
  it has no texture to spare. What stands over a puddle under an eave is broken by rings that the water itself does not show.)
- **A landing is what the ground makes of it**: a crown on stone, on water a crown, its ring, and now and then the drop that is thrown up after it, hardly anything in turf.
- **Nothing lands on a dungeon's roof**, though one keeps the rain off: a roof is seen from within alone, and the drops that landed on it were seen through the hall.
- **Eaves drip.** Where that map falls away at an edge, water runs off it.

Driven snow and sand are drawn as they were.

## What a body does in it

`puddleUnder` (`world/puddles.ts`) says how deep a foot stands. A stride in a puddle throws three times the drops and higher ones, sounds wetter and lower, and rings it whole; beside
one, the ground's tremor rings it faintly. A hoof in a puddle splashes and raises no clod.

2027-01-02: it asks `holdAt` how much water the ground there holds, by the ground that is drawn (`HOLDS` in `data/underfoot.ts`; docs/GROUNDS.md), not by the name a foot has for it, and the rain's
rings and the drops that rise from R'lyeh's ground ask the same. And it answers wherever a puddle is seen: in what still stands while the ground dries, and in R'lyeh's, which no rain left
(`soakedAt`).

## What is not to come back

From `docs/DECISIONS.md`: wide pale channels between the setts; pale pools of sky in turf and leaf litter; rings on ground that is only wet; every cell ringing at
once; a puddle that takes the lamplight whole and lies there white.

## How it is checked

- The same views before and after, three rounds at the least, and rows of frames for what moves.
- Tests: no mirror, wave or ring in a joint away from a puddle; a drowned floor level to the eye; none where the ground drinks or slopes; the TypeScript agrees
  with the shader; the drops stop at a roof.
- The cost of a frame against the game before, on the same views (2026-12-31): the median of 16 frames, each build alone, drawn in software on four processor cores (so slow, and no word on a real graphics card). In rain: Arkham's street 1777 to 1796 ms, R'lyeh's court 1656 to 1687 ms, a field at Dunwich 1727 to 1589 ms. In clear weather: Arkham's street 1795 to 1717 ms, R'lyeh's court 1692 to 1711 ms, a field at Dunwich 1617 to 1544 ms. The spread between frames of one view is wider than any of these differences: no cost could be measured here. A thunderstorm's rain is three draws, some 12,000 small quads; the map of what keeps it off is drawn again every two metres walked, and every 40 frames.
