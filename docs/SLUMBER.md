# The Stairs of Slumber (2027-01-02)

Asked: "include the seventy steps of light and deeper slumber, and cavern of flames area into the whole plan", the plan being the one of docs/SKIES.md, docs/GROUNDS.md and docs/FLORA.md: every region's visuals, lifted as far as they go, in the lore's own terms. This is the way
the name of the game comes from, and the way into the Dreamlands.

## What the tales say

- *The Dream-Quest of Unknown Kadath*: "In light slumber he descended the seventy steps to the cavern of flame and talked of this design to the bearded priests Nasht and Kaman-Thah. And the priests shook their pshent-bearing heads and vowed it would be the death of his soul." Then: "he boldly
  descended the seven hundred steps to the Gate of Deeper Slumber and set out through the enchanted wood", "whose low prodigious oaks twine groping boughs and shine dim with the phosphorescence of strange fungi".
- *Celephaïs* says what lies about a sleeper on the way down, and nothing of it was in the game: the dreamer comes through a village by night, "asleep or dead", "very old, eaten away at the edge like the moon", its "peaked roofs", its "window-panes on either side ... either broken or filmily staring", to
  "**the precipice and the abyss where all the village and all the world fell abruptly into the unechoing emptiness of infinity**, and where even the sky ahead was empty and unlit by the crumbling moon and the peering stars". Then down, "**past dark, shapeless, undreamed dreams, faintly glowing spheres that
  may have been partly dreamed dreams, and laughing winged things that seemed to mock the dreamers of all the worlds. Then a rift seemed to open in the darkness before him**".

## What the author has asked for here, and what therefore stays

Dark and eerie, not overcast (round 123); few torches, and the deeper the fewer (105, 120); a mist that is thick from the first step and thickens (105, 120); seventy and seven hundred steps, counted (104); nineteen enemies, with quiet flights between (121); the three great places named and nothing else (122); the
priests at their own place, and the way on shut until they are spoken with (123); no neon trim, no strips of light (#410); flames "dithered and more subtle". Nothing of this is undone. The dark is made deep, and not brighter: what is added is seen *against* it, faintly and far off, and none of it lights the steps.

## What is wrong today

1. **The abyss is a shaft.** Every flight stands between two bare walls sixteen metres apart, under a flat ceiling, over a pit 26 m deep: a well in a cellar, not an emptiness.
2. **There is nothing in it.** Walls of one tile, and 770 steps that are all one step.
3. **The Cavern of Flame is a low hall**: 48 m broad and 6 m high, one fire in it, and the priests' effigies are made of some twenty boxes each.
4. **The mist hides everything alike**, so that the way down is a grey-black nothing at twenty metres whatever stands there.

## The design

**One idea: the stair hangs in the gulf of sleep, and the further down it goes, the further the waking world is above it and the nearer the wood below.** Three stretches, each with its own thing to see.

| | Light slumber (70) | Deeper slumber, the first 350 | Deeper slumber, the last 350 | 
|---|---|---|---|
| Around the stair | behind and above, the precipice where the world ends, its village leaning over the edge, window-panes filmily staring, going out one by one as one goes down; before, the red mouth of the cavern | the emptiness: undreamed dreams, vast and dark, that change their shape; faintly glowing spheres with a dream half made in each; the winged things, that come and laugh and go | the wood's roots, thick as towers, hanging and twined in the dark, their fungi the only light; and the rift, a hair of pale light that opens with every flight |
| The stair | cut fine and worn: the priests' temple | bare, heavy, on piers that go down out of sight | broken, and the roots over it |
| Light | fires | a fire now and then | the phosphorescence of strange fungi, dim |
| The mist | lies on the steps as a river does and falls over the parapets into the gulf | deeper | to the breast |

- **The Cavern of Flame** is a cavern: its roof a raw dome twenty metres up, lost in smoke; the flame a pillar out of the rift that reaches most of the way; walls of broken rock with fire running down their clefts; the two priests as colossi cut out of the rock itself on either side of the way on, the one asleep, the other with his
  hand lifted ("vowed it would be the death of his soul"). The one bright place on the descent: its glow is seen from the first step and, a red spark, from far below.
- **The landings** are open terraces in the gulf, a ring of pillars with nothing over them.
- **The head of the stair**: the priests' temple at the world's edge, and two sphinxes that have fallen asleep.
- **The gate**: oak roots for a frame, fungi, zoog-holes; the rift behind it.

## How it is built

1. `RoomDef.gulf` (data/dungeonsDeep.ts): the flights, landings, turns and the span. Their own walls and ceilings are not drawn and still hold every body, blow and lens (the fight, the camera and the sound are as they were). What bounds the threshold, the cavern and the gate's hall stays.
2. The mist is told where the stairs are: inside the gulf's rooms it lies on the steps' own floor and thins toward the parapets; outside them there is next to none.
3. `render/gulf/`: the dark itself and what is in it (dreams, spheres, winged things, precipice, rift, roots), drawn only from within the stairs. Nothing in it casts light on the stair.
4. The stair's own body: piers, free-standing arches, worn treads, broken parapets.
5. Sculpted by Tripo, where code is worse: the two priests, the sleeping sphinx, a winged thing, a great root with its fungi.
6. Sound: the gulf does not echo; far off, seldom, something laughs.

## How it is judged

The same views before and after (`tools/room_shots.mjs`: threshold, light_1, cavern, deep_1, deep_5, landing_1, span, deep_9, landing_2, deep_14, deeper; in, back, high), three rounds at least, rows of frames for what moves; the steps and a foe on them must read at least as well as before; the frame's cost before and after; `tests/slumber*.test.ts`,
`cavernPriests`, `dungeon`, `levelDesign`, and the audits of holes and depth fights.
