# The bosses' bodies in his way (2026-12-31)

The author, 2026-12-31: "Every part of the boss should have collision, so the investigator can't clip through."

Every part of a great adversary is solid to the investigator: trunk, limbs, neck, tail, wings, coils, ropes, hems. It is solid where it is seen, in whatever it does, and his whole
upright body meets it: what passes over his head does not touch him, and what lies on the ground stops his feet. Before this a horror was one upright circle (movement.ts
`separate`), and a colossus its shins and feet (stance.ts): he stood in a dragon's tail, and walked through Hastur's hem.

Where it lives: `src/systems/solid.ts` (who is held, how he is stopped and moved), `src/systems/solidPose.ts` (where the parts are), `src/render/models/livingBodies.ts` (the body itself,
played for the picture and the simulation both, which is where they come from), `src/data/solidTuning.ts` (every number, and which parts are limbs). Tests: `tests/bossSolid.test.ts`,
`tests/bossSolidPose.test.ts`. The measure: `node tools/solid.mjs`.

## The rule

1. **His own step ends at the skin, or slides along it.** It never takes him into a part, at any speed, nor deeper into one that has come into him.
2. **A part that comes into him moves him aside,** the shortest free way, gathering to `SOLID.give` metres a frame, and to at most twice that where it has come down about him and he is a
   metre within it (`SOLID.deeper`). What comes on at him bears him before it on top of that, at its own pace up to a bound: a limb `SOLID.bears`, a colossus's (its foot comes down further off
   at one step than he walks in a second) `SOLID.strides`, a blow that carries its whole body along `SOLID.ram`. He is not thrown, shaken, or turned; his facing, his lock, his stamina and his
   own move go on.
3. **What strikes him is a hit, not a push.** From `SOLID.lead` frames before a blow may land until it has landed on him or is over, the limbs that deliver it (`strikesWith`, from the
   blow's own `by`) do not move him: he is where he was as the blow is judged, and it finds whom it found before. Nor do the limbs of one that draws back put him out of the
   blow's reach before it is struck (`SOLID.keeps`): he goes round before them instead.
4. **A dodge is the way out.** While nothing can touch him he goes through limbs thin enough to be thrown past (`SOLID.thin`), and through the whole of a body that throws itself at
   him. Not through a trunk that stands, nor a colossus's leg. What he was on his way through holds him again once he is out of it.
5. **A lunge at point-blank range is not run through him.** The body comes no further than his skin till its blow has met him; a great one (`SOLID.ploughs`) bears him before it.
6. **A body at rest is not a trap.** One that walks at him stops at his skin, and its brain counts it as having come up to him (`hasMet`) until he is `SOLID.stays` off it, so that it stands,
   and does not shuffle at his feet; it does not herd him round with the side of its head as it turns to him.
7. **Walls win.** He is never pressed into one. A body that has him against one gives him room, if it can move at all.
8. **Never shut in.** Where he presses to be gone and there is no way on foot out from among its parts (a walk over the free ground about him finds none), they let him through till he is
   clear, and he slips through at a good pace: the limbs that stand in the way he presses, and if that does not free him whatever else stands there. Nothing else of the body, and nothing
   that comes at him after. (Yig's coil, Shub-Niggurath's ropes, Ghatanothoa's arms; between Dagon's arm and his chest.)

Held are the investigator, a companion at his side (local co-op), and one who rides (`mountGround.ts` asks `partsPush` for the mount's footprint). Not in a cutscene, a fall, the walk
through a fog gate or a portal, nor at a helm. Solid is every body with a boss's script: partners and those who join a fight (Hydra beside Dagon, Brown Jenkin beside Keziah), whatever they
are called by; not before they are roused, and, dead, until half of them has gone. Horrors with no body to meet (light, vapour, a thing never seen whole: `data/hurt/policy.ts`) are an
upright round, as broad as they are drawn (`ROUNDS`).

Two creatures keep the old circle between themselves, and so does the investigator with an ordinary foe. **The large ordinary foes** (a dhole, a gug, a shoggoth of the plain) would take
it as they are: `Body.solid`, and the same living body. They were left: they are met in numbers and in the open, where the old circle already keeps him out of their trunks, a ring of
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
hung twenty centimetres out.

The first cure was a bake of its own: each body played as the picture plays it, standing, going each way and in each blow, and its parts read off. It held him well off a body that stood or
walked straight on, and it was 7 MB to be made anew after every change to a horror. But a colossus went through him still, a third of the time in a bot's fight with Cthulhu: its head turns to
where he is, its feet stay where they were set down while it turns over them, and no bake can know either.

So nothing is baked. **The body he is held off by is the body he sees**, and there is one of it (`livingBodies`). While he is near a great adversary its life goes on a step at a time with the
simulation: its clips, its gait, its look, its tail on the ground, its cloth. Each step its parts' capsules are handed to the simulation (`holdAsDrawn`; the simulation imports no picture), and the
picture draws the same bones between the last two of those steps, as it draws everything else that moves. Two that were played apart, one for each, were tried first: they told each other their
stride, and still stood a few centimetres apart at sixty pictures a second and a colossus's paws the better part of a metre at thirty, for a life that looks about, plants its feet and lets
things swing never does the same twice at two rates. Now there is nothing between them at a step, and between two steps what the body goes in one (`tests/bossSolidPose.test.ts`, on
screens of 30, 60 and 144 pictures a second). One more thing made it exact: what is taken back of a body's step, because he stands there, is taken back *before* its life is stepped (`stop`), or its feet
go a step it never took.

What it costs: nothing is posed twice. In a fight the body is posed sixty times a second, on a quick screen less often than before, and the simulation's own share is a few hundredths of a millisecond a
step. Further off than `SOLID.sees` metres past its reach, or while a scene holds the world still, the picture takes it on by itself. Where a body is drawn as its sprite (`?models=off`), or nothing is
drawn (the bots' fights of `tools/bands.mjs`, most of the tests), its clips stand in, as a blade finds them, and go over into one another in the picture's own time. The blades still meet the hurt shapes, as
they did.

## After changing a horror

Nothing has to be made anew: its model, its life, its speed and its blows are read as it is played.
- a part given a new name: see whether `isLimb` and `strikesWith` in `src/data/solidTuning.ts` take it for what it is.
- a blow given a new `by`: the parts it names are open to whom it is about to strike.
- a horror added: `node tools/solid.mjs <id>` measures it, and `tests/bossSolid.test.ts` and `tests/bossSolidPose.test.ts` take it up by themselves.
