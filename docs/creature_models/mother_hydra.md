# Mother Hydra

A colossus, 10.5 m; one fight with Father Dagon (`src/systems/seaBosses.ts`). Remade on 2026-12-07 at the author's word ("The bosses
look ridiculous and not even scary, it's a lovecraftian horror soulslike experience after all..... Try to use Tripo AI for them."):
**her body was generated with Tripo AI on the author's account on 2026-12-07** (text to model, task
`01a24fd3-99b1-7496-b74f-098318080b07`, model `01a24fd4-de9f-7328-a9ed-4b419a94e095`; rigged by Tripo, task
`01a24fd6-7110-72cd-a359-6e9aea1b8f93`, model `01a24fd6-d22d-7e53-ac47-109d1a4c14e4`), from the tale's words alone, and is no longer
grown from clay (`mother_hydra_clay.py` is gone). Her files: `tools/creatures/creatures/mother_hydra.py` (the skeleton fitted to that
body), `_paint.py`, `_poses.py`, `_clips.py`, `_blows.py`, `_fall.py`; shared with Father Dagon: `tools/creatures/tripo.py`,
`tripo_body.py`, `glb_plain.mjs`, `tripo_paint.py`. Her blows' data: `src/data/bossMovesDream.ts` (unchanged).

## The tale's words

Of her, one sentence, Zadok Allen's ("The Shadow over Innsmouth"): "...the children shud never die, but go back to the Mother Hydra an'
Father Dagon what we all come from onct..." She is what the Deep Ones "all come from", so she has the body the tale gives her kind:

> "I think their predominant colour was a greyish-green, though they had white bellies. They were mostly shiny and slippery, but the
> ridges of their backs were scaly. Their forms vaguely suggested the anthropoid, while their heads were the heads of fish, with
> prodigious bulging eyes that never closed. At the sides of their necks were palpitating gills, and their long paws were webbed. They
> hopped irregularly, sometimes on two legs and sometimes on four. I was somehow glad that they had no more than four limbs."

> "...the bobbing heads and flailing arms..."; "...the ground almost shaking with their alien-rhythmed footfalls..."; "croaking, baying
> voices"; "half ichthyic and half batrachian in suggestion".

| | the tale says (of her kind) | the model does |
|---|---|---|
| her body | "vaguely suggested the anthropoid"; "no more than four limbs" | a hunched anthropoid at 10.5 m, two arms, two legs, one head; no tail, no tentacle, no second head |
| her head | "the heads of fish, with prodigious bulging eyes that never closed" | a dead fish's head set low on the shoulders, a wide mouth of needle teeth, two great pale lidless balls |
| her gills | "At the sides of their necks were palpitating gills" | red frills at the neck's sides, on bones of their own that never rest |
| her paws | "their long paws were webbed" | long scaled arms to long paws below the knee; webbed broad feet |
| her hide | "a greyish-green, though they had white bellies ... shiny and slippery, but the ridges of their backs were scaly" | greyish-green, wet, the belly pale; a ridge of spined scales down the back; crusted with sea growth on the shoulders |
| how she goes | "hopped irregularly, sometimes on two legs and sometimes on four" | crouched on two legs, hopping; down onto all four in her stoop, her phase, her arrival and her going under |

## How she was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured, face limit 150,000; idempotency key
`s7-hydra-d-20261207`), exactly:

> A colossal ancient fish-headed sea-giant, the Mother Hydra of H. P. Lovecraft's "The Shadow over Innsmouth", mother of the Deep Ones, full body, standing upright on two human-like legs with flat feet, in a symmetric A-pose, both arms held well away from the body, legs apart. Her body vaguely suggests the anthropoid: a hunched, heavy, loathsome giant with a bloated sagging white belly, ribs showing, loose wet folds of drowned flesh, gigantic scaly arms far too long that hang below the knees, huge long webbed paws, broad flat webbed feet. Her head is the head of a dead deep-sea fish set low between the shoulders with no neck: gaunt and bony, the wet skin stretched over the skull, sunken cheeks; prodigious bulging lidless dead eyes that never close, filmed over grey-white with no pupils, like a rotting fish's; a horribly wide gaping fish mouth with slack flabby lips and rows of long thin needle teeth; palpitating gill slits grown to ragged dark red frills at the sides of the neck. Skin greyish-green, shiny, wet and slippery, with a white belly; the ridge of her back scaly, coarse fish scales down the spine and over the shoulders and arms; old scars, barnacles and sea growth crusted on the shoulders. Human-like hips and buttocks. Grim realistic dark horror creature, not cartoon, not cute.

Negative prompt: `tail, fin, lizard, reptile, dinosaur, crocodile, digitigrade legs, pupils, cartoon, cute, toy, googly eyes, pond frog, toad, smiling, friendly, muscular bodybuilder, clothing, armor, hair, tentacles, extra heads, extra limbs, wings, horns, base, pedestal`

**The candidates** (four generations, each prompt exactly as sent):

- `s7-hydra-a-20261207` (task `01a24fc9-a5aa-7542-b410-e497629c73bd`): It grew a tail and lizard's legs.

  > A colossal ancient Deep One, the Mother Hydra of H. P. Lovecraft's "The Shadow over Innsmouth", full body, standing upright in a symmetric A-pose, both long arms held well away from the body, legs apart, mouth gaping slightly open. Her form vaguely suggests the anthropoid, but her head is the head of a deep-sea fish set low between the shoulders with no neck: prodigious bulging lidless dead eyes that never close, a horribly wide gaping fish mouth with rows of thin needle teeth, palpitating gill slits grown to ragged frills at the sides of the neck. Long arms ending in long webbed paws that hang below the knees, broad webbed feet. Ancient, vast and bloated: a swollen sagging white belly, loose wet folds of hide, thin starved limbs, old scars, barnacles and sea growth crusted on the shoulders and down the back. Skin greyish-green, shiny and slippery, with a white belly; the ridge of her back scaly, a row of coarse scaled plates down the spine. No tentacles, no second head, no tail, no hair, no clothing, no breasts. Grim realistic dark horror creature, not cartoon, not cute.

  Negative prompt: `cartoon, cute, toy, pond frog, toad, smiling, friendly, muscular bodybuilder, clothing, armor, hair, tentacles, tail, extra heads, extra limbs, wings, base, pedestal`

- `s7-hydra-b-20261207` (task `01a24fcc-cfaf-7e16-ad1e-2e2688ca289c`): A frog's head with round toy eyes: not frightening.

  > A colossal ancient fish-headed sea-giant, the Mother Hydra of H. P. Lovecraft's "The Shadow over Innsmouth", mother of the Deep Ones, full body, standing upright on two human-like legs with flat feet, in a symmetric A-pose, both arms held well away from the body, legs apart. Her body vaguely suggests the anthropoid: a hunched, heavy, loathsome giant with a bloated sagging white belly, loose wet folds of drowned flesh, gigantic arms far too long that hang below the knees, huge long webbed paws with wide webbing membranes between the fingers, broad flat webbed feet like a frog's. Her head is the head of a deep-sea fish, wide and blunt, set low between the shoulders with no neck: two prodigious bulging round lidless dead eyes at the sides of the head, clouded and pale, a huge downturned gaping fish maw with rows of thin needle teeth, ragged palpitating gill slits at the sides of the neck. Skin greyish-green, shiny, wet and slippery, with a white belly; the ridge of her back scaly, coarse fish scales down the spine and over the shoulders and arms; old scars, barnacles and sea growth crusted on the shoulders. Human-like hips and buttocks. Grim realistic dark horror creature, not cartoon, not cute.

  Negative prompt: `tail, lizard, reptile, dinosaur, digitigrade legs, cartoon, cute, toy, pond frog, toad, smiling, friendly, muscular bodybuilder, clothing, armor, hair, tentacles, extra heads, extra limbs, wings, horns, base, pedestal`

- `s7-hydra-c-20261207` (task `01a24fcf-a753-7d73-aa22-762aa30bb30a`): Better, but still a cartoon's face.

  > A colossal ancient fish-headed sea-giant, the Mother Hydra of H. P. Lovecraft's "The Shadow over Innsmouth", mother of the Deep Ones, full body, standing upright on two human-like legs with flat feet, in a symmetric A-pose, both arms held well away from the body, legs apart. Her body vaguely suggests the anthropoid: a hunched, heavy, loathsome giant with a bloated sagging white belly, loose wet folds of drowned flesh, gigantic arms far too long that hang below the knees, ending in huge long webbed paws like paddles, the fingers joined to their tips by thick skin webbing, and broad flat webbed feet like flippers. Her head is the head of a dead deep-sea fish, an anglerfish or viperfish, wide and blunt, set low between the shoulders with no neck: two prodigious bulging lidless eyes at the sides of the head, blank, milky and clouded with no pupils, like a rotting fish's; a mouth far too wide, a gaping downturned maw crowded with long thin translucent needle fangs; ragged palpitating gill slits and red gill frills at the sides of the neck. Skin greyish-green, shiny, wet and slippery, with a white belly; the ridge of her back scaly, coarse fish scales down the spine and over the shoulders and arms; old scars, barnacles and sea growth crusted on the shoulders. Human-like hips and buttocks. Grim realistic dark horror creature, not cartoon, not cute.

  Negative prompt: `tail, lizard, reptile, dinosaur, crocodile, digitigrade legs, claws, talons, pupils, cartoon, cute, toy, googly eyes, pond frog, toad, smiling, friendly, muscular bodybuilder, clothing, armor, hair, tentacles, extra heads, extra limbs, wings, horns, base, pedestal`

- `s7-hydra-d-20261207` (task `01a24fd3-99b1-7496-b74f-098318080b07`): **chosen**. The fish's head with the bulging dead eyes, the
  needle teeth, the red frills at the neck, the white belly, the long webbed paws, the scaled ridge: the tale's every word, and the
  most frightening of the four.

![the four candidates, textured and bare (Tripo's renders, taken from the downloads)](mother_hydra_candidates.png)

**What I changed by hand** (the body itself is Tripo's, decimated to 19,000 / 9,000 / 3,600 triangles):

1. **The skeleton fitted to the body**: the biped kit's bones put where Tripo's rig put its joints (`J`, at a man's measure, grown
   K = 10.5 / 1.8 times), the skin Tripo's weights carried onto them.
2. **A jaw, two gills and a throat** Tripo's rig has not: the lower jaw and the frills given bones of their own (`gillL`, `gillR`,
   `throat`), so the gills palpitate on their chains and the jaw opens to spit and call.
3. **The page brought to the kin's colours** (`tripo_paint.kin`): Tripo painted her back a slate blue; every hue swung to the one
   greyish-green and held dull, but for the reds of the gills and the mouth, so she and Father Dagon are one hide.
4. **The eyes**: Tripo's pale balls kept, with a wet light on each.
5. **Her colour is her page's**: the build measures it into the model (`meta.matter`, `OWN_MATTER`); the game tones her to her realm
   from that, not from her sprite's colour (`REVIEWED_MATTER`), and her wounds throw it. The previous page had to be bent to her old
   sprite's colour because the game toned every model by its sprite's; it no longer is. A model whose hue is far from its realm's is
   crossed toward the realm's rather than turned (render/spriteTone.ts, 2026-12-07): in the arena she is grey with its lavender over
   her, under Innsmouth's sky a blue-grey.

![her page](mother_hydra_page.png)

![her head and shoulders, front, left, back (check.py, no game light)](mother_hydra_head.png)

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): 10.5 m high, 3.15 m in radius.

**How she is made at her size**: the kits hold a man's metres, so her joints and every clip are written for a body 1.8 m tall and made
K times as great; the gates are not, so she is held about six times as strictly for her size.

**Bones** (32): the biped's, a jaw, and `gillL`, `gillR`, `throat` on chains that never rest. Parts (16): hips, chest, head (with the
gills), jaw (with the throat), each arm, forearm and hand, each thigh, shin and foot. Anchors: the eyes, `muzzle`, `mouth`, `brow`, the
gills, the palms, `clawL`, `clawR` (the first fingers' tips), heels, balls, feet, knees, `belly`. Nothing is severed. Her hurt shape is
baked from the model (`node tools/creatures/hurt_bake.mjs mother_hydra`: 29 capsules, 16 clips).

**The budget**: 19,000 / 9,000 / 3,600 triangles, one 1024 px page (33 texels to the metre, 31% of it used), 2,070,120 bytes, 22 clips,
1,864 frames.

## Clips (§8)

`idle`, `walk` and `run` (the hop), `turn`, four hurts, `stagger`, `death`, her eight blows, `stoop`, `speak`, `phase`, `arrive`, every one
re-authored on the new body: on all four (`four`) the feet set wider and further on so Tripo's long heels stay clear of her haunches; the
clasp closed in the middle of its volume, far before her head; the sweeps turned part of the way by the trunk and the rest by the arm,
the feet stepping round under her at the far end, the paw turned flat at the wrist; the spit's lean shallower, so her mouth is where the
water leaves without lifting her off her feet.

## Her blows (as decided; no number changed)

| move | frames | strikes on | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `hydra_clasp` | 93 | 41 to 47 | reach 8.29 m, radius 3.87 m, arc 30..-30 | palms | 84 cm inside (the paws close 8.1 to 8.5 m out: the volume's middle) |
| `hydra_hop` | 100 | 46 to 54, carried 40 to 54 | about her, radius 6.08 m | feet, belly, palms | 3.14 m inside |
| `hydra_paws` | 60 | 38 to 50 | reach 12.16 m, radius 3.87 m, arc 100..-100 | `clawR`, `palmR` | 2.35 m inside: the claws 10.8 to 11.3 m out (they were 9.3 m: the inner edge) |
| `hydra_paws_2` | 70 | 18 to 30 | the same, arc -100..100 | `clawL`, `palmL` | 2.35 m inside |
| `hydra_spawn` | 94 | marks on 40 | three marks | (her call, `mouth`) | the ground strikes |
| `hydra_spit` | 77 | looses on 36 | two bolts | `mouth` | 0 cm from where the bolt leaves |
| `hydra_depths` | 83 | none | she goes under | `chest` | none |
| `hydra_depths_burst` | 73 | 16 to 22 | about her, radius 8.93 m | palms, claws | 1.22 m inside |

No on-screen line changed: each still says what she does.

## Invented, fitting (the author's rule of 2026-12-07)

The tale describes nothing of her, so everything is grown from what it says of her kind:

1. **What Tripo added to the words**: the needle teeth, the sea growth on the shoulders, the spines down the back's scaled ridge, the
   thin starved limbs under a heavy trunk, the red of the frills.
2. **The kin's palette**: Tripo's slate-blue back swung to the greyish-green, held dull; the reds of the gills and mouth kept.
3. **The eyes' wet light**, which keeps a little light of its own.
4. **The jaw's, the gills' and the throat's bones** and their motion: the gills palpitate on chains, the throat fills before she spits
   or calls.
5. **Her blows' staging** (the tale gives her none): the clasp of both paws on the ground before her; one long arm swept flat round her
   and then the other back, the feet stepping round under her; the hop that lands on all four; the call with the gills stood out; the
   gout of sea-water from the wide mouth; going under and rising with the arms flung out.
6. **Her motion**: the breath, the turn, the flinches, the stagger, the arrival from all four, the fall turning under, the stoop on all
   four as a frog sits.

## Proof (§13)

`build.py mother_hydra`: seams clean, every clip of the twenty-two clear of itself. `check.py mother_hydra`: clean (two notes:
`guardBreak` and `parried` play `stagger`). In the game (`?spawn=mother_hydra`, the photograph tool at `--gap 16 --dist 30 --h 6
--aim 5`; the model on the left, her old sprite on the right, the investigator before them for scale, a man's height):

![in their own temple, Y'ha-nthlei's `temple` room in its sea mist, as the game brings them up when the investigator comes in (a new game, the investigator set down in the room and the scene held once they have risen; the photograph tool cannot do this, so a scratch script did): from the room's end, low by the investigator's lantern, then close on her and on Father Dagon](father_dagon_hall.png)

![by the arena's moon: front, three quarters, left, back, right, three quarters behind](mother_hydra_turn_moon.png)

![by the investigator's lantern, the same six](mother_hydra_turn_lantern.png)

![her eight blows, three frames of each in its hit window, seen from before her with the fight's volumes drawn (red: the blow's hit sphere, and its girdle along the window; amber: her model's parts; green: where she is wounded): clasp, hop, paws, paws_2, spawn, spit, depths, depths_burst, row by row](mother_hydra_strike.png)

![in motion: the hop (walk) from her left, the stoop, the coming (arrive), and the paws' sweep frame by frame from before her](mother_hydra_acts.png)

Four passes of looking: (1) under the arena's moon she read teal-blue: toned by her page's own colour the long way to the arena's
lavender; she is now toned from her own colour and crossed, not turned, toward a far realm's. (2) The pair read as kin; her head, the bulging dead eyes and the needle teeth read at 30 m. (3)
The strikes with the fight's volumes and the clips in motion strips: the claws in the sweep's middle, nothing through the body. (4)
In her own temple, in the sea mist by the lantern: a hunched black shape with a fish's head thrust forward and one pale lidless eye
catching the light, the long paws hanging past her knees beside Father Dagon's bulk; at the room's length her teeth and gills are
lost, the eye and the outline carry her.

## What I could not judge

- **Her hall's light.** In Y'ha-nthlei's room she is nearly a silhouette (the room's sea-mist light, a new game's hour); I did not
  try other hours there.
- **The webs.** Tripo's paws are long and clawed; the webbing is in the texture more than in the shape.
- **Her page is little used** (31%): Tripo's own unwrap, kept; a tighter pack would sharpen her.
- **Motion in play**: frame strips only, no played fight.

## Rework (2026-12-20, rework 1)

The author, of the body above: it reads as a pale near-twin of Father Dagon, a Deep One with a fish's face, where the pictures of
her show a sea matron with frills, fins and many tendrils or heads, nothing like Dagon's outline. The tale names her once and gives
her no body, so the pictures decide it, and what the tale leaves unsaid is invented where it fits. This overrides the review's
decision of 2026-12-06 (docs/CREATURE_REVIEWS.md §12: "a Deep One's body at her size"). Everything above this heading describes
the body she had until this rework.

### Reference synthesis

Pictures of Mother Hydra by eighteen artists were studied, from two sites (DeviantArt's search and ArtStation's; kept in the
scratchpad, never committed), each one a picture that clearly shows her: on DeviantArt Owlxea, novablast, JasonEngle,
zombiequadrille, Blabyloo229, stephense (two), keithdraws, Pickmans-Model, DarkMask, purplerhino, Astanael and yagimudsuki; on
ArtStation Jason Engle's painting again, Adam Duff, JaeHyeon Lee, Daniel Marco, Domenic Betters and DrSGrowth. About a hundred
more were looked at and left out (pages of a grimoire, blurred or filtered pictures, cartoon characters of the same name, the comic
books' Hydra). The design keeps what the clearest of them share:

- **A matron, not a wader.** A gaunt woman's upper body, scaled, with a pale belly and bust (Owlxea, Jason Engle, stephense,
  Daniel Marco, DrSGrowth, yagimudsuki). Nothing of a man's bent-legged outline.
- **No legs: a mass of tendrils.** Below the hips her body is a mass of long tentacles (Jason Engle, Daniel Marco, keithdraws,
  Domenic Betters, Adam Duff's trailing skirt of them). Here she stands and walks on eight great ones, arched from under a ragged
  skirt of fins, their ends trailing on the temple's floor; the ground under her skirt, among them, is free.
- **The head.** A deep-sea fish's: a wide mouth of needle teeth and huge pale lidless eyes (Owlxea, keithdraws' anglerfish maw,
  JaeHyeon Lee), the tale's "prodigious bulging eyes that never closed" kept from her kind.
- **Frills and fins.** A tall crest of fin spines on the head and down the back (Pickmans-Model's great fans, purplerhino's crest,
  Domenic Betters' spines, zombiequadrille's idol), frilled gills at the sides of the neck (the tale's "palpitating gills"), fins
  along the forearms (Owlxea), a skirt of ragged fins at the hips (yagimudsuki, JaeHyeon Lee).
- **Tendrils for hair** (Jason Engle, stephense, Daniel Marco, DrSGrowth, Adam Duff's cloud of them).
- **Long clawed, webbed arms**, held wide (Owlxea, Jason Engle, stephense, keithdraws): they keep her clasp and her two sweeps.
- **Many heads, held back.** novablast, Astanael and Blabyloo229 give her many heads on long necks, and her name asks for them.
  She keeps them out of sight until her second phase (below).
- **Colour.** A dark sea-green back and arms, a bone-pale belly and bust, red in the fins, the gills and the mouth (Owlxea,
  stephense, yagimudsuki), small cold lights along the crest and the tendrils (novablast, stephense). Father Dagon is a
  greyish-green man's shape with a blotched belly; she shares his sea and nothing of his outline.
- **What makes her frightening.** She towers on a cage of tendrils the investigator must walk in among to strike her, the crest
  and the wide arms spread over him; and at half her life the necks come out.

### Her second phase (docs/PHASE_CHANGES.md)

Read from the pictures and her name: at half her life she hunches and clutches herself, shuddering, and four long necks that end
in eels' heads, their toothed jaws gaping, tear out of her back and sides in turn, each on its own beat with ichor at its root;
then she rises taller with the arms flung wide, the crest and the gills flared and the necks reared about her. Nothing is swapped:
the necks lie drawn into her body until each breaks out, and they stay out and move through every clip of her second phase.

### Parts

Three parts generated alone with Tripo AI on the author's account (text to model; the prompts and tasks are listed under "Built",
below), in one palette, and what joins them built in code:

- **p1, the matron**: head, crest, gills, hair, torso, arms and the skirt of fins, ending under the hips.
- **p2, a tentacle**: laid along each of the eight great tendrils (`tools/creatures/tube_dress.py`, as Wilbur Whateley's feelers).
- **p3, a neck with a head**: laid along each of the four necks of her second phase (asked for with a lamprey's round mouth;
  Tripo made an eel's head with gaping toothed jaws and red eyes, which was kept: it reads better from the floor).

### Built

**The three Tripo parts** (text to model, family `hd`, `v3.5-20261108`, textured; one generation each on 2026-12-20, no retry):

| part | idempotency key | task | model |
| --- | --- | --- | --- |
| p1, the matron | `s7-hydra-matron-p1-20261220` | `01a29317-221d-7d4e-afe2-6c97b98b51c3` | `01a29319-35ba-771e-b6c3-6e272f135491` |
| p2, a tentacle | `s7-hydra-tendril-p2-20261220` | `01a29317-603f-7827-9f25-1083f4a9d8f5` | `01a29318-a6f4-7b40-89a4-9c807d076003` |
| p3, a neck with a head | `s7-hydra-neck-p3-20261220` | `01a29317-6cb5-7545-9bfc-c17113796a46` | `01a29318-68c4-742c-8599-e88dfba12b88` |

- **p1's prompt**: "The upper body of Mother Hydra, a towering deep-sea horror matron, sea goddess of the fish-people, from the hips
  up only, ending below the hips in a wide ragged skirt of red fin membranes and frills, no legs. A gaunt, sinewy woman's torso
  covered in dark sea-green scales on the back, shoulders and arms, with a bone-pale scaled belly and chest. Two very long thin
  arms held straight out wide to the sides away from the body, with red fin frills along the forearms and huge webbed hands with
  long hooked black claws. The head of a deep-sea anglerfish: a wide gaping mouth full of long needle teeth, two huge pale bulging
  lidless eyes, frilled red gills at the sides of the neck, a tall crest of long fin spines joined by red membrane standing on the
  head and running down the back, and thick tendrils hanging from the head like hair. Small cold glowing spots along the crest.
  Symmetrical front-facing pose, standing upright. Dark, menacing, realistic, wet skin." Not wanted: "legs, feet, knees, tail,
  tentacles below the skirt, cartoon, cute, toy, chibi, clothing, armour, jewellery, crown, staff, weapon, trident, multiple heads,
  pedestal, stone base, ground, rocks, water".
- **p2's prompt**: "A single long sea-monster tentacle laid out straight along its length, thick at the root and tapering steadily
  to a thin pointed tip. Dark sea-green scaled skin on its upper side, slightly wet, with a low ragged red fin frill running along
  the top; a bone-pale underside with two rows of round pale suckers. A few small cold glowing spots along its sides. No base, no
  ground. Lovecraftian deep-sea horror, realistic, isolated object." Not wanted: "whole octopus, squid body, head, mouth, teeth,
  multiple tentacles, curled, coiled, spiral, cartoon, cute, base, pedestal, ground plane".
- **p3's prompt**: "A single long eel-like neck laid out straight along its length, thick at the root and tapering a little, ending
  in a round lamprey mouth: a wide open ring of swollen blood-red lips set with circles of long needle teeth around a dark red
  throat. Dark sea-green scaled skin, slightly wet, with a bone-pale underside and a low ragged red fin frill running along the
  top. No eyes, no jaw, no suckers along its length, no base, no ground. Lovecraftian deep-sea horror, realistic, isolated object."
  Not wanted: "whole animal, body, fish tail, eyes, jaws, octopus, squid, suckers along the arm, multiple tentacles, curled,
  coiled, spiral, cartoon, cute, base, pedestal, ground plane".

**The sounds of her change of phase** (ElevenLabs sound effects v3, prompt influence 0.5, two takes each, 8.3 credits a take, on
the Starter plan; trimmed, faded 40 ms, peak -1.5 dBFS, mono 96 kbps; `public/audio/sfx`, credited in `public/audio/CREDITS.md`):

- `flesh_strain1/2`: "Thick wet hide and muscle stretching and straining over something large pushing out from inside a great sea
  creature's back, gristle creaking, sinews groaning, a muffled wet bubbling under the skin, body horror, close perspective, 1
  second, no music, no voices" (frame 8 of `phase`).
- `flesh_tear1/2`: "A thick eel-like neck tearing out through the wet flesh of a huge sea creature's back, slimy hide ripping open
  with a sharp wet burst and a gush of thick fluid spattering into shallow water, visceral body horror, close perspective, 0.9
  seconds, no music, no voices" (frames 37, 49, 61, 73: one for each neck).
- `neck_lash1/2`: "A long heavy wet eel body whipping out through the air and lashing, a fast slick whoosh with a spray of slime
  and water flung off it, then a wet slap, close perspective, 0.8 seconds, no music, no voices" (frames 50 and 74).
- `eel_hiss1/2`: "Four huge moray eels gaping and hissing together, a chorus of harsh wet rasping hisses and a gargling shriek
  from deep throats, rising fast and menacing, water dripping from their jaws, monstrous, 1.6 seconds, no music, no words" (frame
  104, as she rises; her own cry at 98).

**The body as built**: 31,600 triangles over three levels (19,000, 9,000 and 3,600), 146 bones, 39 clips (3,067 frames),
3,559,800 bytes; one 1024 px page at 30 texels to the metre, 31% of it used. (Triangles, file and pictures now: the last section.)

**Her blows on the new body** (`python3 -I tools/creatures/check.py mother_hydra`; a negative figure is how far inside the
game's volume the part that strikes is at its worst frame; the table above, "Her blows (as decided)", is the old body's):

| move | frames | strikes on | what strikes (`STRIKES`) | the worst frame |
|---|---|---|---|---|
| `hydra_clasp` | 93 | 41 to 47 | palms, claws | 110 cm inside |
| `hydra_hop` | 100 | 46 to 54 | the eight tendrils' planted joints, the skirt's hem | 326 cm inside |
| `hydra_paws` | 60 | 38 to 50 | right claw, right palm | 2 cm outside (15 allowed) |
| `hydra_paws_2` | 70 | 18 to 30 | left claw, left palm | 2 cm outside (15 allowed) |
| `hydra_spawn` | 94 | marks on 40 | (her call) | the ground strikes |
| `hydra_spit` | 77 | looses on 36 | mouth | 0 cm from where the bolt leaves |
| `hydra_depths` | 83 | none | she goes under | none |
| `hydra_depths_burst` | 73 | 16 to 22 | palms, claws, the tendrils' planted joints | 430 cm inside |
| `hydra_eels` | 52 | 38 to 44 | the upper necks' jaws (`maw0`, `maw1`) | 77 cm inside |
| `hydra_eels_2` | 64 | 18 to 24 | the lower necks' jaws (`maw2`, `maw3`) | 64 cm inside |

**The eels' bite** (`hydra_eels`, then `hydra_eels_2`; her second phase only; the author, asked whether the eels should have a
blow of their own with its own damage, timing and place in her script: "yes"). She draws back and rears with all four necks
standing, throws herself down onto her claws, and the upper pair strikes out before her (a sphere of 2.76 m at 6.4 m, 24
damage, 34 frames of warning); then, as she heaves herself up, the lower pair snaps down at her feet, one head to each side
(3.43 m at 3.6 m, 17 damage, 18 frames after the first). The first is stepped aside from; the second punishes rolling in under
her. Weight 2 of 9 in her second phase's script. `npm run audit` was not run, so docs/BALANCE.md does not count it yet.

**Her health** is 2,100 (it was 1,550): on eight tendrils she is reached at once from any side, and the balance bot felled
her in 32 s, under her tier's 35; at 2,100 her fight is as before the new body, 49 s and 0.30 lives (was 47 s and 0.30).

**Her footfalls**: `walk` and `run` mark the frame each of the eight tendrils comes down (`plant0`..`plant7`), so the game's
prints, the rings in the flood and the steps' sounds fall where each lands, rippling from her front to her back.

**Her tendrils' ends at rest** lie a little open (not curled round to the next tendril), so the floor between two tendrils is
clear at her rim and the investigator walks in among them; a clip's own keyed curl is as it was.

**Her hands**: each has three clawed fingers of two bones and a thumb of one, moved one after another (the author: "add bones to
her fingers, so they look better animated when attacking"). A hand's facing is keyed for what it does (the palm leading a sweep,
down on a slam), and the arm's solve holds it to what a wrist can do (the author, of a coiled pose: "her hands are weirdly
flipped"): no more than 88 degrees off its forearm's line, no more than 105 turned about it, the forearm rolling with it.

**What is named loose** (said by the build, never a fault; the author: "those selfhits are not even noticable, so leave them and
keep it as a decision"): the skirt's leaves, the tendrils' curled ends, the first three bones of each tendril with the foot of
her trunk under the skirt's hem, and the crest's spines and hair. Her arms, hands, head, trunk, the standing part of each tendril
and every neck are held to the gate.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 15 blows (each phase's taken apart), 15 were quicker than a body of 10.5 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `hydra_hop`
lands on frame 135 (was 46), `hydra_clasp` lands on frame 100 (was 41), `hydra_depths_burst` lands on frame 71 (was 16).

Heard: her stride through water, her breath, the leap and the fall of all of her, the arms heard coming, the eels' hiss and
their snap.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`mother_hydra_torso_1792` (1792 px), `mother_hydra_neck_960` (960
px)), on one sheet of 4096 × 3976: 136 texels to the metre where the baked page had 32. The pieces laid on it many times, and the triangles that no cut could
put right, 52 % of its surface, wear a picture sampled anew from the originals' own colours (`mother_hydra_laid.jpg`). Cut along the pictures' islands, its
three levels have 46,876 / 26,987 / 12,286 triangles (they had 19,000 / 9,000 / 3,600); shape, bones, clips and hurt shapes are as they were. The file is
5,638 kB (was 3,600). What no generator made of it, 5 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put
right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/mother_hydra.py`): Her back and arms came out a blue
near violet, the scales of her breast an emerald that nothing else on her has; the reds of fins and mouth and the bone of the belly are left alone. Her hide
came near black, and the green of it was seen on its gleams alone: it is let up by a quarter, and the plates of her “white belly” a little, and made one bone.
“Prodigious bulging eyes that never closed”: the balls came the grey of old glass, and are let up until they are found in the dark, one small wet light on
each. The eel's yellow belly is as pale as hers and its blue back is hers; the red of the mouth stays. Its tail half was cut away (mother_hydra_pieces.CUT):
what was its middle is rooted in her back, and is a little darker there; the shade its own coils had left on it in dark patches is out. (No more than a
little: a ring of it wears the hide from nearer the head, which is not darkened, and half as dark the two met in a torn edge. The dark between her shoulders
is the game's own.) Turquoise as painted china: the scales take her back's hue, their lights and darks and the gold of the suckers' rims stay. “They were
mostly shiny and slippery”: each scale has its wet edge, and the gaps between them are as dark as they are deep.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The torso, the eight tendrils and the four necks each have a picture of their own, and the mend brings all three to one sea-green hide with a bone-pale belly.
Her eyes are the generator's own pale balls: the old painter's marks lay on the one ball alone and are let go (`DROPPED` in `mother_hydra_wear.py`). Both keep
a little light of their own, the wet of them most, and they throw the lantern back besides (`src/data/eyeLights.ts`, `shine`). Her painter still lights the
red of the necks' heads faintly, their eyes and the flesh of their open mouths with them. The eel its necks are dressed in had lain curled. Where it was
straightened a slanting ring of its hide behind the head was drawn out to four times its length, in long pale streaks; that ring wears the clean skin from
either side of it now, laid over it and turned back at the edge (`_neck` in `mother_hydra_wear.py`). A change to the necks' length or curve must be looked at
there again.
