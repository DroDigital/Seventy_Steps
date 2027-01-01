# More small lives, realm by realm (2027-01-01)

Asked: "this session is currently working on a non-hostile fauna update […] so please make sure it integrates well with your work, and consider adding more variation for all the different biomes/regions".

Two sessions, one menagerie. The eight small lives the game had (crow, gull, whippoorwill, bat, rat, moth, cat, firefly) are made into models by the other one, with the engine under them
(docs/FAUNA_MODELS.md once it is in). What is here is added to it: **new kinds, each of its own realm and its own tale**, by the same rules. What shines and floats is in docs/SKIES.md, Part II.

## Laws
- **Of the tale.** Each has its sentence. Where a tale names no beast, one that lives in such a place, and it is said here that it is invented.
- **Harmless and never in the way.** They read the game and write none of it. They keep off roads, doors, signs, camps and the posts of foes, and are gone before a fight begins: they feel it sooner than the player does, which makes them
  worth watching.
- **Seen, not hidden.** The land is overgrown now: what runs on the ground keeps to what is open (roads' edges, shores, lawns, glades, bare ground), and `plantSheet`'s `room` says where that is.
- **Alive, never stiff** (the author's rule of 2026-12-20): weight, a start and a settling in every move, parts that follow late; each of a company in its own time. They look at whoever comes before they go.
- **They tell the realm.** A wrong one is wrong only beside a right one: rabbits hop on the university's lawns as rabbits do, so that one sees in Arkham that they do not.
- **Nothing that could be taken for an enemy or a pickup**: smaller than a foe, no eyes that burn, no glow but where the tale gives one.

## The kinds
| Realm | Kind | From | What it does |
|---|---|---|---|
| **Miskatonic** | **Rabbits** on the lawns, **a red fox** by the walks | *The Colour Out of Space* has both in that country, before it came: "the usual winter prints of red squirrels, white rabbits, and foxes" | Two or three graze, sit up, wash an ear, hop a step; off in a zigzag with the white scut up. The fox trots along a wall, stops, one paw lifted, looks, and is gone round the corner |
| **Arkham** | **The rabbits whose leaps are too long**; **mourning-cloaks grown too great** | "the leaps of that rabbit were longer than either Ammi or his horse liked"; "not as characteristic of the anatomy and habits of squirrels and rabbits and foxes as they ought to be"; "the great, overgrown mourning-cloak butterflies behaved in connexion with these saxifrages" | The same rabbit, its hind legs too long and its back too high, the more so the nearer the well; it goes in leaps of five and six metres that hang in the air a little too long. The butterflies, a hand and a half across, dark with a pale hem, open and shut over the sick flowers all together, as one |
| **Dunwich** | **Bull-frogs** | "the fireflies come out in abnormal profusion to dance to the raucous, creepily insistent rhythms of stridently piping bull-frogs" | They sit at the brooks' and the bog's edge, throats filling; they pipe in time with each other, and **the fireflies' waves of light go to their beat** (data/wonders.ts). Silence spreads from whoever walks up, one plop after another, and comes back behind them |
| **Innsmouth** | **Night-herons** in the marsh, **crabs** on the shore, **fish that leap** in the harbour | "wide salt marshes, desolate and unpeopled"; "the fish are always thick off Innsmouth Harbour when there ain't any anywhere else around"; the herons are of *Fungi from Yuggoth*: "Against a pink sky where the herons hover" | A heron stands on one leg, hunched; strikes; unfolds, and rows away low with a croak. Crabs go sideways into the weed. Far out the water boils where a shoal is driven up |
| **Providence** | **Pigeons** about every tower but one | *The Haunter of the Dark*: "Around other towers and belfries his glass would reveal great flocks of birds, but here they never rested"; "even the pigeons and swallows shunned its smoky eaves" | They roost in rows on ridges and cornices, heads in their feathers, murmuring; a flock goes up from one tower, turns as one and comes down on another. On the black church on Federal Hill there is none, ever; a flock that nears it parts |
| **Vermont** | **White-tailed deer** | *The Whisperer in Darkness*: "Animals shunned them through instinctive hatred" (that there are deer is invented: they are the beast of those woods) | They browse at the wood's edge, ears turning; a head comes up, then all; a stamp; then they bound off, tails up. **When the Mi-Go pass over, or the darkness that goes over the foxfire, they know it first:** every head up, all to one side, and away |
| **The Mountains** | **Penguins** in files on the snow, **seals** asleep by the water | *At the Mountains of Madness*: "myriads of grotesque penguins squawked and flapped their fins; while many fat seals were visible on the water" | They walk in line, lean into the wind, toboggan down a slope, stand with their backs to a squall. They are not afraid of a man and come to look at him. They will not go near the mountains' doors |
| **Pnakotus** | **Kangaroos**, far off; **lizards** on the stones | *The Shadow Out of Time* lends the one its leap ("kangaroo leaps in the grey twilight"), and its old swamps "were constantly alive with snakes, lizards" (that either lives in this desert now is invented: both do) | Shapes on a dune's crest, upright, listening, then away in long even bounds with a shadow under each. A lizard does its push-ups on a warm block and is in a crack |
| **K'n-yan** | **High birds** that nobody can make out | *The Mound*: "the flocks of high-soaring birds, whose nature he could not clearly make out" | Very high under the blue roof they wheel without a stroke, and now and then one sees that they are not birds: the wings are in the wrong place. They never come down |
| **The Dreamlands** | **Magah birds**; **buopoths**; **phosphorescent fish**; **butterflies** | "all the magah birds sang blithely as they flashed their seven colours in the sun"; "quaint lumbering buopoths come shyly out of that wood to drink"; "Some phosphorescent fish" | The magahs sing from the groves and go from tree to tree with a long tail of seven colours. A buopoth, great, soft, slow and shy, comes out of the wood to the water, looks about for a long time, drinks, and goes back in haste when it sees that it is seen. Fish draw slow lit lines under the lake, below the medusae. White butterflies sleep on the flowers and go up in a cloud |
| **R'lyeh** | **Dolphins** that do not come up to breathe; **sea-lice and crabs** in the weed; **fish left by the sea** | *The Temple*: "I watched one of the swimmers closely for two hours, and did not see him alter his submerged condition"; *Dagon*: "putrid with the carcasses of decaying fish" | A ring of dark backs goes round the island, under the surface, always the same way. What is on the slabs scatters from the light; a fish gasps in a pool that is running upward |
| **Yuggoth** | **The gardens' grazers** (invented: the tale gives the Outer Ones gardens of fungi, and says no more) | *Fungi from Yuggoth*, *The Whisperer in Darkness* | Low, blind, plated things the size of a cat, feeding in rows along the beds' edges like sheep nobody watches; touched by light they close, all along the row, one after another |

None in the Outer Dark but what is there (its Shapes, docs/SKIES.md), none on the Stairs of Slumber, none in the Black Wood: that nothing lives there is what one should notice.

## How
1. **Their bodies are made in code** (the fifty sculpts the author allowed were spent): the kit is described below. Where the game has a sculpt that serves, it may be reworked in Blender.
2. **Their motion and their light** come of the small lives' engine (docs/FAUNA_MODELS.md). What it had not is a life in company on a piece of ground: `data/herds.ts` says which beasts, in what company and on what ground;
   `world/herds.ts` finds such ground, away from foes' posts, sites, camps and ways; `render/herdLife.ts` lives it. What grows where they feed is bitten down (`grazedIn`), or nobody would see them in the land as it is overgrown now, and so it
   is at the foot of a house where a cat sits or the rats run.
3. **Their sound**: each a few recordings, never a loop, never the chirping the author had taken out.
4. **Seen in the game**, in three rounds, beside what they stand in (`tools/life_shots.mjs low:<region>:<kind>:<n>`).

### How a company lives
One feeds while another looks about; they stroll a little way, never onto one another, and feed again. Whoever comes within `watch` metres is seen by one of them first: its head goes up, then the others', the farther the later, and they stand so as long as he
is there. One who runs is noticed from farther off, one who stands still from nearer. Within `startle` metres they are off, a beat apart, all one way (of eleven ways that lead off, the one open farthest), each by a path of its own round whatever stands in it. A shot, a
blow or a foe that is up and hunting within thirteen metres does the same: **they know of it before he does**, which makes them worth watching. They come back when he has been gone a while and is out of sight, and never before his eyes.

### How a body is made in code
`tools/fauna/coded.py` is the kit, `tools/fauna/rabbit.py` the example. A body is **clay** first (`tools/creatures/sdf.py`: masses that run into one another, each tied to a bone) with **plates** where it is thin (an ear, a feather, a fin: `leaf`); the two become one fine mesh, which is
brought down to three levels, laid flat in charts along the body's own parts, and **painted texel by texel** by where each lies on the body, which way its coat lies there and how deep in a fold it is. What goes on four feet shares a skeleton and a way of going
(`tools/fauna/fourfoot.py`): a clip is written in what an animal does (where its feet are, how its back is bent, where it looks), and the legs are solved from that, so nothing slides and nothing is stretched. `bake.py <kind> --clay out.png` shows the clay,
`--sheet out.png` the painted body in rows of its clips, without a browser.

## As built
| Kind | How |
|---|---|
| **Rabbits**, Miskatonic | 36 cm with the ears up; sit, graze, sit up, hop, and a run in bounds at 5.6 m/s, zigzagging. One company to a lawn of about 46 m, in three squares of four where there is a lawn by a way |
| **Rabbits**, Arkham | the same beast with its hind legs drawn out, its back too high and one ear longer than the other; its leap is five and a half metres long, 62 centimetres high, and hangs a full second in the air |
