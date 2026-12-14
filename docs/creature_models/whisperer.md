# The Whisperer in Akeley's Chair

Phase 12 on paper (2026-12-14; docs/CREATURE_REVIEWS.md §29 and "For the author to decide (Phase 12)"): its sheet, not built. Vermont's
horror (`src/data/entities/named.ts`, `boss`, standing 33, middle band, `mobile: false`, range [0, 30], an eldritch variant), fought in
Akeley's study in the farmhouse (`src/data/dungeonsWaking.ts`, `hallLore.ts`, `hallSetsEarth.ts`); it calls the Mi-Go in both phases
(docs/creature_models/mi_go.md) and keeps the dark in its second (`darkness`). Its blows' data live in `src/data/bossMovesMiddle.ts`.
Nothing here changes a number in the game; every ¶ is a blow change for the author to decide.

## The tale's words

"The Whisperer in Darkness" (*Weird Tales*, Aug. 1931), read on Wikisource, chapters VI to VIII (the exact pages in docs/CREATURE_REVIEWS.md,
"Quotations and sources (Phase 12)"). Quotations are short; the rest is in my words, with the chapter.

- **The room.** The study is the one "where the blinds were shut" (VI), its chair "in the farther, darker corner of the room" (VII),
  "the great corner chair" (VIII). The odour is stronger there, with "some faint, half-imaginary rhythm or vibration in the air" (VII).
  The narrator lights "a small oil lamp, turned it low" and sets it far off on a bookcase; by it the face and hands look "damnably
  abnormal and corpselike" (VII).
- **The one in the chair** (VII). First "the white blur of a man's face and hands". The face is Akeley's, weather-beaten, with "the
  cropped, grizzled beard" and a grey moustache that hides every movement of the lips; its look a "strained, rigid, immobile expression"
  with an "unwinking glassy stare". The lean hands lie limp in its lap. It wears a loose dressing-gown, and is "swathed around the head
  and high around the neck with a vivid yellow scarf or hood". Its feet were swollen and bandaged, Noyes says (VI).
- **How it moves** (VII). Hardly at all: "half-incapable of motion", it nods stiffly now and then; once its head "wabbled violently";
  once a hand rises and points stiffly to a shelf; it sits "with cadaverous stiffness in the dark".
- **Its voice** (VII, VIII). A "hacking whisper" from lips that never seem to move, "hateful as well as pitiful"; at the last,
  "that hideous repressed buzzing". Its odour and vibration are "strongest where he sat" (VIII).
- **What was left** (VIII). The chair empty, the gown trailing from the seat to the floor, "the yellow scarf and the huge foot-bandages"
  beside it, and three objects in the seat, with "nothing of actual visual horror about them": the face and hands, fitted with
  "ingenious metallic clamps", perfect "—or identity—" to Akeley's. The narrator hopes they were wax, and dares not guess what they were
  clamped to. Who wore them, the tale leaves open: "Sorcerer, emissary, changeling, outsider".
- **The cylinders and machines** (VII, VIII). A row of foot-high cylinders of a metal from Yuggoth on a high shelf, each with three
  sockets in a triangle, each holding a brain; instruments "with attached cords and plugs": "That tall one with the two glass lenses in
  front", "the box with the vacuum tubes and sounding-board", "the one with the metal disc on top"; joined, they speak in a voice "loud,
  metallic, lifeless" (VII). In the night one cylinder stands on "the great centre-table" with its machines (VIII).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| what it is | a figure in an easy-chair in a dark corner; Akeley's face and hands on "metallic clamps"; the wearer open | "a pale grey bandaged figure in a robe, seated in an armchair" (`humanoid`, `pallid`) | a figure sitting bolt upright in a great high-backed easy-chair; of the man only the face and hands; nothing under the gown shown |
| its face | Akeley's: weather-beaten, "cropped, grizzled beard", grey moustache over the lips, "rigid, immobile", "unwinking glassy stare" | a pale grey head (`eyes: 2`) | that face, pale and set, the eyes glassy and open; no jaw: the lips never move |
| its head and neck | "a vivid yellow scarf or hood" swathed about the head and high about the neck | bandaged | the yellow scarf or hood, the face alone showing; its one colour |
| its hands | lean, wasted, limp "in his lap"; once one points stiffly | robed arms | two lean, pale hands in the lap; the right rises to point (its one gesture) |
| its dress and feet | "a loose dressing-gown"; feet swollen and bandaged | "a robe", "bandaged" | an old dressing-gown trailing from the seat to the floor; huge bandaged feet before the chair |
| how it moves | barely: stiff nods, one violent wabble of the head, one stiff pointing | "a rocking, waddling glide" | never leaves the chair (`mobile: false`): its head turns and nods, a hand points, nothing breathes |
| beside it | instruments with cords and plugs, a cylinder on a centre-table | none (the set's gramophone and jars) | a small table at its side: one cylinder, its three instruments, their cords to its sockets |
| its end | the empty chair, the gown, the scarf, the bandages, the face and hands in the seat | its death's rise, wings, pink spores | the gown sags empty, the face and hands drop into the seat, the scarf and bandages slide off; all of it **stays** (question 8) |
| its eldritch form | nothing seen: "organic developments" | "a pale pink spider-fly", a winged crustacean (`fungus`) | a second body: the thing a failing mind sees under the gown, in the Mi-Go's tale-words, the face and hands clamped on (question 6) |

## Sheet

**Size and capsule** (`data/bodies.ts`): `humanoid` (`[0.9, 0.18]`) at scale 2: **1.8 m tall, 0.36 m in radius**. Seated, its crown
stands about 1.3 m and its scarf's top 1.35 m; the chair's back 1.2 m, its seat 0.45 m, its footprint about 0.85 × 0.9 m (its arms
0.42 m from the middle), the bandaged feet 0.35 m before it. *Proposed* (question 1): its own `body`, about 1.35 m tall and 0.5 m round.
The table stands 0.75 m to its right, outside the capsule.

**Budget**: horror (named tier) — **14,000 / 6,800 / 3,000 triangles**, **one 1024 px page**, at most **256 bones**, for each body;
the chair about 1,600 triangles, the table, cylinder, instruments and cords about 700, the face 1.6 times the page's median density
(`DENSITY`) and the hands 1.4.

**Body plan**: `jointed`, seated, unrigged Tripo body on **about 40 bones of our own**: the root (the chair, rigid, never moves), `hips`,
`belly`, `chest`, `neck`, `head` (with `face` on it, its own part), the arms (`upperArmL/R`, `foreArmL/R`, `handL/R`, three finger bones a
hand for the point and the grip of the lap), the legs (`thighL/R`, `shinL/R`, `footL/R`, the bandages), the gown's skirt over the seat's
edge on four chains of two (`gown0`..`gown3`: it never walks; they settle and sag), the scarf's two ends (`scarfL`, `scarfR`, two
each), and the table's (`table`, rigid on the root; `lens`, `discTop` turning). Morphs: `quiver` first (the vibration's shiver at the throat and
breast, run on by the shader's own quiver, which takes only a first morph so named), then `empty` (the gown sagging as nothing fills it).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `chair` | part (root) | the great easy-chair, its high back and arms | struck as the body (question 2); never moves |
| `body` | part | the gown over the seat and breast; the scarf | struck; `whisperer_buzz`, `whisperer_scan` (the shiver), `speak`, death (`empty`) |
| `head`; `mouth`, `eyeL`, `eyeR` | part, anchors | the head in its scarf; the still lips under the moustache; the glassy eyes | `whisperer_buzz`, `whisperer_scan` (its turn), `summon`, `arrive`, `phase` |
| `face` | part (its own; a clamp under the scarf's edge) | Akeley's face | falls into the seat in death (question 8) |
| `handL`, `handR`; `fingerR` | parts (each with its clamp under the cuff), anchor | the lean hands in the lap; the pointing fingertip | `whisperer_needle` (the point), death |
| `feet` | part | the huge bandaged feet | struck; death (the bandages slide off) |
| `table`; `speech`, `plugs`, `lenses` | part (rigid, not struck), anchors | the table, the cylinder and its three instruments; the sounding-board; where the cords meet the sockets; the two glass lenses | `whisperer_cylinders` (from `speech`), `whisperer_wires` (from `plugs`) |

**What never rests**: nothing that breathes. The gown's breast and the scarf at the throat shiver faintly with its vibration all the
while (`quiver`, uneven: `motion.wander`), its gown's skirt stirs as the vibration rises, and its head comes round to the investigator in
small stiff steps; its hands never move but to point.

## Its blows (as in `src/data`, and as proposed, §29)

From `src/data/bossMovesMiddle.ts` (phase 1: `whisperer_buzz` 2, `whisperer_needle` 1, `summon` 1 calling `mi_go`, `whisperer_scan` 1;
phase 2 below 50%: `whisperer_buzz` 2, `whisperer_cylinders` 1, `summon` 1, `whisperer_wires` 1, hook `darkness`). Two kept, four
re-staged ¶; none replaced (the alternatives are question 10's):

- `whisperer_buzz` (`gaze`, windup 26, active 28, range [0, 26], sanity 0.55; *"The buzzing voice holds the mind while it speaks. Break
  its sight."*): **kept.** The head squared on the investigator, the glassy stare, the lips unmoving under the moustache; the scarf and
  the gown's breast shiver with the buzz. `by: 'head'`, `from: 'mouth'`.
- `whisperer_needle` (`projectile`, windup 46, 1 bolt, speed 13, radius 0.22, power 0.9): **re-staged ¶.** The right hand rises from the
  lap and points stiffly (the tale's one gesture), slowly through the wind-up, so the line is the tell; a pulse of the vibration runs out
  along it, low and quick, drawn as the voice's ripple. Its line rewritten, e.g. *"A pulse of its humming runs out where its hand points.
  Step off the line."* `by: 'hands'`, `from: 'fingerR'`.
- `summon` (`mi_go`, windup 40): **kept.** Its head lifts, the buzz rising to a second note; the Mi-Go come clattering in from the dark.
  `by: 'head'`, `from: 'mouth'`.
- `whisperer_scan` (`sweep_beam`, windup 44, active 54, arc [90, -90], length 16, width 0.5, power 1.2): **re-staged ¶.** Its head turns
  slowly from one shoulder to the other, the chair and hands still, the buzz loosed across the room as a wave (`'wave'`, already its
  style). Its line rewritten, e.g. *"Its buzzing sweeps the whole room from side to side. Roll through it as it passes."* `by: 'head'`,
  `from: 'mouth'`.
- `whisperer_cylinders` (`projectile_fan`, windup 50, 3 bolts, spread 24, speed 9, radius 0.4, power 0.7): **re-staged ¶.** The
  instruments on the table speak: the disc trembles, the sounding-board shudders, and three slow words of the metallic voice cross the
  room. Its shot form a voice's, not `'cylinder'`. Line kept. `by: 'table'`, `from: 'speech'`.
- `whisperer_wires` (`rebound`, windup 40, 3 bolts, spread 20, speed 10, bounces 3, power 0.75): **re-staged ¶.** The vacuum tubes glow
  up through the wind-up and three surges leap off the cords where they meet the sockets and glance off the walls. Line kept. `by:
  'table'`, `from: 'plugs'`.
- hook `darkness` (second phase): **kept**: the blinds shut and the lamp low.

**Its tells**: the pointing hand rising (the needle); the head beginning its slow turn to one shoulder (the scan); the tubes glowing (the
wires); the disc trembling (the cylinders); the head lifting (the summon); the stare squaring (the buzz). Each wind-up shows its side:
the hand points where the pulse goes; the head starts its turn from the side the sweep begins.

## Invented, fitting (the author's rule of 2026-12-07)

1. The gown's colour (a dull old brown), the chair's (a dark worn upholstery), the scarf's yellow.
2. The clamps' look and place: a thin dark metal rim at the face's edge under the scarf; bands at the wrists under the cuffs.
3. The table at its side (the tale's centre-table brought to the chair) and the instruments' bodies beyond the tale's words.
4. Every blow's staging (above), and that its vibration and its instruments wound at all (the game's).
5. Its acts and fall as proposed (Clips).
6. The second body: the game's reading, in the Mi-Go's words.

## Page and paint

One 1024 px page a body. The face pale and waxen-grey (the tale's "white blur", "corpselike" by a low lamp), its weather-beaten creases
and the cropped grizzled beard and grey moustache kept dark enough to read by lantern, the eyes glassy, a wet glint and no light of their
own; the hands the same pale, lean, the knuckles and tendons drawn; the scarf a vivid yellow dulled toward ochre by dust, the one colour;
the gown a dull old brown, worn pale at the folds' crests; the bandages a soiled off-white; the chair's upholstery dark and worn, its wood
near black; the cylinder a dull unknown metal (a cold grey with a faint violet cast), the lenses glassy, the tubes dark until they glow
(the wires' tell: the only light of its own, in its blows' colour). No glow anywhere else. Its realm tone as every model's.

## Clips and acts

`idle` (480 frames: still; the vibration's shiver at the throat and breast, uneven; a stiff nod now and then; the head coming round in
small stiff steps; nothing breathes), `turn` (the head only, its turn played by `TURN_STEPS`-like masking on the head and neck: the
chair rooted), four hurts (30 each: the head jerks with the blow and comes back too smoothly; the gown dents; the hands do not move),
`stagger` (34: thrown back into the chair, the head wabbling violently and then stopping dead), `speak` (a loop with no face in it: the
scarf at the throat and the gown's breast shivering as loud as the voice, a stiff nod; `model.still`), `phase` (120: the head wabbles
violently, as at the narrator's fear, then stops dead, squared on the investigator, the shiver risen), `arrive` (its act: nothing moves as
the camera finds it; with its first words its head nods once, stiffly, and holds), `death` (90: the buzz stops; the gown sags empty
into the seat by `empty`, the face and hands drop into its folds, the scarf slides off the chair's arm and the bandages off the feet; the
rest stays), and its six blows. No walk and no run: it never moves (its carried clip is the idle; `guardBreak` and `parried` play
`stagger`). The eldritch body has the same clips to the same markers, its own keys.

## Hurt shapes

The chair's back and both arms; the seat and the gown over it; the chest; the head in its scarf; each hand in the lap (and the right as it
points); the bandaged feet. The table and its instruments are not struck. In the eldritch body the same shapes, its folded wings within
the chair's back. A killing cut takes nothing (its death is its own); its fall leaves its parts (question 8).

## Tripo

Two bodies (the rule of 2026-12-13), each text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own skeleton, brought
with `tripo_body.py --ahead`): Tripo's biped rig wants a standing A-pose and would bind the chair to the legs, and the figure barely
moves; the second is no biped. Our own decimation to 14,000 / 6,800 / 3,000 triangles on a 1024 px page. Up to five generations each.

**The first body** (key `s12-whisperer-a-<date>`), the prompt to be sent exactly:

> A figure seated in a great old upholstered easy-chair with a high back, from H. P. Lovecraft's "The Whisperer in Darkness", full body
> with the whole chair, seen from the front, symmetric. It sits bolt upright and utterly rigid, its lean, wasted, pale hands resting
> limp in its lap. A loose old dressing-gown covers it and trails from the seat to the floor. Its head is swathed around and high around
> the neck with a vivid yellow scarf or hood, so that only the face shows. Its feet are wrapped in huge bandages on the floor before the
> chair. The face is a living New England man's, weather-beaten, with a cropped grizzled beard and a grey moustache hiding the lips,
> perfect in every detail but strained, rigid and immobile, with an unwinking glassy stare, pale and corpselike. Grim realistic 1920s
> horror, deeply unsettling, not cartoon, not cute.

Negative prompt: `cartoon, cute, old man asleep, smiling, open mouth, teeth, mummy, bandaged face, bandaged hands, skeleton, hood over
the face, wizard, robe with hood, monster, tentacles, wings, glowing eyes, standing, base, pedestal`

**The second body** (key `s12-whisperer-b-<date>`), the thing alone (the chair, gown, face and hands are the first body's, grafted on in
our build), to be sent exactly:

> A pinkish crustacean-fungoid creature about five feet long from H. P. Lovecraft's "The Whisperer in Darkness", full body, crouched
> low and folded in on itself as if seated, seen from the front, symmetric. A crustaceous body of dull pink and mauve plates mottled with
> soft fungoid ridges; several sets of articulated limbs folded under and before it; two vast membranous bat-like wings folded close up
> its back; where a head would be, a convoluted ellipsoid of pyramided fleshy rings and knots covered with multitudes of very short
> antennae, with no eyes and no face. Grim realistic alien horror, terrifying, not cartoon, not cute.

Negative prompt: `eyes, face, mouth, human, insect compound eyes, cartoon, cute, toy, lobster red bright, butterfly wings, feathered
wings, dragon, clothing, chair, weapon, base, pedestal`

Why the second is its own and not the Mi-Go's (`mi_go.s7m`): a standard enemy's body and page, clips §8 will not share, and a boss that
could not be told from its own summons (question 6).

## What I could not judge

- How the face reads at its fighting distance (five or six pixels) against its sprite's; whether three pale marks in a dark corner read
  as the tale's "white blur" or as nothing, until it is in the game.
- Whether a chair rooted while its yaw turns reads as fair from behind (question 5), until played.
- The second body's graft (the first body's face and hands on the second's ellipsoid and limbs) until both are generated.
