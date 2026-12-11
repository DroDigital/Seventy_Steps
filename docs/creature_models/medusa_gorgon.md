# The Gorgon of Medusa's Coil

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §26): her sheet, not built. A horror of Dunwich
(`src/data/entities/named.ts`, `mind_thief`, standing 22, first band), fought at her burned plantation house (`world/places/gorgon.ts`,
`sites.ts`); she has no summons. Her blows' data live in `src/data/bossMovesFirst.ts`; their review and the decisions are §26 and
"Decided (2026-12-08, Phase 11)". Nothing of "Medusa's Coil"'s racial caricature or twist is carried into any body or word here.

## The tale's words

"Medusa's Coil" (*Weird Tales*, Jan. 1939; H. P. Lovecraft for Zealia Bishop), read on hplovecraft.com, Shopizen and Wikipedia. Her
living body and her hair, as Antoine de Russy saw her when Denis brought her home to Riverside:

> "She was apparently not much over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and motions. Her
> complexion was a deep olive—like old ivory—and her eyes were large and very dark. She had small, classically regular
> features—though not quite clean-cut enough to suit my taste—and the most singular head of jet black hair that I ever saw."

> "Coiled up, it made her look like some Oriental princess in a drawing of Aubrey Beardsley's. Hanging down her back, it came well
> below her knees and shone in the light as if it had possessed some separate, unholy vitality of its own."

Her eyes, hair and occult rites: "Sometimes I thought it moved slightly of itself, and tended to arrange itself in distinct ropes or
strands"; "her hair—that dense, exotic, overnourished growth of oily inkiness—made one shiver as a great black python might have done";
"her eyes struck me sometimes as the eyes of some unholy forest creature or animal-goddess too immeasurably ancient to be fully human";
"It seemed as if her coiled hair visibly tightened about her head"; "a young woman who called herself 'Tanit-Isis'—letting it be known
that her real name—her name in this latest incarnation, as she put it—was Marceline Bedard"; "the Roodmas dance around the stone
pillars at Auteuil"; "No more Atlantean magic or hair-snake rites for Madame de Russy!"; "All of you had better look out if ever I
chant the old rites or try to call up what lies hidden in Yuggoth, Zimbabwe, and R'lyeh."

How she and the hair strike, and how the braid survives her death: "that woman—that leopardess, or gorgon, or lamia, or whatever she
was"; "For a minute I couldn't move, and she came within an ace of completely hypnotising me"; "She sprang for me with claws out like a
leopard's"; "that blasphemous braid of coarse black hair begin to twist and squirm of itself"; "That damnable hair had a life of its
own, that couldn't be ended by killing the creature itself"; "Tough—like iron wires"; "in another second the braid had turned on me
and began to strike venomously with one of its ends which had knotted itself up like a sort of grotesque head"; "the monstrous thing
was crawling along the floor by itself like a great black snake"; "striking at poor dazed Marsh like a maddened rattler as it had
struck at me, finally coiling around him as a python would"; "So I saw those monstrous coils tighten—saw poor Frank crushed to death
before my eyes". Seen years later in the cellar grave:

> "Surpassing all in horror was the streaming black hair—which covered the rotting body, but which was itself not even slightly
> decayed. All I had heard of it was amply verified. It was nothing human, this ropy, sinuous, half-oily, half-crinkly flood of serpent
> darkness. Vile, independent life proclaimed itself at every unnatural twist and convolution, and the suggestion of numberless
> reptilian heads at the out-turned ends was far too marked to be illusory or accidental."

And her end's dread: "She and that hair will come up out of their graves, for God knows what purpose!" (Of Marsh's painting: "She was
nude except for that hideous web of hair spun around her"; "the shapes of nightmare that float around in that perpetual daemon twilight!
The blasphemies that lurk and leer and hold a witches' sabbat with that woman as a high priestess!")

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| her body | "not much over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and motions"; "complexion was a deep olive—like old ivory"; "small, classically regular features" | "a figure in dark clothes and boots with snake-like tentacle hair and white glowing eyes" (`palette: 'charcoal'`) | a slim, pale-olive woman of eerie stillness and feline carriage, high-cheekboned, unnaturally composed; **nothing** of the tale's racial caricature |
| her eyes | "her eyes were large and very dark"; "the eyes of some unholy forest creature or animal-goddess too immeasurably ancient to be fully human" | "white glowing eyes" | **large, very dark eyes** with a faint cold wet glint; **no white glow** (tale outweighs sprite) |
| her hair | "jet black hair ... well below her knees"; "arrange itself in distinct ropes or strands"; "oily inkiness"; "Tough—like iron wires"; "suggestion of numberless reptilian heads at the out-turned ends"; **not** literal green snakes | "snake-like tentacle hair" (`tentacles: 10`) | ten heavy, oily, coarse jet-black ropy hair strands hanging below her knees (two thick main braids and eight long knotted ropes), their out-turned knotted tips only *suggesting* serpent heads—never scaly cartoon reptiles |
| her dress | living dress undescribed (1916 Paris / Missouri); nude in Marsh's portrait | "dark clothes and boots" | invented, fitting 1916 and the frames: a slim, high-collared long dark charcoal-black dress to the ankles and dark laced boots, keeping her ominous and never sexualised |
| her hands | "claws out like a leopard's" | | long slim hands with dark curved nails |
| her field note | (the game's words) "A Gorgon of Medusa's Coil: a woman whose hair is a living thing and whose husband painted her. She looks at him as though from a long way back." | | **reported**: her husband Denis did not paint her; his artist friend Frank Marsh painted her portrait. Also reported: the porch's stone figures (`world/places/gorgon.ts`) are the game's own—in the tale she hypnotizes rather than petrifies |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `humanoid` (`[0.9, 0.18]`) at a sprite scale of 2.1: **1.89 m tall, 0.378 m in
radius**. She stands about 1.76 m tall (1.82 m to the coiled crown of oily hair over her brow), slim inside the capsule so baked hurt
parts match her body and her streaming ropes of hair where they lie.

**Budget**: horror (named tier) — 14,000 / 6,800 / 3,000 triangles, one 1024 px page, at most 128 bones.

**Body plan**: jointed, on the `biped` kit (about 26 bones including the jaw; the dress's hem flared in the mesh, no cloth columns: Phase 10's lesson) plus **ten multi-bone living
hair-rope chains** built and rigged by hand from the scalp (two thick main braids `braidL`/`braidR` of 6 bones each, with a free-offset
root on `braidR` so it detaches and crawls off alone in `death`; and eight long knotted hair-ropes `tress0`..`tress7` of 4 bones each —
44 hair bones, roughly **70 bones** in all, comfortably inside 128). Every hair-rope hangs below the knee at rest and coils, whips and
strikes out along its own hit volume.

**Her model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `braidL`, `braidR` | parts (6-bone chains) | the two thick main coiled jet-black braids | `gorgon_coil`, `gorgon_portrait` (re-staged: main braid sweeps the arc), `death` (`braidR` crawls off alone) |
| `knotL`, `knotR` | anchors | the knotted serpent-head-like tips of the main braids | `gorgon_coil`, `gorgon_strike`, `gorgon_strike_2`, `gorgon_portrait` |
| `tress0`..`tress7` | parts (4-bone chains) | the eight long ropy hair-strands reaching below her knees | `gorgon_tresses`, `gorgon_dance`, `arrive`, idle independent writhing |
| `handL`, `handR`, `clawL`, `clawR` | parts, anchors | slim clawed hands | `gorgon_strike_2`, `gorgon_dance_2` (leopard-like spring) |
| `eyeL`, `eyeR` | anchors | large, very dark eyes | `gorgon_glance` (the hypnotic stare) |
| `jaw`, `mouth` | part, anchor | her mouth | her recorded lines (`speak`, `arrive`, `death`) |
| (the hem) | mesh | the long dark 1916 dress, its hem flared in the mesh and skinned to the thighs and shins | `gorgon_dance`'s turn, her feline walk and run; robed, so listed in `tests/modelDrapeBuilt.test.ts` |

## Her blows (as in `src/data`, and as decided, §26)

All six blows come from `src/data/bossMovesFirst.ts` (first band; phase 1: `gorgon_coil` 1, `gorgon_glance` 1, `gorgon_strike` 2,
`gorgon_dance` 1; phase 2 below 50%: `gorgon_glance` 1, `gorgon_coil` 2, `gorgon_tresses` 1, `gorgon_portrait` 1, `gorgon_dance` 1).
Five are kept as they stand; one is re-staged (marked `¶` for the author to overturn):

- `gorgon_coil` (`grab`, windup 30, active 6, reach 2, radius 0.5, arc [30, -30], power 1.4, unblockable; *"Her hair coils out far to
  take hold. Roll back out of its reach, not aside."*): **kept.** Both main braids dart straight out, their knotted ends hooking and
  coiling tight like a python ("coiling around him as a python would").
- `gorgon_glance` (`gaze`, windup 22, active 16, range [0, 20], sanity 0.5, effect `gaze`; *"A glance, quick, and the mind stiffens.
  Break her sight at once."*): **kept.** She draws her chin level, coils tightening visibly about her brow, and fixes her large dark
  eyes on the investigator ("For a minute I couldn't move, and she came within an ace of completely hypnotising me").
- `gorgon_strike` → `gorgon_strike_2` (`lunge` → `lunge`, windup 22/14, active 10/8, lunge 4.8/2.4, power 1.3/1.3; *"The serpents
  strike twice, the second further. Roll the first, and keep rolling."*): **kept.** The main braids strike forward venomously like a
  maddened rattler on the first lunge, then she springs further in after them, claws out like a leopard's, the second braid snapping
  through.
- `gorgon_dance` → `gorgon_dance_2` (`combo` → `combo_3`, windup 24/22, active 6/5, arc [180, -180], power 1.0/1.5, lunge 0.8/2; *"She
  dances round once and lunges out of it. Guard the turn; roll the lunge."*): **kept.** A graceful, sinister full turn of the Roodmas
  dance that whips all ten hair-ropes around her, followed by a sudden feline lunge out of the spin.
- `gorgon_tresses` (`tentacle_burst`, windup 30, active 12, arc [150, -150], reach 2.6, radius 0.7, power 1.2; *"The tresses sweep all
  about her, and far. Be beyond them, or roll through."*): **kept.** All ten iron-wire hair-ropes flare out horizontally and lash wide
  around her ("a great black python", "flood of serpent darkness").
- `gorgon_portrait` (`sweep_beam`, windup 40, active 44, once, rest 300, arc [50, -50], length 12, width 0.8, power 1.2,
  `beamStyles.ts`: `'braid'`; currently *"The portrait's gaze sweeps a short arc. Get behind where it began, or roll through."*):
  **re-staged ¶.** In the tale, Marsh's portrait never projects a sweeping gaze or beam, whereas `beamStyles.ts` already draws the sweep
  as `'braid'` ("her snakes, twined"). Re-stage it as **her great uncoiled braid lashing out far and sweeping the short arc** like a
  living black python of iron wire—numbers unchanged, on-screen line rewritten without "portrait's gaze" (e.g., *"Her great braid
  uncoils and sweeps a short arc far out. Get behind where it began, or roll through."*).

## Invented, fitting (the author's rule of 2026-12-07)

The tale describes her face, complexion, eyes, slim tigress-like carriage, living ropy hair hanging "well below her knees", knotted serpent-head ends,
hypnotic stare, feline leap, and crawling severed braid, and leaves her living dress undescribed; so:

1. **Her dress**: a slim, high-collared long dark charcoal-black dress of 1916 and dark laced boots (keeping the frames' dark clothes
   and boots, fitting the tale's period, and avoiding the nude painting's framing).
2. **The ten hair-ropes' arrangement**: two thicker main braids and eight knee-length ropy strands so every blow and the crawling-off
   death (`braidR`) read cleanly at game resolution.
3. **The staging of her dance, her tresses' sweep and her braid's long sweep** (`gorgon_portrait` re-staged ¶), plus her feline walk,
   idle hair-twitching, flinches, stagger and death (she collapses as the severed main braid detaches and crawls off into the dark).

## Tripo

**Recommended: yes (body only; hair built by hand).** Text to model, family `hd`, `v3.5-20261108`, textured, biped rig fitted to our
kit with a jaw bone added (the dress's hem flared in the mesh, no cloth columns), our own decimation to 14,000 / 6,800 / 3,000 triangles on a 1024 px page. **Tripo generates
her body in the dark 1916 dress with her hair pulled close to the scalp**, and all ten living ropy hair-strands and knotted main braids
are modelled and rigged by hand from the scalp so they never fuse to the back, whip cleanly to 2.6 m, and detach to crawl away in
`death`. The prompt (to be sent exactly; key `s11-medusa_gorgon-a-<date>`):

> A sinister young woman of 1916 from a classic Gothic horror tale, full body, standing upright in a symmetric A-pose, arms held away
> from the body, slim and graceful in posture like a tigress. Deep olive-ivory pale complexion, small classically regular cold
> features, large very dark haunting eyes with no glow, dark lips, jet black hair pulled sleek and tight close to the skull with no
> loose hair hanging down (hair tendrils will be added separately). Dressed in a slim, austere, high-collared long dark charcoal-black
> period gown of 1916 reaching to dark laced ankle boots, long tight sleeves, long slim hands with dark nails. Grim realistic Gothic
> horror portrait, unsettling and composed, not cartoon, not cute.

Negative prompt: `snakes, reptile scales, green skin, glowing white eyes, long loose hair, flowing hair, tentacles, nude, revealing
clothes, modern clothes, jewelry bright, crown, horns, wings, smiling, cartoon, cute, anime, base, pedestal`

## How it was made (Phase 11b, 2026-12-11)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above, sent exactly): one generation
of the four allowed, kept.

- `s11-medusa_gorgon-a-2026-12-11` (task `01a265b6-c82a-7421-af50-ba56890e5bc5`): a slim young woman in an A-pose, a high-collared
  charcoal gown to mid-calf over dark laced boots, long tight sleeves, a pale face with small regular features and dark lips, the hair
  drawn tight to the skull into a small knot behind (no loose hair, as asked). Nothing of the tale's caricature; nothing cute. Rigged by
  Tripo as a biped (`s11-medusa_gorgon-a-rig-2026-12-11`, task `01a265b9-5400-7d87-8d95-930abd67409a`), exported as glb and brought by
  `tripo_body.py medusa_gorgon <glb>`.

**Changes by hand** (`tools/creatures/creatures/medusa_gorgon*.py`):

1. **The skeleton**: Tripo's biped joints read into the kit's (`tripo.Fitted`, its own weights), a jaw added by hand (the lower lip
   and the small chin below the line of the mouth, y 1.553, eased onto it); then **ten chains of her own hung from the head**
   (`_hair.add`): `braidL`, `braidR` of six bones, `tress0`..`tress7` of four: **73 bones** in all.
2. **The hair** (`medusa_gorgon_hair.py`): ten tubes made in code, each ring on the bone it lies along (or shared by the two meeting
   there), tapering from the scalp, each end swollen into a blunt, flattened knot (the braids' 5.4 cm round, the tresses' 3.3 cm):
   1,084 triangles in every level. At rest they fall from the back of her head, clear of her back, her seat and her skirt and of each
   other (2.4 cm at the nearest), the braids to 0.27 m from the ground, the tresses to 0.34 to 0.42 m: **below her knees** (0.54 m).
   Each rope is posed every frame along a line, never keyed bone by bone: its hang (carried by the head, turned only with the way her
   face looks, swung back off her trunk as far as she leans forward), or a curve sent to a point in her frame (`reach_<rope>`), bowed,
   writhing (`wave_<rope>`), swung from the one to the other a bone at a time about its root, each bone drawn out by its own offset
   so a rope reaches **2.6 m** (twice its length) and never crushed into itself (sent nearer than its length, it rears in a loop or an
   S). `braidR`'s root hangs from the head like the others, so in every clip but `death` it goes where her head goes; in `death` the
   channel `free` moves it off the scalp, by an offset of its first bone's own worked out from where her head is on that frame, and it
   crawls off.
3. **The page** (`medusa_gorgon_paint.py`): Tripo's colours, its baked light drawn in; the face and hands pulled to a pale olive-ivory
   (the tale's "deep olive—like old ivory"), the gown kept a dark charcoal, the scalp ink-black; the **eyes large and near-black**,
   shadowed lids and a small wet glint, the **lips dark**, the nails dark; the ropes oily ink-black, crinkled, with an oily sheen by
   their normal. No glow anywhere.
4. **The mesh**: Tripo's HD body collapsed by our own decimation (`mesh_ops.py`), more texels to the face, the jaw and the hands
   (`DENSITY`, `spare`); the hem as Tripo made it, skinned to the thighs and shins (no cloth columns, and so no drape: she is not in
   `tests/modelDrapeBuilt.test.ts`, which takes only bodies hung with cloth).

**Numbers**: 14,000 / 6,800 / 3,000 triangles over three levels (the hair's 1,084 in each); 73 bones (the ropes' 44 among them, the
jaw one); one 1024 px page, 259 texels to the metre, 34% of it used, every triangle 0.63
to 1.79 of the median and none pulled past 1.34; 2,098,144 bytes; 21 clips; 1.76 m tall in her 1.89 m capsule. Her hurt shape is
baked from the model (`hurt_bake.mjs medusa_gorgon`: 71 capsules, 15 clips), the ropes' capsules with it where they lie and where they
strike; each forearm's capsule stops 6 cm short of the wrist, so a cut there takes the hand, as the gore test asks.

**As built, against the table above**: the parts are the body's sixteen (`hips`, `chest`, `head`, `jaw`, the arms, forearms, hands,
thighs, shins and feet), `braidL`, `braidR` and **`tresses`** (the eight ropes as one part: a model holds twenty at most). The anchors
`knotL`, `knotR` (each braid's knot), `tip0`..`tip7` (each rope's knot), `clawL`, `clawR` (the nails), `palmL`, `palmR`, `eyeL`, `eyeR`,
`mouth`, `muzzle`, `crown`, `chest`, `heelL/R`, `ballL/R`, `footL/R`. Her hem is the mesh's, not cloth: she is not in
`tests/modelDrapeBuilt.test.ts` (the table above said she would be; that test takes only bodies hung with cloth).

## Clips

`idle` (360 frames: upright and still as a portrait, a slow breath, the weight eased from foot to foot, the head turned a little and
held, the long fingers closing; the ropes stir each of itself on its own uneven beat, and twice a loop the coils tighten about her
head), `walk` (64: a slow, gliding, feline stride inside the narrow gown, the hips rolling over each foot, the head level and still, the
ropes swinging after the hips each a little late), `run` (36: long and low as a cat, the trunk leant in, the ropes streaming out behind),
`turn` (44: the eyes go round first and the body after), four hurts (24 each: jarred from her stillness, the head snapped, the ropes
whipped after it), `stagger` (34: the head thrown back and the lips parted, the ropes flung up, and she composes herself), `death` (80,
below), `arrive` (160: composed, her eyes on you, the coils tightening as she speaks), `phase` (120: the ten ropes rise from her back and
spread about her head like a hood, writhing, and sink), `speak` (60, a loop the game lays over what plays while she speaks: the jaw
small and slow), and her eight blows. `guardBreak` and `parried` play `stagger`, `evade` plays `run` (`BORROWS`). Her jaw moves in
`speak`, `arrive`, `phase` and `death` (`tests/cinemaMore.test.ts`: she speaks).

**Her death** (as `data/bossDeathsWaking.ts` has it: "A blade may take her as the machete did; the braid goes on alone, crawling off
into the dark"): the cut takes her (7: the head snapped back, the claws up, a word on her dark lips), she sinks to her knees with the
ropes spilled over the ground behind her (22), goes over onto her right side (28 to 44), the ropes laid out over the ground in a fan
about her head, none across another; and as she lies still (48) **the great right braid leaves her**: its root comes away from her head
where it lies, sinks to the ground, and it crawls off alone, knot first, writhing as a serpent goes, 1.5 m by her last frame, while her
jaw still moves. A killing blade may take an arm (`SEVER`: the arms, forearms and hands, `kill`), never the head the hair hangs from.

## Her blows (as built)

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `gorgon_coil` | 91 | both braids thrown out to her sides, then drawn up high behind her head and coiled (the tell), then darted out far, the right knot across her right, the left's across her left, hooked in and coiled as a python's, and drawn back | reach 2 m, radius 0.5 m, at 1.13 m, arc 30..-30, 35 to 41, unblockable | `knotL`, `knotR` | 8 cm inside |
| `gorgon_glance` | 82 | the chin drawn level, the coils tightening about her head, the large dark eyes fixed while the gaze lasts | the gaze, range 20 m, 22 to 38 | (`eyeR`) | none |
| `gorgon_strike` | 83 | low, the braids reared up beside her head like rattlers, the knots poised over her shoulders (the tell); she springs a long way in and they strike side by side where the game wounds, the ropes streaming back | reach 1.1 m, radius 0.55 m, at 1.04 m, arc 15..-15, 39 to 49, lunge 4.8 m | `knotL`, `knotR` | 37 cm inside |
| `gorgon_strike_2` | 79 | (its chain) low, the hands drawn back by her hips, the left braid reared (the tell), then the leopard's spring, claws out, the left braid snapping through beside them | reach 1.1 m, radius 0.55 m, at 1.04 m, arc 15..-15, 23 to 31, lunge 2.4 m | `clawR`, `clawL`, `knotL` | 34 cm inside |
| `gorgon_dance` | 45 | the arms lifted out from her sides, the ropes thrown out and up to her sides, and she turns once round to her left at 18° a frame, the ten ropes flown out flat about her, none ahead of her face | reach 1.3 m, radius 0.5 m, at 1.13 m, arc 180..-180, 33 to 39 | `tip0`..`tip7`, `knotL`, `knotR` | 24 cm inside |
| `gorgon_dance_2` | 82 | (its chain, from where the turn ends) down low, the claws by her knees (the tell), and a long low spring, claws first | reach 1.5 m, radius 0.8 m, at 0.76 m, straight ahead, 26 to 31, lunge 2 m | `clawL`, `clawR` | 15 cm inside |
| `gorgon_tresses` | 93 | the ropes drawn up behind her, the arms out (the tell), then flung out flat behind her as she whirls with the sweep, so the fan of ropes lashes all about her, out to 2.35 m | reach 2.6 m, radius 0.7 m, at 0.95 m, arc 150..-150, 34 to 46 | `tip0`..`tip7`, `knotL`, `knotR` | 23 cm inside |
| `gorgon_portrait` ¶ | 131 | her great right braid coiled high over her right shoulder, her chin raised (the tell), then it uncoils and lashes far out ahead of her, 2.25 m, and sweeps the short arc as she turns after it | the long sweep, arc 50..-50, 12 m long, 0.8 m wide, 40 to 84 (`beamStyles.ts`: `'braid'`) | (`knotR`) | none (a sweep) |

**Blow changes** (the author may overturn any; no number of any blow changed):

1. **(blow change ¶)** `gorgon_portrait` re-staged as **her great braid** uncoiling and sweeping the short arc, as this sheet proposed:
   `by: 'braidR'`, `from: 'knotR'`; its tip rewritten without "portrait's gaze", *"Her great braid uncoils and sweeps a short arc. Get
   behind where it began, or roll through."* (91 characters), its German, Spanish and French with it
   (`src/data/lang/story/{de,es,fr}/blows.ts`). Its numbers, its name and `beamStyles.ts`' `'braid'` kept.
2. **(blow change)** every blow now names what strikes and where from (`by`, `from` in `data/bossMovesFirst.ts`; they named none):
   `gorgon_coil` and `gorgon_strike` the braids from `knotR`, `gorgon_glance` the head from `eyeR`, `gorgon_strike_2` and
   `gorgon_dance_2` the hands from `clawR`, `gorgon_dance` and `gorgon_tresses` the tresses. What the game wounds is unchanged.
3. **(staging, not data)** `gorgon_dance` throws no rope ahead of her face: from the back of her head a rope sent ahead swings through
   her face or chest. She turns at 18° a frame so the gap ahead of her is never where the game's sphere (going round six times as fast)
   is on a frame it wounds; a rope's tip is within the sphere on every one of them.

## Invented in the build (to the list above; the author's rule of 2026-12-07)

The tale gives the hair's length ("well below her knees"), its ropes and strands, its oily, crinkly, iron-wire stuff, the knotted ends
like heads, that it moves of itself, tightens about her head, strikes like a rattler, coils like a python and crawls off alone; her
tigress's grace, her leopard's spring, her hypnotic look and the Roodmas dance. It gives no more of how any of it moves; so:

4. **The ropes' layout**: where each of the ten leaves her scalp and how it falls behind her (the braids outermost, from behind her
   ears; the tresses between and below them, two from the crown), their girths (the braids 3.4 cm round, the tresses 2.3) and the knots'
   size and blunt, flattened shape (5.4 and 3.3 cm).
5. **How far a rope reaches**: drawn out to twice its length (to 2.6 m in `gorgon_tresses`, as the game's blow reaches), the skin
   between its joints drawn out with it; a rope sent near its root rears in a loop or coils in an S.
6. **How the braid leaves her**: its root comes away from her head only when she lies still in `death`, sinks to the ground and goes
   knot first, writhing, 1.5 m in the half second left; in every other clip it hangs from her head as the others do.
7. **How the ropes hang**: from her head, turned with her face's way but never its nod, swung back off her as far as she leans forward,
   stirring each of itself a few centimetres; in the run and the lunges streaming back.
8. **The staging of every clip**: her stillness, her gliding walk and cat's run, the hurts, the stagger, her fall onto her right side,
   her ropes spilled and fanned over the ground about her head, the hood of ropes of her phase, and each blow's tell and stroke
   (Her blows (as built), above).
9. **Her colouring**: the pale olive-ivory of the face and hands, the near-black eyes with a small wet glint, the dark lips and nails,
   the charcoal gown kept from Tripo, the ropes' oily sheen.
10. **Her jaw's speech**: small and slow, the head held (her lines are recorded; only the jaw moves).

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-11, from a scratch copy that does not press `h`), the model on the
left, her old sprite on the right:

![four sides and two quarters by moon](medusa_gorgon_turn_moon.png)
![the same by the investigator's lantern](medusa_gorgon_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): coil 38, glance 30, strike 44, strike_2 27, dance 36, dance_2 28, tresses 40, portrait 62 (the braid's sweep)](medusa_gorgon_strike.png)
![motion strips from her left: walk (0 to 56); the coil (0, 12, 20, 28, 33, 36, 40, 56); the dance (0, 12, 20, 26, 30, 34, 38, 44); her death (0, 7, 16, 22, 30, 44, 62, 79)](medusa_gorgon_motion.png)

**Look pass**: by moon she reads as a slim, upright woman in a dark gown, a pale face with dark eyes, and the ten black ropes falling
behind her to below her knees, darker and plainer than her magenta sprite; by the lantern her face shows pale ivory and the ropes an
oily black. The walk glides, the ropes swinging late; in the coil the braids rise behind her head and dart out as far as she is tall;
in the dance the ten ropes fly out flat about her as she turns; she dies on her side with the ropes fanned about her head, and the
right braid crawls off alone.

## What I could not judge

- **Her hem** is the mesh's as Tripo made it, skinned to the thighs and shins: it bends with the legs, it does not drape or swing.
- **The eight tresses are one part** (`tresses`): a cut or a hurt there is one part, not eight; the braids are each their own.
- **The ropes touch each other only as the gate allows**: there is no rope-on-rope collision in the solver; the staging keeps them
  apart, and the touches allowed as brief (two frames at most, 3 cm at most) are: in `death` the left braid on a tress and two
  tresses as they are laid out, a foot on a thigh as she goes over (1.5 to 1.9 cm); in `phase` two tresses as the hood sinks
  (1.8 cm); in `gorgon_portrait` the right braid on the right shin as it lashes out (2.0 cm).
- **The braid's crawl** is 1.5 m in the half second her death clip leaves it; the game does not carry it further (it ends with the
  clip), and its free root is only in `death`.
- **The dance's feet** slide while the game moves her its 0.8 m: the turn is keyed in place.
- **A faint bluish halo** shows near her head in some shots by moon; I could not tell whether it is the scene's mist or the page's edge.
- **Her eyes**: large and dark as the tale has them, but at the game's distance only two dark marks; the "hypnotic" look is the
  blow's, not the paint's.
- **Motion in play**: frame strips and stills only, no played fight and no video.

