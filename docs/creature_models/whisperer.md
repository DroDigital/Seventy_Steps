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

1. The gown's colour (a dark grey with a little green in it), the chair's (a worn brown upholstery, its wood a warm brown), the scarf's yellow.
2. The clamps' look and place: a thin dark metal rim at the face's edge under the scarf; bands at the wrists under the cuffs (since 2026-12-28
   not seen on him: 12).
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
    its fall (a morph, `spread`); the tale gives "vast pairs of dorsal fins or membraneous wings", not how they fold.
11. The second body has no hood and no yellow scarf (what fell away when the mind saw under them; a scarf with no throat would hang in
    the air).
12. The clamps painted on the skin (a thin rim at the face's edge, a band where each hand meets its forearm), not shaped. They were on the baked
    page alone: the generator's picture, which he wears now, has none.
13. Where its words and needle leave (the game's volleys): the needle from the pointing fingertip, the words from the speech machine
    on the side table.

## Page and paint

He wears the generator's own picture, the face and hands mended to wax on it (the last section). The face pale and waxen (the tale's "white
blur", "corpselike" by a low lamp), its weather-beaten creases and the cropped grizzled beard and grey moustache kept dark enough to read by
lantern, the eyes pale and glassy, with no light of their own; the hands the same pale, lean, the knuckles and tendons drawn; the scarf a vivid
yellow, the one colour; the gown a dark grey, a little green in it; the bandages a soiled off-white; the chair's upholstery brown and worn, its
wood a warm brown; the cylinder a dull unknown metal (a cold grey with a faint violet cast), the lenses glassy (they take the lantern: decided
9), the tubes pale green glass. No light of its own anywhere (decided 9). Its realm tone as every model's.

## Clips and acts

`idle` (480 frames: still; the vibration's shiver at the throat and breast, uneven; a stiff nod now and then; the head coming round in
small stiff steps; nothing breathes), `turn` (the head only, its turn played by `TURN_STEPS`-like masking on the head and neck: the
chair rooted), four hurts (30 each: the head jerks with the blow and comes back too smoothly; the gown dents; the hands do not move),
`stagger` (34: thrown back into the chair, the head wabbling violently and then stopping dead), `speak` (a loop with no face in it: the
scarf at the throat and the gown's breast shivering as loud as the voice, a stiff nod; `model.still`), `phase` (120: the head wabbles
violently, as at the narrator's fear, then stops dead, squared on the investigator, the shiver risen), `arrive` (its act: nothing moves as
the camera finds it; as it talks its head nods once, stiffly, and holds; played by its scene since 2026-12-23, when the lens is on its face), `death` (90: the buzz stops; the gown sags empty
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

Generated (2026-12-14): each body took its first try, kept; no second generation of either. The first body's task is
`01a272e7-6bcd-7001-8b8f-092f75debb07` (the second's, of 2026-12-19, stands under "Rework"). Both brought in unrigged, turned to face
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

The second body of 2026-12-14 (the thing in the chair wearing the first body's face and hands) is gone: since rework 3 the second
body is the Mi-Go, whole (below, "Rework", with its pictures).

## What I could not judge

- How the face reads at its fighting distance (five or six pixels) against its sprite's; whether three pale marks in a dark corner read
  as the tale's "white blur" or as nothing, until it is in the game.
- Whether a head that turns within its arc while the chair holds its post's yaw reads as fair when the investigator stands to its side
  (decided 5: its back to the wall, so no one gets behind it), until played.
- (The second body's graft, asked here on 2026-12-14, is gone with that body: rework 3, below.)

## Rework (2026-12-19, rework 3)

The third boss of the rework programme. The author asked for one thing: "he should completely transform into the monster that the
references show and start flying". So the man in Akeley's chair is now his first phase only; under half his health the thing in the
gown becomes the Mi-Go of the pictures, whole (nothing of the man is left on it), and from then on it flies. His first body's blows,
numbers, lines, parts and tale words stand as they were. What "Decided (2026-12-14, Phase 12)" 6 and 11 ruled of the second body (a
thing in the chair wearing the first body's face and hands, seen by a failing mind) is replaced by this section; docs/DECISIONS.md,
"The Whisperer becomes the Mi-Go and flies", gives the reasons.

**The references** (docs/CREATURE_MODELS.md §6: only pictures that clearly show it, kept in the scratchpad, never committed). 63
pictures were gathered from DeviantArt (its search feed for "mi-go lovecraft") and ArtStation (its search for "mi-go"); Wikimedia
Commons refused the search. 21 by 21 artists were kept, each showing the whole creature clearly: ja0 (JaoSergio), novablast,
Cloister, Xiven, AranzazuFernandez, Jazon19, Hastur058, mikaelquites, TheCoroner1991, Crowsrock, davidelmarescotti, ProdigyDuck,
ArtaxerxesArt, kastaart, kuznetsovmaxim (a sculpt), Halycon450, graeyerb, tytantroll (a sculpt), KingsOfEvilArt, EderNogueira and
Mark9malak. Set aside: game cards with frames and type over the figure (Vorosh-CR, ArtofSidHenderson), posters with lettering
(emaloshenkov, allentotingski), specks and silhouettes (jakubfajtanowski, TikiFreaky, joaquin_200021, ElOrOre), faint sketches,
and pictures of something else (chenstarry35, skincube, profdyer, Superbombad).

**The synthesis.** What most of the 21 share, and the tale gives ("pinkish things about five feet long; with crustaceous bodies
bearing vast pairs of dorsal fins or membraneous wings and several sets of articulated limbs, and with a sort of convoluted ellipsoid,
covered with multitudes of very short antennae, where a head would ordinarily be"):

| Feature | In the pictures | Taken |
| --- | --- | --- |
| the head | no face: an eyeless ellipsoid, a ball of short antennae in about half, a brain-like knot of fleshy rings in the rest | a swollen, convoluted ellipsoid of fleshy rings, covered with short feelers, three ropes of them hanging before the thorax; no eyes, no mouth |
| the body | a pink to crimson crustacean: an armoured, segmented thorax and an abdomen tapering to a point | a broad plated thorax with fungoid ridges and pores, a ringed abdomen in four down to a blunt spike |
| the limbs | several pairs, jointed like a crab's or an insect's, the front pair with nippers; in flight they dangle | three pairs, each ending in a nipper: the great front pair ("a pair of saw-toothed nippers"), a middle pair three quarters their size and a hind pair somewhat over half |
| the wings | two great bat-like membranes from the middle of the back, an arm and finger ribs | two, an arm and three ribs each, the membranes ragged; half again as wide as Tripo made them |
| the colour | dull pink, rose and crimson, often mottled; the wings darker | dull pink and light red mottled with mauve and fungus grey, the membranes a dusky rose; no light of its own |
| its carriage | hovering upright or stooped, limbs hanging, the abdomen curled under | flown upright and low, limbs hanging, the abdomen curled; it climbs only to stoop |

The game's standard `mi_go` keeps its own body; this is the Whisperer's alone, 2.1 m tall.

**The body** (Tripo AI, one generation accepted at its first take; task `01a2907d-daa7-7af1-9f50-e868ec95647f`, idempotency key
`s18-whisperer_eldritch-a-20261219`, model `01a2907e-d1de-75d9-90a4-18af65aea32e`, export key `s18-whisperer_eldritch-a-export-glb`;
text to model, the hd family, `v3.5-20261108`, textured, 150,000 faces asked). The prompt, exactly:

> A Mi-Go, one of the Fungi from Yuggoth of H. P. Lovecraft's "The Whisperer in Darkness": a monstrous pinkish crustacean-fungoid alien about seven feet long, whole body, hovering upright in the air, seen from the front, symmetric. Where a head would be there is no face at all: a large convoluted ellipsoid like a swollen brain, built of pyramided fleshy rings and knots of thick ropy stuff, covered all over with multitudes of very short antennae and feelers; no eyes, no mouth. A crustaceous segmented body: a broad armoured thorax of overlapping plates mottled with soft fungoid ridges and pores, and a long ringed abdomen tapering down to a blunt tail. Four pairs of long jointed crab-like limbs held wide apart from the body and from each other, spread to the sides and hanging: the front pair large, each ending in a pad with a pair of saw-toothed nippers like a lobster's claw, the others ending in hooked claws. From the middle of the back two vast bat-like membranous wings spread wide open to the sides, each with a bony arm and four long finger ribs and a thin ragged membrane. Colour: dull pink and light red, mottled with mauve and pale fungus greys, the wing membranes a darker dusky rose. Grim realistic alien horror, terrifying, a boss monster, not cartoon, not cute.

Its negative prompt: "eyes, face, mouth, teeth, jaws, human, humanoid, skull, insect compound eyes, mandibles, beak, beard of tentacles,
squid, octopus, cartoon, cute, toy, bright lobster red, butterfly wings, feathered wings, dragon, dragon head, horns, clothing, robe,
chair, weapon, cylinder, jar, base, pedestal, ground plane, rock".

Tripo gave the head, thorax, abdomen and wings as asked but one pair of limbs only. By hand (`whisperer_eldritch_body.py`): the body
grown to 2.1 m; the wings drawn out to half again their span; the one pair of limbs copied twice down the body, each copy smaller
(0.74 and 0.58 of the first) and turned further back (38 and 72 degrees), so the three pairs fan and are of one design and colour.
Its skeleton is its own, 45 bones (`whisperer_eldritch.py`): the thorax, the ellipsoid and three ropes of feelers of two bones each,
the abdomen in four, each wing an arm and three ribs, each limb three bones and its nipper's lesser finger. Every one of them is keyed
or swung: the feelers hang on chains, the ellipsoid and the abdomen follow the thorax's turns a little late, the ribs follow their arm.

**How the two bodies are joined** (the change must read as one continuous transformation). The two clips are written to one table
of beats (`whisperer_change.py`: 200 frames; strain from 6, the tear at 34, the head through the hood 36 to 48, the limbs at 58, 72
and 86, the wings 98 to 124, the rise 128 to 178, the cry at 184) and to one place (the seat).

- When the fight's second phase begins, the game gives the creature its second body at once (`eldritch: true` on the phase,
  `variantByPhase`) and holds it in a move of its own, `whisperer_unfold` (the phase's `opening`): 200 frames, in the first 150 of
  which no blow finds it. The first body is not taken away: it stays drawn in the chair (`model.husk`,
  `render/models/modelHusk.ts`), playing its own 200-frame `phase` clip from the same frame, and is held at that clip's end after,
  also after the death (it is the fight's remains).
- On those frames the first body's gown heaves and knots run under its breast and belly (the hands stay limp on the knees); it
  splits from the throat to the belly (`torn`); the split hood crumples about the neck of what comes up through it and the waxen
  face comes off and falls to the floor before the chair; the sleeves are flung up and the hands fall to the floor, one at each
  side; the knees are forced apart; then the gown is dragged up and sags empty into the seat (`empty`), the scarf with it (`slack`)
  and the hood into its folds.
- On the same frames the Mi-Go's clip begins as nothing, sunk inside the man's trunk (every bone swollen from nought, its wings put
  away by the `stowed` morph); the thorax swells where the gown heaves; the ellipsoid comes up through the hood as it splits; the three
  pairs of limbs burst out one after another and are held splayed, then let down together; it rears up in the seat until its wings'
  roots clear the chair's back; the wings are drawn up shut and snap open; the abdomen uncurls last as it lifts off, and it comes
  forward 1.8 m out of the chair on the wing and gives its buzzing cry.
- The face and the two hands that fall are loose copies of the first body's own (`whisperer_shed.py`: 480 triangles of its 14,000,
  kept shrunk inside the body until they are shed), so nothing of its one skin is dragged out into a web.
- A fight given up puts the man back in his chair (the creature takes its first body and its post again); taken up again under half
  his health, the change plays again.

**Flight and reach.** The Mi-Go is mobile (the man is not), flies at 3.2 m a second and is drawn 0.4 m off the ground: the spike of
its abdomen at knee height, its hanging limbs and thorax within a blade's reach, its wings' wrists up to 0.7 m over its capsule
(`over`). It never goes out of reach but in the stoop, where it climbs for under a second and comes down on the investigator. Each of
its blows comes down to where the investigator stands (hit heights 0.5 to 0.9 m).

**Its blows** (`data/bossMovesMiddle.ts`; the chair's needle, lens machine, cylinders and odour need the chair and its table and are
the first phase's alone):

| Blow | What it does | Told by |
| --- | --- | --- |
| `whisperer_buzz` (kept) | the buzzing voice that holds the mind | it rears with wings and limbs spread and thrusts the ellipsoid forward |
| `whisperer_shear` | one great nipper swung low across the investigator | the right nipper cocked wide and high, gaping |
| `whisperer_seize` | both great nippers shut on the investigator: a grab no guard holds | it rears with both nippers spread high and wide |
| `whisperer_stoop` | it falls on the investigator from above, nippers first | it climbs on three hard wingbeats, limbs gathered, and hangs a breath with its wings half shut |
| `summon` (kept) | calls its kind (`mi_go`) | as before |

**Sounds** (docs/PHASE_CHANGES.md 4; made with ElevenLabs sound effects, `public/audio/CREDITS.md`), marked on `whisperer_unfold`:
the gown straining (frame 6), the gown and the waxen face torn (34), the limbs cracking out (58), the wings' membranes snapping taut
(121) and filling with one beat of air (124), the buzzing cry (184). **Blood**: pale, out of the thorax, the head, each limb's root,
each wing's arm and the abdomen as each comes through, and out of the gown's chest, hood, sleeves and lap.

**The build** (2026-12-20; both bodies pass the build's gates and `npm run check`):

| | The man in the chair (`whisperer`) | The Mi-Go (`whisperer_eldritch`) |
| --- | --- | --- |
| nearest level | 14,000 triangles, 11,670 vertices | 14,000 triangles, 12,165 vertices |
| the two further levels | 6,800 and 3,000 triangles | 6,800 and 3,000 triangles |
| bones, clips | 48 bones; 20 clips, 1,897 frames, no warnings | 45 bones; 14 clips, 1,084 frames, no warnings |
| page | 199 texels to the metre, 33% used, the worst pull 1.52 | 192 texels to the metre, 42% used, the worst pull 1.43 |
| file | 1,904,326 bytes | 1,948,112 bytes |
| self-hit pass | every clip clear (the deepest in the change: the right hand 4.3 cm into the lap on two frames, a brief touch) | every clip clear |
| said, not held | its loose face and hands, kept inside it until shed; its death (as before) | its three ropes of feelers against the thorax |
| hurt shape | 41 capsules, 14 clips, 13,265 bytes | 44 capsules, 10 clips, 68,946 bytes |

The first body was made again whole (`--redo all`), since its parts changed (the loose face and hands). What its gate found and what
was done is in docs/DECISIONS.md: its right hand's rest lifted 1.2 cm, and its `phase` clip fitted (the knots under the gown kept to
its middle, the hands held on the knees, the tear ended at the belly, the split hood crumpled about the thing's neck, the scarf
sagging with the gown). The author ruled while this was done that a change of phase need not hold the self-hit gate (2026-12-20); the
clip had been brought clear by then and stays so.

**Pictures** (the running game, `?spawn=whisperer`, fought under half his health; frames counted from the change):

![the change at frames 30, 36, 48, 60 and 90, 116, 124, 150: the gown strains, the ellipsoid comes up through the hood, the nippers and the lesser limbs burst out, the wings open over the chair, it lifts off and leaves the gown in the seat](whisperer_change.png)
![the Mi-Go alone from four sides and two quarters by moon, beside its sprite](whisperer_eldritch_turn_moon.png)
![the same by the investigator's lantern](whisperer_eldritch_turn_lantern.png)

**Look passes**: (1) the first photographs of the change were dark from frame 90: the second phase's `darkness` fell at once; it now
waits until the change is seen (`systems/reality.ts` `hooksOf`). (2) The Mi-Go's second build failed its gate where both great
nippers crossed in the seize and the stoop and where the middle and hind limbs let down through the great ones in the unfold; the
seize's gap and the stoop's gathered pose were opened and the three pairs are now held splayed and let down together. (3) With both
bodies final the change reads as one thing: nothing of the Mi-Go shows before the tear; from frame 36 its head stands where the
man's was; the gown, the scarf, the hood, the bandaged feet, the face and the hands stay at the chair after it has flown.

**What I could not judge** (it wants the author's eye, in play):

- Whether the change is "smooth but visceral" at the game's speed and from where a player stands, with its sounds (I heard none of
  them: each was made, trimmed and measured, never listened to).
- Whether the waxen face and the hands read as they fall (480 triangles, small at the fighting distance), and whether the pale blood
  is enough gore for it.
- The Mi-Go's fight: its numbers are first guesses (speed 3.2, hover 0.4 m, its four blows' frames and reach), fitted to no balance
  band; whether a low hover reads as flight, and whether the stoop's climb is fair.
- Whether the Mi-Go should ever again be seen by a failing mind before the change (it no longer is).

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`whisperer`, 2048 px a side), on one sheet of 3548 × 2272: 632 texels
to the metre where the baked page had 207. The few triangles that no cut could put right, 2 % of its surface, wear a picture sampled anew from the original's
own colours (`whisperer_laid.jpg`). Cut along the picture's islands, its three levels have 22,357 / 10,036 / 4,614 triangles (they had 14,000 / 6,800 /
3,000); shape, bones, clips and hurt shapes are as they were. The file is 4,493 kB (was 1,904). What no generator made of it, 20 % of its surface, is painted
by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/whisperer.py`): “the white blur of a man's face and hands”; “damnably abnormal and corpselike”; the narrator hopes they were wax (The
Whisperer in Darkness). They came a healthy man's, ruddy: pale as wax now, every crease as deep as it was; the grizzled beard, the vivid yellow scarf, the
gown and the chair as they came.

`whisperer_eldritch` (its eldritch form) wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`whisperer_eldritch`, 2048 px a
side), on one sheet of 2048 × 2240: 580 texels to the metre where the baked page had 205. The few triangles that no cut could put right, 3 % of its surface,
wear a picture sampled anew from the original's own colours (`whisperer_eldritch_laid.jpg`). Cut along the picture's islands, its three levels have 23,561 /
10,928 / 4,984 triangles (they had 14,000 / 6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,852 kB (was 1,948).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

On him the painter's work is the table alone and what stands on it, which the repository's code made. Each piece wears the matter of what is most like it among
the other creatures' originals: the lens machine the riveted iron and the lens of the Yithians' weapon, the speech machine a viol's belly and the glass bulbs of
Nyarlathotep's instrument, the disc the face of Zkauba's clock, the cylinder the metal of Hastur's clasp, the table the boards of Zann's shutters, stained dark.
Those colours are their own and are not brought to the chair's (`MATCHED` in `whisperer_wear.py`). What the painter still has to say of the man (a brown gown, a dusty
scarf, the clamps at the face's edge and at the wrists) is laid nowhere now. His right eye had come torn into squares and is his left one, turned over. The Mi-Go's picture is as it was made.
