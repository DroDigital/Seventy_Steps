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
of flesh all fall in one world of it (`src/render/physics/fallen.ts`), stepped by the picture's own clock: one step a picture, of a thirtieth of a second at the most, and two where it is slower than thirty a second. That clock runs on
through a hit-stop, so the blow that kills holds them for its length (`hang`): what it struck hangs for those frames, and then falls. Its ground is the game's (`world.ground`), its walls are the game's colliders, so nothing falls through what the investigator stands on. Near him a
capsule moves with him, and with every living foe: what is in the way is shouldered aside as it falls. What already lies gives way only to him and to great bodies (`FALLEN.great`), three things at a time (`trodden`): an ordinary foe steps over it.

- **It is read lazily**: its WebAssembly comes beside the scene (`host.ts`, `kit.ts`; `tests/physicsLazy.test.ts` holds that nothing the game starts with imports it), and until it is there, or where a
  machine cannot run it, everything falls as it did before.
- A joint's limits and motors are set through the engine's raw joint set, which its JavaScript face offers for hinges only (seen to hold in a test).
- **A step costs what holds a chain together.** The world gives every body four passes of its solver; a jointed one asks for none over that, and eases out what it pulled at the joints twice more (`DOLL.passes`, `eased`; six and four until 2026-12-30, which was most of what a great fight cost). A light part that bears
  heavier ones is torn about between them and flings them, and a thin one spins at a touch: so every part weighs at least a share of what hangs from it and resists being spun as if it were thicker than it is (`ratio`, `bears`, `slight`, `girth`).
- **A step is never cut in two, and a limb sees what it will meet** (2027-01-01). A joint draws its two ends together within one step of the solver, however short that is, and Rapier sets no limit to the speed it may take for it (a contact's is 3 m/s). So whatever opens a joint by some centimetres in one step throws a limb in the next, and the more so the shorter that is. Two things did:
  - *The step cut in two.* `maxCcdSubsteps` stood at 2 from the first day, and nobody had written why. With it, Rapier cuts a step where the first fast thing meets the ground, and what is left after may be a hundredth of it. The hips of a winged hybrid come down on its own foot, press that 5 cm out of its joint, and the joint draws it back in the short piece: 10 m/s. Cut by hand in the same place, every step: half and half, no fall of 150 over the limit; the last twentieth, 51. It is 1 now, which is Rapier's own.
  - *The limb stopped alone.* What is fast is stopped in the middle of a step where it meets something, so that it cannot go through. But it alone, while the rest of its body goes on: at thirty pictures a second an arm stood 8 cm out of its shoulder for it, and its claws were whipped round at 14 m/s. So each thing now sees what it is about to meet (`FALLEN.sees`, Rapier's soft continuous collision), and the solver brakes it together with its joints. The hard stop stays behind it: without that, limbs went through a wall 10 cm thick.
  - *Each was needed*: with the first alone 4 winged hybrids of 1000 were still thrown at thirty pictures a second, with the second alone 6 of 400 at sixty. (`setCcdEnabled` changes nothing against the ground and walls: this Rapier sweeps every fast body against what is fixed.)
- **A fall can be had again** (2027-01-01). What is chance in it (how long each joint's muscles hold, which way it goes if nothing tips it, how a limb springs from its stump) comes from the `rng` handed to `createDoll` and `createModelFallen`. The game hands over `Math.random`, so that no two are alike; a test hands over a seed (`fell` in `tests/dollBench.ts`).
- **Its filter for contacts is only asked if an event queue is handed to the step.** Without one it is silently never called; for a while none was, limbs of one body pushed at each other at every joint, and it took three times the passes to hold them.
- What lies still becomes part of the ground, and costs nothing, until a blow, a foot or the loss of what it lay on wakes it. Two bodies that are both still falling pass through each other; one that falls on one that lies comes to rest on it.
- **A heap must be let lie** (2026-12-30, found by `node tools/fight_bench.mjs`). A blow, a foot or a lump of flesh cleared away woke everything that touched what it met, and so on through the heap; a crowd's feet then kept it awake; and a slow picture asked for up to six steps, which made the next
  one slower. Now a thing wakes what lies on it by its trunk and is not much heavier than itself (`bears`; what goes for good lets go of every limb that lay over it, or a leg would stay in the air), what has been struck is as tired as it was, the more things move the sooner each tires (`many`), and a picture takes two steps at the most (`step`, `most`): under fifteen pictures a second the dead fall slower.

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
- **What was cut off** falls as what it is: the arm as an arm, with its elbow and its hand (§7).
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
- A heavy kill opens the body: lumps and splinters of bone, physical, that lie with it (`gobbets.ts`), and go at once when the Gore setting is turned off.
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
  past it). A rest and a death clear the pieces away and mend nothing. Only a new journey sets it all up again. What fell out of it lies as a foe's common drop
  does: a rest, a death or a load takes what was left on the ground, and the thing does not fill again.
- What is not there breaks nothing: a phantom's or a decoy's blows, charges, marks and fires go over all of it.
- **What nobody has struck costs nothing.** A thing is merged with all else of its material about it, as it always was; each knows which of the faces are its own
  (`drawnThings.ts`), and they are taken out when it breaks. Its pieces are a mesh to a material, for as long as they lie.
- **A heap comes to rest as wood does** (`fallingPieces.ts`): from 1.8 s after the last blow what trembles is rubbed to rest, but not what goes one way, however
  slowly. That is a board on its way over, and rubbed like the rest it would stand in the air. What stands on its end by itself is sent over its flat side.
  When all of it is slow, `fallen.ts` makes it as fast as the ground, until a blow, a walker, the loss of what it lay on, or something that comes down on it lets it go.
- **A trap of the physics'** (Rapier 0.21): a body put to sleep by hand while what it touches is awake, or while a neighbour already sleeps, goes on sinking through its
  floor and says that it sleeps. Nothing here is put to sleep by hand: what lies is held fixed.

## 6. The sound

A blow is put together from what it was: the weapon, the matter it met (flesh, wet, hide, bone, chitin, stone, dust), how hard, which part, how far off,
and the room it was in. Close to, a layer for the crack of it, one for the body behind it and one for what it did to the matter; far off only the body is left. The blows that
land on the investigator are heard from inside: cloth and ribs, not flesh at arm's length. Bodies fall with the sound of what they weigh and what they fall on.
The revolver is a hammer, a crack, a body and a tail that belongs to the place: a cellar is not a moor. Its
cylinder, its six cartridges and its dry click are heard one by one.

As built (2026-12-28; `docs/SOUND.md`, "Hits and blows", has the whole of it): each arm has a crack, a swish, a guard and a wall of its own, and each of the seven matters is opened by an edge, crushed by a
stick, and ended in its own way. Stone is a wall's and the ground's, not a creature's. No blow falls as one of the last two did: one cracks on something hard, one goes in dull, one gives, one lands square,
one slaps along. Where the physics carries a body its knocks are what is heard, and the old fall is silent. The bed and the music give way under a shot; the effects, and so every warning, do not.

## 7. What a blade takes off

The author, 2026-12-28: "Also improve the dismemberment to make it as realistic as possible." Until then a limb came off at one of its joints, wherever it had been struck; the skin about that joint closed to a point, so there was no
wound to see, only a red cone; and of six killing cuts photographed, five took nothing off, though the edge was seen to pass through an arm or a neck.

What is real, and is therefore held to (forensic descriptions of chop wounds and of amputations by blade; nothing here is drawn from a photograph of a person):

- A blade parts a limb **where it crosses it, at the slant it crosses it at**, through the shaft of a bone as well as through a joint. The cut face is flat, not a cone.
- **The face has its order**: skin, which draws back a finger's breadth; a pale line of fat, which bulges; dark red muscle in bundles, uneven, because each draws back as far as it can; in the middle bone, pale, standing proud, with the
  dark of its marrow (one in an upper arm or a thigh, two in a forearm or a shin, a vertebra in a neck, with the windpipe before it). A keen edge leaves it clean; an axe bruises the lips and splinters the bone.
- **For an instant it is almost dry**, and white where the fat and the bone are. Then it wells up, and is dark and wet. Arteries drive it out in time with the heart, weaker with each beat; then it only runs.
- **What is off has only its weight**: it is not thrown. It drops as the blow leaves it, thuds, rolls, its joints loose, and leaves its own blood where it falls. What it hung from loses that weight and that prop: without a leg a body goes
  over to that side, without a head it is slack at once.
- **An arm can only do so much**: a felling axe goes through a man's thigh, a cutlass through his arm, the blade in a cane through a wrist or a thin forearm. What it cannot go through it opens to the bone.

How it is made:

- **The cut is where the drawn blade goes** (`limbCut.ts`). The blow brings the line of its edge as it lands and the way it goes: together they are a plane, and what that plane meets of the body, as it stands in that very frame, is met in the
  order the edge comes to it. Each thing costs the arm as much as it is thick there, by its true section; when that is spent, or the trunk is met, the blade is stopped. A man's trunk is never parted; a thing as small as a cat may be.
- **The mesh itself is cut** (`flesh.ts`, `modelCut.ts`): in the rest pose, by that plane carried back through the bone it crosses. Every triangle in the way is parted where the plane runs through it, both halves keep the
  skin, the colours and the bones they had, and the ring in which they came apart is closed with a face of its own. It was a table in the row and a branch in the shader; now nothing that is whole pays for it, a second cut is the same step over again,
  and each half throws its own shadow.
- **The face is built, not painted** (`stumpCap.ts`): the skin drawn back in tongues, the fat, the muscle, the bone standing out of it, each at its own height, and its page is of the creature's own matter (`fleshPage.ts`): meat, a hide's thick
  rind, a fish's pale flesh with gristle for bone, a shell with strings of pulp in it, a mummy's dry fibre. It is drawn by the body's own shader with another page, so nothing has to be compiled in the middle of a fight. The blood wells up in it by steps.
- **What comes off is a body of its own** (`physics/doll.ts`): the bone that was cut is two pieces, the elbow and the wrist past it go with the far one, and a hand or a head that was too light to have a body of its own is given one. It can be cut again as it lies, and so can the rest.
- **It bleeds from both ends** (`modelBleed.ts`): the stump by the heart, along the way it points; the piece only drains.
- **It is heard**: the chop through bone and the wet parting of what is round it come with the blow, and the thud with the fall (§6).
- **Kept from before**: only the investigator's own killing cut takes off what a creature fights with; in a fight it is only what no blow of its own uses (a ghoul's ear); a horror's death stays its own; what has no bones splits, what is dry breaks
  off; the star-spawn's limbs draw themselves back; Settings › Accessibility › Gore switches it off.

## What a fight costs

The author, 2026-12-30: "The game is really laggy now after the gore and ragdoll update, troubleshoot and fix the performance." Every cause was found by measure first (a profile of the same fight in the game before that update, as it shipped, and now), and nothing of the look was paid for it.

| the cause | what it cost | what is there now |
|---|---|---|
| Every joint was reckoned forty times a step (six passes over the world's four, each easing out four times more) | half of a step | four passes and two (`DOLL.passes`, `eased`): 96 falls are as calm, by the way each part truly goes |
| A lump of flesh that touched a body was reckoned with it, in as many passes | a good part of the rest: eight to a kill | a lump meets the ground and the walls alone (`Meets`, `'lump'`) |
| Fingers, shins and jaws of a heap tried against one another | some 600 calls out of the engine a step that all said "pass" | the engine sorts them out by group (`'thin'`, `dye`) |
| A body that came to rest asked the engine of every pair of limbs whether they touch | 10 to 28 ms of one picture | told by plain numbers (`limbs.ts`), as `tests/fallenCost.test.ts` holds |
| A picture slower than 60 a second took two steps, which made the next one slower | the physics twice over, just where the game was slow already | one step to a thirtieth of a second, two below that. Under thirty pictures a second the dead now fall at their true speed, down to fifteen: they fell slowly before, and the more slowly they fell the more of them were falling at once |
| Whatever a blade had parted stood in every shadow map, at its finest: the moon's two, the lantern's, six for each lamp | some forty draws a picture, of the hundred the update had added | each is told how much room it takes (`modelBounds.ts`), and a map that does not look its way leaves it out |
| Every limb of every body asked each wall and post of the town, eight times a second, whether it stood near | 0.8 ms of that picture | the town is asked once for each place where any lie (`layOut`, `gather`), never for the land between two fights; the walls laid out are the same ones |
| Blood that had dried away was still drawn, and cost as much as wet blood, until 4096 newer marks had taken its place | an eighth of a picture wherever a great fight had been, for the rest of the session | nothing (`bloodPools.ts`) |
| The page of raw flesh was painted when the first limb came off | 90 ms, once | painted a little at a time as soon as a body that may come apart is struck, and in a sixth of the time; the same to the last byte |
| The browser makes the engine's code ready when it is first called | 80 ms at the first kill of an evening | a small heap falls unseen while the game is read (`rehearse.ts`) |
| A limb that comes off was looked for among every triangle of its body, and the bodies have up to twice as many since they wear their original pictures (2027-01-02) | 30 ms on the Elder Thing, in the middle of a blow | only those about the limb are looked at (`trianglesBy` in `flesh.ts`): 8 ms there, and 696 cuts on sixteen bodies are the same to the last digit |
| The body a limb has left was sorted into its two halves number by number, and the reach of each piece measured over every corner of every triangle, for the same finer bodies (2027-01-02) | with the search, 58 ms on the Elder Thing and 36 on the Gnoph-keh, measured while the machine was busy with other work | the halves are written straight into arrays of their final kind (`HalfFlesh` in `flesh.ts`) and each corner is measured once (`reachOf` in `modelBounds.ts`): 32 and 24 ms at the same load; an ordinary body such as the ghoul, 12 before, 8 now |
| A body cut along the islands of its own picture (2027-01-02) would have cast its shadow by all its new triangles and points, in each of those maps | twice the triangles and five times the points, for a shadow that is the same to a hair | each level names the triangles it had before, and casts by them alone (`cast`, `tools/creatures/wear_cast.py`, `modelBatch.ts` `castingOf`): fewer points than its shadow was ever made of |

**Measured**, in the cloud's container (four slow cores, no graphics card: what is told is what the parts cost against each other, not what a player has).

The physics alone, in milliseconds a picture; a great fight on uneven ground, a foe slain about every second (Node, the tests' own bench):

| pictures a second | 60 | 30 | 20 |
|---|---|---|---|
| as it shipped | 10.1 | 18.2 | 25.6 |
| now | 3.7 | 5.8 | 8.6 |

The game's own work for a picture in the fight of `tools/fight_bench.mjs`, twelve seconds of it, everything on, the graphics card's part left out (Chromium; the mean of four or five runs, which lie up to a fifth apart): **71 ms before the update, 124 as it shipped, 99 now.** So half of what it added is gone there, where some ten pictures a second are drawn and every picture takes two steps with five bodies falling at once.
Where thirty are drawn it takes one step, with three. What is left is what it is to have three bodies of twenty-one parts falling: about a millisecond each in this container.

**Tried, and not kept:** the engine's own build with vector instructions (`@dimforge/rapier3d-simd`: a tenth off a step, which is one part in a hundred of a picture, for another dependency); ground in cells of 50 cm and not 25 (nothing to be measured).
**What to know when changing it:** a question asked of the engine from JavaScript costs far more than the sum it does; what is drawn into the world is drawn into a dozen maps as well, unless it has bounds; and a fight in the cloud's container tells more falling bodies at once than a player will ever have, because its pictures are so slow.

## Measured, and how it was judged

Pictures are taken with `node tools/impact_shots.mjs` (kill, hit, him, cut, walk) and `node tools/break_shots.mjs`; how each part came to be as it is stands in `docs/DECISIONS.md` (2026-12-30).

**A great fight, 2026-12-30** (`node tools/fight_bench.mjs`: twelve foes kept up about him in the Miskatonic Quad, his axe never at rest, a foe slain about every second; an Apple M1's own graphics, the development build, nothing holding the frames back). Milliseconds from picture to picture:

| | nobody there | twelve fight, none dies | they die, Gore off | they die and bleed and are cut |
|---|---|---|---|---|
| as it was first built | 42 | 50 | 106 | 107 |
| as it is | 54 to 57 | 55 to 57 | 68 to 89 | 65 to 72 |

The second row was taken while the machine had other work, so the place itself was a quarter slower: what counts is what the dying add, once more than all the rest of the game together, now a fifth to a half. The physics of the fallen had 48 ms of a picture and has 11 to 19, in two steps instead of six.
The slowest picture in a hundred takes 96 to 132 ms with everything on and 116 to 163 where nobody dies, so the hitches are not of the dead; single ones of up to half a second were seen while the machine was busy, with every part of the picture slow alike. **The quad itself is slow there** (some 40 ms with nobody in it, a third of that a swarm of rats that lives by it): that is not of this work, and was not touched. What it all is in the packed game, and on other cards, has not been measured.

That was before the work told under "What a fight costs", which has not been measured on that machine.

**The slain.** Every ordinary foe falls under the heaviest blow he has without being thrown and comes to rest (`tests/ragdoll.test.ts`). 216 fallen onto another that lay already: none of their parts went faster than 6.3 m/s. (That was with six passes over the world's own; with none and by the way each part truly goes from one picture to the next, `pace` in `tests/dollBench.ts`, 48 falls now are as calm as they were then: "What a fight costs".)
Measured again on 2027-01-01 by many falls, for a rare one shows only there; the limit is the test's, for each creature by its height:

| | before | now |
|---|---|---|
| all 39 foes, 300 falls each at 60 pictures a second and 200 at 30 (19,500): thrown, or driven too far aside | 7 | 0 |
| ...with a part over four fifths of the limit | 35 | 1 |
| 4000 winged hybrids: a foot thrown | 75 | 0 |
| ...their quickest part, as a share of the limit: one fall in a hundred; the worst | 1.06; 1.22 | 0.48; 0.78 |
| on a slope, against a thin wall, onto one that lies (480 at each rate): thrown; through a wall or the ground | not as many tried | 0; 0 |

**The struck.** Ten creatures struck anywhere from four sides: the feet stay within 3 cm of where they stood, no joint goes past what it can do (`tests/modelStruck.test.ts`). Some 0.1 ms a picture for each foe reeling.

**The investigator** (`tests/struckHim.test.ts`): the same fight, drawn and not drawn, is the same to the last number.

**What a blade takes off.** Every limb of all 90 creatures that have one to lose was cut through and looked into from all sides (`npx vitest run --mode audit tests/limbCutAll.test.ts`): 954 cuts, and none lets more than 2 looks in 100 through into the hollow body. A cut takes some 5 ms, the worst some 80 on a busy machine.
Of real killing blows on a third of the creatures, so many took something off: the cane 26 of 396 light and 80 of 264 heavy ones, the axe 89 of 264 and 140 of 264, the cutlass 83 of 396 and 104 of 264, the razor none of 528 and 7 of 264. The revolver takes nothing off.

**Not judged**: against the game as it was, side by side by the same views (no copy of it could be set up in that session); in the hand.

**The sound**: rendered offline before and after, some sixty cases, and compared by loudness, peak, attack, spectrum and likeness (the table is in `docs/SOUND.md`). Before, the three blades gave one and the same sound
and a creature's matter was not heard; now every arm on every matter is its own. A pile of blows no longer reaches full scale, a warning stands as clear of five blows as it did, and a shot has a crack some 11 dB
stronger and dies away as its place does. **Not judged: nobody has listened.** It was chosen by measure and by picture; how it feels in the hand and to the ear is still owed.

**What breaks (§5), 2026-12-28.** All 1319 things were counted and 656 of them hold something (49.7 %; 49.4 to 50.0 % on the four journeys after). At most 148 stand in the
player's view at once, half the time 3 or fewer: all of them stay merged with their material, and cost no draw of their own until one is struck.
Every form was broken on a bench (the page of the game's own renderer, and the same falls in Node), pushed as a man pushes: 2 pieces (a cross) to 84 (a rack of four casks). In
276 falls of all 23, half of them on uneven ground, 6192 pieces, none went faster than 6 m/s, none sank, none was left in the air, and the heaps were at rest: half of them by 2.7 s, nine of ten by 4.5, the last by 6.1. While it falls, a step of the physics took 0.3 to 3 ms for
a table, a crate, a coffin, a shelf or a jar, 3 to 6 for a cask and 7 for the rack, about twice that on uneven ground, on a machine with three other jobs on its four cores; fourteen heaps that lie, 400 pieces, 2 ms.
The one dear frame is that of the break itself, there to cut the pieces, make their meshes and give them bodies: 3 ms for a table, 6 for a fence, 12 for a crate, 10 to 20 for a coffin, 20 to 40 for a cask, some 40 for a shelf or a jar, 65 to 95 for
the rack. What that is on a player's machine has not been measured. The pieces add some 5 to 40 draws to a frame of 370 to 570 while they lie.
