# The Exham troglodyte

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** No tale or place gives it a loincloth: it is gone, the hips
> caked with the warren's dirt instead. What follows is the sheet as built on 2026-12-02; where it names the loincloth, this note
> stands over it. (Since 2026-12-28 the hips are as Tripo AI painted them, pale and bare: the last section.)

Phase 3 (docs/CREATURE_MODELS.md §15), built by §12's method: its sheet, its block-out, its model and rig, its clips, the passes in
the game, and its proof. It is a plantigrade biped on the corpse's kit (`tools/creatures/biped.py`, `biped_gait.py`,
`biped_clay.py`) that goes on all fours: its knuckles are its own (`exham_troglodyte_gait.py`), and its blows share
`tools/creatures/biped_blow.py` with the cultist. Its own files are `tools/creatures/creatures/exham_troglodyte*.py`. Its moveset is
in docs/creature_models/movesets_phase3.md.

## The tale, the sprite and the model

**Its body is one of the priory's drove** ("The Rats in the Walls"). The author's rule holds: the tale outweighs the sprite every
time. The tale's drove are "the quadruped things", "in every case definitely human", of a line that had "descended as quadrupeds
through the last twenty or more generations". Delapore dreamed them as "fungous, flabby beasts", "evidently fattened on the coarse
vegetables". So the model is a man's body carried as a beast's, heavy and soft. The painted frames' gaunt body does not bind it.
Their pallor, bald head, large ears and ragged hide loincloth fill in what the tale leaves unsaid. Nothing explicit is modelled on
the bare body.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| how it goes | "The quadruped things", "descended as quadrupeds" | a gaunt man crouched on his knuckles | on all fours, on its flat palms and its flat feet (the clay body's went on the backs of its folded fingers), the trunk carried level and the head held up; it rears onto its knees only to flail |
| its build | "fungous, flabby beasts", "evidently fattened", "the plump ... body" of what it feeds on | gaunt, the ribs showing | heavy and soft, the belly hanging, the limbs thick |
| a man | "in every case definitely human" | a man | a man's limbs, hands, feet and face: no muzzle, no claws, no hair on the body |
| its skin | "fungous" | bone-pale, bald | a man's skin gone pale in the dark, soft and blotched with grey-green and ochre growth over the back, shoulders and flanks; bald |
| its filth | "wallowing in filth", "stone pens" | | the pens' dirt on its forearms and hands and about its feet; the palms and soles darker than the rest (the clay body's were black and horned, and its legs and belly caked) |
| its face | "the flabby features of one of them" | large ears, a heavy jaw | slack, fat about small grey eyes, the mouth hanging on worn yellow teeth |
| what it wears | nothing said | a ragged hide loincloth | the loincloth painted about its hips, its lower edge ragged (no cloth is modelled) |
| how it moves | "drove about", "wallowing" | crouches | a slow rolling walk over its hanging belly, a heavy bounding gallop, never still at rest: it rocks, gnaws at nothing, lifts its face to the dark's smell |
| its death | its kind's bones lie "invariably in postures of daemoniac frenzy" | | it rears, topples onto its right side and arches in that frenzy, then lies so |
| its voice | Delapore's "Ungl . . . nngl . . . rrrlh . . . chchch" | | the gibber: a growl, then the jaw working at the speech its kind has lost |
| its field note | (the game's words) "pale, grey-eyed, and long since unable to say what they descend from" | | rewritten to the model (below) |

**Its field note**, rewritten (`src/data/bestiaryNotes.ts`, and in German, French and Spanish in
`src/data/lang/story/{de,fr,es}/creatures.ts`): "Beneath Exham Priory the cellars and the rats are one tale. These are what the rats
were guarding: men gone on all fours, fattened in the pens, pale and fungous, grey-eyed, and long since unable to say what they
descend from." No recorded line describes its look.

## Sheet (§12.1)

The tale was read on Wikisource ("Weird Tales/Volume 3/Issue 3/The Rats in the Walls") on 2026-12-02. Its words are in
docs/creature_models/movesets_phase3.md, "The Exham troglodyte". The model must have:

- `jaw`, and `muzzle` for the gnaw and the frenzy's bite;
- `handL` and `handR` with `palmL` and `palmR` for the drag and the frenzy;
- `palmR` where the skull leaves;
- `mouth` for the gibber.

Its capsule is data/bodies.ts's, which stays: 1.53 m and 0.40 m across. It stands 1.10 m on all fours.

## Block-out (§12.2)

It was shown grey, in the game, at 400×225, beside the sprite, at 5, 10 and 25 m.

![the troglodyte's block-out beside its sprite, 5, 10 and 25 m](exham_troglodyte_blockout.png)

- **At 5 m**: a heavy quadruped, the belly slung under a level back and the head up, beside the sprite's crouched gaunt man. Its
  long arms bear it like forelegs.
- **At 10 m**: a low four-legged shape, lower and longer than the sprite.
- **At 25 m**: a small pale beast near the ground.

It was judged to read as the tale's herd-beast and not as the sprite's crouched man, which is what the author's rule asks. It is
lower than its sprite: the capsule is 1.53 m tall, and a body on all fours stands 1.10 m.

## Model, texture, rig (§12.3)

> The clay body, its page and its skeleton below were replaced on 2026-12-09 by the Tripo body ("Remade with Tripo", at the end);
> what follows is the clay's, kept for what it found.

**The body**: clay on a frame of joints (`exham_troglodyte.py`).

- A heavy, soft trunk with a hanging belly, long thick arms, legs bent under the rump, and flat feet.
- A bald head with large ears on a short neck, and a jaw of its own.
- Its rest pose is already on all fours: the arms hang straight down to the ground and the hands are bent forward on the wrist, so
  the fingers clear it. A blow that lifts an arm turns it from the way it bears by a right angle, never round the far side.
- 3,300 triangles (1,650 and 780 at the lighter levels), 29 bones.

**The page** (256 px, one skin, all of it made in code; `exham_troglodyte_paint.py`):

- the pale skin, the growth, the filth, the horned soles and knuckles, the painted loincloth, the face;
- 103 texels to the metre;
- a triangle's density from 0.86 to 1.68 of the median, the worst pull 1.31;
- 50% of the page used;
- its palest skin held under a knee (`KNEE`), then the page brought to 0.92 of the painted frames' mean (`MATTER`, `EXPOSURE`;
  pass 1, below).

![its page](exham_troglodyte_page.png)

**The rig** was posed at its extremes before anything was keyed (`exham_troglodyte_poses.py`: its own list, for a body whose rest
is on all fours):

- carried;
- reared onto its knees with the arms up;
- both hands thrown forward;
- a hand thrown underhand;
- crouched flat;
- a hind leg drawn up;
- a hind leg thrust back;
- the trunk twisted;
- the head turned with the jaw wide;
- fallen on its side.

No joint collapses. In the last pose, a rig test and not a clip, the right hand presses into the flank (red). The death clip that
lies so is clear.

![the rig at its extremes, from its left and from the front](exham_troglodyte_extremes.png)

## Clips (§12.4)

Its clips are its own, keyed on the game's frames (`export_data.mjs exham_troglodyte`):

- carried clips in `_clips.py`;
- the limbs in `_gait.py`;
- the stagger and the fall in `_fall.py`;
- the gnaw, the drag and the frenzy in `_blows.py`;
- the gibber and the skull in `_far.py`.

| clip | frames | what it does |
|---|---|---|
| idle | 168, a loop | it rocks, gnaws at nothing, lifts its face to the smell of the dark, sets a hand down again |
| walk | 64 | a slow diagonal walk on knuckles and flat feet, the weight rolling over the hanging belly |
| run | 36 | a heavy bounding gallop, the back folding and opening, the feet thrown wide and back past the hands |
| turn | 48 | about itself on all fours |
| hurt, four sides | 22 to 26 | knocked back, forward or aside |
| stagger | 34 | knocked back onto its haunches, its hands pawing before its face, then down onto its knuckles; `guardBreak` and `parried` play it (`BORROWS`) |
| death | 80 | it rears onto its knees, sways, topples onto its right side, arches with its limbs clawing and drawn up, the jaw wide; it twitches and lies so |
| `trog_gnaw` | 47, strikes 18 to 23 | the head thrust out low and turned, the jaws wide, snapping shut as it sweeps across |
| `trog_drag` | 82, 32 to 38 | it sinks on its haunches and springs; its right hand seizes through the sphere's first half and its left through its second, and it drags what it holds down to feed |
| `trog_frenzy` then `_2` | 36 and 59 | it rears off its hands and flails both arms down across itself, then drops onto its prey with its teeth |
| `trog_gibber` | 98 | it sits back on its haunches, growls with its head sunk, then lifts its face and gibbers |
| `trog_skull` | 87, loosed on 44 | it gropes at its right for a gnawed skull, wrenches it loose and flings it underhand; the right palm is on the loose point on frame 44 |

**Its knuckles are placed on their prints** (`Knuckles.plant`): while a hand bears, its wrist is set for the hold and its knuckle
is placed back where it was set each frame. No plant slides 2 cm or sinks 1 cm. The game carries its body through a blow; its four
limbs step as the game carries it (`carried`).

**What strikes is placed where the game wounds** (`biped_blow.place`, `centre`). Every striking point is inside the sphere on every
active frame (`check.py`).

**Through itself** (`selfhit.py`): every clip is clear, the deepest touch 0.5 cm. After the drag's mend, no bone turns more than
53 degrees in a frame (the frenzy's forearm; the game's player holds 60).

## In the game (§12.5)

Each pass was photographed in the running game (`tools/creature_shots.mjs`, `?spawn=exham_troglodyte&models`, the arena at night,
400×225 enlarged by whole pixels, beside its sprite), every picture was looked at, and what was wrong was listed and mended.

**Before the game** (the tools' own pictures and checks), each mended in the pose and none in a gate:

- The knuckles slid while they bore. They are now placed back on their prints.
- The run's forearms passed through the thighs. Its feet are now thrown wide and back and its knees turned out.
- The rest hand's fingers lay 5 cm under the ground. The hand is now bent forward on the wrist.
- The death rolled it onto the wrong side. It now falls on its right side.
- The model test found the drag's right arm turning 66 degrees in a frame: one hand tracked the whole 80-degree arc in six
  frames. The two hands now share the seize.

**Pass 1.**
- Read rightly: by moonlight a pale quadruped in its realm's green, at its sprite's brightness. Its walk reads from all four
  sides as a man gone on all fours, and its idle as a beast that never rests. Each blow meets its sphere. The killing cut
  flinches it white, it rears, falls and goes in texels.
- Wrong: under the lantern its shoulders, back and head burnt out to white with a halo, the growth on them and its face lost.
  Its page carried pale skin well above its mean.
- Mended: past 1.12 of the page's mean a texel keeps 0.3 of what is over (`KNEE`), and the page is brought to 0.92 of its
  frames' mean.

**Pass 2.**
- Under the lantern the face (the small eyes and the slack dark mouth), the pale skin and the loincloth read. By moonlight it is
  a little darker than its sprite, in its realm's colours.
- It is lower than its sprite. The sprite is a crouched man; on all fours the model's back is under the sprite's shoulders. This
  is kept: the tale's quadruped is lower than a man.
- Nothing more found wrong.

![by moonlight and by lantern, beside its sprite](exham_troglodyte_turn.png)

## Proof (§13)

From the running game, beside its sprite (`?spawn=exham_troglodyte&models`, the game's own 400×225 frame): its four sides and a
quarter view by moonlight and by lantern (above, pass 2); at 5, 10 and 25 m (the block-out); its idle and its walk; each blow on the
frames it strikes on with the fight's volumes drawn over it (`strike <move> --volumes`: the jaw, a palm, inside the game's hit sphere
on each); the investigator's heavy blow killing it (`cut heavy1 --kill`), from behind him and from the side: it flinches white,
rears, falls and goes in texels with its blood.

![its four blows at their strike frames with the fight's volumes, its walk, its idle, and the killing blow](exham_troglodyte_proof.png)

Short videos of each blow (the gnaw, the drag, the frenzy and its second half), the gibber, the skull and the death were made and
looked at, and kept in the scratch folder, not in the game (`video_<move>/*.mp4`, 3 s each, 1200×676): each plays from and back into
its carriage on all fours; the skull leaves the right palm and flies, the death rears, topples onto its right side and goes in texels about a second in, before the clip's arching is seen whole (the game's death, not the clip's).

**Size and load**: `public/creatures/models/exham_troglodyte.s7m` is 305,492 bytes (5,730 triangles over three levels, 29 bones, 16
clips, one 256 px page); parsed in 3.9 ms the first time and 3.5 to 10.3 ms after; fetched from the dev server in 2 to 14 ms.
`check.py exham_troglodyte` is clean, the self-hit gate with it (its deepest touch 0.5 cm). Rebuilt in Phase 6b (2026-12-06), the headroom used: 367,752 bytes (230,055
gzipped), 5,000 / 2,500 / 1,150 triangles, 29 bones, 16 clips, the same 256 px page; the deepest touch 0.7 cm.

**The entity**: `src/data/entities/lesser.ts`, `model: { asset: 'exham_troglodyte' }` beside its sprite; drawn only with the switch
on.

**What could not be judged**: it stands 1.10 m in a capsule of 1.53 m, so the game's hit volume rises above its back (kept: the
capsule stays); the piece the killing cut parts could not be told apart at this size; the gibber was judged without its sound; it
has no eldritch variant.

## Remade with Tripo (2026-12-09)

Asked for: the creatures remade with Tripo AI, one at a time (docs/CREATURE_MODELS.md, "Where it stands"), the list's fourth. Only the
model and its animations are new; its data, clip names, strike and loose frames, part and anchor names, tale words and look stand as
they were. The clay body's sections above stay as they were, under a note.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000), from the sheet's tale
words and its table. The first wording named what the body has not got between its legs, to keep it sexless; Tripo's moderation refused
it (nothing was made or charged), and it was reworded under the same key. The prompt kept:

> A heavyset, deathly pale human man moving on his hands and feet in a bear crawl, one of the degenerate humans bred in the stone pens
> under Exham Priory in H. P. Lovecraft's "The Rats in the Walls", whose line has gone on all fours for twenty generations. Normal human
> anatomy and proportions: long human arms and legs, human hands, human feet, a human head. The pose: the torso horizontal, the back
> flat and level from the hips to the shoulders, both arms straight down and vertical under the shoulders with the palms flat on the
> ground, both legs bent with the knees lifted off the ground and the soles of the feet flat on the ground far behind the hands, the hips
> as high as the shoulders, the head lifted on a thick neck so the face looks straight ahead. Soft, flabby and overfed: a heavy sagging
> pale belly hanging under the torso, fat soft upper arms and thighs, rolls of fat on the back of the neck. The face of a real inbred
> human, aged and mindless: completely bald, heavy low brow, small sunken watery grey eyes, an ordinary human nose, sagging fat cheeks
> and double chin, a slack mouth hanging open with a few rotten yellow teeth, a blank empty idiot stare. The skin grey-white and clammy
> like something that has never seen daylight, blotched with grey-green and ochre fungus and mould across the back and shoulders, caked
> with dried black filth on the legs, forearms and belly, the palms and soles black. Wretched, diseased and frightening, grim
> photorealistic horror.

Negative prompt: `pig, boar, hog, pig nose, pig ears, snout, upturned nose, pointed ears, animal, beast head, standing upright,
squatting, sitting, kneeling, ape, gorilla, monkey, goblin, troll, ogre, orc, gnome, fantasy creature, cartoon, cute, comic, chibi,
toy, snarling, fangs, claws, talons, clothing, rags, loincloth, armor, weapon, fur, hair, tail, wings, horns, glowing eyes, extra limbs,
base, pedestal` (the sheet: a man, no beast's face, nothing worn; the words were sharpened between the candidates as each went wrong).

**The candidates** (four generations, at the author's word: "retry until you get a good one"):

- `s12-exham_troglodyte-a`, task `01a2597c-8cc1-733e-bcb6-8662ad9481a9`: a goblin standing upright. Refused.
- `s12-exham_troglodyte-b`, task `01a25980-5150-760f-832d-b19c70f79956`: an ape's squat with a porcine nose. Refused by the author.
- `s12-exham_troglodyte-c`, task `01a25985-7880-7065-80f7-2b98c75fdf37`: a pig-man (the negative's hog words leaked in). Refused.
- `s12-exham_troglodyte-d`, task `01a25988-adf8-78ce-930f-2bdc98425872` (model `01a2598a-3525-7470-8c8b-724d877560e7`): **kept**. A
  heavy, bald, pale man in a bear crawl, his hands flat on the ground under the shoulders, a deep squat behind, a hanging belly, grey-green
  and ochre growth over the back and shoulders, a slack-mouthed, small-eyed idiot's face; nothing cute or comic in it.

**Not rigged by Tripo**: it rests on all fours, and its clips are keyed against that rest, so it has a skeleton of our own fitted to the
body (the ghoul's way, 2026-12-06: the skeleton to the body, never the body to a skeleton): the biped kit's frame, `J` read on the body as
made, skinned by region (`exham_troglodyte_body.py`).

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 5,000 / 2,500 / 1,150
triangles, a standard enemy's budget; never Tripo's Smart Mesh):

1. **Grown, squared and softened** (`exham_troglodyte_body.py`): grown to 0.95 m at the top of the back, so its arms are a man's 0.63 m
   to the wrist (the clay body's 0.64) and the clips' reach holds. Tripo set the right foot 5 to 10 cm behind the left: its shin and foot
   are drawn 7 cm forward, eased in along the shin, onto the left's mirror. Tripo made it burly, a hard chest and cut arms, its back
   humped high over the shoulders: the hump is pressed down (the back above 0.62 m by 0.3, most over the shoulders, `HUMP`), the belly
   let hang 7 cm lower (`SAG`), and the trunk and limbs smoothed (30 rounds of Taubin's smoothing over the welded mesh, so it keeps its
   size; not the face, the hands nor the feet, `SOFT`) into a soft, fat skin.
2. **Its skeleton and skin**: the kit's bones where the body's joints lie (`J`); each point weighted to the bones of its region (a hand,
   an arm, a leg, the head, the trunk) by how near it lies, and the jaw given what lies below the open mouth; the hanging belly is the
   trunk's, the arms and thighs held off it (theirs reached under the chest and up the belly, and a folding gallop drove one into the
   other). The forearms' capsules stop
   short of the wrists by as much as the heavy forearm's is wider than the hand's (a cut at the wrist took the forearm, `modelGore`).
3. **Its carriage** (`CARRY`): Tripo made it in a squat, the rump low and the back rising to the shoulders. The rump is raised 12 cm
   and the trunk tipped 22 degrees forward over it, so the back is level, and the head raised on its neck (55 and 12 degrees) to look
   ahead; the feet are set 14 cm further forward, under the rump (`FOOT`), so it is 1.3 m long, not 1.5. Each foot is tipped 18.4
   degrees heel-down and its ankle lowered 5.8 cm (`FLAT`, `FOOT`), so heel and ball both lie on the ground (Tripo made the heels
   raised); the gait reads where the tipped foot's heel and ball meet the ground (`PRINTS`). Reared onto its knees it gives back the
   rump's raise and tip and the neck's lift (`UPRIGHT`: upright, it needn't lift its head to look ahead).
4. **Its hands go flat on their palms**, as Tripo made them (`WRIST` 20 degrees and rolled 15 against the forearm's lean, the fingers
   closed 8): folded onto their backs, as the clay body's were, Tripo's long single-jointed fingers read as claws. The gait plants the
   pad under the knuckles (`knuckL`, `knuckR`, their names kept) and closes the fingers a little as a hand swings.
5. **The page** (as first remade; what it wears now: the last section): Tripo's texture found again on the baked mesh, its colour taken 0.6 of the way toward the
   painted frames' balance, its baked highlights drawn in above a knee (`KNEE` 0.38, 0.3 kept), the trunk and the upper limbs taken
   toward the clay page's grey-green mould (`GROWTH`: 0.35 of the way everywhere, 0.75 in its blotches, most on what faces up: Tripo's
   pale skin read pink under the moon), the soles and palms it walks on horned dark, and the page set to 0.72 of the frames' mean
   (`EXPOSURE`). At 0.92 (the clay page's), 0.85 (the ghoul's) and 0.78 the moon read its back and face white. No scan is used.
6. **The clips** are the clay body's (the same files, names and strike and loose frames), mended for a body whose jaws hang 46 cm lower, a
   head thrust out before the shoulders, and a far heavier chest: the gnaw's and the frenzy's bite carry the head level, not down (pitched
   as the clay's was, the jaws struck the floor, 21 and 17 cm out of their spheres); the drag seizes over the head, ducked, each hand on
   its own side, the trunk turned after the hands with the neck turned against it (as far as the clay body's, the long head swung into
   the left hand); the frenzy's hands rise out round the belly, wider, and each flails before its own side, the spent right hand falling
   away (across, it lay in the chest), the trunk turned as the clay body's was, and it ends a little off its folded legs; the skull is
   groped for out beside the head, drawn back clear of the flank, swung round wide of the shoulder (a straight path folded the arm shut,
   a 115 degree snap) and wound before the face, the head ducked from it; the death's rising hands go out round the belly and its right
   arm is flung from under the chest; the run's hands lifted 9 cm, not 12; the gnaw's thrust carried 6 cm lower and 4 cm shorter, so its legs stay bent over the feet set
   under it. Never a blow's number or frame.

**Proof**: `build.py` writes 376,472 bytes (8,650 triangles over three levels, 29 bones, 16 clips, one 256 px page, 81 texels to the
metre, 47% of the page used). `check.py`: clean; nothing passes through its own body on any clip (the deepest touch 2.5 cm, brief and
unseen in play: the drag's left hand and head 2.5 cm on one frame, its right hand and head 1.9 cm on two); every striking palm and the
muzzle within its hit sphere on every active frame (at the worst 8 cm out, 15 allowed); the skull leaves the right palm where the bolt
does. `hurt_bake`: 28 capsules, 11 clips, 2,670 keys.

By the moon and by the lantern, four sides and the two quarters (the model at the left, its sprite at the right):
![turn by the moon](exham_troglodyte_tripo_turn_moon.png)
![turn by the lantern](exham_troglodyte_tripo_turn_lantern.png)

Its blows at the frames they strike on, with the fight's volumes (the gnaw, the drag, the frenzy and its bite), and its acts (the walk,
the gibbering, the skull's throw, the death):
![its blows](exham_troglodyte_tripo_strike.png)
![its acts](exham_troglodyte_tripo_acts.png)

Beside the clay body (`exham_troglodyte_6b.png`, left), by the moon:
![beside the clay body](exham_troglodyte_tripo_beside_6b.png)

**What falls short**:

- (Until 2026-12-24.) By the moon it reads pale lavender, not the clay body's green: the game toned the clay body before 2026-12-07, and since then a model
  whose painted frames' hue lies far round from its realm's is crossed to the realm's colour (render/spriteTone.ts), so its page's
  grey-green shows by the lantern but not under the moon. It is lower than its sprite, which crouches upright.
- Its fingers are single-jointed, so its hands cannot close into a fist: it goes on its palms, not its knuckles as the sprite does.
- Some of the clay body's sweep is still lost: the drag's trunk turns about two thirds as far (as far, the long head swung into the left
  hand).

Mended (2026-12-09, at the author's word, "fix what fell short"): burlier than flabby (now smoothed, its belly hanging, its hump
pressed down); its back sloping up from a low rump and its body 1.5 m long (now level, 1.3 m); its hands folded onto their fingers'
backs, reading as claws (now flat on their palms); its page pale and pink by the lantern (now grey-green); the frenzy's trunk turning less
than the clay body's (now as far).

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`exham_troglodyte_paint.py`, `tripo_page.worn`): the pale flabby skin with its folds, the
sores, the yellow-green mould where it grew on the shoulders, the bald man's face. The green laid all over it before is off: it hid the skin and burned by the
lantern. Its light is evened, its middle held at .29. Put right by "pale": the living pink goes 0.35 of the way to a cellar's white. Painted still: the
filth of the soles and the palms it walks on. Its colour is now its page's own (`OWN_MATTER`).

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`exham_troglodyte`, 2048 px a side), on one sheet of 2048 × 2136: 886
texels to the metre where the baked page had 86. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the
original's own colours (`exham_troglodyte_laid.jpg`). Cut along the picture's islands, its three levels have 8,760 / 3,936 / 1,806 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 682 kB (was 376).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted by code now, and nothing was mended: the picture is the generator's as it came. So the evened light, the pink drawn toward a
cellar's white and the filth the painter laid on the soles and the palms are off it; what is dark there is what Tripo AI painted, the dirt of the forearms,
the hands and the feet. The growth on the neck and the shoulders is stone grey with yellow-green crusts. The eyes are small, grey and unlit, and it has no
line in `src/data/eyeLights.ts`.

Seen and left: its hind parts and the backs of its legs are clean and a little pink, where the tale has the drove "wallowing in filth". If that is to be
mended, it goes into a mend of its picture (`tools/creatures/mends/`), not into `exham_troglodyte_paint.py`, which no texel it wears comes from.
