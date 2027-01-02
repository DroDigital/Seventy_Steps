export const meta = {
  name: 'library-wave-1c',
  description: 'The rest of the common library with Tripo, now that there are credits again: two lanes, one maker at a time in each',
  phases: [
    { title: 'Lane one', detail: 'what things are kept in; columns, ruins, statues; furniture' },
    { title: 'Lane two', detail: 'graves and bones; loot and weapons; relics, keepsakes, errands' },
  ],
}
const S = '$S'
const LANES = [
  ['Lane one', [['store', 'what things are kept in, and small lights'], ['built', 'columns, ruins, statues, lights that stand'], ['furniture', 'what people live, sit, read, sleep and pray on']]],
  ['Lane two', [['dead', 'graves, crosses, old standing stones, bones'], ['loot', 'what is found, bought and carried; the weapons'], ['curios', 'the relics, keepsakes and errands']]],
]
const EXTRA = {
  store: `**First, three things an earlier hand of other families could not finish for want of credits:** in the family \`yard\`: the parts of lobster_pots_a (\`tripo_segment_model\` on its recorded model, detailed, key s7-lobster_pots_a-seg, then the export s7-lobster_pots_a-pglb) and skiff_stove_a (its words lie in ${S}/assets/lists/yard_skiff_stove_words.txt); in the family \`land\`: outcrop_granite_great_a, take 3 (its notes say what to ask for). Then your own list.\n\n`,
}
const MADE = {
  type: 'object',
  required: ['family', 'done', 'weak', 'missing', 'sheets', 'notes'],
  properties: {
    family: { type: 'string' },
    done: { type: 'number', description: 'how many of the list now stand whole: made, fetched, parts where asked, record looked over' },
    weak: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    missing: { type: 'array', items: { type: 'string' }, description: 'ids not made, each with the reason' },
    creditsOut: { type: 'boolean', description: 'true if Tripo refused for want of credits' },
    sheets: { type: 'array', items: { type: 'string' }, description: 'paths of the sheets that show what was kept' },
    notes: { type: 'string' },
  },
}
const make = (phase, [f, what]) => agent(`You make the models of one family of a game's common library with Tripo: **${f}** (${what}). S=${S}

${EXTRA[f] || ''}**Credits.** The author has bought credits for all that remains of this job: this library, and then several hundred things for forty-eight dungeons and arenas. What one model costs cannot be read anywhere, so spend as if it were dear: words so good that the first take stays; a second only for a fault a player would notice in the dark at 640 by 360; no third. Split into parts only what the list marks.

Read, in one message: ${S}/notes/ASSET_GUIDE.md (how it is done, in batches of five; follow it exactly), the last two sections of ${S}/notes/HANDBOOK.md (the machine's gate; saving and thrift), ${S}/assets/lists/README.md, your list ${S}/assets/lists/${f}.md, and run \`${S}/venv/bin/python -I ${S}/bin/models.py status ${f}\`. Where your list names a report, read only the sections it names.

Some of the family is generated already by an earlier hand, whom a want of credits and then a usage limit stopped (the status says what each still lacks: an export, a fetch, its parts); the pictures were good. Finish those first and judge them on the sheets with a cool eye; make again only what a player would notice as wrong. Then make all the rest, in the list's order. Before you write your first words look at two or three entries of the record with \`models.py what ${f} <id>\` to see the pattern that has worked nearly every time.

The working copy is ${S}/wt/assets (shared: you commit only tools/props/sources/${f}.json, and first.json where the tool wrote into it); raw files go to ${S}/raw/<id>/ by the tool. Commit after every round.

These things are seen thousands of times in a dark game played by lantern light at 640 by 360, and their author asked for the best game this can be: strong outlines, true materials, sober dark weathered colours, every one of its own century and place, and a family that looks as if it stood in one world. The means printed by the tool (mean r g b) lie at 50 to 75 for good dark stone and wood; a thing much paler than its fellows gets a note with a suggested darkening. Do not spend a take on a fault no player would see.

The containers of this job were started anew: what an earlier message calls running is not. At the end the status must say "done" for every id, or you say why not. Hand over.`, { label: `make:${f}`, phase, schema: MADE, effort: 'medium' })
let dry = false
const out = await parallel(LANES.map(([phase, fams]) => async () => {
  const got = []
  for (const fam of fams) {
    if (dry) { got.push({ family: fam[0], skipped: 'no credits left' }); continue }
    const r = await make(phase, fam)
    if (r && r.creditsOut) dry = true
    if (r) log(`${fam[0]}: ${r.done} stand, ${r.weak.length} weak, ${r.missing.length} missing`)
    got.push(r || { family: fam[0], lost: true })
  }
  return got
}))
return out.flat()
