## The generator's own picture, worn as it was made (2026-12-28)

The author, 2026-12-27: "All new 3D enemy models feature high-quality, original Tripo-generated textures that were previously baked to achieve a retro
aesthetic; however, most results now appear excessively crude. Please apply the original Tripo textures to all in-game enemies without baking them. Instead,
apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic processing. Also improve the player characters'
and NPC textures as well." (The people: [FIGURE_MODELS.md](FIGURE_MODELS.md); the investigator: [PLAYER.md](PLAYER.md).)

**What was wrong.** A generated body comes with a picture of 2048 by 2048 texels on an unwrap of its own. Every model threw both away: its mesh was brought
down to its budget and unwrapped anew onto one page of 256 to 1,024 texels, the picture was sampled onto that page, repainted in part by code, and brought to 255 colours. An ordinary
enemy kept 61 to 98 texels to the metre of the 735 to 1,020 its picture had: a texel 1.3 cm wide, in blocks one could count, under a post pass that makes
its own blocks. What the author saw as crude was that.

**What is done now**, by one step after the build, `python3 -I tools/creatures/wear.py <id>`. The shape, the bones, the clips, the parts, the morphs and the hurt shapes of the
shipped model stay as they are. Its mesh is laid on the generated body again and *worn on that body's own unwrap*: each triangle is given the place of its corners there,
cut where an island of the unwrap ends, and held against the original's own colours at 16 places inside it, at each level of detail by the size a pixel of the game has where that
level is first seen (7 mm, 3.4 cm, 7.2 cm). Where it shows another colour it is cut finer, until it does not. Nothing is sampled, and nothing is brought to a palette: `public/creatures/textures/<piece>.jpg` holds the bytes
the generator gave, and the model is drawn with them. The game's post pass does the rest, as the author said.

| the step's part | file | what it does |
|---|---|---|
| the original | `wear_source.py`, `wear_bodies.py` | the generated body laid in the shipped mesh's rest pose; which pieces a body of several has (`TABLE`, the kits `shells.py` and `shelled.py`), or a creature's own `creatures/<id>_wear.py` with `laid(mod, sk)` |
| the cut | `wear_cut.py`, `wear_fit.py`, `wear_seams.py` | the triangles cut along the islands' borders and where they are off; what a cut leaves open is closed; a corner takes the part, the weights and the morphs of the place it was cut from, so that a severed limb leaves a closed stump |
| the sheet | `wear_sheet.py` | what a body wears laid out on one sheet of at most 4096 by 4096: its pictures whole, its patches beside them; a picture finer than can be seen is laid at half its size (`<piece>_1024.jpg`) |
| what code made | `wear_paint.py`, `wear_match.py`, `wear_kept.py` | shells no generator made (a knife, a rope, a flute): painted by the creature's own painter at four times the old grain, brought to the colours of what they join, and laid on the sheet as *patches* |
| what is lit | `wear_lit.py` | see below |
| second skins | `wear_skins.py` | see below |
| the generator's bodies laid many times | `wear_anew.py`, `ANEW` in `wear_bodies.py` | see below |
| the file | `wear_file.py` | the container with its `sheet`; the page that stands in till the pictures are there (256 px) |

**Lit marks.** The old painters laid eyes and lights where the baked page needed them, and on the generator's own picture they stood beside the real ones. A creature's `_wear.py` says, for each skin:
`DROPPED` (balls within which no mark of the painter is laid, or `...` for the whole body), `LIT` (how far the generator's own colours are lit of themselves, a function of the colour and the
place; `eyeballs([(middle, radius), …], lit)` for eyes) and `EYES` (where the painter does draw them, on a body whose generator left them blank). A place lit only faintly keeps the picture's own colours: how far it is
lit lies in a small map of its own (`glows`), one byte to four texels each way; a bright mark is a patch. The mesh is cut finer about the eyes, and the module's `eye*` anchors are set on the front of the real ones: the game draws
their glint from afar there.

**Second skins** at the same grain: `wear_skins.py` carries what the old second page changed over to the originals' colours (`SHOWN` the skin its pictures are of, `REPAINTED` the others, `WHOLLY` a function of both colours): the four eldritch skins, Bokrug's idol and Bokrug awake, Hypnos's hair gone white. Each is a picture of its own, `<piece>_<skin>.jpg`.

**Bodies whose pieces are laid many times** (Shub-Niggurath's ropes, a yithian's limbs): cut along the islands of the original, a limb laid twelve times would cost twelve times the cuts. Such pieces
(`ANEW`) keep their own uncut triangles and get one full-colour picture, `<id>_laid.jpg`, each of whose texels is the original's own colour at that place, as fine as the original has it. That is a second sampling, in plain words
a bake; nothing is painted, evened or brought to a palette in it.

**What a tale forbids** (§6, rule 4) is put right on the generator's picture itself, at its full size, by the least that does it: `tools/creatures/mends/<id>.py`, one function a picture, each quoting the words it answers to, run by
`python3 -I tools/creatures/wear_retouch.py <piece>` (`wear_retouch.Picture`: turn a hue, balance a light, grow a skin over an eye, lay one eye over the other; never a texel painted by hand). @@MENDED@@ of the @@PICTURES@@ pictures are touched so; every other is the generator's to the byte. They are named in
`public/creatures/models/CREDITS.md`.

**Bodies built in code** have no generator's picture: Brown Jenkin, the rats, the children of Yig, the formless spawn, the Haunter, the Being from Beyond, the Shunned House's entity, the Unnamable. They keep their mesh and their unwrap and get one full-colour picture, `<id>_painted.jpg` (`wear_plain.py`), painted by their own painters
in matter taken from the originals the game has: a cat's fur for Brown Jenkin's, an old man's face for the one on it (`wear_swatch.py`: a piece of an original looked at straight on and laid over the body in laps, as a furrier lays skins, its hair turned the way the body's lies).
Yog-Sothoth, whose painter needs minutes for each try, keeps the page he had, and so do the four of light and mist with no body at all.

**In the game** (`src/render/models/modelSheet.ts`). A sheet is put together on the graphics card when a body first asks for it: its pictures are fetched and opened in a worker (`pictures.ts`, `pictureWorker.ts`), drawn into one texture with mips, its patches over them. Until then the body wears the page in its file. A loading
behind the veil waits for them, and once a second a boss's next bodies are asked for ahead (`modelForesight.ts`: its second form, its eldritch skin), so that no change is seen to happen. `SHEETS` holds how many are kept (32 of 2048² in play, let go 30 s after the last body wore it; 6 in the menus) and how much is drawn a frame. A picture
that fails is asked for again, six times, and the body keeps its small page meanwhile; a lost graphics card is dressed anew.

**What holds it**: `tests/creatureModels.test.ts` (every picture a sheet names is there, at its size, and none lies there unworn), `tests/modelSheet.test.ts` (every triangle whole on one picture or patch; the store: failures, a lost card, a loading, the menus), `tests/modelGore.test.ts` (a closed stump at every level), `tests/demo/art.test.ts` (the demo ships its creatures' pictures and no other).

**What it costs**, measured: @@COST@@

**For a creature made or changed from now on.** `build.py` writes the model as before, with its small page; `wear.py <id>` dresses it, and must be run again after every `build.py` (which writes an undressed file: the test above then finds its pictures unworn) and before `hurt_bake.mjs`. It needs the generated bodies unpacked under `tools/creatures/build/<piece>/` (never committed: a Tripo
body is on the author's account). Where they are not at hand, `reclip.py` (new clips), `foley.py` and `weigh.py` change a dressed file in place and leave what it wears alone; `repaint.py` refuses one. Then `wear.py --tidy` takes away the pictures nothing wears any more.
