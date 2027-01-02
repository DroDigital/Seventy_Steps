# What grows where nothing should: the Beyond and the Outer Dark

Asked 2027-01-02: "yes, add strange flora to the Beyond and Outer Dark too", "you can use tripo for them", "you can go over 50 its ok", "for all only 1 retry". **State: all six are planted
(data/plantings/<realm>.ts, render/planting/forms/<realm>.ts), with the seven sculpts among them and what they are built up of.** The Black Wood is planted with the others (docs/FLORA.md).

Each place has one idea out of its tale, and a way of moving that no wind has (data/plantWays.ts, shaders/ways.ts, render/planting/ways.ts):

| Place | The tale's words | What grows | Way | Sculpt (data/stands.ts) |
|---|---|---|---|---|
| The Beyond | "'Carters' of forms both human and non-human... animal and vegetable"; "a vegetable brain of the future on a dark radio-active comet"; "spores of eternal life drifting from world to world" | Plants as tall as a man that look, from far off in the mist, like a crowd standing; low folded crests; pale spores let go upward | `turning`: they turn after one a little late, and bow as he comes near | `leaf_cowl`, `vegetable_brain` |
| The Cloud Summit | "I am falling into the sky!" | High-mountain cushions, snow-lotus, hair, tassels and catkins that stream up; icicles that grow up; rime and petals that fall into the sky (`sheds.up`) | `rising` | `sky_lobelia` |
| The Pale Lattice | The dust that does not fall, the Ring of Hours, "the flame has leaned the other way" (the place's own secrets) | Six-sided leaves, leaves that hang off the bough in the air, one flower in a ring of all its hours (seed, bud, blossom, husk) | `stilled`: bent by one gust that never went, and the other way when one looks again | `prism_foot` |
| The Piping Dark | The Cracked Reed-Bed: "Reeds as tall as a man, cut for flutes, and the cut ends all bleeding the same dark" | Reeds, organ stalks with mouths and finger-holes, horn flowers | `breathed`: they swell as breath goes up them and over the bed | `pipe_reeds` |
| The Gate of Spheres | "Iridescent globes... each a little larger than the one before. Something is being counted" | Strings and heaps of globes, the same from every side; pads on the black water | `counted`: a light goes from globe to globe | none: globes are better in code |
| The Court at the Centre | "the muffled, maddening beating of vile drums"; "shapeless bat-things flopped and fluttered in idiot vortices that ray-streams fanned" | Growth in rings and spirals toward the middle, drum-skins, limp wings; burnt white on the side to the centre; low near the middle, and never before the view of Azathoth's hole | `danced`: it treads to the court's own beat | `bat_flower`, `drum_growth` |

What a form's wind channels mean in each way is told at the top of shaders/ways.ts. No colour near an anomaly's hue (.909, .757, .426). No two realms share a family of plants.


## The direction for whoever plants each (better it where the tale, the place or your pictures say so)

Read first: docs/FLORA.md "Planting a realm" and one planted realm as the worked example (`src/data/plantings/kn_yan.ts`, `render/planting/forms/kn_yan.ts`); `src/data/looks.ts` for the place's own colours; the
place's points of interest (`src/data/poisOuter.ts`, `poisBeyond.ts`) and docs/BOSS_PLACES.md for its arena.

**Laws for all six.**
- They are voids, courts and light: what grows is strange company, not a meadow. Growth stands in composed drifts, rings, files and crowds with bare ground between, and the bare ground is part of the picture. Yet where
  there is growth there is a great deal of it: the author asked for density, and for no realm that looks as if it had been forgotten.
- One idea a place, and one motion. Everything that grows there says it: if a form could stand in another realm, it is the wrong form.
- The gods' arenas, roads, gates, signs, chests and camps stay clear, as in every realm; telegraphs and foes stand out from the growth; it lies down about a fight (the engine does that, also for the ways).
- The sky and what stands in it stay seen: nothing tall on the line between where one comes in and the great thing there. **Azathoth's hole is never hidden** (the author's word).
- A sculpt wears its own texture. It is a statue among the growth: few, at a glade's heart or a road's turn, never two alike side by side at one size. The coded forms take its colours and its wear.
- No light of its own in masses: "too much glow of its own" and "cheap" auras were complaints. What glows is small, and its light moves (the count, the beat).
- Nothing with an eye in it that looks back, pale in the dark. No hue near .909, .757 or .426 (each ± .1 when saturated): in the Beyond that means indigo, slate and bone, not violet; in the Piping Dark bone, straw and
  rust, not lime; in the Lattice lilac stays under .15 of saturation.
- The Cloud Summit has snow: what stands in it has a foot in it, and rime.

**The Beyond: the crowd** (planted 2027-01-02: `data/plantings/beyond.ts`, `render/planting/forms/beyond.ts`). "The Ancient Shapes, on their pedestals", cloaked and cowled; and what has grown about them is cowled
too. From far off in the indigo mist one sees people standing: in files along both sides of the road, the small before and the tall behind, as people stand to see one pass; in companies on every rise, against the light;
close at the foot of every stone; here and there one alone; and now and then a ring of them about one. Near, each is a plant out of the cobra lily's kin: a ribbed stalk, its head a cowl drawn to a peak, black within, the
crown of it set with pale windows, a forked bib under the chin; a third of them in a cloak of dry leaf. All have turned to him, the head first and the foot after it; they bow as he comes near, and now and then one
looks aside to its neighbour and back. Under them the ground is folded as a brain is, in the dales most, and pale threads go from foot to foot (they are one plant). One in forty has old rose in it, by the stand and not by
the head. Forms: `hood` (8 variants), `child`, `husk`, `spathe`, `bract`, `crest`, `mound`, `lobes` (the same underfoot, at half its faces), `nerves`, `scales`, `lap`, `cups`; the sculpts `leaf_cowl` (one among the tall)
and `vegetable_brain` (on its own, per 190). What stands there in company (`works`, below): crescents of seated Shapes on six-sided pedestals, a way between two rows of them to an arch that leads nowhere, standing stones
with their heads together. The land is long low ridges (10 m, 138 m from one to the next; it was 4 and 200).

**The Cloud Summit: what falls upward.** *Planted 2027-01-02: `data/plantings/cloud_summit.ts`, `forms/cloud_summit.ts`, `render/masses/summit.ts`; the land's relief 28 m in 130.* What grows is what grows on the highest mountains, the
strangest plants that are real, and everything fine on it hangs into the sky. Ten forms: `cushion` (rosettes as close as a fleece, in flower here and there: the floor, and the road's kerb), `grass` (tufts drawn up to a wisp), `silver`
(silversword), `lotus` (Saussurea: papery bracts, its hair coming out between them), `catkins` (a dark shrub, a catkin as long as an arm off every twig, upward), `tassel` (a tassel on a stalk that stands as a flame does), `felts`,
`groundsel` (as tall as a cottage, in the felt of its dead leaves, its hair going up), `spikes` (ice point upward, in the lee of rocks), `beard` (climbs). Silver felt, straw gold, cold cream, a little dried rose; dark at the foot. It stands in
drifts with snow between, in runs along both sides of the road, and in a crowd of tassels and catkins about rings that were danced clear, a lotus or two come up in their middle. A tassel lets go of its down, and that falls into the sky.
Its masses, all saying the same thing: **needles and ridges whose tops have come loose** and go up, each block smaller and further from the last; **stairs cut for a greater stride than ours**, whose last steps go on with nothing under them;
the **ribs, keel and bow post of ships of cloud** (the gods of earth "come in their ships of cloud"); cairns by the road whose last stones do not lie on them; fans of ice. What is loose moves, slowly, each by its own time. `sky_lobelia` few.

**The Pale Lattice: one moment.** *Planted 2027-01-02: `data/plantings/pale_lattice.ts`, `forms/pale_lattice.ts`, `render/masses/lattice.ts`; relief 7.5 m in 150.* Time has stopped in the middle of a gust (`combed.to`, one bearing for the
whole place: every plant is bent to it, every pillar fell to it). Eight forms: `moss` (cushions by sixes: the ground's paving, come alive), `combs` (a lichen that stands along the sides of six-sided cells), `grass`, `plates` (branches in angles
of sixty degrees, six-sided leaves of glass and bone), `clock` (a clock of seeds, whole, or the half of it blown and its seeds standing in the air down the wind), `hours` (one plant at twelve hours of its life, all in the same bed:
sprout, bud, half open, open with its dull gold heart, its petals let go and hanging, husk, dust, the dry stalk), `flight` (a sapling as tall as a house, every leaf of it in the air beside it), `lichen` (climbs). Bone, chalk, grey, glass. In a
glade a ring of the hours stands about a bare middle and one clock taller than a man. When he looks away it is bent the other way. Its masses: **cliffs of six-sided columns**, sheer at the one side and stepping down at the other; a **row
of pillars caught as they threw each other down**, the last of them broken and its drums in the air; a **prism that burst** and has not come down; **an arch whose stones have let go of each other**. Nothing of it moves. `prism_foot` few.

**The Piping Dark: what is played.** (Planted 2 January 2027: `data/plantings/piping_dark.ts`, `render/planting/forms/piping_dark.ts`.) The reed-bed, and one thing all of it is: hollow. Reeds of a man's height and half as
much again in beds, each bed of its own length, in ranks as an organ's pipes stand, jointed, holed down the front as if for fingers, and bleeding dark at the cut; bare clinker for channels between the beds; rounds where
they were cut, all stubs, with an organ stalk left in the middle. Horn flowers with dried blood in their throats, every one turned to where the breath comes from (`combed`); gourds holed as an ocarina is; bladders;
rushes; what was cut and let lie, for a mat. The stone grew so too (`companies`; the forms in `render/ownStones.ts`): cliffs of pipes six to seventeen metres high in two ranks with a slit and a lip to each, rows of five to
nine like a shepherd's, each longer than the one before, fallen ones one can look into, and for landmarks bundles of pipes as high as a tower. Ridges for them to stand along (`relief`: 13 m where it was 7).
Motion `breathed`: a slow wave comes over the beds, and each stem swells from its foot up, and pales, as it goes through. Palette: bone, straw, black-brown, dried blood; what swells on the ground is grey, so that nothing is yellow.


**The Gate of Spheres: what is counted** (planted 2027-01-02: `data/plantings/spheres.ts`, `render/planting/forms/spheres.ts`). "A congeries of iridescent globes, yet stupendous in its malign suggestiveness": everything is a
globe, and everything is being counted. Strings of them, each a little larger than the one before, rise out of black water till they bend over under the last; heaps lie like spawn, whorls are laid out as a snail's shell
is, a globe on a stalk holds others in it, and pins, pads and beads close the ground between, which is left bare in great pieces. The light goes up each string a globe at a time, and begins again. Over that the same thing
ten times as large: spirals of black glass sunk in the ground, the least no larger than a fist and the last than a house; rows of tallies, each tally a step higher than the one before; and the light goes through those too,
in the same order and at the same pace (`SURF_FILM` in `shaders/surfaces.ts` reads a globe's place in the count from its tint). The film on all of it is Yog-Sothoth's own (`GLOBE_OIL` in `shaders/globes.ts`), less its violet, which
is an anomaly's. Forms: `string`, `tower`, `sprig`, `whorl`, `heap`, `lens`, `pins`, `tips`, `pads`, `beads`, `pool`. No sculpt. The land rises 8 m, and every hollow in it has black water.

**The Court at the Centre: what dances.** (Planted 2 January 2027: `data/plantings/court_centre.ts`, `render/planting/forms/court_centre.ts`.) All of it is laid about Azathoth (`heart`): the growth in three arms that turn round
him, 27 metres from one to the next (`bands.swirl`), bare slag between; ankle-low where he is, knee-high by a hundred metres, over a man's head beyond that. One thing all of it is: skin over something thin. Wing-plants
with two or three limp wings, torn at the hem; drums with a laced hide and a sagging skin; drums on six straws of legs, that tread; whips that bow over to him with a tassel at the end; rosettes burnt to ash at their
tips, husks, a crust of cinder. What was built is his as well (`companies`): the seats of a round court on rounds about him, one step to six, broken; companies of ribs, five to fifteen metres, that lean to him; drums as
broad as a cart, by threes, some burst. All of it ash-white on the side that looks to him and black behind, so that the land is pale to one who walks away from him and black to one who comes. Nothing stands before the
hole in the sky as one sees it from a road, a gate or the sign (`sight`: nothing of them within 15 degrees of it that is higher than its lower edge). Motion `danced`: to the slow drum, outward from him in rings; the skins shake
when they are struck; some have lost the beat; one clock with the boss's. Palette: soot, char, ash white, a dull red at the edges.


**How to judge.** `node tools/plant_studio.mjs <out> ... "<x>,<z>,<yaw>"` for the land, `--alone <region> <form>` for a form, `/stands=<id>` to see a sculpt there, `--frames 6 --gap 500` for the way (in the stilled land
one must look away: two views in one run, then the first again), and the running game (`tools/plant_shots.mjs`) at the play camera for the last word.

## They are empty, and not for want of plants alone

The author, 2027-01-02, of the six places with one sculpt set in each: "why do all the regions look so empty ?" Measured that day, over each whole tile: what stands on the land (stones, ruins, pillars, trees), to a hectare:

| The Beyond | Cloud Summit | Pale Lattice | Piping Dark | Gate of Spheres | Court | the realms with grounds of their own (least, most) |
|---|---|---|---|---|---|---|
| 62 | 49 | 46 | 68 | 56 | 46 | 74 (the Mountains), 159 (Vermont); the Black Wood 121 |

(Planted and given their masses the same day: the Cloud Summit 83, the Pale Lattice 97.)

Half of what the others have, one thing every fourteen metres, strewn evenly and mostly low, on land that hardly rises (`data/relief.ts`: 3 to 7 m in all but the Cloud Summit). So each is filled in every category, and each by its
own idea; whoever plants a place does this with it:

- **Masses first.** The eye needs three depths: something large and near at one side, a middle ground of forms that overlap, something great behind. From any point of the road at least two masses over four metres stand within
  forty metres, and the land between is broken: ridges, steps, pools, a ravine's lip, drifts. `data/relief.ts` and `data/regions.ts` (`biome`'s density and its table), `data/regionFeatures.ts` (circles, ruins, outcrops, landmarks).
- **Gathered, not strewn.** More of the same pillar every ten metres is a car park. Ruins in groups that were one thing once; files, rings, heaps, a fallen avenue; then bare ground that is meant.
- **How it is laid** (2027-01-02): a planting has `masses` (data/plantings.ts `Mass`): each a plan of pieces about a middle (world/massForms.ts; their sizes data/massKits.ts; their shapes render/masses/), set down whole along the roads, now on the one
  side and now on the other (`road`), then so many to the square kilometre (`per`), each `apart` from the next, where the ground, the posts, the finds and the ways allow (world/masses.ts). After that every nine metres of road is asked
  whether two that stand over four metres are seen near by, and is given them. A piece may hang over another (`of`) and stop nobody. A new mass is a plan, a size and a shape: no engine work.
- **The place's own things**, from its tale and its secrets, not the common stones again: the Beyond's pedestals of the Ancient Shapes and arches that lead nowhere; the Summit's cairns, broken cloud-ships' ribs, the giants' steps; the
  Lattice's prisms in ranks, stones stopped as they fell, hung in the air; the Piping Dark's organ cliffs, hollow stones, flute-bones in drifts; the Spheres' globes by size in arcs, half sunk, and pools; the Court's stepped
  rings broken by the beat, drums, pillars leaning to the middle.
- **How a company is laid** (`data/works.ts`, `world/works.ts`): a planting names its `works`: pieces with their places about a middle, how many to a square kilometre, and how often along a road, on both sides of it and with
  their fronts to it. They are laid before the groves and after everything else, so nothing that stood there moves; one is laid whole enough (`least`) or not at all, and an arch on both its piers or not at all. Their shapes are in
  `render/outerForms.ts`; a place's strewn stones can have them too (`data/propLooks.ts`). `tests/works.test.ts` holds that they stand clear of roads and posts, and that no stretch of a road has fewer than two things over four metres
  within forty.
- **Growth** then, as told above, over, between and about all that.
- **Plus what lives there**: the small lives and the air's own motes, where the place has any.
- Fair still: roads, gates, signs, camps and arenas clear; foes seen; the great thing in the sky seen from the road. What each costs is measured.
- Count again at the end (props to a hectare, and the same views as before): at least what the other realms have.

### Which of the three is for what

Three workers built six places at the same time, and each found its own way to set great things down together. All three stay, for each says something the others cannot; a new place takes the one that fits its idea:

| A planting's | Is | Take it when | Code |
|---|---|---|---|
| `masses` | one thing that was whole once, by a plan of pieces about a middle, some of them hanging over others | the thing is broken, loose or caught as it falls (the Summit, the Lattice) | `world/massForms.ts` (the plans), `data/massKits.ts`, `world/masses.ts`, `render/masses/` |
| `companies` | many of one kind, by a rule: a rank by height, a bow, a heap, a raft; or on rounds about the realm's `heart` | what stands there is an order of like things (the Piping Dark's organ, the Court's seats). It knows of `sight`: nothing of it hides the great thing in the sky | `data/plantings.ts` `Company`, `world/companies.ts`, `render/ownStones.ts` |
| `works` | a picture of different things, each piece with its place, its front to the road | it is a scene: a way between two rows to an arch, a spiral that is counted (the Beyond, the Spheres) | `data/works.ts`, `world/works.ts`, `render/outerForms.ts` |

All three are laid last, before the realm's own groves and sculpts; each piece only where something may be rooted, and never on the way one comes to what an errand is for (`world/groves.ts` `fitWhole`), so that nothing has to
be taken out of one afterwards: a stone less, and another would hang over nothing.

**Built since** (2 January 2027, `companies`): the Piping Dark holds 126 things to a hectare where it held 68, the Court at the Centre 94 where it held 46, most of them three metres high or more and none standing alone.

**And the realms planted already** (the author, the same day: "and all the other regions?"). Their ground is closed; what is thin in some is the middle and the back of the picture. What stands over two metres, to a hectare, before the plantings' own
tall growth: Vermont 97, the Dreamlands 61, Dunwich 60, Miskatonic and Arkham 59, K'n-yan and Providence 48, Yuggoth 47, R'lyeh 42, **Innsmouth 20, Pnakotus 20, the Mountains 10**. Those three stay wide, as their tales have them, but get great shapes
at the edge of sight and lines that lead to them; every realm is judged for its three depths.
