# Making a model with Tripo for this game (for the hands that make them)

You write the words, Tripo makes the model, you judge it with your own eyes, make it again if it is crude or untrue to the lore, and bring the file home. What you hand over is a record file and the raw files; another hand
bakes them for the game. Write each prompt as if only one take were to be had; do not make what already exists.

## The steps (in batches: every message you send costs the author the reading of all that went before, so do many things in each)

`M="$S/venv/bin/python -I $S/bin/models.py"` keeps the record for you: it reads what you asked of Tripo and what Tripo answered, and writes words, ids, parts, hashes and
sizes into `tools/props/sources/<family>.json` itself. You never copy a prompt, an id or a link into a file. `$M status <family>` says at any time what is to do.

Load the tools once: ToolSearch `select:mcp__Tripo3d_MCP__tripo_text_to_model,mcp__Tripo3d_MCP__tripo_get_model_task,mcp__Tripo3d_MCP__tripo_export_model,mcp__Tripo3d_MCP__tripo_get_model_export,mcp__Tripo3d_MCP__tripo_segment_model,mcp__Tripo3d_MCP__tripo_get_model_asset`.

**One round, five models at a time.** Each line is ONE message with all its calls in it:
1. Five `tripo_text_to_model`: `family:"hd"`, `model_version:"v3.5-20261108"`, `texture:true`, `texture_quality:"standard"`, `pbr:true`, `idempotency_key:"s7-<id>-t1"` (t2, t3 for later takes: exactly this form),
   `prompt_text`, `negative_prompt`. In the same message, the exports or splittings of the round before.
2. `sleep 95` in Bash.
3. `tripo_get_model_task` for all of them (`model_ids[0]` is the model; one still running: look again with the next batch).
4. `tripo_export_model` for all (`source_model_id`, `format:"glb"`, `texture_size:2048`, `name:"<id>"`, key `s7-<id>-glb`), and at once in the same message the next five generations. An export takes seven seconds.
5. `tripo_get_model_task` for the exports (each gives `export_id`), then in one message `tripo_get_model_export` for all of them.
6. `$M files <family> <id> <id> ...`: fetches, unpacks, records, measures, and draws every model from five sides on one sheet. Read the sheet.
7. **Judge** (below), `$M set <family> <id> ...` for what must be corrected, new takes with the next round.
Never more than **five of yours running at once** (ten slots serve everyone, and others are at work). On `concurrency_limit_reached` do not try again at once: do the next line of your round first.
If the answer says there are no credits left: stop generating, say so, finish what is made.

**Judging.** The right thing, of the right age and place? Its outline readable from ten metres at 640 by 360? True materials? No text, base plate, ground or second thing? Natural where it should be natural (a "ledge" that comes out as a
mason's stair has failed), straight and level where it stands in a row? Good behind and above too? Its front under "its front (+x)" (then `turn` stays -90; if its broad side lies along x, `turn=0`; if its front is its back, 90)?
**Takes (the author's own words, 2027-01-01; they replace whatever your task or an older line says of it): a model is made again ONLY IF IT IS VISIBLY CRUDE OR NOT TRUE ENOUGH TO THE LORE, and then at most THREE RETRIES, the takes already made counted.** Crude: lumpy, melted, smeared,
broken, a wrong number of legs, a thing one cannot make out. Not true to the lore: another thing than the tale or the list says, another age or place, an ornament the tale has not. Anything else stays as it came, also if it is a bit plain or pale. Before a retry say to yourself what exactly was wrong and change the words for that;
then keep the best take, and write what is still weak about it in `notes`. `true to ... it is [..]` in the tool's answer are its true metres: where they differ from the list's, set `size` (and
`fit`) to what is right for the thing, not to what was asked.

**Parts**, where the list says B (it breaks) or M (something in it moves or comes out): when the whole is good, `tripo_segment_model` (`source_model_id`, `segmentation_granularity:"detailed"` for a thing of boards, staves or many pieces,
`"balanced"` for one of few; key `s7-<id>-seg`), a minute later its task gives the model of parts; export that one the same way (key `s7-<id>-pglb`); `$M files` fetches it and draws its parts in colours.
For M say in `moves` which part it is and how it moves, e.g. `$M set store trunk_a 'moves={"lid":"the domed lid, hinged at the back"}'`.

**The record** (written for you; what you must look over yourself: `size`, `fit`, `turn`, `page`, `uses`, `realms`, `breaks`, `moves`, `notes`):

```json
{ "family": "land", "models": [ {
  "id": "rock_granite_split_a", "what": "a glacial boulder of grey granite, split by frost",
  "size": [1.7, 1.5, 1.6], "fit": "height",      // true metres: broad (x), high (y), deep (z, front to back); `fit`: which of them the model is scaled to ("height", "width", "depth"); evenly, never stretched
  "turn": -90,                                    // degrees about the upright (three's rotation.y) that bring its front to face +z. Tripo's files have their FRONT ON +X (measured on five), so -90 is the usual; check each with
                                                  // `python -I $S/assets/store_look.py <out.png> <name>=<whole_plain.glb> ...` (drawn from its +z, +x, -z sides and from above, with its sizes): the front must be the picture under "right +x"
  "page": 1024,                                   // 512 a thing smaller than half a metre, 1024 the usual, 2048 a great piece of five metres or more
  "uses": ["rock:boulder", "rock:split", "set:st_rock_3"],   // what of the game wears it: kind:form, set:<id>, item:<id>, hall:<place>
  "realms": ["hub","arkham","dunwich","vermont","providence","black_wood"],  // absent: any
  "breaks": false, "moves": null,                 // or { "lid": "the domed lid, hinged at the back" }
  "words": "...", "not": "...",
  "model": "<model id>", "parts": null, "takes": 1, "made": "2026-12-31",
  "sha256": "<of whole.glb, as grab.py says it>", "partsSha256": null,
  "notes": "" } ] }
```

## Rows: four or five things out of one generation (the way for everything from 2027-01-01 on)

The author holds the whole job to **300 generations**, every one made so far and every retry counted (`$M status` says how many there have been). So nothing is made alone any more unless your task names it as a solo. Tried twice on 2027-01-01, nine things, as good as alone:
`$S/assets/sheets/alchemist_cellars_s1.png` and `_s3.png` (and `_s2.png`: one split into parts serves the whole row).

1. **Put together** things of one place, age or matter, four as a rule, five if they are simple, three if they are large or intricate. **Their true sizes do not matter**: every thing is scaled by itself afterwards (its own `size`), and all of them should fill the picture alike, or the small ones get a stamp's worth of Tripo's picture. So ask for
   them *at one height*: "all shown at the same height, though in truth they differ". What is broader than high, or lies, say so of it, with its breadth against its height ("twice as broad as it is high"); a row comes out a little narrow otherwise. A great pale thing beside small dark ones spoils nothing.
2. **The words**, 2000 letters at the most: `Four separate <old things from the gatehouse of a ruined French castle>, standing in one straight row side by side, each by itself, with wide empty gaps of air between them, nothing joining them. First: <...>. Second: <...>. Third: <...>. Fourth: <...>.` and at
   the end `All are shown at the same height, though in truth their sizes differ.` and `Photographic realism, true <materials>, every <...> readable as its own piece.` Of each thing its name, age, proportion, what it is built of piece by piece, its marks and colours: 200 to 400 letters, the designer's words shortened to
   what can be seen. The negative words: the usual ones, and `shared base plate, floor, wall behind, shelf, things touching, things joined`, and what each must not become.
3. Key `s7-row_<name>-t1`. Then the export as ever (key `s7-row_<name>-glb`). If anything in the row breaks (B) or has a part that moves (M): `tripo_segment_model` once for the whole row (`detailed`, key `s7-row_<name>-seg`, export `s7-row_<name>-pglb`).
4. `$M row <family> row_<name> <id> <id> <id> <id>`, the ids from the left as the front shows them (in the order of your words: look at the picture whether it kept to it; if it came out the other way round, name them so). It cuts the row, sets each thing straight, writes the records and draws the sheets.
   Then look over `size`, `fit` and `turn` of each as before (its front must be the picture under "its front (+x)"; what stands with its broad side along x gets `turn=0`).
5. A row is made again only if most of it is crude or untrue to the lore. If one thing of four failed, put that one into a later row.

`$M words <family>` prints what a place's designer asks of each of its own things that is not made yet; the family's name is the place's (`alchemist_cellars`).

## The words

The pattern that has worked eight times of eight: *One* `<thing>` *of* `<its date and place>`, *standing* `<how it stands on level ground, its proportions in plain numbers: "about six times as high as it is wide">`; *what it is built of, piece by
piece, with the period's own names for the pieces; how age, damp, use and its tale have marked it, from top to foot; its colours, named soberly;* "Photographic realism, `<true grain | real cut stone | ...>`, every `<board | stave | ...>` readable as its own piece."
150 to 700 letters is enough, 2000 the most. The negative words always: `cartoon, stylised, toy, glowing, text, letters, ground plane, pedestal, base plate, several <things>` and whatever this thing must not become.

- **From the tale.** Where a tale describes the thing, the prompt is made of the tale's own words, turned to plain description. Where it is an everyday thing, it is a true one of its place and year (New England 1880 to 1930; the older the house the older
  the thing); say the year. Take a real reference in mind: a museum's object, a period photograph.
- **Its outline first.** The game is seen at 640 by 360 in the dark by a lantern: large clear shapes, deep relief, real gaps and undercuts, strong difference between materials; then age.
- **Plainly coloured.** Sober, dark to middling, weathered. Not new, not clean, not bright, not saturated. Never hot magenta, purple or bright green (the game keeps those three hues for what is not of this world). Verdigris and moss: dull.
- **Unlit.** No flames, no light, no glow in the model (the game adds them): candles unlit, lamps out, coals dead.
- **No writing.** Not even false letters, unless your list asks for signs. No octopus or tentacle ornament on ordinary things, no skulls for decoration, no fantasy filigree, no spikes; nothing "Lovecraftian" pasted on. Cosmic things are strange by their geometry, proportion
  and matter, as the tales have it.
- **One solid thing**, whole, standing or lying by itself on nothing, its underside flat where it rests; no soil, grass, floor or wall with it. If it stands against a wall, its back is flat and plain. If it is hung, say so.
- **Straight** where it will be put in a row or joined (columns, rails, wall pieces, shelves): "straight, symmetrical, level top".
- **No people, no animals, no likeness of a real person, no trade marks.** The author's name, address and project never go into a prompt.

## Handing over
Commit `tools/props/sources/<family>.json` in `$S/wt/assets` after every round (others commit there too: only `git add` your own file, and `first.json` where the tool wrote into it; if git says the index is locked, wait and try again): what is not committed is lost
when the usage limit falls. At the end `$M status <family>` must say "done" for all. Report: what was made again and why, what is weak, what is missing. Name the sheets worth the lead's eyes.
