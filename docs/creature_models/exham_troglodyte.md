# The Exham troglodyte

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** No tale or place gives it a loincloth: it is gone, the hips
> caked with the warren's dirt instead. What follows is the sheet as built on 2026-12-02; where it names the loincloth, this note
> stands over it.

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
| how it goes | "The quadruped things", "descended as quadrupeds" | a gaunt man crouched on his knuckles | on all fours, on the backs of its folded fingers and its flat feet, the trunk carried level and the head held up; it rears onto its knees only to flail |
| its build | "fungous, flabby beasts", "evidently fattened", "the plump ... body" of what it feeds on | gaunt, the ribs showing | heavy and soft, the belly hanging, the limbs thick |
| a man | "in every case definitely human" | a man | a man's limbs, hands, feet and face: no muzzle, no claws, no hair on the body |
| its skin | "fungous" | bone-pale, bald | a man's skin gone pale in the dark, soft and blotched with grey-green and ochre growth over the back, shoulders and flanks; bald |
| its filth | "wallowing in filth", "stone pens" | | the pens' dirt up its legs and forearms and on its belly; the knuckles and soles black and horned |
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
