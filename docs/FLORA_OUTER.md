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

**The Beyond: the crowd** (planted 2027-01-02: `data/plantings/beyond.ts`, `render/planting/forms/beyond.ts`). "The Ancient Shapes, on their pedestals", cloaked and cowled; and what has grown about them is cowled
too. From far off in the indigo mist one sees people standing: in files along both sides of the road, the small before and the tall behind, as people stand to see one pass; in companies on every rise, against the light;
close at the foot of every stone; here and there one alone; and now and then a ring of them about one. Near, each is a plant out of the cobra lily's kin: a ribbed stalk, its head a cowl drawn to a peak, black within, the
crown of it set with pale windows, a forked bib under the chin; a third of them in a cloak of dry leaf. All have turned to him, the head first and the foot after it; they bow as he comes near, and now and then one
looks aside to its neighbour and back. Under them the ground is folded as a brain is, in the dales most, and pale threads go from foot to foot (they are one plant). One in forty has old rose in it, by the stand and not by
the head. Forms: `hood` (8 variants), `child`, `husk`, `spathe`, `bract`, `crest`, `mound`, `lobes` (the same underfoot, at half its faces), `nerves`, `scales`, `lap`, `cups`; the sculpts `leaf_cowl` (one among the tall)
and `vegetable_brain` (on its own, per 190). What stands there in company (`works`, below): crescents of seated Shapes on six-sided pedestals, a way between two rows of them to an arch that leads nowhere, standing stones
with their heads together. The land is long low ridges (10 m, 138 m from one to the next; it was 4 and 200).

**The Cloud Summit: what falls upward.** Cushion plants of the highest mountains, the strangest plants that are real: woolly rosettes, snow lotus (Saussurea) wrapped in its own hair, silversword, groundsel in felt;
here their hair, tassels and catkins stream straight up as if they hung from the sky, long as an arm, in slow waves. Icicles stand on stones point upward. Grass in tufts with every blade drawn up to a thread. Rime and
petals let go and fall into the sky (`sheds`, `up` .6). The rings where the gods danced are trodden clear, and the growth stands about them as people stand about a dance. Palette: silver felt, straw gold, cold cream,
a little dried rose, against the snow: dark enough at the foot to be seen on it. Forms: cushion, lotus, silver rosette, streaming catkin (2), tassel on a stalk, drawn grass, upright icicles, felt leaf, seed-plume.

**The Pale Lattice: one moment.** All of it was bent by one gust, and stands so: leaning, its leaves torn off and hanging in the air a hand from the bough, a seed-head with its seeds an arm's length out in a sphere
and not one gone further. Leaves six-sided, or grown in six-sided plates. The flower of all hours: a ring of twelve of one plant round a bare middle, seed, sprout, bud, half open, open, blown, dropping, husk, dust:
each ring tells a clock. Nobody sees it change; he looks away and back, and it leans the other way. Palette: bone, chalk, grey-lilac, glass-blue, one dull gold heart. Forms: plate-shrub, hanging leaves, seed-sphere,
the hours (as variants or forms of their own, set by a ring glade), six-sided moss, comb-like lichen on the cells' edges, bent stalk. It is the brightest place: keep the growth's shadow side dark enough to read.

**The Piping Dark: what is played.** The reed-bed. Reeds taller than a man in beds with channels between, in ranks by length like the pipes of an organ; holes down them as if for fingers; the cut ones bleed dark at the
end. Organ stalks with a slit mouth and a lip; horn flowers that turn to where the breath comes from; low ocarina gourds with holes; bladder-weed that fills and empties. The breath comes over the beds in a slow wave
and they swell as it goes up them. Palette: bone, straw, black-brown, dried blood at the cuts and in the horns' throats. Forms: reed (3 lengths), cut reed, organ pipe cluster, horn flower, gourd, bladders, rush mat,
fallen pipes. Sound: the place's own piping is there already; do not add to it.

**The Gate of Spheres: what is counted** (planted 2027-01-02: `data/plantings/spheres.ts`, `render/planting/forms/spheres.ts`). "A congeries of iridescent globes, yet stupendous in its malign suggestiveness": everything is a
globe, and everything is being counted. Strings of them, each a little larger than the one before, rise out of black water till they bend over under the last; heaps lie like spawn, whorls are laid out as a snail's shell
is, a globe on a stalk holds others in it, and pins, pads and beads close the ground between, which is left bare in great pieces. The light goes up each string a globe at a time, and begins again. Over that the same thing
ten times as large: spirals of black glass sunk in the ground, the least no larger than a fist and the last than a house; rows of tallies, each tally a step higher than the one before; and the light goes through those too,
in the same order and at the same pace (`SURF_FILM` in `shaders/surfaces.ts` reads a globe's place in the count from its tint). The film on all of it is Yog-Sothoth's own (`GLOBE_OIL` in `shaders/globes.ts`), less its violet, which
is an anomaly's. Forms: `string`, `tower`, `sprig`, `whorl`, `heap`, `lens`, `pins`, `tips`, `pads`, `beads`, `pool`. No sculpt. The land rises 8 m, and every hollow in it has black water.

**The Court at the Centre: what dances.** The growth stands in rings and spiral arms about the middle as if it had been swept round, sparse and ankle-low within the court, denser and taller the further out, never taller
than a man's waist on any line to the hole. Burnt white on the side that faces the middle and black behind. Limp black wings on stalks that flop, drum-skins stretched over hollow roots, a thin-legged thing that treads
from foot to foot, whips with a tassel, ash-rosettes. All of it treads to the slow drum, outward from the middle in rings, and some have lost the beat. When the dreamer's dance is stopped, they stop (one clock with the
court). Palette: soot, char, ash white, dull red at the edges only. Forms: wing-plant, drum cap (3 sizes), treader, whip, ash rosette, cinder moss, curled husk.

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
- **How a company is laid** (`data/works.ts`, `world/groves.ts` `compose`): a planting names its `works`: pieces with their places about a middle, how many to a square kilometre, and how often along a road, on both sides of it and with
  their fronts to it. They are laid before the groves and after everything else, so nothing that stood there moves; one is laid whole enough (`least`) or not at all, and an arch on both its piers or not at all. Their shapes are in
  `render/outerForms.ts`; a place's strewn stones can have them too (`data/propLooks.ts`). `tests/works.test.ts` holds that they stand clear of roads and posts, and that no stretch of a road has fewer than two things over four metres
  within forty.
- **Growth** then, as told above, over, between and about all that.
- **Plus what lives there**: the small lives and the air's own motes, where the place has any.
- Fair still: roads, gates, signs, camps and arenas clear; foes seen; the great thing in the sky seen from the road. What each costs is measured.
- Count again at the end (props to a hectare, and the same views as before): at least what the other realms have.

**And the realms planted already** (the author, the same day: "and all the other regions?"). Their ground is closed; what is thin in some is the middle and the back of the picture. What stands over two metres, to a hectare, before the plantings' own
tall growth: Vermont 97, the Dreamlands 61, Dunwich 60, Miskatonic and Arkham 59, K'n-yan and Providence 48, Yuggoth 47, R'lyeh 42, **Innsmouth 20, Pnakotus 20, the Mountains 10**. Those three stay wide, as their tales have them, but get great shapes
at the edge of sight and lines that lead to them; every realm is judged for its three depths.
