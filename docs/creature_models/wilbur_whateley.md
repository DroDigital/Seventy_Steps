# Wilbur Whateley

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §27): his sheet, not built. A horror of Dunwich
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
| beneath the clothes (phase 2) | reticulated crocodilian chest; yellow-and-black piebald snake-like back; coarse black fur below the waist; a score of greenish-grey abdominal tentacles with red sucking mouths; two hip-eyes in pinkish ciliated orbits; purple-ringed tail-trunk ("many evidences of being an undeveloped mouth or throat"); saurian black-furred legs with ridgy-veined pads | "writhing tentacles on his torso" (`tentacles: 8`) | exposed when the coat bursts open in phase 2: crocodilian chest, piebald torn-back glimpses, coarse black fur, **ten** greenish-grey red-mouthed abdominal tentacles (standing in for a score within 128 bones), both pink-rimmed hip-eyes, purple-ringed tail-trunk behind, thick saurian lower legs |
| his blood | "foetid greenish-yellow ichor" | `gore.ts`: `S('yellow')` | kept; fits the tale |
| his book | Dr. Dee's defective *Necronomicon* | `shotForms.ts`: `'page'` | a worn leather-bound folio carried in his left hand |
| his field note | (the game's words) "Wilbur Whateley came to his growth in a year and a half, stood seven feet tall at ten, and read the Necronomicon aloud in the barn in his grandfather's voice. He is not entirely his mother's son." | | **reported**: in the tale he was 6'9" at twelve, over 7 ft at fourteen and almost 9 ft at fifteen-and-a-half; and his voice was his own "heavy bass voice", not his grandfather's |

## Sheet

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
