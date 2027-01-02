# The bosses' bodies in his way (2026-12-31)

The author, 2026-12-31: "Every part of the boss should have collision, so the investigator can't clip through."

Every part of a great adversary is solid to the investigator: trunk, limbs, neck, tail, wings, coils, ropes, hems. It is solid where it is seen, in whatever it does, and his whole
upright body meets it: what passes over his head does not touch him, and what lies on the ground stops his feet. Before this a horror was one upright circle (movement.ts
`separate`), and a colossus its shins and feet (stance.ts): he stood in a dragon's tail, and walked through Hastur's hem.

Where it lives: `src/systems/solid.ts` (who is held, how he is stopped and moved), `src/systems/solidPose.ts` (where the parts are), `src/render/models/livingBodies.ts` (the body itself,
played for the picture and the simulation both, which is where they come from), `src/systems/drawnPose.ts` (how it is handed over), `src/data/solidTuning.ts` (every number, and which parts
are limbs). Tests: `tests/bossSolid.test.ts`, `tests/bossSolidPose.test.ts`, `tests/bossSolidFair.test.ts` (nobody is shut in, driven about or carried off), `tests/fightRates.test.ts`. The measure: `node tools/solid.mjs`.

## The rule

1. **His own step ends at the skin, or slides along it.** It never takes him into a part, at any speed, nor deeper into one that has come into him.
2. **A part that comes into him moves him aside,** the shortest free way, gathering to `SOLID.give` metres a frame, and to at most twice that where it has come down about him and he is a
   metre within it (`SOLID.deeper`). What comes on at him bears him before it on top of that, at its own pace up to a bound: a limb `SOLID.bears`, a colossus's (its foot comes down further off
   at one step than he walks in a second: taller than `SOLID.towers`) `SOLID.strides`, a blow that carries its whole body along `SOLID.ram`. He is not thrown, shaken, or turned; his facing, his lock, his stamina and his
   own move go on. All of it together is never more than `SOLID.most`, but in a blow that throws its whole body along; what comes faster goes over him. (Borne before the foot of a striding
   colossus at the foot's own pace he was carried five metres in a quarter of a second: 2027-01-02.) One that does nothing, and only waits, moves him at `SOLID.idles` at the most: an arm of Ghatanothoa's that he let down
   and drew round as he stood there took who was before him six metres along with it in half a second. He is put out of its way now, and it goes by. What falls dead on him moves him at `SOLID.give` and no faster. Where a limb becomes solid that he already stands in (its blow is over, he was let into it) he is eased out from nothing, with no jolt. The way out never leads into a wall:
   then it is along it, or to the nearest place that is free.
3. **What strikes him is a hit, not a push, and a blow is not spoilt by the body that gives it.** From `SOLID.lead` frames before a blow may land until it has met him, or can land no more, the
   limbs that deliver it (`strikesWith`, from the blow's own `by`) do not move him: he is where he was as the blow is judged, and it finds whom it found before. Of a blow that another follows in
   the same breath (`MoveDef.then`) they go by him for `SOLID.trail` frames more, or its follow-through would drag him round to the body's side, out of the way of the next; of any other they are
   solid again at once. Nor do the limbs of one that draws back put him out of the blow's reach before it is struck (`SOLID.keeps`), nor out of its line: one who stands before it is borne
   straight back (`SOLID.back`), not round, and one it has yet to turn to, with a limb of its own between them, slides out along that limb and past the end of it (`SOLID.slips`), and is not
   carried round before it. (Without these the next blow of a chain went by him: Yig's bite after his coils struck 7 times in 40, and the second turn of Medusa's dance 48 in 68. His tail lies
   across before him as he turns to bite, and swept the man round with it. Now the bite strikes 42 in 42, and the dance 38 in 41.)
4. **A dodge is the way out.** While nothing can touch him he goes through limbs thin enough to be thrown past (`SOLID.thin`), and through the whole of a body that throws itself at
   him. Not through a trunk that stands, nor a colossus's leg. What he was on his way through holds him again once he is out of it.
   Where a limb has moved him, he does not press back in for `SOLID.settles` frames unless it gains him something (`SOLID.regains`), and a step of his that gains next to nothing (`SOLID.gains`) is not
   taken: in the nook of two limbs each step went along one and back along the other, and he shook at sixty beats a second. Put out of one hand into the other and back (`torn`), he is taken to the
   nearest place that is free of both. None of this counts under a colossus, whose feet come down by turns (`SOLID.stirs`): there he walks on.
5. **A lunge at point-blank range is not run through him.** The body comes no further than his skin till its blow has met him, and stops in its
   own line, where it has him before it: it does not slip round him. A great one (`SOLID.ploughs`) bears him before it. One that stoops on him through the air, over his head, goes no further than
   to have him under its blow, and when it has struck him it is down and does not fly on (`comesDown`): the Haunter and the whisperer went by over who stood close, and struck the ground behind him.
6. **A body at rest is not a trap.** One that walks at him stops at his skin, and its brain counts it as having come up to him (`hasMet`) until he is `SOLID.stays` off it, so that it stands,
   and does not shuffle at his feet; it does not herd him round with the side of its head as it turns to him. Nor with its arms: it may put him round by `SOLID.herdsFor` metres, and then
   comes round at him only by `SOLID.herdsOn` a frame (Ghatanothoa turned to one who stood still, and drove him round and round for as long as he stood there: 34 metres in eight seconds).
   Only at his very skin does its brain count him as nearer than he is (`fightDistance`, fading over `SOLID.leans` metres): the horror of Martin's Beach held its rope out before it, took him for
   near, and struck the air short of him for ever.
   All of this is for him it is after. **Whom it is not after it walks past**, and puts out of its way as any part that comes into him does (`isAfter`): of two who play together one could hold it off
   the other for as long as he stood in its way, and it struck neither.
7. **Walls win.** He is never pressed into one. A body that has him against one gives him room, if it can move at all.
8. **Never shut in.** Where he has pressed to be gone for `SOLID.waits` frames and got nowhere, on foot or at the dodge, or has gone to and fro in the same few feet for `SOLID.pacesFor`, the free
   ground about him is walked through (`SOLID.maze`), which ends at a wall and at the edge of the arena's floor. If it leads out, he is held, and has to
   find it. If it is a pocket, the way out is looked for through the limbs, the fewest and the thinnest of them, toward where he presses, and those let him by till he is clear: first the
   thin ones, if there is no such way the others, and if that does not free him whatever stands straight ahead. Nothing else of the body does, and nothing that comes at him after. Who presses in
   at its middle is let through nothing: that is not a way out, unless a wall or the edge at his back has him shut in with it; and then between its limbs, and never into its trunk while there is any
   other way (with a pillar behind him Ghatanothoa let a man walk six metres into its middle, and he stood in it for four seconds: 2027-01-02). And where the ground under him is marked for a blow, or burns, its
   thin limbs let him by as soon as they slow him (`SOLID.waitsMarked`), unless it is the middle of it he goes for. (Yig's coil,
   Shub-Niggurath's ropes, Ghatanothoa's arms; between Dagon's arm and his chest.)
9. **What holds him off he can strike.** His blade and his shot find a horror's parts where they are drawn, as he is held off where they are drawn. A blow that would pass over
   what lies before him on the ground (a rope, a tail, a hem, which keep his feet a metre from the rest) comes down to it, as it does to a small body. And he turns, locked on or not, to the
   middle of the horror as long as something of it lies before him on the way there within his blade's reach, else to the part that is nearest, which he keeps to till another is well nearer
   (`strikeAt`, stance.ts). Which one he keeps to is his own: a second player's aim does not turn it, nor does a look at what there is to strike. Of a colossus it is always the part that is nearest, as it was.
10. **Nor is a hollow of it a safe place.** What goes out from a horror over the ground, its rings and its beats, sets out from him where he stands within its rim, and not beyond him (`rimOf`,
   strikes.ts): among Azathoth's tentacles he stood forty seconds and was struck once, where six blows found him before they were solid.

Held are the investigator, a companion at his side (local co-op), and one who rides (`mountGround.ts` asks `partsPush` for the mount's footprint). Not in a cutscene, a fall, the walk
through a fog gate or a portal, nor at a helm. Solid is every body with a boss's script: partners and those who join a fight (Hydra beside Dagon, Brown Jenkin beside Keziah), whatever they
are called by; not before they are roused, and, dead, until half of them has gone, as they are drawn (`modelGone`). A horror with no body to meet (the Colour, a light: `data/hurt/policy.ts`) is an upright
round, as broad as it is drawn (`ROUNDS`). The Unnamable, never seen whole, is struck as such a round and met where it is drawn: its bulk and its roots always, its horns, its hoof and its hands
while a blow shows them (`solidShapeOf`, `bodyCapsules.ts`).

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
screens of 30, 60 and 144 pictures a second). Nor may anything a picture does reach the body: **its wounds are told to it in the step** (`livingBodies` `answers`: where a blow meets it is found against
its pose of the last step, `modelMeets.ts`), for a part thrown by a blow is a part that holds him off elsewhere. Told as they were drawn, a fight at thirty pictures a second was another
than at a hundred and forty-four, and he stood metres elsewhere after half a minute (`tests/fightRates.test.ts`: now alike to the last digit). One more thing made it exact: what is taken back of a body's step, because he stands there, is taken back *before* its life is stepped (`stop`), or its feet
go a step it never took.

**And its parts lie in its skin** (2027-01-02). Each part's capsules were written by hand with its model, for a blade to find, and nobody had ever held them against the skin he walks into. Two testers did, and found
one fault under a dozen names. What had been given none was open to him: the gown, the mantle and the sleeves of the Great Ones, Lilith's wings (drawn with her chest, which has some), the Haunter's wings, the
Colossus's feelers, a whole half of the boss Shoggoth, Cthulhu's toes. What had been given one too large stopped him in the air: a rim of Azathoth as broad as a room in one ball, Dagon's trunk, Tsathoggua's belly.
And none of them knew that a bone swells: a pod drawn in to nothing, a globe grown to twice its size, a lobe that breathes were all as broad as they had been made. So now:

- **They are fitted to the skin as the hurt shape is baked** (`tools/creatures/body_fit.mjs`, asked by `hurt_bake.mjs` for every body with a boss's script). In the poses of its own clips the body is laid out as flesh and
  air, as high as he could meet it; a capsule that stands more than 30 cm out into the air is drawn in, or taken away if nothing of it is left; and skin that lies bare is filled from within with the largest capsules
  that stay in the flesh, as few as do it. Nothing is done by hand and no horror is named in it, so a new one is fitted by being baked.
- **And it is looked at as it lies when it has turned, where its clips do not fit it then** (`tools/creatures/trail_poses.mjs`). A clip is played on the spot; but the lobes Azathoth lies on creep round after him, and
  what Cthulhu trails over the ground follows a second late. For that second the outer parts of five of the greatest lie a metre and more from where any clip has them (Azathoth, Cthulhu, Shub-Niggurath, Ghatanothoa, the
  Colossus). So their own life is laid over the clip, each is turned to either side, and it is looked at in eight of the poses it goes through then. With four of them what was fitted to the clips fits these too, and that is all
  (looked at in them nevertheless, Cthulhu had them for poses of its blows, and its weeds lay bare there). Of Azathoth a twelfth stood out by more than 60 cm: he was stopped by rims and mouths that were not there. He is fitted in
  them like in the rest: his air on a tenth of his sides went from 92 cm as he reels to 30, and from 60 in his blows to 23. He was the one the audit let fall short, and is not any more.
- **What is before him always may stand out further than it should in one pose of ten, and not in more**: a mouth that dips as the body heaves stopped him two metres off. What comes down to him in one blow only keeps its bulk.
- **Each goes as its skin goes.** An end of one that was filled in is the middle of the skin about it in every pose: it hangs on the same bones in the same shares, each with its own place, and is moved by the same morphs
  (`data/hurt/shape.ts` `CarriedEnd`). On a gown, whose cloth is led by eight rows of bones, no one bone would hold it; and with one place under several bones Dagon's tail left its parts by half a metre whenever it
  swung as no clip has it. The skin is the one the game mends as it loads a model (`render/models/skinStray.ts` `tidied`), not the file's; and of a part that has no mesh and is drawn as veils (the
  Shunned House's vapour), its veils (`render/models/formRibbons.ts` `metSkin`). Every radius grows and shrinks with the bones it hangs on. The bake and the living body pose them by the same few lines (`render/models/bodyCapsules.ts`).
- **One shape for the blade and the body still.** What was filled in is struck as the part whose skin it lies in, and what holds him off he can strike. And one for its wounds: where a blow has met it is found against the
  same capsules (`shapesOf`, `bodyCapsules.ts`), so that it bleeds and is cut open where its skin is. Against those its maker wrote, half of the wounds of Azathoth opened a metre and a half from it in the air, and now a third
  of a metre; Martin's Beach's a metre, and now a hand's breadth (`tests/bossBlood.test.ts`).
- **Where the line is drawn for what hangs loose** (`data/hurt/policy.ts` `LOOSE`). What he could be lost to sight behind, or what closes about its wearer, is its body, cloth or not: a gown, a mantle, a robe's train, a
  veil as broad as he is. What is narrower than his arm and hangs by one end, or has no substance, goes by him: a sash's two ends, locks of hair, sheets of music on the wind, strands of weed, the light a globe leaves
  where it was. He does not vanish in a gown, and no ribbon walls him off. In a blow a gown is a limb like another: he may roll through it, and out of one that has closed about him.

It is measured by what is drawn and not by how it was made (`tests/skinMeasure.ts`), and the audit `tests/bossSkin.test.ts` holds every horror to it: as it stands, comes up to him, makes each blow of each of its
phases and reels, no more than a hundredth of its skin at his height may have no part beneath it, and he may not be stopped by more than 15 cm of air on half its sides, nor 35 cm on nine in ten.

Before and after, the worst of each horror's states (2027-01-02); those of the fifty-three bodies that were at fault, the worst first:

| | skin with nothing beneath it | drawn inside him where he is stopped, of its sides | air before it, half its sides | air, nine in ten |
|---|---|---|---|---|
| `great_ones` | 49.9% > 0% | 85% > 0% | 0.00 > 0.00 m | 0.00 > 0.10 m |
| `azathoth` | 0.9% > 0.1% | 3% > 1% | 1.75 > 0.00 m | 3.09 > 0.61 m |
| `haunter_of_the_dark` | 28.1% > 0% | 9% > 1% | 0.00 > 0.00 m | 0.04 > 0.06 m |
| `lilith` | 24.2% > 0% | 28% > 0% | 0.00 > 0.00 m | 0.01 > 0.02 m |
| `martins_beach_horror` | 4.6% > 0% | 34% > 0% | 0.28 > 0.01 m | 1.68 > 0.21 m |
| `shub_niggurath` | 0.7% > 0.2% | 2% > 0% | 0.12 > 0.00 m | 1.49 > 0.35 m |
| `yog_sothoth` | 16.9% > 0.1% | 10% > 0% | 0.00 > 0.00 m | 0.00 > 0.00 m |
| `zkauba#eldritch` | 15.3% > 0% | 6% > 0% | 0.00 > 0.00 m | 0.02 > 0.02 m |
| `shoggoth#boss` | 6.6% > 0% | 25% > 0% | 0.36 > 0.00 m | 1.26 > 0.29 m |
| `cthulhu` | 14.2% > 0.5% | 30% > 2% | 0.00 > 0.00 m | 0.92 > 0.06 m |
| `yig` | 12.7% > 0% | 9% > 1% | 0.00 > 0.00 m | 0.05 > 0.05 m |
| `father_dagon` | 0.3% > 0% | 3% > 0% | 0.24 > 0.00 m | 0.98 > 0.14 m |
| `zkauba` | 11.1% > 0% | 7% > 0% | 0.02 > 0.02 m | 0.06 > 0.06 m |
| `flying_polyp#boss` | 7.3% > 0% | 24% > 0% | 0.00 > 0.00 m | 0.05 > 0.05 m |
| `whisperer` | 7.5% > 0% | 16% > 0% | 0.00 > 0.02 m | 0.02 > 0.06 m |
| `colossus_pyramids` | 0.4% > 0.1% | 5% > 2% | 0.00 > 0.00 m | 0.58 > 0.16 m |
| `bokrug` | 0.1% > 0% | 17% > 0% | 0.07 > 0.00 m | 0.37 > 0.18 m |
| `tsathoggua` | 0% > 0% | 0% > 0% | 0.31 > 0.09 m | 0.50 > 0.28 m |
| `nug` | 0.3% > 0% | 2% > 0% | 0.14 > 0.00 m | 0.49 > 0.18 m |
| `the_unnamable` | 1.5% > 0.2% | 3% > 1% | 0.30 > 0.02 m | 0.49 > 0.12 m |
| `high_priest` | 0.4% > 0% | 12% > 0% | 0.00 > 0.00 m | 0.00 > 0.02 m |
| `mother_hydra` | 4.9% > 0.1% | 5% > 1% | 0.03 > 0.03 m | 0.11 > 0.11 m |
| `ghatanothoa` | 1.4% > 0% | 7% > 0% | 0.06 > 0.06 m | 0.20 > 0.19 m |

The other thirty, most of them men, were right and are as they were: no skin bare, and nowhere more than about a fifth of a metre of air (but `other_gods`, 33 > 15 cm). Azathoth alone falls short
of the audit, and is named in it: where his rim folds over in a blow he is stopped sixty centimetres short of it on a tenth of its sides. What is left elsewhere is moments: a toe, a weed, a rope's
end for a few frames of one blow.

What it costs: nothing is posed twice. In a fight the body is posed sixty times a second with the simulation, and a picture only lays its bones between two of those. Measured in processor time of
the simulation and of posing together, for each picture, without the rule and with it (2027-01-01, a busy machine: the shares count, not the milliseconds):

| | 30 pictures a second | 60 | 144 |
|---|---|---|---|
| The Outsider | 0.87 > 1.39 ms | 0.42 > 0.47 | 0.20 > 0.12 |
| Yig | 0.62 > 1.10 | 0.29 > 0.30 | 0.20 > 0.13 |
| Cthulhu | 3.85 > 4.38 | 2.05 > 1.74 | 1.35 > 0.67 |
| Shub-Niggurath | 2.49 > 3.30 | 1.05 > 0.95 | 0.79 > 0.55 |
| Azathoth | 1.24 > 1.96 | 0.78 > 0.74 | 0.52 > 0.31 |

So at sixty it is what it was, on a quicker screen less, and on one that shows thirty half a millisecond to a millisecond more. Looking for a way out of a pocket (`press`) cannot be told from the
machine's own unrest. Further off than `SOLID.sees` metres past its reach (further than any arena is broad: a body the picture had taken on stood otherwise when he came up to it), or while a scene holds the world still, the picture takes the body on by itself.

And for the parts that were filled in (2027-01-02, the same measure at 60 pictures a second, the mean of two runs each, the skin as it was and as it is fitted):

| | a picture, before | after |
|---|---|---|
| Yig | 0.59 ms | 0.64 |
| The Haunter of the Dark | 0.46 | 0.57 |
| The Great Ones | 1.42 | 1.42 |
| Azathoth | 0.93 | 1.07 |
| Shub-Niggurath | 1.17 | 1.39 |
| Hastur | 1.10 | 1.33 |
| Cthulhu | 1.97 | 1.89 |

About two tenths of a millisecond at the most. It was up to seven (Azathoth, Cthulhu) until the capsules were laid from plain rows of numbers (`render/models/bodyCapsules.ts` `rowsOf`): written as lists of bones within lists of ends they
were slow to walk through sixty times a second. To load: the shapes of all creatures together are 15.4 MB and not 11.3 (7.8 and not 5.8 packed); the engine reads them in 59 ms and not 35, once, and unpacks each body's as it is
first met, the largest (Cthulhu) in 22 ms and not 20, Shub-Niggurath in 13 and not 6.

Where a body is drawn as its sprite (`?models=off`), or nothing is drawn (the bots' fights of `tools/bands.mjs`, most of the tests), its clips stand in, as a blade finds them there, and go over
into one another in the picture's own time. So the bots' bands measure the rule by the clips, and not by the life laid over them.

## What it did to the fights

Each horror was fought by the three players of docs/REBALANCE.md before and after (`tools/bands.mjs`, 2027-01-01). Over all of them nothing moved: one who never dodges wins 2% and then 7% of the fights, one who is learning 67% and 67%,
one who knows them 99% and 99%. Three fights became too easy, and for one reason: what holds him off is what his blade finds now, where it went through the air before (Yog-Sothoth is struck by 96% of the swings, not 77%; Dagon and Hydra by 88%, not 75%). Their health was
raised by as much as brings the fight back to where it was, and nothing else of them was touched:

| | health | won by one who never dodges: before, solid, solid with this health | by one who is learning |
|---|---|---|---|
| Yog-Sothoth | 5250 to 6825 | 4%, 83%, 8% | 58%, 100%, 62% |
| Father Dagon and Mother Hydra | 1700 to 2040, 3000 to 3600 | 29%, 75%, 25% | 38%, 75%, 50% |
| Cthulhu | 6950 to 8340 | 12%, 42%, 21% | 17%, 33%, 25% |

And what fitting the parts to the skin did (2027-01-02, thirty fights each, the health as above). Of twelve of those whose parts changed most, two have become harder beyond what chance does, and nothing was done about
it here; in the others nothing moved that thirty fights can tell from chance (some fifteen in a hundred either way):

| | won by one who is learning | what is left of it where he loses | won by one who never dodges | blows he lands a fight, learning |
|---|---|---|---|---|
| The Great Ones | 67% > 30% | 9% > 16% | 0% > 0% | 106 > 96 |
| Shub-Niggurath | 57% > 27% | 8% > 14% | 0% > 0% | 143 > 133 |
| Father Dagon and Mother Hydra | 53% > 37% | 28% > 24% | 20% > 3% | 83 > 81 |
| Lilith | 97% > 87% | 14% > 33% | 0% > 0% | 51 > 49 |
| The Haunter of the Dark | 73% > 63% | 15% > 21% | 0% > 0% | 62 > 60 |
| Yog-Sothoth | 70% > 87% | 7% > 3% | 7% > 0% | 96 > 96 |

At the Great Ones he no longer stands in the gown, and at Shub-Niggurath he no longer strikes a ball of air a metre and a half before the cloud: he lands a tenth fewer blows on either. (Cthulhu 20% > 23%, Martin's
Beach 67% > 63%, Tsathoggua 53% > 50%, Azathoth 20% > 20%, the whisperer 77% > 73%, the shoggoth 83% > 87%.)

It is not that he is held or shoved more (`tools/solid.mjs`, the bodies of the table of the skin and two beside). The longest he pressed to be gone and got nowhere went from 75 frames to 28 among Azathoth's parts, 71 to 50
among Cthulhu's, 49 to 26 in the Shunned House, 45 to 16 among Nug's, 35 to 15 among Dagon's, 21 to 16 among Shub-Niggurath's. It grew where there is a body now that was none, the Haunter's wings (0 to 19) and the High
Priest's robe (27 to 50), and with Ghatanothoa (37 to 42). Nowhere is it a second any more. And nothing moves him faster than the 0.40 m a frame that the greatest did before; those by which he is moved more than he
was are the boss Polyp (0.06 to 0.21) and the Unnamable (0.11 to 0.23).

On 2027-01-02, after two testers had set out to be trapped, shoved and let through, the rules above were made fairer ("nobody is trapped or shoved unfairly"). Over the 54 bodies nothing else moved: of
1659 blows that reach one who stands still for forty seconds 1657 still do, and a bot within a part is 2% of a fight, as it was (23% before any part was solid). What did:

| | as it was built | now |
|---|---|---|
| Ghatanothoa turns to one who stands still by him: metres he is driven in 8 s, mean and most | 16.1, 33.7 | 2.8, 4.5 |
| a walking Cthulhu, a minute's fight: the furthest he is carried in 12 frames, the fastest in one | 4.3 m, 0.44 | 2.7 m, 0.26 |
| Hastur's ropes close about him: frames to be out of them at the mashed dodge, mean case and worst | 420 (never), 420 | 34, 71 |
| the horror comes at the host, a companion in its way: how far Hastur got in 30 s, and blows of Yig that reached the host | 2.5 m, 0 | 18.9 m, 11 |
| who stands at a dead body as it goes: the fastest he is moved | 0.40 m a frame | 0.10 |

The three players of the bands, twelve fights each at its standing, before and after: the whisperer's learner won 75% and 67%, the Haunter's 67% and 83%, Martin's Beach's 75% and 58%, Dagon's 42% and 50%
(and who never dodges 42% and 8%), Rhan-Tegoth's 75% and 100%, Hastur's 50% and 75%, Ghatanothoa's 33% and 25%, Yig's 83% and 83%, Cthulhu's 8% and 8%: in every band, and no more than twelve fights tell apart.

## After changing a horror

Its life, its speed and its blows are read as it is played. Its model or its clips made anew want `node tools/creatures/hurt_bake.mjs <id>`, as they always did (a test says so), which fits its parts to the skin as well.
- a part that is thin, or no body at all: see whether it belongs in `LOOSE`. `npx vitest run --mode audit tests/bossSkin.test.ts -t <id>` says what lies bare and what stands out into the air.
- a part given a new name: see whether `isLimb` and `strikesWith` in `src/data/solidTuning.ts` take it for what it is.
- a blow given a new `by`: the parts it names are open to whom it is about to strike.
- a horror added: `node tools/solid.mjs <id>` measures it, and `tests/bossSolid.test.ts` and `tests/bossSolidPose.test.ts` take it up by themselves.
