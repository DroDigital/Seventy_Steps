# 79. The Daemon Pipers

[Phase 20 attack review](../CREATURE_REVIEWS.md#79-the-daemon-pipers) · `daemon_pipers` · horror · built (Phase 20c, 2026-12-24)

[The Rats in the Walls](https://www.hplovecraft.com/writings/texts/fiction/rw.aspx) counts them: at the earth’s centre
“Nyarlathotep, the mad faceless god, howls blindly to the piping of two amorphous idiot flute-players”. They play for
Azathoth too. In [The Haunter of the Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx) he is “lulled by
the thin monotonous piping of a daemoniac flute held in nameless paws”, and the sonnet
[Azathoth](https://www.hplovecraft.com/writings/texts/poetry/p289.aspx) hears “the high, thin whining / Of a cracked
flute clutched in a monstrous paw, / Whence flow the aimless waves whose chance combining / Gives each frail cosmos its
eternal law”. In [The Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) it is “the thin,
monotonous whine of accursed flutes”, with “the muffled, maddening beating of vile drums”.

So there are two; they have no shape, and no mind; they have paws; and a flute, and it is cracked. What comes out of it
is aimless, and worlds are made by accident of it.

| The tale says | The sprite says | The model does |
|---|---|---|
| “two … flute-players” | **One.** Frames 2379, 2392, 2388, 2384, 2385, 2386. | **Two, out of one mass.** Two necks of it stand up and each plays. One name, one health, as now (decision 5). |
| “amorphous” | A hunched ragged man with a long bone face | No bone, no man. It sags, and stands up again somewhere else. It never has the same outline twice. |
| “idiot” | A long pale beak of bone, bent to its work | No face. Where one would be, it closes round the flute’s end like a lip. |
| “monstrous paw”, “nameless paws” | Bony fingers | **Thick paws, two or three to each**, too big for the holes. They cover them all, and it plays. |
| “cracked flute” | A plain pipe | Each flute long, pale, split down one side. The crack is where the light and the sound get out. |
| “thin”, “monotonous” | None | The notes are seen as rings, small and pale, all alike. |

## Body, contact and motion

**H / R / aim** 2.520 / 0.616 / 1.512 m, `k` 1.326 (√k 1.152). 3,900 HP, 300 poise, damage 133, speed 2, aura 6, sanity
damage 14. Gore `none`. About 110 bones: a base of twelve lobes, two necks of eight, five arms of five with paws, two
flutes, folds.

Morphs carry most of the motion, as in the shoggoth: it swells before a note as a throat does, and falls in after it.
The two never look at each other and never breathe together. The first plays; the second is late, and higher. **When it
walks, the base goes and the two necks are dragged along, still playing.** Connect `flute_a`, `flute_b`, `paw_a`,
`paw_b` and `mass` to the blows in §79.

- **Two players in a body 1.2 m across.** The necks part to 0.5 m each side of the middle at the top and share all of
  the foot. The capsule holds them, and one may strike either.
- **Lock on the parting**, where the necks divide; from every side there is one player before and one behind.
- It must not read as a two-headed beast. No necks with skulls on them: a mass that stands up in two places.
- The arena has flutes, drums and four dancing gods already; nothing here competes with them by size.

A killing blow leaves no blood. A long wrong note, and the crack in the flute goes the rest of the way.

**How they are heard:** this is the horror one hears. The voice ‘pipes’ stays. The bat goes (nothing here has a throat)
and the gust becomes breath through a cracked tube. The two flutes are two voices a little apart in pitch, left and
right as they stand. When one is struck its line stumbles and the other goes on.

Current note: “The two pipers who play for Azathoth, shapeless, flute-voiced. They are the sounds the idiot god hears.”
They hold their flutes, they are not voiced like them. New note: “The two amorphous idiot flute-players who pipe at the
centre of Chaos. The flute is cracked, the paw that clutches it was never meant to, and out of the tune, by chance, come
worlds.”

## Shots and phases

- `cutscenesDeep.ts` keeps its 3 / 2.8 / 2.6 s and its captions. “Thin, monotonous piping, from nowhere.” Among the
  black bone flutes of the ring one breathes. At 1.0 the notes come off it as rings and we see that a paw is on it. At
  3.2 “The dance has not stopped. It is not going to.” The second one stands up out of the first. Named at 5.7.
- **At 50% they fall into step** (`camera_warp`). For half the fight they have been apart by a beat. Now the second
  catches the first up: one stumble, one swallowed note, and they are on it together, and the picture bends. The two
  necks wind once round each other and the flutes stand out of the top side by side. From here a chord is a chord. Two
  seconds; nothing opens and nothing bleeds.
- **The fall** (`bossDeathsDeep.ts`) stays: they ripple thin as a plucked string does, and it snaps. The flutes fall
  last, and one of them rolls. Keep the epitaph.

## Invented, fitting

That the two share a mass is ours: it fits “amorphous”, and it fits a body 1.2 m wide with one health. So are the number
of paws and the rings. The rest is quoted. The tabletop game’s “servitor”, a toad with tentacles that nothing can hurt,
is another author’s; left out, and so is every eye and beak it has been painted with.

## Page and paint

(As planned; the colours hold, the page and the triangles are overtaken by the last section.) One 1024 px page and 17,000 / 8,200 /
3,500 triangles. Grey of wet clay, a little violet low down, thin and nearly
see-through where it stretches over a paw; the flutes old ivory, the crack black with a pale edge. No eyes, no teeth.

## Reference synthesis (2026-12-23)

Looked for on two sites with seven queries: 140 results. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| verreaux | [Amorphous Flute Player](https://www.deviantart.com/verreaux/art/Amorphous-Flute-Player-283299563) | a body that is all folds, bent round its flute; what is arm and what is cloth cannot be said. Nearest to the tale |
| EderNogueira | [Azathoth’s Court](https://www.deviantart.com/edernogueira/art/Azathoth%27s-Court-681219108) | a shapeless lump of flesh with holes, no player and no face. This is the mass |
| AshleyRussell | [Piper of Azathoth III](https://www.deviantart.com/ashleyrussell/art/Piper-of-Azathoth-III-589651285) | a body that is itself the bellows of its pipe |
| hubertspala | [Flutist of Azathoth](https://www.deviantart.com/hubertspala/art/INKTOBER-12---Flutist-of-Azathoth-640298137) | one body, two flutes, held out to both sides |
| MalakiaLaGatta | [.Pipers of Azathoth.](https://www.deviantart.com/malakialagatta/art/.Pipers-of-Azathoth.-624705937) | small players before what they play to |
| Loïc Muzy | [Servitor of the Outer Gods](https://www.artstation.com/artwork/yb8kJ9) | how a boneless back bends to a flute; a man for scale |
| stranger86 | [Servitor Of The Outer Gods](https://www.deviantart.com/stranger86/art/Servitor-Of-The-Outer-Gods-669658289) | an outline that runs |
| dante2906 | [Servitor of the Outer Gods](https://www.deviantart.com/dante2906/art/Card-game-art-%3A-Servitor_of_the_Outer_Gods-Cthulhu-703191956) | a long pale flute that looks like bone |
| Nyarla | [Piper of Azathoth](https://www.artstation.com/artwork/dOdLB1) | a swollen dancing body, green and dim, others behind |
| MarianoNavarro | [Servitor of the Outer Gods](https://www.deviantart.com/marianonavarro/art/Servitor-of-the-Outer-Gods.-1373687042) | a sack of a body sitting in its own limbs |
| Daniel Marco | [Servitors of the Outer Gods](https://www.artstation.com/artwork/5XRzzW) | the player before an eclipse; the flute reads first |
| HorizonPointShawn | [The Court of Azathoth](https://www.deviantart.com/horizonpointshawn/art/The-Court-of-Azathoth-325583940) | light that ripples as sound would |

**What they share, read against the tale:**

- **The flute is read first, always** (Daniel Marco, dante2906, Loïc Muzy). It is the one straight thing on a body with
  no line in it.
- **Folds, not limbs** (verreaux, stranger86, EderNogueira).
- **Nearly all have tentacles and eyes**, after the tabletop game. The tale has paws, and an idiot; left out.
- **What makes it frightening.** They are not playing to you, or to anyone. They cannot stop, and it would be worse if
  they did.

Draft Tripo prompt for the Daemon Pipers (nothing was generated until the author had decided)

> A shapeless boneless living mass standing upright, seen whole from the front: one broad sagging base of heavy wet
> folds on the ground that rises and divides into two thick bent necks of the same flesh, side by side, slightly
> different in height, each ending in a blunt rounded end with a puckered opening like a lip. From each neck two or
> three short arms with thick clumsy paws reach forward, held as if clutching a long flute that is not there. Wet
> clay-grey flesh, thin and translucent over the paws, faint violet low down. Mindless, soft, sad and horrible,
> realistic. No eyes, no teeth, no skull, no face, no tentacles, no suckers, no clothes, no flutes, no base.
>
> Parts: one long crude old-ivory flute with few holes, split by a crack along half its length.

## Tripo

Seven generations, and one more that was refused at the door and made nothing (`s20-pipers-mass-a1-20261224`, stopped by Tripo AI’s
content check; reworded as `a2`). All are settled. Text to model, family `hd`, `v3.5-20261108`, textured, none rigged. Each prompt was
sent exactly as it stands here.

**`s20-pipers-mass-a4-20261224`**, **kept, the mass and both necks**. Task `01a2a6d7-e277-7368-a7c8-1c325b5e54ae`, model `01a2a6d9-8ee0-7a18-99ba-f3cccf1ca508`, GLB export `01a2a6da-1787-715f-9e51-828742e9a280`.

> ONE TALL SLUMPED HEAP OF WET GREY CLAY that has half melted and stood up by itself, a single solid lump seen whole from the front, ALMOST TWICE AS TALL AS IT IS WIDE. The lower half is one broad heavy sagging mound of fat rounded rolls and bulges, slumped one over another like soft dough or a walrus's folded neck. From the top of the mound rise TWO THICK SOFT BLUNT TRUNKS of the same clay, side by side, each as thick as a tree trunk, ringed with many deep soft sagging wrinkles, leaning away from each other, the left one a little higher than the right one. Each trunk stoops forward at its top and ends in A BLUNT THICK ROUNDED END THAT IS PUCKERED SHUT into a small star of deep creases, pointing forward and down. Everything is rounded, swollen, heavy, smooth-skinned and wet, with deep dark creases between the rolls, slow drips and slumps running down it. Pale clay-grey, faintly violet low down. Mindless, sad, eerie. Realistic, cosmic horror. No base.

Negative: cloth, fabric, curtain, robe, cloak, blanket, drapery, hem, bag, sack, drawstring, rope, string, open hole, round open pipe, arms, hands, paws, fingers, legs, feet, animal, head, face, eyes, nose, nostrils, teeth, mouth, tongue, ears, horns, thin tentacles, suckers, worm, snake, human, person, skull, bone, spikes, scales, fur, hair, flute, instrument, glow, red, rock, wood, bark, stone base, pedestal, stand, ground, puddle, candle, cartoon, cute, toy

**`s20-pipers-paw-a3-20261224`**, **kept, the arm and its paw**. Laid five times. Task `01a2a6d6-f409-77d8-af9e-28bdc7f1094a`, model `01a2a6d7-c499-7e63-bf4b-23237e36bcde`.

> One single limb of a huge soft unknown animal, isolated, hanging straight down: a long thick wrinkled limb covered in loose heavy ringed folds of grey hide, like the skin of an old elephant's leg that is far too big for it, getting a little thinner toward the end and then widening into A BROAD FLAT CLUMSY PAW like a sloth's or a tapir's: a thick pad with EXACTLY THREE VERY THICK SHORT BLUNT ROUND-ENDED TOES of different lengths, set wide apart, all three curled forward and inward into a hollow hook, as if closing round a thick pipe. No nails at all, every end round and soft like wet clay. Deep creases across every bend. Pale clay-grey, dusty, faintly violet in the creases, paler on the hollow inner side. Heavy, sad, clumsy. Realistic, cosmic horror. The top is cut off flat. No body, no base.

Negative: human hand, thumb, five fingers, long fingers, thin fingers, knuckles, claws, talons, nails, hoof, boxing glove, mitten, smooth tube, open tube, hollow tube, hole, ball, sphere, bulb, veins, vines, roots, bones, muscles, tendons, elbow, body, head, second limb, whole animal, tentacle, suckers, trunk nostrils, fur, hair, scales, sleeve, cloth, stitches, seam, flute, stick, pipe, eyes, mouth, teeth, blood, red, glow, stone base, pedestal, stand, cartoon, cute, toy, plush

**`s20-pipers-flute-a1-20261224`**, **kept, the flute**. Laid twice. Task `01a2a6cf-086d-7e71-abce-c1c65949d60a`, model `01a2a6cf-b1c0-7de8-8cd6-e9752d635223`.

> One single long crude ancient flute, on its own, standing perfectly upright and straight, eighteen times as long as it is wide: a plain thick hollow tube of old yellowed ivory, a little uneven, slightly wider at the lower end, open at both ends, with only five big round finger holes in a row along the front, and ONE LONG BLACK CRACK that splits it open from the lower end up to half its length, its edges pale and splintered. Worn, stained brown in the grain, very old. No ornament. Realistic, dark fantasy. No hand, no base.

Negative: metal, keys, silver, gold, wood, bamboo, carving, ornament, skull, bone joint, knuckle ends, bell, trumpet, horn, recorder beak, mouthpiece, reed, rope, string, ribbon, feather, tassel, two flutes, hand, fingers, curved, bent, broken in two, glow, stone base, pedestal, stand, ground, cartoon, cute, toy

**`s20-pipers-mass-a2-20261224`**, **set aside**. Two smooth stalks with a hole in each: a slug’s eyes. Task `01a2a6cf-580f-7028-b115-047e2ffe825c`, model `01a2a6d0-b3df-7bbd-b22b-8faa7c28b1d4`.

> ONE SHAPELESS CREATURE LIKE A HUGE HEAP OF MELTED WET GREY CLAY, a single living mass, seen whole from the front: a broad heavy sagging base of thick overlapping folds lying on the ground, which rises, narrows and DIVIDES in its upper half into TWO THICK BENT STALKS side by side, like a forked melted candle, the left one a little taller than the right one. Each stalk leans forward and ends in a blunt rounded end like the end of a giant slug, with one small wrinkled round opening in its tip. The base is nearly all of the bulk, wider than both stalks together. The surface is wet and soft, stretched and wrinkled in long hanging folds like melted wax, pale clay-grey, faintly violet low down in the folds. No limbs of any kind. Mindless, soft, sad, eerie. Realistic, cosmic horror. No base.

Negative: arms, hands, paws, fingers, legs, feet, head, animal head, face, eyes, nostrils, nose, teeth, tongue, wide mouth, ears, horns, antennae, tentacles, suckers, snake, swan, dinosaur, elephant, trunk, human, skull, bone, spikes, scales, fur, hair, clothing, cloak, armour, flute, instrument, glow, red, stone, rock, wood, bark, stone base, pedestal, stand, ground, water, candle flame, wick, cartoon, cute, toy, chibi

**`s20-pipers-mass-a3-20261224`**, **set aside**. It was drapery, and nobody in it. Task `01a2a6d3-d22b-767e-bae9-50547a13aa2b`, model `01a2a6d6-3df0-7e0e-909a-b8fde650f8a3`.

> ONE TALL SHAPELESS HEAP OF LOOSE HANGING HIDE, a single living thing without any form, seen whole from the front, TWICE AS TALL AS IT IS WIDE, like a huge wet grey blanket or a collapsed leather tent that has stood up by itself. It is nothing but heavy, loose, overlapping, drooping folds and pleats of thick clay-grey hide from top to bottom. The lower half is one broad sagging bulging heap of folds that spreads a little on the ground. In the upper half it splits into TWO SLUMPED WRINKLED SACKS side by side, leaning a little away from each other, the left one higher than the right one, both stooping forward as if bent over something they hold. The top of each sack is GATHERED AND PLEATED TOGETHER like the mouth of a drawstring bag pulled shut, a small star of deep creases pointing forward and down. Deep dark creases everywhere, sagging pouches, long hanging flaps of skin. Wet clay-grey, faintly violet low down in the folds. Mindless, sad, eerie. Realistic, cosmic horror. No base.

Negative: smooth stalk, smooth tube, worm, snake, swan neck, round tip, hole, open hole, arms, hands, paws, fingers, legs, feet, head, animal head, face, eyes, nose, teeth, mouth, tongue, ears, horns, tentacles, suckers, elephant, human, man, monk, hood, cloak, robe, skull, bone, spikes, scales, fur, hair, flute, instrument, glow, red, stone, rock, wood, bark, stone base, pedestal, stand, ground, water, candle, cartoon, cute, toy, chibi, bag straps, rope, string

**`s20-pipers-paw-a1-20261224`**, **set aside**. A man’s hand. Task `01a2a6cf-04e1-7694-a2f8-f0fee96062c1`, model `01a2a6d0-0076-755b-a0d5-aef946284e6e`.

> One single boneless arm of a shapeless monster, on its own, a single isolated part, hanging straight down: a soft thick tube of wet clay-grey flesh wrinkled across in loose folds, three times as long as it is wide, which ends in ONE BIG CLUMSY THICK PAW, wider than the arm, like a swollen mole's or seal's forepaw or a wet mitten: a fat rounded slab with four short stubby blunt rounded toes that are hardly separate, all bent forward and curled toward the palm as if clutching a thick pipe, no thumb, no claws and no nails. The palm is soft, bare and paler, thin and nearly see-through. Pale clay-grey with a faint violet in the folds. Wet, soft, wrong. Realistic, cosmic horror. The top cut off flat. No body, no base.

Negative: human hand, thumb, long fingers, knuckles, claws, talons, nails, fingernails, fist, bone, skeleton, muscles, elbow, body, head, shoulder, second arm, foot, leg, tentacle, suckers, hoof, fur, hair, scales, glove, sleeve, cloth, bracelet, flute, stick, pipe, eyes, mouth, teeth, blood, gore, red, glow, stone base, pedestal, stand, cartoon, cute, toy, plush, cat paw, bear

**`s20-pipers-paw-a2-20261224`**, **set aside**. A smooth tube with a boxing glove on it. Task `01a2a6d3-06ed-7bb2-9367-56e675336c2d`, model `01a2a6d4-c5fe-75e0-a002-9b888260a30f`.

> The end of one limb of a boneless clay monster, a single isolated part, hanging straight down: a soft thick smooth tube of wet clay-grey hide in loose rounded folds like a walrus's neck, which swells at its lower end into ONE BIG BLUNT PADDLE OF A PAW, like a swollen boxing glove or the front flipper of a seal: one single fat undivided slab, as thick as a pillow, wider than the tube, CURLED FORWARD INTO A HOLLOW LIKE A HOOK as if it were wrapped round a thick pipe, its lower rim only softly scalloped into three shallow blunt rounded lobes that are melted together all the way to their ends. The inner hollow side is smooth, bare and paler, thin, nearly see-through. Pale clay-grey, a faint violet in the folds. Soft, heavy, clumsy, boneless, wrong. Realistic, cosmic horror. The top cut off flat. No body, no base.

Negative: fingers, thumb, human hand, hand, knuckles, palm lines, claws, talons, nails, fingernails, separate toes, fist, bone, skeleton, muscles, tendons, veins, roots, vines, elbow, body, head, shoulder, second arm, foot, leg, tentacle, suckers, hoof, fur, hair, scales, glove seam, sleeve, cloth, bracelet, flute, stick, pipe, eyes, mouth, teeth, blood, red, glow, stone base, pedestal, stand, cartoon, cute, toy, plush, cat paw, bear

## Built (Phase 20c, 2026-12-24; its page, its paint and its triangles overtaken by the last section)

Built and drawn under `?models` and `?spawn=daemon_pipers`: 17,000 / 8,140 / 3,486 triangles, one page of 1024 px, 66
bones, 37 clips, 5.0 MB. The mass with its two necks, the one paw laid five times and the flute laid twice are Tripo’s;
they are joined, weighted, painted and moved in this repository (`tools/creatures/creatures/daemon_pipers*.py`).

- **Its colours are the ones Tripo made it with** (2026-12-24): the clay’s violet and its creases, the bone’s grain. The light Tripo painted
  into them stays, its highlights with it, mass and paws are brought to one clay, and the flutes, made orange, to old ivory. Laid over: the pucker where
  it closes on a flute, and the crack.
- **Two players out of one heap.** The heap goes on twelve lobes as a snail’s foot goes, and the necks are dragged after it.
  There is no face: a mouth closed on a flute, and nothing over it.
- **Every note is a breath.** It goes in at the heap, swells up through the neck and out at the crack, and the paws are
  never in time with it. In the first half the second player is always a little late.
- **From half their life** (`phase`) they fall into step, and are worse for it: one breath, one sway, one chord. Every
  clip of that half is their own (`@1`).
- **What leaves a flute** is a small pale ring, a tone, from the flute that sounds it.
- **They arrive** as one, piping; the other is drawn up out of it. **They die** on a long wrong note, pulled up thin, and
  drop as a skin with two flutes beside it.

Guard break and parried borrow the stagger; nothing of theirs strikes, so no blow has a hit volume on a part. Their blows
are in `src/data/bossMovesLast.ts`; their power is not changed.

Looked at in the running game: standing and playing in their own dark; and in the arena, by moon and by lantern, from
every side, the arrival, the phrase, the chord, the change and the death. **Not judged:** how they sound (twelve new recordings, chosen by their lengths and levels, not
by ear), their blows as a person fights them, their cost on a real GPU, and their balance row, which `npm run audit` rewrites once after the list.

![In the Piping Dark (the picture a little brightened)](daemon_pipers_game.png)
![By lantern, in the arena](daemon_pipers_lantern.png)

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`daemon_pipers_a4`, `daemon_pipers_flute_768` (768 px),
`daemon_pipers_paw3_896` (896 px); 2048 px a side where nothing else is said), on one sheet of 2048 × 3440: 611 texels to the metre where the baked page had
232. The few triangles that no cut could put right, 8 % of its surface, wear a picture sampled anew from the originals' own colours
(`daemon_pipers_laid.jpg`). Cut along the pictures' islands, its three levels have 39,936 / 17,020 / 7,782 triangles (they had 17,000 / 8,140 / 3,486); shape,
bones, clips and hurt shapes are as they were. The file is 5,488 kB (was 3,831). Put right on the generator's own picture, at its full size and no further
than this (`tools/creatures/mends/daemon_pipers.py`): The sheet's “grey of wet clay, a little violet low down”: grey above, and the lilac it came in kept low.
“the high, thin whining / Of a cracked flute clutched in a monstrous paw” (Azathoth): it came whole, and the orange of bamboo. Old ivory, yellow also where it
is brightest (a white there is blue by the moon, and the flute “is read first, always”: docs/creature_models/daemon_pipers.md), its darker sides let up toward
the lit one, its polish and the light along its grain paler than the rest; and down one side of it, from its foot to half its length, the crack as it goes in
bone: black, and its edges pale. “grey of wet clay”: the paws are of the mass they come out of.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing its painter (`daemon_pipers_paint.py`) lays is worn: the crack down each flute is drawn into the flute's picture by the mend, along the same line, and
the pucker that closes on a flute is the one Tripo AI made. Nothing is lit. The flutes are of two colours (`IVORY` where the bone is dull, `GLEAM` where it is
polished), because one even ivory looked flat by lantern and its white gleams came out blue by moon. Seen and left: the arms are a little darker and more
wrinkled than the smooth mass they come out of, and there are dark smears under the bend of the left neck.
