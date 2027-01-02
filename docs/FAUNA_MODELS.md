# The small lives' models (2026-12-31)

Asked for: "Replace the still currently 2D sprites of non-hostile, occasional creatures flying (e.g., Shantaks and Nightgaunts, etc.) with their already
existing 3D models. Utilize Tripo to replace all other fauna (e.g., birds and bats). Additionally, address the floating issue of the new 3D cats, ensuring they
are properly seated on props rather than suspended in the air."

Three things, then: what crosses the sky, what lives low, and what everything sits on.

What each realm has of its own besides (rabbits, deer, penguins, buopoths and the rest, 2027-01-01), made in code and living by the same engine: docs/FAUNA_REALMS.md.

## What crosses the sky

`SKY_VISITORS` (`src/data/fauna.ts`) names the great winged things of a realm by their place in the roster. Each is drawn in the body it is fought in
(`public/creatures/models`), with that body's own `fly`: `src/render/models/flownBodies.ts` lends the bodies (`lentBodies.ts`), `src/render/skyCourse.ts` says
where each is. None goes in a straight line any more: it swings to either side and up and down (`wander`), looks where it goes, leans into its turns and
comes out of one side of the dark into the other. `grown` is how much larger than in a fight it is drawn, as it is far off; `night` how much more of the night's
light it takes (`src/render/nightRead.ts`), because no lantern reaches it. A flock is of small lives.

## What lives low

| Critter | Bodies (`public/creatures/life/<body>.s7m`) | What it does |
|---|---|---|
| crow, gull, whippoorwill | `<id>_perch`, `<id>_fly` | sits (looks about, preens, shakes itself out, shifts its weight), calls, springs off, and is on the wing: `rise`, `flap`, `glide` |
| bat | `bat`, `bat_hang` | flaps; asleep in a room it hangs by its feet in its wings |
| moth | `moth` | flaps |
| rat | `rat` | sits with its nose at work, gets up on its haunches, trots, bounds |
| cat | `cat` | sits, stands, lies, washes, gets up, lets itself down, walks, runs, leaps; five coats |

The firefly stays a point of light: at the game's resolution it is one. The old sprites are kept for `?models=off` and for a body that could not be read.

- **Which body and how large:** `src/data/lifeModels.ts`. **How it lives:** `src/render/critterLife.ts` (as before; what goes on legs goes where it faces, and never
  through a wall: `src/world/wayClear.ts`). **Which clip:** `src/render/models/lifeActs.ts`, played by `clipPlay.ts`. **Its head** goes after whoever comes near
  (`lifeGaze.ts`). **Drawn:** `lifeBodies.ts`, through the creatures' own batches.
- **From the perch to the wing.** A bird has two bodies, as folded feathers cannot be unfolded. The first crouches and springs for 14 frames, its wings coming away
  from its back; the second takes over at the height the first's breast has come to, on its first stroke.
- **The cat's coats.** "Cats large and small, black, grey, striped, yellow, and white." The striped one is Tripo's picture as it came. The other four are that picture
  with the fur's colour turned and every hair, stripe and shadow kept (`lifeCoats.ts`); collar, nose and eyes are not touched. The eyes give back a little light.
- **Eyes in the dark** (`models/lifeShine.ts`): a cat's, a rat's and a whippoorwill's shine, as those of the shapes they replace did. They are lights of the one kind with the
  creatures' (docs/EYES.md, `render/eyeLights.ts`): they throw the lantern back as the head turns to it, come through the mist, and blink; `own` (`data/lifeModels.ts`) is the
  little the night alone shows. They hang on the model's anchors `eyeL` and `eyeR`, which the bakers set; Tripo's picture of the eye is not touched.
- **Room** (`data/fauna.ts` `ROOM`, `render/perches.ts`): several on one thing each take the nearest seat that leaves the others theirs, and one that finds none is not there.
- **The dead tree's whippoorwills** (`world/birdTree.ts`) lie as the bough under them climbs: across a bough that is near level, along a steep one, head up.
- **The scenes' own.** The cats about the brazier in Ulthar, Saturn's on their stair and Dunwich's whippoorwills were fixed shapes. They live now
  (`src/world/sceneLives.ts`), keeping their places. So do those in rooms (`src/render/roomLives.ts`): Ulthar's lane, the Whateleys' upstairs, the bats of the
  churchyard's vaults. The clan that comes when the old general calls has the cat's body too (`src/render/models/clanBodies.ts`).

## What they sit on

**Why the cats hung in the air.** A set piece is drawn up to 15 cm under its plan, by a share of its own height (`propDrop`), so that its foot is in the ground.
A cat was put at the height the plan of a wall or a pillar gave, which is not where that wall is drawn; a ruin's broken top was taken as level at its highest
stone; and one cat in two of those about a house was put on a ridge no wider than its paw.

**Now** (`src/render/beds.ts`) whatever sits on a prop is set down on the triangles that prop is drawn with (`src/render/perches.ts`). A cat wants level room under
all four feet: it moves along the wall to it, turns the way the wall runs, and leans with a slope. Where nothing would bear it, it is left out. A cat startled on
a wall leaps to the ground beside it, and one on a roof with no way down stays. Some of the cats that sat on houses now sit in the street at their feet.

The same fault was in what scenes stand on one another (bowls on altars, books on tables, lamps on crates): `src/world/seats.ts`, `standOn`, and `tests/sceneSeats.test.ts`.

## How a body is made

1. Tripo Studio, `hd` family, v3.5, textured, no PBR; exported as GLB. Task, model and hash: `tools/fauna/sources.json`. The GLB goes in `tools/fauna/build/` (not in
   the repository), and beside it `<name>.plain.glb`, the same model with its mesh uncompressed.
2. `cd tools/fauna && python3 -I bake.py <name> [--quick] [--sheet out.png]` (numpy, scipy, pillow, fast_simplification: the horse's own set, `tools/mounts`). It squares the sculpt, brings two
   million triangles down to three levels, lays the weights on the joints, solves the clips and writes the `.s7m`. `--quick` redoes only skeleton and clips; `--sheet` draws
   moments of the clips to look at.
3. `cat_kind.py` (`cat_body.py`, `cat_clips.py`, on the old general's rig), `rat.py`, `fliers.py`, `perchers.py`, `roost.py` each hold one kind; `small.py` what they share.
4. `npx vitest run tests/smallLives.test.ts`, and `node tools/life_shots.mjs` in the game (`docs/TOOLS.md`).

The colours are Tripo's own: made smaller, and nothing painted over. Set right by hand in the mesh: whiskers thick as straws laid back (cat, rat), heads that looked aside
turned to the front (gull, whippoorwill), the rat's forepaws set side by side.

## The prompts

Nine sculpts were made for this, on the author's credits. The cat is the first take of the old general (2026-12-24), which had lain unused; the hanging bat is the flying
one's sculpt with its wings wound about it.

### `crow_fly`

> A rigging reference model of one American crow in level gliding flight, like a museum scientific model, perfectly left-right symmetric. Beak, head,
> neck, body and tail all lie on one single straight horizontal line, the beak pointing straight ahead. Both wings are fully opened and stretched
> straight out to the two sides, flat and level like the wings of an aeroplane, wingspan twice the length of the body, broad wings with the separate
> finger-like primary feathers showing at the wing tips and rows of coverts and secondaries clearly drawn. Tail feathers closed into a short wedge
> straight behind. Legs folded back and tucked flat against the belly, toes closed. Black plumage with a dull blue-violet sheen, brownish and worn at
> the feather edges, stout black beak closed, small dark brown eyes. Realistic wild bird of true proportions, 1920s New England, grim naturalist
> painting. No base.
>
> Not wanted: wings folded, wings raised, wings bent down, standing, perched, legs hanging down, head turned, open beak, curved body, stand, pole,
> branch, base, pedestal, glowing eyes, red eyes, cartoon, cute, toy, fantasy, armour, two birds, extra wings, extra legs, eagle, raven beard

### `crow_perch`

> One American crow standing at rest on its own two feet on level ground, like a museum scientific model, left-right symmetric. The body leans forward
> at forty degrees, the head is up and looks straight ahead in the same direction as the chest. Both wings are folded closed and lie tight against its
> sides, the long wing tips crossing over the root of the tail, the closed tail pointing straight back and a little down. Two thin black scaled legs
> side by side, straight and clearly separate, each foot flat with three toes forward and one back. Black plumage with a dull blue-violet sheen,
> brownish and worn at the feather edges, shaggy feathers at the throat and thighs, stout black beak closed, small dark brown eyes. Realistic wild bird
> of true proportions, 1920s New England, grim naturalist painting. No base.
>
> Not wanted: wings open, wings spread, flying, head turned, looking sideways, open beak, legs crossed, one leg, stand, branch, rock, base, pedestal,
> glowing eyes, red eyes, cartoon, cute, toy, fantasy, armour, two birds, extra wings, extra legs, eagle

### `bat`

> A rigging reference model of one little brown bat in level flight, like a museum scientific model, perfectly left-right symmetric. Nose, head, body
> and tail lie on one single straight horizontal line, the nose pointing straight ahead. Both wings are fully opened and stretched straight out to the
> two sides, flat and level, wingspan three times the length of the body. Each wing is one thin unbroken dark leathery membrane stretched between a
> slender forearm, a small hooked thumb and four long thin finger bones that show through the skin as ridges, its trailing edge scalloped between the
> finger tips and joined to the ankle. A small tail membrane between the two short hind legs, which point straight back. Small plump body covered in
> dense glossy brown fur, paler on the belly, short blunt muzzle, small black eyes, rounded dark ears, mouth closed. Realistic wild animal of true
> proportions, grim naturalist painting. No base.
>
> Not wanted: wings folded, wings raised, hanging upside down, standing, holes in wings, torn wings, feathers, head turned, open mouth, fangs, vampire,
> demon, horns, glowing eyes, red eyes, giant ears, stand, pole, base, pedestal, cartoon, cute, toy, fantasy, two bats, extra wings, extra legs, thick
> wings

### `gull_fly`

> A rigging reference model of one American herring gull in level gliding flight, like a museum scientific model, perfectly left-right symmetric. Beak,
> head, neck, body and tail all lie on one single straight horizontal line, the beak pointing straight ahead. Both wings are fully opened and stretched
> straight out to the two sides, flat and level like the wings of an aeroplane, long narrow pointed wings, wingspan two and a half times the length of
> the body, rows of coverts, secondaries and long primary feathers clearly drawn. Tail feathers slightly spread in a short fan straight behind. Legs
> folded back and tucked flat against the belly, toes closed. Weathered dirty white head, belly and tail, slate grey back and upper wings, black wing
> tips with small white spots, stout dull yellow beak closed, small pale eyes. A gaunt gull of a decaying New England fishing port, realistic wild bird
> of true proportions, grim naturalist painting. No base.
>
> Not wanted: wings folded, wings raised, wings bent down, standing, perched, legs hanging down, head turned, open beak, curved body, stand, pole, base,
> pedestal, glowing eyes, red eyes, cartoon, cute, toy, fantasy, armour, two birds, extra wings, extra legs, eagle, pelican, dove

### `gull_perch`

> One American herring gull standing at rest on its own two feet on level ground, like a museum scientific model, left-right symmetric. The body is
> nearly level, the breast full, the neck short, the head up and looking straight ahead in the same direction as the chest. Both wings are folded closed
> and lie tight against its sides, the long black wing tips crossing over the tail. The closed tail points straight back. Two thin dull pink legs side
> by side, straight and clearly separate, each webbed foot flat on the ground. Weathered dirty white head, breast and tail, slate grey back and wings,
> black wing tips with small white spots, stout dull yellow beak closed, small pale eyes. A gaunt gull of a decaying New England fishing port, realistic
> wild bird of true proportions, grim naturalist painting. No base.
>
> Not wanted: wings open, wings spread, flying, head turned, looking sideways, open beak, legs crossed, one leg, stand, rock, post, base, pedestal,
> glowing eyes, red eyes, cartoon, cute, toy, fantasy, armour, two birds, extra wings, extra legs, pelican, dove, duck

### `whippoorwill_fly`

> A rigging reference model of one eastern whip-poor-will, a nightjar, in level gliding flight, like a museum scientific model, perfectly left-right
> symmetric. Beak, head, body and tail all lie on one single straight horizontal line, the tiny beak pointing straight ahead. Both wings are fully
> opened and stretched straight out to the two sides, flat and level, rounded wings, wingspan twice the length of the body, coverts, secondaries and
> primary feathers clearly drawn. Long rounded tail, slightly spread, straight behind. Legs tucked flat and hidden against the belly. Large flat broad
> head, very small beak with stiff bristles beside it, large dark eyes. Plumage mottled like dead leaves and bark in grey, brown, buff and black, fine
> dark streaks, a narrow pale collar at the throat, buff corners on the tail. Realistic wild night bird of true proportions, grim naturalist painting.
> No base.
>
> Not wanted: wings folded, wings raised, wings bent down, standing, perched, legs hanging down, head turned, open beak, long beak, curved body, stand,
> branch, base, pedestal, glowing eyes, red eyes, cartoon, cute, toy, fantasy, armour, two birds, extra wings, extra legs, owl, hawk, ear tufts

### `whippoorwill_perch`

> One eastern whip-poor-will, a nightjar, sitting at rest low on level ground, like a museum scientific model, left-right symmetric. Its belly rests
> close to the ground, the body long and nearly level, breast full, the large flat broad head held up a little and looking straight ahead in the same
> direction as the chest. Both wings are folded closed and lie tight against its sides, reaching almost to the end of the long rounded closed tail,
> which points straight back. Two very short small feet just showing under the breast. Very small beak with stiff bristles beside it, large dark eyes
> open. Plumage mottled like dead leaves and bark in grey, brown, buff and black, fine dark streaks, a narrow pale collar at the throat. Realistic wild
> night bird of true proportions, grim naturalist painting. No base.
>
> Not wanted: wings open, wings spread, flying, head turned, looking sideways, open beak, long beak, long legs, stand, branch, rock, leaves, base,
> pedestal, glowing eyes, red eyes, cartoon, cute, toy, fantasy, armour, two birds, extra wings, extra legs, owl, hawk, ear tufts

### `rat`

> A rigging reference model of one lean brown rat standing on all four feet on level ground, like a museum scientific model, perfectly left-right
> symmetric. Nose, head, spine and rump lie on one single straight line, the nose pointing straight ahead in the same direction as the front feet. Body
> long and low, belly clear of the ground, back gently arched, front feet side by side under the chest, hind feet side by side under the hips, all four
> legs clearly separate. One long naked scaly tail, unbroken, joined to the body, stretched straight back behind the rump just above the ground, as long
> as the body. Coarse grey-brown fur, greasy and worn, paler belly, thin rounded naked ears, pointed muzzle, small black eyes, fine whiskers, mouth
> closed. Realistic wild wharf rat of true proportions, grim naturalist painting. No base.
>
> Not wanted: head turned, standing upright on hind legs, sitting, curled body, curved tail, broken tail, separate pieces, open mouth, big teeth,
> glowing eyes, red eyes, collar, clothes, mouse, squirrel, hamster, cartoon, cute, toy, fantasy, monster, base, pedestal, two rats, extra legs

### `moth`

> A rigging reference model of one large drab night moth with its wings fully opened, like a pinned museum specimen, perfectly left-right symmetric,
> flat and level. Head, thorax and abdomen lie on one single straight horizontal line, the head pointing straight ahead. Two broad fore wings and two
> smaller rounded hind wings stretched out flat to the two sides, thin, each fore wing overlapping its hind wing a little. Thick furry thorax, short
> plump furry abdomen pointing straight back, two short feathered antennae pointing forward and outward, legs tucked under the body. Dusty wings of pale
> ash grey and brown with dark wavy bands like bark, small dull eye spots, paler hind wings, worn edges. Realistic New England night moth, grim
> naturalist painting. No base, no pin.
>
> Not wanted: butterfly, bright colours, wings folded, wings raised, wings closed, standing, long legs, hanging legs, glowing, cartoon, cute, toy,
> fantasy, pin, frame, base, pedestal, two moths, extra wings, thick wings, holes in wings

