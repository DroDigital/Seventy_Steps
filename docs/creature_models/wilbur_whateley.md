# Wilbur Whateley

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §27); **built in Phase 11b** (2026-12-12; How it was made, below). A horror of Dunwich
(`src/data/entities/named.ts`, `caster`, standing 31, middle band), fought in the boarded upstairs of the Whateley Farmhouse
(`src/data/lairs.ts`, `hallSetsLairs.ts`); in his first phase he summons the Thousand Young of Shub-Niggurath (Phase 11,
docs/creature_models/thousand_young.md). His blows' data live in `src/data/bossMovesMiddle.ts`; their review and the decisions are §27
and "Decided (2026-12-08, Phase 11)".

## The tale's words

"The Dunwich Horror" (*Weird Tales*, Apr. 1929), read on hplovecraft.com, terror.us and yankeeclassic.com. Living, in his tightly
buttoned clothes:

> "Wilbur was never subsequently seen alive and conscious without complete and tightly buttoned attire, the disarrangement or threatened
> disarrangement of which always seemed to fill him with anger and alarm."

> "though he shared his mother's and grandfather's chinlessness, his firm and precociously shaped nose united with the expression of
> his large, dark, almost Latin eyes to give him an air of quasi-adulthood and well-nigh preternatural intelligence. He was, however,
> exceedingly ugly despite his appearance of brilliancy; there being something almost goatish or animalistic about his thick lips,
> large-pored, yellowish skin, coarse crinkly hair, and oddly elongated ears."

His bearing, height, voice and habits: "shabby, dirty, bearded, and uncouth of dialect"; "Almost eight feet tall, and carrying a cheap
new valise from Osborn's general store, this dark and goatish gargoyle"; "The bent, goatish giant before him seemed like the spawn of
another planet or dimension"; "speaking in that strange, resonant fashion which hinted at sound-producing organs unlike the run of
mankind's"; "he muttered in his heavy bass voice"; "he rose and strode out of the building, stooping at each doorway"; "studied
Whateley's gorilla-like lope"; "he was obliged to carry a pistol in order to traverse the countryside in safety"; "Near the central desk
a revolver had fallen, a dented but undischarged cartridge later explaining why it had not been fired."

What lies beneath the buttoned clothes, seen at his death in Miskatonic Library:

> "The thing that lay half-bent on its side in a foetid pool of greenish-yellow ichor and tarry stickiness was almost nine feet tall,
> and the dog had torn off all the clothing and some of the skin. . . . It was partly human, beyond a doubt, with very man-like hands and
> head, and the goatish, chinless face had the stamp of the Whateleys upon it. But the torso and lower parts of the body were
> teratologically fabulous, so that only generous clothing could ever have enabled it to walk on earth unchallenged or uneradicated."

> "Above the waist it was semi-anthropomorphic; though its chest, where the dog's rending paws still rested watchfully, had the leathery,
> reticulated hide of a crocodile or alligator. The back was piebald with yellow and black, and dimly suggested the squamous covering of
> certain snakes. Below the waist, though, it was the worst; for here all human resemblance left off and sheer phantasy began. The skin
> was thickly covered with coarse black fur, and from the abdomen a score of long greenish-grey tentacles with red sucking mouths
> protruded limply. . . . On each of the hips, deep set in a kind of pinkish, ciliated orbit, was what seemed to be a rudimentary eye; whilst
> in lieu of a tail there depended a kind of trunk or feeler with purple annular markings, and with many evidences of being an
> undeveloped mouth or throat. The limbs, save for their black fur, roughly resembled the hind legs of prehistoric earth's giant
> saurians; and terminated in ridgy-veined pads that were neither hooves nor claws."

> "When the thing breathed, its tail and tentacles rhythmically changed color, as if from some circulatory cause normal to the
> non-human side of its ancestry. In the tentacles this was observable as a deepening of the greenish tinge, whilst in the tail it was
> manifest as a yellowish appearance which alternated with a sickly greyish-white in the spaces between the purple rings."

His ichor, last words, diary and end: "Of genuine blood there was none; only the foetid greenish-yellow ichor"; `"N'gai, n'gha'ghaa,
bugg-shoggog, y'hah; Yog-Sothoth, Yog-Sothoth. . . ."`; "When the medical examiner came, there was only a sticky whitish mass on the
painted boards, and the monstrous odour had nearly disappeared. Apparently Whateley had had no skull or bony skeleton; at least, in any
true or stable sense. He had taken somewhat after his unknown father." From his diary: "Grandfather kept me saying the Dho formula
last night"; "the Dho-Hna formula"; "the Aklo for the Sabaoth"; "Shot Elam Hutchins' collie Jack when he went to bite me"; "They from
the air told me at Sabbat"; "I can see it a little when I make the Voorish sign or blow the powder of Ibn Ghazi at it".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his height and carriage | "almost nine feet tall"; "bent, goatish giant"; "stooping at each doorway"; "gorilla-like lope" | `giant`, scale 3.2 | a stooped, loping giant about 2.75 m tall in his bend inside the 3.04 m capsule |
| his head and face | "very man-like hands and head, and the goatish, chinless face"; "firm ... nose", "large, dark, almost Latin eyes", "thick lips, large-pored, yellowish skin, coarse crinkly hair, and oddly elongated ears", "bearded" | "a goat-like head" | **a gaunt, chinless, yellowish, bearded human-like face** with dark eyes, thick lips, coarse dark crinkly hair and long ears—ugly and animalistic, **never** a literal goat's head |
| his hands | "very man-like hands" | `limbs: 2` | long, bony, yellowish man-like hands reaching out from shabby sleeves |
| his clothes | "complete and tightly buttoned attire"; "shabby, dirty" | "a long red-brown coat ... thin legs and writhing tentacles on his torso" (`palette: 'rust'`) | shabby, dirty, loose rust-brown New England farm overcoat, waistcoat and dark trousers: **buttoned tight in phase 1**, **burst open down the front in phase 2** when the feelers lash out |
| beneath the clothes (phase 2) | reticulated crocodilian chest; yellow-and-black piebald snake-like back; coarse black fur below the waist; a score of greenish-grey abdominal tentacles with red sucking mouths; two hip-eyes in pinkish ciliated orbits; purple-ringed tail-trunk ("many evidences of being an undeveloped mouth or throat"); saurian black-furred legs with ridgy-veined pads | "writhing tentacles on his torso" (`tentacles: 8`) | exposed when the coat bursts open in phase 2: crocodilian chest, piebald torn-back glimpses, coarse black fur, **twenty** greenish-grey red-mouthed abdominal tentacles (ten that strike, ten lesser led by them: Rework, below), both pink-rimmed hip-eyes, purple-ringed tail-trunk behind, thick saurian lower legs |
| his blood | "foetid greenish-yellow ichor" | `gore.ts`: `S('yellow')` | kept; fits the tale |
| his book | Dr. Dee's defective *Necronomicon* | `shotForms.ts`: `'page'` | a worn leather-bound folio carried in his left hand |
| his field note | (the game's words) "Wilbur Whateley came to his growth in a year and a half, stood seven feet tall at ten, and read the Necronomicon aloud in the barn in his grandfather's voice. He is not entirely his mother's son." | | **reported**: in the tale he was 6'9" at twelve, over 7 ft at fourteen and almost 9 ft at fifteen-and-a-half; and his voice was his own "heavy bass voice", not his grandfather's |

## Sheet

(As planned on paper. What was built of it: How it was made and Rework, below; his triangles and what he wears: the last section.)

**Size and capsule** (`data/bodies.ts`, unchanged): `giant` (`[0.95, 0.2]`) at a sprite scale of 3.2: **3.04 m tall, 0.64 m in
radius**. Stooped forward in his gorilla-like lope, he stands about 2.75 m tall ("almost nine feet tall"), fitting cleanly inside the
3.04 m capsule with every baked hurt part lying directly on his body and coat.

**Budget**: horror (named tier) — 14,000 / 6,800 / 3,000 triangles, one 1024 px page, at most 128 bones.

**Body plan**: jointed, on the `biped` kit with heavy, slightly crouched saurian leg proportions and a jaw bone (32 bones), coat skirts
flared at the hem in the mesh (no cloth columns: Phase 10's lesson) and the two split front panels on one hinge bone each (`coatL`,
`coatR`, swung open by the `phase` clip), a rigid book part (`book`, 1 bone in the left hand), **ten** greenish-grey
red-mouthed abdominal tentacles on 4-bone chains (`feeler0`..`feeler9`, 40 bones; hidden via a `stowed` morph inside the buttoned coat
in phase 1, uncoiling through the split coat in `phase` and phase 2), and the **purple-ringed tail-trunk** behind (`tail`, 5 bones,
likewise hidden under the long coat tails in phase 1 and emerging in phase 2) — roughly **80 bones** in all, comfortably inside 128.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR`, `palmL`, `palmR` | parts, anchors | his very man-like long hands | `wilbur_hands` (both reach out), `book` held in left hand |
| `book` | part, anchor | Dr. Dee's *Necronomicon*, left hand | `wilbur_words` (pages/words loosed from it), `wilbur_sabbat`, `summon`, `arrive` |
| `feeler0`..`feeler9` | parts (4-bone chains, `stowed` morph in phase 1) | ten long greenish-grey abdominal tentacles with red sucking mouths | `phase` (coat splits, feelers burst free), `wilbur_feelers`, `wilbur_feelers_2`, `wilbur_draw` / `_burst` |
| `tail` | part (5-bone chain, `stowed` morph in phase 1) | purple-ringed undeveloped throat-trunk behind the hips | `wilbur_bleat` (re-staged: swells as he roars), `wilbur_draw`, phase 2 idle |
| `hipEyeL`, `hipEyeR` | anchors | rudimentary eyes in pinkish ciliated hip orbits | exposed in phase 2 beneath the torn coat |
| `jaw`, `mouth` | part, anchor | the chinless thick-lipped mouth | `wilbur_bleat` (re-staged), `wilbur_words`, `summon`, his recorded lines |
| `eyeL`, `eyeR` | anchors | large dark Latin-like eyes | flinches, idle gaze |
| `coatL`, `coatR` | parts (one hinge bone each; the hem flared in the mesh) | the shabby rust-brown overcoat's split front panels | buttoned in phase 1, flung wide in phase 2; robed, so listed in `tests/modelDrapeBuilt.test.ts` |

## His blows (as in `src/data`, and as decided, §27)

All blows come from `src/data/bossMovesMiddle.ts` (middle band; phase 1: `wilbur_words` 2, `wilbur_hands` 1, `summon` 1 calling
`thousand_young`, `wilbur_sabbat` 1; phase 2 below 40%: `wilbur_hands` 2, `wilbur_feelers` 2, `wilbur_bleat` 1, `wilbur_draw` 1). Six
are kept as they stand; one is re-staged (marked `¶` for the author to overturn):

- `wilbur_words` (`projectile`, windup 42, 2 bolts, spread 20, speed 11, radius 0.3, power 0.9, `shotForms.ts`: `'page'`; *"Two words
  of the book, spread apart. Stand between them."*): **kept** (invented, fitting). He raises the open *Necronomicon* in his left hand,
  makes the Voorish sign with his right, and chants the Dho-Hna formula as two torn-page glyphs fly from the book.
- `wilbur_hands` (`grab`, windup 28, active 6, reach 1.3, radius 0.5, arc [45, -75], power 1.4, unblockable; *"His long hands reach from
  under the coat. Roll away; no guard holds them."*): **kept.** Stooping forward in his gorilla-like lope, both long man-like hands
  shoot out from the shabby sleeves to seize.
- `summon` (`thousand_young`, windup 40): **kept.** He raises the open book and calls out the hill-chant to summon the Thousand Young
  (noted: in the tale Wilbur kept his twin upstairs rather than calling the Thousand Young).
- `wilbur_sabbat` (`thunderfall`, windup 40, once, rest 300, 4 marks in ring [0, 6], delay 34, stagger 12, radius 1.25, power 0.9;
  *"Thunder falls on Sentinel Hill, slow and heavy. Leave each mark as it flares."*): **kept.** He holds the book overhead and calls the
  Aklo for the Sabaoth ("They from the air told me at Sabbat"); thunder answers over the hill.
- `wilbur_feelers` → `wilbur_feelers_2` (`tentacle_burst` chain, windup 22/12, active 12/12, recovery 10/band, arc [90, -90] then
  [-90, 90], reach 2, radius 0.7, power 0.8/0.8; *"The feelers under his clothes lash out, and back. Roll through the first, and
  again."*): **kept.** Through the burst front of his coat, the ten greenish-grey red-mouthed abdominal tentacles whip across and sweep
  back in return.
- `wilbur_bleat` (`roar`, windup 20, active 14, range [0, 12], sanity 1; currently *"A goat's cry out of a man's throat takes the mind.
  Steady yourself."*): **re-staged ¶.** Wilbur never bleats like a goat in the tale: he speaks in "his heavy bass voice" and "that
  strange, resonant fashion which hinted at sound-producing organs unlike the run of mankind's", crying `"N'gai, n'gha'ghaa,
  bugg-shoggog, y'hah; Yog-Sothoth, Yog-Sothoth"` at the end, while his purple-ringed tail-trunk shows "many evidences of being an undeveloped mouth or throat". Re-stage as
  **an inhuman resonant bass shriek out of alien sound-organs** (head thrown back, mouth wide, purple-ringed throat-trunk swelling
  behind)—numbers unchanged, on-screen line rewritten without "goat's cry" (e.g., *"A resonant inhuman roar from organs not wholly
  human takes the mind. Steady yourself."*).
- `wilbur_draw` → `wilbur_draw_burst` (`vortex` → `vortex_burst`, windup 24/8, active 50/6, once, rest 420, pull speed 3.2, range 11,
  burst radius 3.8, power 1.5; *"He draws you in toward the feelers. Run from the pull, then roll as it breaks."*): **kept** (invented,
  fitting). He throws the burst coat wide and braces on his saurian legs while the ten sucking-mouthed tentacles and purple-ringed
  tail-trunk draw the prey inward before snapping violently outward.

## Invented, fitting (the author's rule of 2026-12-07)

The tale describes Wilbur's face, height, voice, tightly buttoned shabby dress, and every monstrous detail underneath when his clothes
are torn away, while never showing him fight a human enemy (only dogs); so:

1. **The coat's colour and cut**: keeping the frames' worn rust-brown rural New England overcoat over shabby dark trousers and heavy
   laced farm boots (and a holstered revolver at his hip, never drawn, recalling his dented cartridge in the library).
2. **The phase-2 burst**: his tightly buttoned coat splitting open at 40% health so he honours both "never subsequently seen alive and
   conscious without complete and tightly buttoned attire" in phase 1 and the full anatomical reveal of the abdominal tentacles,
   crocodilian chest, hip-eyes and tail-trunk in phase 2.
3. **`wilbur_words` and `wilbur_draw` / `_burst`**, plus the staging of `wilbur_hands`, `wilbur_sabbat`, `wilbur_feelers`, the
   re-staged `wilbur_bleat`, his gorilla-like loping walk/run, his `arrive` turning a page, and his `death` collapsing onto his side as
   he softens toward a boneless whitish mass.

## Tripo

**Recommended: yes (clothed giant body; monstrous phase-2 interior and tentacles built by hand).** Text to model, family `hd`,
`v3.5-20261108`, textured, biped rig fitted to our kit with a jaw bone and two coat-panel hinge bones added (the hem flared in the mesh), our own decimation to
14,000 / 6,800 / 3,000 triangles on a 1024 px page. **Tripo generates the nine-foot bent shabby giant in his buttoned rust-brown
overcoat and his gaunt, chinless, yellowish bearded human face**, and the split front opening, crocodilian reticulated chest,
piebald back patch, black-furred abdomen, hip-eyes, ten greenish-grey red-mouthed tentacles, purple-ringed tail-trunk and *Necronomicon*
are modelled and rigged by hand so they stow cleanly in phase 1 and burst free in phase 2. The prompt (to be sent exactly; key
`s11-wilbur_whateley-a-<date>`):

> Wilbur Whateley from H. P. Lovecraft's "The Dunwich Horror", full body, standing in a symmetric A-pose with a slight stoop, arms held
> away from the body, legs apart. An almost nine-foot-tall gaunt, bent rural New England giant of the 1920s, unnaturally long-limbed
> with very long man-like bony hands. A deeply unsettling, ugly, chinless human-like face—NOT an animal head: large-pored yellowish
> skin, a firm sharp nose, large dark intense eyes, thick lips, sparse shabby dark beard, coarse dark crinkly hair, oddly elongated
> human ears, and an almost goatish cast to his narrow chinless jaw. Dressed in complete, tightly buttoned, shabby dirty rural clothes
> too loose for his huge stooped frame: a long worn dark rust-brown wool overcoat buttoned all the way up, dark worn trousers, and
> heavy muddy farm boots. Grim realistic 1920s rural horror portrait, terrifying and uncanny, not cartoon, not cute.

Negative prompt: `goat head, animal head, horns, hooves, demon, satyr, faun, tentacles visible, monster chest, open coat, wizard robe,
top hat, smiling, cartoon, cute, fantasy armor, base, pedestal`

## How it was made (Phase 11b, 2026-12-12)

**The tale, read again** for this build (2026-12-12) on Wikisource, the *Weird Tales* text of April 1929 (hplovecraft.com answered
503; the author approved another public-domain host). It bears out every quotation above. Its own words beside them: the diary has
"the Yoorish sign" (later texts "Voorish") and "the power of Ibn Ghazi" (Armitage reads "powder"); at his death "the great black eyes
fell in"; "bits of shoe-leather and fragments of apparel" were left of what he wore; it names no coat and no boots on him (his clothes
are only "complete and tightly buttoned attire"); "very man-like hands" are seen only on the corpse; the tentacles' arrangement follows
"the symmetries of a cosmic geometry unknown to earth"; and he never fights a man in it (he shot a collie, and carried a pistol against
the dogs).

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above, sent exactly): two
generations of the four allowed.

- `s11-wilbur_whateley-a-2026-12-12` (task `01a26824-b6ce-70e8-a370-33b75733e600`): a bald, big-headed goblin in a crouch, the limbs
  too short, the face a cartoon's, no crinkly hair. Set aside.
- `s11-wilbur_whateley-b-2026-12-12` (task `01a26828-1a02-712a-8488-9d429fa9f1d5`): a gaunt, bent giant in a long, worn, rust-brown
  coat buttoned to the throat over dark trousers and heavy boots, long bony hands, a chinless bearded face with dark eyes, coarse dark
  hair. Kept. Rigged by Tripo as a biped (`s11-wilbur_whateley-b-rig-2026-12-12`, task `01a2682c-3b63-7723-89be-90a813ca554b`),
  exported as glb and brought by `tripo_body.py wilbur_whateley <glb>`.


**Changes by hand** (`tools/creatures/creatures/wilbur_whateley*.py`):

1. **The skeleton**: Tripo's biped joints read into the kit's (`tripo.Fitted`, its own weights), a jaw added by hand (the hinge under
   his long ears, the chin under his thick lips: chinless, it hardly stands out); a hinge bone on his chest for each upper front of his
   coat (`coatL`, `coatR`); the book's bone in his left hand; the coat's sixteen skirt bones (below); **ten feelers of six bones each**
   (`feeler0*`..`feeler9*`) rooted in two rows across his belly, and **the trunk** of seven (`trunk1`..`trunk7`) from the base of his
   spine: **115 bones** in all.
2. **The body made whole again**: the welded Tripo body had 16 handles in its head (the hair, the beard and the ears grown through each
   other) and others in the hands, so no chart of the page that held one could be laid flat, and the head broke into some two thousand
   triangles of its own. It is made again on 6 mm voxels before our decimation (`_closed`: Blender's voxel remesh, its largest piece
   kept), which closes them and keeps every shape the game can see.
3. **The coat** (`wilbur_whateley_coat.py`): Tripo made him in the long coat the prompt asked for, buttoned to the throat. It is cut down
   the middle of its front from the collar to where the skirts part over the thighs, and down the middle of its back to the hem (each
   edge 3 mm off the line). **The upper fronts** either side of the cut ride their hinge bones, buttoned in his first phase, flung 78°
   wide in `phase`. **The skirts hang as cloth** (the author, 2026-12-12; the paper had a hem flared in the mesh and no cloth columns):
   from his waist (1.55 m) to the hem at mid-thigh (1.06 m) they are taken off the thighs Tripo bound them to and hung on the drape's
   eight columns of two bones, as the Gorgon's gown and Keziah Mason's, pushed by both thighs in the clips and hung by the game's cloth
   solver (`DRAPE`), so they drape, lag and swing. **The burst** (a morph, `burst`) throws the skirts' front flaps back to his sides and
   tears the back open down its seam, so the feelers come out before him and the trunk behind. **The under-skin**, what the opened coat
   shows, is a sleeve of 280 triangles a few centimetres inside the coat from his crotch to his collar.
4. **The feelers and the trunk** (`wilbur_whateley_feelers.py`): tubes made in code, each ring on the bone it lies along: the feelers
   4.2 cm round at the root to 1.6 at the end, swelling to a 2.2 cm sucking mouth, about 2 m long (1.79 to 2.06); the trunk 1.13 m,
   ending in a swollen, lipped throat. 1,424 triangles in every level. **In his first phase they are put away** (`stowed`, a morph:
   drawn into his belly and the base of his back, nothing showing through the coat; `HIDES`: struck nowhere while put away). As he is
   carried in his second phase they **hang** from his belly nearly to the ground before him and curl up off it, limp, plumb whatever his
   stoop, and **stir**: each on its own uneven beat in every clip, and the game's slow sway running down them (`CHAINS`) so no change of
   clip breaks it. Each chain is posed every frame along a line, never keyed bone by bone: its hang, or a curve sent to a point in his
   frame and bowed, or a writhing across it; every blow sends them from their hang and returns them to it, whole in its first and last
   frame.
5. **The page** (`wilbur_whateley_paint.py`): Tripo's colours, its baked light drawn in; the face and hands drawn from Tripo's pale pink
   toward the tale's sallow yellow, the pores coarsened; the eyes laid again large and dark with a wet glint; the lip line darkened; a
   dark crinkled growth over his scalp (Tripo left him balding) and the beard kept dark; the coat's rust-brown kept and dirtied toward
   the hem and cuffs. Under the coat: the crocodile's reticulated hide on his chest and belly (a net of dark grooves between raised
   scutes), the yellow-and-black piebald over his back, the coarse black fur from the belly down, and on each hip a small dark eye in a
   pink, ciliated orbit; the feelers grey-green, paler beneath, a red mouth at each end and small red suckers down the inner side; the
   trunk grey between purple rings, its end a dark lipped throat; the book old dark leather, worn paler at the edges. No glow anywhere.
   (2026-12-13, to read at the game's distance: the feelers a greener grey, the trunk a sickly greyish-white between deeper purple
   rings, the scutes 8.5 cm with darker grooves, the piebald patches 20 cm, brighter and blacker, and the hip eyes half again larger,
   set in a dark rim.) (Since 2026-12-28 the page is not worn: of all this the painter still lays only what is under the coat, the hip eyes and
   the book; the last section.) **As he breathes** the feelers' green deepens and the trunk between its rings goes yellowish and back to
   greyish-white, as the tale has it: in the skin shader (`BREATH`, `data/creatureFx.ts`), 0.6 breaths a second, his idle's pace.
6. **His face made goatish** (`_goatish`, 2026-12-13, on Tripo's body before it is made whole): each ear drawn out to its side, a
   little down and back, as a goat's (to about 0.38 m from the middle of his face, the hair above left alone), and the chin drawn back
   up to 8 cm under the lips: "the goatish, chinless face", "oddly elongated ears". **His carriage** lifted out of the crouch he was
   made in (`CARRY`: carried 11 cm higher, the legs straighter, the chest lifted 6°; `HANG`: the hands by his thighs, not before his
   knees): still bent and stooped, his crown at 2.93 m; the lope stays long and low.
7. **The mesh**: Tripo's HD body (after 2) collapsed by our own decimation, more texels to the face, the jaw and the hands (`DENSITY`:
   the head and the jaw 1.5; the Gorgon's 1.8 put nine of his head's triangles past double the median, and with the drawn-out ears
   1.6 put the nose's base there), the coat's cut and the feelers, trunk, under-skin and book added in every level.

**What it came to**: 13,998 / 6,800 / 2,999 triangles; one 1024 px page at 120 texels to the metre, 34% of it used, a triangle's
density 0.68 to 1.91 of the median; 115 bones; 34 clips (2,476 frames); 2,307,748 bytes; 2.93 m tall as he is carried, in his 3.04 m
capsule. Its baked hurt shapes: 95 capsules over 23
clips (`src/data/hurt/shapes/wilbur_whateley.ts`, 176,422 bytes), its nearest part 0.53 m from where its capsule lets one stand.

## Clips

Each carried clip is made twice (`src/data/modelStages.ts`): as he is in his first phase (the coat buttoned to the throat, the book in his
left hand, the feelers put away) and in his second (`<clip>@1`: the coat flung wide, the book tucked under his left arm, the feelers and
the trunk hanging out and stirring). `idle` (300 frames: bent and heavy, a slow deep breath heaving his chest, the weight eased from foot
to foot, the head turned slowly and held, the long fingers closing; in his second phase the feelers and the trunk stir, each on its own
uneven beat), `walk` (72: a slow, rolling, heavy-footed stride, 1.5 m, the shoulders swinging over each foot and the long arms after
them), `run` (40: "Whateley's gorilla-like lope", long and low, 2.6 m, the trunk thrown forward over the bent legs), `turn` (48), four
hurts (26 each; in his second phase the feelers stir through them), `evade` (26: one long, low bound, both feet off the ground from its
second frame to the end of the game's 3.2 m carry, landing crouched), `stagger` (34: jarred, the long arms flung out, the jaw dropped; made
for each phase), `death` (80, below), `arrive` (372, 2026-12-23: bent over the book, he turns a page and lifts his dark eyes to you as he speaks; he hearkens to the
whippoorwills, whose cries keep time with a dying breath in the tale; and he stoops to you over the book from all his eight feet),
`phase` (150, below), `speak` (64, a loop the game lays over what plays while he speaks: the thick lips moving, slow), and his blows.
`guardBreak` and `parried` play `stagger` (`BORROWS`).

**His phase** (`phase`, 150 frames, laid over what he plays as his second phase begins): he tucks the book under his left arm, hunches
and strains, his fists before his belly (to 34); the coat bursts (34 to 40), its upper fronts flung wide on their hinges and the back
torn, his long arms flung wide and back and his head thrown back with his mouth open (the cry, 40); the feelers spill out of him (40 to
46) and lash out in a ring about him, the trunk lifted behind (58), again (80), and sink to hang (118 to 150). The game plays his second
phase's clips under it from frame 64 (its `swap` marker), where his pose is already theirs.

**His death** (as the library has it: "half-bent on its side"): the blow takes him (7: thrown back, the jaw wide, a cry); he sinks to his
knees (22), his right hand on the ground and his left clutched to his chest, the feelers spilled on the ground before him, the coat's
skirts keyed as Joseph Curwen's (laid back over his knelt heels); goes over onto his right side (30 to 44), the left hand kept clutched
to him, the skirts off his right thigh and then over his bent knees, the feelers thrown out over the ground before and below him; and
lies half-bent, heaving and twitching every few frames, the feelers laid out about him, while his jaw still moves. Made in his second phase (he dies there in play:
his first phase ends at 40% of his health). A killing blade may take an arm (`SEVER`: the arms, the forearms, his right hand), never the
left hand with the book.

## His blows (as built)

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `wilbur_words` | 87 | he lifts the book before him and reads, his right hand making the Voorish sign, and thrusts the open book out as the two words fly | two bolts from `book`, frame 42 (`LOOSES`) | (`book`) | none (a volley) |
| `wilbur_hands` | 87 | (made for each phase) the book tucked under his arm, he crouches with his right long hand drawn back to his right and his left low before him (the tell), then sweeps both out and across before him at chest height, the left a moment ahead, where the game seizes, and closes them on nothing; the book taken again | reach 2.08 m, radius 0.8 m, at 1.3 m, arc 45..-75, 35 to 41, unblockable | `palmL`, `palmR`, `clawL`, `clawR` | 4 cm inside the sphere (3 cm in his second phase's clip) |
| `summon` | 81 | the book held high, the other hand raised, his head thrown back calling the hill-chant | the brood called, frame 40 | | none |
| `wilbur_sabbat` | 94 | both arms raised high with the book, the Aklo called, and brought down as the thunder falls | four marks, frame 40 | | none |
| `wilbur_feelers` | 54 | his arms raised clear, the ten feelers drawn back to his right (the tell), then lashed across before him far out to his left, his body leaning 24 cm into it | reach 3.2 m, radius 1.12 m, at 1.3 m, arc 90..-90, 32 to 44 | `tip0`..`tip9` | 5 cm inside |
| `wilbur_feelers_2` | 70 | (its chain, from where the first ends) lashed back again to his right, and they sink to hang | the same, arc -90..90, 18 to 30 | `tip0`..`tip9` | 5 cm inside |
| `wilbur_bleat` ¶ | 74 | drawn in on himself, the chest swelling (the tell), then the head thrown back and the mouth wide, the arms flung back, the trunk reared up behind him with its throat open over his shoulder, the feelers splayed and trembling | the mind's roar, range 19.2 m, 20 to 34 | (`mouth`) | none |
| `wilbur_draw` | 75 | the arms thrown wide, braced on his legs, the feelers reaching far out before him (within 30° of his front, each on its own side) and curling in, each on its own beat, again and again; drawn in tight before him at the end | the pull, 24 to 74 | (`tip4`) | none |
| `wilbur_draw_burst` | 65 | (its chain) crouched with the feelers coiled tight before him, they snap out all about him at once, the trunk with them | radius 4.8 m about him, 8 to 14 | `tip0`..`tip9`, `throat` | 3.06 m inside (its 4.8 m sphere is about him) |

**Blow changes** (the author may overturn any; no number of any blow changed):

1. **(blow change ¶)** `wilbur_bleat` re-staged as **the resonant inhuman roar** out of organs not wholly human (the tale's "strange,
   resonant fashion which hinted at sound-producing organs unlike the run of mankind's"), as this sheet and §27 decided: `by: 'head'`,
   `from: 'mouth'`, the trunk reared as the undeveloped throat; its tip rewritten without "goat's cry", *"A resonant roar out of organs not
   wholly human takes the mind. Steady yourself."*, its German, Spanish and French with it (`src/data/lang/story/{de,es,fr}/blows.ts`).
   Its numbers and its name kept.
2. **(blow change)** every blow now names what strikes and where from (`by`, `from` in `data/bossMovesMiddle.ts`; they named none):
   `wilbur_words` his left hand from `book`; `wilbur_hands` the hands from `clawR`; `wilbur_sabbat` the hands; `wilbur_feelers`,
   `wilbur_feelers_2` and `wilbur_draw` the feelers from `tip4`; `wilbur_draw_burst` the feelers. What the game wounds is unchanged.
3. **(staging, not data)** his `evade` is his own clip (it borrowed the lope, which slid his feet through the game's 3.2 m carry): a bound
   with both feet off the ground over the carry (`render/models/modelPlayer.ts` now plays a model's own `evade` through the move).
4. **(staging, not data)** `summon` is staged with the book raised and the hill-chant called, as §27 has it; the tale has him summon
   nothing (he kept his twin upstairs).
5. **(staging, not data)** the feelers' lash (`wilbur_feelers`, `_2`) carries them to 66° either side of his front, not to the game's
   90° (its arc is kept): past 66° the ten crossed his own arm and side. In `wilbur_bleat` and the burst ring each feeler is splayed to
   its own side (to 70°), so none crosses another before him.
6. **(staging, not data)** `wilbur_hands` re-staged so that the left hand leads low before him and the right comes from his right
   (both were drawn back to his right; the left then passed through his chest), and his walk swings the hanging arms out past his knees
   (they brushed the thighs).
7. **(staging, not data)** (2026-12-13) in his second phase's `wilbur_hands` the right hand is brought round wide before him on frame
   28 and both hands are left out where they closed (carried higher, they went 3.5 and 4.7 cm into his chest).
8. **(picture, not data)** (2026-12-13) as the game turns him through a blow's wind-up (each blow's `track`), his legs shuffle round
   as his turn loop's do (`TURN_STEPS`), so a planted foot no longer turns with him on the ground; and the sim strikes him as his
   phase-1 body until the `phase` act's swap (frame 64), when the picture lets the feelers out.
9. **(staging, not data)** (2026-12-13) `wilbur_words`' book thrust out where the words fly: his palm at (0.08, 2.03, 0.74), was
   (−0.05, 1.86, 0.93); the book now hangs below his claw (Blow changes 10). 8 cm off. It is lifted higher to be read (his palm at
   1.83 m, was 1.58), and so in `arrive` (1.80, was 1.55), so it stands before his face and his right hand at its page.
10. **(picture, not data)** (2026-12-13, the author: the book did not sit in his hand and went through it) the book held in his
   claw, not through his palm (fitted to his posed hand: no point of the hand inside it), his left fingers and thumb held to that
   grip while he holds it, and his left hand 3 cm wider of his shin in his first phase (`HANG`). It is 10 cm thick, was 7: the gap
   his claw closes on. Tucked, it is where it was; his palm lifts it up under his arm to tuck it (and takes it again there) at
   (0.62, 2.05, 0.0), was (0.56, 1.76, −0.04): held lower, the hanging book lay in his thigh (`wilbur_hands`, `phase`).

## Invented in the build (to the list above; the author's rule of 2026-12-07)

The tale gives his height, his bend and stoop, his lope, his face, his hands, his tightly buttoned clothes, his voice, his book and
formulas, and everything under the clothes as the library saw it. It gives no more of how any of it moves; so:

4. **Ten feelers for "a score"**, each of six bones and about 2 m (the tale says only "long"), rooted in two rows across his belly, hanging
   nearly to the ground before him and curling up off it; their girth (4.2 cm at the root to 1.6 at the end), the red mouth at each end
   and the small red suckers along the paler inner side. The trunk's length (1.1 m) and girth; that it hangs from the base of his back.
5. **How the thing under the coat is laid out where the tale says nothing**: the crocodile hide over the chest and belly to his sides, the
   yellow-and-black piebald over the back, the black fur from the belly down to the coat's hem (the tale's "below the waist"), the two hip
   eyes 38 degrees to each side of his front at 1.34 m. His trousers and boots stay on him in his second phase (the tale tore his clothes
   off only at his death; "bits of shoe-leather" were left), so the saurian legs and the pads are not shown.
6. **How the coat bursts**: down the front from the throat to the hem and across the back's seam, the two upper fronts flung wide on their
   hinges, the back torn a hand's breadth apart.
7. **How the feelers are put away** in his first phase (drawn into his belly, nothing showing), and how they come out in `phase` (they
   spill from him as the coat bursts, lash out in a ring about him twice, and sink to hang).
8. **How the feelers live** between his blows: hanging limp and stirring each of itself on its own uneven beat ("protruded limply").
9. **The staging of every clip**: his bent wait, his heavy rolling walk, his long low lope, the flinches, the stagger, his death (below), his
   coming (bent over the book, turning a page), his phase, and each blow's tell and stroke (Blows as built).
10. **The book** as a worn leather folio, 40 × 30 × 10 cm (7 until 2026-12-13), in his left hand; tucked under his left arm when both
    hands are needed. How it is held (2026-12-13): clasped in his three-fingered claw, its top edge under the knuckles that hook over
    it, its front cover on his fingers and its back under his thumb (his left fingers and thumb held to that grip while it is in his
    hand, whatever a clip bends them to); tucked under his arm where it was. Painted as a book: the
    yellowed edges of its pages between the boards on three sides, a banded spine, a tooled frame on each board.
11. **His colouring** beyond the tale's words: Tripo's rust-brown coat kept, dirt on the cloth, the sallow skin pulled toward the tale's
    yellowish, the dark crinkly hair, the dark eyes; the feelers' greenish grey paler on their inner side; the trunk grey
    between its purple rings.
12. **His evade**: a long low bound, both feet off the ground (the game carries him 3.2 m).
13. **How he dies**: his left hand clutched to his chest as he sinks and goes over (the tale finds him already fallen), and the feelers
    thrown out over the floor before and below him, the two rows laid apart, as he lies (the tale: "half-bent on its side").
14. **His walk's arms**: the long arms hanging and swinging out past his knees as he walks (the tale gives his lope, not his arms).
15. **The size of what is under the coat** (2026-12-13): the scutes, the piebald patches and the hip eyes drawn larger than a body
    would have them, so they can be seen at the game's distance; the tale gives none of their sizes.
16. **How far the ears are drawn out**, and that they stand out sideways and droop a little as a goat's (the tale: "oddly elongated").
17. **The breath's pace and depth**: 0.6 breaths a second (his idle's), each body on its own beat; how deep the green and how
    yellow the trunk go are mine.
18. **His feet shuffling round** as he turns in a blow's wind-up: the game turns him; the steps are his turn loop's.


## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-12, from a scratch copy that does not press `h`, and that pins his
second phase's `idle@1` for the third picture), the model on the left, his old sprite on the right:

![four sides and two quarters by moon, his first phase](wilbur_whateley_turn_moon.png)
![the same by the investigator's lantern](wilbur_whateley_turn_lantern.png)
![the same by moon in his second phase: the coat burst and the feelers hanging free](wilbur_whateley_turn_phase2.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): words 44, hands 38, sabbat 42, feelers 38, feelers_2 24, the roar 27, draw 40, the burst 11](wilbur_whateley_strike.png)
![motion strips from his left: the lope (0 to 35); phase (0, 20, 34, 40, 46, 58, 80, 130); the feelers' lash (0, 10, 20, 28, 32, 36, 40, 48); his death (0, 7, 16, 22, 30, 37, 44, 79)](wilbur_whateley_motion.png)

**Look pass** (2026-12-12): by moon he reads as a dark, heavy, bent giant, his long arms hanging to his knees and his pale long hands
and pale face the brightest of him: far darker, bulkier and plainer than his sprite, which is drawn in strong reds and greens of its
own; nothing of him is cute, though bent so low he reads more ape-like than goatish, as the tale's "gorilla-like lope" has it. By the
lantern the coat shows its rust-brown and the hands their sallow yellow. In his second phase the open coat shows little at the game's
distance; what shows is the ten feelers hanging as a pale fan from his belly to the floor before him, red at their mouths, and the
trunk's purple rings behind: thinner and paler than the tale's "greenish-grey" ropes. The lope is long and low; in `phase` he
strains, the coat bursts and the feelers spill out and lash in a ring about him, then sink to hang; in the lash they sweep out as one
pale sheaf before him; he sinks to his knees, goes over onto his side with his hand to his chest, and lies with the feelers spread over
the floor before him. No limb goes visibly through his body in any strip, his death included.


## What I could not judge

- **A score of feelers** (rework 1, 2026-12-19): twenty now, ten that strike and ten led by them (Rework, below). Whether the ten
  lesser, which no clip names, read as alive enough beside the strikers at the game's distance is the author's to judge.
- **His legs in his second phase** (rework 1): the saurian, black-furred legs on their ridgy pads are shown from his second phase on,
  his trousers and boots drawn in under the fur, though the tale keeps his clothes on until his death: the game's second phase is his
  reveal (the author's reading of the references). The foot's size (about 52 by 44 cm) is mine, after the first was "too big".
- **His change of phase** (rework 1): its beats, its shudder and its sag are mine, timed to the burst of 2026-12-12; its sounds were
  made with ElevenLabs from prompts of mine, judged by their levels and lengths only (I cannot hear them).
- **The colour of breath** (shown since 2026-12-13): it runs on its own clock, 0.6 breaths a second, not with his idle's chest, which
  the shader cannot see; in his first phase the feelers and the trunk are put away, so it shows only in his second.
- **His death in his first phase**: his death is made in his second (where he dies in play: the first ends at 40% of his health). If a
  blow ever took him from above 40% to nothing, the feelers would be out from its first frame.
- **The game turns him in a blow's wind-up** (`movement.ts`, each blow's `track`, 3 radians a second): his legs now shuffle round as
  his turn loop's do (2026-12-13), and a planted heel slides about a fifth of what it did (0.22 to 0.37 m over a whole wind-up's turn,
  against 0.85 to 1.89 m), the rest in the first frames as the shuffle is taken up. At that speed his feet step four times a second.
  The shuffle is laid over the blow's own legs, so a blow that crouches him steps from its crouch.
- **The sim's hurt shape in `phase`** (2026-12-13): he is struck as his first phase's body until the act's swap (frame 64), then as his
  second's, as the picture lays the change on. The act's own motion laid over what he plays (his strain as the coat bursts) is not in
  the hurt shape, before the swap or after.
- **The Voorish sign**: the tale names it and never shows it; his right hand's sign (raised before his chest, the long fingers spread and bent)
  is mine.
- **His death's touches** (the self-hit pass is advisory there, 2026-12-12): the feelers press his right shin 3.6 cm on frame 12, as he
  is struck and they are flung up (three frames past 1.5 cm), and his left thigh 2.3 cm on two frames; nothing else in it passes into
  him. Not seen on the strip.
- **The correction pass's capsules** (`selfpush.py`): each push trusts at most 6 cm of an overlap, because the capsules are coarse
  (his hand's is fitted from the skin it weighs, not the hand's true shape); the self-hit pass on the skin stays the check.
- **The feelers' reach**: lashed to 66 degrees either side, splayed to 70 in the roar and the burst, and to 30 in the draw (Blow
  changes 5); the game's arcs and spheres are unchanged, so a feeler's end lies inside each sphere (check.py) but not to its edge.
- **The feelers' colour** (the page of 2026-12-13): at the game's distance they read pale grey with red ends, not the tale's greenish grey;
  the hip eyes, the crocodile hide and the piebald back were on the page but too small to be seen there. What they wear now: the last section.
- **The book**: still a box (no boards or pages made in the mesh; they are painted on it), so near it reads as a box painted as a book.
  Tucked, it is where it was, fixed to his chest under his arm, and his arm and chest pass into it as the arm swings (to its middle;
  the self-hit pass does not measure them, the book's neighbours). Places that kept it out were tried (riding his upper arm; lower and
  further back on his side): the one met his thigh and hips as he crouched, the other took 0.9 m to cross from hand to arm; the
  author asked to leave it. As it passes from his hand to under his arm and back (in `wilbur_hands` and `phase`) it is turned between
  the two over about ten frames and can pass through his thumb on the way; its corner, turning, presses his thigh about 4 cm for
  a few frames (a brief touch).
- **The revolver** the paper gave him at his hip is not made (the tale has him carry one against the dogs; it is never drawn here).
- **"Voorish" or "Yoorish"**: the *Weird Tales* text read for this build has "Yoorish"; the sheet keeps "Voorish", as it was written.
- **Motion in play**: frame strips and stills only, no played fight and no video.

## Rework (2026-12-19, rework 1)

The author's reading of his references, on the model of 2026-12-12: "Our model: A hunched goatish man in a coat, green tentacles at
the belly, ordinary legs in boots. References and the tale: Below the waist: a skirt of tentacles, saurian legs, a tail, eyes on the
hips. my reading: parts missing." And, for every part hard to make by hand, "prefer doing parts in tripo".

**The references** (docs/CREATURE_MODELS.md §6: only pictures that clearly show him, kept in the scratchpad, never committed): twelve
by twelve artists on DeviantArt: DracarysDrekkar7, AtolmAzel, eitherangel, Weatherduck, JeffRussell, Megalizard88,
Churchofrobot, KingsOfEvilArt, Beastrider9, jackrezz, LinkGamecube23 and J-SantamariaCarpio. What they share, and the design takes:
the goatish man above the waist, as he was; below it, as the library scene has him with his clothes torn off, black-furred legs like
a great saurian's on broad ridgy pads; a dense mass of green-grey tentacles with red sucking mouths hanging from the belly; an eye
on each hip in a pink, lashed orbit; a long ringed trunk behind with a mouth at its end; the coat torn open on a reticulated hide.
The tale keeps his clothes on until his death; the game's second phase is the reveal, so his second phase is the library's body.

**Two parts generated alone** with Tripo AI (text to model, family `hd`, `v3.5-20261108`, textured, one try each, kept). The body is
the one of 2026-12-12, exported again from its rig (`01a2682f-552d-7494-b8b0-b1e80e3909a1`).

The tentacle (key `s16-wilbur_whateley-feeler-a-20261219`, task `01a28d62-bf69-7262-ae7c-deee1ae810db`, model
`01a28d64-06df-7d48-bb46-c41c1c3940b4`):

> A single long tentacle laid out straight along its length, thick at the root and tapering steadily, ending in a round fleshy red
> sucking mouth: a puckered open ring of swollen red lips around a dark hole. Smooth leathery greenish-grey skin, faintly wrinkled,
> slightly wet, with fine darker rings along it. No suckers along its length, no base, no ground. Lovecraftian horror, realistic,
> isolated object.

Negative prompt: `octopus, squid, suckers along the arm, multiple tentacles, curled, coiled, teeth, cartoon, cute, base, pedestal,
ground plane`. It came bent in an S, curled at its root, its mouth a puckered red bulb. Brought unrigged:
`tripo_body.py wilbur_whateley_feeler <plain.glb> --ahead y`.

The leg (key `s16-wilbur_whateley-leg-a-20261219`, task `01a28d62-b393-79c9-a5b4-9d42942fbc2e`, model
`01a28d65-3acb-7b84-abac-ec6e4d228d51`):

> A single detached hind leg of a giant prehistoric saurian, standing straight and upright on the ground, the knee only slightly
> bent, cut off cleanly and flat at the top of the thigh. A thick, heavy, muscular leg: the thigh and the shin thickly covered in
> coarse, shaggy, matted black fur down to the ankle. Below the fur a broad, heavy, flat-soled saurian foot of dark grey-green scaly
> hide, with four short thick blunt toes spread forward, ending in fleshy ridgy-veined pads that are neither hooves nor claws.
> Lovecraftian horror, realistic, isolated object, no body.

Negative prompt: `full body, torso, hips, two legs, pair of legs, human foot, boot, shoe, hoof, sharp talons, bird foot, chicken
foot, cartoon, cute, base, pedestal, ground plane`. It came a shaggy black column on a scaly grey-green four-toed foot with small
pale claws. Brought unrigged: `tripo_body.py wilbur_whateley_leg <plain.glb> --ahead y`.

**What I did by hand**:

1. **A score of feelers** (`wilbur_whateley_feelers.py`). The ten that strike keep their chains and their clips; ten lesser ones
   (`lesser0`..`lesser9`, six bones each, about 1.3 m) are ringed about their roots, hung closer in, each led by the striker nearest
   it (`LEAD`): it follows its reach, a little short of it, turned 9 degrees to its own side and less bowed, and writhes larger on a
   beat of its own, so no clip names them and no two move as one. 175 bones (a horror may have 256).
2. **Every feeler and the trunk wear the Tripo tentacle** (`tools/creatures/tube_dress.py`, `wilbur_whateley_tentacles.py`). It is
   straightened on its own line, its curl cut away, and laid along each chain at the chain's girth, turned about its line by its
   own twist and mirrored on every other, its root sunk 14 cm into him, its mouth carried whole at the end; the trunk's mouth a
   third larger, its throat. Its colour is the tentacle's own, each a little lighter or darker than the next, the lesser paler, the
   trunk ringed purple down to its throat. (Since 2026-12-28 all twenty wear the one colour the tentacle came with.)
3. **The saurian legs** (`wilbur_whateley_beast.py`). The Tripo leg, remeshed on 1 cm voxels (its fur was thin blades) and
   lightened, is fitted over each trouser leg: its column laid along the line from above his hip through his knee to his ankle,
   its distance from the line set at each height and angle so its fur lies just outside the trousers, and held 1.2 cm within the
   coat's skirts and the under-skin where they hang over it in his second phase, and its shag thinned to 60% of its depth past its
   inner face (`THICK`); its foot set at his ankle, its sole on the ground, about 52 by 44 cm (`FOOT`: scaled to cover the boot it
   was a metre long, and the author found it "too big and look silly"). Each point takes the weights of the trousers or the boot
   nearest it. Its fur is brought to the under-skin's black fur, its claws darkened to horn.
4. **The eyes on his hips** in 3D: each a pink creased orbit, a dull yellow eye with a dark pupil half sunk in it and ten lashes,
   on the under-skin at 40 degrees from his front (clear of the skirts' flaps), in a fleshy pink patch.
5. **The reveal, smooth but visceral** (the author's words for it). In his first phase all of it is put away, by three morphs:
   `stowed` (the feelers and the trunk into his belly and his back), `legs` (each leg drawn to its bones' lines within the trousers
   and the boot) and `eyes` (each eye into his hip). In `phase` each is let go on its own eased beat, overlapping the next: he
   strains, shuddering more and more (a jitter layer through his spine and head from frame 22, dying away by 78), and the coat
   bursts (34 to 40) as he roars, the long arms flung wide; the legs swell out of the trousers past their size (36 to 49) as he sags
   onto them, the knees buckling, and settle (57) as he rises taller (54); the trousers go under the fur and the boots into his
   ankles (`bare`, 38 to 52); the feelers gush out of his belly (40 to 52), hang whole a beat, then lash out about him, writhing hard
   and slowing; the hip eyes open last (52 to 64), bulging out of his hips and settling. His sounds and his ichor fall where the
   motion makes them (below).
6. **Joined before the collapse** (`wilbur_whateley_pieces.py`): the legs and every tentacle are collapsed with his body, so each
   level of detail has them; a point's weights are its own piece's, and a mesh's point is told to its piece by the connected part
   it lies on (the fur lies a centimetre within the skirts, and a tentacle's root goes through the buttoned coat: the nearest point
   alone would give a skirt the leg's weights). The top level is 20,000 triangles (was 14,000), the most a horror may have.
7. **Heard and bled** (the author: "specialized sound design should accompany these phases"; "Lore-appropriate blood and gore are
   permitted and encouraged"; docs/PHASE_CHANGES.md). His `phase` marks five sounds of his own (`data/creatureFoley.ts`, made with
   ElevenLabs sound effects, two takes each, `public/audio/CREDITS.md` has the prompts): the coat straining (frame 24), bursting
   (36), the feelers spilling out (42), the legs cracking as they swell (42, 47), the hip eyes unsealing (55). And his yellow ichor,
   the tale's "greenish-yellow ichor": out of his belly as the feelers tear out (41), out of each thigh as the legs split the
   trousers (44, 45), gushing and spattering the ground (`gore_spine`, `gore_thighL`, `gore_thighR`).
8. **What the author saw in the first sheet.** His chest showed what lay behind it: the under-skin under the flung coat had faced
   inward since Phase 11b (all 280 triangles), and the lashes too; both face out now. The feelers touching one another were judged
   unnoticeable ("it can't be noticed anyway") and stay within the soft parts' 4 cm. The feelers are kept apart where a pose drives
   them deeper than at rest (`CHAIN_APART`, chainapart.py), the lesser hung further forward and their ring of roots wider.

**Built (2026-12-19)**: 32,999 triangles over three levels (20,000, 8,999, 4,000), 175 bones, 34 clips, a 3.9 MB file; the
page 95 texels to the metre. The first lash of the feelers holds its last five frames, so that the second takes them up without a
jump (seams.py). The feelers and the trunk are `LOOSE_PARTS` (the author: their passing into him is not seen in play): the build says
where they pass in, up to 8 cm on a few clips, and no fault; every other pair holds the gate. Hurt shapes: 155 capsules, 23 clips.
Two warnings stay as they were: the run's loop does not quite close, and the death's right hand comes 1.9 cm short of its reach.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 10 blows (each phase's taken apart), 1 were quicker than a body of 3 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`wilbur_sabbat` lands on frame 45 (was 40).

Heard: the coat straining over what it hides, the feelers spilling out, and heavy boots; his fall when he dies.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`wilbur_whateley`, `wilbur_whateley_trunk_640` (640 px); 2048 px
a side where nothing else is said), on one sheet of 2688 × 3544: 360 texels to the metre where the baked page had 97. The pieces laid on it many times, and
the triangles that no cut could put right, 45 % of its surface, wear a picture sampled anew from the originals' own colours (`wilbur_whateley_laid.jpg`). Cut
along the pictures' islands, its three levels have 31,295 / 14,002 / 6,602 triangles (they had 20,000 / 8,999 / 4,000); shape, bones, clips and hurt shapes
are as they were. The file is 4,171 kB (was 3,904). What no generator made of it, 8 % of its surface, is painted by its painter, at the new grain and in the
colours of what it joins. Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/wilbur_whateley.py`):
“large-pored, yellowish skin, coarse crinkly hair”, and “large, dark, almost Latin eyes”: his face, his ears and his hands turned sallow, as light as they
came and the lights on brow, nose, cheekbones and knuckles stronger, for by the moon's blue light yellow is a dull colour; the crinkled hair of the back of
his head brought over his scalp to the brow; the eyes dark from lid to lid, their wet glints kept. “a kind of trunk or feeler with purple annular markings”:
the rings go round it as its own wrinkles do, and what is wet on it stays wet. “Below the waist, though, it was the worst; for here all human resemblance left
off and sheer phantasy began. The skin was thickly covered with coarse black fur”: it came a slate blue. It is black, and only the tips of its locks catch the
light.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What his painter does now is only what no generator made: the skin under his coat, the eyes on his hips and the book. The under-skin is matter from
originals, laid in laps (`wear_swatch.py`): on his chest the net of scales of the serpent man's thigh, grown to his size and toned a dull olive grey; over
his back the lesser scales from beside that body's spine, in patches of yellow and black; below the waist the fur of his own legs, brought to black. About
each hip eye wet pink flesh runs out in creases into the hide. The face, the hair, the coat, the legs and the feelers he also knows how to paint lie under
the generator's pictures and are not seen: a change to those goes into the mend.

The trunk wears a copy of the tentacle's picture with the rings on it, the feelers the tentacle's as it came, all of one grey-green. The breath (`BREATH`)
still runs over both: it tells the rings from what lies between them by their colour, so rings dyed otherwise would need it looked at again. Nothing on him
is lit, and he has no line in `src/data/eyeLights.ts`: the tale gives his eyes no light.

Seen and left: in his second phase the chest reads as grey-green hide behind the flung coat and does not stand out, and the yellow on his back is the
tale's piebald.
