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
priests at their own place, and the way on shut until they are spoken with (123); no neon trim, no strips of light (#410); flames "dithered and more subtle". Nothing of this is undone. The dark is made deep: what is added is seen *against* it.

## What is wrong today

1. **The abyss is a shaft.** Every flight stands between two bare walls sixteen metres apart, under a flat ceiling, over a pit 26 m deep: a well in a cellar, not an emptiness.
2. **There is nothing in it.** Walls of one tile, and 770 steps that are all one step.
3. **The Cavern of Flame is a low hall**: 48 m broad and 6 m high, one fire in it, and the priests' effigies are made of some twenty boxes each.
4. **The mist hides everything alike**, so that the way down is a grey-black nothing at twenty metres whatever stands there.

## The design

**One idea: the waking world lets go of whoever goes down.** At the head there is a whole house of stone about them; stone by stone it comes away and stays where it floated to, and what stands behind it is the gulf of *Celephaïs*, till nothing is left but the steps. (The author, 2 January: "a progressive dissolution
of the walls and roof to reveal a dreamlike cosmos, ultimately leaving only the staircase suspended in space".) Then the other side takes hold: first its roots, then its gate, and light through it.

| | Light slumber: `light_1`, `light_2` (70) | Under the vault: `deep_1` to `deep_4` (200) | Out in the gulf: `landing_1` to `deep_10` (300) | Under the wood: `landing_2` to `deeper` (200) |
|---|---|---|---|---|
| About the stair | the priests' vault, whole at its head, that lets go from the crown down; behind it the torn edge of the world, its village leaning out over it, window-panes going out one by one, the crumbling moon | a second vault, out of the cavern's rock: it trembles, drops grit, lets go, and hangs in the dark as a cloud of blocks | the river of dust from side to side, the stars that look on, and ahead the wheel: every dream anyone is having, each a lamp too far off to be made out. Undreamed dreams, dark and shapeless; spheres with half a dream in each; the winged things, that come round and laugh; dreamers of all the worlds adrift in their beds | roots as thick as towers, fungi that shine dim, and the rift, a crack at first, that opens as one comes |
| What holds it up | piers | piers, each shorter and more broken | titans asleep with it on their shoulders; at the turns two hands; on the bridge nothing | nothing, and the roots |
| On the parapets | bearers with a lamp, awake | bearers nodding | asleep, their lamps gone out | overgrown |
| Over the heads of the flights | whole arches, a sleeping face in the keystone | whole | broken, then two stumps | none |

- **The head of the stair** is the front room of the priests' temple: two sphinxes asleep, two censers on their chains.
- **The way into the cavern** is a temple front cut in the living rock, under a head of Hypnos eleven metres high, asleep, poppies in his hair.
- **The Cavern of Flame** is a cavern: a raw dome, dripstones, the flame a pillar eleven metres tall out of a stone kerb carved with sleepers, the two priests twelve metres high, seated on either side of the way on; four great censers; fire in the rifts of the floor.
- **The terrace of the sleepers** (`landing_1`): three who lie on their biers, a king, a lady and a clerk, and a fourth bier, that is made and empty. It is the investigator's, and nothing says so.
- **The bridge** is slabs of the stair's own stone that have come a hand's breadth apart.
- **The keystones** look both ways: one face up at whoever comes down, one after them.
- **The lens** draws back as the walls go (`systems/stairLens.ts`; up to three metres, slowly), so that whoever goes down grows small in the gulf; it comes in at once for a foe, for the priests and under a roof.
- **The gate** stands between two oaks grown into one another, and the rift stands behind it with the city of the valley far below.

## One light

Asked on 2 January: "make sure all new generated assets integrate very well and never look out of place because of different lighting". The cause was in the code, and not in the models: a sculpture had a formula of its own for its light, and in the gulf a starlight of its own on top, which the steps beside it had not.

- `render/shaders/wonderLit.ts` is the world's light now, term for term (the sky's by which way a face is turned, the moon's with her shadows, her fill, the lamps), and everything brought in or made for the wonders is drawn by it. `tests/oneLight.test.ts` holds the two to one another, and every material that uses it
  to the world's own uniforms.
- In the gulf there is one light from a side, and it is the world's moonlight set anew (`render/gulf/light.ts`): the moon's at the head, the dust's overhead as the walls go, the wheel's from ahead, at last the rift's, warm. Steps, parapets, sculptures, foes and the investigator have it alike.
- A sculpture's `lift` (`render/gulf/statuesPlan.ts`) brings its own texture to the tone of the stone it stands on; the texture is not painted over.
- Its hue is drawn part of the way to the stair's stone (`render/gulf/statues.ts` `STONY`): its own lights and darks stay, its brown goes. A head of Hypnos let into a grey-blue vault had looked like flesh.
- Near by, it wears the world's own grain and relief (`shaders/carved.ts` `grained`, the pictures of `rock` and `bark`, from seven metres on fading and gone at nineteen): a picture spread over a thing of ten metres has nothing in it for an eye at two, and smooth as clay it stood beside steps that one could strike a match on. What is pale of it is left alone: the fungi on the oaks are no bark.
- The cavern's crag and the world's edge are of the same picture as the walls within (`render/gulf/stoneView.ts`). They had a veined one, and wherever a lamp lit it there was a pale web.
- The sky beyond the rift keeps its own colours through the grade (`keepWhole`): it is the other side's evening, and the one thing out there that is not in the gulf's light.

## How it is built

1. `RoomDef.gulf` (data/dungeonsDeep.ts): the flights, landings, turns and the span. Their own walls and ceilings are not drawn, and still hold every body, blow and lens; the steps and their count are as they were.
   - Two things of them changed, on purpose, because whoever goes there cannot see what holds them: the buttresses about the landings are gone (eight on each of `landing_1` and `deeper`), and the ways between a landing or a turn and a flight are as broad as the stair, 7 m of the wall open where there were 3.2, with 6 m between the parapets. A fight there has less to stand behind and no narrow door to hold: more than one foe comes through at a time, and shots and long blows pass between the landing and the flight.
   - The two ways on to the bridge keep the doorway of any other place, 3.2 m in line with the deck of 2.4 (`world/abyssStair.ts` `abyssOpening`): beside the deck is the fall, and for a day one could run straight into it.
   - Every parapet that is drawn holds a body, and the lens draws back as the walls go (`systems/stairLens.ts`).
2. `data/gallery.ts` and `render/gulf/gallery*.ts`: the two vaults, a stone at a time; when a stone goes follows from how far down one stands (`walkedOf`), a little late, so that each is seen to go; on the way back up they come back, as late.
3. `data/gulf.ts` and `render/gulf/`: the void (dust, stars, wheel, moon, rift), dreams, spheres, wings, beds, roots, the world's edge, the cavern's crag from without, the sculptures and where each stands, the light. Drawn only from within the stairs.
4. `render/stairPiers.ts`: what holds the flights (`SLUMBER.holds`), and the arches. `render/vaults/cave.ts`: the cavern. `render/gulf/pillar.ts`: the flame.
5. The mist (`render/volumetricFog.ts`) lies knee high on the open flights, lit a little by the stars.
6. Sculpted by Tripo, where code was worse: twenty-one pieces (`tools/wonders/sources.json`, `public/wonders/CREDITS.md`).
7. Sound (`data/places/deep.ts`): the vault grinding loose; a far glassy bed in the gulf; a sphere that wakes; the laughter, heard from the one that laughs; through the rift, surf and bells from far below.
8. **Who comes there finds it standing** (`render/gulf/arrival.ts`). The twenty-one sculptures (23.6 MB) begin to be read on the walk into a gate that leads there, and the journey waits in the dark for them, four seconds at most (`GULF.brought`). The gulf's rock is laid up there too, a step a frame, and what is left of it all at once when the wait begins: that is never put off into play. The picture that is drawn before the veil lifts has all of it, also what is seen only farther down (the dreams, the spheres, the winged ones, the roots), as things of no size: so the graphics card has every program, every point and every picture before the first step, and nothing stands still for them half way down. What comes later than that goes to it one thing a frame. A file that could not be read is asked for again at the next coming; while it is missing, the plain stone it would be cut of stands where it holds a body off (the priests, the sphinxes, the biers, the pillars of the landings).
9. Half a minute after they have left, the card has its memory back, some 170 MB of pictures and the points besides; the programs and what was read are kept, and all of it is sent again in the dark of the next coming.
10. `tools/gulf_studio.mjs` draws any view of it in seconds.

## How it is judged

The same views before and after (`tools/room_shots.mjs`: threshold, light_1, cavern, deep_1, deep_5, landing_1, span, deep_9, landing_2, deep_14, deeper; in, back, high), three rounds at least, rows of frames for what moves; the steps and a foe on them must read at least as well as before; the frame's cost before and after; `tests/slumber*.test.ts`,
`cavernPriests`, `dungeon`, `levelDesign`, and the audits of holes and depth fights.
