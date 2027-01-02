export const meta = {
  name: 'models-d',
  description: 'Tripo in rows, taken up again: the places\' own things and the rest of the common library',
  phases: [{ title: 'Castles, furniture' }, { title: 'Curios, loot' }, { title: 'The deep' }, { title: 'The tales, the land' }],
}
const S = '$S'
const MADE = {
  type: 'object',
  required: ['hand', 'generations', 'done', 'weak', 'missing', 'sheets', 'notes'],
  properties: {
    hand: { type: 'string' },
    generations: { type: 'number', description: 'how many generations you spent, those found already made not counted' },
    done: { type: 'number', description: 'how many things now stand whole' },
    weak: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    missing: { type: 'array', items: { type: 'string' }, description: 'ids not made, each with the reason' },
    creditsOut: { type: 'boolean', description: 'true if Tripo refused for want of credits' },
    sheets: { type: 'array', items: { type: 'string' }, description: 'paths of the sheets that show what was kept' },
    notes: { type: 'string' },
  },
}
const again = `**This goes on from hands which a usage limit stopped on 2027-01-01 at 04:52 UTC.** All they wrote is committed. Some rows were asked for in the last minute and never fetched: so before you generate any row, ask \`tripo_get_model_task_by_idempotency_key\` (creation_tool "tripo_text_to_model", key \`s7-row_<name>-t1\`; a solo's key \`s7-<id>-t1\`): what is there is taken, never made twice. The limit is shared with other sessions and may fall again within the hour: fetch and record a row as soon as it is done, before you begin the next. Other sessions of the account use Tripo too: if it refuses for want of a slot, wait a minute, do not hammer.`
const rule = `The author's rule of retries: a thing is made again only if it is visibly crude or not true enough to the lore, and never more than three times; what failed goes into a later row, and only if most of a row failed is the row made again. What is only a bit plain or pale stays. The whole job has 300 generations, retries counted.`
const PLACES = {
  castles: ['castle_hall castle_cellar castle_works hangings music hearths clothes clay_legion castle_furniture frames towers doorways', 'watcher_seated_worn'],
  deep: ['elder_reliefs elder_things yith_engines yith_things reliefs yhanthlei coral yig_temple yig_gold tsath_things tsath_city', 'yig_calendar limb_elbow_titan'],
  tales: ['witch_small migo_apparatus migo_mine altars curwen_machines curwen_lead curwen_lab hound_daemons hound_museum deserted_rooms idols bottles ship_gear', 'ship_stern_carved'],
  land: ['swamp_tombs swamp_dead goat_wood fungi trunks martins_beach empire stone_guests cars instruments gear waite_small farm vessels chandeliers prague', ''],
}
const place = (phase, hand) => {
  const [rows, solos] = PLACES[hand]
  return agent(`You make things for the dungeons and arenas of a Lovecraftian game with Tripo, several out of each generation. S=${S}. You are the hand "${hand}"; your family's name for models.py is **places_${hand}**.

${again}

Your rows, each ONE generation: ${rows.split(' ').map((r) => 'row_' + r).join(', ')}.${solos ? ` Your solos, each a generation alone: ${solos.split(' ').join(', ')}.` : ''} Their things are listed in ${S}/assets/lists/places.md.

Read first, in one message: ${S}/notes/ASSET_GUIDE.md (how it is done; above all "Rows"), the last three sections of ${S}/notes/HANDBOOK.md (the machine's gate; saving and thrift; news from the lead, which counts as part of this task, as does ${S}/notes/NEWEST_WORD.txt, which models.py prints), ${S}/assets/lists/places.md; and look at the sheets ${S}/assets/sheets/alchemist_cellars_s1.png and _s3.png: two rows made so. Then \`${S}/venv/bin/python -I ${S}/bin/models.py words places_${hand} <the ids of three or four rows>\`: the designer's words for each, drawn from the tale; you shorten them to what can be seen, 250 to 400 letters a thing, and lose none of what the tale says of it: what the tale names is the point of the whole. Before you write for a thing whose tale you do not know well, look in the place's book what is said of it (grep its id or name in ${S}/wt/design/docs/places/<place>.md).

Make them in the order given, two rows at a time side by side. After each pair: \`models.py row places_${hand} row_<name> <ids from the left>\`, look at the sheets, mend size, fit, turn, notes in the records, commit, go on.

${rule} For yours that means: one each, and at most three more in all.

Where a list's thing breaks or has a part that moves, the row is split into parts once (one segmentation for the whole row); a row in which nothing breaks or moves is not split.

When you are done, \`models.py status places_${hand}\` must say "done" for each of your ids, and ${S}/wt/assets/tools/props/sources/places_${hand}.json must be committed: after every two rows, \`git -C ${S}/wt/assets add tools/props/sources/places_${hand}.json && git -C ${S}/wt/assets commit -m "..." -- tools/props/sources/places_${hand}.json\` with the two attribution lines the handbook gives (other hands commit there too: if the index is locked, wait a little and try again). Report by the schema.`, { label: `places:${hand}`, phase, schema: MADE, effort: 'medium' })
}
const library = (phase, f, what, most) => agent(`You make the rest of one family of a game's common library with Tripo: **${f}** (${what}). S=${S}

${again}

Read, in one message: ${S}/notes/ASSET_GUIDE.md (how it is done; above all its section "Rows"), the last three sections of ${S}/notes/HANDBOOK.md (the machine's gate; saving and thrift; news from the lead, which counts as part of this task, as does ${S}/notes/NEWEST_WORD.txt, which models.py prints), ${S}/assets/lists/README.md, your list ${S}/assets/lists/${f}.md (the earlier hand may have written its rows under "## The rows"), and run \`${S}/venv/bin/python -I ${S}/bin/models.py status ${f}\`. Look at the sheets ${S}/assets/sheets/loot_s4.png and built_s1.png: rows made so. Where your list names a report or a file of the game, read only what it names.

Everything of the family that is not made yet is made **in rows**, at most **${most} generations** in all, retries counted. Finish first what is already generated and lacks an export, a fetch or its parts. Then plan all your rows at once (which things go together, by size, age and matter), write them into your list file under a last heading "## The rows" (name: ids), and make them, two or three rows at a time side by side. What the game shows in the hand or close before the eye (weapons, relics, keepsakes, quest things) deserves rows of three or four, not five.

${rule}

The true things the game asks of some: a **weapon** lies or stands with its whole length along one line, grip and edge as a real one has them; a **relic, keepsake or errand** is what its words in the game say (your list names the file): read them, for the lore is the author's and nothing is added to it; **glass** bottles are dark and nearly opaque; a **column** is straight, its top level, and as high as your list says against its breadth.

At the end the status must say "done" for every id, sizes, fits and turns looked over, and ${S}/wt/assets/tools/props/sources/${f}.json must be committed (after every two rows: \`git -C ${S}/wt/assets add tools/props/sources/${f}.json && git -C ${S}/wt/assets commit -m "..." -- tools/props/sources/${f}.json\` with the two attribution lines the handbook gives; other hands commit there too: if the index is locked, wait a little and try again). Report by the schema.`, { label: `rows:${f}`, phase, schema: MADE, effort: 'medium' })

const LANES = [
  ['Castles, furniture', [(p) => place(p, 'castles'), (p) => library(p, 'furniture', 'what people live, sit, read, sleep and pray on', 5)]],
  ['Curios, loot', [(p) => library(p, 'curios', 'the relics, keepsakes and errands', 8), (p) => library(p, 'loot', 'what is found, bought and carried; the weapons', 4), (p) => library(p, 'built', 'columns, ruins, statues, lights that stand', 2)]],
  ['The deep', [(p) => place(p, 'deep')]],
  ['The tales, the land', [(p) => place(p, 'tales'), (p) => place(p, 'land')]],
]
const done = await parallel(LANES.map(([phase, hands]) => async () => {
  const out = []
  for (const h of hands) {
    const r = await h(phase)
    out.push(r)
    if (r?.creditsOut) { log(`${phase}: no credits left; the rest waits`); break }
  }
  return out
}))
return done.flat().filter(Boolean)
