# The reanimated corpse

Phase 3 (docs/CREATURE_MODELS.md §15), by §12's method: its sheet, its block-out, its model and rig, its clips, the passes in the
game, its proof. The first of the upright plantigrade bipeds; what it shares with the Exham troglodyte and the cultist is the kit in
`tools/creatures/biped.py`, `biped_gait.py` and `biped_clay.py` ("The biped kit", below). Its own files are
`tools/creatures/creatures/reanimated_corpse*.py`.

It was made twice. The first body was made to its painted frames: a burly labourer standing square, grey with a pink cast (passes
1 to 4 below). The author then ruled (2026-12-03) that the tale outweighs the sprite every time, and that only the tale's words bind
the body: not the painted frames, nor the game's own field note, which is rewritten to match the model. The body was chosen again
from the tale alone and remade (passes 5 on).

## The tale, the sprite and the model

**The body it is made from: Dr Allan Halsey's** ("II. The Plague-Daemon"): the dean of the medical school, brought back by West
three days dead ("Damn it, it wasn't quite fresh enough!"), the thing that killed fourteen in Arkham in one night, was stopped by a
bullet, and "beat its head against the walls of a padded cell for sixteen years" at Sefton; and, as this sheet reads Part VI, the
Sefton thing the tomb-legions freed, the "mad-eyed monstrosity" that "seized on Herbert West". Its blows are this body's: it
"clawed to death" the cemetery's watchman (II: the claw), beat its head against the walls (II: the batter's second blow), seized
West before "they all sprang at him and tore him to pieces" (VI: the seize), and came with the horde that was "removing the stones
quietly, one by one, from the centuried wall" (VI: the stone). The scream is the moveset's, from Parts I and IV. The other bodies of
the tale are not it: the young workman of I (the first body's build), IV's fresh specimen that breathes, V's headless trunk, VI's
"repellent hulk whose bluish face seemed half eaten away". Nothing of III's description is modelled.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its skin | "it was white" (half seen in the dark, II) | grey with a pink cast, blotched | a dead white, cold grey in its hollows and under what faces down: the palest of its realm's colours at night |
| its shape | "like a malformed ape or anthropomorphic fiend" (II) | a burly man standing square and upright | stooped from the hips, the back hunched into a hump that rises to its left, the head thrust forward from between hunched shoulders and turned up to look, the knees bent and bowed out, the long arms hanging before it to the knees, the fingers hooked |
| a man | "For it had been a man." (II) | a man | a man's limbs and a man's face: nothing of an ape's face, no fangs, no hair on the body (a heavy brow ridge was tried and taken out: it read as an ape's) |
| its face | "the mocking, unbelievable resemblance to a learned and self-sacrificing martyr", seen once "the monster's face was cleaned" (II) | a grey face, dark sockets, a slack slit of a mouth | an old scholar's long, gaunt face, a high brow and hollow cheeks under the cheekbones, thinning hair; fouled: blood about the mouth and down the chin |
| its eyes | "the nauseous eyes" (II); "a sort of mad-eyed monstrosity" (VI) | dark sockets | staring, the whites yellowed and showing all round a small dark iris, reddened at the rims, in sunken bruised sockets |
| its mouth | "the carnivorous thing that gnawed and pawed at Sefton bars" (VI); "sometimes it had been hungry" (II); "voiceless" (II) | slack, opening in the attack | thin lips drawn back from yellowed teeth; at rest it gnaws on nothing; it never mouths a word |
| its brow | "it beat its head against the walls of a padded cell for sixteen years" (II) | | bruised across and split; its head is what the batter's second blow drives in |
| its hands | "a watchman having been clawed to death" (II); "pawed at Sefton bars" (VI); "a scratching at a shuttered window" (II) | dark-fingered, thrust out | long-fingered and hooked, the blood dried dark on them to the wrists, the nails black, spattered up the forearms; at rest the right paws and scratches at the air |
| its wound | "stopped by a bullet, though not a fatal one ... They dressed its wound" (II) | | a dressing about the left upper arm, where the torn sleeve bares it, dark at its middle |
| its blood | "strewed red death in its wake"; "It had not left behind quite all that it had attacked" (II) | a long rust stain down the smock's front | that stain is its victims' blood, dried, about a tear that bares its white chest; and on its hands, its mouth, its chin |
| what it wears | nothing said (the "strange garments" found in West's room were burnt, II) | a loose grey smock with short sleeves, torn down its front; dark baggy trousers; bare feet | the frames' smock (an asylum's, for its sixteen years at Sefton), trousers and bare feet, in their measured colours; the feet dirty with where it has gone |
| how it moves | "the voiceless, sadistic monster that crept abroad"; "the voiceless simianism, and the daemoniac savagery"; "the terrific leap from the second story to the lawn" (II) | stands square; its attack thrusts both hands out | it creeps low on bent legs with a rolling gait, its long arms swung from the shoulders; it runs low and bounding, the arms flung forward; it rears up out of its stoop to strike, and its blows are savage |
| at rest | "the carnivorous thing that gnawed and pawed at Sefton bars" (VI) | stands square | never still and never at rest as a man is: it rocks on its bent legs from one foot to the other, its stare thrown about in jerks and held, its jaw gnaws, its right hand paws, and now and then it starts, the head flung up and the shoulders hunched |
| its voice | "voiceless" (II); "a horde of silent toiling things" (VI) | | silent but for its scream, the moveset's |
| the frames' raw band at the neck | nothing said | a raw red band round the neck's root | left out: on this body it reads as a head sewn on, which is V's |
| its field note | (the game's words, which the tale outranks) "It strikes without feeling and rots without minding." | | no rot: the tale gives this body none. The note is rewritten to the model (below) |

**Its field note**, rewritten (`src/data/bestiaryNotes.ts`, and in German, French and Spanish in
`src/data/lang/story/{de,fr,es}/creatures.ts`): "West's work: a dead man brought back when not quite fresh enough. White and stooped
like a malformed ape, it is voiceless, savage, and sometimes hungry. Fire ends it." It was: "West's work: a body made to walk
by a serum that preferred fresher stock. It strikes without feeling and rots without minding. Fire ends it." No recorded line
describes its look. One line written for its moveset no longer matches its clip: the stone's tip says "It wrenches a stone from the
wall" (`data/foeMovesLesser.ts` and its translations), and the clip takes the stone from the ground before its feet; it is the
moveset's to change (and its sheet, docs/creature_models/movesets_phase3.md, still quotes the old field note).

## Sheet (§12.1)

**The tale's words** ("Herbert West—Reanimator", Home Brew, 1922; `canonLooks: true`; read on Wikisource, "Herbert West:
Reanimator", Parts II and VI, on 2026-12-03):

> "A few persons had half seen it in the dark, and said it was white and like a malformed ape or anthropomorphic fiend." (II)

> "For it had been a man. This much was clear despite the nauseous eyes, the voiceless simianism, and the daemoniac savagery." (II)

> "...the voiceless, sadistic monster that crept abroad." "...a watchman having been clawed to death in a manner not only too
> hideous for description..." "It had not left behind quite all that it had attacked, for sometimes it had been hungry." (II)

> "The thing was finally stopped by a bullet, though not a fatal one ... They dressed its wound and carted it to the asylum at
> Sefton, where it beat its head against the walls of a padded cell for sixteen years..." (II)

> "...the thing they noticed when the monster's face was cleaned—the mocking, unbelievable resemblance to a learned and
> self-sacrificing martyr who had been entombed but three days before..." (II)

> "...the carnivorous thing that gnawed and pawed at Sefton bars." "A sort of mad-eyed monstrosity behind the leader seized on
> Herbert West." "Then they all sprang at him and tore him to pieces before my eyes..." (VI)

The game's own words: its field note (rewritten, above), its weakness (fire), its archetype (`brute`), its voice (`zombie` calls, a
man's growl and death), its gore (`sever`, blood `dark`).

**The painted frames** (front, its left, back, its right; the attack's three frames and the hurt's two, from the front):

![the corpse's painted frames](reanimated_corpse_painted.png)

What they say: a burly man in a loose grey smock with short sleeves that hangs to mid-thigh, its front soaked in a long rust-brown
stain from the breastbone to the belly; dark baggy trousers gathered above bare feet; the arms bare and pale, blotched; close-cropped
dark hair over a pale crown; a raw red band round the base of the neck; the face grey, the eye sockets dark, the mouth a slack slit.
It stands square and heavy. What the model takes from them: its size, and what it wears with the colours it is painted in. Not its
skin, its shape, its face or its stance, which are the tale's; and the frames are not thrown onto the page (they paint an upright,
grey-skinned man, and this body is neither). It has no eldritch variant (no `eldritchVariant` in its row and no frames of one), so
it has one skin.

**Size and capsule** (data/bodies.ts, unchanged): `humanoid`, scale 2.1: a capsule 1.89 m high, 0.378 m in radius. The painted
body (64 px to 2.1 m, its feet on the brief's ground line): the crown 1.74 m up, 0.59 m across the shoulders, the smock's hem 0.62 m
up, each trouser leg 0.23 m across, the feet 0.3 m long. The model stands 1.76 m to the crown when it is drawn upright (its rest
pose, inside its capsule); carried stooped its crown is 1.58 m up, the face 0.44 m ahead of its middle, 0.78 m across, and its
hands hang to 0.61 m, at its knees.

**Parts** (bones in brackets; 31 bones in all):

| part | performs | anchors | severs at |
|---|---|---|---|
| head [neck, head] | the batter's second blow (`brow`), the scream | `eyeL`, `eyeR`, `muzzle` (its nose: the face's fore point), `brow` | the neck's root |
| jaw [jaw] | the gnawing; the scream | `mouth` | never alone: it sits inside the head, so a cut there takes the head |
| chest [spine, chest, both clavicles] | | | the waist |
| hips [hips] | what the rest is cut from | | |
| smock [two tails] | nothing: cloth the thighs push and its chains swing | | never cut |
| arms [arm], forearms [fore] ×2 | | | shoulder, elbow |
| hands [hand, thumb, two fingers] ×2 | the claw (`palmR`), the seize and the batter (`palmL`, `palmR`), the stone (loosed from `palmR`) | `palmL`, `palmR` | the wrist |
| thighs [thigh], shins [shin] ×2 | | | hip, knee |
| feet [foot, toes] ×2 | | `heelL/R`, `ballL/R`, `footL/R` (its print) | the ankle |

**What moves at rest.** Never still, and never at rest as a man is: it rocks on its bent legs from one foot to the other; its stare
is thrown about in jerks and held, then thrown again; its jaw gnaws on nothing; its right hand comes up and paws and scratches at
the air; now and then it starts, the head flung up and the shoulders hunched, and settles. Its slack jaw is a chain that never quite
stills; its smock's tails hang and swing late after every move. It does not breathe: the tale's breathing dead is IV's specimen.

**Unlike sides** (§3): the hump risen to its left, the left shoulder hitched up and the right dropped, the right hand hanging lower
and further forward; the head turned and tilted; the left sleeve torn short at the shoulder, the right whole to mid-arm; the dressing
about the left upper arm; the left trouser leg rolled to mid-calf, the right gathered at the ankle; the left foot turned out and the
right in; the tear and the stain off the middle.

**Palette**: the skin a dead white `#b0aca4`, `#c2beb5` where it faces up, the cold grey `#7e7b76` in its hollows and under what
faces down (never pink); the smock the painted smock's lit tones `#857e76` `#9d968d`, the trousers `#373635`, the hair `#26211d` (the
frames' measured colours); its victims' blood dried `#5e3428` on the cloth, `#4a1c16` to `#74221a` on the skin; the bruise
`#6c4c56`; the earth `#2e2419`; the dressing gone grey `#b0a898`; the eyes' whites yellowed `#d8cfa2`, the iris `#2e241e`; the
teeth `#b8ab86`. These are the colours as they stand to one another; the whole page is then brought down by one share (`LEVEL`,
0.63) to 1.05 of the frames' mean (`#453e38`, the colour its realm tone is measured on): at these colours as they stand it read 1.66
of it and burnt out in the game (passes 5 to 7), and the realm tone keeps a form's brightness, so the white skin stays the palest of
it. Nothing keeps its own light; no anomaly hue.

**Sources**: the CC0 surface scans the ghoul already uses, for the cloth's weave and damp (`public/creatures/models/CREDITS.md`);
everything else is code. No model, part or motion of the web is in it.

## Block-out (§12.2)

Grey, in the game, at 400×225, beside the sprite: rows 5 m, 10 m, 25 m; columns front, three-quarter, its left; carried as its idle
holds it (the grey of a block-out sits close to the mist's own, so it reads paler than it will).

![the corpse's block-out beside its sprite](reanimated_corpse_blockout.png)

The first body was judged at 25 m the sprite's creature, a heavy man standing square; it began a man in a suit, as the ghoul did,
and was mended to the frames' breadth before any detail. The remade body, judged against the tale: at 25 m a white stooped thing
with its head low and forward, unlike the sprite's square man; at 10 m the hump, the head thrust out between the shoulders and the
arms hanging to the knees read from the side, and from the front a heavy body with no neck; at 5 m the long gaunt head, the bowed
legs and the hooked hands do. Mended in the block-out: the brow made smaller again (a heavy ridge made the face an ape's, which the
tale forbids), the cheeks hollowed and the lips thinned (`biped_clay.head`'s `full`, `lip`, `cheek`), the wrists lowered 4 cm and the
hands lengthened, the dressing moved from the forearm (the workman's, I) to the upper arm.

## Model, texture, rig (§12.3)

**The body**: clay of round cones and ellipsoids on a frame of joints (`creatures/reanimated_corpse.py`): a sack of a trunk from the
yoke to the hips in three cones end to end, the hump risen to its left over the shoulder blades, a broad yoke, short sleeves (the
left torn at the shoulder, the right whole to mid-arm), long bare arms with their muscle, long hooked hands, the dressing's ridge on
the left upper arm, baggy trousers gathered at the ankles (the left rolled to mid-calf), bare feet that stand flat, a thick neck and
a long gaunt head with its own jaw. The smock's tails hang from under its gathered hips as cloth made by hand. It is modelled
upright and carried stooped (`CARRY`: the hips pitched 12 degrees, the back bent 24 more, the head thrust forward and turned up 38,
the left shoulder hitched), so its skin has both ways to bend. 3,394 triangles (1,700 and 800 at the lighter levels), 31 bones,
2,395 vertices; the face kept from the collapse at about twice its share.

**The page** (256 px, one skin): in code: the white skin, cold grey where it faces down, the cloth with the CC0 weave and damp, the
tear and its soaking, the blood on the hands, mouth and chin, the face (sockets, eyes, brow, lips, teeth), the dressing, the dirt
(`reanimated_corpse_paint.py`, `_marks.py`). 100 texels to the metre (the investigator has 115, the ghoul 65), no triangle's density
past 1.68 of the median, the worst pull 1.26; 57% of the page used.

![its page](reanimated_corpse_page.png)

**The rig** (`biped.py`): the hands carried by the forearms, the fingers and thumb closed about their own hinges, the arms hanging
from where the shoulders are, the smock's tails pushed by whichever thigh presses on them and swung by their chains, the slack jaw a
chain. Posed at its extremes before anything was keyed (arms overhead, out before it, crossed; a deep squat; a knee raised; a leg
thrown back; the trunk bent and twisted; the head turned, the jaw wide; kneeling folded), carried as it is: no joint collapses, no
hard edge of weight at a bend (the tool's own rasteriser, matrices blended; the game blends dual quaternions).

![the rig at its extremes](reanimated_corpse_extremes.png)

## Clips (§12.4)

Its own, keyed for its weight and its temperament (a savage, simian thing that never rests), on the game's frames
(`export_data.mjs reanimated_corpse`, with the moveset of docs/creature_models/movesets_phase3.md). Carried in
`reanimated_corpse_clips.py`, its stagger and fall in `_fall.py`, its blows in `_blows.py`, what it does from afar in `_far.py`.

| clip | frames | what it does |
|---|---|---|
| idle | 360, a loop | it rocks on its bent legs; its head is thrown about in jerks, held, thrown again; it looks down at its right hand, which comes up and paws and scratches at the air; its jaw gnaws twice; once it starts, the head flung up and the shoulders hunched |
| walk | 70, 1.1 m a stride | it creeps low on bent legs, rolling from side to side, the long arms swung on their own length from the shoulders, swung out from its sides so a hand passes outside the thigh coming through; the head held level and forward |
| run | 44, 2.0 m | low and bounding, the knees driven high, the arms flung forward and back with the elbows bent, the jaw open |
| turn | 50 | short steps about itself, the head going first |
| hurt, four sides | 22 to 26 | knocked back from before, forward from behind, bent away from a side; laid over whatever plays |
| stagger | 34 | thrown back on its heels, head and arms flung up, then doubled forward; `guardBreak` and `parried` play it (`BORROWS`) |
| death | 80 | it stiffens, its knees go from under it, it kneels a moment swaying, pitches onto its face and lies flat (out of its stoop) with its head turned to its right; a last spasm closes its left hand; lying, it rests on the ground (`biped.lowest`) |
| `corpse_claw` | 47, strikes 20 to 25 | it rears; the right hand drawn up past its ear and raked down and across to its left, a step in on its left foot, the trunk turned into it |
| `corpse_seize` | 84, 34 to 40 | it rears, both arms flung wide and high, and lunges; they close on the prey as the trunk turns with the sweep; then it tears and worries what it holds |
| `corpse_batter` | 39, 26 to 31 | both fists raised high over its head and hammered down together on an arc about its shoulders; it ends doubled over them |
| `corpse_batter_2` | 61, 16 to 21 | from the fists, it rears its head and drives its brow down into the prey, and stands a moment dazed |
| `corpse_stone` | 95, loosed on 54 | it squats and grips a stone before its feet, its arms over its spread knees, wrenches it loose, heaves it to its chest, gathers and throws: the right palm 10 cm from where the game looses the bolt, on that frame |
| `corpse_scream` | 104, the mind taken 44 to 74 | it fills its dead lungs, throws its head back and its hands out, and screams, the jaw shaking and the hands clawing at nothing; then it sags |

**It rears to strike.** Every blow straightens it out of its stoop by a little over half its carriage (`armed`, `REAR`), so its reach
is a man's and its forearms never turn more than the game's player allows; it sinks back into the stoop as it recovers. A blow's
hand is keyed where it lands: its target is the game's hit sphere at that frame, brought within the arm's reach of where the reared
shoulder is (`biped.reach`); a hand the key does not aim goes up with its shoulder (`biped.shoulder`). Every striking point is in its
sphere on every active frame (`check.py`: at worst the claw's palm 5 cm inside the surface, the seize's 25, the fists' 16, the
brow's 16). The game carries the body through a blow; the foot it steps in on is set down where the carry ends, and the foot left
behind rolls onto its ball and leaves its print when the leg runs out (`biped_gait.stepped`), so no planted heel or ball slides 2 cm
or sinks 1 cm (`keykit` checks each while it is down: no clip has a warning).

**Through itself** (the gate, `tools/creatures/selfhit.py`: every frame of every clip skinned as the game skins it, each point
against the skin of every part it is not jointed to, 1.5 cm allowed): every clip clear, the deepest touch 1.4 cm, at the stone's
squat. The gate first found four clips at fault, all mended in the pose, none in the gate: in the walk and the run the hanging hand
went into the thigh coming through (5.4 cm; the arms are swung out from the sides now, 12 to 16 degrees, `biped.swung`); the seize's
hands raised before its chest went into the chest and the head (2.7 cm; brought out before them); the stone's arms, reaching
between the knees, pressed into the thighs, the shins and the smock (4 cm; it grips the stone before its knees now, the knees spread,
the hands parted at the heave). No bone turns more than 57 degrees in a frame (the forearms in the claw and the seize; the game's
player holds 60).

## In the game (§12.5)

Each pass: photographed in the running game (`tools/creature_shots.mjs`, the arena at night, 400×225 enlarged by whole pixels,
beside its sprite), every picture looked at, what was wrong listed and mended, built again.

**Passes 1 to 4, the first body** (docs/DECISIONS.md): its forearm flung 72 degrees in a frame in the stagger and its claw's hand
jumping to the sphere; its head sunk between round shoulders from behind and jutting from the side (the head made larger, the
shoulders lower); its page a fifth darker than its sprite (brightened to the smock's lit tones); the batter's hands crossing. Then the
author's ruling, and the body remade.

**Pass 5, the remade body's first page.** Wrong: under the lantern the page burnt out; under the moon it read mint green, brighter
than its sprite; the narrow dark tear down the smock read as a necktie; the blood on the hands, bright and even, read as red gloves;
the white bare feet read as shoes. Mended: the skin brought down, the tear opened wide and ragged with the white chest in it, the
blood dried darker and patchier, the feet dirtied.

**Pass 6.** Wrong: still too bright, the whole page: glowing mint under the moon and blown to white under the lantern, its bloom a
halo about it. Measured: the page's mean was 1.66 of its painted frames' mean (the colour its realm tone is measured on); the first
body, at 1.04, had read a fifth darker than its sprite. Mended: the whole page brought down by one share to 1.05 of it (`LEVEL`), the
colours kept as they stand to one another. The idle and the walk read as the tale's: stooped, the head thrust out, the hands hooked.

**The gate** (2026-12-03, between passes 6 and 7): four clips mended so nothing passes through its own body ("Through itself",
above); the walk's arms swung out round the thighs, which reads the more simian.

**Pass 7.** By moonlight it is at its sprite's level, in its realm's colours; by the lantern the skin is a dead white, palest of it,
the smock grey with the stain and the tear, the hands dark with blood, the face gaunt with its dark sockets. At 25 m it is a small
stooped figure, its head low and forward, unlike the sprite's square man; at 10 m the hump, the thrust head and the long arms read
from the side. Nothing more found wrong.

![by moonlight and by lantern, beside its sprite](reanimated_corpse_turn.png)

## Proof (§13)

From the running game, beside its sprite (`?spawn=reanimated_corpse&models`, the game's own 400×225 frame): its four sides and a
quarter view by moonlight and by lantern (above, pass 7); at 5, 10 and 25 m; its idle and its walk; each blow on the frames it
strikes on with the fight's volumes drawn over it (`strike <move> --volumes`: the striking hand or brow inside the game's hit sphere
on each); the investigator's heavy blow killing it (`cut heavy1 --kill`), from behind him and from the side: it flinches white, falls
to its knees and onto its face, and goes in texels; and in the open world (the university's grounds, in its mist, by moon and lamp),
where it is a dark stooped figure, as dark as its sprite: its white shows in light, not in the dark.

![its blows at their strike frames with the fight's volumes, its idle, its walk, and the killing blow](reanimated_corpse_proof.png)

Short videos of each blow, the stone, the scream and the death were made and looked at (not kept): each plays from and back into its
carriage; the batter's fists land with the rings it leaves on the ground, the stone leaves the hand and flies, the death ends on the
ground and goes.

**Size and load**: `public/creatures/models/reanimated_corpse.s7m` is 321,960 bytes (5,894 triangles over three levels, 31 bones, 16
clips, one 256 px page); read in 4 to 7 ms once fetched (fetched from the dev server in 0.19 to 0.67 s on this loaded machine); the
game's load of every model, 704 KB, took 52 ms. `check.py reanimated_corpse` is clean, the self-hit gate with it. Rebuilt in Phase 6b (2026-12-06),
the headroom used: 381,440 bytes (239,071 gzipped), 4,994 / 2,500 / 1,150 triangles, 31 bones, 16 clips, the same 256 px page; the
deepest touch 1.3 cm.

**What could not be judged**: the piece the killing cut parts (its head, at the neck) could not be told apart in these pictures, from
behind the investigator or from the side; its rare start in the idle (frame 258) was not caught in a picture; the eldritch variant
does not exist; moonlight alone in the open world leaves it as dark as its sprite.

## The biped kit (for the troglodyte and the cultist next)

What an upright plantigrade biped shares, in three files of `tools/creatures/`; a creature of the family names its joints `J` (the
left side and the middle, metres, ahead +z), its carriage `CARRY` and its carried pose `base(sk, mod, hang=True)` in its module, and
the kit reads them. The clips stay each creature's own (§8): the kit keeps the feet honest and the joints sound, nothing more.

| file | what it gives |
|---|---|
| `biped.py` | the skeleton from J (root, hips, spine, chest, neck, head, jaw; each side's clavicle, arm, forearm, hand, thumb and two finger bones, thigh, shin, foot, toes; the creature's cloth bones and its own extras); `Rig`, the solver over `jointed.py`: the hands carried by the forearms and bent at the wrist (`wrist<side>`), the fingers and the thumb closed about their own hinges (`curl<side>`, `thumb<side>`), the toes bent at the ball (`toe<side>`), an arm that hangs placed from where its shoulder is now (`hang<side>`, so it rides the trunk's sway), and cloth the thighs push (a smock's tails, a robe's panels: `pushes`); `shoulder`, where a shoulder is in a pose; `reach`, a hand's target brought within the arm's reach of it; `swung`, a hanging arm swung on its own length forward and out from the side (swung out far enough, a hand passes outside the thigh as the leg comes through: the self-hit gate); `lowest`, how far a pose's lowest point is above the ground (a body lying down is raised to rest on it); `extremes`, the rig at ten extremes on one sheet before anything is keyed |
| `biped_gait.py` | the feet: a heel strikes and rolls flat, is carried back by the ground, rolls off the ball with the toes bent, and swings through, every planted point fixed in the world (so a clip stepped by the ground covered cannot slide its feet, and `keykit` checks heel and ball while each is down); `Foot` (phase, duty, lift, strike, push, roll, a turned foot, a dragged one), `gait` and `turn` builders that take the creature's own carriage of trunk, arms and head, `Footwork.rolled` (a foot rolled up onto its ball, the ball kept on its print), `flinch` (a wound's flinch from one side, offset from the carried pose), and `stepped` (a blow's step in as the game carries the body: the lead foot set down where the carry ends, the trailing one rolled onto its ball and, with `leave`, drawn up before the carry ends) |
| `biped_clay.py` | anatomy for the clay: a broad hand (palm, its heel, four fingers in two bones, a thumb), `digits` (those bones from the wrist, the knuckles and the palm's facing), a bare foot that stands flat on the ground, a limb's segment with its muscle's belly, a man's head with a jaw that opens (its breadth, height, depth, brow, nose, jaw and ears, and since the remade corpse its face's fullness, its lips and its cheekbones: `full`, `lip`, `cheek`, whose defaults draw the head as before) |

What is the corpse's own and not the kit's, because another creature carries itself otherwise: `uncarried` (a key taken out of the
creature's carriage by a share: a blow reared up, a body lying flat) and the
blows' `armed` and `arc`.

Beside the kit, two tool changes any creature may use and the ghoul does not (it builds the same bytes): `spare(sk, points, owner)` in
a creature's module names what the collapse keeps more of (`mesh_ops.decimate`: a first pass to twice the budget, then Blender's
collapse with those points in a group it spares, because it keeps a group's points almost whole whatever its weight); and
`paint_pose.posed` with `Kit.project(texels=...)` throws the painted frames onto the body as it stands in them, for a creature whose
rest pose is not its painted one (the first body's page; the remade one does not use it).
