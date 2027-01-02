# The acts of those who wait

How somebody who waits at a place is made to move. Written by the hand that made the first four (2026-12-29), for whoever makes the next one. What each of them does and why is in section 3 of their own sheet
(`docs/those_who_wait/<id>.md`); the table of all of them is in `docs/THOSE_WHO_WAIT.md`, section 6. The code is `src/render/personActs/`: one file a person, and what they share.

The author, 2026-12-29: "all new NPC's shall have good looking idle animations that fit the story".

![Lavinia rocks who is not there; Father Iwanicki lays a brick; Alice looks into her bag](person_acts/three.webp)

## The way, and how it was chosen

Lavinia and Father Iwanicki were each made twice, once wholly by hand and once from recorded movement, and laid side by side. Neither won. The recorded ones stood better: the weight went over a foot and stayed there, the breath
was somewhere, nobody could have written that sway. The ones made by hand *did* better: the hand was on the brick, the look came before the reach, and one could see what they were about. So:

| | The body (hips, back, breath) | The arms, the hands, the look, the feet |
|---|---|---|
| Standing, listening | recorded (`motion/oldStanding`, `rocking`, `listening`, `hearingOut`) | by hand |
| Sitting | by hand; a trace of a recorded one under it (`motion/lap`) | by hand |
| Working | by hand, on a recorded kneeling body where there is one (`motion/atTheWall`, `onHeels`) | by hand |
| Going down on the knees and up | recorded (`motion/kneelingDown`; backwards, to get up) | recorded, led over into the hand's own way at both ends |
| Turning | never by the root: foot by foot (`tread.ts`) | |

What is taken from a recording is mostly its `life`: how far the body is from its own middle. The pose under it is one's own, so one recording serves many people. A recording's arms were never good enough to keep.

## The steps

1. **Read their sheet**, section 3, and what they say. Write down the one thing a player who stands there for ten seconds is to know. (Alice: she keeps a place for somebody.) What does not serve it is left out.
2. **Their standings**: `at` in `src/data/placePeople/<id>.ts`, the first whose condition holds, the ordinary one last. Several may be at the same spot: then the change happens before one's eyes, and the act sees `m.n` change. Each standing is
   told differently by the body, not by a prop alone. An entry for each in `src/data/ownActs.ts` (`TURNS_ITSELF`, unless a turn on the spot is truly what they do), `act: { kind: 'own' }` in their data, and `calm: true` if they do not get up for a fight.
3. **The things** in a file of their own (`waitingRoom.ts`, `brickwork.ts`), metres, not in the act. What will belong to the place later goes into one group, `site`, which whoever builds the place hides. A lantern of the act's own (`lantern.ts`) has its light from the land: `lamp` on their standing in `src/data/placePeople/` says where its flame is and how strong, and then no second lantern is set down. Put it to the side of what the hands do, never between them and whoever comes: with the light before her Alice was one bright column and seemed to stand; with it before the empty chair one sees a lap, a bag, and a chair that is free.
4. **The rest first.** The pose they always come back to, with breath, weight and look, and nothing else. Look at it. If somebody who only sits there is not alive, no gesture will mend it.
5. **The round**: `roundOf(c)`, a list of seconds made with `hash2` (never `Math.random`), some twenty seconds, never twice alike, and one thing of three that comes only sometimes. Then the beats, one by one, each looked at before the next.
6. **Somebody comes**, the talk, the leaving; a fight close by; each standing.
7. **Look, write down what is wrong, mend, look again** (below). Then three minutes measured, for each standing. Then the test. Then the running game.

## The calls

In the order an act uses them in a frame. `alice.ts` is the plainest act to read, `lavinia.ts` has the most of the recorded body, `iwanicki.ts` the most work and the most ways of leaving off.

| | |
|---|---|
| `company.ts` `Company.step(m)` | who is there: `met`, `seen` and `alone` (seconds), `bearing`, `talk` (0 to 1), `way(n)` (which of n ways this line is taken), `nods()` |
| `rounds.ts` `Rounds.step(dt, off)` | where in the round one is: `t`, `r`, `n`, and `at`, which runs out when they leave off: multiply by it everything the round does |
| `life.ts` `Life.step(dt, pace, held)` | `breath`, and `w(seed, pace)`, a slow wander for everything that would otherwise stand still |
| `takes.ts` `Take`, `toAndFro`, `Join` | a recording: `life(part, t)`, `at(part, t)`; played to and fro; led over from one to another |
| `tread.ts` `Tread.plan`, then the hips, then `Tread.stand` | the feet: where they are to stand; they go there one after the other, and the hips are over the one that stands. `turnedPrints` turns a stance |
| `kneel.ts` | knees on the ground, and a recorded body taken whole |
| `gaze.ts` `Gaze.look(f, at, dt)` | the head toward a point, after the chest. Blend the *points*, not the angles |
| `touch.ts` `goes(hand, k, to)`, `reach(f, side, hand, dt)` | the hands: begin with where a hand rests, and let each beat draw it to its own place by its own `k`; `reach` once, at the end. `handOf` gives what is held its place, `open` the fingers |
| `hangs.ts` | the skirt |
| `gown.ts` `seated(f, seat)` | the same for a body with cloth of its own (`BODY_JOINTS`), on a chair: called first in every frame, with the middle, the height and the edges of the seat; the coat lies in the lap, hangs from the knees and lies on the seat (`lapCloth.ts`) |
| `blend.ts` `partWay(f, m.k, pose)` | round the whole of it: they come out of the stand that everybody has |
| `limbs.ts` `hold(t, from, to, in, out)`, `ramp`, `ease`, `Follower` | time: a thing that is begun, held and let go; something that comes after and settles |

What an act gives back: `struck` (what sounds at that moment, where and how hard: a name of the table `STRUCK` in `src/data/foleySounds.ts`, which says which recordings it is and from how far it is heard; a new sound is a line there and nothing else), `lamp` (the
flame of a lantern that is the act's own, wherever it is now and how strong: the world is lit by it, so it moves as the hand does; the person's `light` in `src/data/placePeople/` is then `'own'`; with a `hue` it is no lantern but a fire of theirs, as what burns in the Major's furnace: it lights, and mends nobody's mind; a `candle` lights what is about it), `measure` (the breath somebody keeps, for what goes by it: the birds follow
hers, until one is there oneself), `site`.

Two who belong together are two acts, and neither asks the other: the Major counts in `SAID` (`blackCase.ts`) that something low was said, and his man takes his half step a moment after. A case, a lamp or whatever else swings from a hand is hung from where the hand *is* once the arm has been bent, not from where it was sent. Whoever steps puts his hips over the foot that stays (`Tread.plan` says where it stands: `bears`).

What they work with may be a model of its own: `thing(f, parent, id, built)` (`src/render/personThings.ts`), its id in `src/data/personThings.ts`, made by `tools/people/thing.py`; `built` is what is shown where the file is not. What stays where it is while they work, and
must be walked round (a wall, a pile), belongs to the place (`src/render/scenes/`, `src/world/monuments/`) and not to the act: the act shows its own copy on the light table alone (`personActs/bareStage.ts`), and the standing says with `works` how far one cannot stand before them.

Yaw 0 faces +z; left is +x; y is up; metres in the figure's own frame, and the figure may be scaled: what is of the place's size is divided by `f.root.scale.y`.

## The limits

`node tools/act_sheet.mjs <who> --standing n --measure 180` prints them all, OVER before what is past one (`tools/acts/measure.ts` says what each is). The ones that catch something every time:

| | |
|---|---|
| a standing foot slides | 1 cm |
| a hand, a forearm in the body | 2 cm, 3 cm (on somebody seated in a coat it counts the coat's lap: look with `--parts`) |
| a hand off what it holds | 1 cm |
| a joint in one step of 1/60 s; against the step before | 17°; 12° |
| hips, chest or head dead; a joint of an arm | 1.5 s; 3 s (less than a tenth of a degree in half a second) |
| from the first part of a move to its last | at least 60 ms |
| both hands on the same step | 25 % of the moves |
| unlike itself later | at least 0.35 |

`tests/personActs.test.ts` holds everybody in `OWN` to those that need no body of their own: every standing three minutes, twenty talks begun and ended at twenty moments, a stopped clock, a slow one and a minute away. Whoever is added to `OWN` is in it.
A limit may be passed where it is meant, with the reason beside it in `ALLOWED`, and only by somebody who has looked at that second. Lavinia stands dead still for three seconds when the birds fall silent: that is the act.

The twenty talks found what one talk never did. Father Iwanicki's hands turned round by 70° in one frame, when he was left while he was still wiping them.

## How to look

![One beat of Alice's, four ways: as it is, its outline at twelve metres, the body alone in its parts, the paths and paces of the hands](person_acts/looks.webp)

Open every sheet. Write down what is wrong before what is good. Sixteen frames over a whole round first, then ten over one beat, from two sides, one of them the side one comes from. `--shape --size 86` for what is read from the path; `--parts` for hands and
bellies; `--paths` for time: a pace that is one smooth hill is a machine's, two hands on one hill are a puppet's. `--talk 7 --for 24 --then 15:2`, `--foe 12` for the ways out and back. `--film`, at the end, and three minutes of it.

Ten things to look at:

1. **The shape.** Black, at 86 lines: does it say what they do? If a hand does not show against the ground behind it, it does nothing.
2. **The weight.** The hips are over the foot that carries, before the hand reaches, the foot steps, the body turns. Seated: a reach to the side takes the whole trunk.
3. **What begins.** Hips and breast first, fingers last, 60 to 200 ms later; a look is eyes, head, shoulders.
4. **The time.** A moment before, a moment after; one thing quick among slow ones. A hold is held, not stopped.
5. **The hands.** What do they rest on? Are the fingers open where they lie flat? Does the palm face what it is at?
6. **What is held** has weight: it hangs, it comes a little after, it is set down and stays.
7. **What hangs** comes late: skirt, hair, scarf.
8. **The feet stand.** Lifted before they travel; the heel comes up, the ball does not slide.
9. **The ways out.** From the worst moment there is into *somebody comes*, and back.
10. **The story.** Show ten seconds to somebody who has not read the sheet, and ask who it is. Nobody winks.

## The five mistakes everybody makes

1. **Too little.** On a sheet at 185 lines it is subtle; in the game at 640 by 360 it is nothing. A hand has to leave the body's outline, a head turn by forty degrees, a thing be a tenth larger than it was. Alice's bag and the priest's cross are both larger than life.
2. **Everything on one step.** One `hold` drives hips, chest, both hands and the head. Give each its own, a tenth or two apart, or a `Follower` of its own pace.
3. **An arm that passes by its own shoulder**, or goes from straight to bent. The hand flies and the elbow snaps. Lead what is carried out before the body, in an arc; use `reach`, never the bare `armTo`; and one `dt` a frame for each arm: while two ways of holding it are
   played over each other it has none (`blend.ts` forgets the arms afterwards).
4. **A state that changes while its hand is still under way.** A counter that jumps to 0 or 99, a round that is thrown away, a condition on `m.spoken` in the middle of a formula. Everything that switches is eased, or waits until what it interrupts has been brought to its end.
5. **The rest that is only a pause between gestures.** Most of the time one sees the rest. It needs its own small things (a thumb, a look that begins and is not finished), and it must not be the same for a minute in the standings that are less seen either.

## Recorded movement

`python3 -I tools/people/motion.py` cuts a piece out of a recording and carries it to the people's rig, by the rows of `tools/people/motions.json`; it writes `src/render/personActs/motion/<name>.ts`, with where it is from and by which licence in its head (docs/ASSETS.md). The recordings
themselves are not in the repository. Before a new one is made look whether `life` of one that is there will do.

## In the running game

`node tools/act_shots.mjs <out> <who> ...` (`npm run dev` running): from the path, from four metres, in the talk, and with a rat between. It is the last look, and not the first: a sheet takes seconds, and this takes minutes.

## Two bodies

Somebody in the investigator's care (docs/IN_YOUR_CARE.md) is not at an act of their own but at what is done to them: they are lain down, woken, dragged, taken by the arm. The systems say one word
for each body and nothing of how (`careBeat(g, e, is, with?, again?, and?)`, src/systems/careBeat.ts); the act in `src/render/careActs/<who>.ts` finds its way there from wherever the body is, and may be
broken off at any step. A new one of the seven is a file there with `moves` (a `Score` of postures: hips, trunk, hands and feet as places, not angles), and a line in `CARE_ACTS`. What holds for all:

- **A posture is wanted, and a body is led to it** (`posture.ts`): hips first, the hands later, the head on its own time, each with the speed it already had. A foot that must go elsewhere is lifted, goes, and is set down; a hand that crosses goes round the ribs; an elbow swings out before a wrist is turned past what a forearm can do; hips come down where a leg would not reach (`footed`). In a `Score` give the first key the feet of the second, or the sole is drawn over the ground.
- **Whoever is taken goes bent, a step behind**: `answer.ts` does it for anybody, whether they have an act or not. They answer a moment late (a third of a second for the head, longer for the shoulder).
- **Where two meet, the numbers stand once**, in `src/data/careMotion.ts`: the clip of the one is made to them (`innsmouth_hybrid_care.py`), the posture of the other reads them, the system sets the distance by them, and tests/careActs.test.ts holds the clip's palms to them.
- **The hand** (`hand.ts`, `careHand.ts`): how much of his body it takes follows from what the arm lacks. To whoever is low he kneels, what he carries stood beside him. Farther than 1.18 m he holds it out open, to be taken.
- **What stays over its limit and is meant**: heels that are dragged slide; a hand under a coat, at a breast or in the crook of an arm is in the body as the table measures it; two hands that hold one thing move on one step.
