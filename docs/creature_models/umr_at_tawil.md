# 75. ’Umr at-Tawil

[Phase 19 attack review](../CREATURE_REVIEWS.md#75-umr-at-tawil) · `umr_at_tawil` · outer god · design for review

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

His Companions, `ancient_ones`, are called up from 60%. They are the horror of a later realm, the Pale Lattice,
and stay the sprite they are until it is reached (decision 10).

## Page and paint

One 1024 px page and 17,000 / 8,200 / 3,500 triangles, nearly all of it cloth. One grey, warm in the light and cold in the
folds, close-woven, without a seam, a hem or a stain; it is not old and it is not new. The sphere a dark metal with a film of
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

Draft Tripo prompt for ’Umr at-Tawil (nothing is generated until the author has decided)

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
