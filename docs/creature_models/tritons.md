# 84. Tritons of Nodens’ Court

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `tritons` · ally · `ally` · built (Phase 21a, 2026-12-24)

They have one sentence and a half in [The Strange High House in the
Mist](https://www.hplovecraft.com/writings/texts/fiction/shh.aspx): “sportive tritons and fantastic nereids” come in
with Neptune, and “the conches of the tritons gave weird blasts”. When Nodens takes the philosopher into his shell “the
conches and the gongs set up a wild and awesome clamour”. The tale opens and closes on them too: “tales fly thick in the
grottoes of tritons, and conches in seaweed cities blow wild tunes learned from the Elder Ones”. What a triton looks
like Lovecraft leaves to the classics, beside Neptune, nereids and dolphins: a man above, a fish below, a conch at his
lips.

| The tale says | The sprite says | The model does |
|---|---|---|
| Classical “tritons”, no word on their form | A green frog-faced man on two legs, finned ears, a crest | **A man to the hips and a fish from there down**, one long strong tail with a wide fluke. No legs, no frog’s face, no crest. |
| “Conches”, “weird blasts”, “wild tunes” | A pale spiral conch carried like a stone | Keep the shell. **He blows it.** It is never thrown. |
| They “floated into that room from the deep” | He walks | He swims in the air a hand above the ground, upright, the tail working under him. |
| “Sportive” | A guarded stoop | Playful, vain, never still: he rolls over for no reason. |

## Body and motion

**H / R / aim** 1.980 / 0.396 / 1.188 m. 400 HP, 60 poise, damage 22, speed 3.6 m/s, blood `ichor`, silent today. About
60 bones: a man’s trunk, arms and fingers, a tail of ten, a fluke of six, short hair in four chains, the conch on
`handR` with `conchMouth` at its lip. `hover` about 0.25 m.

Upright, the tail hangs in an S and only its last third moves. When he goes he leans into it and the whole body waves.
The turn is a roll of the hip. At rest he turns the conch over, listens to it, puts it to his lips and thinks better of
it. Struck, he folds round the blow; dying, he comes down slowly as if through water and lies along the ground, and the
conch rolls a little way. Cap neck, wrists and tail for a cut (sever, ichor).

Field note today: “when his chariot comes. Bearers, not warriors. It is the first time anyone has asked them.” None of
it is told. Proposed: *The sportive tritons of Nodens’ train. Their conches gave weird blasts when he came to the
strange high house in the mist, and the tunes, they say, were learned from the Elder Ones.*

## What it must not be taken for

The sprite’s triton is the third green standing fish-man in the game. The models it would sit beside are the **deep
one** (pale, stooped, frog’s head, long arms, legs), the **gnorri** (hulking teal biped, sail crest, finned forearms,
bony face, beard), the **being of Ib** (green, frog-lipped, eared, bent over its platter) and the **Innsmouth hybrid**.
An ally must be told from a foe at twenty metres. So: no legs, upright, a man’s face, warm brown skin going to pearl and
blue on the tail, a pale shell. No beard (the gnorri’s, and Nodens’s), no trident (Neptune’s).

## Proposed §10 attacks

He keeps his sweep and his far blow. All the sound is a push or a blow of air, because a cry can only touch the
investigator’s mind and an ally’s must not (`systems/sanity.ts`).

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `triton_fluke` · sweep | 20/6/22 | 0.75 | The `fluke` comes round from behind him, low and wide. A wet clap and a fan of spray. |
| `triton_conch` · slam | 36/5/30 | 1.15 | Both hands lift the `conch` over his head and bring its point down. A dull ring of shell. |
| `triton_sport` · combo | 22/6/6 | 0.50 | He rolls and slaps with the `fluke`… |
| `triton_sport_2` · combo_2 | 16/6/8 | 0.50 | …rolls back and slaps higher, laughing at it… |
| `triton_sport_3` · combo_3 | 34/8/34 | 0.95 | …then turns right over in the air and brings the whole tail down. |
| `triton_dart` · lunge | 36/12/32 | 1.00 | Arms back, he goes through them like a fish, 3.6 m, `shoulders` first. |
| `triton_blast` · projectile | 46/1/36 | 0.90 | One blast of the `conch`: a knot of air and spray leaves `conchMouth`, seen as rings in the mist. The note starts with the wind-up. |
| `triton_tune` · wind_push | 48/14/30 | 0.40 | A long wild phrase from the same shell. Everything before him is leaned on and gives ground. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `triton_fluke` | 0–2.1 | 1.40 | 0.45 | 0.45 | −95° to 60° | — |
| `triton_conch` | 0–2.1 | 1.00 | 0.50 | 0.60 | 0° to 0° | 0.40 |
| `triton_sport` | 0–2.4 | 1.30 | 0.45 | 0.35 | 90° to −50° | 0.60 |
| `triton_sport_2` | link | 1.30 | 0.45 | 0.75 | −90° to 50° | 0.60 |
| `triton_sport_3` | link | 1.15 | 0.75 | 0.60 | 20° to −20° | 0.90 |
| `triton_dart` | 2–5 | 0.70 | 0.50 | 0.60 | 0° to 0° | 3.60 |
| `triton_tune` | 1.4–3.4 | 2.20 | 1.00 | 0.60 | 35° to −35° | — |

The data’s own reach; the game scales it by `k`. `triton_blast` picks 3.4–18, 11 m/s, radius 0.38; `triton_tune` picks
1.4–3.4, push 2.6 m. `k` is 1.042. The picks end where the blow does (as proposed: 2.3, 5.4 and 5.2).

## Invented, fitting

That he fights, and how. The form is the classical one the sentence calls up, not a description. The tail’s colours.
Studied for it: Bernini’s [Triton Fountain](https://en.wikipedia.org/wiki/Triton_Fountain,_Rome) (the head thrown back,
both hands to the shell) and [Neptune and
Triton](https://collections.vam.ac.uk/item/O17204/neptune-and-triton-figure-group-bernini-gian-lorenzo) (the conch at
the lips, cheeks full); Gaddiel Rascon’s [Warrior Merman](https://www.artstation.com/artwork/0XydvE) (one long tail,
upright in the water). Bernini’s fountain triton has two tails; that is the alternative in decision 3.

## Page and paint

Standard budget: 5,000 / 2,500 / 1,150 triangles, one 256 px page. The join at the hip is on the page, scales thinning
upward over a hand’s breadth, not a belt (in the generator’s own picture they ended in a line, which is mended: the last section). The conch is the
brightest thing on him, cream with a rose lip, and takes its share of the page. Two Tripo parts: the fluke and the
conch.

## Tripo

Three generations for the tritons and one refused, all settled: text to model, family `hd`, `v3.5-20261108`, textured,
unrigged; each prompt sent exactly as it stands here.

**Built: the body: `s21a-triton-a1b-20261224`**, task `01a2a732-39b9-7c6f-a0ad-1ebf1b8a0a01`, model
`01a2a733-3c3f-7d94-be6f-1607537cace9`: the man, the tail and, against the plan, its own fluke, widened by a third: it
was the better joined.

> A classical triton, an adult merman of Greek myth like the figure on a baroque sea-god fountain, full figure,
> neutral A-pose, upright, facing straight ahead, symmetric. The upper half is a grown man with a lean swimmer's build
> and weathered brown skin, a lively human face with a closed mouth, clean-shaven, and short thick wet curling hair.
> Both arms are held well away from the body and end in open human hands, every finger clearly separate. The lower
> half is one single long thick fish's tail covered in small pearly blue-grey scales that thin out upward over the
> hips, hanging perfectly straight down, tapering evenly to a narrow wrist, and ending in one wide flat forked fluke
> spread left and right. Grim realistic fantasy creature, sculptural, wet. Nothing under him, no base.

Negative prompt: `legs, feet, two tails, trident, spear, shell, conch, crown, armour, belt, jewellery, bracelet, beard, long hair, frog face, fish head, gills, webbed fingers, pointed ears, fins on arms, back fin, crest, curled tail, bent tail, open mouth, glowing eyes, closed fists, water, rock, stone base, pedestal, stand, cartoon, cute, toy`

**Built: the conch: `s21a-conch-p1-20261224`**, task `01a2a732-b15a-7d68-adb2-c83604407a4f`, model
`01a2a733-e62a-7f03-ae7c-14717f94eebb`: whole.

> One single large triton's trumpet sea shell, a conch blown as a horn, on its own, whole. A long tall pointed spiral
> cone with seven or eight round whorls, each smaller than the last up to a narrow blunt tip where it is blown, and at
> the wide end one great flaring open mouth with a thick rippled rose-coloured lip and a dark hollow inside. The shell
> is cream and pale ivory with worn brown crescent marks in rows, old, chipped and sea-smoothed, with a thin crust of
> lime near the lip. Grim, realistic. A single isolated object lying level, nothing holding it and nothing under it.

Negative prompt: `hand, person, snail, animal, hermit crab, spikes, strap, rope, metal mouthpiece, gold, jewels, sand, water, rock, stand, stone base, pedestal, glowing, cartoon, cute, toy`

**Not used: the fluke: `s21a-fluke-p1-20261224`**, task `01a2a732-bdc8-719c-8a01-55acb3ec419e`, model
`01a2a734-4705-7d68-8132-5ef427ad74e4`: the body’s own was kept.

> One single large fish's tail fin on its own, whole and spread flat, seen from its broad side, symmetric left and
> right. A wide deeply forked fluke like a great veil-tailed sea fish's: from one narrow thick scaly wrist at the top
> two long broad lobes sweep down and outward to left and right, each held by about nine long curved bony rays that
> branch towards the edge, with thin wet translucent skin stretched between them, the hind edge scalloped, a little
> ragged and paler. Deep sea blue-grey at the wrist, going to pearl and faint rose at the edge. The whole fin is thin
> as leather and lies in one flat plane. A single isolated creature part. Grim, realistic, not cartoon. No fish, no
> body, no base.

Negative prompt: `whole fish, body, head, eyes, dolphin, whale, shark, wing, feathers, leaf, plant, shell, spikes, two fins, folded, curled, stand, stone base, pedestal, glowing, cartoon, cute, toy`

**Refused before it was made: `s21a-triton-a1-20261224`**: the service’s own moderation turned the first wording away;
the same body was asked for again in other words.

> A triton of the sea-god's train from H. P. Lovecraft's "The Strange High House in the Mist", as in a classical
> fountain, full body, neutral A-pose, upright and facing straight ahead, symmetric. One lean, strong young sea-man
> from the hips up: bare chest and belly, warm weathered brown skin, a lively open human face with a plain closed
> mouth, clean-shaven, ordinary human ears, and short thick wet curling hair. Both arms are held well away from the
> body and end in open human hands, every finger clearly separate. From the hips down he is one single long thick
> fish's tail in place of legs, covered in small pearly blue-grey scales that thin out upward over the hips, hanging
> perfectly straight down, tapering evenly to a narrow wrist, and ending in one wide flat forked fluke spread left and
> right. Grim realistic, sculptural, wet. He hangs free, nothing under him. No legs, clothing, tools or base.

Negative prompt: `legs, feet, two tails, trident, spear, shell, conch, crown, armour, belt, jewellery, bracelet, beard, long hair, frog face, fish head, gills, webbed fingers, pointed ears, fins on arms, back fin, crest, curled tail, bent tail, smiling, open mouth, glowing eyes, closed fists, water, rock, stone base, pedestal, stand, cartoon, cute, toy`

## Built (Phase 21a, 2026-12-24)

Drawn under `?models` and `?spawn=tritons`: the standard budget (5,000 / 2,500 / 1,150 triangles, one page of 256 px), 55
bones, 18 clips, two shapes of the skin (`breath`, `cheeks`), 0.5 MB. Two Tripo pieces, above, are made one here; the
skeleton, weights and clips are this repository’s (`tools/creatures/creatures/tritons*.py`), and the solver, the
water that everything trails in and the keeping of a blow to the fight’s own sphere are shared with Nodens
(`swim_*.py`).

- **The body.** Tripo ended the tail at the waist in an edge that stood out like a belt. The roundness there is evened
  over a hand’s breadth, and the scales thin upward one by one, Tripo’s own texels carried up over the hip. Its own fluke
  is kept and widened by a third; the part made for it is not used.
- **His page is Tripo’s own textures**, baked (`tritons_paint.py`, `swim_page.py`): the brown man, the tail navy down its
  back and paler down the front, the cream shell with its rose lip. The light Tripo painted into them stays (the
  author, 2026-12-24: “yes i want the after”): the wet white on his breastbone and shoulders, the sheen down the tail. Only a
  patch so light that the moon burnt it white is let down, all together; the back of the tail and the fluke, near black as
  generated, are raised off the black of the ground; and the tail is held to steel and navy, which the game’s moon had made
  a loud blue. His eyes, a texel or two each, are drawn. (Overtaken by the last section.)
- **How it moves.** One wave runs through the whole of him, breast to fluke. Tail, fluke and curls are springs in water,
  each coming late and swinging past. At rest he turns the conch over, listens to it, takes it to his lips, thinks
  better of it, and floats looking about him. The one-footed things of a walker (steps, prints, a skid) are none of his.
- **The conch** is in the right hand, rigid, its point past the thumb, so that a hand brought to the face has the point
  at the lips. He blows with both hands to it and his cheeks full, and the note pushes him back.
- **What leaves it** was to be the painted conch thrown. It is a knot of air and spray now (`blast`, `shotShapesLife.ts`),
  grey-blue, with no light of its own.
- **He dies** as the sheet says, and the shell rolls out of the open hand.

What is not as the paper had it: the fluke is the body’s own, and the picks end where the blow does. The skeleton is as
planned: ten bones of tail, six of fluke, four locks of hair.

## Proof pictures (photographed in the running game)

- [tritons_turn.png](tritons_turn.png): his four sides by moon and by lantern, and beside his sprite
- [tritons_clips.png](tritons_clips.png): at rest with the shell, swimming, turning, reeling, dying
- [tritons_blows.png](tritons_blows.png): the eight blows at the frames they strike

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`tritons`, `tritons_conch_896` (896 px); 2048 px a side where
nothing else is said), on one sheet of 2048 × 2944: 1258 texels to the metre where the baked page had 128. The few triangles that no cut could put right, 3 %
of its surface, wear a picture sampled anew from the originals' own colours (`tritons_laid.jpg`). Cut along the pictures' islands, its three levels have 8,924
/ 3,832 / 1,790 triangles (they had 5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 845 kB (was 535). Put right on
the generator's own picture, at its full size and no further than this (`tools/creatures/mends/tritons.py`): “a man to the hips”, and a man's face, by which
an ally is told from a foe (his sheet). The generator set a lamp to his left: the one eye came a white ball with two moons in it, the other half of his face
was lost in brown, and the shade under his nose was a scab. The shade is lifted by half, the eyes are two of one kind, dark, a light in each, and beneath his
nose is a plain shadow. And his tail ended at the waist in a line, as a belt does: its own scales go on over the hip now, each whole, fewer and fewer, “scales
thinning” (his sheet); the bare place on the back of it has the scales of its front.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

His tail is mended too. His fluke, and the tail behind him, came near black where no lamp of the generator's fell, and were lost against the ground: they
are raised to the steel and navy of the scales before him, each ray and scale kept; the gleam down the front is not touched. Nothing of him is painted by
his painter any more, and nothing is lit.

The scales went on over the hip on the old page and ended in a line on the generator's picture. They go on again (`_hip` in the mend): a net of 34 round him,
each scale of the colour the tail has as far under the waist, all of them at the line and fewer the higher, farther up on the flanks than on the belly. The bare
blue place on the back of the tail has the net of the front's scales, in the light and the blue it had (`_back`).
