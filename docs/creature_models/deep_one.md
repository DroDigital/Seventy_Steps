# The Deep One

Phase 9 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 9 on paper: Innsmouth"): its sheet, not built. A standard enemy of
Innsmouth (`src/data/entities/lesser.ts`, `pack_hunter`), met in packs of three in the realm's table, in Y'ha-nthlei, at its places
and in the deep procession; the Order's priest summons it. It is Mother Hydra's and Father Dagon's kind at a man's size, so its body,
hide and palette are theirs (docs/creature_models/mother_hydra.md, father_dagon.md). Nothing here changes a number in the game; the
moveset below is the one it will be built with (`src/data/foeMovesLesser.ts`, under §10).

## The tale's words

"The Shadow over Innsmouth" (1936), read on Wikisource as in Phase 8 and checked by a script against that text. What the narrator
sees in the pursuit, the one full sight of them:

> "I think their predominant colour was a greyish-green, though they had white bellies. They were mostly shiny and slippery, but the
> ridges of their backs were scaly. Their forms vaguely suggested the anthropoid, while their heads were the heads of fish, with
> prodigious bulging eyes that never closed. At the sides of their necks were palpitating gills, and their long paws were webbed. They
> hopped irregularly, sometimes on two legs and sometimes on four. I was somehow glad that they had no more than four limbs."

> "Their croaking, baying voices, clearly used for articulate speech, held all the dark shades of expression which their staring
> faces lacked."

Of the horde: "flopping, hopping, croaking, bleating"; "the ground almost shaking with their alien-rhythmed footfalls"; "a bestial
babel of croaking, baying and barking without the least suggestion of human speech"; "the bobbing heads and flailing arms"; "limitless
swarms of them"; "half ichthyic and half batrachian in suggestion"; "blasphemous fish-frogs". Zadok Allen, of what they want and what
they did: "Them things liked human sacrifices"; "What they done to the victims it ain't fer me to say"; "they rattled our door";
"Maounds o' the dead an' the dyin'"; "Them things never died excep' they was kilt violent"; "Shapes talkin' sign language with their
hands".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "Their forms vaguely suggested the anthropoid"; "no more than four limbs" | a hunched frog-fish humanoid | a hunched, lean anthropoid at a man's size: two arms, two legs, one head; no tail |
| its head | "the heads of fish, with prodigious bulging eyes that never closed" | bulging-eyed | the pair's fish's head, set low on the shoulders, the two great lidless balls filmed pale, a wide mouth of thin needle teeth |
| its gills | "At the sides of their necks were palpitating gills" | | red frills at the neck's sides, palpitating on bones of their own |
| its paws | "their long paws were webbed" | "webbed hands and feet" | long arms to long webbed paws at the knee; broad webbed feet |
| its hide | "greyish-green, though they had white bellies"; "shiny and slippery, but the ridges of their backs were scaly" | grey-green, a pale belly, "a fin ridge down its back" | the pair's hide: greyish-green held dull, wet and slick, the belly white, coarse scales down the back's ridge. **No fin**: the frames' and not the tale's |
| how it goes | "They hopped irregularly, sometimes on two legs and sometimes on four"; "flopping, hopping" | stands | crouched on two legs, hopping; down onto all four to close and to rise |
| its voice | "croaking, baying voices"; "baying and barking" | | its cry is the bay (below) |
| its field note | (the game's words) "They come up from Devil Reef in packs and keep to the dark side of every street. The old men of Innsmouth say they will not cross a fire; fire is no more than a nuisance to them." | | kept: the tale says nothing of fire. Its weakness to fire is the game's |

**Kin to the remade pair**: the same hide and the same palette (`tripo_paint.kin`: greyish-green held dull, the reds of the gills and
mouth kept), the same fish's head with the dead filmed eyes and the needle teeth, the same red frills. It is younger and leaner: no
barnacles, no sea growth, no bloated belly; slick rather than crusted. Side by side with Mother Hydra it reads as one of the children.

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): hunched at a sprite scale of 2.3: 1.955 m tall, 0.506 m in radius. Its body stands
about 1.9 m in its crouch.

**Body plan**: jointed, on the biped kit with the `four` gait as Mother Hydra's (two legs and four). The skeleton fitted to the
generated body by hand, as the pair's (`tripo_body.py`), with a jaw, two gills and a throat of its own.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `jaw` | part | the lower jaw | `deep_gout`, `deep_bay` |
| `gillL`, `gillR`, `throat` | bones | the frills and the throat | the gout and the bay (the throat fills first) |
| `handL`, `handR` | parts | the long webbed paws | `deep_rake` (right), `deep_drag` (both), `deep_flail` (both) |
| `palmL`, `palmR`, `clawL`, `clawR` | anchors | the palms; the first fingers' tips | the rake and the flail strike with the claws, the drag with the palms |
| `feet` | parts | both feet, the hop's landing | `deep_hop`, `deep_flail_2` |
| `mouth` | anchor | inside the jaw | where the gout leaves and the bay is heard |
| `eyeL`, `eyeR`, `belly` | anchors | | the eldritch glow, the hits' flinch |

## Its moveset

It struck the library's sweep and lunge (2.3 of power). It will have six blows of its own (§10: a quick blow, a heavy one, a chain
of two, two from afar; five it may open with). Powers are proposals, to be measured by `tests/foeAfar.test.ts` and held by `WEIGHS` in
`tests/foeMovesets.test.ts` when built; frames and volumes are set at build on the clips.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `deep_rake` | `sweep` | quick blow | one long webbed paw raked across from the crouch, the claws first | about 0.7 | "their long paws were webbed" |
| `deep_drag` | `grab` | heavy blow, no guard holds it | both paws seize, and it hops back a step dragging the prey toward the water | about 1.3 | "Them things liked human sacrifices"; "What they done to the victims it ain't fer me to say". Kin to Father Dagon's drag-down |
| `deep_flail`, then `deep_flail_2` | `combo`, then `combo_3` | chain of two | both arms flailed down at the prey, then it hops in and comes down on all four onto it | about 0.45, then 0.65 | "the bobbing heads and flailing arms"; "sometimes on two legs and sometimes on four" |
| `deep_hop` | `lunge` | closes the gap | a long low hop on all four, the paws first | about 0.95 | "They hopped irregularly"; "flopping, hopping" |
| `deep_gout` | `projectile` (a lob, no pool) | from afar | the throat fills, the gills stand out, and a gout of sea-water is spat from the wide mouth | about 0.35 | invented, kin to Mother Hydra's gout |
| `deep_bay` | `roar` | on the mind, from afar | it throws its head back and bays | sanity about 0.45 | "croaking, baying voices"; "baying and barking" |

- **How it chooses** (`pack_hunter`): the rake, the drag and the flail close, the hop to close, the gout and the bay from afar, each
  from afar only in its turn; never twice running.
- **Its budget**: the set's power about 4 where the sweep and the lunge had 2.3, each blow near the one it lifts from, as the
  troglodyte's went from 2.3 to 3.8; a pack of three is measured from afar.
- **Its tells**: the rake narrow and quick; the drag's two paws raised wide; the flail's arms up; the gout's throat swelling and the
  gills standing out; the bay's head thrown back.

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives its body whole and its harm almost not at all; so:

1. **The pair's details** on its body: the needle teeth, the red of the frills, low spines in the scales of the back's ridge, the dead
   filmed eyes.
2. **The gout** of sea-water, and its staging (the throat filling, the gills standing out), as Mother Hydra's.
3. **The staging of every blow**: the rake's single paw, the drag's step back toward the water, the flail's arms, the hop's landing.
4. **Its motion**: the breath, the gills' palpitation on their chains, the crouch, the turn, the flinches, the stagger, the fall.

## Tripo

**Recommended: yes.** Generated from the tale's words with Tripo AI, text to model, on the pair's settings (family `hd`, textured), the
skeleton fitted by hand and the page brought to the kin's palette (`tripo_paint.kin`). The pair are the reference: the prompt is
Mother Hydra's chosen prompt brought to a man's size and a younger, leaner body. The prompt (to be sent exactly; key
`s9-deep-one-a-<date>`):

> A Deep One of H. P. Lovecraft's "The Shadow over Innsmouth", a man-sized fish-frog creature, full body, standing upright on two
> human-like legs with broad flat webbed feet, in a symmetric A-pose, both arms held well away from the body, legs apart. Its form
> vaguely suggests the anthropoid: a lean, slick, hunched swimmer's body, not bloated, long arms that hang to the knees and end in long
> webbed paws, the fingers joined by skin webbing. Its head is the head of a deep-sea fish set low between the shoulders with no neck:
> prodigious bulging lidless eyes that never close, filmed over grey-white with no pupils; a wide downturned fish mouth with thin
> needle teeth; palpitating gill slits grown to ragged dark red frills at the sides of the neck. Skin greyish-green, shiny, wet and
> slippery, with a white belly; the ridge of its back scaly, coarse fish scales down the spine and over the shoulders. No more than
> four limbs. Grim realistic dark horror creature, not cartoon, not cute.

Negative prompt: `tail, fin, lizard, reptile, dinosaur, crocodile, digitigrade legs, pupils, cartoon, cute, toy, googly eyes, pond
frog, toad, smiling, friendly, muscular bodybuilder, clothing, armor, hair, tentacles, extra heads, extra limbs, wings, horns,
barnacles, base, pedestal`
