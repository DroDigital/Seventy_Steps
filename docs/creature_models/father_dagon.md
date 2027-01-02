# Father Dagon

**Remade on 2026-12-20** (the boss rework programme): a new body, skeleton, page, clips and change of phase. The section
"Rework" below is what he is now, but for what he wears, which the last section tells; what stands between here and there describes
the body of 2026-12-07 and is kept as its record.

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
come from" ("The Shadow over Innsmouth"): kin by their scales, their webs and their wetness. In their look they are two: the author had them look nothing alike (2026-12-20), and where the
pages of the first bodies were swung to one greyish-green (below), each now wears the picture its own body came with.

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

## Rework (2026-12-20, the boss rework programme)

Why: the reference review (docs/CREATURE_REVIEWS.md) read the body of 2026-12-07 as "a grey giant with rock-like skin", with no fish
head, fins or scales, far from what the artists draw; and the author: "The references decide the body." So the body, its skeleton,
its page and its clips are new, and his change of phase is brought to the standard (docs/PHASE_CHANGES.md). The decision of
2026-12-06 ("a man's outline grown vast ... no fins") is set aside at that word (docs/DECISIONS.md). His size in the temple (11 m,
a capsule of 3.3 m), his blows' numbers and his data stand.

### The references (docs/CREATURE_MODELS.md §6)

Looked for again on two sites, DeviantArt (its search feed, fifteen queries: 118 pictures) and ArtStation (its search, two queries:
80 projects), each picture downloaded to the scratchpad (never the repository) and looked at. Only pictures that clearly show him
are kept, one hand each, twenty in all:

| artist | picture | what it shows |
|---|---|---|
| KingsOfEvilArt | "Lovecraft - Father Dagon" I to VI (DeviantArt, 2013 to 2021, ink) | a fish's or an iguana's head, a crest of spines from the brow down the whole back, four clawed webbed limbs, a long finned tail |
| hubertspala | "Father Dagon" (DeviantArt, 2018 ink, 2020 colour) | at the monolith: a finned head crest, frilled fins at the shoulders and forearms, webbed claws, a tail |
| Barguest | "Father Dagon" (DeviantArt, 2010) | risen from the water to the waist: a fish's head with a spiny crest fin, a man's muscled torso under scales, clawed hands |
| Astanael | "Father Dagon" (DeviantArt, 2017) | his arms about the monolith, a wide-mouthed fish's face |
| Disezno | "Monster of Nightmares - Dagon", "Dagon" (DeviantArt, 2016 to 2023) | a wide fanged maw; a fish-man clasping the monolith |
| victter-le-fou | "Dagon" (DeviantArt, 2017) | colossal in the water, crested and spined |
| Sophingers | "Dagon Lovecraft" (DeviantArt, 2015) | a squat fish-man, a tall dorsal sail and a head crest, a pale belly, a wide mouth |
| MorkarDFC | "Dagon Rise" (DeviantArt, 2016) | colossal at the monolith, a row of dorsal spines |
| ProtoZeit | "Father Dagon" (DeviantArt, 2026, a scratchy hand drawing) | his arms round the monolith, a spined back |
| Onikaizer (Juan Calle) | "Dagon" (DeviantArt, 2007) | a dark green scaled fish-man with dorsal spines at the monolith |
| Loganpg | "Dagon" (DeviantArt, 2020) | a fin crest over the head, a wide toothed mouth |
| Monifabi | "Dagon The Fish God" (DeviantArt, 2016) | a pale fish-man, a long tail round the monolith |
| ionicsquidgenerator | "Father Dagon" (ArtStation, ink) | fan fins at the sides of the head, a webbed spined back fin, a fish's tail, a huge clawed hand on a carved pillar |
| timurart | "Dagon" (ArtStation) | clinging to the monolith in the storm: a crested fish's head, a long heavy tail |
| leavon | "Dagon" (ArtStation, a sculpted miniature) | a gaping fish's head ringed with spiny fins, a plated belly, long clawed arms, frilled fins down the back and tail |
| purplerogue | "Dagon The Fish God" (ArtStation) | wrapped about the monolith in the sea, a toothed fish's head, a long tail |
| dreammist | "Dagon The Fish god" (ArtStation) | a giant with a man's heavy torso and arms and a fish's head, bulging eye, crest of spines, at the monolith |
| johndalton | "Dagon" (ArtStation) | a silhouette wading: a round fish's head, fins at the elbows, a sail down the back, a tail |
| sarahlynchstudio | "Dagon - H.P. Lovecraft" (ArtStation) | a fish's head as large as a hill, one round glassy eye, a maw of teeth |
| lex_cammardella | "Father Dagon" (ArtStation) | a vast scaled man-shape seen from below, a toothed fish's head |

Left out: of the review's eleven, DracarysDrekkar7 and PinUps-And-Fantasy (each labelled on its page as made with AI; so too eight
more that the search gave), Owlxea and nicolaizarud (not labelled, but in my judgement generated: four near-identical "Dagon"s in a
week), and Xairre (the search gave none of theirs). Also left out: Deep Ones and priests under his name, covers, idols and scenes
where he is a shadow.

### The one design

What the twenty share, read against the tale ("vast, Polyphemus-like, and loathsome ... gigantic scaly arms", and its carvings:
"damnably human in general outline despite webbed hands and feet, shockingly wide and flabby lips, glassy, bulging eyes"). Where a
picture and the tale differ the tale wins: he keeps a man's outline and two eyes (the review's amendment of 2026-12-07 stands: the
carvings' two, not Polyphemus's one), stands on two legs, and has no tentacles.

- **The head of a great fish**, set low between the shoulders with no neck: blunt and wide, the tale's wide flabby lips over short
  thick teeth, two glassy bulging eyes at its sides (Barguest, dreammist, sarahlynchstudio, Sophingers, Disezno's maw, Loganpg).
- **Fan fins at the sides of the head** (ionicsquidgenerator, hubertspala, leavon).
- **A tall dorsal sail of bony spines and membrane** from the crown down the back to the tail's root (Sophingers, KingsOfEvilArt,
  MorkarDFC, johndalton, Onikaizer, victter-le-fou, ProtoZeit).
- **A man's vast torso and "gigantic scaly arms"**, long enough to fling about a monolith (Barguest, dreammist, Astanael,
  lex_cammardella), **a fin along each forearm** (hubertspala, johndalton), hands webbed and clawed (all of them).
- **Gill slits across the flanks of the ribs** (the review's word for what the body lacked; Barguest and leavon put them at the
  neck, where Mother Hydra wears her red frills, so his are on the ribs).
- **A heavy tail** edged with a low fin (KingsOfEvilArt, hubertspala, ionicsquidgenerator, timurart, purplerogue, Monifabi,
  johndalton, leavon): eight of the twenty give him one, and it sets him apart from Mother Hydra and from the Deep Ones.
- **Scales** everywhere, plates on the shoulders, the back and the forearms, a paler plated belly (leavon, Sophingers), old
  barnacles on the shoulders (his age; mine).
- **Colour**: dark sea-olive blotched blackish green (the decided "olive with blotches" kept), a pale sickly belly and throat,
  fin membranes bone-ochre between dark spines. No red: the red is hers.

**Unlike Mother Hydra** (her body as it stands: hunched and hopping, greyish green with a white belly, red gill frills at the neck,
a ridge of spined scales, needle teeth): he stands upright and vastly broad, dark, with a sail and not a ridge, fins at the head and
forearms, his gills on his ribs, thick teeth behind lips, and a tail.

### The body (Tripo AI, the author's account, 2026-12-20)

One generation, kept (no retry was needed). Text to model: task `01a292f2-ac25-7668-9af2-9fa4faf7bfbd`, model
`01a292f3-90dc-70b3-8357-0b759e433801` (the `hd` family, `v3.5-20261108`, textured, a face limit of 150,000). Rigged by Tripo as a
biped: task `01a292f6-3946-7db7-8312-ea56b104a2d7`, model `01a292f6-b26e-75bf-8a33-e86a5ecff931` (rig `v3.0-20260909`). Exports:
`01a292f4-35c7-7b93-aee6-07b76e252f5b` (as generated) and `01a292f7-7414-78c8-a680-427f4c9e597c` (rigged). The downloads stay out
of the repository.

The prompt: "Father Dagon of H. P. Lovecraft: a colossal, loathsome, scaly fish-god risen from the sea floor, human in general
outline. Full body, standing upright in a symmetric A-pose, the arms held away from the body at forty-five degrees, hands open with
the fingers spread, feet apart. An enormously broad, heavy torso with huge sloping shoulders, gigantic long muscular scaly arms
reaching to the knees, thick powerful legs. The head is the head of a great deep-sea fish set low between the shoulders with no neck
and no chin: a blunt wide skull, a shockingly wide mouth with thick flabby lips, a little open on a row of short thick conical
teeth, two big glassy bulging round fish eyes at the sides, slit nostrils, no nose, no ears, no hair. A fan-shaped spiny fin stands
out from each side of the head behind the jaw. A tall sail-like dorsal fin of long bony spines joined by a membrane runs from the
crown of the head down the whole back to the root of the tail. Three long gill slits cut across each flank of the ribcage. A spiny
fin runs along the outer edge of each forearm from elbow to wrist. Huge hands with four long fingers webbed between them and tipped
with hooked claws; wide webbed clawed feet. A thick heavy tapering tail, two thirds as long as the legs, held out straight behind
him slanting down, clear of the legs and of the ground, edged above and below with a low fin. The whole hide is covered in
overlapping wet scales, large and plate-like on the shoulders, the back and the forearms, with old barnacles crusting the shoulders;
a paler belly of broad smooth ribbed plates. Colour: dark sea-olive mottled with blackish-green blotches, a sickly pale
yellowish-grey belly and throat, fin membranes dull bone-ochre between dark spines, pale cloudy eyes. Grim realistic horror, ancient,
vast and frightening, not cartoon."

The negative prompt: "human face, human nose, human ears, hair, beard, neck, tentacles, octopus, squid, wings, horns, crown,
clothing, armour, jewellery, trident, weapon, anything held in the hands, glowing eyes, magenta, purple, red gills, light effects,
water, waves, splash, rock, monolith, base, pedestal, ground plane, cartoon, cute, comic, chibi, smiling, slender, thin, small,
dragon, crocodile snout, long snout, legs fused, mermaid tail, crouching, arms down at the sides, closed fists"

What came, against the design: the fish's head, the lips and teeth, the two side eyes, the sail from the crown to the tail's root,
the scales, the plated belly and the tail are all there. Three things differ. The tail came far longer than asked (7.5 m behind his
heels). The gill covers are at the sides of the head, not across the ribs. The fins along the forearms are small. The first is
mended by hand (below); the other two stand as generated.

### What was done by hand (`father_dagon_form.py`, `father_dagon.py`, `father_dagon_paint.py`)

- **Grown and set on his feet**: grown so the skull's top is at 10.5 m, his hips over the middle of his capsule.
- **The crest within his height**: grown so, the tallest spines over his head ended at 11.3 m. What stands over 10.45 m (spines
  only) is eased down so the tips end at 10.99 m, inside his 11 m capsule, as the game's check on every model asks.
- **The tail drawn in** to 0.7 of its length and curled round to his right, so it sweeps inside the temple and not through its walls.
- **Bones Tripo's rig has not**: the lower jaw, and five tail bones along the tail's middle line. The last three tail bones swing
  loose behind every turn in the game; that end of the tail is named a loose part (`LOOSE_PARTS = ('tailEnd',)`).
- **Three things that change shape** (morphs): the sail laid back or erect, the gill covers shut or flared, and the swell of his
  throat and flanks as he breathes and calls.
- **The page** is Tripo's own picture carried onto the game's 1024 px page, deepened a little toward a dark sea-olive. The pale
  of the belly, the throat and the teeth is drawn to a sickly yellow-grey and capped: as painted it went white in the game's
  moonlight, as Mother Hydra's white belly does. The eyes keep their pale and a little light of their own. (Overtaken by the last
  section: he wears the picture itself, and its slate grey.)
- **Triangles**: 14,000, 6,800 and 3,000 over the three levels (the old body had 20,000, 9,000 and 4,000), before the cutting the last
  section tells of.

### Two phases, one body

- **First phase**: bowed forward under the sail laid back, the gills shut, the long arms hanging before his thighs, the tail low on
  the flood.
- **Second phase**: reared to his full height, the sail erect, the gills flared and working, the arms held wide of him, the tail
  lifted off the water.

The game's clips that both phases play (standing, wading, turning, being struck, the three blows both phases use) are made twice,
once in each carriage; the model plays the second set from the change on.

### The change of phase (`phase`, 150 frames at 60 a second; docs/PHASE_CHANGES.md)

Read from the tale. The narrator sees him rise out of the water ("vast, Polyphemus-like, and loathsome"), dart to the monolith,
fling his arms about it, bow his head and give "certain measured sounds". The change is that rising: the thing that has fought bowed
and half sunk tears itself open and stands to its height.

| frames | what happens | sound | blood |
|---|---|---|---|
| 0 to 26 | he hunches over his right flank, the left claw clutched across it, the whole body shuddering | | |
| 26 | the scales split along both flanks; he is thrown back and round, both palms flung open, the left foot snatched back | the hide splitting | ichor from the chest and the back |
| 27 to 34 | ichor runs from the splits as he sags over his right knee | ichor gushing | |
| 34 to 60 | he stamps the left foot forward and heaves up out of the flood, left shoulder first; the tail comes up off the water | a deep heave, then water falling from him | |
| 42 to 80 | the sail's spines snap erect down his back, in four runs from the crown to the tail | bony spines snapping up | |
| 58 to 84 | the gill covers rip open | a wet rip and a hiss | ichor from the head |
| 60 to 71 | at his height he sways, one arm then the other raised, palms forward and claws up | | |
| 78 to 92 | the arms come round before him, one after the other, as about a great stone; he bows his head | | |
| 92, 108, 124 | three measured calls: each goes through the whole body, the head swung to one side and then the other, the gills flared on each | a measured call, three times | |
| 124 to 150 | the left foot is drawn home and he stands as his second phase stands | | |

The gate that looks for parts passing into each other does not hold a change of phase (the author, 2026-12-20). It still measures
it: in the hunch the clutching left hand presses into the breast for 15 frames (up to 8 cm on an 11 m body).

### The sounds (ElevenLabs, a paid Starter plan, 2026-12-20)

Seven sounds, two takes each, named by what they are: `scale_split`, `ichor_gush`, `deep_heave`, `water_cascade`, `fin_spines`,
`gill_flare`, `measured_call` (`public/audio/sfx`; each prompt is in `public/audio/CREDITS.md`). Two were made again with a changed
prompt: the first heave was only bright water (kept, as the water falling from him), and the first gill sound was cut off at its
loudest. I cannot hear: the takes were chosen by measuring them (length, where the loudest part falls, how much of the sound is
low), not by ear.

### How he moves (re-animated on 2026-12-20, after the author: "the animations look extremely stiff", and "Always make sure the hands face the logical direction")

- **Feet step.** The two-arm sweep sets the right foot out and back to gather; the slam stamps the left foot in as the arms come
  down; the one-arm sweep takes a long step with the left foot and drags the right up after it; the stagger snatches a foot back;
  the change of phase steps back, then stamps forward. Every stepped foot comes home before the clip ends.
- **The weight shifts.** The hips go over the foot that carries him, the shoulders roll against the hips, the trunk twists into
  every blow and through it. Standing, he settles from one leg to the other.
- **The arms are never mirrors of each other**: one leads, the other follows a few frames later and at another height.
- **The hands face what they do** (`father_dagon_hands.py`): a palm leads a sweep, lies flat with the claws ahead where a hand
  bears his weight, faces forward with the claws up when the arms are raised, faces inward when the arms go round the stone, and
  hangs with the palm toward him at rest. Each keyed hand pose names its facing and the wrist is turned to it.
- **The tail** counters the shoulders' twist, coils before a blow, lashes through it and rings after it; it streams behind the
  dart, beats on the water with each call, and waves slowly at rest.
- **The jaw, the gills, the sail and the throat**: he gulps like a fish at rest and the gills pump after each gulp; the sail lies
  back with his own speed in the dart; the gills flare on each call.
- **The claws** ripple at rest, clench through a wind-up and open on the blow.
- **The one-arm sweep bears on no hand**: his turn is so wide that a hand set down before him ended under his own breast, so the
  left arm is thrown out behind him as the blow's counterweight and comes down only after it.

### Game data and tools

- **One number of the game changed: his health, 1500 to 1200.** His blows' windows, reaches and damage, his capsule and his size
  are as they were. Why: he now steps and shifts his weight, so the balance bot's blade finds him on 43% of its swings where it
  found the old body on 50%. With the same health his part of the pair's fight ran a quarter longer, Mother Hydra had that much
  longer to hurt the bot, and `tests/seaBosses.test.ts` (in `npm run check`) failed its band. Measured over eighteen fights (three
  starts, six seeds): the old body 122 s and 0.75 lives, two out of band; the new body at 1500 health 152 s and 0.88 lives, six
  out of band; at 1200 health 118 s and 0.69 lives, two out of band. The motion was not changed for it (the author's rule of
  2026-12-18); the proper rebalance is still to come.
- **His blows still land where the game says**: every strike is inside its hit sphere on every frame of its window. The new arms
  are shorter for his bulk than the old ones (3.9 m from shoulder to wrist), which is why the sweeps step and lunge to reach.
- **No shared build tool changed.** The two carriages, the hand facing and the stepping are in his own files.
- **One test's list**: `tests/modelMorphs.test.ts` names the bodies that change shape; his name is added to it.

### The build's numbers (2026-12-20; the bytes, the triangles and the page overtaken by the last section)

- `public/creatures/models/father_dagon.s7m`: 2,199,128 bytes; 23,800 triangles over three levels (14,000, 6,800, 3,000); 34 bones;
  35 clips; a 1024 px page; 10.99 m tall in his 11.00 m capsule.
- `python3 -I tools/creatures/check.py father_dagon`: clean. Parts passing into each other: the gate fails none of the 33
  clips it holds; what it notes are brief touches, each under 5 cm and at most six frames long (the deepest in a blow: an arm
  against the hips for 4.3 cm as the one-arm sweep ends, a hand on the breast for 4.4 cm as the slam winds up).
- `node tools/creatures/hurt_bake.mjs father_dagon`: 32 capsules over 23 clips; his nearest part is 2.46 m from where his capsule
  lets the investigator stand, so he is struck at his legs, tail and lowered arms and head, as before.

### What I could not judge

- **The sounds**, as said: chosen by measurement, never heard.
- **How the motion reads at speed.** I judged still frames from two or three sides, not the running game at 60 frames a second.
- **Whether the gills should be on the ribs** as the design said. They are at the head's sides, where Tripo put them; Mother
  Hydra's red frills are at her neck, so the two are nearer each other there than the design meant.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 10 blows (each phase's taken apart), 9 were quicker than a body of 11 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`dagon_monolith` lands on frame 123 (was 43), `dagon_breach` lands on frame 113 (was 48), `dagon_wade` lands on frame 105 (was
50).

Heard: the sea he carries: water pouring off him as he rises, his wading stride, the deep breath, the arms heard coming, and wet
hands of many tons on the ground.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`father_dagon`, 2048 px a side), on one sheet of 2048 × 2744: 104
texels to the metre where the baked page had 36. The few triangles that no cut could put right, 4 % of its surface, wear a picture sampled anew from the
original's own colours (`father_dagon_laid.jpg`). Cut along the picture's islands, its three levels have 25,510 / 16,582 / 10,021 triangles (they had 14,000 /
6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 2,512 kB (was 2,211). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/father_dagon.py`): “glassy, bulging eyes” (Dagon): two balls of one pale glass; the one on his right lay
in the shade the generator painted into the picture. “Vast, Polyphemus-like, and loathsome”: his belly came the yellow of butter on a slate-grey hide, and is
brought more than half of the way to the sickly pale grey of what lies where no light comes; its own light and dark stand as they were.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on him is painted by code now. The sea-olive that `father_dagon_paint.py` drew his hide toward, and the cap it held the pale of his belly under, went
with the baked page: his hide is the slate grey Tripo AI gave it, and only the belly is dyed, in the picture. The painter's marks at the eyes are dropped
(`father_dagon_wear.py`): they had drawn a ring about the one eye and missed the other. The two balls keep the picture's own pale, lit a little of itself, and
the lids about them are not lit. What flashes on them in the lantern's light is the game's (`src/data/eyeLights.ts`): they shine as a fish's do, and never
close.

Seen and left: his hide leans to blue beside the greyish-green of the Deep Ones. The tale gives that colour to them and not to him.
