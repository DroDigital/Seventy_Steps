# 88. Yithian Archivist

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `yithian_archivist` · ally · `ally` · built (Phase 21d, 2026-12-24) and drawn as his model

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

**Blood.** Both Yithians bled `pale` (`gore.ts`). The tale: “Their blood was a sort of deep-greenish ichor of great
thickness.” I proposed `ichor` for the two together, decision 8; since 2026-12-24 both bleed a green of their own (`green`).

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

(As it was on paper. What was built stands under “Built”, and what he wears now in the last section.)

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

## Built (Phase 21d, 2026-12-24; his page and his triangles overtaken by the last section)

Drawn under `?models` and `?spawn=yithian_archivist`: 13,323 / 6,082 / 2,556 triangles, one 512 px page, 91 bones, 18 clips, 2.1 MB (the Yithian’s 1.8). The skeleton, weights and clips are this
repository’s (`tools/creatures/creatures/yithian_archivist*.py`, `archivist_*.py`).

- **One race.** The author’s new Yithian was in the trunk by the time he was begun (PR #481), so his cone, four members, claws, globe, feelers, flowers
  and trumpets are its own pieces, laid by its own code and read from it: no file of the Yithian’s is changed. He has its budget and its page for the same
  reason, over the paper’s 5,000 triangles and 256 px: beside it he would have looked the poorer copy.
- **What is his.** No weapon. Three brown satchels hang from the top of the cone on two crossed straps, a cased book standing up out of each side one; a
  fourth book, in its grey case graven with figures, is in his right nipper; a pen is held in two of his feelers; and in the front satchel is the machine,
  “a queer mixture of rods, wheels, and mirrors”, its round convex mirror as tall as the bag.
- **Pieces already made.** The account’s Tripo credits had run out, so nothing was generated for him, and nothing was modelled in code either. Each is cut
  from a Tripo piece made for another creature and re-dressed: the satchel and its strap from Simon Orne’s, the case from the Yekubian’s box drawn flat,
  the mirror and the two wheels from Hastur’s clasp, the rods and the pen from the Man-Lizard’s tube. A satchel and a case of his own can still be made.
- **The page.** His hide, globe and organs are the Yithian’s page, laid by its own painter, so that the race stays one. What he carries wears Tripo’s own
  textures with every highlight: the bags one brown, the case let to a rustless grey with its figures drawn on it, the machine old bronze.
- **How he moves.** His members are half drawn in. At rest he reads what the case says, the pen writes in the air, a flap is lifted and let down, the free
  nipper clicks a remark, and the globe goes to whatever stirred. He glides with the bags swinging late. Struck, he takes the case in out of the way before
  himself; and he steps aside bowed over it, where the Yithian draws in like a snail.
- **His end.** He is shot upright; then the case is put on the ground, flat, before anything of him gives. The free limb falls, the trumpets after it, the
  cone empties into its folds, and last the globe comes down beside the case.

What is not as the paper had it: the Yithian’s budget and page, and 91 bones; each arm strikes in from its own side in the remark of three (on paper the two
arcs were the other way about, and each limb would have had to cross him first); and he picks his blows only from where they come to, at the size he is: 0–1.9
for the nip and the case, 0–2 for the remark, 1.2–2.5 for the reach, and the glint from 2.4.

## Proof pictures (photographed in the running game)

- [yithian_archivist_turn.png](yithian_archivist_turn.png): his four sides by moon and by lantern, and beside his sprite
- [yithian_archivist_clips.png](yithian_archivist_clips.png): reading, writing, going, struck, reeling, dying; and beside the Yithian
- [yithian_archivist_blows.png](yithian_archivist_blows.png): the seven blows at the frames they strike

## Its weight and its sounds (2026-12-24)

Of its 7 blows (each phase's taken apart), 2 were quicker than a body of 3.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `archive_nip`
lands on frame 29 (was 22), `archive_clack` lands on frame 29 (was 24).

Heard: the Yithian's claws and its gliding base, softer: it is the one that helps.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`yithian_cone`, `yithian_head2_768` (768 px), `simon_orne_1920`
(1920 px), `yithian_case_512` (512 px), `yithian_mirror_320` (320 px), `yithian_wheel_192` (192 px), `eryx_tube_192` (192 px), `yithian_pen_192` (192 px),
`yithian_limb3_960` (960 px); 2048 px a side where nothing else is said), on one sheet of 3328 × 4008: 444 texels to the metre where the baked page had 86.
The pieces laid on it many times, and the triangles that no cut could put right, 43 % of its surface, wear a picture sampled anew from the originals' own
colours (`yithian_archivist_laid.jpg`). Cut along the pictures' islands, its three levels have 41,898 / 17,296 / 7,847 triangles (they had 13,323 / 6,082 /
2,556); shape, bones, clips and hurt shapes are as they were. The file is 5,449 kB (was 2,074). Put right on the generator's own picture, at its full size and
no further than this (`tools/creatures/mends/yithian.py`, `tools/creatures/mends/simon_orne.py`, `tools/creatures/mends/yithian_archivist.py`): “enormous,
iridescent cones”, “the scaly, rugose, iridescent bulk” (The Shadow Out of Time). It came pale and grey on one side and dark and blue on the other: one
creature all round now, the blue shared out, and the petrol, the violet and the brass of its own folds on every side of it. The generator closed the one eye
of him upon a pink blank and left the other a smear of four pale blots. He that was “Simon Orne” in Salem and has not aged since (The Case of Charles Dexter
Ward) looks at whom he meets: under the lids that are there each eye has its white, a cold grey iris and a light in it. He is to have a "pale white face, cold
and composed" (docs/creature_models/simon_orne.md), and it came the pink of a man in health, his hands a raw red: the pink is taken most of the way out of
face, neck and hands, and no wrinkle, shade or gleam of them with it. “of a strange, extremely light rustless metal of greyish hue, decorated with
mathematical designs” (The Shadow Out of Time): the box came nearly white and plain. A grey now, and the figures cut in its two broad sides. “queer mixture of
rods, wheels, and mirrors”, the “central mirror ... circular and convex”: a glass in the clasp's round, the clasp its frame. A convex glass draws the whole of
what is before it together: the ground low and dark, a bright line where the sky begins, and the sky. And its “wheels”: the clasp without the Yellow Sign,
which is none of Yith's, and of old bronze where that was a black stone. “Sometimes writing diligently with a penlike rod gripped in the greenish
head-tentacles”: the tube came the brown of old bronze, and was lost among them. The pale metal of his books' cases, its wear and its gleams left on it. “four
flexible, cylindrical members, each a foot thick, and of a ridgy substance like the cones themselves”: the cone's sheen along their ridges, fainter. “enormous
claws or nippers”: black horn as it came, the light on its ridges and along its edges a little stronger. “eight greenish antennae or tentacles”: its rot
holes, black, healed over.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

His hide, his globe and his organs wear the same pictures as the Yithian's ([yithian.md](yithian.md)), so the race is still one: a mend of its cone, limb, claw
or feeler is a mend of his. Of Simon Orne's picture he wears the satchel and its strap, and nothing of the eyes told of above. The glass of his machine, its
two wheels, his cases and his pen each wear a copy of another creature's picture made for him (`COPIES` in `tools/creatures/mends/yithian_archivist.py`), so
that what is done to Hastur's clasp, the Yekubian's box or the Man-Lizard's tube is not done to them, nor the other way about: there is no Yellow Sign on him.
His painter (`yithian_archivist_paint.py`) lays one mark over all this, a small light in the upper part of the convex glass.

Seen and left: two or three small flakes of the rim lie on the glass, which is its triangles and not its colour; seen from ahead the pen is mostly behind the
end of the feeler that holds it.
