# The Colour Out of Space: a horror on the bodiless plan (`form`)

The first horror with no body (docs/CREATURE_MODELS.md, "The formats": `form`; the plan's own tools are the moon-bog wraith's,
docs/creature_models/moon_bog_wraith.md). Decided 2026-12-06 (docs/CREATURE_REVIEWS.md §7): no orb; a shapeless luminous vapour,
a stream and a column by its acts; the game's magenta with its green accent; the shaft stands at the well; the globules cut; one
blow added, a pull toward the well. Its sources: `tools/creatures/creatures/colour_out_of_space.py` (skeleton, ribbons, layers,
parts, anchors), `_clips.py` (what it does when it strikes nothing), `_blows.py` (a clip for each blow), `_paint.py` (its page).
Its file: `public/creatures/models/colour_out_of_space.s7m` (275,652 bytes; 25 ribbons, 212 rows, 374 triangles, 52 bones, 20
clips, a 256 px page; the plan allows 32 ribbons, 800 triangles, 64 bones). `python3 -I tools/creatures/check.py
colour_out_of_space`: clean (67 held, 2 notes: `guardBreak` and `parried` play its stagger).

## The sheet

**Its tale.** "The Colour Out of Space" (1927), the words as the copy read has them: "it was only by analogy that they called it
colour at all"; "a kind o' smoke"; "cold an' wet, but it burns"; "it lived in the well"; "the well shone at night"; "suckin' the
life out"; "can't git away"; "draws ye"; "brushed as if by some hateful current of vapour"; "a detached piece of the
phosphorescence"; "what live beast of earth can pass through solid obstacles"; the light that seemed to "shoot up from the black
pit like a softened ray from a searchlight"; "It was no longer shining out; it was pouring out; and as the shapeless stream of
unplaceable colour left the well it seemed to flow directly into the sky"; "a thousand tiny points of faint and unhalloed
radiance"; "the column of unknown colour flared suddenly stronger and began to weave itself into fantastic suggestions of shape
which each spectator later described differently"; "that riot of luminous amorphousness ... seething, feeling, lapping, reaching,
scintillating, straining, and malignly bubbling"; "shot vertically up toward the sky like a rocket or meteor, leaving behind no
trail".

| | the tale | the sprite (`orb`, `pallid`, magenta glow, scale 5) | the model |
|---|---|---|---|
| what it is | a vapour, a stream, a column; no shape two watchers agree on | a ball, banded violet to green | no body and no orb: 25 ribbons of vapour about an axis, densest and palest by the axis, all but nothing at their edges, frayed at their tips |
| its light | "luminous", "phosphorescence" | a glow | every texel lit of itself; a halo at its heart; lit motes leave its tips all the while ("scintillating"), one in four the green accent |
| its hue | none nameable | magenta glow | the game's: magenta (#E02090), pale (#F0C0E0) by the axis, violet (#8020C0) where it thins, threads of the aura's green |
| how it moves | "seething, feeling, lapping, reaching" | a ball that glides | never steps: each lick leans out and back on its own uneven time; going, its licks are blown back the way it came |
| steel | nothing said of a blade | struck as any sprite | a blade's path parts the ribbons, which close; nothing is severed, nothing bleeds (the plan's own) |
| its end | "shot vertically up ... like a rocket or meteor" | dissolves | gathers to its axis, turning, and goes straight up nine metres, drawn out behind; it goes into 110 lit motes |

Where the tale and the sprite part, the tale chose (no orb: the globule is its seed, not its body). Nothing is added that the tale
does not give: no face, no limb with a hand, no eye. Its "arms" are two low sheets of the same vapour (the column's "reaching"),
named arms only because the column blow is done with them.

**Size and capsule.** Unchanged: the entity's 3.5 m high, 1.5 m about (the orb at scale 5). The tallest lick stands 3.46 m; no
lick reaches past 1.5 m from the axis; the longest current runs 1.72 m along the ground.

**Its parts** (what the blows name, `by`): `column` (the axis, the ten licks and the thinner sheet beside each), `armL`, `armR`
(the two low reaching sheets, at its left and right), `stream` (three currents along the ground). **Its anchors** (`from`): `heart`
(1.75 m up the axis: its halo, and the middle of the bloom's and the flare's spheres), `crown` (3.3 m), `tipL`, `tipR` (the arms'
ends), `wisp` (the end of the longest current: where the pool and the detached piece leave it). `SEVER` is empty.

**What moves at rest.** Everything, always, and nothing twice alike: every lick leans out from the axis and back on its own beat
(its top the most), the currents ripple along the ground, the whole turns seven degrees one way and back and rises and settles a
hand's breadth (a 200-frame loop). It has no chains: a chain swings out of its sheet's plane, and the sheets then passed through
each other; what never rests is keyed.

**Nothing through itself.** Every sheet lies in its own plane through the axis and leans only within it; the thinner sheet beside
a lick rides that lick's bones and begins clear of the axis; no lick stands in a current's wedge. Found by the build refusing it
(formhit.py): sheets wound round the axis (5 degrees a metre) and an axis that wandered 7 cm both let a leaning lick through its
neighbour, so the sheets are unwound and the axis all but straight (2 cm). Measured on the last build: no crossing on any frame of
its 20 clips.

**Its arrival** (`arrive`, 336 frames, 2026-12-23, begun with the scene; `colour_out_of_space_arrive.py`): "It was no longer shining out; it
was pouring out". Nothing stands at first: the vapour wells up low and spread, its currents feeling out before anything else; the column
stands up, turning as it comes, and begins "to weave itself into fantastic suggestions of shape", none of which holds; it flares, and is
only itself.

## Its blows (data/bossMovesFirst.ts; frames at 60 Hz; damage as compiled)

| blow | before | after | by / from |
|---|---|---|---|
| `colour_shaft` | a beam on the investigator: wind-up 48, damage 31 | the shaft stands at the well (the heart of its fight) and sweeps the yard once round: wind-up 48, sweeping frames 48 to 120, 19 m long, 0.95 m wide, damage 31; chosen from 5 to 22 m | `column`; the well |
| `colour_shaft_2` (follows) | a second beam: wind-up 30, damage 16 | the shaft sweeps back round: wind-up 30, frames 30 to 102, damage 16 | `column`; the well |
| `colour_well` | pool: wind-up 36, 3.12 m, 3 a tick | the same numbers | `stream` / `wisp` |
| `colour_bloom` | ring: strikes frames 42 to 48, 6.63 m, damage 21 | the same numbers | `column` / `heart` |
| `colour_blight` | three clouds from frame 40 | the same numbers; its line now says what the tale gives ("a detached piece of the phosphorescence") | `stream` / `wisp` |
| `colour_globules` | a fan of 7 bolts: wind-up 50, damage 16; weight 2 in phase 2 | cut; its weight to the column (2 to 4) | |
| `colour_flicker` | teleport on frame 22 | the same | (the whole of it) |
| `colour_flare` (follows) | ring: frames 35 to 41, 4.42 m, damage 23 | the same numbers | `column` / `heart` |
| `colour_column` | two arms swept: frames 50 to 100, damage 28; weight 2 | the same numbers; weight 4 | `arms` / `heart` |
| `colour_draw` (new) | | "draws ye": wind-up 36, then 60 frames drawn toward the well at 2.75 m a second from within 14.7 m, let go 3.75 m from it (the well's stones, the investigator's breadth and room to turn); no blast, no wound; the shaft follows it; phase 2 only, weight 1 | `column`; the well |

Feeding is no blow; the orchard's boughs only move (below) and strike no one; no rule of the mind is added.

## Looked at in the game (three passes)

The first two passes' pictures were overwritten by the third's; what they showed is written here.

1. **First pass**: nine flat sheets with hard straight edges and pointed tips read as a paper windmill, not a vapour; it
   stood half a metre off the ground; a dark slit at the axis; the green hardly there; the currents two thin dashes. Mended: ten
   licks with a thinner sheet beside each (25 ribbons), outlines bellied and uneven, their feet near the ground, the veil dense by
   the axis and near nothing at the edge, more green threads.
2. **Second pass**: it read as vapour but thin: too little of it at 10 and 25 m, and narrower than its capsule. Mended: licks out
   to 1.1 to 1.45 m, a denser core, the thinner sheets denser, the sheets begun 5 cm from the axis, the longest current longer.
3. **Third pass** (the pictures below; the last build after them only thickened each sheet's foot a little, for check.py): a column of lit vapour, pale at its core, with no outline that holds. Left as
   they are and judged small: from some sides a thin dark line still shows down the axis; a lick seen flat-on is a denser patch;
   the rearing current of the blight is slight from the quarter view.

![block-out](colour_out_of_space_blockout.png)
![by the moon](colour_out_of_space_turn_moon.png)
![by the lantern](colour_out_of_space_turn_lantern.png)

At 5, 10 and 25 m; then front, left, back and the quarter view (the model left, its sprite right). A form has no grey block-out:
its ribbons are what it is.

![its blows](colour_out_of_space_strike.png)

Each blow on a frame it strikes on (left to right, top to bottom): the shaft (frame 84), its return (66), the well (30), the bloom
(45), the blight (34), the flicker (12), the flare (38), the column (75), the drawing (60). In these pictures it holds no well:
spawned alone, the heart of its fight is where it stood, so the shaft and the drawing are seen at its own feet; in its yard they
stand at the well (tests/wellBlows.test.ts).

![its end](colour_out_of_space_kill.png)

Its fall on frames 20, 50 and 70: gathered, rising, gone up.

## At the real well (2026-12-06)

![at the well](colour_out_of_space_well.png)

Its own yard in the open world (the Gardner place, world/places/colour.ts), the body 11 m off: above, the shaft on frames 60 and 72 of
its sweep, standing out of the well's mouth and clear of its stones (the well's collider ends 0.9 m up; the shaft runs 1.1 m up, and
in the simulation it reaches its whole 19 m on every frame of the turn); below, the drawing on frames 60 and 94, the investigator
drawn from 6 m to 3.71 m and let go there. Found and mended: the shaft could not be seen in the yard at all, only its two ends; a
beam wrote no depth, so the court's mist was laid over it as over the ground far behind it. A beam now writes its depth
(render/beams.ts; every horror's beams, in every misted court). It is still muted by the yard's mist, as everything there is.
In these pictures the fight had lapsed (the script takes the body's brain to hold it still); the blows are the simulation's own.

## The boughs

![the boughs](colour_out_of_space_boughs.png)

"And yet amid that tense, godless calm the high bare boughs of all the trees in the yard were moving. They were twitching morbidly
and spasmodically, clawing in convulsive and epileptic madness at the moonlit clouds". The yard's dead trees (the orchard's, the
lane's two, the rim's trunks: the kit's `gt_dead_*`) are moved by a term of the world shader's own (render/shaders/twitch.ts,
numbers data/boughTuning.ts, told where and how hard by render/atm/boughs.ts): above 30% of a tree's height its points are thrown
about in fits, each tree on its own time, upward more than aside, up to 0.6 m at a tip; a little (0.22) while the Colour waits,
wholly while its fight is on, not at all once it has fallen. No wind moves them (their wind's sway is nought), they have no
volume and strike no one. The two pictures are a tenth of a second or so apart with the fight on: the tops differ. The first try
tore faces into spikes (a spasm that changed too fast across a tree); it now changes slowly across one.

## Not judged here

The balance of its fight with the shaft and the drawing at the well (`npm run audit` was not run); the boughs in motion (stills only); the sound of the new blow (it takes its kit's).
