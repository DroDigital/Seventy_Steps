# The Hound

Phase 4 (docs/CREATURE_MODELS.md §15), by §12's method and §9's table (docs/CREATURE_REVIEWS.md §2, decided 2026-12-02): the first
horror drawn as a body, a winged dog on four legs and two bat's arms. Its files: `tools/creatures/creatures/the_hound*.py` (the
body and its wings, its clips, blows, fall and page), its blows' data in `src/data/bossMovesFirst.ts` (`by` and `from`), its death's
in `src/data/bossDeathsWaking.ts`, read on its body by `src/render/shaders/deathModel.ts`.

> **Remade with Tripo (2026-12-10).** Its body, page and clips are new, on a skeleton of our own fitted to Tripo's body ("Remade with
> Tripo" below); its wings are Tripo's, not made by hand (`the_hound_wings.py` is gone). What follows is the sheet as built on
> 2026-12-02 to 12-04; where it names the clay body, its hand-made wings or its sizes, that section stands over it. Since 2026-12-28 it
> wears Tripo's own picture: what is said below of a page painted or toned in code is overtaken by the last section.

## The tale, the sprite and the model

**The tale's words** ("The Hound", written 1922, Weird Tales, February 1924):

> "...the oddly conventionalised figure of a crouching winged hound, or sphinx with a semi-canine face..."

> "...that dead, fleshless monstrosity... with phosphorescent sockets and sharp ensanguined fangs..."

> "...claws and teeth sharpened on centuries of corpses..."

> "...the stealthy whirring and flapping of those accursed web-wings..."

> "...a deep, sardonic bay as of some gigantic hound."

The painted frames are its authority (`canonLooks: false`): where they and the tale agree, both; where the tale gives what they do
not show (the fangs reddened, the web-wings' web), the tale.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "dead, fleshless" | a skeletal, bone-grey dog, the ribs bare | a dog stripped near to the bone: the hide the dry tan of old bone drawn in between the ribs and along the spine's knuckles, paler where it faces up |
| its wings | "web-wings", "whirring and flapping" | bat wings raised from the shoulders, 1.8 m across | a bat's arm and three fingers each, a hooked thumb-claw at the wrist, the web two-sided and scalloped between the fingers' tips, a dull mauve-brown darkening to its trailing edge; raised as the frames raise them, 1.8 m across |
| its eyes | "phosphorescent sockets" | green lit eyes | black sockets with a green light deep in each: its one light (the frames' glint) |
| its jaws | "sharp ensanguined fangs" | a long open muzzle | ivory fangs reddened at the gums, a hinged jaw: four of its nine blows |
| its claws | "claws ... sharpened on centuries of corpses" | dog's paws | a dog's forepaws on their toes, dark horn at the claws; reared, they rake |
| its amulet | "a crouching winged hound", green jade | a dark band at the throat | the band at the throat and the jade hanging on it, swinging as it goes (decided 2026-12-02) |
| its bay | "a deep, sardonic bay" | | `hound_bay`: all four feet planted, the head thrown back, the jaw wide, the wings dropping; no breath drawn |
| its death | the bats, "a closepacked nightmare retinue" | it fades | it sinks back onto its haunches in the figure on its own amulet, crouched with the wings drawn in over its back, and goes up into its bats, block by block |

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): 1.32 m high, 0.72 m in radius. The model, measured off the frames: the back at
0.95 m, the muzzle carried at 1.05 m, ear tips at 1.45 m, 1.6 m from nose to rump and 2.0 m with the tail, 0.56 m of leg under the
chest; the raised wings 1.8 m across with their tips at 1.6 m. Head, wings, nose and tail stand outside the capsule, as the frames'
do.

**Bones** (42): the trunk (`hips`, `spine`, `chest`, `neck`, `head`, `jaw`), the `amulet` on its band, two ears; each foreleg a
scapula, an upper arm, a forearm and a paw on its toes; each hind leg a thigh, a shank, a cannon bone to the hock and a paw; each
wing an arm, a forearm and three fingers; six of the tail. Parts (twelve): hips, body, neck (with the amulet), head (with the ears),
jaw, the four legs, the two wings, the tail. Anchors: `eyeL`/`eyeR`, `muzzle`, `mouth` (where the fangs close), `brow`, `amulet`,
`clawL`/`clawR`, the four contacts, the wings' `wristL`/`wristR` and `tipL`/`tipR`, `tailTip`. Chains: the tail, late behind every
turn; the amulet on its band; the ears, a little. Nothing is severed: its death is its own, and has no `gore`.

**Its page** (512 px, painted in code after its frames and its tale, `the_hound_paint.py`): the hide over the bone, tan and paler
where it faces up, dark and faintly red in the gaps between the ribs, the spine's knuckles pale; the wings' bones darker than their
web; the band and its carved jade; the claws dark horn; the nose dark; the fangs ivory reddened at the gums; the sockets black with
the green light in their depths, its only light. The whole page brought to the frames' own mean, so its realm's tone turns it as it
turned them.

**The budget**: a horror's, its headroom used (Phase 6b, 2026-12-05): 13,952 / 6,800 / 3,000 triangles (14,000 asked), the wings' 400 made
by hand.

## Clips (§8)

Twenty-two. **Carried**: `idle` (4 s; no breath: the wings raised as the frames hold them and now and then rustling half shut and
open, the head low and turning to the scent, the jaw slack and working, the tail sweeping), `walk` (a dog's walk, each hind foot then
the fore on its side, the wings lifting a little with each stride), `run` (a gallop, the back folding and throwing, the wings swept
back half shut), `turn`, four hurts. **Its own**: `stagger` (knocked back off its forefeet, the wings flung up, the head snapped
back; down again and a shake of the head), `death`, and its ten blows below. **Laid over whatever plays** (render/models/modelPlayer.ts
`act`): `phase`, its first bay as its second phase begins, and `howl`, the bay of its arrival (its scene bids it at 2.5 s, its jaw
widest at the howl heard at 3 s). It does not speak: no `speak`.

## Its blows (§9, as decided)

Each on its move's frames from the game (`build/game.json`); what strikes is inside the game's hit sphere on every frame the blow is
open (check.py). `by` and `from` are in the data.

| blow | verdict | performed by (`by`) | as the clip has it | worst gap |
|---|---|---|---|---|
| `hound_snap` | keep | `jaw` | the head drops from its carriage and snaps forward at thigh height as the forequarters hop in | −21 cm |
| `hound_snap_2` | keep | `jaw` | the same, the hop longer (its 1 m) | −21 cm |
| `hound_pounce` | keep, flat and wing-thrown | `fore` (both forelegs) | crouched low, the wings raised; the hind legs spring and the wings thrust down once at the take-off; a flat bound, the forepaws and chest leading under 1 m; down on the forefeet | −17 cm |
| `hound_worry` | keep | `jaw` | the forefeet planted, one wrench of the head from its right to its left | −17 cm |
| `hound_wings` | keep, inside 0.9 m | `wings` | two beats on the spot through the wind-up, then a low rush with the wings half shut, the head and the wings' wrists leading; every point of the wings within 0.34 m of its axis while it is open | −61 cm |
| `hound_dive` | added 2026-12-04 (the author: "at least 1 flying attack") | `fore` (both forelegs) | gathered low with the wings up, one hard beat at the take-off; the game carries it 2.8 m up (`aloft`), where it hangs head-down over its prey beat on beat, the legs let down; as it drops the wings half shut and it comes in flat along the ground on the pounce's lines, forepaws and jaws leading; down on its forefeet | −81 cm |
| `hound_maul` | re-stage: reared | `foreR` | up on its hind legs, the wings thrown wide for balance, the right forepaw drawn back high on its own side and raked across from its right to its left, then carried back up over the left, which is held up low before its own shoulder | −28 cm |
| `hound_maul_2` | re-stage: reared | `foreL` | still reared, the left forepaw back across from its left | −27 cm |
| `hound_maul_3` | keep | `jaw` | squared on its hind legs out of the second rake's turn, it falls forward out of the rear onto the prey, the bite landing low with its weight behind it | −32 cm |
| `hound_bay` | keep | `head`, from `mouth` | all four feet planted, the head thrown back, the jaw wide and high, the wings dropping | (no sphere: a cry) |

No number, line or bracket changed. The gap is the furthest the striking point (the mouth, a claw, the wings' wrists) stands outside
the sphere on any open frame; a minus is inside it.

## Its arrival, its phase and its fall

**Its arrival** is the scene it had (data/cutscenesMore.ts: heard far off, then the howl at 3 s with the lens low at its flank), and
its body now acts in it: a scene's beat may bid the body it frames do a clip of its own (`does` in data/cutscenes.ts, told by
`BodyAct`), and the Hound throws its head back at 2.5 s so its jaw is widest on the howl. It comes into view by the same dither the
picture had: it is not one of the great bodies that rise out of the ground (`risesOut`).

**Its phase** at 40% health: `phase` laid over whatever it is doing, its first bay; the halo in the colour of its blows grows about
it as its fight deepens, as about its picture.

**Its fall** is its own (data/bossDeathsWaking.ts), carried to its body: the `death` clip sinks it into the crouch of its amulet's
figure, and then its body goes in blocks of its art's texels in the order of its death, each rising as it goes (its motion `rise`),
dark at their edge; the bats stream up out of it, the far howl at 60%, and the jade is left on the ground at 85%. Its shadow loses
the same texels.

## Proof (§13)

The four sides beside the sprite, idle, under the moon (`creature_shots.mjs the_hound turn --sanity 100`); the model at the left of
each frame, the painted frames at the right:

![four sides under the moon](the_hound_turn_moon.png)

The same by the lantern (`--light lantern`):

![four sides by the lantern](the_hound_turn_lantern.png)

Its silhouette beside the sprite's at 5, 10 and 25 m, from the front, its left and three-quarters (`blockout`):

![at 5, 10 and 25 m](the_hound_blockout.png)

Its acts and gaits (`clip`): the arrival's howl, its jaw widest at 30 (the howl heard at 3 s), and the phase's bay, widest at 24;
the walk and the gallop from its left:

![its acts and gaits](the_hound_acts.png)

Its seven blows that have a sphere, at the frames they strike on, the game's volumes drawn (`strike <move> --volumes`: red the
blow's sphere, green the capsule it is struck by); the bay is a cry and has none. The rakes are reared, the striking paw through
the sphere and the other held low before its shoulder:

![its blows at their strike frames](the_hound_strike.png)

Its dive (2026-12-04): above from its left at frames 4 (gathered, the wings up), 24 and 40 (hanging 2.8 m up, the legs let down,
its shadow and capsule on the ground below it) and 47 (falling head-first); below at the frames it strikes on, 56, 61 and 66, flat
along the ground, its forepaws and jaws in the sphere:

![its dive](the_hound_dive.png)

The killing blow (the cane's first light blow, `cut light1 --kill`; frames 2 to 80): its head thrown back, it sinks onto its
haunches into its amulet's crouch, the wings drawn in, and goes up in dark blocks of its texels; the green motes are the Echoes the
investigator draws in, not the Hound:

![the killing blow](the_hound_kill.png)

Its page (512 px, painted in code):

![its page](the_hound_page.png)

Videos (in the scratch folder, not committed): idle, the pounce, the stoop, the bay and both rakes, each beside the sprite.

**Size and load**: `public/creatures/models/the_hound.s7m` is 1,788,960 bytes (822,597 gzipped): 13,952 / 6,800 / 3,000 triangles,
42 bones, 22 clips, one 1024 px page (rebuilt 2026-12-06, Phase 6b; before, 788,120 bytes and a 512 px page); the game's reader takes
about 39 ms over it where it took 9 over the old (the middle of seven reads, in node, on this machine idle). `check.py the_hound`
is clean and so is the self-hit gate: nothing passes through its own body on any frame of any clip, the deepest touch 0.2 cm (the
wings' edges in the idle; the right forearm, 1.9 cm against the finer chest as the second rake began, is now carried 5 cm before it on
the way, `the_hound_rear.py`); no bone turns more than 73° between two frames (the left foreleg in the second rake). It stands 1.62 m at rest, its raised wings 0.30 m over its 1.32 m
capsule as its frames hold them (`model.over`); the capsule is unchanged.

## Fair play (2026-12-04)

Its blows against the contract of fair play (docs/SPEC.md §3E), as the game compiles them at 60 frames a second, first band:

| Blow | Shown for | Then | Free after | What it takes (of 272 health at its standing) |
| --- | --- | --- | --- | --- |
| The snaps (`hound_snap`, `_2`) | 33 frames (0.55 s) | the second bite 38 frames after the first (0.63 s) | 44 | 30, then 22 |
| The pounce, then the worrying | 40 frames (0.67 s), a 6 m leap | the worrying 52 frames after the leap (0.87 s) | 44 | 58, then 25 |
| The wings (`hound_wings`) | 44 frames (0.73 s), a 10 m rush | | 51 | 63 |
| The dive (`hound_dive`) | 56 frames (0.93 s), up 2.8 m from frame 6, falling from 42, then a 7 m rush | | 50 | 58 |
| The maul (claw, claw, jaws) | 33 frames (0.55 s) | the second claw 24 frames after the first (0.4 s), the jaws 36 after it (0.6 s) | 51 | 35, 29, then 63 |
| The bay (`hound_bay`) | 32 frames | | 44 | the mind, not the body |

- Every blow is shown for more than half a second; the quickest link, the maul's second claw, for 0.4 s (the links' floor is 0.3). A blow that
  staggers passes the next by (no true combos): staggered by the first claw, a person has risen 35 frames (0.58 s) before the jaws.
- Every string ends with 44 to 51 frames it cannot act in, and it waits 72 to 124 frames between blows, 210 after every third (its breath).
- Its heaviest blows (the wings, the jaws) take 23% of the health a person has when they meet it: under the 30% a horror's heaviest may take,
  and far under the 60% no foe's blow may pass. The whole maul, every blow landing, takes 47%.
- A predator, relentless: it costs more than Muñoz, about 0.41 lives over ten starts (docs/BALANCE.md; 0.36 with the mercy after every blow).
  Its chains are its danger, and no true combos takes the link after a stagger from them.
- Its dive from the air (2026-12-04): up there a blade passes beneath it and a shot brings it down (the revolver interrupts it from frame 17 to 56);
  else a roll begun as it starts to fall (frames 42 to 54) clears the hit. It is the only blow of its that asks for the gun.
  The balance bot does not meet it: it fights from 1 to 2 m, where the Hound chooses only its snaps, its maul and its bay (the dive wants
  3 to 9 m, the wings 4 to 10). Met farther off, the dive takes a third of the turns the pounce and the wings had, each about as heavy
  (58 against 58 and 63) and slower, so the 0.42 lives stand.
- **2026-12-05, the soulslike's contract** (docs/SPEC.md §3E): it is recalibrated. It no longer holds back after every third blow; one heals
  in the openings after its strings. Its damage is 46 (from 42), so each blow above takes about a tenth more: the wings and the jaws 69 (25%,
  under the 40% a horror's heaviest may now take), the whole maul about half of a person's health. It costs about 0.43 lives.

## What I could not judge

Whether its wings read as the frames' do: by moonlight the model's web is dark and the frames' is lit, so from 10 m and further the
sprite's raised wings are the larger mark (the block-out). The tale's "web-wings" are dark, and I kept them so. Whether the rakes'
rearing reads at play distance from behind it: from the side and the three-quarter view it does. The motion in the hand, and its
bay and footfalls by ear.

## Remade with Tripo (2026-12-10)

Asked for: the creatures remade with Tripo AI, one at a time (docs/CREATURE_MODELS.md, "Where it stands"), the list's ninth and last.
Only the model and its animations are new; its data (blows, numbers, lines, sounds, capsule), clip names, strike frames, part and
anchor names (`mouth`, `clawL` and `clawR`, `wristL` and `wristR`, the amulet's, the wings' and the tail's) and its 42 bones' names,
tale words and look stand as they were. The clay body's sections above stay as they were, under the note at the top.

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000), from the tale's words and
the sheet's look:

> The Hound of H. P. Lovecraft's tale "The Hound": a dead, fleshless monstrosity risen from a churchyard, a winged hound, a sphinx
> with a semi-canine face, with phosphorescent sockets and sharp ensanguined fangs, its claws and teeth sharpened on centuries of
> corpses, flying on accursed bat-like web-wings. Full body, symmetric, standing square on all four long thin legs, the legs a little
> apart, the head carried forward and a little low on a long neck, the long jaws a little open. A great gaunt starved dog stripped
> near to the bone: dry, tight, leathery hide sunk deep between every rib of a deep barrelled ribcage, the spine's knuckles standing
> in a row along the back, the belly drawn up to nothing, the hip bones and shoulder blades jutting, the legs bare bone and sinew, the
> forepaws and hind paws on their toes with long dark hooked claws. A long narrow skull of a head, the skin drawn onto the bone, tall
> pointed ears, deep black empty eye sockets, a long muzzle with lips rotted back from long ivory fangs reddened with blood at the
> gums. Two great bat wings growing from the shoulders, spread wide open to both sides and raised high, each a long bony arm with a
> hooked claw at the wrist and three long fingers spreading a thin torn leathery web, scalloped between the fingertips, the wings' web
> dull mauve-brown, darker at the trailing edge. A long thin whip of a tail held out straight behind. A dark band round the throat
> with a small carved green jade amulet hanging from it. The hide the dry tan-grey of old bone, paler on top, dark and faintly red in
> the hollows between the ribs. Grim, realistic horror, a frightening dead thing, not cartoon.

Negative prompt: `cartoon, cute, comic, caricature, chibi, toy, puppy, fluffy, fur, mane, feathers, feathered wings, healthy dog, fat,
muscular, saddle, armour, collar spikes, horns, rider, glowing body, smiling, extra legs, extra heads, extra wings, wings folded, base,
pedestal, ground plane`.

**The candidate** (one generation): `s12-the_hound-a` (task `01a26146-b759-7db0-ac86-1d441b8fe306`, model
`01a26147-e487-7b74-bc66-421b79c63985`): **kept**. A skeletal winged hound: a long skull with tall ears, the jaws open on reddened
fangs, the jade on a dark band at the throat, two bat wings raised high, each with a wrist claw and three fingers, a long whip of a
tail; grim, nothing comic. Judged by Tripo's preview and a turn of the raw mesh. Exported as glb (`s12-the_hound-a-glb`, task
`01a26148-395b-72a0-85c9-e411811d687c`), not rigged by Tripo: a four-legged, two-winged body is not one of its rigs.

**What I changed by hand** (the body is Tripo's, decimated by our own welded decimation, `mesh_ops.py`, to 14,000 / 6,800 / 3,000
triangles, a horror's budget; never Tripo's Smart Mesh):

1. **Grown to 1.60 m** at its wing tips (2.0 m nose to tail, the muzzle at 1.2 m) and moved 0.8 cm to its centre (`DX`).
2. **Its own skeleton** (`the_hound.py`, `J`): the clay body's 42 bones by their names, their joints laid on Tripo's body (the
   wrist at the carpus), each wing on five bones (the root from the shoulder, the arm, three fingers), the amulet kin to jaw and
   chest. Its points skinned by region (`the_hound_body.py`, `_regions`): the amulet, the ears, each wing, the forelegs short of the
   ribs, the hind legs, the tail, the head and neck, the trunk; the paws widened near the ground so the toes' claws are the paws'.
3. **The web along its flanks** given half to the spine and half to the chest, so that the wing's root does not drag the ribs; the
   **jaw** under the gape line (`_jaw`).
4. **The hand-made wings removed** (`the_hound_wings.py`, `EXTRA_TRIS`): the web is Tripo's. Its fingers fold in the web's own plane
   (`the_hound_kit.py`, `_folds`), each by its share of the angle between it and the arm; folded by yaw, the hindmost swung into the
   back.
5. **Clips mended for the body**, never a blow's number or frame: the reared paws held 10 cm further ahead (`FORE`, the rakes, the
   rear, its end), clear of a chest that stands further forward; the walk's forefeet a little earlier in the stride (0.18 and 0.68
   of it), the gallop's hind feet 8 cm wider and its wings lifted higher, so a hind paw no longer meets a fore and the web no back.
6. **The page** (`the_hound_paint.py`): Tripo's colour found again on the baked mesh, toned toward the sheet's tan-grey of old bone
   (`MATTER`), the jade kept its green, the sockets darkened and a green glint laid in each (the phosphorescent sockets). No scan is
   used. (Overtaken: the last section.)

**Proof**: `build.py` writes 2,012,468 bytes (912,683 gzipped; 23,800 triangles over three levels, 42 bones, 22 clips, one 1024 px
page, 30% of it used), no warnings. `check.py`: clean; nothing passes through its own body on any clip (the deepest touches, each on
one frame and judged unseen in play: 2.2 cm, the right fore at the jaw in the first rake; 2.1 cm, the left in the second; the walk
0.7 cm, the gallop 1.0); every striking point within its hit sphere on every active frame. `hurt_bake`: 41 capsules, 17 clips, 5,584
keys. **Its balance** (`BALANCE_WRITE=1 npm run audit`, docs/BALANCE.md): the bot at its standing fells it in 44 s, not 50,
taking 388, not 410 (0.48 of its lives, not 0.50): its blows are struck from its data, but its hurt capsules are the new body's, and
the bot's blows find them a little sooner. Its numbers are as they were.

By the moon and by the lantern, the front, its left, behind, its right and the two quarters (the model at the left, its sprite at
the right):
![turn by the moon](the_hound_tripo_turn_moon.png)
![turn by the lantern](the_hound_tripo_turn_lantern.png)

Its eight blows with a sphere at the frames they strike on, with the fight's volumes, one row each: the snap, the second snap, the
worry, the two rakes, the third maul, the pounce and the wings:
![its blows](the_hound_tripo_strike.png)

Its acts: the arrival's howl (frames 10, 30, 60) and the phase's bay (8, 24, 50), the head thrown up, the walk (0, 12, 24) and the
gallop (0, 6, 12) from its left; the last row the dive at the frames it strikes on (56, 61, 66), with its volumes:
![its acts](the_hound_tripo_acts.png)

**What falls short**: Tripo made it more bare skeleton than hide (the sheet asked for hide sunk between the ribs: the ribs, legs and
skull are bone); its two wings are not each other's mirror (each side has its own joints); its legs are longer than the clay body's
and its muzzle carried at 1.2 m, not 1.05; by the moon it reads as pale bone beside its green sprite; the page uses 30% of its area
(Tripo's charts are many and small); the file is 12% larger than the clay body's (11% gzipped).

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`the_hound`, 2048 px a side), on one sheet of 2048 × 2256: 663 texels
to the metre where the baked page had 222. The few triangles that no cut could put right, 3 % of its surface, wear a picture sampled anew from the original's
own colours (`the_hound_laid.jpg`). Cut along the picture's islands, its three levels have 28,140 / 11,644 / 5,332 triangles (they had 14,000 / 6,800 /
3,000); shape, bones, clips and hurt shapes are as they were. The file is 2,057 kB (was 2,012). Put right on the generator's own picture, at its full size and
no further than this (`tools/creatures/mends/the_hound.py`): “leering sentiently at me with phosphorescent sockets” (The Hound): both came black. A green
light stands in the depth of each and dies before the rim.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted in code now. The green light its old painter laid had fallen beside the left socket, on the bone, and is dropped; the one drawn in the
depth of both on the picture is lit of itself there (`LIT` in `the_hound_wear.py`), and the game draws it through dark and mist as a light of their own (`burn`
in `src/data/eyeLights.ts`). The bone keeps the light and the hue the generator gave it: it is no longer toned toward the frames.

One thing more is mended than the paragraph above says: the front of its left web came a rust red, and is brought halfway to the right one's brown, so that both
are “a dull mauve-brown”.
