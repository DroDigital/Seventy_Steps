# The Thousand Young of Shub-Niggurath

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §24): its sheet, not built. A standard enemy of Dunwich
(`src/data/entities/greater.ts`, `pack_hunter`, `canonLooks: false`, weak to fire), met in the realm's table (`regions.ts`: weight 2),
at the Altar on Sentinel Hill, the Round Mountain Stones (`poisWaking.ts`), the Whateley Cattle Barn (`monumentsWaking.ts`), the
Whateley Farmhouse (`lairs.ts`), and Sentinel Hill (`dungeonsWaking.ts`), and summoned by Wilbur Whateley in his first phase
(`named.ts`); it is also met later in the Black Wood. Nothing here changes a number in the game; the moveset below is the one it will
be built with (`src/data/foeMovesGreater.ts`, under §10).

## The tale's words

"The Whisperer in Darkness" (*Weird Tales*, 1931), read on hplovecraft.com. The tale names them only in the May-Eve chant on the
phonograph record and gives nothing of their body, voice, gait or harm:

> "Ever Their praises, and abundance to the Black Goat of the Woods. Iä! Shub-Niggurath! The Goat with a Thousand Young!"

And again in the hillside chant:

> "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!"

Because the tale describes nothing of them (`canonLooks: false`), the game's own original design governs (`docs/SPEC.md`: explicitly
original, **not** the tabletop RPG's tall bipedal tree-trunk "Dark Young"). Every visual and combat detail below is listed under
"Invented, fitting".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | nothing (only the epithet "a Thousand Young") | "a low black creature on thick, trunk-like legs, with tentacles rising from its back and a row of pale dots on its front" | invented, following the game's original low quadruped: a broad, low, rubbery black quadruped on four thick trunk-like cloven-hoofed legs |
| its front and eyes | nothing | "a row of pale dots on its front" (`eyes: 6`) | a blunt, eyeless-looking black fore-face with a curved horizontal row of six small lidless pale eye-spots across its brow and a wide tooth-lined horizontal maw hidden low underneath |
| its tentacles | nothing | "tentacles rising from its back" (`tentacles: 4`) | four thick, ropy, muscular black tentacles rising along the dorsal ridge, curling forward and lashing outward |
| its hide | nothing | `palette: 'rubber'`; field note "black, rubbery, cloven-footed, ropy with tentacles" | wet, thick, wrinkled black rubbery hide with dark bark-like creases along the shoulders and legs, glistening faintly in the dark |
| how it goes | nothing | `quadruped` | low, heavy quadruped stride on four cloven trunk-legs, rearing its forequarters to trample and charging low |
| its field note | (the game's words) "The Thousand Young of the Black Goat: black, rubbery, cloven-footed, ropy with tentacles. They are the Goat's brood, and the woods' answer to the farmer who cuts a tree." | | kept; its weakness to fire is the game's |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `quadruped` (`[0.55, 0.3]`) at a sprite scale of 3.2: **1.76 m tall, 0.96 m in
radius**. The low quadruped bulk stands about 1.45 m at the arched shoulders (about 1.72 m to the raised dorsal tentacles' arch), about
1.9 m long from blunt brow to haunch—fitting cleanly inside the capsule so baked hurt parts lie exactly where the body is drawn.

**Budget**: standard enemy — 5,000 / 2,500 / 1,150 triangles, one 256 px page, at most 64 bones.

**Body plan**: jointed quadruped with four dorsal tentacle chains, on bones of our own (`limbed` skeleton laid on the unrigged Tripo
body, brought with `tripo_body.py --ahead`: spine/pelvis/chest/head/jaw, four three-bone trunk-legs ending in cloven hooves, and four four-bone dorsal tentacle
chains — roughly 38 bones in all).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `jaw`, `mouth` | part, anchor | the wide low horizontal maw under the blunt brow | `young_snap`, `young_ichor`, `young_bleat` |
| `hoofFL`, `hoofFR`, `hoofBL`, `hoofBR` | parts, anchors | the four thick cloven trunk-feet | `young_trample`, `young_trample_2`, `young_charge`, the quadruped gait |
| `tent0`..`tent3` | parts (4-bone chains) | the four ropy tentacles rising from the dorsal ridge | `young_lash`, the idle writhe, flinches |
| `tip0`..`tip3` | anchors | the four tentacle tips | `young_lash`'s wide sweep |
| `brow` | anchor | the broad blunt front with the six pale eye-spots | `young_charge`'s impact |
| `eye0`..`eye5` | anchors | the row of six pale dots across the brow | faint pale wet sheen; eldritch glow if ever added |

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/greater.ts`**: it strikes three shared library blows (`src/data/attacks.ts`):

- `charge` (melee, windup 30, active 18, recovery 36, power 1.5, reach 1.2, radius 0.8, lunge 8)
- `bite` (melee, windup 18, active 5, recovery 20, power 0.9, reach 1.1, radius 0.45, lunge 0.6)
- `tentacle_burst` (melee, windup 30, active 12, recovery 30, power 1.2, reach 2.2, radius 0.7, arc [120, -120])

Total shared power: **3.6**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesGreater.ts`)**: six opening blows (seven attacks with its
chain link: a quick close blow, a heavy close blow, a chain of two, a gap-closing charge, and two from afar). All six are invented and
fitting (`canonLooks: false`). Powers are proposals to be verified by `tests/foeAfar.test.ts` and held by `WEIGHS` in
`tests/foeMovesetBudgets.ts` at build; frames and hit spheres are set on the clips so every blow strikes where its limb or maw travels.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `young_snap` | `bite` | quick close blow | darts its low blunt front forward and snaps its wide hidden maw shut | about 0.65 | invented, fitting |
| `young_lash` | `tentacle_burst` | heavy close blow | braces on all four trunk-legs while all four dorsal tentacles uncoil and whip wide across the front | about 1.1 | invented, fitting: "tentacles rising from its back" |
| `young_trample`, then `young_trample_2` | `combo`, then `combo_3` | chain of two at close quarters | slams one heavy cloven forefoot down, then rears onto its hind legs and crashes both fore-hooves onto the ground | about 0.55, then 0.85 | invented, fitting: "thick, trunk-like legs", "cloven-footed" |
| `young_charge` | `charge` | closes the gap | drops its pale-dotted brow low, tucks its dorsal tentacles back, and charges heavily on its cloven hooves | about 1.1 | invented, fitting |
| `young_ichor` | `spit` (a lob with a brief pool) | from afar, on the body | hunkers low and retches a black rubbery gout of ichor from the maw under its front, lying briefly as a slick pool | about 0.45 | invented, fitting (`gore.ts`: `P('black')` pool) |
| `young_bleat` | `roar` | from afar, on the mind | lifts its blunt front, gapes the maw, and lets out a wet, guttural goat-like bray out of the dark woods | sanity about 0.35 | invented, fitting: "the Black Goat of the Woods" |

- **How it chooses** (`pack_hunter`): the snap, the lash and the trample close; the charge to close the gap; the ichor and the bleat
  from afar, each in its turn, never twice running. Every shared base in `WAS` (`charge`, `bite`, `tentacle_burst`) keeps its job
  directly.
- **Its budget**: total physical power about **4.7** where its old shared blows had **3.6** (in line with the Deep One's 2.3 → 4.0 and
  the winged hybrid's 3.0 → 4.55); no blow exceeds its library base; the bleat's sanity toll stays well below `sanityDamage` (5).
- **Its tells**: the snap's shoulders bunched back; the lash's four dorsal tentacles coiling high before sweeping wide; the trample's
  hoof lift and heavy rear; the charge's lowered brow and scraping hooves; the ichor's retching heave (wet heave as its sound tell);
  the bleat's gaping maw and throat swell (low choked inhale as its sound tell).
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take a dorsal tentacle, a trunk-leg below its knee with its hoof, or the head and jaw
(a standard enemy needs a part a killing cut can take).

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives only the epithet "the Black Goat of the Woods with a Thousand Young" and nothing of their look, voice or harm. Everything
below is invented, fitting the game's original low-quadruped design (and deliberately apart from the tabletop RPG's bipedal "Dark
Young"):

1. **Its whole body and palette**: a low, broad, black rubbery quadruped on four thick trunk-like cloven-hoofed legs, four ropy black
   dorsal tentacles rising from its back, a blunt eyeless-looking front with a curved row of six lidless pale eye-spots across the brow
   and a wide tooth-lined horizontal maw hidden low underneath.
2. **Its voice**: a low, wet, guttural goat-like bleat and heavy hoof-thuds.
3. **Every blow** (`young_snap`, `young_lash`, `young_trample`/`_2`, `young_charge`, `young_ichor`, `young_bleat`) and the black ichor
   shot/pool form (`gore.ts`: `P('black')`).
4. **Its motion**: the heavy four-legged gait, the idle writhe of the dorsal tentacles, the rear to trample, the flinches, stagger and
   collapse onto its belly.

## Tripo

**Recommended: yes.** Generated with Tripo AI, text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (Tripo's rig is a
biped; our own quadruped-and-tentacle skeleton, the body brought with `tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles; the row of six
pale dots on the blunt front verified or painted by hand on the 256 px page. The prompt (to be sent exactly; key
`s11-thousand_young-a-<date>`):

> An original Lovecraftian eldritch woodland quadruped beast, full body, standing low and heavy on all four legs in a neutral stance,
> facing straight ahead. A squat, broad, monstrous black rubbery creature about shoulder-height to a man, supported on four thick
> tree-trunk-like legs ending in heavy split cloven hooves. Thick, wet, wrinkled jet-black rubbery hide with dark bark-like folds.
> Rising from the ridge of its back are four long, thick, ropy black muscular tentacles curving upward and slightly out. It has no neck
> and no normal animal head: its front is a blunt, broad, featureless black mass bearing a single horizontal curved row of six small
> pale whitish eye-spots across the upper brow, and a wide horizontal tooth-lined slit mouth hidden low beneath the front edge. Grim
> realistic dark horror creature, terrifying, not cartoon, not cute.

Negative prompt: `bipedal, standing on two legs, tall tree monster, goat head, horns, fur, wool, antlers, deer, dog, bull, rhino,
spider, crab, bright glowing neon eyes, colourful, green leaves, moss, cartoon, cute, toy, base, pedestal`
