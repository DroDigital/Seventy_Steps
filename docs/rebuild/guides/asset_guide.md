# Making a model with Tripo for this game (for the hands that make them)

You write the words, Tripo makes the model, you judge it with your own eyes, make it again if it is not right, and bring the file home. What you hand over is a record file and the raw files; another hand
bakes them for the game. The author pays for every generation: write each prompt so well that the first take is the one that stays, look before you spend again, and do not make what already exists.

## The steps for one model (ids like `rock_granite_split_a`)

1. **Words** (below), then `mcp__Tripo3d_MCP__tripo_text_to_model` with exactly: `family:"hd"`, `model_version:"v3.5-20261108"`, `texture:true`, `texture_quality:"standard"`, `pbr:true`,
   `idempotency_key:"s7-<id>-t1"` (t2, t3 for later takes), `prompt_text`, `negative_prompt`. Load the tools' schemas with ToolSearch (`select:mcp__Tripo3d_MCP__tripo_text_to_model,...`) first.
   Submit several one after another; several hands share the account, so on `concurrency_limit_reached` do something else for a minute and try again. If the answer says there are no credits left, stop
   generating, say so in your report, and finish what is already made.
2. A generation takes one to two minutes. `tripo_get_model_task(task_id)` until `success`; its `model_ids[0]` is the model.
3. `tripo_get_model_asset(model_id)`, then `python -I $S/bin/grab.py view <model_id> $S/raw/<id>/view.webp` (it finds the signed link in the record of the tool's answer and never prints it: do not copy links yourself).
   Several at once on one sheet: `python -I $S/bin/sheet.py <out.png> name=path ...`; open the sheet with Read. (`python` here is `$S/venv/bin/python`.)
4. **Judge it** against its words and its use: the right thing? the right age and place? its outline readable from ten metres at 640 by 360? true materials? no text, no base plate, no ground, one thing only? If something the
   player would notice is wrong, mend the words and make take 2. Three takes at the most; then take the best and say what is wrong with it.
5. `tripo_export_model` (`format:"glb"`, `texture_size:2048`, `name:"<id>"`, a key `s7-<id>-glb`), `tripo_get_model_task` until success, `tripo_get_model_export(export_id)`, then
   `python -I $S/bin/grab.py file <export_id> $S/raw/<id>/whole.glb` and `node tools/creatures/glb_plain.mjs $S/raw/<id>/whole.glb $S/raw/<id>/whole_plain.glb` (from the repository copy you work in; Tripo packs its files, this unpacks them).
6. **Parts**, only where your list says so (it breaks, or something in it moves or is taken out): `tripo_segment_model` (`segmentation_granularity:"detailed"` for a thing of boards, staves or many pieces, `"balanced"`
   for one of few), then the asset's `part_names`, then export and fetch it the same way as `parts.glb`, `parts_plain.glb`. The parts come on the same frame as the whole.
7. **The record**: an entry in `tools/props/sources/<family>.json` (yours alone; see the crate's in `first.json`), written as you go, committed now and then.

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
Commit `tools/props/sources/<family>.json` in `$S/wt/assets` (others commit there too: only `git add` your own file; if git says the index is locked, wait and try again). A sheet of all your models: `$S/assets/sheets/<family>.png`. Report: what is made, what was made
again and why, what is weak, what is missing, and any generation that failed.
