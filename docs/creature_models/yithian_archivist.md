# 88. Yithian Archivist

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `yithian_archivist` · ally · `ally` · design for review

[The Shadow out of Time](https://www.hplovecraft.com/writings/texts/fiction/sot.aspx) describes the body in full; it is
quoted on the [Yithian’s sheet](yithian.md) and is the same here: “enormous iridescent cones, about ten feet high and
ten feet wide at the base”, four members at the top, a head like “an irregular yellowish globe”.

**He waits for the new Yithian.** The author, 2026-12-24: “I will remodel the yithian soon because it looks crude right
now”. They are one race, so this sheet settles only what is the archivist’s own: his work, his bags, his bearing and his
blows. His hide, head, claws and proportions are to be read again from the new model before anything of his is
generated.

What is this one’s is the library. “These objects moved intelligently around the great rooms, getting books from the
shelves and taking them to the great tables, or vice versa, and sometimes writing diligently with a penlike rod gripped
in the greenish head-tentacles. The huge nippers were used in carrying books and in conversation”, “a kind of clicking
and scraping”. They “had no clothing, but wore satchels or knapsacks suspended from the top of the conical trunk”. The
books “opened from the top, and were kept in individual cases of a strange, extremely light rustless metal of greyish
hue, decorated with mathematical designs”.

The book’s other machine is a scholar’s too, the one that sends the visitor home: “a queer mixture of rods, wheels, and
mirrors, though only about two feet tall, one foot wide, and one foot thick. The central mirror was circular and
convex.”

| The tale says | The sprite says | The model does |
|---|---|---|
| A cone, four members, a three-eyed globe | The same, pale, the globe yellow, two pincers, red trumpets | Keep. It is one race with the Yithian. |
| “Satchels or knapsacks” hung from the top | Brown bags on straps | **Keep them, full.** Three, on two crossed straps, books’ corners showing. |
| Books in cases of grey rustless metal | — | **A book case in `clawR`**, a foot and a half long, graven with figures. |
| “A penlike rod” in the head-tentacles | — | Two of the eight tentacles hold the rod, and it writes in the air when he listens. |
| “Camera-like weapons” are the army’s | — | **No weapon.** The mirror-machine sits in the front satchel. |

## Body and motion

**H / R / aim** 3.230 / 0.884 / 1.938 m. 700 HP, 90 poise, damage 24, speed 2.6 m/s, silent today. The skeleton will
follow the new Yithian’s plan (today’s has 68 bones), written again under his own name, with three more for the satchels
and two for the machine. No file of the Yithian’s is changed from here, neither today’s nor the new one’s.

He is slow, exact and curious. At rest the globe goes to whatever moved, one eye at a time; the nippers click a remark;
the rod writes. He glides, and the satchels swing late. The tale’s members are “sometimes contracted almost to nothing,
and sometimes extended to any distance up to about ten feet”: he carries his half drawn in, and puts one out at full
length only to take something down. Struck, he shields the case and not himself. He dies as they do, the cone sinking
into its own folds; the case is set down first.

Field note: it holds. The tale names no archivist, only such work.

**Blood.** Both Yithians bleed `pale` (`gore.ts`). The tale: “Their blood was a sort of deep-greenish ichor of great
thickness.” I propose `ichor` for the two together, decision 8.

## What he must not be taken for

**The Yithian** (`yithian`) stands in the same Archives and is an enemy, and here the likeness is the race’s and cannot
go. What tells them apart at twenty metres must hold whatever the new Yithian looks like: the bags, a grey case in the
claw and no weapon (today’s Yithian holds a copper lens), and the members low and half drawn in. Look at the two side by
side again when it is made. Its `yith_bolt` and his bolt share the shot form `helix` today: his becomes a glint from a
mirror. No blow of his has the shape of its nip, its clamp, its arc or its probe.

## Proposed §10 attacks

He keeps his bolt and his sweep. An archivist does not go looking for a fight; he puts things back where they belong.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `archive_nip` · sweep | 22/6/22 | 0.85 | `clawL` comes across, shut, and raps. A click. |
| `archive_case` · slam | 42/5/36 | 1.20 | The `case` is lifted as high as the stalk goes and brought down flat. A thin metal clap, much too light for its size. |
| `archive_clack` · combo | 24/6/8 | 0.50 | `clawL` snaps on one side… |
| `archive_clack_2` · combo_2 | 18/6/10 | 0.50 | …the `case` swats from the other… |
| `archive_clack_3` · combo_3 | 40/6/38 | 1.05 | …and both come down together, a sentence with a full stop. |
| `archive_reach` · tentacle_burst | 36/8/32 | 1.10 | He puts out all ten feet of `clawL` in a straight line, as to a high shelf, past a blade’s length. |
| `archive_thought` · projectile | 48/1/38 | 0.90 | The front satchel falls open, wheels turn, and the convex `mirror` throws one hard round glint. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `archive_nip` | 0–2.3 | 1.30 | 0.40 | 0.45 | −60° to 30° | — |
| `archive_case` | 0–2.2 | 1.15 | 0.60 | 0.35 | 0° to 0° | — |
| `archive_clack` | 0–2.3 | 1.25 | 0.40 | 0.40 | 50° to −20° | 0.30 |
| `archive_clack_2` | link | 1.25 | 0.40 | 0.40 | −50° to 20° | 0.30 |
| `archive_clack_3` | link | 1.30 | 0.55 | 0.60 | 0° to 0° | 0.40 |
| `archive_reach` | 1.2–3 | 1.95 | 0.35 | 0.50 | 0° to 0° | — |

The data’s own reach; the game scales it by `k`. `archive_thought` picks 2.6–18, 10 m/s, radius 0.3. `k` is 1.700.

## Invented, fitting

That an archivist carries the mirror-machine, and that its light can hurt. In the tale it is built on earth by the one
they had taken, and it works on minds. The number of the satchels. The case as a thing to hit with.

## Page and paint

Standard budget: 5,000 / 2,500 / 1,150 triangles, one 256 px page. Pale horn and grey-green, ridged, with a slow
iridescence painted in the ridges, rose to blue; the globe dull yellow with three black eyes; trumpets red; bags dark
brown; the case the one clean flat thing on him. The colours of the race follow the new Yithian. Two Tripo parts of his
own: a satchel (laid three times) and the case. Cone, claws and head come from the new Yithian’s own sources, read and
never changed, so that the race is one.

The prompt below is for the case that his cone has to be generated apart after all.

Draft Tripo prompt for the archivist’s trunk

> One tall broad ridged organic cone, wide at the base with a rubbery fringe, tapering to a blunt top, scaly
> semi-elastic hide in horizontal folds, pale grey-green and horn with a faint iridescence, two worn leather straps
> crossing it from the top with three full leather satchels hanging on them. No arms, no head, no face, no legs, no
> machine, no base.
