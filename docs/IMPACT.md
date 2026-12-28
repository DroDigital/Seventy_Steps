# What a blow does (2026-12-28)

Asked: "Enhance the visual fidelity of standard enemy reactions to directional impacts, ensuring the results are realistic, immersive, and
satisfying. Significantly increase gore levels and implement a ragdoll physics system; slain monsters should eventually despawn to emphasize the
gore and ragdoll effects without appearing cartoonish or unnatural, maintaining the investigator's human limitations despite being armed.
Furthermore, introduce realistic, anatomically accurate impact feedback for the player character based on the point of contact. Finally, integrate
destructible environmental props governed by a physical realism simulation, with a 50% probability of containing loot. Also dramatically improve
the sound design in any/every way of hits and blows, also the revolver."

## What it was before

- An ordinary foe that was struck played one of four `hurt` clips and turned one bone aside on a spring. It died by one clip, whatever killed
  it and from wherever, and was gone texel by texel half-way through its own fall: nothing was ever left lying.
- A blow left a wound, a spray and, on a kill, one severed part that fell stiff. Walls, floors away from the body, the weapon and the
  investigator stayed clean.
- The investigator answered every blow with his chest and his head, wherever it landed.
- Nothing in the world could be broken.
- A blow was heard by how heavy it was and by nothing else: not by the weapon, the matter struck, the part, or how far off. The blows on the
  investigator had a grunt and no impact. The revolver was one recording and its echo.

## The rule over all of it

**A man struck this.** Every push is the momentum a person can give (`src/data/impact.ts`, in newton-seconds): a cane 9 to 18, a felling axe 30 to
45, a revolver bullet 4. A foe the size of a man weighs what a man weighs. So nobody flies: the struck part is snapped aside, the body
loses its footing and comes down under its own weight. A bullet does not throw a body, it switches it off. What is larger than a man barely moves.
`tests/ragdoll.test.ts` holds every ordinary foe to it: no kill by hand lifts a body's middle more than a hand's breadth or carries it further
than a fall takes it.

**The picture's side alone**, but for the props. How hard a blow hits, what it interrupts, who is stunned and for how long do not change: no
number of a fight is touched, no part takes more harm than another. The props are in the simulation, because they stand in the way and hold loot.

`Settings › Accessibility › Gore` governs all the blood; with it off, bodies still fall as bodies. `Screen shake` and `Vibration` govern the rest.

## One physics

The game already ships Rapier (`@dimforge/rapier3d`, since 2026-12-15, for the chips of a ground burst). Bodies, limbs, broken props and lumps
of flesh all fall in one world of it (`src/render/physics/fallen.ts`), stepped at a fixed 60 Hz by the picture's own clock, so a hit-stop holds
them too. Its ground is the game's (`world.ground`), its walls are the game's colliders, so nothing falls through what the investigator stands on. Near him a
capsule moves with him, and with every living foe: what lies in the way is shouldered aside.

- **It is read lazily**: its WebAssembly comes beside the scene (`host.ts`, `kit.ts`; `tests/physicsLazy.test.ts` holds that nothing the game starts with imports it), and until it is there, or where a
  machine cannot run it, everything falls as it did before.
- A joint's limits and motors are set through the engine's raw joint set, which its JavaScript face offers for hinges only (seen to hold in a test).
- **A step costs what holds a chain together.** Each jointed body asks for some passes of the solver over the world's own, and each pass eases out what it pulled at the joints (`DOLL.passes`, `eased`). A light part that bears
  heavier ones is torn about between them and flings them, and a thin one spins at a touch: so every part weighs at least a share of what hangs from it and resists being spun as if it were thicker than it is (`ratio`, `bears`, `slight`, `girth`).
- **Its filter for contacts is only asked if an event queue is handed to the step.** Without one it is silently never called; for a while none was, limbs of one body pushed at each other at every joint, and it took three times the passes to hold them.
- What lies still becomes part of the ground, and costs nothing, until a blow, a foot or the loss of what it lay on wakes it. Two bodies that are both still falling pass through each other; one that falls on one that lies comes to rest on it.

## 1. The slain

- **The body**: every bone with a capsule becomes a rigid body of that shape at the density of flesh; fingers, feelers and lips ride on the part they grow
  from. Bones hang together by ball joints.
- **How far a joint goes is learned from the creature itself**: all its clips are read once, and each joint's own axes and range are what the
  creature has ever done with it, and a little over, for a dead limb. So a knee bends the way that creature's knee bends, and no other. A shoulder or a hip, which clips swing but never twist, also turns
  about its own length once it is dead: without that an arm stood out of the body as stiff as a branch.
- **The fall**: the body is taken over in the very pose and at the very speed it had when the blow landed. The blow's momentum goes in at the point it met.
  For the first half second the muscles still hold toward the creature's own death clip and give way joint by joint; then it is only weight.
  A blow to the leg takes the leg first; a shot to the head cuts all of it at once.
- **Nobody dies balanced on his knees**: what is still up after a moment is leaned on, a little more each instant, the way the blow went, until no part of its spine stands; and once its trunk is down its limbs lose their grip, so that what propped it slides out from under it.
- **It lands**: every knock is known by its weight, its speed and the ground (`knocks.ts`). The sound is made from them, and dust, leaves or snow go up under what came down hard (`fallenDust.ts`).
- **What was cut off** is the same body with one joint less: the arm falls as an arm, with its elbow and its hand.
- **It lies there**: about three quarters of a minute, bleeding, moved when it is struck, kicked or walked through. Then, slowly, it goes the way its matter goes.
  At a rest, a death or a journey the ground is clear, because the foes stand again.
- **Who does not**: what has a death of its own (every horror, and a boss's version of a common creature) and what has no body.

## 2. The struck

It answers the blow that met it, not a blow (`render/models/modelStruck.ts`, numbers in `data/joltTuning.ts`). The four `hurt` clips moved every body some 11 to 18 cm the same way, whatever struck it and wherever. In a body of a man's
weight only a fifth of its clip is left in the trunk and the legs; its mouth, its hands and what it does with them it keeps. A gug keeps three quarters of it, for hardly anything a man does moves a gug.

- **It bends about the wound.** At the bone the blow met, and at each joint inward from there, it turns by the leverage the blow has about that joint against what hangs on it, each a little later than the last, each on a spring of its own. Over
  that, the column folds toward the side the blow came from, sharpest at the wound: a cane in the belly doubles a man up over it while his hips go from under him, one across the shoulders arches him, a four-footed thing curls down before a blow in its face.
- **Then its weight comes after.** The whole of it is rocked the way the blow went and caught again, its feet where they stand; a struck leg gives, and it drops on that side. What hangs from it, arms and head and tail, is left behind for a moment and swings
  through, as a rod does whose end is jerked away.
- **It winces**: its own muscles add a little to what the blow does (`JOLT.wince`), the same for every arm, so the lightest cut is seen to have been felt.
- **By the blow**: a heavy one moves it half as much again and more, an axe more than a razor (`PUSH`, the same newton-seconds that throw the slain). In the air it is turned about its own middle.
- **Never past what it can do**: each joint stops a little short of the furthest its dead body would let it go, by the ranges learned from its own clips.
- It is the body, not the blood: with `Gore` off it answers all the same. No frame of its move changes, and it still strikes where and when it would have.

## 3. Blood

Everything by the creature's own blood (`src/data/gore.ts`); what has none has none.

- **It leaves from where the blade is seen to be.** The simulation strikes with a wide sweep at one height and stops both as soon as that comes near; the picture brings the weapon home in that stop. So the wound, its blood, the push on the
  body and the crack on it are all taken from the drawn weapon's own line as it lands, and go the way its edge goes (`drawnBlade.ts`).
- **What it throws** (`woundBurst.ts`, `BURST`): a blade flings it on along its path, a crushing blow bursts it out all about, a point draws it back after itself, a round spits a little back and drives the rest out at the far side, larger than it went in.
  In the first third of a second it is one torn sheet or burst: a flipbook, baked from a small simulation of a fluid thrown out of a slit or a point, whose surface pulls it into threads and drops (`tools/blood/bake_sheets.py`). Then it is strands, thin, beaded and
  breaking, and drops, each of which flies, falls and leaves its own mark where it comes down: on the ground, on water, on a wall, down which it runs (`bloodFlight.ts`, `bloodPools.ts`).
- What is solid of it stands in the picture's depth, so the mist is laid before it as far as it is off, and not as far as the sky behind it; it keeps its own colour through a realm's grade, as a creature does; and strong light does not bleach it.
- **The old signs of a hit are quiet where there is blood to see**: no flare, no ring, no sparks on what bleeds; only the push of the lens and the body's own light, which the author likes.
- Wounds stay open and wet, run downward, and beat: an open cut pumps for some seconds, in time, less each time, and the foe leaves a trail (`modelBleed.ts`).
- A blade throws a line of drops off its end as it leaves.
- A heavy kill opens the body: lumps and splinters of bone, physical, that lie with it (`gobbets.ts`).
- One pool spreads from the wound that killed it as soon as it is down, another from under it, quickly at first and creeping on for a quarter of a minute; a dragged body smears it.
- The blade is bloodied, and so is the investigator, where it reached him. Water and rest wash it off (`stains.ts`).
- Out of a pool his boots carry it on: some eight prints to each sole, each fainter than the last (`bloodSteps.ts`).
- A dry thing has dust and flakes instead of all this.

## 4. The investigator struck

The point where a foe's blow met him is found on his own body, and the part answers: head, chest, belly, back, each arm, each leg.

| Where | What he does | What is seen, heard and felt |
|---|---|---|
| Head | it snaps away and the neck follows, then he stands a moment with it hanging | the lens tips over with him and swims a moment, a ringing over the world's sound |
| Chest | the shoulders come forward, the wind goes | the lens is pushed back with him, a dull knock of ribs, a short breath |
| Belly | he folds over it, his hips going from under him, his left hand to the place; he stays down till he has his breath | the lens sinks, and rises and falls with the breath he draws; the deepest thud, no breath at all, then one |
| Back | he arches, his arms thrown out, and pitches on | the lens is thrown on after him, a cry |
| Arm | it is flung and hangs, then is held close (what is in it is kept: the hand only drops) | the lens goes to that side, and that side of the pad has it |
| Leg | the knee gives, he comes down over it, and he favours it for some steps (a limp in the picture: he goes as fast as before) | the lens drops to that side, and that side of the pad has it |
| On his guard | both arms are driven in and his feet hold | less than half of the lens, the guard's own thump in the pad, nothing is marked |

It is a picture over what he does and never takes a frame of control from him: `tests/struckHim.test.ts` plays the same fight drawn and not drawn, to the last number.

**Where it met him** (`render/struckPlace.ts`, `struckRead.ts`). As a blow lands the simulation says who struck and what it cost, and the thing that struck is still there to be read: a limb (as the creature's model has it drawn,
else its sweep as the fight has it), a bolt, a shot, ground that burst, a wave, a trap, what fell from the sky. When he is next drawn the place is found on his own body, posed as it is: the first of his capsules (head, ribs, belly, arms, legs) the thing would
meet on its way; a blow that goes across him is never taken by the arm or the leg on his far side, though he hold it out before him. It is written once to a feed, `render/struckHim.ts`, which his figure, the lens, the pad, his wounds and the sound all read. What has no place lays none: a pool's tick, the void, the cost of a mind. A companion has a feed of its
own. A blow he parried, or one from a thing that is not there, he feels and nothing marks.

**How his body takes it** (`render/struckBody.ts`, numbers in `data/struckTuning.ts`). Every part of him is a spring of its own with its own pace: the blow throws the part it met at once and the rest a few hundredths later, the further
off the later. What he does about it (a hand to it, a fold, a limp) moves where those springs come to rest, so a second blow is more of the same and nothing jumps. No joint goes further than a man's. His boots stand where they stood: his hips are carried over them and his
legs solved again. His hips fall no faster than his weight and the blow take them (`STRUCK.falls`), or his knees leap through his coat. His own `stagger`, `guardBreak` and `death` clips are as they were, and it is laid on them, less.

**What it leaves on him** (`render/struckWounds.ts`, `shaders/figureWounds.ts`, `data/struckWounds.ts`). An edge (`data/struckEdges.ts` says whose blows are) opens one to three rents beside each other, through coat and breeches; the blood comes through the cloth about them in some seconds, runs down, and dries brown in
three quarters of a minute; drops fall from it for a while, each with its spot. A fist or a fall leaves dirt ground into the wool, and on his face a bruise. A mark on his face is small and lies under his eyes, never over them. It goes with his body, since it is kept as that place is at rest. Ten at once;
another at the same place makes the old one worse. Blood and dirt go in water that stands over them, the rents stay; all of it is gone when he rests or rises again. `Gore` off shows none of it.

**What governs it.** The lens: `Screen shake` (nothing at 0). The swimming: `Screen shake` and the effects' strength. The pad: `Vibration`. The old shaking of the lens for a wound is a quarter of what it was, since the push says it better. Nothing of it is a shake: it is one push and its return, at the most 20 cm and
some 3 degrees whatever falls on him, so the foe's next blow is always seen.

## 5. What breaks

- **What a man could break, breaks**: casks, crates, trunks, jars, bottles and a chemist's glass, tables, shelves, benches, a washstand, coffins and
  their lids, wooden crosses and board fences: 1319 of them (`src/data/breakables.ts` `FORM_OF`, 229 of them out of the dungeons' own dressing:
  `src/data/breakableStock.ts`, written by `node tools/break_stock.mjs --write`). No stone, no iron, no house. Nothing a tale needs: not what is lit, plays, stands for
  something or bears one that does, nor a set piece marked `whole`, nor a chest, a lectern or a sign. What stands on another comes down with it.
- **What breaks it** (`src/systems/breakBlows.ts`): his blows and shots, a bolt, a burst, burning oil in some four seconds, a body that charges and is broad enough, his roll
  through jars and bottles, and a foe's heavy blow: one that weighs 30 or more on its victim's poise, or stops both for 4 frames, from a body at
  least 0.9 m tall. Its light ones pass a thing by, and what is small breaks nothing.
- **A fight does not know of it.** A thing is struck after the bodies have been, by a sweep of its own: it takes no blow from a foe, slows no
  blade and turns no aim, and it is out of a charging body's way before that moves.
- It takes the blows its wood would take: a jar one, a table two light ones, a crate three or one heavy. A blow short of that drives the boards in where it met
  them, and they stay so.
- **It comes apart as it was put together** (`src/render/breaks/`): cut from the very triangles it is drawn with, along the first blow, into staves, heads, hoops, boards,
  battens and shards, each closed, with its own grain and tint, and torn wood where it tore. Each is a body of its own weight and shape in the one physics,
  let go from the place of the blow outward within a third of a second; what stood on its end goes over. A fence keeps its posts' stumps, a cross its
  mound. Dust and splinters come off it, and wine runs out of some of the casks.
- The pieces lie a minute, are kicked, struck and shot about, and go down through the floor one after another; the oldest before their time where more than
  fourteen things lie broken.
- **Half of them hold something** (50 %, by dice of their own, settled for each by where it stands and by the journey), out of the foes' common things
  (`docs/LOOT.md`), by what it is: cartridges and oil in a packing-case, a hoard in a jar, reagents in a chemist's glass, trinkets in a coffin. Never a star-stone or a
  shard. It is thrown out of the break like any drop.
- Broken is broken, and started is started: both are in the save (`breaks`, by the place of each; a save without it has everything whole, and an earlier version of the game reads
  past it). A rest and a death clear the pieces away and mend nothing. Only a new journey sets it all up again.
- **What nobody has struck costs nothing.** A thing is merged with all else of its material about it, as it always was; each knows which of the faces are its own
  (`drawnThings.ts`), and they are taken out when it breaks. Its pieces are a mesh to a material, for as long as they lie.
- **A trap of the physics'**: a body put to sleep by hand while what it touches is awake has no floor when it wakes, and sinks through it (Rapier 0.21:
  94 boards of 192 in a heap; none where the whole heap is put to sleep at once, or where it is left to the engine). `fallingPieces.ts` rubs what hardly moves until it lies, and
  lets a heap sleep only as a whole.

## 6. The sound

A blow is put together from what it was: the weapon, the matter it met (flesh, wet, hide, bone, chitin, stone, dust), how hard, which part, how far off,
and the room it was in. Close to, a layer for the crack of it, one for the body behind it and one for what it did to the matter; far off only the body is left. The blows that
land on the investigator are heard from inside: cloth and ribs, not flesh at arm's length. Bodies fall with the sound of what they weigh and what they fall on.
The revolver is a hammer, a crack, a body and a tail that belongs to the place: a cellar is not a moor. Its
cylinder, its six cartridges and its dry click are heard one by one.

As built (2026-12-28; `docs/SOUND.md`, "Hits and blows", has the whole of it): each arm has a crack, a swish, a guard and a wall of its own, and each of the seven matters is opened by an edge, crushed by a
stick, and ended in its own way. Stone is a wall's and the ground's, not a creature's. No blow falls as one of the last two did: one cracks on something hard, one goes in dull, one gives, one lands square,
one slaps along. Where the physics carries a body its knocks are what is heard, and the old fall is silent. The bed and the music give way under a shot; the effects, and so every warning, do not.

## Measured, and how it was judged

(Filled in as each part is done.)

**The sound**: rendered offline before and after, some sixty cases, and compared by loudness, peak, attack, spectrum and likeness (the table is in `docs/SOUND.md`). Before, the three blades gave one and the same sound
and a creature's matter was not heard; now every arm on every matter is its own. A pile of blows no longer reaches full scale, a warning stands as clear of five blows as it did, and a shot has a crack some 11 dB
stronger and dies away as its place does. **Not judged: nobody has listened.** It was chosen by measure and by picture; how it feels in the hand and to the ear is still owed.
