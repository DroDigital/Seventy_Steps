# The Whisperer in Akeley's Chair

Phase 12 on paper (2026-12-14; docs/CREATURE_REVIEWS.md §29); **decided** the same day ("Decided (2026-12-14, Phase 12)", which rules
where this sheet and §29 part). Built in two parts: part 1 (the decisions, the two rules raised for every creature, the study's changes
and the odour) and part 2 (its two bodies, their clips, blows, gates and pictures). Vermont's horror (`src/data/entities/named.ts`,
`boss`, standing 33, middle band, `mobile: false`, range [0, 30], an eldritch variant), fought in Akeley's study in the farmhouse
(`src/data/dungeonsWaking.ts`, `hallLore.ts`, `hallSetsEarth.ts`); it calls the Mi-Go in both phases (docs/creature_models/mi_go.md) and
keeps the dark in its second (`darkness`). Its blows' data live in `src/data/bossMovesMiddle.ts`. Every ¶ is a blow change the author
decided.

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
| where it sits | "in the farther, darker corner of the room"; "the great corner chair" | (no place) | its back to the walls, turned out to the room's middle, in the study's far corner on the shutters' side, 1.5 m off each wall, inside the fight's ring moved to take it in (decided 5, built in part 1); the chair never turns |
| how it moves | barely: stiff nods, one violent wabble of the head, one stiff pointing | "a rocking, waddling glide" | never leaves the chair (`mobile: false`): its head turns within its arc and nods, a hand points, nothing breathes |
| beside it | instruments with cords and plugs, a cylinder on a centre-table; more than a dozen foot-high metal cylinders on a shelf | none (the set's gramophone and jars) | a small table at its side, toward the wall: one cylinder, its three instruments, their cords to its sockets; the study's shelf holds the tale's metal cylinders (decided 3) |
| its end | the empty chair, the gown, the scarf, the bandages, the face and hands in the seat | its death's rise, wings, pink spores | the gown sags empty, the face and hands drop into the seat, the scarf and bandages slide off; all of it **stays** (decided 8); in the second body the thing unclamps, spreads its wings and rises, fading |
| its eldritch form | nothing seen: "organic developments" | "a pale pink spider-fly", a winged crustacean (`fungus`) | a second body (its own asset): the thing a failing mind sees under the gown, in the Mi-Go's tale-words, the face and hands clamped on (decided 6) |

## Sheet

**Size and capsule** (`data/bodies.ts`): `humanoid` (`[0.9, 0.18]`) at scale 2: **1.8 m tall, 0.36 m in radius**. Seated, its crown
stands about 1.3 m and its scarf's top 1.35 m; the chair's back 1.2 m, its seat 0.45 m, its footprint about 0.85 × 0.9 m (its arms
0.42 m from the middle), the bandaged feet 0.35 m before it. *Decided* (1): its own `body`, about 1.35 m tall and 0.5 m round, fitted
to the measured body in part 2 (the study's seat clears the walls for it: part 1). The table stands 0.75 m to its side toward the wall,
outside the capsule.

**Budget**: horror (named tier) — **14,000 / 6,800 / 3,000 triangles**, **one 1024 px page**, at most **256 bones**, for each body;
the chair about 1,600 triangles, the table, cylinder, instruments and cords about 700, the face 1.6 times the page's median density
(`DENSITY`) and the hands 1.4.

**Body plan**: `jointed`, seated, unrigged Tripo body on **about 40 bones of our own**: the root (the chair, rigid, never moves), `hips`,
`belly`, `chest`, `neck`, `head` (with `face` on it, its own part), the arms (`upperArmL/R`, `foreArmL/R`, `handL/R`, three finger bones a
hand for the point and the grip of the lap), the legs (`thighL/R`, `shinL/R`, `footL/R`, the bandages), the gown's skirt over the seat's
edge on four chains of two (`gown0`..`gown3`: it never walks; they settle and sag), the scarf's two ends (`scarfL`, `scarfR`, two
each), and the table's (`table`, rigid on the root; `lens`, the lens machine turning on it for the scan; `discTop` turning). Morphs:
`quiver` first (the vibration's shiver at the throat and breast, run on by the shader's own quiver, which takes only a first morph so
named), then `empty` (the gown sagging as nothing fills it). **The second body** (decided 6) keeps every bone, part and anchor of what it
shares with the first (the chair, the table and its machines, the gown, the scarf, the face and the hands), held where the first holds
them; only what is under the gown is its own (the thing's crouched trunk, its folded limbs, its ellipsoid with the face clamped on, its
two wings, which spread and lift it at its fall).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `chair` | part (root) | the great easy-chair, its high back and arms | struck as the body (decided 2); never moves; left in death |
| `body` | part | the gown over the seat and breast; the scarf | struck; `whisperer_buzz` (the shiver), `whisperer_odour` (the haze seeps from under it), `speak`, death (`empty`; left) |
| `head`; `mouth`, `eyeL`, `eyeR` | part, anchors | the head in its scarf; the still lips under the moustache; the glassy eyes | `whisperer_buzz`, `summon`, `arrive`, `phase` |
| `face` | part (its own; a clamp under the scarf's edge) | Akeley's face | falls into the seat in death and is left (decided 8) |
| `handL`, `handR`; `fingerR` | parts (each with its clamp under the cuff), anchor | the lean hands in the lap; the pointing fingertip | `whisperer_needle` (the point), death (left) |
| `feet` | part | the huge bandaged feet | struck; death (the bandages slide off and are left) |
| `seat` | anchor | the seat under the gown, where it sits | `whisperer_odour` (its origin: "strongest where he sat") |
| `table`; `lens`, `speech` | part (rigid, not struck), anchors | the table, the cylinder and its three instruments with their cords; the lens machine's two glass lenses; the speech machine's sounding-board | `whisperer_scan` (from `lens`), `whisperer_cylinders` (from `speech`); left in death |
| (the second body) `thing`, `wingL`, `wingR` | parts | what is under the gown: the crouched trunk and its folded limbs; the two wings folded behind the chair's back | struck as `body`; in its death they unclamp, spread and rise, fading (decided 8) |

**What never rests**: nothing that breathes. The gown's breast and the scarf at the throat shiver faintly with its vibration all the
while (`quiver`, uneven: `motion.wander`), its gown's skirt stirs as the vibration rises, and its head comes round to the investigator in
small stiff steps; its hands never move but to point.

## Its blows (as decided, 2026-12-14; §29 and "Decided (2026-12-14, Phase 12)" 10)

From `src/data/bossMovesMiddle.ts` (phase 1: `whisperer_buzz` 2, `whisperer_needle` 1, `summon` 1 calling `mi_go`, `whisperer_scan` 1;
phase 2 below 50%: `whisperer_buzz` 2, `whisperer_cylinders` 1, `summon` 1, `whisperer_odour` 1, hook `darkness`). Two kept, three
re-staged ¶, one replaced ¶ (the wires by the odour). Each from a source of its own: the buzz and the summon from the head, the needle
from the pointing hand, the scan from the lens machine, the cylinders from the speech machine, the odour from where it sits. Part 1
built the odour; part 2 re-staged the needle, the scan and the cylinders in the data (their `by` and `from`, the shot form, the beam's
style, the lines and their translations; `tests/whispererBlows.test.ts`); their wind-ups on the body wait for the model:

- `whisperer_buzz` (`gaze`, windup 26, active 28, range [0, 26], sanity 0.55; *"The buzzing voice holds the mind while it speaks. Break
  its sight."*): **kept.** The head squared on the investigator, the glassy stare, the lips unmoving under the moustache; the scarf and
  the gown's breast shiver with the buzz. `by: 'head'`, `from: 'mouth'`.
- `whisperer_needle` (`projectile`, windup 46, 1 bolt, speed 13, radius 0.22, power 0.9): **re-staged ¶** (as recommended). The right hand rises from the
  lap and points stiffly (the tale's one gesture), slowly through the wind-up, so the line is the tell; a pulse of the vibration runs out
  along it, low and quick, drawn as the voice's ripple. Its line rewritten: *"A pulse of its humming runs out where its hand points.
  Step off the line."* Its shot the `ripple` (three wave-fronts of a sound about a bright knot, made in code: Invented 9).
  `by: 'hands'`, `from: 'fingerR'`.
- `summon` (`mi_go`, windup 40): **kept.** Its head lifts, the buzz rising to a second note; the Mi-Go come clattering in from the dark.
  `by: 'head'`, `from: 'mouth'`.
- `whisperer_scan` (`sweep_beam`, windup 44, active 54, arc [90, -90], length 16, width 0.5, power 1.2): **re-staged ¶, overturned.**
  The lens machine on the table, its "two glass lenses in front", turns slowly to the side the sweep begins through the wind-up, then
  sweeps the room from side to side, the chair and the head still (the head keeps the buzz). Its line rewritten: *"The machine with the two
  glass lenses turns to one side, then sweeps the whole room. Roll through it as it passes."* Its beam's style `'plain'` (the glass's
  light, nothing added), not the voice's `'wave'`. `by: 'table'`, `from: 'lens'`.
- `whisperer_cylinders` (`projectile_fan`, windup 50, 3 bolts, spread 24, speed 9, radius 0.4, power 0.7): **re-staged ¶** (as
  recommended). The speech machine speaks: the disc trembles, the sounding-board shudders, and three slow words of its "loud, metallic,
  lifeless" voice cross the room. Its shot form a voice's, the `ripple`, not `'cylinder'` (the wax cylinder's
  form is retired: nothing else threw it). Its line rewritten: *"The machine on the table speaks three slow words, loud and lifeless,
  across the room. Step wide of them all."* `by: 'table'`, `from: 'speech'`.
- `whisperer_odour` (`toxic_cloud`, in `whisperer_wires`' place at its weight, second phase): **replaces `whisperer_wires` ¶,
  overturned.** The queer odour the tale finds "strongest where he sat": the vibration rises, the gown's skirt stirs, and a faint haze
  seeps out low from under the gown about the chair and drifts slowly over the floor, thinning as it goes; gone when it is (the haze
  goes with its death). Built in part 1: windup 40, rest 300, one bank of 2.6 m, life 240 frames, drifting 0.35 m/s, power 0.125,
  rising over its maker as a grey miasma (the Haunter's foetor: one of 2.2 m at 0.5 m/s), set by the balance audit (docs/DECISIONS.md);
  its line *"Its queer odour hangs low about the chair, strongest where it sits, and creeps after you. Walk out of it; it is slow."* and
  its three translations its own. `by: 'body'`, `from: 'seat'` (the anchor its model must have, part 2).
- hook `darkness` (second phase): **kept**: the blinds shut and the lamp low.

**Its tells**: the pointing hand rising (the needle); the lens machine turning to one side (the scan); the gown's skirt stirring with the
risen shiver (the odour); the disc trembling (the cylinders); the head lifting (the summon); the stare squaring (the buzz). Each wind-up
shows its side: the hand points where the pulse goes; the lens turns first to the side the sweep begins.

## Invented, fitting (the author's rule of 2026-12-07)

1. The gown's colour (a dull old brown), the chair's (a dark worn upholstery), the scarf's yellow.
2. The clamps' look and place: a thin dark metal rim at the face's edge under the scarf; bands at the wrists under the cuffs.
3. The side table (decided 3): a small table at the chair's side, toward the wall; the tale puts the cylinder and its machines on "the
   great centre-table". And the instruments' bodies beyond the tale's words.
4. Every blow's staging (above), and that its vibration, its odour and its instruments wound at all (the game's): the pulse along the
   pointing hand, the lens machine's sweep, the speech machine's three words, the haze seeping low from under the gown.
5. Its acts and fall as decided (Clips), and the order in which things fall (the tale gives where they lay, not how they fell).
6. The second body: the game's reading, in the Mi-Go's words; and its rise on its wings at the fall (the game's death lore, "goes up on its
   wings toward Yuggoth"; the tale shows nothing rising).
7. The study's seat (decided 5): the chair in the far corner, its back to the walls, turned out to the room's middle (the tale's corner;
   which corner is darker, the shutters' side, which way it faces and the ring about it are the game's).
8. The study's cylinders (decided 3): the tale gives them "about a foot high", of a metal, with three sockets in a triangle on the front,
   on a high shelf; their colour (the sheet's dull cold grey), their breadth (a hand and a half), their lids, and three shelves of three
   on the far wall (where the hall's lore already racks them) are mine.
9. The voice's shot (decided 10): the tale gives the voice, the buzz and the speech machine's "loud, metallic, lifeless" words; drawing
   a pulse or a word as three wave-fronts of a sound about a bright knot (the `ripple`, `render/shotShapesWork.ts`) is mine. The lens
   machine's sweep drawn as plain light is mine too: the tale gives the lenses, not what they cast.

10. The second body's wings folded close up its back by drawing their span in to a fifth (Tripo spread them wide), and opened again at
    its fall (a morph, `spread`); the tale gives "vast membranous wings", not how they fold.
11. The second body has no hood and no yellow scarf (what fell away when the mind saw under them; a scarf with no throat would hang in
    the air).
12. The clamps painted on the skin (a thin rim at the face's edge, a band where each hand meets its forearm), not shaped.
13. Where its words and needle leave (the game's volleys): the needle from the pointing fingertip, the words from the speech machine
    on the side table.

## Page and paint

One 1024 px page a body. The face pale and waxen-grey (the tale's "white blur", "corpselike" by a low lamp), its weather-beaten creases
and the cropped grizzled beard and grey moustache kept dark enough to read by lantern, the eyes glassy, a wet glint and no light of their
own; the hands the same pale, lean, the knuckles and tendons drawn; the scarf a vivid yellow dulled toward ochre by dust, the one colour;
the gown a dull old brown, worn pale at the folds' crests; the bandages a soiled off-white; the chair's upholstery dark and worn, its wood
near black; the cylinder a dull unknown metal (a cold grey with a faint violet cast), the lenses glassy (they take the lantern: decided
9), the tubes dark. No light of its own anywhere (decided 9). Its realm tone as every model's. The second body's thing: dull pink and
mauve plates mottled with fungoid ridges, as the Mi-Go's tale-words, on its own page.

## Clips and acts

`idle` (480 frames: still; the vibration's shiver at the throat and breast, uneven; a stiff nod now and then; the head coming round in
small stiff steps; nothing breathes), `turn` (the head only, its turn played by `TURN_STEPS`-like masking on the head and neck: the
chair rooted), four hurts (30 each: the head jerks with the blow and comes back too smoothly; the gown dents; the hands do not move),
`stagger` (34: thrown back into the chair, the head wabbling violently and then stopping dead), `speak` (a loop with no face in it: the
scarf at the throat and the gown's breast shivering as loud as the voice, a stiff nod; `model.still`), `phase` (120: the head wabbles
violently, as at the narrator's fear, then stops dead, squared on the investigator, the shiver risen), `arrive` (its act: nothing moves as
the camera finds it; with its first words its head nods once, stiffly, and holds), `death` (90: the buzz stops; the gown sags empty
into the seat by `empty`, the face and hands drop into its folds, the scarf slides off the chair's arm and the bandages off the feet;
all of it, the chair and the table stay, `model.keeps`, the rule of 2026-12-14), and its six blows. No walk and no run: it never moves
(its carried clip is the idle; `guardBreak` and `parried` play `stagger`). The eldritch body has the same clips to the same markers, its
own keys; in its `death` the thing unclamps from the face and hands, spreads its wings and rises out of the chair, fading as the game's
rise does, and what it leaves in the chair is the first body's. The head's turn stays within its arc (about 100° each way): the chair is
drawn at its post's yaw and never turns.

## Hurt shapes

The chair's back and both arms; the seat and the gown over it; the chest; the head in its scarf; each hand in the lap (and the right as it
points); the bandaged feet. The table and its instruments are not struck. In the eldritch body the same shapes, its folded wings within
the chair's back. A killing cut takes nothing (its death is its own); its fall leaves its parts (decided 8).

## Tripo

Two bodies (the rule of 2026-12-13), each text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own skeleton, brought
with `tripo_body.py --ahead`): Tripo's biped rig wants a standing A-pose and would bind the chair to the legs, and the figure barely
moves; the second is no biped. Our own decimation to 14,000 / 6,800 / 3,000 triangles on a 1024 px page. Up to five generations each.

Decided (11): two bodies, both unrigged on skeletons of our own; what they share grafted from the first onto the second; the table and
its machines, which the prompts leave out, made in code; never a third generation. Each try has its own key: **`s12-whisperer-a1-<date>`
to `a5`** for the first body, **`b1` to `b5`** for the second (corrected 2026-12-14: one `-a-` or `-b-` key for every try would collide).

**The first body** (keys `s12-whisperer-a1-<date>` to `a5`), the prompt to be sent exactly:

> A figure seated in a great old upholstered easy-chair with a high back, from H. P. Lovecraft's "The Whisperer in Darkness", full body
> with the whole chair, seen from the front, symmetric. It sits bolt upright and utterly rigid, its lean, wasted, pale hands resting
> limp in its lap. A loose old dressing-gown covers it and trails from the seat to the floor. Its head is swathed around and high around
> the neck with a vivid yellow scarf or hood, so that only the face shows. Its feet are wrapped in huge bandages on the floor before the
> chair. The face is a living New England man's, weather-beaten, with a cropped grizzled beard and a grey moustache hiding the lips,
> perfect in every detail but strained, rigid and immobile, with an unwinking glassy stare, pale and corpselike. Grim realistic 1920s
> horror, deeply unsettling, not cartoon, not cute.

Negative prompt: `cartoon, cute, old man asleep, smiling, open mouth, teeth, mummy, bandaged face, bandaged hands, skeleton, hood over
the face, wizard, robe with hood, monster, tentacles, wings, glowing eyes, standing, base, pedestal`

**The second body** (keys `s12-whisperer-b1-<date>` to `b5`), the thing alone (the chair, gown, face and hands are the first body's, grafted on in
our build), to be sent exactly:

> A pinkish crustacean-fungoid creature about five feet long from H. P. Lovecraft's "The Whisperer in Darkness", full body, crouched
> low and folded in on itself as if seated, seen from the front, symmetric. A crustaceous body of dull pink and mauve plates mottled with
> soft fungoid ridges; several sets of articulated limbs folded under and before it; two vast membranous bat-like wings folded close up
> its back; where a head would be, a convoluted ellipsoid of pyramided fleshy rings and knots covered with multitudes of very short
> antennae, with no eyes and no face. Grim realistic alien horror, terrifying, not cartoon, not cute.

Negative prompt: `eyes, face, mouth, human, insect compound eyes, cartoon, cute, toy, lobster red bright, butterfly wings, feathered
wings, dragon, clothing, chair, weapon, base, pedestal`

Why the second is its own and not the Mi-Go's (`mi_go.s7m`): a standard enemy's body and page, clips §8 will not share, and a boss that
could not be told from its own summons (decided 6).

Generated (2026-12-14): each body took its first try, kept; no second generation of either. Both brought in unrigged, turned to face
+z (`--ahead=x`: the first import, read with the other axis, faced sideways and was done again from the same download). The first
body's chair and man split by their colours (the leather and the gown) and its edge; the second's thing fitted into the first's chair
and gown with its face and hands (`whisperer_eldritch_body.py`), the rest of the man dropped. Each 14,000 / 6,800 / 3,000 triangles
with the side table's own beside them, on one 1024 px page: the first's face, head and hands given more of it; the second's 166
texels to the metre and 23% of the page used (two textures sampled onto one, the thing's plates large and plain).

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-14), the model on the left, its old sprite on the right:

![four sides and two quarters by moon](whisperer_turn_moon.png)
![the same by the investigator's lantern](whisperer_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): buzz, needle, summon; scan, cylinders, odour](whisperer_strike.png)
![motion strips: the needle (0, 14, 30, 42, 46, 52); the scan (0, 30, 44, 60, 80, 98); its death (0, 10, 20, 34, 46, 79)](whisperer_motion.png)

**Look passes**: (1) by moon and lantern it read as the tale's figure in its chair, the scarf the one colour, but the face and hands
came out a ruddy brown that read as a living, lit face. (2) Each brought to the sheet's waxen grey by its own shade (`whisperer_paint.py`):
three pale marks in the dark chair now, the beard and creases kept. (3) The death's first frames dropped the hood 30 cm at once (an
offset keyed late held from frame 0); held at nought until it moves (`nought_till_moved`), the gown now stiffens, then sags, and the
hood and hands sink into it. The needle's hand comes up and round to point; the scan turns only the lens machine on the table; the
chair never turns.

The second body, the same way (`--variant eldritch`):

![four sides and two quarters by moon](whisperer_eldritch_turn_moon.png)
![the same by the investigator's lantern](whisperer_eldritch_turn_lantern.png)
![motion strips: hurt_front (0, 4, 9) and stagger (4, 11, 23); its death (0, 10, 20, 34, 50, 79)](whisperer_eldritch_motion.png)

**Look passes**: (1) its first build failed the gate in hurt_front and stagger: the first body's jolts put the thing's top 7 cm into
the chair's back; it now gives half as far (the chair stops it). Its page packed the face past double the median (the first body's
weights, with the head here the thing's top); eased. (2) By lantern the thing reads as the tale's dull pink and mauve, ridged, filling
the chair to its back, with the pale face and hands clamped on its front and the gown about its lower part; by moon it is a dark
ridged mass with three pale marks, the face's the brightest. At its fall the face and hands come away into the seat, the gown sags
and the wings open from its back and beat; the chair, the gown, the face and hands and the table stay.

## What I could not judge

- How the face reads at its fighting distance (five or six pixels) against its sprite's; whether three pale marks in a dark corner read
  as the tale's "white blur" or as nothing, until it is in the game.
- Whether a head that turns within its arc while the chair holds its post's yaw reads as fair when the investigator stands to its side
  (decided 5: its back to the wall, so no one gets behind it), until played.
- The second body's graft (the first body's face and hands clamped on the thing's front) at its fighting distance: whether the thing
  reads as a thing in the chair or as a heap of the gown, until played in the dark of its second phase.
