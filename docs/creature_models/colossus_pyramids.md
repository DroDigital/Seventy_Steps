# The Colossus Beneath the Pyramids

Built and verified in Phase 14b (2026-12-17; docs/CREATURE_REVIEWS.md §38). A named horror / colossus of Pnakotus
(`src/data/entities/named.ts:144`, `canonLooks: true`), encountered inside the giant sandstone ring arena **`THE TEMENOS OF THE SPHINX`**
(`sites.ts:142`, `arenaHousesEarth.ts:50`: 26 m radius, 11 m tall ashlar walls, 5.5 m thick, 18 m pylon gate; open sky so **no ceiling conflict**):
- **`colossus_pyramids`**: **`14.000 m` tall (`13.68 m` built, lowest point `0.2 cm`), `4.200 m` in radius** (`assembly: { body: 'lathe',
  palette: 'sand', scale: 14, tentacles: 5, eyes: 10 }`; `k = 7.368`, `sqrt(k) = 2.714`), `hp 3950`, `poise 600`, `damage 54`, `speed 2.4`,
  `sanityAura 4`, `sanityDamage 10`, `5000` echoes, `insightOnSight: 2`, `gore: S('dark')`, `sounds: s('rumble', 'troll', 'dragon', 'dieBig',
  0.5, 0.6)`, `bossStanding.ts:33`: `[17, 16, 5, 41]`, `EYE_LIGHTS.colossus_pyramids = null` (strictly unlit dark eyes, ZERO glow/halo),
  `MODEL_TONE_SHARE.colossus_pyramids = 0.25`. Arrival (`cutscenesBoss.ts:181`): *"It is the hands you see first."* / *"The mummies are only its
  servants."* Fall (`cutscenesFall.ts:167`, `bossDeathsWaking.ts:125`): crumbles back into cascading desert sand beneath the Sphinx.
- **Built asset (`public/creatures/models/colossus_pyramids.s7m`)**, the first body's; the one that stands now is told under "Finished mesh and motion" and in the last section: `3,181,410` bytes, `[14600, 7200, 3400]` tris, `65` bones `<= 256`
  (23 core Sphinx bones incl. hinged `jaw` + 4-bone tail, plus 42 twin 5-headed forepaw bones `paw{L,R}_h0..4`, `_j0..4`, `_t0..4{a,b}` with
  exact Lovecraftian digit scale proportions `0.62 / 0.84 / 1.04 / 1.04 / 0.74`, 60 weathered ivory fangs, and 20 twin parallel darting
  rigid `SCALES` tentacles), `1024 px` page (`33` texels/m, density `0.80..1.17`, worst pull `1.48`), smooth radial orbital/mouth darkening (`glow = 0`), `22` clips (`1844` frames, `0` warnings; incl. `stoop`, `phase`, `arrive`, and all 9 `colossus_*` blows), `check.py` = `clean` (`0.0 cm` deepest touch across all 22 clips).
- **Its arrival** (`arrive`, 456 frames, 2026-12-23, begun with the scene; `colossus_pyramids_arrive.py`): nothing is there; the right hand's
  five heads stand up out of the sand on their one pad and look about, each for itself; the left's after them; the hooks dart; they are
  leaned on, and the ground between them lifts and is a back, a mane and a brow: "that of which it is the merest fore paw". The muzzle
  stays shut on its teeth: the throat is its change of phase's to show.
- **Hurt bake & combat stance (`src/data/hurt/shapes/colossus_pyramids.ts`)**: `40` capsules (`14` ending on a joint), `17` clips, `32,234`
  baked bytes (`33,712` bytes packed `.ts`), `footL`/`footR` last in `PARTS` grounded at `y = 0` and `src/systems/stance.ts` updated
  (`LEG = /^(shin|foot|paw)/`) so both hind feet and grounded forepaws slide the player out smoothly at `STANCE.give` while leaving the
  belly open. Forepaws are seated inward (`WRIST_L/R = [±2.28, 1.26, 3.30]`, palm `r = 0.96 m`) with all 10 shaggy finger-heads & jaws at
  waist/blade reach (`Y ≈ 0.48..1.12 m`) and retracted `SCALES` tentacles omitted from hurt capsules so swords meet solid forepaw flesh
  while side/under-belly lanes stay passable (`tests/colossusStance.test.ts` `27/27`, `hurtShapes`, `bossBot`, and `balance` with `colossus_pyramids`
  in `RECALIBRATED` at `82.26 s` / `0.634` lives across starts `7, 10, 13`).
- **§9 reshapes applied (`src/data/bossMovesDream.ts`)**: tightened `colossus_paw`, `colossus_grasp`, `colossus_lumber`, `colossus_hammer`,
  `colossus_jaws`, and `colossus_heave` with `tight: true` and paw/head `by`/`from` spots, set `colossus_dunes` `ring: [0, 9]` so all 9
  non-stoop blows cover under-belly standing (`colossus_sands` and `colossus_columns` kept).

## The tale's words

Read in *"Imprisoned with the Pharaohs"* (*Under the Pyramids*, May/June/July 1924, H. P. Lovecraft & Harry Houdini; hplovecraft.com /
Wikisource; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and sources (Phase 14)"). Quotations are short; the rest is in my words.

- **The five-headed forepaw**: *"something yellowish and hairy, and endowed with a sort of nervous motion. It was as large, perhaps, as a
  good-sized hippopotamus, but very curiously shaped. It seemed to have no neck, but five separate shaggy heads springing in a row from a
  roughly cylindrical trunk; the first very small, the second good-sized, the third and fourth equal and largest of all, and the fifth rather
  small, though not so small as the first. Out of these heads darted curious rigid tentacles which seized ravenously on the excessively
  great quantities of unmentionable food placed before the aperture."*
- **The Sphinx revelation**: *"the five-headed monster—and that of which it is the merest fore paw"* — *"the Unknown God of the Dead, which
  licks its colossal chops in the unsuspected abyss"*, the colossal primeval beast after whose crouching form the Great Sphinx was carved.
- **Not in the tale**: a gourd-shaped idol with a halo of white eyes on its face (that is purely `037_colossus_pyramids`'s sprite).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its true form (question 7) | a colossal Sphinx-beast in the abyss whose **mere forepaw** is a hippopotamus-sized row of 5 shaggy heads sprouting rigid tentacles, *"which licks its colossal chops"* | "huge tan-brown, dark-veined, gourd-shaped giant with a ring of white eyes on its face and tentacle arms" (`lathe`, `sand`, `scale: 14`) | **recommended (question 7)**: **the full 14 m subterranean Sphinx-Colossus**—crouching weathered ochre-sandstone and shaggy yellowish-haired primeval beast (`colossus_jaws` uses its massive archaic beast jaws!), with **two colossal forepaws each built as Lovecraft's exact five-headed hippopotamus-sized claw-hands** (small, medium, largest, largest, medium-small shaggy heads darting rigid seizing tentacles). *Alternative*: the **five-headed forepaw alone** rising 14 m out of the abyss sand |
| the five finger-heads | 5 shaggy heads in a graduated row (very small, good-sized, two largest, medium-small), zero neck, rigid seizing tentacles | tentacle arms and ring of white eyes | faithfully built on BOTH forepaws in graduated anatomical digit order (`1..5`: pinky → thumb), each finger-head shaggy yellow-tan with jaws/slit orifices darting articulated rigid seizing tentacles (`colossus_grasp`, `colossus_paw`, `colossus_hammer`, 5-spoke `colossus_dunes`) |
| its eyes & glow | archaic subterranean horror *"in the unsuspected abyss"* | *"ring of white eyes"* (`eyes: 10`) | deep-set weathered archaic beast eyes catching lantern light (optional faint dull dust-amber catchlight at `0.15` max or **zero glow** `EYE_LIGHTS.colossus_pyramids = null`); strictly NO white halo ring |
| its fall & sound | deep abyssal rumbling; entombed beneath Sphinx sand | `rumble`, `dieBig`; crumbles to sand (`bossDeathsWaking.ts:125`) | heavy seismic crouch/rumble gaits, slamming both 5-headed forepaws (`colossus_paw`/`colossus_hammer`), crumbling collapse (`death`) |

## Sheet

**Size and capsule** (`data/entities/named.ts:145`, `data/bodies.ts:29`, unchanged): `lathe` assembly at scale 14: **14.000 m tall, 4.200 m
in radius** (`k = 7.368`, `sqrt(k) = 2.714`). Standing/crouching Sphinx mass fills the lower ~10.5 m depth with its monolithic archaic
sand-haired Sphinx crown reaching ~13.8 m (`top <= 14.0 m`) and huge 5-headed forepaws planting forward to `~4.1 m` radius at rest so every
silhouette fits cleanly inside the 4.2 m capsule and 26 m Temenos ring!

**Budget**: horror/colossus — **14,000 / 6,800 / 3,000 triangles**, **one 1024 px page**, at most **256 bones**.

**Body plan**: `colossus` (`jointed` + `soft` surface morphs), Tripo HD archaic sand-and-haired Sphinx torso/head + code-built/refined
graduated five-headed forepaws and darting tentacles on **~148 bones of our own** (≤ 256 cap; brought with `tripo_body.py --ahead`):

- **Spine, Sphinx head & archaic jaws** (12 bones): `root`, `hips`, `belly`, `chest`, `shoulders`, `neck`, `head` (weathered primeval
  lion/pharaoh-sphinx beast visage with matted yellow-tan mane), `jaw` (massive crushing jaws for `colossus_jaws`), plus 4 coarse hind/haunch
  limbs (`thighL/R`, `hindFootL/R` anchored into shifting sand).
- **Twin colossal forelimbs & graduated 5-headed forepaws** (136 bones: 68 per paw!):
  - Forearm chain (4 bones/side): `clavicle`, `upperArm`, `foreArm`, `pawWrist`.
  - **5 graduated shaggy heads per paw** (sizes matching Lovecraft: digit 1 small, digit 2 medium, digits 3 & 4 largest, digit 5 small):
    10 `fingerHead*` + 10 `fingerJaw*` bones.
  - Rigid darting seizing tentacles erupting from the finger-heads (2 rigid/articulated segments × 2 per head = 40 tentacle bones/paw,
    smoothly stowed/extended via `SCALES`!).
- **Morphs**: `breathe`, `heave` (sand-swelling mantle for `colossus_heave`), `crumble` (vertical sag for `death`).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `head`, `jaw`; `mouth` | parts, anchor | weathered shaggy Sphinx-beast head & crushing chops | `colossus_jaws`, dark rumble |
| `pawL`, `pawR` (w/ 5 `fingerHead`s each); `palmL`, `palmR` | parts, anchors | twin hippo-sized 5-headed paws + darting tentacles | `colossus_paw`, `colossus_grasp`, `colossus_hammer`, `colossus_dunes` |
| `legL`, `legR`; `footL`, `footR` | parts, anchors | heavy crouching hind haunches in sand | lumbering footsteps (`colossus_lumber`, `colossus_sands`) |

**What never rests**: slow tectonic sand-crust chest heave; nervous twitching and opening/closing of all ten shaggy finger-heads across both
forepaws (`"endowed with a sort of nervous motion"`); rigid tentacles flicking in and out of the finger-head maws.

## Its blows (§9 review — `src/data/bossMovesDream.ts:43`)

All compiled volumes below come from `compileAttack` at `scale: 14` (`k = 7.368`, `sqrt(k) = 2.714`, middle-band damage 54, Temenos ring
**26 m radius**):

| Blow (built on) | Job | Compiled numbers (`bossMovesDream.ts:43-53`) | Performer | Tale | Verdict |
|---|---|---|---|---|---|
| `colossus_paw` (`slam`: "The great paw comes down where you stand") | Heavy slam; 2 phase 1, 2 phase 2. | W43[36]/A6/R46, dmg 91, **compiled `reach 10.32 m, r 8.84 m`** (**outer edge 19.16 m**—nearly covers entire 26 m ring!). | Huge five-headed right forepaw crashing into sand. | *"the five-headed monster—and that of which it is the merest fore paw"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` so impact lands at ~4–11 m): question 8. |
| `colossus_grasp` (`grab`: "It reaches out to take you up") | Unblockable seize; 1 phase 1. | W41[32]/A7/R45, dmg 79, **compiled `reach 11.79 m, r 3.68 m`** (**3.9 m dead zone** outside 4.2 m hull!). | Left 5-headed paw + darting rigid tentacles snatching prey. | *"curious rigid tentacles which seized ravenously"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` closing 3.9 m dead zone): question 8. |
| `colossus_lumber` (`charge`: "It lumbers forward a short way") | Heavy forward rush; 1 both phases. | W50/A23/R45, dmg 85, **compiled `reach 8.84 m, r 5.89 m`**, **`lunge 13.57 m`** (outer edge 14.73 m). | Whole crouching 14 m Sphinx mass surging on both forepaws. | ponderous subterranean behemoth. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` to fit crouching bulk & 13.6 m lunge): question 8. |
| `colossus_sands` (`quake`: "The sand heaves out from it") | Ground sand-wave; 1 p1, 2 p2. | W36/A1/R48, wave speed 14.93 m/s, width 4.89 m, reach 32.57 m. | Forepaws slamming together to launch sand surge across Temenos. | abyssal shifting sands beneath Giza. | **Keep.** |
| `colossus_hammer` (`delayed_slam`: "It holds the blow a very long time") | Heavy delayed slam; 1 p1. | W66[40]/A6/R49, dmg 97, **compiled `reach 11.05 m, r 8.11 m`** (outer edge 19.16 m). | Both 5-headed paws hoisted high over head then smashed down. | colossal crushing power. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` matching forepaws): question 8. |
| `colossus_jaws` (`bite`: "Its jaws close from above and ahead") | Close beast bite; 2 phase 2. | W41[36]/A6/R39, dmg 51, **compiled `reach 11.79 m, r 3.32 m`** (**4.3 m dead zone** outside 4.2 m hull; `lunge 3.26 m`). | Archaic Sphinx-head jaws dipping down ahead to snap shut. | *"Unknown God of the Dead, which licks its colossal chops"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius` placing jaws at ~4.5–9 m ahead): question 8. |
| `colossus_heave` (`aoe_ring`: "It heaves the ground up all about it") | All-round ring; 1 phase 2. | W46[36]/A7/R43, dmg 74, **`reach 0, r 28.00 m`** (**56 m diameter — wider than the 26 m Temenos walls!** Undodgeable!). | Whole 14 m mass lifting then dropping flat into deep sand. | *"nauseous aperture"* sand upheaval. | **CRITICAL Reshape ¶**: add `tight: true` (**`r 28.00 m → ~10.31 m`**): question 8. |
| `colossus_dunes` (`eruption`: "Sand bursts in five lines out from it") | 5-spoke sand eruption; 1 p2. | 5 spokes, 10 marks, `ring [6.79, 24.43]`, `r 4.61 m`, delay 48. | The 5 finger-heads spitting sand lines radially outward! | *"five separate shaggy heads springing in a row"*. | **Keep.** |
| `colossus_columns` (`cave_in`: "The pillars of the temple shed their stones") | Temenos pillar-fall; 1 p2. | 2 marks at pillars, `ring [0, 21.72]`, `r 3.53 m`, delay 60. | Seism of its roar shakes temple masonry from pylons/pillars. | temple beneath the Sphinx. | **Keep.** |
| hook `darkness` (phase 2) | Abyssal tomb dark. | | Darkness of the Giza shaft. | *"abyss beneath the pyramid"*. | **Keep.** |

Read whole. Notice how `scale: 14` (`k = 7.368`) without `tight: true` currently inflates `colossus_heave` to **28.00 m radius** (bigger
than the entire 26 m arena!) and leaves `3.9–4.3 m` dead zones on `colossus_grasp` and `colossus_jaws`. Adding `tight: true` + tuned
`reach`/`radius` on those 6 blows (zero cuts, zero replaces) makes every telegraph dodgeable and true to the 14 m Sphinx + 5-headed paw
geometry.

## Invented, fitting (the author's rule of 2026-12-07)

1. Full archaic crouching Sphinx anatomy uniting Lovecraft's *"that of which it is the merest fore paw"* and *"licks its colossal chops"*
   with twin 5-headed paws, weathered ochre-sand crusting, and matted yellow-tan hair.
2. Exact sizing of the two 5-headed paws (~4.5 m breadth per paw) inside the 14.0 m × 4.2 m capsule.
3. Heavy tectonic idle motion and cascading sand crumble fall.

## Page and paint

(The first body's page. What the god wears now is told in the last section: yellow hair, bare skin the yellow grey of old sandstone, a dark
gape, dull ivory hooks, eyes unlit as before.) One 1024 px page. Ancient weathered desert ochre sandstone (`0.22..0.34` luma), crusted dunes in crevices, matted filthy yellowish-brown
coarse beast-hair covering shoulders, Sphinx-mane, and all ten graduated finger-heads (`palette: 'sand'`, `MEAN_LUMA ~0.27`), dark
asphalt-charcoal cracks between weathered stone plates and gums, dull weathered ivory teeth, and **strictly unlit archaic beast eyes** (zero
neon ring, `EYE_LIGHTS.colossus_pyramids = null`).

## Tripo

**Built Tripo generation (`s14-colossus_pyramids-a1-20261217`, 2026-12-17, `hd`, `v3.5-20261108`, textured, unrigged)**:
Task `01a284db-5a4c-7ba3-8f98-e2fda0f11cf8`, model `01a284dd-b334-76e0-b27b-aa1e23cbf8f3`, export `01a284df-5d00-76e3-b4bb-182021aa678c` (`--ahead=x`, `body.npz` `1,045,188` pts / `1,962,666` tris), with twin graduated 5-headed forepaws and rigid seizing tentacles constructed and mounted cleanly in code. Exact prompt:

> A colossal subterranean ancient Egyptian Sphinx-beast horror from H. P. Lovecraft's "Imprisoned with the Pharaohs", full body, crouching
> neutral symmetric quadruped pose facing straight ahead. Monumental primordial lion-beast body and weathered archaic pharaoh-beast head
> with wide heavy crushing jaws and sunken dark unlit eyes (NO glow), fused from weathered ochre sandstone plates, cracked dark veins, and
> thick mats of filthy yellowish-brown coarse animal hair along its neck, shoulders, and back. Short sturdy forelegs ending at the wrists
> ready for custom monster-paws. Grim realistic cosmic desert horror, ancient dust and tomb filth, NOT a cartoon, NO floating eye halo,
> NO glowing magic.

Negative prompt: `glowing eyes, halo of eyes, white eye ring, human clean statue, gold clean armor, pyramid base, pedestal, wings, desert
sand dune base, cartoon, cute, toy`

## Proof sheets (`tools/creature_shots.mjs`)

- [colossus_pyramids_turn_moon.png](colossus_pyramids_turn_moon.png)
- [colossus_pyramids_turn_lantern.png](colossus_pyramids_turn_lantern.png)
- [colossus_pyramids_acts.png](colossus_pyramids_acts.png) (`colossus_hammer`, `colossus_jaws`, `stoop`)
- [colossus_pyramids_strike.png](colossus_pyramids_strike.png) (`colossus_paw --volumes`)

## Rework — the god that feeds

The investigator fights the god as it emerges. In [the last paragraphs of Under the Pyramids](https://www.hplovecraft.com/writings/texts/fiction/up.aspx)
the witness first mistakes a feeding hand for the animal. Only the hand is hippo-sized. Making it alone fourteen metres high would lose
that second discovery. The two rows should be legible at sword height before the player looks up into the larger mouth. The hands
still come first and the god still falls to sand in the open Temenos.

I could verify fewer than ten clear illustrations. I searched DeviantArt by both titles and by artist. ArtStation search and Bing
Images yielded no further usable pictures. These are visual references only. None of their pixels go into the game.

- [Parthidens](https://www.deviantart.com/parthidens/art/Under-the-Pyramids-432750553) fans the slender feelers out of a compact
  row. The eye follows the tips before it sees the wrist.
- [gomro](https://www.deviantart.com/gomro/art/From-UNDER-THE-PYRAMIDS-840627895) puts yellow hair and long hard points against
  the black aperture. Keep that value contrast between the feeding heads and the body behind.
- [MaestroMorte](https://www.deviantart.com/maestromorte/art/Under-The-Pyramids-496850784) crowds different animal faces together
  in a mass of hair. Vary their size, pitch and appetite independently, with no row of long necks.
- [Muninsheim](https://www.deviantart.com/muninsheim/art/Imprisoned-with-the-Pharaohs-451280129) makes the face a dark hollow
  broken by curling shapes. Keep the great dark gape visible from the front.
- [Spearhafoc](https://www.deviantart.com/spearhafoc/art/The-Great-Sphinx-471616459) contrasts dark blue flesh with ochre,
  long forelimbs and a high head. Keep the high head but let the mouths on the ground do the reaching.

I could not retrieve MelitaGermaine's Sphinx. I excluded SubComFeppo's floating humanoid and images of the procession, the
architecture or a mummy alone. The tale settles the relative sizes, the nervous movement and the rigid feeding strokes.

### After the first turn

The upright body (task `01a2944f-1131-71d9-b0b8-ccb09d3bb6e2`, asset `01a29450-20cd-7e71-8ece-d9d2166d694e`)
looked fragile. Its yellow hood also recalled Hastur. The replacement stands on four heavy legs, with the mane on
the shoulders and back and the muzzle bare. The upper teeth meet the lip until the god lifts its head.

The hand generation grew more than five faces and little feet. Its hairy back forms the horizontal pad. The feet
fold into the sole and the extra faces disappear under locks sampled from the back. Five separately hinged heads
grow directly from the pad, in proportions 0.43, 0.91, 1.24, 1.24 and 0.66. Each pair of hooks starts in a mouth.
The two project at different pitches and times. The wrist shares skin weights with the pad. Both hands lie flat at
impact and spread apart before the larger muzzle comes down. The mane, pads and smaller heads used the same
ochre ramp, with dark roots and streaks that follow the locks (until 2026-12-24: "Its own texture again", at the end).

### After the second review

We kept the weight, the wrist joins and the five mouths. A brown muzzle and a wash of tawny hair still read as a
lion. The higher forequarters now show the blue-black chest, belly and inner legs between the locks, as in
Spearhafoc's contrast of dark flesh with ochre. The face sinks in behind the jaws. Six jointed feelers curl over
the opening and spread as the god calls, following Muninsheim's hollow. The hair darkens where it meets the mouths.
Each head has its own pitch, height and swell of hair. The hooks have a dull ivory finish with no emission.
(The blue-black is no longer followed since 2026-12-28: the last section says why.)
All twenty meshes have consistent outward winding. Both lighter levels preserve the seams of the texture.

Export GLB, unpack with glb_plain.mjs and import each with tripo_body.py --ahead x.

| Import folder | Tripo task | Asset |
| --- | --- | --- |
| colossus_source3 (body) | 01a29490-8ae5-7725-8478-084742d1f08f | 01a29492-18fc-7646-9cc2-6ba27adf14a9 |
| colossus_source2 (hand) | 01a29490-85d9-7d83-bbab-584dae8c4b5d | 01a29491-fcb4-7ddc-998e-d60743a3be03 |
| colossus_feeder | 01a2944e-d9c9-7ba0-9bac-8f744d68497a | 01a2944f-ff8a-72ae-8bf5-9fc8c7840aa0 |

### Weight and timing

The elbows fold back toward the ribs, with a little room outside the chest. The earlier directions
bent the forelimbs forward under load. The wrist targets and the placement of the hands are unchanged.

The hips move under the breath at rest. The walk shifts the pelvis 42 cm from side to side and 18 cm
vertically. At speed the two hind feet push off in succession and the two wrists catch separately.
Each limb bears weight for 70 frames of the 104-frame walk and 26 of the 68-frame run. In a turn each
hind foot lifts and comes down while the other supports the haunches.

The chest yields to a hit before the head. On a slam the hands accelerate into contact, then the
chest and head settle in succession. The hammer still hits at frame 66. The biggest step of a hand
in that clip fell from 1.26 m to 0.47 m in a frame. The snatching mouths continue moving through the
windup. The fall starts on one side and the two hands come down at different times.

### Finished mesh and motion

The crouched body stands 13.74 m in its 14 m capsule. The 1,024 px page carries 24 texels per metre
(density 0.78 to 1.20 of the median, worst pull 1.50). The three levels have 14,600, 10,600 and 7,200 triangles
(page, triangles and file now: the last section).
The 77 bones carry 35 clips over 2,820 frames. The file is 3,954,400 bytes. The combat bake keeps 44 capsules
and 5,196 keys across 25 clips in 51,737 bytes.

The solver issued no warnings. The full mesh check found no faults in the body or hands. The loose lip
feelers can cross as the mouth opens. The collapse starts with the feelers in their raised second-phase pose.
I checked five frames of each clip from the quarter view. In the game I checked the turn, the nearest hand
from 1.6 m eye height, the whole body at fighting distance and frames 35, 54 and 94 of the change.

### The coat

The game grows the fur where the painted page is ochre. That page is kept in the file for this alone, as `coat`; the picture the god
wears gives each lock its colour. The longest locks lie along the mane and shoulders.
Those on the hands shorten around the wet mouths. The jaw hollow, hooks and lip feelers stay clear.
The hairs trail the moving joints and settle after a blow. To see the effect, stand off one wrist
as the hammer comes down, then watch the mane when the great head lifts.

| Level | Locks | Line segments |
| --- | ---: | ---: |
| Near | about 25,300 | 50,700 |
| Middle | about 13,500 | 27,000 |
| Far | about 5,800 | 5,800 |

The near and middle levels bend each lock halfway along its length. At the far level a single
line carries the tip. Motion comes from shared springs along the skeleton. Hairs do not collide
with one another or cast individual shadows. The offline mesh checker shows the underlying skin.

## Its own texture again (2026-12-24; overtaken by the last section, but the locks still grow by this page)

At the author's word (2026-12-24) the page is Tripo's own textures (`colossus_pyramids_paint.py`): the body's wrinkled hide and matted mane, the hands'
shaggy back, the feeding heads' golden hair, dark muzzles and teeth. The light painted in is evened, and the three coats, a red brown, an ochre and a gold
as they came, are balanced to the hands' ochre at one brightness (.40). Put right by "the blue-black chest, belly and inner legs between the locks": the
hide, a grey brown as it came, goes 0.6 of the way there and is held at .125; it was a bright royal blue. Painted still: the line where hair ends and
hide begins (the game grows the coat on the ochre: as much of the page grows it as before), the hollow of the face, the wet, the feelers, the hooks.

## Its weight and its sounds (2026-12-24)

Of its 12 blows (each phase's taken apart), 12 were quicker than a body of 14 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`colossus_dunes` lands on frame 60 (was 30), `colossus_sands` lands on frame 60 (was 36), `colossus_jaws` lands on frame 60 (was
41).

Heard: stone turning on stone in every joint as it gathers; the sand running off it after each blow; its hooks' clack; the paw
on sand. It has no breath: it is the thing the Sphinx was cut to look like, and its stone and sand speak for it.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`colossus_source3`, 2048 px a side), on one sheet of 4096 × 4096: 86
texels to the metre where the baked page had 24. The pieces laid on it many times, and the triangles that no cut could put right, 25 % of its surface, wear a
picture sampled anew from the originals' own colours (`colossus_pyramids_laid.jpg`). Cut along the picture's islands, its three levels have 27,594 / 21,527 /
13,039 triangles (they had 14,600 / 10,600 / 7,200); shape, bones, clips and hurt shapes are as they were. The file is 7,537 kB (was 4,072). What no generator
made of it, 8 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at
its full size and no further than this (`tools/creatures/mends/colossus_pyramids.py`): “Something yellowish and hairy”, and “that of which it is the merest
fore paw” (Imprisoned with the Pharaohs): a red mane and a grey hide came with it, and the hands of a golden beast. Its locks are yellow now, and so is its
hide where they grow out of it; what is bare is the yellow grey of old sandstone. No wrinkle or tuft is evened. And “the Unknown God of the Dead, which licks
its colossal chops”: the great gape behind its jaws is dark. “five separate shaggy heads springing in a row” (Imprisoned with the Pharaohs), “yellowish and
hairy”: in the very yellow of the hand they stand on they were lost upon it. The hand's hair still, but a brighter tuft of it to each head, with something
left of the gold it came in. “five separate shaggy heads springing in a row” (Imprisoned with the Pharaohs): the five are made and stand on the hand, but the
generator had set faces of its own all round it, a dozen, and claws below. They are hair, as the back of the hand is; found by their noses and their mouths,
which are not.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

**No blue-black any more.** The "blue-black chest, belly and inner legs between the locks" was this sheet's own, after a painting, and not the tale's. The
tale has "something yellowish and hairy", and the feeding hand is the fore paw of the beast behind it. So body, hands and heads are one yellow beast, and what
is bare on it is old sandstone. The heads came golden and keep something of it, a brighter tuft on each, or they would be lost on the hand. Their muzzles are
the generator's, dark and wet. The hands had come with fur of two colours and a ring of faces and claws the generator had set there unasked: these wear hair
from the back of the same hand now.

Its painter still draws the twenty hooks and the six feelers of the lip. Both are horn, ringed and stained, in matter taken from Lilith's horn, dark where
they leave the flesh; they keep that colour and are not brought to the hair behind them (`MATCHED` in `colossus_pyramids_wear.py`). The hide and the mane in
the painter are only for the page `coat`. Whoever changes where the mane ends must change it there and in the mend (`_grown`), or locks will stand on bare
skin.
