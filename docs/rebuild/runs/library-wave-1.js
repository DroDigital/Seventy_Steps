export const meta = {
  name: 'library-wave-1',
  description: 'Make the common library of models with Tripo: eight families, each judged by a second pair of eyes',
  phases: [
    { title: 'Make', detail: 'one hand a family: words, generation, judging, export, record' },
    { title: 'Judge', detail: 'a second pair of eyes over each family; what fails is made once more' },
  ],
}
const S = '$S'
const FAMILIES = [
  ['dead', 'graves, crosses, old standing stones, bones'],
  ['store', 'what things are kept in, and small lights'],
  ['built', 'columns, ruins, statues, lights that stand'],
  ['furniture', 'what people live, sit, read, sleep and pray on'],
  ['land', 'the rocks of each land'],
  ['yard', 'wood, walls, fences, farm, road and harbour'],
  ['loot', 'what is found, bought and carried; the weapons'],
  ['curios', 'the relics, keepsakes and errands'],
]
const MADE = {
  type: 'object',
  required: ['family', 'made', 'missing', 'notes'],
  properties: {
    family: { type: 'string' },
    made: { type: 'array', items: { type: 'object', required: ['id', 'takes', 'good'], properties: { id: { type: 'string' }, takes: { type: 'number' }, good: { type: 'string', description: 'good | passable | weak, and in a few words why' } } } },
    missing: { type: 'array', items: { type: 'string' }, description: 'ids not made, each with the reason' },
    creditsOut: { type: 'boolean', description: 'true if Tripo refused for want of credits' },
    notes: { type: 'string' },
  },
}
const JUDGED = {
  type: 'object',
  required: ['family', 'fine', 'remade', 'stillWeak', 'notes'],
  properties: {
    family: { type: 'string' },
    fine: { type: 'array', items: { type: 'string' } },
    remade: { type: 'array', items: { type: 'object', required: ['id', 'why', 'better'], properties: { id: { type: 'string' }, why: { type: 'string' }, better: { type: 'boolean' } } } },
    stillWeak: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    notes: { type: 'string' },
  },
}
const make = ([f, what]) => agent(`You make the models of one family of the game's common library with Tripo: **${f}** (${what}).

Read first, in this order: ${S}/notes/HANDBOOK.md, ${S}/notes/ASSET_GUIDE.md (how to make one, the words, the record; follow it exactly), ${S}/assets/lists/README.md and your list ${S}/assets/lists/${f}.md, then the entry of the crate in ${S}/wt/assets/tools/props/sources/first.json as the pattern of a good prompt and a good record. Where your list names a report, read the sections it names.

Your working copy is ${S}/wt/assets (shared with the seven other makers: you write only tools/props/sources/${f}.json, and your raw files in ${S}/raw/<id>/). Things marked MADE in first.json need only what the list still asks of them (an export, their parts): write those exports' hashes and parts' ids into first.json's own entries, in one careful edit.

Work through the whole list in its order. Keep three to five generations running at a time and write the next prompts while they run. Look at every picture yourself with Read (put several on one sheet with sheet.py to see them together and to compare their looks: a family must look as if it stood in one world). Be a hard judge: the author asked for the best game this can be, and these things are seen thousands of times. But do not spend a take on a fault no player would see.

Colours: dull and dark enough for a game played by lantern light; if a model comes out paler or brighter than its fellows, say so in its notes with a suggested darkening.

When all are made, exported and fetched (whole_plain.glb there for each; parts_plain.glb where asked), check that each file really exists and is not empty, make the family's sheet ${S}/assets/sheets/${f}.png, commit your record, and hand over.`, { label: `make:${f}`, phase: 'Make', schema: MADE, effort: 'xhigh' })
const judge = (made, [f, what]) => made && agent(`You are the second pair of eyes over one family of models made with Tripo for this game: **${f}** (${what}). You did not make them. Read ${S}/notes/HANDBOOK.md, ${S}/notes/ASSET_GUIDE.md, the list ${S}/assets/lists/${f}.md and the record ${S}/wt/assets/tools/props/sources/${f}.json. The maker says: ${JSON.stringify(made).slice(0, 6000)}

Look at every model's picture (${S}/raw/<id>/view.webp; a sheet is at ${S}/assets/sheets/${f}.png, but look at each at full size too) and answer for each: is it what the list and the tale ask for? Would a visitor of a museum of that century believe it? Is its outline strong enough to be read at 640 by 360 in the dark? Are there words, false letters, a base plate, a ground, a second thing, a modern detail, a plastic or cartoon look, a colour too bright? Is it as large, as dark and as worn as its fellows? For pieces set in rows (fences, walls, columns, shelves): is it straight and level, does it end clean? For one third of the family, chosen by you where the picture leaves doubt, look at the model itself from other sides: render it from behind and from above (Blender's Python in ${S}/venv/bin/python with -I and the file's path as an argument, or three.js in a page; small pictures are enough), because the picture shows only one side.

What fails so that a player would notice: better the words and make it once more yourself (key s7-<id>-tj), look, and keep the better of the two (update the record, the raw files and the sheet; keep the refused one's id in the notes). At most a third of the family; the rest name as weak with the reason. Check also that every file named in the record is there (whole_plain.glb, and parts_plain.glb where the list says B or M), that sizes in the record are sensible true sizes, and that "turn" is right for the front. Commit. Hand over the lists.`, { label: `judge:${f}`, phase: 'Judge', schema: JUDGED, effort: 'xhigh' })
const out = await pipeline(FAMILIES, make, judge)
return FAMILIES.map(([f], i) => ({ family: f, result: out[i] }))
