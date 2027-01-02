# 78. The Ancient Ones

[Phase 20 attack review](../CREATURE_REVIEWS.md#78-the-ancient-ones) · `ancient_ones` · horror · built (Phase 20c, 2026-12-24)

[Through the Gates of the Silver Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx) describes them
closely. Beyond the First Gate stands “a curved line of gigantic hieroglyphed pedestals more hexagonal than otherwise
and surmounted by cloaked, ill-defined Shapes”. “As they sat more erect, their outlines became more like those of men,
though Carter knew that they could not be men. Upon their cloaked heads there now seemed to rest tall, uncertainly
coloured mitres”, “while grasped in certain folds of their swathings were long sceptres whose carven heads bodied forth
a grotesque and archaic mystery”. They greet him “with a gesture of those oddly carven sceptres”. Then their Companion,
’Umr at-Tawil, takes up his sphere, and they “commenced a slight, curious swaying”; they “chanted and nodded”; they
sleep, “the now drooping and motionless heads”, to open the Ultimate Gate for him.

They do him no harm. One pedestal “was vacant”, and it is his to sit on. Carter wonders at those who “had babbled of the
malignant Ancient Ones, as if They could pause from their everlasting dreams to wreak a wrath upon mankind”: as well
might a mammoth stop “to visit frantic vengeance on an angleworm”. **So this horror is not angry, and must never look
it.** It is at a rite. The rite goes on, and whoever is standing in it is struck by it.

| The tale says | The sprite says | The model does |
|---|---|---|
| “gigantic hieroglyphed pedestals more hexagonal than otherwise” | None: it stands on the floor. Frames 2451, 2468, 2462, 2458, 2459, 2460. | **The pedestal is part of the body.** Six-sided, not quite evenly, cut with signs all round. It is what stands, and what is struck. |
| “they sat” | It stands | It sits, and its knees are not where knees are. |
| “cloaked, ill-defined Shapes”, “swathings” | A pale hooded robe | Keep the pale cloth. It falls over the pedestal’s rim and hides where one ends. |
| “more like those of men … they could not be men” | A man in a hood | From the front nearly a man. From the side the folds go on too long. |
| “tall, uncertainly coloured mitres” | None | **A tall mitre**, its colour never the same from two sides. |
| “long sceptres”, “oddly carven” | Dark empty hands | **A long sceptre held in a fold**, no hand seen. Its head is carved, and it is a different thing from each side. |
| No face, no eyes named | An empty hood | Keep: the hood is empty, and a cloth hangs in it. |

## Body, contact and motion

**H / R / aim** 2.880 / 0.640 / 1.728 m, `k` 1.516 (√k 1.231). 5,750 HP, 1,000 poise, damage 86 (88 proposed), speed 0,
aura 6, sanity damage 14. Gore `none`. About 70 bones: a spine of six, a head and a mitre, the sceptre and the fold that
holds it, sixteen chains in the cloth.

2.88 m from the floor to the mitre’s point: 0.7 m of stone, 1.5 m of Shape, 0.7 m of mitre. The tale’s pedestals are
gigantic, and so are the nine that stand behind it in the arena; this one has come down to be met. It does not leave its
stone and it never stands up. All it does is sway, nod, and lower a sceptre. Connect `sceptre_head`, `sceptre`, `mitre`,
`hood` and `pedestal` to the blows in §78.

- **The nine behind it keep time with it.** `ancients.ts` has eight mitred Shapes and a bare ninth pedestal on an odd
  curve. They sway when it sways, all in “the same inexplicable rhythm”, and their sceptres come up when its does.
- **It is also who ’Umr at-Tawil calls** (`umr_at_tawil`, up to two from 60%). One file must serve: it arrives there on
  its own pedestal, out of the floor. His sheet (§75) gives him no staff because the sceptres are theirs.
- **Reachable all round**: the stone fills most of the 0.64 m and the cloth comes to within a hand of the floor.
- Its cane marks are dust and a grey light, never blood.

**How it is heard:** the choral and the chant stay; so does the whisper when it is struck. New: stone on stone, very
low, when it turns, and the small sound of a great deal of cloth.

Current note: “The Ancient Ones wait beyond the last gate, at the end of the dream: those who give the key the right to
be turned.” It is not the last gate, and it is not their right. New note: “The Ancient Ones, cloaked and mitred on their
pedestals beyond the First Gate. They nod and sway, and what they dream opens the way to the Ultimate one. One pedestal
is empty.”

## Shots and phases

- `cutscenesDeep.ts` keeps its 3.4 / 2.8 / 2.4 s and its captions. Pedestals in a mist of no colour, and nothing on them
  but cloth (“nothing comes through it”). The bell at 0.7. One heap of cloth sits up straighter, and has a mitre. At 3.6
  “What waits on the far side has always waited.” The sceptre dips once, a greeting. Named at 5.9.
- **At 50% it goes to sleep** (`time_skip`). Through the first half it has swayed, with a light round its head that has
  no name, one of the tale’s “nimbuses”. Now the swaying slows and stops, the light round the head “faded away”, and the
  Shape “slumped curiously” until the mitre’s point hangs over its knees. The eight behind do the same, one after
  another, round the curve. Only the sphere before the ninth pedestal is still lit, and beats. The fight does not stop.
  What it dreams strikes now, and it never lifts its head again. Two seconds; no blood.
- **The fall** (`bossDeathsDeep.ts`) stays: the rocking stops, the sceptres go out, and they sink into their pedestals.
  The cloth is left lying over the stone, and the mitre on it. Keep the epitaph.

## Invented, fitting

That it fights is the game’s. The pedestal’s size, the cloth in the hood, and the mitre’s changing colour as a thing one
can catch it at are ours. The rest is in the tale. ’Umr at-Tawil is not one of these: he is their guide and has his own
sheet.

## Page and paint

It wears the pictures its pieces were generated with; they and the triangles are in the last section. Cloth the sprite’s
bone-pale, grey in its folds; stone darker, green-black, its signs worn and none of them in any script; the mitre in colours
that meet along no line, and that change by the angle of sight in the shader. No gold, no jewels, no face.

## Reference synthesis (2026-12-23)

**Fewer than ten artists show them.** Some thirty queries on two sites (577 different results) found two pictures of the
Companions on their pedestals, and eight more artists’ pictures of the same scene or of ’Umr at-Tawil, who is veiled as
they are. The last three rows show other subjects, and are here for a pose.

| artist | picture | what it shows |
|---|---|---|
| Theoctistus | [Through the Gates of the Silver Key](https://www.deviantart.com/theoctistus/art/Through-the-Gates-of-the-Silver-Key-689048646) | **them**: robed Companions on round-topped pedestals in a ring, light going from one to the next |
| ClaudioBergamin | [H.P. Lovecraft’s Silver Key](https://www.deviantart.com/claudiobergamin/art/H.P.-Lovecraft%27s-Silver-Key-334969114) | **them**: a curve of carved pillars lit from below, each with a shape on it, and one great shade over them |
| YoteMan | [Through the Gates](https://www.deviantart.com/yoteman/art/Through-the-Gates-142258698) | a cowled giant behind a carved door |
| Han Bao | [Through the Gates of Silver Key](https://www.artstation.com/artwork/lxGgna) | Carter and one robed figure coming apart in light, under globes |
| SunnyClockwork | [Through the Gates of the Silver Key](https://www.deviantart.com/sunnyclockwork/art/Through-the-Gates-of-the-Silver-Key-438376791) | the way through, cut in black and white |
| Akira-Devilman666 | [Through the Gates of the Silver Key part 3](https://www.deviantart.com/akira-devilman666/art/Through-the-Gates-of-the-Silver-Key-part-3-851786081) | knobbed staves standing in a curve about a light |
| KingsOfEvilArt | [Yog-Sothoth, ’Umr at-Tawil](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Yog-Sothoth---%27Umr-at-Tawil-373369563) | cloth over everything, face and all; the folds do the frightening |
| Astanael | [Umr Al Tawil](https://www.deviantart.com/astanael/art/Umr-Al-Tawil---Avatar-of-Yog-Sothoth-708697735) | a robed figure in a ring of signs, no face in the hood |
| Joseph Diaz | [’UMR AT-TAWIL](https://www.artstation.com/artwork/XNl00) | a pale sheet with nobody in it |
| MalakiaLaGatta | [.Umr-At-Tawil.](https://www.deviantart.com/malakialagatta/art/.Umr-At-Tawil.-523090834) | pale cloth, a disc behind the head for a nimbus |
| Sergio Mercado Gil | [Faceless: Priest](https://www.artstation.com/artwork/kb32K) | another subject: a faceless priest in a tall forked mitre |
| Gavin Popken | [Shrouded King](https://www.artstation.com/artwork/OoaQRv) | another subject: a shrouded figure slumped on a seat between two tall pillars. This is the sleep at 50% |
| Mark Ichim | [The Silent Watcher](https://www.artstation.com/artwork/lG9O5z) | another subject: a hooded statue with a staff on a stepped plinth; how it reads as pixels |

**What they share, read against the tale:**

- **Stone and Shape are one outline** (Theoctistus, ClaudioBergamin, Gavin Popken). What is on the pedestal could be
  carved out of it.
- **Cloth with nothing in it** (KingsOfEvilArt, Joseph Diaz, Astanael).
- **There are always more of them behind** (Theoctistus, ClaudioBergamin). The arena has them.
- YoteMan fills the hood with eyes. The tale has none; left out.
- **What makes it frightening.** It nods at you, politely, as at someone expected.

Draft Tripo prompt for the Ancient Ones (nothing was generated until the author had decided)

> A tall cloaked seated figure on top of a low six-sided stone pedestal, figure and stone as one object, seen whole from
> the front: the whole body swathed in long heavy pale grey-white cloth that falls in deep folds over the edge of the
> stone, no hands and no feet visible, a deep hood with only hanging cloth inside, and on the hood a very tall narrow
> pointed mitre. One fold of the cloth is raised at its right side, closed, as if gripping a staff that is not there.
> The pedestal is dark greenish-black stone, slightly irregular, all its sides cut with worn unknown signs. Still,
> ancient, not quite human in its proportions, realistic. No face, no eyes, no staff, no jewels, no gold, no wings, no
> steps.
>
> Parts: one long thin stone sceptre, its head an intricate carving that suggests a different creature from each side.

## Tripo

Six generations, all settled. Text to model, family `hd`, `v3.5-20261108`, textured, none rigged. Each prompt was sent exactly as it
stands here.

**`s20-ancient-body-a2-20261224`**, **kept, the cloth**. Of the whole seated Shape only its cloth is worn; the hood, the hem and the panel in the hood are cut out of it. Task `01a2a6d2-ffcb-7bfa-8e59-bff84bce8269`, model `01a2a6d4-bdf1-78a1-aa52-735700321f9d`, GLB export `01a2a6d4-fa01-75e7-9dc3-b2b8d622d4a3`.

> A tall seated Shape hidden completely under ONE HUGE HEAVY ANCIENT CLOTH, like a statue veiled under a sheet, sitting on top of a thick six-sided block of dark stone. Seen whole from the front. Nothing of whoever sits beneath is seen, only the cloth pushed up from below: the swell of a bowed head, broad sloping shoulders, and two knees too low and too wide apart. Over the head the cloth is folded forward into a deep wide cowl, and inside the cowl hangs a second flat cloth like a curtain with nobody behind it. The cloth is coarse, weathered, dark bone-grey, very heavy, and falls in many long deep folds over the knees and OVER THE EDGE OF THE STONE ON EVERY SIDE, down almost to the ground. At its right side ONE THICK FOLD OF THE CLOTH is raised forward and rolled round on itself into an empty upright loop. The stone is a squat thick hexagonal block of greenish-black rock, only a little wider than the Shape, cut with rows of worn unknown signs, its six corners showing between the hanging folds. Still, solemn, patient, not human. Realistic, dark fantasy.

Negative: hands, fingers, arms, sleeves, feet, shoes, toes, legs, face, eyes, nose, mouth, beard, skull, hat, pointed hat, pointed hood, cone, crown, mitre, helmet, horns, staff, sceptre, stick, sword, book, belt, buttons, stole, scarf, monk, priest, wizard, man, woman, cross, christian symbols, gold, jewels, embroidery, wings, throne, chair, armrests, steps, stairs, round pedestal, square pedestal, chains, rope, armour, glow, candles, flowers, white, red, blue, torn holes, cartoon, cute, toy, chibi, ghost

**`s20-ancient-body-a1-20261224`**, **kept, the stone**. Its cloth was a monk’s; its six-sided stone was the one that was asked for. Task `01a2a6ce-fb37-703d-9ae6-b4b0105ec8a5`, model `01a2a6d0-4286-7011-9a08-7afbc1138114`, GLB export `01a2a6d1-694c-7110-8c53-8c258818429f`.

> A tall ancient cloaked figure SEATED on top of a low six-sided stone pedestal, figure and stone as one object, seen whole from the front, symmetrical, calm, upright. The whole body is swathed in one long heavy pale bone-grey cloth that falls in many deep long folds from the shoulders over the lap and the knees and down over the edge of the stone, hiding most of it. No hands and no feet are visible. A deep hood, and inside the hood only another hanging cloth, like a veil with nobody behind it. On top of the hood stands ONE VERY TALL NARROW POINTED MITRE, as tall as half the seated body, stiff, plain, slightly bent. At the figure's right side one thick fold of the cloth is raised forward and closed in a loop, as if gripping a staff that is not there. The pedestal is a low thick hexagonal block of dark greenish-black stone, wider than the figure, slightly irregular, its six flat sides cut deep with rows of worn unknown signs. Still, solemn, not quite human in its proportions. Realistic, dark fantasy.

Negative: face, eyes, nose, mouth, beard, skull, hands, fingers, arms, feet, shoes, standing, legs, staff, sceptre, sword, book, cross, crucifix, christian symbols, gold, jewels, embroidery, crown, horns, wings, throne, chair back, armrests, steps, stairs, round pedestal, square pedestal, tall column, chains, rope, belt, armour, glow, fire, candles, flowers, red, blue, ragged, torn holes, cartoon, cute, toy, chibi, wizard hat, brim

**`s20-ancient-mitre-a2-20261224`**, **kept, the mitre**. Task `01a2a6d5-de99-7cd0-adad-ba1bcddf0cfc`, model `01a2a6d6-cf5c-7115-8700-b957e63a77d8`, GLB export `01a2a6d7-a5bf-7dc4-99a5-5ce3d8967ba2`.

> One single very tall narrow stone-like ceremonial headpiece, on its own, standing upright, a single isolated solid object, FOUR TIMES AS TALL AS IT IS WIDE, shaped like a tall closed flower bud or a folded pair of hands without fingers: narrow at the brow, swelling gently to its widest a third of the way up, then drawing in to a tall blunt top that is SPLIT BY ONE NARROW SHALLOW CLEFT into two rounded uneven horns, one a little higher than the other, both leaning slightly to one side. Its surface is ONE SMOOTH CONTINUOUS SHELL of something between old horn and polished dark stone, with a few long soft upright ridges flowing from the brow to the tips, and between them rows of small worn shallow unknown signs. Closed at the top, solid. Dark dull colours that melt into each other: grey-green, dusty violet, tarnished brown. Solemn, alien, older than mankind. Realistic, dark fantasy. No head, no base.

Negative: bucket, barrel, basket, vase, pot, cup, open top, hollow top, wooden planks, staves, boards, wood, band, belt, hoop, ring, strap, rivets, head, face, eyes, hood, cloth, fabric, veil, white, cone, party hat, witch hat, wizard hat, brim, crown, spikes, tiara, cross, crucifix, christian symbols, gold, silver, jewels, gems, embroidery, tassels, ribbons, feathers, helmet, visor, metal, glow, stone base, pedestal, stand, mannequin, leaves, flower petals, cartoon, cute, toy

**`s20-ancient-fold-a1-20261224`**, **kept, the fold that holds the sceptre**. Half of it is worn: the knot and what hangs from it. Task `01a2a6d6-f098-70bb-a9d4-4d348f7af100`, model `01a2a6d8-a814-74ce-a324-484d4f1af469`, GLB export `01a2a6d8-c8f7-76bb-8105-23e0d27caf06`.

> One single long heavy HANGING FOLD OF COARSE OLD CLOTH on its own, a single isolated object, like the empty wide sleeve of a great robe stretched out level by nothing: from its broad open root at one end it reaches straight out sideways as a thick soft roll of cloth, sagging a little in the middle, and from the whole length of the roll a deep curtain of the same cloth hangs down in long heavy pleats, longest near the middle, ragged at the hem. At the far end the cloth is BUNCHED AND TWISTED TIGHT ON ITSELF INTO A THICK CLOSED KNOT OF FOLDS, like cloth gripped from inside, with nothing coming out of it. Dark bone-grey, weathered, dusty, very heavy, many deep creases. Solemn, ancient. Realistic, dark fantasy. No body, no base.

Negative: hand, fingers, thumb, fist, glove, arm, wrist, skin, person, body, head, hood, whole robe, monk, wizard, hanger, pole, rod, stick, staff, rail, curtain rail, rope, cord, belt, cuff, buttons, embroidery, gold, trim, lace, fur, flag, banner, bag, scarf, white, red, blue, stone, base, pedestal, stand, mannequin, table, holes, cartoon, cute, toy

**`s20-ancient-sceptre-a1-20261224`**, **kept, the sceptre**. Task `01a2a6ce-fef0-78bf-be79-0ccc570e0219`, model `01a2a6cf-991e-7484-a26b-66da4aa78720`, GLB export `01a2a6d0-3670-7198-8782-abbab0ab5e75`.

> One single very long thin straight ancient stone sceptre, on its own, standing perfectly upright, twelve times as long as it is wide: a slender slightly uneven eight-sided shaft of dark grey-green worn stone with faint rings cut round it, a small plain knob at the lower end, and at the top one carved head twice as wide as the shaft and three times as tall as it is wide: a grotesque archaic knot of carving in which several unknown creatures are folded into each other, so that from every side it suggests a different animal, with deep hollows and blunt worn edges and no clear face. Extremely old, worn smooth by handling, from before mankind. Realistic, dark fantasy. No hand, no base.

Negative: gold, silver, metal, jewels, gems, crystal, orb, ball, cross, crown, spear, blade, axe, mace spikes, skull, human face, human figure, dragon, snake wrapped round shaft, wings, wood, branch, rope, ribbon, feather, tassel, two staffs, hand, glow, stone base, pedestal, stand, ground, bent, curved, broken, cartoon, cute, toy

**`s20-ancient-mitre-a1-20261224`**, **set aside**. It came as a bucket of staves, split down one side. Task `01a2a6d3-0370-7781-a2fc-4a03fcdac779`, model `01a2a6d4-9a3c-793d-a4b3-d23f5907f235`.

> One single very tall stiff ancient ceremonial mitre, on its own, standing upright, a single isolated object, three times as tall as it is wide: SIX FLAT SIDES that swell out a little above the brow and then draw in, taller and taller, and at the top it is CLEFT IN TWO, like an old bishop's mitre seen from the side, into two blunt uneven horns, one higher than the other, leaning slightly. It is made of something between old horn, dark shell and lacquered stone, thick, heavy, its edges worn round, each side cut with a few long shallow upright grooves and worn unknown signs. A plain thick rim at the bottom, hollow underneath. Dark dull colours that run into each other without any line: grey-green, dusty violet, tarnished brown. From before mankind. Realistic, dark fantasy. No head, no base.

Negative: head, face, eyes, hood, cloth, fabric, veil, white, cone, party hat, witch hat, wizard hat, brim, crown, spikes, tiara, christian cross, crucifix, symbols of christianity, gold, silver, jewels, gems, embroidery, tassels, ribbons, lappets, feathers, helmet, visor, metal, glow, stone base, pedestal, stand, mannequin, cartoon, cute, toy

## Built (Phase 20c, 2026-12-24)

Built and drawn under `?models` and `?spawn=ancient_ones`: 17,000 / 8,200 / 3,564 triangles, one page of 1024 px and a
small one for its nimbus, 58 bones, 28 clips, 2.8 MB. Its pieces are Tripo’s, each made alone: the cloth of one seated
body, the stone of another, a mitre, a fold and the sceptre. They are joined, weighted, painted and moved in this
repository (`tools/creatures/creatures/ancient_ones*.py`), and the light behind the head is laid on there.

- **Its colours are the ones Tripo made it with** (2026-12-24): the cloth’s stains and worn edges, the stone’s lichen, the mitre’s
  own violet and rust under what changes as one goes round it. The light painted into them is taken out, the pieces are brought to one
  look, and the cloth leans a little warm, or the game’s moon makes it blue. Laid over: the hood’s nothing and the damp hem.
  (Overtaken by the last section: the light is left in, and nothing is laid over.)
- **Nobody is in it.** The hood is black to the back. The cloth sways as one hanging thing, from the seat up, and never
  twice in one time; a blow goes into it, and the wave of it runs up to the mitre.
- **The sceptre** is held by a fold of the sleeve and not by a hand. It nods with the rite, is let down on whoever stands
  at the foot of the stone, and carries the light round from its right to behind its left.
- **It never leaves its stone.** It is brought round on it. Its walk and run, which every model is asked for, are its
  sway on the spot.
- **From half its life** (`phase`) it sleeps: the mitre comes down before it, the light goes out, and the sceptre does the
  rest. Every clip of that half is its own (`@1`).
- **Stones of its line** rise through the floor where its marks burst, stand for most of a second and go down again
  (`src/render/strikePedestals.ts`).
- **The eight behind it** in the Pale Lattice are the same model on their own pedestals, and keep time with it, each a
  quarter of a second after the one before (`src/data/keepingTime.ts`, `src/render/models/modelSeated.ts`). With the
  models off they are the figures they were.
- **It arrives** as a heap of cloth on the stone that is slowly drawn up; and it dies as that heap: there was nobody.

Guard break and parried borrow the stagger. Its blows are in `src/data/bossMovesLast.ts`; its power is not changed.

Looked at in the running game: the eight in the Pale Lattice; the one that ’Umr at-Tawil calls, beside him; and in the arena, by moon and by lantern, from every side,
the arrival, the sceptre, the pedestals, the change and the death. **Not judged:** how it sounds (four new recordings,
chosen by their lengths and levels, not by ear), its blows as a person fights them, the cost of nine of it on a real GPU, and its balance row, which `npm run audit` rewrites once after the list.

![In the Pale Lattice, five of the eight behind it](ancient_ones_game.png)
![The sceptre let down, by moon in the arena](ancient_ones_sceptre.png)

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`ancient_ones`, `ancient_ones_a2`, `ancient_ones_mitre2_768` (768
px), `ancient_ones_fold_1344` (1344 px), `ancient_ones_sceptre_768` (768 px); 2048 px a side where nothing else is said), on one sheet of 3584 × 4096: 491
texels to the metre where the baked page had 151. The triangles that no cut could put right, 35 % of its surface, wear a picture sampled anew from the
originals' own colours (`ancient_ones_laid.jpg`). Cut along the pictures' islands, its three levels have 33,602 / 14,926 / 6,874 triangles (they had 17,000 /
8,200 / 3,564); shape, bones, clips and hurt shapes are as they were. The file is 2,737 kB (was 2,200). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/ancient_ones.py`): “gigantic hieroglyphed pedestals”: it is cut with signs all round, but was lit from
its left: its other four sides came black, with nothing to be seen on them. They have the signs of the two that were lit; and the whole of it is let up from
black to green-black. The swathings came as dark as wet slate beside the pale cloth they fall on; and stone where they hide a stone. “tall, uncertainly
coloured mitres”: red, blue and white that run into one another. On the side it shows, all three stood in the dark. Carved all round, and black behind.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of it is painted in code now: neither the dark in the hood nor the damp of the hem is laid over the pictures. What brings the pieces to one look is done
on the pictures themselves, so that the stone has its signs and the mitre its colours from every side. The shader still turns the mitre's colour as one goes
round it (`src/data/creatureFx.ts`).

The robe was laid anew (`ancient_ones_wear.py`). The cloth was generated with its foot in a heap on the stone, and a stray pipe came out of it low on its left
side; here it hangs free over the rim. Its own folds from right above are turned over and let down over the heap's place and over the hole the pipe left, so
that every fold runs on to the hem. The picture lies within 3.5 mm of the generator's cloth, where it had lain up to 4.5 cm off.
