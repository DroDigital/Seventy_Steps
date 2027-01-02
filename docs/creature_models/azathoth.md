# 81. Azathoth

[Phase 20 attack review](../CREATURE_REVIEWS.md#81-azathoth) · `azathoth` · horror · built (Phase 20d)

[The Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) names him first: “that last amorphous
blight of nethermost confusion which blasphemes and bubbles at the centre of all infinity—the boundless daemon-sultan
Azathoth, whose name no lips dare speak aloud, and who gnaws hungrily in inconceivable, unlighted chambers beyond time
amidst the muffled, maddening beating of vile drums and the thin, monotonous whine of accursed flutes”; and once more,
“black Azathoth gnaws shapeless and ravenous”. [The Haunter of the
Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx) has his court: at the centre of Chaos “sprawls the
blind idiot god Azathoth, Lord of All Things, encircled by his flopping horde of mindless and amorphous dancers, and
lulled by the thin monotonous piping of a daemoniac flute held in nameless paws”. [The Dreams in the Witch
House](https://www.hplovecraft.com/writings/texts/fiction/dwh.aspx) has the “curiously environed black throne” and “the
spiral black vortices of that ultimate void”; [The Whisperer in
Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx) “the monstrous nuclear chaos beyond angled
space”; and the [sonnet](https://www.hplovecraft.com/writings/texts/poetry/p289.aspx) “the vast Lord of All in darkness
muttered / Things he had dreamed but could not understand”, while “shapeless bat-things flopped and fluttered / In idiot
vortices that ray-streams fanned”.

He has no form, and still there are verbs for him: he sprawls, bubbles, gnaws, mutters, dreams.

| The tale says | The sprite says | The model does |
|---|---|---|
| “black” | Violet and pink. Frames 2358, 2371, 2367, 2363, 2364, 2563. | **Black.** The violet is only what shows through where he opens. |
| “amorphous”, “shapeless” | A heap of ropes with an outline | **A heap that does not keep still long enough to have one.** |
| “sprawls” | Sits up in a mound | He has run out over his own steps and the floor. The throne behind him is empty because he could not be on it. |
| “bubbles” | None | He boils, slowly. Domes as big as a house rise, thin, and break. |
| “gnaws hungrily”, “ravenous” | No mouth | **Mouths**, that open where a bubble broke, close on nothing, and heal. |
| “blind” | No eyes (right) | None, ever. |
| “spiral black vortices”, “nuclear chaos” | A dark starry hollow | Keep it, and make it the middle of him: a slow whirl of black with a light very far in. |
| “muttered” | None | A voice under everything, that is about to be words. |

## Body, contact and motion

**H / R / aim** 30.000 / 15.000 / 6.000 m, `k` 15.789 (√k 3.974). 15,075 HP, 5,000 poise, damage 26, speed 0.5 (he does
not move), aura 10, sanity damage 5. Gore `none`; `signatures/azathoth.ts` keeps him blind: he answers a shot or a
sprint, and in the last phase a roll or a swing. About 220 bones: a base of thirty lobes, four domes, eight mouths of
four, twelve ropes of eight, the whirl.

He is asleep, and it is a bad sleep. Swells begin in the middle and take four seconds to reach the rim. The top is
always sliding down and being pushed up. Nothing on him looks at anything, and nothing he does is aimed. Morphs carry
the bubbling; the whirl and the light in it are the game’s own shader (the brief, §4). Connect `whirl`, `mouth_0` to
`mouth_7`, `ropes`, `domes` and `rim` to the blows in §81.

- **The light comes out of him only when a blow does.** Between blows he is a darkness against a darkness, edged by the
  small cold light that goes round from dancer to dancer.
- **What is his is out of him.** The beats, the spiral and the scatter are laid from his rim outward, over a court 44 m
  across its half. They must be seen to leave him: a rope goes down into the floor here and comes up there.
- **The court plays its part.** The dancers, the flutes and the drums stand in `azathoth.ts` already, still. Four blows
  and two links are theirs, so they need to move on them (decision 8).
- Reachable: the skirt of him is 1 to 2 m thick along the whole rim, and what is struck there is flesh of a sort.
- One 2048 px page is coarse over 30 m. Lay the lobes of the skirt over the same part of it, again and again.

A killing blow leaves no blood; a bubble breaks and there is nothing in it.

**How he is heard:** the drums, muffled; the pipes, which here come from the flutes and not from him; the bubbling, very
low; the gnawing, near the rim, wet and patient; and the muttering. The bat goes.

Current note: “The blind idiot god Azathoth, at the centre of ultimate chaos in a black void. The piping of the flutes
is what keeps its dreaming in time.” Good; add his own verbs: “It gnaws, and mutters what it dreamed and could not
understand.”

## Shots and phases

- `cutscenesBoss.ts` keeps its 4.4 and 3.6 s and its caption. The black throne, empty; the shot does not find him until
  one sees that the floor before the throne is moving. At 0.4 “It does not see you. It does not need to.” At 3.6 the
  whirl opens and the stars in it are not the sky’s. Named at 4.8.
- **At 72% the drums stop being muffled** (`darkness`). The little light on the dancers’ heads goes out all round, one
  by one. He is heard to turn over. When it is lit again he lies nearer. He has not moved. There is more of him.
- **At 45% he opens** (`camera_warp`). All the mouths open at once, all round, and nothing comes out, and then the whirl
  comes up from the middle to the top and one sees down it. Three seconds.
- **At 20% he is nearly awake** (`arena_reconnect`). The flute stops for one bar. Everything stops: dancers, drums,
  bubbles. In the silence one word is almost made out. Then the flutes begin again too fast, and the last phase has
  their time.
- None of it wounds him: no blood. The floor’s fractures stay his signature.
- **The fall** (`bossDeathsDeep.ts`) stays: he boils, the drums slow and stop, the dark closes. “The flutes grow thin.”
  He is not dead. He sleeps better. Keep the epitaph.

## Invented, fitting

The mouths’ being many, and opening where bubbles break, joins two of the tale’s verbs and is ours. So is his having
spread since the throne was made. The dancers’ number and their faces are the game’s own, and are there already.

## Page and paint

He wears the pictures his pieces were generated with, mended (the last section). Black as tar is, that shows brown
at its thin edge; a skin on it like cooled milk, wrinkled where it slides; the mouths’ insides a dead violet, their gums
without teeth at first and with too many later. In the whirl deep violet, then white, very small. No pink, no eyes, no
stars on the skin.

## Reference synthesis (2026-12-23)

Looked for on two sites with six queries: 684 results, 450 kept to look through. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| nightserpent | [Azathoth](https://www.deviantart.com/nightserpent/art/Azathoth-285374787) | a wall of bubbling lumps with open running mouths, a horned piper small before it, a lit hole above. This is he |
| Jennifer Swann | [Azathoth the Outer god](https://www.artstation.com/artwork/18Ar4Z) | a boil of half-made shapes with no outline |
| CursedFreak | [Azathoth](https://www.deviantart.com/cursedfreak/art/Azathoth-373177145) | a whirl of holes in red smoke and not one feature |
| KingsOfEvilArt | [Azathoth, Nuclear Chaos](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Azathoth%2C-Nuclear-Chaos-719589861) | a pitted world of flesh with its dancers about it |
| Loïc Muzy | [azathoth](https://www.artstation.com/artwork/OyLovg) | froth and threads round a black middle; no edge to the picture |
| Neriak | [Azathoth](https://www.deviantart.com/neriak/art/Azathoth-855903384) | flesh all holes, mouths in some of them |
| Sandro Fazlinovic | [Azathoth](https://www.artstation.com/artwork/PoO9Lo) | a perfectly black centre and rings of teeth about it |
| Richard Luong | [Coming of Azathoth](https://www.artstation.com/artwork/3eezB) | he is hardly in it: a crowd, arms up, before a light |
| Elnazareno | [Azathoth](https://www.deviantart.com/elnazareno/art/Azathoth-97918092) | a cloud among stars with something like ribs inside |
| Satibalzane | [Azathoth](https://www.deviantart.com/satibalzane/art/Azathoth-720914555) | a light clotting in a great dark |
| Jason Engle | [Azathoth](https://www.artstation.com/artwork/DxGn8E) | rocks going round him: the centre of things |
| Kirati Sattayaphisut | [Azathoth](https://www.artstation.com/artwork/28kW8K) | ropes lying over a mouth |
| hawanja | [Azathoth, the Blind Idiot God](https://www.deviantart.com/hawanja/art/Azathoth%2C-the-Blind-Idiot-God-725471045) | lumps upon lumps, close to |
| TentaclesandTeeth | [Azathoth Rising](https://www.deviantart.com/tentaclesandteeth/art/Azathoth-Rising-413739462) | a cold light inside a hollow of flesh |

**What they share, read against the tale:**

- **A dark middle and no edge** (Loïc Muzy, CursedFreak, Jennifer Swann, Sandro Fazlinovic).
- **Lumps on lumps** (nightserpent, hawanja, KingsOfEvilArt), so that no size can be told until something small is
  beside them.
- **Eyes**, in most of them. “Blind”; left out, every one.
- Most let him float, a world among worlds. In the tale he “sprawls”; ours lies down.
- **What makes it frightening.** He is what everything is for, and he is eating in his sleep.

Draft Tripo prompt for Azathoth (nothing was generated until the author had decided)

> A gigantic shapeless black heap of boiling living matter sprawled over the ground, very wide, seen whole from the
> front: rounded lobes piled on lobes and sliding down each other, some swollen into huge smooth thin-skinned bubbles,
> one collapsed into a crater, the edges spread out flat and thick like tar. Among the lobes several large wrinkled
> toothless mouths of different sizes, some closed, some open. Thick blunt ropes of the same matter lie over it. At its
> middle one deep round spiral hollow. Tar-black, wrinkled skin like cooled milk, dead violet inside the mouths.
> Mindless, hungry, sleeping, enormous, realistic. No eyes, no face, no head, no limbs, no suckers, no stars, no throne,
> no glow, no base.

## Tripo

Four generations, and one more that was refused at the door and made nothing (`s20-azathoth-dome-a1-20261224`, stopped by Tripo AI’s
content check; reworded as `a2`). All are settled and all are kept: every first picture was one that could be worn. Text to model, family
`hd`, `v3.5-20261108`, textured, none rigged. Each prompt was sent exactly as it stands here.

**`s20-azathoth-mass-a1-20261224`**, **kept, the mass**. Laid twice: the sprawl, and the smaller one heaped on it, whose hollow is the whirl’s. Task `01a2a754-2457-7c94-8e99-f2d975589dc0`, model `01a2a756-0a5b-7bcd-9d95-fb5fad500573`, GLB export `01a2a756-9ed6-7c76-be8a-42ac60323769`.

> ONE GIGANTIC SHAPELESS BLACK HEAP OF BOILING TAR-LIKE LIVING MATTER SPRAWLED OVER THE GROUND, a single isolated mass, three times as wide as it is tall, round in plan, seen whole. Many heavy rounded lobes of very different sizes piled on lobes and sliding down each other like slow lava, some swollen into big smooth taut domes, two of them collapsed into round craters with thick wrinkled rims. In the middle of the top ONE WIDE DEEP ROUND SPIRAL HOLLOW, like a whirlpool frozen in black tar, its walls wound round and down into the dark. All round the outer edge the mass has run out flat and thick over the ground in broad overlapping tongues. The skin is wrinkled in fine folds like the skin on cooled milk wherever it slides, stretched smooth over the domes. Every side is the same, no front and no back. Tar black, brown only at its thinnest edges. Mindless, enormous, asleep. Realistic, cosmic horror. No base.

Negative: eyes, eyeball, face, head, mouth, teeth, tongue, nose, ears, arms, hands, legs, feet, human, animal, tentacles, suckers, octopus, snake, tail, wings, horns, hair, fur, scales, spikes, rock, grey stone, volcano, mountain, trees, plants, mushroom, coral, throne, statue, stars, glow, light, lightning, fire, red, pink, purple, blue, green, gold, blood, gore, bone, skull, water, puddle, cube, stone base, pedestal, stand, plinth, floor tile, cake, chocolate, bubbles of glass, cartoon, cute, toy

**`s20-azathoth-mouth-a1-20261224`**, **kept, a mouth**. Laid eight times. Task `01a2a754-27cf-7792-9755-62fa79251571`, model `01a2a755-d859-7b4c-b6a2-acec3a6953e8`, GLB export `01a2a756-a06f-74ed-8cca-52885ebf7971`.

> ONE SINGLE HUGE ROUND TOOTHLESS MOUTH ON ITS OWN, a single isolated part, facing the front, wide open: a thick heavy ring of wrinkled black skin like the drawn-up neck of a leather sack, deep folds running in toward the opening all round, and inside it a deep smooth round throat that goes straight back into the dark, ribbed in rings like the inside of a lamprey but without any teeth. The outer rim spreads out flat and wide behind into a broad round skirt of wrinkled tar-black skin. Nearly round, a little wider than tall. Outside tar black, wrinkled like the skin on cooled milk; inside the throat a dull dead violet-grey, wet. Mindless, hungry, very old. Realistic, cosmic horror. No base.

Negative: teeth, fangs, tusks, tongue, human lips, red lips, lipstick, face, head, eyes, nose, chin, jaw, ears, beard, hair, worm body, tentacles, suckers, arms, legs, flower, petals, rose, shell, horn, trumpet, bowl, vase, pot, pipe, tyre, wheel, donut, glow, light, red, pink, orange, gold, blood, gore, bone, skull, metal, stone, stone base, pedestal, stand, ground, cartoon, cute, toy

**`s20-azathoth-rope-a1-20261224`**, **kept, a rope**. Laid twelve times. Task `01a2a754-2b42-78da-9531-c73e6b53307a`, model `01a2a755-3a25-7c9d-8161-a5ee6147b045`, GLB export `01a2a755-7b46-7a24-9d65-8451dc79cfde`.

> One single very long thick blunt rope of black tar-like living matter, on its own, a single isolated part, standing perfectly straight upright, ten times as long as it is wide: a heavy soft cylinder, thick at the bottom and a little thinner at the top, its top end rounded and blunt like a thumb. The skin is wrinkled across in loose sagging folds and twisted slowly round itself like wet clay that was wrung, with a few big smooth swellings along it as if bubbles were stuck under the skin. Tar black, brown at the edges of the folds, like the skin on cooled milk. No front and no back. Mindless, heavy, old. Realistic, cosmic horror. No base.

Negative: suckers, octopus, tentacle tip, pointed tip, curl, spiral, snake, snake head, worm face, eyes, mouth, teeth, head, hand, fingers, claw, foot, arm, leg, human, tree, trunk, bark, branches, roots, leaves, vines, braided rope, hemp rope, cord, knots, hose, pipe, metal, stone, candle, horn, bone, glow, light, red, pink, green, blue, gold, blood, gore, stone base, pedestal, stand, ground, second rope, cartoon, cute, toy

**`s20-azathoth-dome-a2-20261224`**, **kept, a dome**. Laid four times. Task `01a2a754-6314-7a01-901e-06665585ca33`, model `01a2a756-4167-709a-89d0-3778c92b321c`, GLB export `01a2a756-a21a-7c65-87e6-8730f9cfdbf4`.

> One single huge bubble of boiling black tar, on its own, a single isolated part, seen from the side: one great smooth round dome of black tar, a little more than half a ball, stretched thin and faintly brown at its top, with a few faint darker lines running over it, and all round its foot the thick tar it rose out of is pushed up into three or four heavy wrinkled rolls like a collar, which spread out flat and wide at the bottom. Tar black at the foot. Round, the same from every side. Heavy, about to burst. Realistic, dark fantasy. No base.

Negative: eye, pupil, face, mouth, teeth, egg, mushroom, helmet, hat, brain, jellyfish, tentacles, glass ball, crystal ball, soap bubble, transparent, planet, moon, pearl, cake, pudding, chocolate, nest, rock, metal, glow, light, red, pink, green, blue, gold, stone base, pedestal, stand, plinth, cartoon, cute, toy

## Built (Phase 20d, 2026-12-24)

Built and drawn under `?models` and `?spawn=azathoth`: 33,760 / 19,032 / 5,800 triangles, one page of 2048 px, 174 bones, 34 clips, 8.5 MB. The
mass laid twice, eight mouths, twelve ropes and four domes are Tripo's; they are joined, weighted, painted and moved in this repository
(`tools/creatures/creatures/azathoth*.py`).

- **His colours are the ones Tripo made him with**, wet blue-black with rust at the torn edges; the light Tripo painted into them stays, its highlights
  with it (2026-12-24), and the pieces are brought to one brightness. Only the domes' orange heat is drawn in, and the mouths’ insides, their dark and their teeth are laid over. (Since 2026-12-28 the pieces are not brought
  to one brightness, and all of this is done on the generator's own pictures: the last section.)
- **He boils.** A wave goes out from the middle of him to the edge every four seconds, and each of his 42 lobes, knobs and domes swells and is
  heaved out as it goes under; every clip is laid on that, and he boils harder in each part of the fight.
- **The whirl** in the hollow of the heaped part is the game's (`src/render/shaders/whirl.ts`): two depths of three arms, near black between them, a dead
  violet along them, and far down, very small, white. When it looks out it lights what is about it. No eye is in it.
- **What edges him** is a little of the sky behind him, on his rims and the brows of his folds, for he is wet, and a small cold light that goes round
  him (the same shader). Without it his front was one flat black in his own court.
- **The mouths** mutter, each at its own pace. From 45% they stand wide, and the teeth are seen: painted, far in, three rows.
- **The ropes** lie out over him and the floor, and five stand behind the whirl. They go down through the floor for `rift_tentacles`, and are blown
  back from the light.
- **His court plays its part** (`src/render/courtTime.ts`, `courtPlays.ts`): the thirteen come down as their stamps break, the drums are struck, the
  flutes lean in as the sound goes out, and they dance a little faster in each part of the fight. At 72% their lights go out one by one; at 20%
  all of it stops for a bar.
- **He comes** as a floor that is moving, then as a heap, and the whirl opens last. **He goes** as he came: he sinks, and it goes dark.

Guard break and parried borrow the stagger. His blows are `src/data/attacks.ts`' own; his health, poise and damage are not changed.

Looked at in the running game, in his own court: standing, his main blows, the changes at 72% and 20%, and the fall. **Not judged:** how he and his court
sound, his blows against a real player, and his cost on a real GPU (the largest page and the most bones of any horror, and a court that moves).

**Seen by other lights than his court’s** (2026-12-24): in the arena his edge took the mist’s blue and he stood there pale. The cold light on his edge follows the
dark about him now and no bright mist, he gives back six tenths of what falls on him, half drained of its colour (`KEEPS` in `whirl.ts`), and he takes a fifth of
his realm’s colour. In his court’s deep night he takes more of what little sky and moon there is (`NIGHT_READ`), so his folds can be made out: he stands far
beyond any lantern, and the author had said of his old picture that it was barely visible.

![In his court, standing](azathoth_game.png)
![Put to sleep, before that](azathoth_fall.png)

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`azathoth_mass`, 2048 px a side), on one sheet of 4096 × 3952: 36
texels to the metre where the baked page had 27. The pieces laid on it many times, and the triangles that no cut could put right, 58 % of its surface, wear a
picture sampled anew from the originals' own colours (`azathoth_laid.jpg`). Cut along the picture's islands, its three levels have 55,706 / 39,256 / 17,890
triangles (they had 33,760 / 19,032 / 5,800); shape, bones, clips and hurt shapes are as they were. The file is 7,293 kB (was 8,552). What no generator made
of it, 3 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its
full size and no further than this (`tools/creatures/mends/azathoth.py`): “the monstrous nuclear chaos beyond angled space which the Necronomicon had
mercifully cloaked under the name of Azathoth” (The Whisperer in Darkness). “blasphemes and bubbles at the centre of all infinity” (The Dream-Quest of Unknown
Kadath): of his bubbles one side came the tan of a drum-skin with a fire inside, the other its shadow, and the whole a dull grey ball. It is his own black,
drawn tight, its pits and stains as they were and each with a wet edge; the light lies broad on the third of it that looks up and out of him, as on black
glass, with one harder gleam in it and a streak under that; where the light runs out the tar shows brown, and low down stands the pale of the horizon. (Until
2027-01-02 it was a third lighter with one gleam alone, then black with a spot and a streak: in the game both were the dullest thing on him from ahead, where
his old domes had been half white.) “who gnaws hungrily in inconceivable, unlighted chambers beyond time” (The Dream-Quest of Unknown Kadath). The gum came
the pink of a living mouth: “the mouths’ insides a dead violet” (his sheet); and it goes down into nothing.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The generator was asked for a mouth without teeth, and the teeth are painted into its picture at the picture's own size: three rows that lie back along the gum, ivory
and brown at the root, no two alike and here and there one missing. Behind them the throat goes to black. The mass and the ropes are let up a little and their gleams
more, and the rust is gone from the mass.

The painter has only what shows at the bottom of a throat: each mouth stands with its lips over whatever of the heap, a dome or a rope lies behind them, and that would
be seen down it as light as it is outside. What is dark there is told by lines of sight, from all about him, near and far (`azathoth_throats.py`): a place seen between
the lips and from nowhere else is swallowed; one that is seen from without as well keeps its light. The domes, the
mouths and the ropes are laid anew (`ANEW`), for each lies on him many times.
