# What grows where nothing should: the Beyond and the Outer Dark

Asked 2027-01-02: "yes, add strange flora to the Beyond and Outer Dark too", "you can use tripo for them", "you can go over 50 its ok", "for all only 1 retry". **State: the engine's ways and the seven sculpts are in;
the six plantings (data/plantings/<realm>.ts, render/planting/forms/<realm>.ts) are still to be made.** The Black Wood is planted with the others (docs/FLORA.md).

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

Next: look at the seven sculpts in the studio and in the land; write the six plantings and families and register them (data/plantings.ts, render/planting/family.ts); take the cover that is strewn there now away; three rounds
of pictures each; a critic who did not plant them; tests (plantings, plantForms, the demo's leak check, one for the ways); the numbers of it in DECISIONS.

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

**The Beyond: the crowd.** From far off in the indigo mist one sees people standing, singly, in twos and in files along the road, at the height and with the shoulders of people. Near, each is a plant: a hood of one
folded leaf on a stalk, a spathe with the dark inside it, a tall bract with a seam down it, a dry one fallen in on itself, a child's height among them. They all face him; they turned while he looked at the road. He
walks through them and they bow. On the ground between: brain-crests and folded lobes in low patches, and threads like nerves that run from foot to foot and join them (they are one plant). Pale spores rise from the
hoods, few (`sheds` with `up` .25). Palette: slate blue, lead, bone, one in forty with a lining of old rose. Forms: hood (3 or more variants), spathe, bract, husk, child, crest, lobes, nerve-thread, spore-cup.
Drifts that are crowds: denser toward the gates, a file on both sides of the road, one alone where nobody would stand.

**The Cloud Summit: what falls upward.** Cushion plants of the highest mountains, the strangest plants that are real: woolly rosettes, snow lotus (Saussurea) wrapped in its own hair, silversword, groundsel in felt;
here their hair, tassels and catkins stream straight up as if they hung from the sky, long as an arm, in slow waves. Icicles stand on stones point upward. Grass in tufts with every blade drawn up to a thread. Rime and
petals let go and fall into the sky (`sheds`, `up` .6). The rings where the gods danced are trodden clear, and the growth stands about them as people stand about a dance. Palette: silver felt, straw gold, cold cream,
a little dried rose, against the snow: dark enough at the foot to be seen on it. Forms: cushion, lotus, silver rosette, streaming catkin (2), tassel on a stalk, drawn grass, upright icicles, felt leaf, seed-plume.

**The Pale Lattice: one moment.** All of it was bent by one gust, and stands so: leaning, its leaves torn off and hanging in the air a hand from the bough, a seed-head with its seeds an arm's length out in a sphere
and not one gone further. Leaves six-sided, or grown in six-sided plates. The flower of all hours: a ring of twelve of one plant round a bare middle, seed, sprout, bud, half open, open, blown, dropping, husk, dust:
each ring tells a clock. Nobody sees it change; he looks away and back, and it leans the other way. Palette: bone, chalk, grey-lilac, glass-blue, one dull gold heart. Forms: plate-shrub, hanging leaves, seed-sphere,
the hours (as variants or forms of their own, set by a ring glade), six-sided moss, comb-like lichen on the cells' edges, bent stalk. It is the brightest place: keep the growth's shadow side dark enough to read.

**The Piping Dark: what is played.** (Planted 2 January 2027: `data/plantings/piping_dark.ts`, `render/planting/forms/piping_dark.ts`.) The reed-bed, and one thing all of it is: hollow. Reeds of a man's height and half as
much again in beds, each bed of its own length, in ranks as an organ's pipes stand, jointed, holed down the front as if for fingers, and bleeding dark at the cut; bare clinker for channels between the beds; rounds where
they were cut, all stubs, with an organ stalk left in the middle. Horn flowers with dried blood in their throats, every one turned to where the breath comes from (`combed`); gourds holed as an ocarina is; bladders;
rushes; what was cut and let lie, for a mat. The stone grew so too (`companies`; the forms in `render/ownStones.ts`): cliffs of pipes six to seventeen metres high in two ranks with a slit and a lip to each, rows of five to
nine like a shepherd's, each longer than the one before, fallen ones one can look into, and for landmarks bundles of pipes as high as a tower. Ridges for them to stand along (`relief`: 13 m where it was 7).
Motion `breathed`: a slow wave comes over the beds, and each stem swells from its foot up, and pales, as it goes through. Palette: bone, straw, black-brown, dried blood; what swells on the ground is grey, so that nothing is yellow.


**The Gate of Spheres: what is counted.** Everything is globes, and there is no up in it: strings of globes, each a little larger than the one before, that rise out of the black water and bend over; heaps of globes like
spawn; a globe on a stalk that holds smaller ones in it; flat round pads on the water with a bead of water on each. Oil colours on black glass, pearl and teal, drawn from the realm's own globes (find how they are
shaded: no second way of it). The light runs up a string, one globe at a time, and starts again. Strings stand in arcs of growing size round the gates. Palette: black, teal, pearl, a film of rose and gold under .2 of
saturation. Forms: string (3 lengths; a globe's place in it goes into the bough's phase, 0..1), heap, cluster, lensed globe, pad, bead-moss, single great globe half sunk.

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

Half of what the others have, one thing every fourteen metres, strewn evenly and mostly low, on land that hardly rises (`data/relief.ts`: 3 to 7 m in all but the Cloud Summit). So each is filled in every category, and each by its
own idea; whoever plants a place does this with it:

- **Masses first.** The eye needs three depths: something large and near at one side, a middle ground of forms that overlap, something great behind. From any point of the road at least two masses over four metres stand within
  forty metres, and the land between is broken: ridges, steps, pools, a ravine's lip, drifts. `data/relief.ts` and `data/regions.ts` (`biome`'s density and its table), `data/regionFeatures.ts` (circles, ruins, outcrops, landmarks).
- **Gathered, not strewn.** More of the same pillar every ten metres is a car park. Ruins in groups that were one thing once; files, rings, heaps, a fallen avenue; then bare ground that is meant.
- **The place's own things**, from its tale and its secrets, not the common stones again: the Beyond's pedestals of the Ancient Shapes and arches that lead nowhere; the Summit's cairns, broken cloud-ships' ribs, the giants' steps; the
  Lattice's prisms in ranks, stones stopped as they fell, hung in the air; the Piping Dark's organ cliffs, hollow stones, flute-bones in drifts; the Spheres' globes by size in arcs, half sunk, and pools; the Court's stepped
  rings broken by the beat, drums, pillars leaning to the middle.
- **Growth** then, as told above, over, between and about all that.
- **Plus what lives there**: the small lives and the air's own motes, where the place has any.
- Fair still: roads, gates, signs, camps and arenas clear; foes seen; the great thing in the sky seen from the road. What each costs is measured.
- Count again at the end (props to a hectare, and the same views as before): at least what the other realms have.

**Built since** (2 January 2027, `companies`): the Piping Dark holds 126 things to a hectare where it held 68, the Court at the Centre 94 where it held 46, most of them three metres high or more and none standing alone.

**And the realms planted already** (the author, the same day: "and all the other regions?"). Their ground is closed; what is thin in some is the middle and the back of the picture. What stands over two metres, to a hectare, before the plantings' own
tall growth: Vermont 97, the Dreamlands 61, Dunwich 60, Miskatonic and Arkham 59, K'n-yan and Providence 48, Yuggoth 47, R'lyeh 42, **Innsmouth 20, Pnakotus 20, the Mountains 10**. Those three stay wide, as their tales have them, but get great shapes
at the edge of sight and lines that lead to them; every realm is judged for its three depths.
