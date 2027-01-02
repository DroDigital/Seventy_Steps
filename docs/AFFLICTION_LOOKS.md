# How the five afflictions look

The author, 2027-01-02: **"dramatically improve the overall look of the status effects in every and any way"**. What they do is `docs/AFFLICTIONS.md`'s to say; this is how each is seen, from the first trace to the last, on the investigator, the
companion, every enemy and every horror, on the ground, in the picture, in the gauges and on an oiled blade.

What the author has said before and what stays true here: the looks "scale smoothly in proportion to the gauge, reaching full intensity at completion and remaining nearly imperceptible at low levels; transitions during reagent-based remediation
should also be visually seamless"; the dither of effects stays ("more charming, interesting, unique"), bodies one sees through are drawn soft; no dotted line over a hold; nothing of an oil on the HUD.

## 1. What was wrong (photographed 2027-01-02, before)

| | Seen | Why |
|---|---|---|
| Bleeding | dull maroon patches, hardly to be seen on a ghoul; a burst of black specks and a thin ring | a tint by noise: no wound, no wet, no run, and a skin that has no gloss at all |
| Poison | an olive tint with yellow-green dots, thin drawn lines, one pale puff | paint on the surface: nothing swells, hangs or rises |
| Burning | lumps of flame stuck to a shoulder and the back, a brown body with orange speckle | flames as cards at joints: they never wrap the body, and the body under them is not burnt |
| Freezing | white paint, the best of the five; a dotted ring | no crystal, no icicle, no change of outline |
| Delirium | a faint purple edge, pale eyes dithered into the sky, a dotted ring | nothing on the body itself goes wrong |
| The oils | blades of one flat colour, like lamps | the steel is gone under a tint, and nothing changes the outline |
| The gauges | five equal flat bars | hue and a sign tell them apart, no matter does |

At 640 × 360 a man five metres off is a hundred pixels tall: two centimetres to a pixel. All that was there lay **on** the surface, and a surface of that size shows a tint and no more. What reads is the **outline**, the **value** (light on dark), the **way**
it goes (up, down, inward, aside), its **beat**, and the **place** it begins.

## 2. The one rule: each has its own answer in every column

So two at once stay legible, and no one of them is told by its colour alone (the realms' grades pull every hue that is not an anomaly's toward their own, so colour is the weakest sign of all).

| | Outline | Value | Way | Beat | Begins at | Posture |
|---|---|---|---|---|---|---|
| **Bleeding** | threads that hang from the lowest points | the body pales, dark runs on it | down | the heart's, 2.2 a second and slowing | the wound, the fingertips | sags |
| **Poison** | boils; strings of bile | sallow, with a dark tree of veins | inward, toward the heart; the vapour lies low | a slow heave | throat, neck, flank | stoops, retches |
| **Burning** | one pillar over the head | a dark body in a bright flame | up, and back from a runner | tongues, 2.5 a second on a man, 1 on a giant | hems, edges, what faces up | arms off the body, twists |
| **Freezing** | needles and icicles, leaning one way | pale and matt, a hard glint | toward where the cold came from; icicles down | spurts and stops; a shiver | the extremities, mouth and brow | hunched, stiff |
| **Delirium** | a second and a third of the body, out of time; something that sits on the head | the head darkened | aside | irregular twitches | the head, the eyes | cocked, jerks |

**Kind, not only amount, follows the gauge.** Under a seventh of the look only the skin knows of it. From there to a half the growths and threads begin, each from nothing. Above a half the mantle closes. Nothing pops: every part of it grows in and shrinks out.

From the tales, and what each gave:
- *Arthur Jermyn*: "a pillar of human fire reached to the heavens": the fire is one pillar, not flames at joints. *The Alchemist*: "the charred and shrivelled figure": what it leaves.
- *The Picture in the House*: "a large irregular spot of wet crimson which seemed to spread even as I viewed it": a wound that opens. *The Dunwich Horror*: "greenish-yellow ichor which trickled ... beyond the radius of the stickiness": two zones on the ground.
- *From Beyond*: "the baggy skin becomes yellowed or greyed, the eyes sunken ... the forehead veined and corrugated, and the hands tremulous and twitching": the poisoned body. *The Shunned House*: a "thin, yellowish, shimmering exhalation".
- *Cool Air*: "the ice-coldness and shakiness of his bloodless-looking hands". The expeditions' photographs (Hurley's "ice mask", Ponting's return from Cape Crozier): ice closes a face from the breath outward and leaves the eyes dark holes.
- *Hypnos*: a light "which streamed only upon the recumbent head ... bringing out in hideous duplication" the face. *Nyarlathotep*: "shadows more grotesque than I can tell came out and squatted on the heads". *From Beyond*: "superimposed upon the usual
  terrestrial scene much as a cinema view". *The Phantom Carriage* (1921): a ghost by double exposure that is hidden behind near things.

## 3. How it is made: two things carry all five

**A mantle** is the body's own skin drawn again in layers (`src/render/ails/layers.ts`, `src/render/shaders/ailLayers.ts`): the same vertices by the same bones, so it fits a ghoul, Cthulhu and the investigator alike, and goes where they go. Fire climbs off it, rime
bristles from it, blood and bile hang from its undersides, and in delirium it is the whole body again, a moment late.

**A growth** is a small solid thing rooted in the skin (`src/render/ails/growths.ts`): chosen places of the mesh, spread over it by area, each with the bones of its vertex. The card carries them as it carries the skin. Crystals and icicles; boils; eyes that open.

Under both, the skin itself (`shaders/ailed.ts`) is redrawn for each; round them come the bursts, the ground, the movement of the body, the picture and the gauge.

Both draw nothing while nobody is ill. Ways not taken: cards at joints (what it was); a fluid or a baked book of flames for each body (it cannot wrap a hundred different bodies, and a book of them is another artist's fire); new meshes from Blender for every creature
(a hundred and eight models that other sessions are changing now).

## 4. Each of them, from the first trace to the last

**Bleeding.** *Filling*: a dark wet spot that grows, a short run. *Taking hold*: on one beat of the heart the wound opens: an arc of blood in a sheet, then two weaker ones. *Holding*: real gashes with lips and depth, runs that glisten and brighten on the beat and go round the body to its
lowest points, threads that hang there and swing; the skin that has no blood on it goes the colour of tallow; a pool, and a trail of him who runs. Every creature bleeds its own matter. *Ending*: the glint goes first, the stain last.

**Poison.** *Filling*: veins that climb from the limbs toward the heart. *Taking hold*: the body heaves and retches bile. *Holding*: the skin is sallow and mottled, its eyes sunk; boils with a dent in them swell at each tick and one bursts; strings of bile; a yellow exhalation that lies about the
knees and follows late. *Ending*: the veins go back, the boils fall in.

**Burning.** *Filling*: smoke, scorched edges, a thread of ember along them. *Taking hold*: the fire runs up the body in a breath and stands over its head. *Holding*: one fire about the whole of it, that leans back from a runner and lies flat as he rolls; within it the body is a dark shape of char with cracks that
glow; the ground lit, soot under it. Before the body it is thin: a blow is read by what stands in the fire. *Ending*: three rolls, three steps; then ember threads, one line of smoke, ash that falls. *Dead of it*: the corpse stays charred.

**Freezing.** *Filling*: hoar on edges and extremities, breath. *Taking hold*: ice shoots up round it and over it with a crack, spikes about its feet. *Holding*: a crust of rime with the skin blue-grey where it is bare, needles and crystals that lean one way, icicles, rime on the ground that
spreads in ferns; it shivers. *Ending*: it cracks and falls off in plates and runs in water. *Dead of it*: frozen through.

**Delirium.** *Filling*: the edges of the body do not quite hold; an eye opens somewhere on it. *Taking hold*: the body comes apart into three of itself and back. *Holding*: two of it lag behind, soft and dim; eyes in its skin look at the investigator; a shadow sits on its head; the head jerks. *Ending*: the others
come back into it, the eyes close.

**On the ground**: blood in two zones, bile with a dried rim, soot and ash, rime in ferns with fallen ice. Delirium leaves nothing. One who dies of fire or of the cold marks the ground where the body comes to rest, and what died in flames burns on there for some seconds, lower and lower, its coals breathing in the cracks, with a pale thread of smoke from it for fourteen (`render/ails/groundMarks.ts`, `AIL_GROUND`, `AIL_FX.dead`).

**How a body carries itself** (`render/ails/carriage.ts`, `AIL_CARRY`): the cold draws it in upon itself and shakes it by fits, its teeth chatter; the poisoned stoops with a hand to his belly and heaves as the boils burst; who bleeds lists and sinks a little with each beat; who burns writhes; who is out of his mind hangs his head aside
and is jerked. It lies over the pose as a blow does, by as much as there is of the affliction, and never in a blow, a hold, a change of phase or a death: those have to be read. The feet stay where they stand.

**One in clothes** is not a creature in its skin. On the investigator and the companion poison colours the face and hands, its veins and boils are there alone, and the coat only soaks with sweat from the collar down; blood comes from under the hat and never out of it; the needles stand on hat, shoulders and hem, few on the breast and hardly any before the
face, and the fire before him is thinner than before a creature: one plays him, so his shape and what he does have to be seen through all of it.

**In the investigator's picture** (built 2027-01-02: `render/ailPicture.ts`, `ailLens.ts`, `secondSight.ts`). What lies on the lens: window frost that grows in from the corners needle by needle, and his breath; blood that wells at a few places of the edge on the beat and runs; a clear film of bile with blisters; for fire its light from below, smoke up both sides and sparks; for delirium nothing. What moves, within the cap of Settings › Accessibility: hot air that bends and lifts; a deck's roll, and lights gone sallow; the press of the heart's beat, and a pallor as health runs out; a stillness in the cold; a second exposure of the place, a third of a second late, behind what stands nearer. The middle (.24 of the picture's height about it) is never touched, most of the edge is bare in bleeding and half of it in poison, and none of it darkens the frame.

**The gauges**: each filled by its own matter, in a well and a glass of the make of the vessels of blood and breath (`render/instrument/phialMatter.ts`).

| | Its front | As it takes hold | While it has hold | Wearing off | After a dose |
|---|---|---|---|---|---|
| Bleeding | swollen, beats | spurts along its length and from the sign | drops under the glass, a stroke runs through | a streaked film | dries, brown and cracked |
| Poison | leans, comes after | froths | bubbles burst, blisters on glass and brass | a thick film | thins and pales |
| Burning | a glowing edge, one small flame | the whole goes up | stands in flames | grey ash | goes out, smokes |
| Freezing | needles ahead of it | bristles all at once | crust, icicles | beads of water | melts |
| Delirium | wisps | the well's eye starts open, three of it fly apart | eyes open and shut in it, seen twice | threads of haze | falls asleep, the colour of laudanum |

In the small signs (13 to 24 px) the same in little: `ui/markArt.ts`.

**The oils**: the steel stays steel, and the oil lies on it as matter of its own, thick here and thin there, toward the low end, worn from the edge by every blow, plainly drying in its last ten seconds.

| Oil | On the steel | Its outline | In the blow | Going |
|---|---|---|---|---|
| Leech | a dark wet film in strings, slugs that creep to the hand | drops that hang and fall | strings that part and sag | the point bare first; clots |
| Aconite | thin milk in runs and beads | beads, then lifted flakes | a veil that curdles | cracks to a pale crust, flakes off |
| Phosphorus | dabs and runs of wax with a cold greenish-white light | runs of wax, small flames in the wind of a blow, smoke that falls | torn tongues of flame, sparks | gutters, goes brown |
| Rime | hoar over cold blue metal | needles, all leaning to the point | splinters that hang and glint | needles shrink, melt-water |
| Moon tree | thin as breath, a light that slides by itself | the blade twice more, 75 and 160 ms late | an edge, and another behind it | the others fade |

## 5. How it is judged

The same views before and after (`tools/ail_shots.mjs`): the investigator, a ghoul, a gug, a shoggoth, Mother Hydra, each at 10, 25, 50, 75 and 100 in the hundred, as it takes hold, as it holds, after a dose; the blades near and far; the gauges; a row of frames for what moves. Three rounds at least. What is not better side by side stays
as it was. Then the cost (`?perf`, draws and triangles), the tests, and `npm run check`.
