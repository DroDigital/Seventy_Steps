# Father Dagon

A colossus, 11 m, fought beside Mother Hydra in the flooded temple of Y'ha-nthlei (systems/seaBosses.ts). Remade on 2026-12-07 at
the author's word ("The bosses look ridiculous and not even scary, it's a lovecraftian horror soulslike experience after all.....
Try to use Tripo AI for them."): **his body was generated with Tripo AI on the author's account on 2026-12-07** (text to model,
task `01a24fc9-8fb2-78fa-9fff-fa416e8de2e0`, model `01a24fca-e030-717b-9a9f-51a71e817161`; rigged by Tripo, task
`01a24fd3-9d4e-740c-a0a1-c81762063f04`, model `01a24fd4-23f9-73db-aba2-5090443e6b50`), from the tale's words alone, and is no longer
grown from clay. Sources: `tools/creatures/creatures/father_dagon.py` (the skeleton fitted to that body, what the game reads of it),
`_paint.py` (his page), `_clips.py`, `_blows.py`, `_body.py`, `_fall.py` (his clips; the blows' numbers are the game's, unchanged),
`tools/creatures/tripo.py`, `tripo_body.py`, `glb_plain.mjs`, `tripo_paint.py` (shared with Mother Hydra).

## The tale's words

"Dagon" gives him one paragraph: "Vast, Polyphemus-like, and loathsome, it darted like a stupendous monster of nightmares to the
monolith, about which it flung its gigantic scaly arms, the while it bowed its hideous head and gave vent to certain measured
sounds." His features are the carvings': "damnably human in general outline despite webbed hands and feet, shockingly wide and
flabby lips, glassy, bulging eyes, and other features less pleasant to recall." He and Mother Hydra are the pair the Deep Ones "all
come from" ("The Shadow over Innsmouth"): kin, so one hide, one wetness, one palette family.

| | the tale says | the model does |
|---|---|---|
| the outline | "damnably human in general outline", "vast", "Polyphemus-like, and loathsome" | a man's outline grown to 11 m and gone wrong: the trunk thrown forward over bent legs, a sagging blotched belly, the bald head low before the shoulders |
| the arms | "its gigantic scaly arms" | long, heavy, scaled to the wrist, hanging below the knee |
| the head | "bowed its hideous head" | a bald, bruised, pallid man's head, carried low; it bows in his bellow, his stoop, his phase and his fall |
| hands and feet | "webbed hands and feet" | Tripo's long-fingered hands and broad feet (see "What I could not judge") |
| the lips | "shockingly wide and flabby lips" | a wide mouth hanging open, the lower lip slack and thick, the jaw on a bone of its own that works in `speak` and the bellow |
| the eyes | "glassy, bulging eyes" | two pale glassy balls standing out of the sockets, a dark pupil, a wet light on each |
| the skin | "scaly" | green scales down the arms, shoulders and legs; the trunk and the head bare, wet, greyish-green, mottled and bruised |

## How he was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured, face limit 150,000; idempotency key
`s7-dagon-a-20261207`), exactly:

> A colossal drowned sea-giant, the vast thing of H. P. Lovecraft's "Dagon", full body, standing upright in a symmetric A-pose, both arms held well away from the body, legs apart, mouth hanging slightly open. Damnably human in general outline, but vast, Polyphemus-like and loathsome, wrong in proportion: a gaunt starved giant, ribs and spine showing under waterlogged sagging skin, a sunken belly, a heavy hunched back, gigantic scaly arms far too long that hang below the knees, huge webbed hands with long fingers, broad webbed feet. A hideous hairless man-like head: shockingly wide and flabby lips drooping open over a dark mouth, two glassy bulging lidless dead eyes, clouded pale like a drowned corpse's, a flat ruined nose. Wet slimy skin covered all over in fish scales, dark olive green, paler sickly yellow-grey down the throat and belly, with dull purple bruise-like blotches. No hair, no clothing, no fins, no gills, no tail, no horns, no spines, no tentacles. Grim realistic dark horror creature, not cartoon, not cute.

Negative prompt: `cartoon, cute, toy, gorilla, ape, muscular bodybuilder, superhero, frog, clothing, armor, hair, fins, tail, tentacles, horns, base, pedestal`

**The candidates** (three generations, each prompt exactly as sent):

- `s7-dagon-a-20261207` (task `01a24fc9-8fb2-78fa-9fff-fa416e8de2e0`): **chosen**. The face is the tale's: a bald man's head, the
  wide open mouth with heavy lips, the glassy pale eyes standing out; the arms scaled, the belly sagging.
- `s7-dagon-b-20261207` (task `01a24fcc-e257-77d6-b813-4d2ff9a15542`): Webbed hands asked harder; the face came out a startled man's, less hideous, the body a gorilla's.

  > A colossal drowned sea-giant, the vast thing of H. P. Lovecraft's "Dagon", full body, standing upright in a symmetric A-pose, both arms held well away from the body, legs apart, mouth hanging slightly open. Damnably human in general outline, but vast, Polyphemus-like and loathsome, wrong in proportion: a hunched, heavy giant with a bloated sagging belly, ribs showing, loose wet folds of drowned flesh, gigantic scaly arms far too long that hang below the knees, huge webbed hands with wide webbing membranes between the long blunt fingers like a frog's, broad flat webbed feet. A hideous hairless earless man-like head: shockingly wide and flabby lips drooping open over a dark mouth, two glassy bulging lidless dead eyes, clouded pale like a drowned corpse's, a flat ruined nose. Wet slimy skin covered all over in coarse fish scales, on the back and shoulders and arms and legs, dark olive green, paler sickly yellow-grey down the throat and belly, with dull purple bruise-like blotches. Grim realistic dark horror creature, not cartoon, not cute.

  Negative prompt: `claws, talons, ears, cartoon, cute, toy, gorilla, ape, muscular bodybuilder, superhero, frog head, clothing, armor, hair, fins, tail, tentacles, horns, spikes, base, pedestal`

- `s7-dagon-c-20261207` (task `01a24fcf-8e99-74b7-bd07-13da0082e03d`): The lips asked as a grouper's: it gave a long hanging tongue the tale does not have.

  > A colossal drowned sea-giant, the vast thing of H. P. Lovecraft's "Dagon", full body, standing upright in a symmetric A-pose, both arms held well away from the body, legs apart. Damnably human in general outline, but vast, Polyphemus-like and loathsome, wrong in proportion: a hunched, heavy giant with a bloated sagging belly, ribs showing, loose wet folds of drowned flesh, gigantic scaly arms far too long that hang below the knees, ending in huge webbed hands like paddles, the long blunt fingers joined to their tips by thick skin webbing, and broad flat webbed feet like flippers. A hideous hairless earless man-like head on a thick short neck: a shockingly wide mouth stretching across the whole face, with thick flabby drooping wet lips like a grouper's hanging slack and open over a dark toothless mouth; two glassy bulging lidless dead eyes standing out of their sockets, clouded pale like a drowned corpse's; a flat ruined nose. Wet slimy skin covered all over in coarse fish scales, on the back and shoulders and arms and legs, dark olive green, paler sickly yellow-grey down the throat and belly, with dull purple bruise-like blotches. Grim realistic dark horror creature, not cartoon, not cute.

  Negative prompt: `claws, talons, nails, ears, teeth, cartoon, cute, toy, gorilla, ape, muscular bodybuilder, superhero, clothing, armor, hair, fins, tail, tentacles, horns, spikes, base, pedestal`

![the three candidates, textured and bare (Tripo's renders, taken from the downloads)](father_dagon_candidates.png)

**What I changed by hand** (the body itself is Tripo's, decimated to 20,000 / 9,000 / 4,000 triangles):

1. **The skeleton is fitted to the body** (the author's rule): the biped kit's 29 bones are put where Tripo's rig put its joints
   (`J` in `father_dagon.py`, read once from the rigged download by `tripo.Body.frame` and written down as numbers), and the skin is
   Tripo's weights carried onto them (`tripo.Fitted`).
2. **A jaw** Tripo's rig has not: the lower lip and chin (y 9.3 m down to 8.55 m before the throat) given to a jaw bone, eased at the
   edges, so the "flabby lips" part and the bellow works.
3. **The page brought to the kin's colours** (`tripo_paint.kin`): every hue swung three quarters of the way to one greyish-green and
   held dull, but for the mouth's red inside the lips, so he and Mother Hydra read as one hide; the hollows darkened by the mesh's own
   occlusion.
4. **The eyes repainted**: Tripo's yellow balls painted pale glass with a dark pupil and a wet light (`tripo_paint.eyes`), and the eye
   anchors put on them.
5. **His colour is his page's**: the build measures the page's own colour into the model (`meta.matter`, `OWN_MATTER`); the game tones
   him to his realm from that, not from his sprite's colour (`REVIEWED_MATTER`), and his wounds throw it. Toning a model from its
   sprite's colour, and turning a hue half way round to a realm's far from it, had swung a green page round the wheel: the cause of
   "grey with reddish blotches", and in the arena of a pink one. A model whose hue is far from its realm's is now crossed toward the
   realm's rather than turned (render/spriteTone.ts, 2026-12-07): in the arena he is grey with the realm's lavender over him, under
   Innsmouth's sky a blue-grey.

![his page](father_dagon_page.png)

![his head and shoulders, front, left, back (check.py, no game light)](father_dagon_head.png)

## Sheet (§12.1)

**Size and capsule**: 11 m high, 3.3 m in radius, both kept. The body stands 10.97 m to the crown as made.

**Bones**: 29, a plantigrade biped (`biped.py`, `jointed.py`) on Tripo's frame; the clips are keyed in a man's measures and grown 6.27
times (`S`). Parts (sixteen): hips, chest, head, jaw, each arm, forearm and hand, each thigh, shin and foot. Anchors: the eyes, muzzle,
mouth, brow, crown, chest, palms, webs, heels, balls, feet, knees. Nothing is severed. One chain: the jaw, slack. His hurt shape is baked
from the model (`node tools/creatures/hurt_bake.mjs father_dagon`: 27 capsules, 15 clips).

**The budget**: 20,000 / 9,000 / 4,000 triangles, one 1024 px page (36 texels to the metre, 41% of it used), 2,069,824 bytes, 21
clips, 2,161 frames.

**The stoop**: `stoop` (a loop) laid over whatever plays while systems/hurt.ts holds him open: bowed over his hands, the head low.

## Clips (§8)

`idle`, `walk` (his wade), `run`, `turn`, four `hurt_*`, `stagger` (`guardBreak` and `parried` borrow it), `death`, `arrive`, `phase`,
`stoop`, `speak`, and his seven blows, every one re-authored on the new body (its long hands and its forward-thrown trunk): the hands
carried wider and higher so the great clawed hands pass clear of each other, the head and the legs; the arms' two hands each going round
at the hit sphere's own pace; the stoop's frog squat with the hands set wider (`WIDE`).

## His blows (as decided; no number changed)

| blow | what strikes (`STRIKES`) | as the clip has it | the worst frame (check.py) |
|---|---|---|---|
| `dagon_arms` (84 f, hit 38..44, arc 110..-110) | palms, webs | gathered at his right, the trunk low; the right hand round from behind his right to before him (38..41), the left on from there to behind his left (41..44), each with the sphere | 88 cm inside |
| `dagon_monolith` (95 f, hit 43..48) | palms | both arms raised over him and brought down together, his weight after them | 1.97 m inside |
| `dagon_wake` (80 f, hit 32..40, arc 40..-40, reach 17.4 m) | `webR`, `palmR` | down on his left hand, the right webbed hand swept flat through the flood from his right to his left, as far out as the arm and the lunge reach | 6 cm outside the surface (15 allowed): the sphere is further out than he is long |
| `dagon_tide` (110 f, wave at 56) | (the wave) | drawn up, the arms wide; let fall onto both hands on 56 | no hit sphere |
| `dagon_bellow` (90 f, mind 34..50) | (the mind) | the head bowed, the jaw opened and half shut in a measure | no hit sphere |
| `dagon_wade` (114 f, carried 44..68) | palms, brow, chest | squatted into the flood, then thrown low and long, the arms out before him, caught on his hands | 4.22 m inside |
| `dagon_breach` (98 f, hit 48..54) | chest, palms | sunk to his arms, the trunk heaved up, the arms flung up and out | 9 m inside |

No on-screen line changed: each still says what he does (data/bossMovesDream.ts and the de, es, fr lines as they were).

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives the vast man's outline, the scaly arms, the bowed head, the wide lips, the glassy eyes, the dart, the arms about the
stone and the measured sounds. These are mine, for the author to strike:

1. **What Tripo added to the words**: the clawed long fingers, the bruised pallid head, the bare wet trunk, the sagging belly, the
   ears (asked against in two of the three prompts; the chosen one has small ones).
2. **The kin's palette**: his olive and Tripo's bruise-purples swung to the greyish-green the tale gives his kind, held dull.
3. **The eyes' wet light**, which keeps a little light of its own (a glassy eye catches the lantern).
4. **His carriage**: as Tripo made him, the trunk forward over bent legs, the head low.
5. **The jaw's bone** and every opening of it: `speak` (the lips and jaw working under his recorded lines, the head swung slowly), the
   bellow's five beats.
6. **The blows' staging** (the game had their numbers, not their shapes): the monolith's two arms brought down together; the wake's
   hand swept from a lunge onto the other hand; the tide's fall of his bulk; the breach heaved up out of the flood; the dart's squat.
7. **The stoop, the fall, the phase and the coming** as the previous sheet had them, re-keyed on this body; the stoop's hands now set
   wide outside his long fingers' reach of each other.

## Proof (§13)

`build.py father_dagon`: seams clean, every clip clear of itself (the deepest touch 1.2 cm, in `phase`; 1.5 allowed). `check.py
father_dagon`: clean. In the game (`?spawn=father_dagon`, the photograph tool at `--gap 16 --dist 30 --h 6 --aim 5`; the model is on
the left, his old sprite on the right, the investigator before them for scale, a man's height):

![in their own temple, Y'ha-nthlei's `temple` room in its sea mist, as the game brings them up when the investigator comes in (a new game, the investigator set down in the room and the scene held once they have risen; the photograph tool cannot do this, so a scratch script did): from the room's end, low by the investigator's lantern, then close on Mother Hydra and on him](father_dagon_hall.png)

![by the arena's moon: front, three quarters, left, back, right, three quarters behind](father_dagon_turn_moon.png)

![by the investigator's lantern, the same six](father_dagon_turn_lantern.png)

![his seven blows, three frames of each in its hit window, seen from before him with the fight's volumes drawn (red: the blow's hit sphere, and its girdle along the window; amber: his model's parts; green: where he is wounded): arms, monolith, wake, tide, bellow, wade, breach, row by row](father_dagon_strike.png)

![in motion: the wade (walk) from his left, the stoop, the coming (arrive), and the arms' sweep frame by frame from before him](father_dagon_acts.png)

Four passes of looking: (1) under the arena's moon he read magenta-pink: the game toned his green page by the arena's lavender the
long way round the wheel; he is now toned from his own colour and crossed, not turned, toward a far realm's (above). (2) The two read as kin (one greyish-green hide, one wetness), his face
a drowned man's, wide-mouthed; Tripo's yellow eyes repainted glass. (3) The strikes with the fight's volumes and the clips in motion
strips: the hands in their spheres, nothing through the body. (4) In his own temple, in the sea mist by the lantern: a bowed
black bulk three storeys over the investigator, the great hands hanging to his knees, Mother Hydra's pale eye beside him; there his
face does not read at the room's length, only his shape: the dread is in the size and the dark, as in the tale.

## What I could not judge

- **His hands.** Tripo gave him long clawed fingers; the webs the tale gives are faint in its texture and not modelled between the
  fingers. Asking harder (`s7-dagon-b`, `-c`) did not bring them without spoiling the face.
- **The temple's light.** In Y'ha-nthlei's room they are nearly silhouettes (the room's sea-mist light, a new game's hour); I did not
  try other hours there, nor see him in the flood his own blows raise but in the arena.
- **Motion in play.** I looked at frame strips, not a played fight.
- **The wake** reaches the sphere's near surface only (6 cm outside it at its worst, inside the gate's 15 cm): the volume is further
  out than his arm and lunge.
