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
of flesh all fall in one world of it (`src/render/physics/fallen.ts`), stepped at a fixed 120 Hz by the picture's own clock, so a hit-stop holds
them too. Its ground is the game's (`world.ground`), its walls are the game's colliders, so nothing falls through what the investigator stands on. Near him a
capsule moves with him, and with every living foe: what lies in the way is shouldered aside.

A joint's limits are set through the engine's raw joint set, which its JavaScript face offers for hinges only (seen to hold in a test).

## 1. The slain

- **The body**: every bone with a capsule becomes a rigid body of that shape at the density of flesh; fingers, feelers and lips ride on the part they grow
  from. Bones hang together by ball joints.
- **How far a joint goes is learned from the creature itself**: all its clips are read once, and each joint's own axes and range are what the
  creature has ever done with it, and a little over, for a dead limb. So a knee bends the way that creature's knee bends, and no other.
- **The fall**: the body is taken over in the very pose and at the very speed it had when the blow landed. The blow's momentum goes in at the point it met.
  For the first half second the muscles still hold toward the creature's own death clip and give way joint by joint; then it is only weight.
  A blow to the leg takes the leg first; a shot to the head cuts all of it at once.
- **What was cut off** is the same body with one joint less: the arm falls as an arm, with its elbow and its hand.
- **It lies there**: about three quarters of a minute, bleeding, moved when it is struck, kicked or walked through. Then, slowly, it goes the way its matter goes.
  At a rest, a death or a journey the ground is clear, because the foes stand again.
- **Who does not**: what has a death of its own (every horror, and a boss's version of a common creature) and what has no body.

## 2. The struck

The clip of the side it was struck from still plays. Over it, the blow is laid through the skeleton: at the bone it met and at each joint inward
from there, as much turn as the blow's leverage about that joint gives against what hangs on it, each a little later than the last, each on its own spring.
So a cut to the left shoulder turns the trunk left, a blow to the head snaps the head and then the neck, a struck shin gives and the hips
drop on that side while the feet stay where they stand. Bigger bodies answer less, and a colossus hardly.

## 3. Blood

Everything by the creature's own blood (`src/data/gore.ts`); what has none has none.

- Wounds stay open and wet, run downward, and beat: an open cut pumps for some seconds, in time, less each time, and the foe leaves a trail.
- A shot goes in small and out large, on the far side.
- The far wall, the floor behind and the props take what flies: spatter that lies on the surface it met, and runs down it.
- A blade throws a line of drops off its end as it leaves.
- A heavy kill opens the body: lumps and splinters of bone, physical, that lie with it.
- The pool spreads from where the body really lies, from its wounds, and a dragged body smears it.
- The blade is bloodied, and so is the investigator, where it reached him. Water and rest wash it off.

## 4. The investigator struck

The point where a foe's blow met him is found on his own body, and the part answers: head, chest, belly, back, each arm, each leg.

| Where | What he does | What is seen, heard and felt |
|---|---|---|
| Head | it snaps away and the neck follows | the picture jars and swims a moment, a ringing over the world's sound |
| Chest | the shoulders come forward, the wind goes | a dull knock of ribs, a short breath |
| Belly | he folds over it, a hand to it | the deepest thud, no breath at all, then one |
| Back | he arches | a cry forward |
| Arm | it is flung and hangs, then is held close | the sharp side, the hand's side of the pad |
| Leg | the knee gives and takes the step with it | he favours it for some steps |

It is a picture over what he does and never takes a frame of control from him.

## 5. What breaks

- **What a man could break, breaks**: casks, crates, boxes, jars, urns, bottles, light furniture, coffins' lids, fences and wooden crosses. No stone, no
  house, nothing a tale needs whole.
- **What breaks it**: his blows and shots, fire, a foe's heavy blow, a charging body, and a roll through light things.
- It takes the blows its wood would take: a jar one, a crate two or three light or one heavy. A blow short of that starts its boards, and it stays so.
- **It comes apart as it was put together**: boards, staves, hoops, battens, shards, each a body of its own weight, held by nails and hoops that
  give way first where it was struck. The pieces lie a while, are kicked about, and go.
- **Half of them hold something** (50 %, by dice of their own, settled for each by where it stands), out of the foes' common things
  (`docs/LOOT.md`): never a star-stone or a shard. It is thrown out of the break like any drop.
- Broken is broken: it is in the save, and only a new journey sets it up again.

## 6. The sound

A blow is put together from what it was: the weapon, the matter it met (flesh, wet, hide, bone, chitin, stone, dust), how hard, which part, how far off,
and the room it was in. Close to, a layer for the crack of it, one for the body behind it and one for what it did to the matter; far off only the body is left. The blows that
land on the investigator are heard from inside: cloth and ribs, not flesh at arm's length. Bodies fall with the sound of what they weigh and what they fall on.
The revolver is a hammer, a crack, a body and a tail that belongs to the place: a cellar is not a moor. Its
cylinder, its six cartridges and its dry click are heard one by one.

## Measured, and how it was judged

(Filled in as each part is done.)
