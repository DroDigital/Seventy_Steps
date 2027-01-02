# 75. ’Umr at-Tawil

[Phase 19 attack review](../CREATURE_REVIEWS.md#75-umr-at-tawil) · `umr_at_tawil` · outer god · built (Phase 19c)

[Through the Gates of the Silver Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx), by Lovecraft and E.
Hoffmann Price, shows him past the First Gate. He “occupied no pedestal, but … seemed to glide or float over the cloudy,
floor-like lower level. It was not exactly permanent in outline, but held transient suggestions of something remotely
preceding or paralleling the human form, though half as large again as an ordinary man.” It was “heavily cloaked … with some
neutral-coloured fabric; and Carter could not detect any eye-holes through which it might gaze. Probably it did not need to
gaze”. He speaks “to his mind without sound or language”. He makes a sign “by certain motions of his robe which may or may not
have involved the lifting of an arm or some homologous member”.

Later he holds “some object clutched in the outflung folds of his robe”: “a large sphere or apparent sphere of some obscurely
iridescent metal”. He “put it forward”, and there is “a suggestion of chanting”, and it “gleamed up into a cold, pulsating
light of unassignable colour”. At the end that glow is “petrifiedly fixed and unpulsating”, and “a potent nimbus … blazed
frozenly over the shrouded skull of the terrible Guide”. The *Necronomicon* calls him “the Most Ancient One”, “the Prolonged of
Life”, and warns every reader off him. Carter finds “no horror or malignity in what he radiated”.

That is the whole of his fight, in the order the game already has it: the sphere, the ritual, the light that stops.

| The tale says | The sprite says | The model does |
|---|---|---|
| “heavily cloaked … could not detect any eye-holes” | A hooded robe with a strip of cloth hung over the face. Frames 2434, 2447, 2443, 2567, 2439, 2440. | **One cloth with no opening in it.** It goes over the head, down and round, and has no hood, no veil, no front seam. |
| “some neutral-coloured fabric” | Charcoal | A grey that is no colour, paler than the sprite’s, and takes the hue of whatever light is on it. |
| “half as large again as an ordinary man” | The size of his capsule, 3.6 m | 2.7 m of him, off the ground, and the nimbus over that to 3.6 m (decision 9). |
| “not exactly permanent in outline” | A robed man | The shape under the cloth goes on changing, slowly: a shoulder where there was none, a head a little too long, then not. |
| “may or may not have involved the lifting of an arm” | Two wide sleeves | No sleeves and no hands. A fold is thrown out, and there may be something in it. |
| “a large sphere or apparent sphere” | None; the entry gives him a staff | **The sphere**, clutched in the outflung folds, half a metre through. No staff: the sceptres are his Companions’ (decision 8). |
| “A potent nimbus” | None | From 60% on, over the shrouded head. |
| “seemed to glide or float” | Stands | Floats. The hem never touches the floor and nothing is seen under it. |

## Body, contact and motion

**H / R / aim** 3.600 / 0.800 / 2.160 m, `k` 1.895 (√k 1.377). 6,350 HP, 2,000 poise, damage 86, speed 3 m/s, aura 8, sanity
damage 18. The cloth hangs from 3.0 m to 0.3 m, 1.6 m across at the foot, and the nimbus fills the capsule above it. Where a
blade goes, between 1 and 2 m, there is cloth all round. About 120 bones: a spine of eight, six that are shoulders, hips or
whatever they are that minute, twelve chains of five round the skirts, two long folds of eight that hold the sphere, the
sphere.

He glides at 3 m/s with no step and no lean. He starts and stops as if speed were something he had thought better of. The cloth
under him trails a moment late and then hangs straight, and the change of outline never quits: about eight seconds from one
suggestion to the next, and always while you are looking somewhere else on him. When he turns, there is no front to turn. The
sphere comes round, and that is his front. Connect `shroud`, `folds`, `sphere` and `nimbus` to the blows in §75.

- **He must not be another robe.** Hastur is an empty hood in yellow strips; the High Priest a lump in silk. ’Umr is smooth,
  closed and quiet, and something is plainly inside.
- **He can be suddenly elsewhere** (`time_skip`, both phases), never in the last 24 frames before a blow. Show it as the tale’s
  time does, “no hint of what we recognise as motion and duration”: he is there, he is here, and the cloth is already hanging
  still.
- **From 60% the floor goes** (`hidden_platforms`): a void that hurts, but for six platforms seen by those with insight. He
  floats over it as he did over the floor. Look at him from a platform’s edge at 10 m.
- **Solid to his rim**, all round, at any height a blade goes.

He does not bleed (`gore.ts`, `none`). The cloth is cut and there is light behind it, and the cut closes.

**How he is heard:** no throat. His recorded lines stay; they are what he puts in the mind. Under them the “low, pervasive
half-impression of sound” that “seemed to be rhythmic even though” it “followed no rhythm of earth”, and the sphere’s cold hum
from 60%. The wail goes, for he has no malice and is not hurt.

Current note: “ancient beyond comfort. He opens the last door for those who have paid.” It says nothing of his looks and the
tale is not against it. Keep it.

## Shots and phases

- `cutscenesMore.ts` gives 3 / 3 / 2.4 s, the white, the bell at 0.7, the choir at 3.2. As the white goes there is no one, only
  a length of cloth hanging in the air by its middle. It is filled from inside, not all at once, and not as a man would fill
  it. He is told by the mind, not by the mouth: “Few who pass this way know me.” Named at 5.6.
- **At 60% he begins the ritual** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). The folds open and the sphere is
  put forward, higher than your head. The chanting starts from no side. The cloth sways to it, off any beat you can find. The
  metal goes dull, then deep, then lights from within, cold, changing colour as it beats and never stopping long enough on one
  to be named; and where the light falls the floor is not there. The nimbus comes up over the head. The seals and his Companion
  belong to this phase. Nothing has wounded him.
- **At 25% it stops.** The light stands still in the middle of a beat, the nimbus blazes and does not flicker, the cloth hangs
  as if carved. He lets the folds fall and does not strike again (`umr_yield`). It is the most frightening he has been, and he
  is offering you something: walk up to him and he opens the Gate (`systems/signatures/umr.ts`).
- One body. The nimbus and the sphere’s light are forms (light), laid over the mesh and shown by phase.
- **The fall**, for who strikes him all the same, stays: “the veil is yours to lift”, the cloth comes down over nothing, and
  its empty folds settle in the light of the Gate. The sphere is not among them. Keep the epitaph.

## Invented, fitting

Most of him the tale will not say, and the model leaves it unsaid. Ours are the count of the folds, the pace at
which the outline changes, the colour’s slow round, the 0.3 m he floats, and that the cloth heals. That he fights at all is the
game’s: the tale’s Guide opens a door for a man who asked. Every blow of his is made of what he holds or how he moves: the
sphere put forward, its light, the hexagons of the thrones on the floor. His staff was a staff because somebody who guides
should have one.

His Companions, `ancient_ones`, are called up from 60%. They are the horror of a later realm, the Pale Lattice, and stayed
the sprite they were until it was reached (decision 10): they have a body of their own since 2026-12-24 (Phase 20c).

## Page and paint

Its pictures and its triangles are told in the last section; nearly all of him is cloth. One pale grey with a breath of warmth in it, deep grey in the
folds, without a seam, a hem or a stain; it is not old and it is not new. The sphere a dark metal with a film of
colours on it, as oil has. The light the pale of his own blows (`bossAttackTheme.ts`), its hue going slowly round and never far
from white: none of the game’s warning hues may be read in it. Nothing on him is lit until 60% but in a blow.

## Reference synthesis (2026-12-23)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with eighteen queries on each: 627
different results. **Ten artists were found who name him**; clear pictures by two more, of Yog-Sothoth veiled and holding a
sphere, were studied with them, and are marked. All are kept in the scratchpad, never committed.

| artist | picture | what it shows |
|---|---|---|
| Joseph Diaz | [H. P. Lovecraft’s ’UMR AT-TAWIL](https://www.artstation.com/artwork/XNl00) | a white veil over the whole figure, head and all; thin branching hands |
| KingsOfEvilArt | [’Umr at-Tawil](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Yog-Sothoth---%27Umr-at-Tawil-373369563) | cloth wound over everything, face and all, thrown wide in folds, a whirling sphere at the end of one, no feet. The nearest to the tale |
| Noldofinve | [Tawil At-U’mr](https://www.deviantart.com/noldofinve/art/Tawil-At-U%27mr-409901891) | a veiled figure like a worn stone among stones |
| MalakiaLaGatta | [.Umr-At-Tawil.](https://www.deviantart.com/malakialagatta/art/.Umr-At-Tawil.-523090834) | flat cloth where the face is, a sign on its brow, a broken gold ring behind |
| Astanael | [Umr Al Tawil](https://www.deviantart.com/astanael/art/Umr-Al-Tawil---Avatar-of-Yog-Sothoth-708697735) | robed and veiled, a halo of signs, an arch |
| Davesrightmind | [Umr At-Tawil](https://www.deviantart.com/davesrightmind/art/Pathfinder-Bestiary-6-Great-Old-One-Umr-At-Tawil-677955473) | a robe whose foot comes apart into bubbles |
| RadStarsaur | [Umr At-Tawil](https://www.deviantart.com/radstarsaur/art/Umr-At-Tawil-900302194) | an emblem: robed, ribbons, spheres about him |
| CthulhuCultist | [Yog-Sothoth, the White Key](https://www.deviantart.com/cthulhucultist/art/Yog-Sothoth%2C-the-White-Key-196896829) | an empty hood, a cloak over spheres |
| YoteMan | [Through the Gates](https://www.deviantart.com/yoteman/art/Through-the-Gates-142258698) | a vast hood full of eyes behind a carved slab, Carter small below |
| rasec-dragon-91 | [Umr at tawil y Proto shoggoth](https://www.deviantart.com/rasec-dragon-91/art/Umr-at-tawil-y-Proto-shoggoth-870431383) | a tall narrow hooded robe, the sleeves joined |
| Cerebr4l (another subject) | [Yog-Sothoth Knows the Gate](https://www.deviantart.com/cerebr4l/art/Yog-Sothoth-Knows-the-Gate-648522160) | a shrouded white figure from behind, lifting a black sphere to an eclipse: the closest in mood |
| vehredt (another subject) | [All-in-One and One-in-All](https://www.deviantart.com/vehredt/art/All-in-One-and-One-in-All-345941723) | veiled over the eyes, a glowing sphere held before the breast |

**What they share, read against the tale:**

- **A face covered, not hidden** (Joseph Diaz, KingsOfEvilArt, Noldofinve, MalakiaLaGatta, Astanael). A hood hides a face; a
  cloth over the head says that there is one and that you are being spared it. The model takes the cloth.
- **The sphere** (KingsOfEvilArt, Cerebr4l, vehredt, RadStarsaur). It is the one thing the tale puts in his keeping, and it
  gives him a front.
- **A light behind the head** (MalakiaLaGatta, Astanael), which is the nimbus, and waits for its time.
- **No feet** (KingsOfEvilArt, Davesrightmind, Cerebr4l).
- **Hands, eyes, bubbles, tentacles** (Joseph Diaz, YoteMan, Davesrightmind). The first the tale leaves in doubt, and so does
  the model. The rest belong to what he guards.
- **What makes it frightening.** He means you no harm. He is very old, he is under there, and the shape of him has just changed.

Draft Tripo prompt for ’Umr at-Tawil (accepted 2026-12-23; what was sent is under [Tripo](#tripo))

> A tall ancient presence completely covered by one single seamless piece of heavy plain grey cloth, seen whole from the front:
> the cloth lies over the head like a shroud, unbroken, with no opening, no hood and no face, only the vague suggestion of a
> long head and of uneven shoulders underneath, and falls in deep quiet folds to a narrow hem that hangs free above the ground
> with nothing beneath it. At the breast two great folds are thrown forward and curve together as if to cradle something large
> and round; the hollow between them is empty. Symmetrical front-facing pose. Solemn, silent, immeasurably old, realistic. No
> face, no eyes, no eye-holes, no hood, no hands, no arms, no feet, no staff, no crown, no tentacles, no jewellery, no light,
> no base.
>
> Parts: one sphere of dark metal, smooth, faintly uneven; one long heavy fold of the same grey cloth, if the body’s two are
> poor.

## Built (Phase 19c, 2026-12-24)

Built and drawn under `?models` and `?spawn=umr_at_tawil`. 16,835 / 7,999 / 3,493 triangles, 122 bones, 46 clips, 3.0 m to the
crown and 3.6 m with the nimbus (`umr_*`, tools/creatures/creatures). One 1024 px page at 148 texels to the metre, and a
second for one square foot of him (both, and the triangles, overtaken by the last section). Every piece is Tripo’s and was made alone, none rigged.

**There is no one in it.** One cloth hangs from a crown to a hem that never touches the floor, and it has no opening. A spine
of bones carries the length of it, twelve chains its skirts, and six bones with nothing on them push it out from within: a
shoulder where there was none, a head a little too long. They go round on a clock of their own of forty seconds, which no blow
breaks off, one suggestion to the next about every eight.

**The light is in the metal.** The sphere is dull until something wakes it: a film of dark colours as oil has, deep, and then
lit from within. It beats at four rates of which none divides another, so that nobody can find its time, and its colour goes
round and never far from white. The cloth near it, his halo at a distance and the cut in his cloth take their light from the
same number. In the last phase it stops in the middle of a beat.

**The face.** When he regards you the folds smooth out of the cloth over his head and it is drawn close on something: a brow,
two sunken places, a long nose. It is the one unbroken cloth throughout. It is there for someone who stands close, by lantern;
from five metres off the cloth has only gone smooth. When the look is over it was folds.

- **How he is met** (`arrive`, 430 frames): no one, only a length of cloth hanging in the air by its middle. It is filled from
  inside, from no one end, and not as a man would fill it. The folds come forward last, and there is something in them.
- **He glides**: no step, no lean and no footfall, and the cloth a moment behind him. When he turns the sphere comes round
  first.
- **He speaks with the cloth** (`speak`, laid over whatever he does, as loud as his voice is): “certain motions of his robe”.
  It fills and lets go with each word, and a fold is raised beside the sphere as if there were an arm in it, and then the
  other.
- **His blows are made with what he holds.** After `umr_step` the folds put the sphere at your breast, and he comes with it.
  `umr_light` goes level out of it; for `umr_arch` it is carried round in one outflung fold. For the seals it is let down to
  the floor, and for a Companion it is held up.
- **At 60% the ritual** (`phase`, 216 frames): he gathers in, and the sphere is put forward, higher than your head. It wakes,
  and the nimbus comes up behind his head out of the dark. The cloth sways to a chant that keeps no time.
- **At 25% it stops** (`phase@2`, 190 frames): the light stands still, the nimbus blazes without a flicker, and the folds fall
  from the sphere one after the other. It stays where it was, lit, in the air. He is hung as if carved, and offers no blow.
- **The cut closes.** A blade opens the cloth on the same light, and the slit draws shut in a second and a half. The sphere
  may be struck, for it is metal and it is there; it is never cut.
- **The fall** (`death`, 80 frames): the light goes in and there is no sphere; the nimbus goes out from its root; and the
  cloth comes down over nothing, hem first, fold over fold, the top last. Only then does it fade.

His blows are in `src/data/bossMovesLast.ts`, as the review’s table has them, with today’s health and damage. His fight runs
longer than it did (docs/DECISIONS.md, Phase 19c). Twelve sounds are his own (`public/audio/CREDITS.md`). Guard break and
parried borrow the stagger.

### Tripo

Eight generations (all `hd`, `v3.5-20261108`, text to model, textured), none of them rigged by Tripo. Four are in it. The
author accepted the draft prompt with the decisions. As it stood (`a1`) it brought arms and sleeves, so the folds were made
apart and taken out of the body’s words.

The cloth, **`s19c-umr-body-a4-20261224`**, task `01a2a6d8-827e-7d02-8084-308d0bbc7f45`, model
`01a2a6d9-4a8c-75ae-ad68-7a4d4f43d404`, of which only the outside is kept, for there is nobody in it, and the hem rolled
under:

> A tall narrow ancient presence completely covered by one single seamless sheet of heavy plain grey cloth, seen whole from
> the front, floating upright in the air: the one cloth lies over the head like a shroud and falls straight down on every side
> in long deep quiet vertical folds, unbroken from the crown to the hem, with no opening, no second layer, no hood and no
> face, only the vague suggestion of a long head and of uneven sloping shoulders underneath. The front is smooth and closed,
> the outline a slender bell, a little wider at the foot. The hem is even and hangs free in the air, not touching any floor,
> with only darkness beneath it. Solemn, silent, immeasurably old, realistic, neutral mid grey.

Negative prompt: `arms, sleeves, hands, elbows, crossed arms, holding, ball, second garment, veil edge across the chest, cape
open at the sides, slit, uneven hem, collar, shawl edge, layers, seam, button, belt, rope, face, eyes, eye holes, nose, mouth,
hood opening, feet, shoes, legs, cloth lying on the floor, train, puddle of cloth, base, pedestal, ground, staff, crown, halo,
tentacles, jewellery, embroidery, tattered, torn, light`

The sphere, **`s19c-umr-sphere-p1-20261224`**, task `01a2a6d0-5ffc-7299-ab47-347b238fb13b`, model
`01a2a6d2-12f8-7348-af8f-0092ae075616`, its film of colours left to the game’s light:

> One single large SPHERE of some obscurely iridescent dark metal, on its own. A plain ball, very old, heavy and cold, its
> surface smooth but faintly uneven as if it was never cast nor turned by any tool, with a thin film of dull shifting colours
> lying on the dark metal like oil on black water: deep violet, dim green, slate blue and bronze, all muted. No marks, no
> writing, no seam, no parts. Realistic, solemn, museum piece.

Negative prompt: `base, stand, pedestal, claw, holder, hand, rings, bands, engraving, runes, symbols, letters, planet,
continents, craters, glass, crystal ball, glow, light, neon, rainbow, bright colours, chrome mirror, gold, spikes, holes,
cracks, rivets, buttons, handle, chain`

The fold, **`s19c-umr-fold-p1-20261224`**, task `01a2a6d0-634b-75d2-b0d8-f93effca6b09`, model
`01a2a6d1-81ed-748d-9419-fc5f1f66d90b`, laid twice, the nail it hung from cut away:

> One single long heavy FOLD OF PLAIN GREY CLOTH, on its own, hanging straight down, seen flat from the front: a narrow length
> of thick close-woven woollen cloth about five times as long as it is wide, gathered at the top and falling in three or four
> deep soft vertical folds, its lower end a little wider, rounded and turned slightly inward like the end of a shawl thrown
> over something. The cloth is one neutral grey all over, neither old nor new, without a hem, a seam, a fringe or a stain.
> Realistic, solemn.

Negative prompt: `curtain rod, pole, rings, hook, hanger, clothes, coat, sleeve, scarf fringe, tassel, button, belt, rope,
pattern, stripes, embroidery, tattered, torn, holes, stains, bright colours, person, hand, figure, ghost, stand, base, ground
plate`

The face, **`s19c-umr-face-p1-20261224`**, task `01a2a6d9-2f69-73d1-aaff-5fc5f6d100a5`, model
`01a2a6da-a5b5-7111-a70b-06550b5a20f2`, of which nothing is in him but how far it stands out: it presses the cloth when he
regards you:

> A long ancient head completely covered by one thin piece of plain grey cloth drawn smooth and close over it, like a veiled
> marble statue, seen straight from the front: under the unbroken cloth the brow, the long nose, the sunken closed eyes, the
> high cheekbones and the closed mouth can only just be made out as soft shapes. The cloth is one piece over the crown and
> falls straight below the chin. No opening, no skin seen. Symmetrical, facing forward. Solemn, silent, immeasurably old,
> realistic, neutral mid grey.

Negative prompt: `bare skin, open eyes, eye holes, torn, hood opening, hair, crown, halo, jewellery, hands, shoulders, arms,
body, base, pedestal, embroidery, pattern, seam, helmet, mask edge, horns, light`

Not used: `s19c-umr-body-a1-20261224` (`01a2a6d1-f9ac-7c89-a609-1d8ab6f0479c`), with arms, sleeves and a ball held in them;
`s19c-umr-body-a2-20261224` (`01a2a6d5-3b93-739b-821a-a5d91c5c0bcf`), a hem across the chest; `s19c-umr-body-a3-20261224`
(`01a2a6d7-9bcd-70cb-b1d4-6e7a93be8dc9`), open at the sides like a cape; `s19c-umr-fold-p2-20261224`
(`01a2a6d5-5615-779c-b005-2ef8e076b702`), a curtain on a rod. The bodies `a2` to `a4` have one prompt, and only what is kept
out of them differs.

## What I could not judge

His sounds by ear: the twelve recordings were chosen from their pictures and timed by his frames. His fight in the hand: I
have it from pictures, tests and the tests’ own fighters, not at sixty frames a second with a controller. His own hall was
photographed only as he comes into it: over the void he was looked at in the test arena, in his realm’s colours.

## Proof pictures (photographed in the running game)

- [umr_at_tawil_turn.png](umr_at_tawil_turn.png): his four sides before the sphere wakes, by moon, and after, by lantern, beside his sprite
- [umr_at_tawil_close.png](umr_at_tawil_close.png): the cloth over his head, and the face in it when he regards you
- [umr_at_tawil_far.png](umr_at_tawil_far.png): at 5, 10 and 25 m, beside his sprite
- [umr_at_tawil_arrive.png](umr_at_tawil_arrive.png): how he is met
- [umr_at_tawil_gait.png](umr_at_tawil_gait.png): how he hangs, glides and turns, and with the sphere awake
- [umr_at_tawil_blows.png](umr_at_tawil_blows.png): the look, the step, the sphere put forward, the light and the arch, with the fight’s volumes
- [umr_at_tawil_speak.png](umr_at_tawil_speak.png): his words: one fold raised, and then the other
- [umr_at_tawil_waking.png](umr_at_tawil_waking.png): 60%: the ritual
- [umr_at_tawil_later.png](umr_at_tawil_later.png): a Companion called, the seals, the yielding, with the fight’s volumes
- [umr_at_tawil_void.png](umr_at_tawil_void.png): over the void from 60%: two with insight, and one without
- [umr_at_tawil_letting_go.png](umr_at_tawil_letting_go.png): 25%: it stops, and the folds fall
- [umr_at_tawil_cut.png](umr_at_tawil_cut.png): a cut, and how it closes
- [umr_at_tawil_fall.png](umr_at_tawil_fall.png): the fall

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 13 blows (each phase's taken apart), 5 were quicker than a body of 3.6 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `umr_sphere`
lands on frame 43 (was 35).

Heard: the swing of his robes and of the light he bears, a hum, a chant. There is nothing in the cloth to come down, so he lands
nowhere.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`umr_body_a4`, `umr_fold_p1_1664` (1664 px), `umr_sphere_p1_768`
(768 px); 2048 px a side where nothing else is said), on one sheet of 2816 × 3712: 587 texels to the metre where the baked page had 154. For the face that
presses through his cloth it wears `umr_body_a4_gazing` over them. The few triangles that no cut could put right, 2 % of its surface, wear a picture sampled
anew from the originals' own colours (`umr_at_tawil_laid.jpg`). Cut along the pictures' islands, its three levels have 36,088 / 17,340 / 8,675 triangles (they
had 16,835 / 7,999 / 3,493); shape, bones, clips and hurt shapes are as they were. The file is 4,159 kB (was 4,665). Put right on the generator's own picture,
at its full size and no further than this (`tools/creatures/mends/umr_at_tawil.py`): “some neutral-coloured fabric”: one cloth all round, and pale. The
generator lit him from before and from his left, dimly; behind him and on his right the same grey was near black. The two folds thrown out before him are of
the shroud's cloth, as pale. Their grooves were black to the edge, slots cut in the robe where they cross before him: they are a deep grey, and run out into
the light softly. “of some obscurely iridescent metal”: the red, the blue and the green there are in it already, drawn out until they are seen; and as dark as
metal is between its gleams.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on him was made by code but the nimbus, which is light, so his painter draws one thing: the second skin, `gazing`, which he wears while he regards
you. It is no eye and no opening. The folds that hung before the face are drawn nearly out of the cloth, and the light lies on what is under it. All the rest
is the generator's cloth and metal, and the weave the old painter drew is gone with its page. The colours that run over the sphere are still the game's
(`src/render/shaders/gleam.ts`), over the film its picture has. Seen and left: with all the mend lifts it, his back is a darker grey than his front, as the
generator lit him.
