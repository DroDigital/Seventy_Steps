# The bosses' bodies in his way (2026-12-31)

The author, 2026-12-31: "Every part of the boss should have collision, so the investigator can't clip through."

Every part of a great adversary is solid to the investigator: trunk, limbs, neck, tail, wings, coils, ropes, hems. It is solid where it is seen, in whatever it does, and his whole
upright body meets it: what passes over his head does not touch him, and what lies on the ground stops his feet. Before this a horror was one upright circle (movement.ts
`separate`), and a colossus its shins and feet (stance.ts): he stood in a dragon's tail, and walked through Hastur's hem.

Where it lives: `src/systems/solid.ts` (who is held, how he is stopped and moved), `src/systems/solidPose.ts` (where the parts are), `src/data/solidTuning.ts` (every number, and which
parts are limbs), `src/data/solid/` (how each body stands, goes and strikes as it is drawn, baked). Tests: `tests/bossSolid.test.ts`, `tests/bossSolidPose.test.ts`. The measure:
`node tools/solid.mjs`.

## The rule

1. **His own step ends at the skin, or slides along it.** It never takes him into a part, at any speed, nor deeper into one that has come into him.
2. **A part that comes into him moves him aside,** the shortest free way, gathering to `SOLID.give` metres a frame and never past it (a blow that carries its body along bears him before
   it, up to `SOLID.ram`). He is not thrown, shaken, or turned; his facing, his lock, his stamina and his own move go on.
3. **What strikes him is a hit, not a push.** From `SOLID.lead` frames before a blow may land until it has landed on him or is over, the limbs that deliver it (`strikesWith`, from the
   blow's own `by`) do not move him: he is where he was as the blow is judged, and it finds whom it found before.
4. **A dodge is the way out.** While nothing can touch him he goes through limbs thin enough to be thrown past (`SOLID.thin`), and through the whole of a body that throws itself at
   him. Not through a trunk that stands, nor a colossus's leg. What he was on his way through holds him again once he is out of it.
5. **A lunge at point-blank range is not run through him.** The body comes no further than his skin till its blow has met him; a great one (`SOLID.ploughs`) bears him before it.
6. **A body at rest is not a trap.** One that walks at him stops at his skin, and its brain counts it as having come up to him (`hasMet`); it does not herd him round with the side of its
   head as it turns to him.
7. **Walls win.** He is never pressed into one. A body that has him against one gives him room, if it can move at all.
8. **Never shut in.** Where he presses to be gone and there is no way on foot out from among its parts (a walk over the free ground about him finds none), they let him through till he is
   clear: limbs first, then all of it. (Yig's coil, Shub-Niggurath's ropes, Ghatanothoa's arms.)

Held are the investigator, a companion at his side (local co-op), and one who rides (`mountGround.ts` asks `partsPush` for the mount's footprint). Not in a cutscene, a fall, the walk
through a fog gate or a portal, nor at a helm. Solid is every body with a boss's script: partners and those who join a fight (Hydra beside Dagon, Brown Jenkin beside Keziah), whatever they
are called by; not before they are roused, and, dead, until half of them has gone. Horrors with no body to meet (light, vapour, a thing never seen whole: `data/hurt/policy.ts`) are an
upright round, as broad as they are drawn (`ROUNDS`).

Two creatures keep the old circle between themselves, and so does the investigator with an ordinary foe. **The large ordinary foes** (a dhole, a gug, a shoggoth of the plain) would take
it as they are: `Body.solid` and the same bake. They were left: they are met in numbers and in the open, where the old circle already keeps him out of their trunks, a ring of
them each with limbs that hold him would shut him in far more often than one boss does, and each costs what a boss costs. It wants its own measure of the crowds first.

## Three ways it could have been done

- **The circle made larger, or several circles to a body.** Cheap, and already there for the colossi's legs. But a circle as wide as a tail stops him in the empty air beside it, and holds
  him past the reach of his own blade and of the boss's blows; one as wide as the trunk is what he walked through. It cannot follow a pose.
- **The physics engine** (Rapier, which lays out the dead): kinematic capsules, a character controller. It pushes at whatever speed the limb has (he is flung by a tail), knows nothing of
  hits, dodges or who is trapped, and a second world has to be kept in step with the first. Every rule above would have been written against it.
- **His own capsule against the body's capsules, in the plane of the ground** (built). The parts are the ones his blade already meets, so what he can strike and what stops him are one body;
  the step and the push are told apart, which is what makes it feel like a body and not a force; and every exception above is a line in `gatherAll`.

What decided its quality was none of these but **where the parts are**. The hurt shapes have a body's blows frame by frame, but its standing and its walk as one pose each, and nothing of
the life laid over its clips (docs/BOSS_MOTION.md): a colossus's feet were up to four metres from where they were drawn as it walked, Hastur's hem trailed a metre behind, a coat in a blow
hung twenty centimetres out. So each body is played as the picture plays it (its living player, its swinging chains, its cloth) and its parts read off: a standing loop, a loop for each way
it goes, each blow and stagger (`tools/creatures/solid_bake.mjs`, `tests/solidLoops.ts`). The simulation follows its stride by the ground it has covered, and **the picture is held to that
stride** (`strideOf`, render/models/modelPlayer.ts `stride`): the foot he is stopped by is the foot he sees. Changes from one clip to another, into a stoop and out of it, take
the picture's own time. The blades still meet the hurt shapes, as they did.

## After changing a horror

- its model rebuilt, its life (`data/motion/bosses/<id>.ts`, `render/models/life`), its speed or a blow's frames changed: `node tools/creatures/solid_bake.mjs <id>` (none named: all, some minutes).
  `tests/bossSolidPose.test.ts` says when one has gone stale.
- a part given a new name: see whether `isLimb` and `strikesWith` in `src/data/solidTuning.ts` take it for what it is.
- a blow given a new `by`: the parts it names are open to whom it is about to strike.

