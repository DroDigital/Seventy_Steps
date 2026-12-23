# 78. The Ancient Ones

[Phase 20 attack review](../CREATURE_REVIEWS.md#78-the-ancient-ones) · `ancient_ones` · horror · design for review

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

One 1024 px page and 17,000 / 8,200 / 3,500 triangles, 4,000 of them the stone. Cloth the sprite’s bone-pale, grey in
its folds; stone darker, green-black, its signs worn and none of them in any script; the mitre painted in three colours
that meet along no line, mixed by the angle of sight in the shader. No gold, no jewels, no face.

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

Draft Tripo prompt for the Ancient Ones (nothing is generated until the author has decided)

> A tall cloaked seated figure on top of a low six-sided stone pedestal, figure and stone as one object, seen whole from
> the front: the whole body swathed in long heavy pale grey-white cloth that falls in deep folds over the edge of the
> stone, no hands and no feet visible, a deep hood with only hanging cloth inside, and on the hood a very tall narrow
> pointed mitre. One fold of the cloth is raised at its right side, closed, as if gripping a staff that is not there.
> The pedestal is dark greenish-black stone, slightly irregular, all its sides cut with worn unknown signs. Still,
> ancient, not quite human in its proportions, realistic. No face, no eyes, no staff, no jewels, no gold, no wings, no
> steps.
>
> Parts: one long thin stone sceptre, its head an intricate carving that suggests a different creature from each side.
