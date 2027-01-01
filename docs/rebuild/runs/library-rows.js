export const meta = {
  name: 'library-rows',
  description: 'The rest of the common library with Tripo, four or five things out of each generation',
  phases: [
    { title: 'Columns and furniture' },
    { title: 'Loot and curios' },
  ],
}
const S = '$S'
const LANES = [
  ['Columns and furniture', [['built', 'columns, ruins, statues, lights that stand', 7], ['furniture', 'what people live, sit, read, sleep and pray on', 5]]],
  ['Loot and curios', [['loot', 'what is found, bought and carried; the weapons', 7], ['curios', 'the relics, keepsakes and errands', 6]]],
]
const MADE = {
  type: 'object',
  required: ['family', 'generations', 'done', 'weak', 'missing', 'sheets', 'notes'],
  properties: {
    family: { type: 'string' },
    generations: { type: 'number', description: 'how many generations you spent' },
    done: { type: 'number', description: 'how many of the list now stand whole' },
    weak: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    missing: { type: 'array', items: { type: 'string' }, description: 'ids not made, each with the reason' },
    creditsOut: { type: 'boolean', description: 'true if Tripo refused for want of credits' },
    sheets: { type: 'array', items: { type: 'string' }, description: 'paths of the sheets that show what was kept' },
    notes: { type: 'string' },
  },
}
const make = (phase, [f, what, most]) => agent(`You make the rest of one family of a game's common library with Tripo: **${f}** (${what}). S=${S}

Read, in one message: ${S}/notes/ASSET_GUIDE.md (how it is done; above all its section "Rows"), the last three sections of ${S}/notes/HANDBOOK.md (the machine's gate; saving and thrift; news from the lead: what I write there while you work counts as part of this task, and so does ${S}/notes/NEWEST_WORD.txt, which models.py prints), ${S}/assets/lists/README.md, your list ${S}/assets/lists/${f}.md, and run \`${S}/venv/bin/python -I ${S}/bin/models.py status ${f}\`. Look at the sheets ${S}/assets/sheets/alchemist_cellars_s1.png and _s3.png: two rows, made so. Where your list names a report or a file of the game, read only what it names.

Everything of the family that is not made yet is made **in rows**, at most **${most} generations** in all, retries counted. Finish first what is already generated and lacks an export, a fetch or its parts. Then plan all your rows at once (which things go together, by size, age and matter), write them into your list file ${S}/assets/lists/${f}.md under a last heading "## The rows" (name: ids), and make them, three or four rows at a time side by side. What the game shows in the hand or close before the eye (weapons, relics, keepsakes, quest things) deserves rows of three or four, not five.

The author's rule of retries: a thing is made again only if it is visibly crude or not true enough to the lore; then it goes into a later row, or, if most of a row failed, the row is made again. Never more than three times. What is only a bit plain or pale stays.

The true things the game asks of some: a **weapon** lies or stands with its whole length along one line, grip and edge as a real one has them; a **relic, keepsake or errand** is what its words in the game say (your list names the file): read them, for the lore is the author's and nothing is added to it; **glass** bottles are dark and nearly opaque; a **column** is straight, its top level, and as high as your list says against its breadth.

The containers of this job were started anew: what an earlier message calls running is not. At the end the status must say "done" for every id, sizes, fits and turns looked over, and ${S}/wt/assets/tools/props/sources/${f}.json must be committed (commit after every two rows: \`git -C ${S}/wt/assets add tools/props/sources/${f}.json && git -C ${S}/wt/assets commit -m "..."\` with the two attribution lines the handbook gives). Report by the schema.`, { label: `rows:${f}`, phase, schema: MADE, effort: 'medium' })

const done = await parallel(LANES.map(([phase, families]) => async () => {
  const out = []
  for (const f of families) {
    const r = await make(phase, f)
    out.push(r)
    if (r?.creditsOut) { log(`${phase}: no credits left; the rest waits`); break }
  }
  return out
}))
return done.flat().filter(Boolean)
