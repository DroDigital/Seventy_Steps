export const meta = {
  name: 'places-rows',
  description: 'The own things of the 25 places designed so far, made with Tripo four or five at a time; 56 generations for 238 things',
  phases: [{ title: 'Lane one' }, { title: 'Lane two' }],
}
const S = '$S'
const LANES = [
  ['Lane one', [
    ['castles', 'castle_hall castle_cellar castle_works hangings music hearths clothes clay_legion castle_furniture frames towers doorways', 'watcher_seated_worn'],
    ['deep', 'elder_reliefs elder_things yith_engines yith_things reliefs yhanthlei coral yig_temple yig_gold tsath_things tsath_city', 'yig_calendar limb_elbow_titan'],
  ]],
  ['Lane two', [
    ['tales', 'witch_small migo_apparatus migo_mine altars curwen_machines curwen_lead curwen_lab hound_daemons hound_museum deserted_rooms idols bottles ship_gear', 'ship_stern_carved'],
    ['land', 'swamp_tombs swamp_dead goat_wood fungi trunks martins_beach empire stone_guests cars instruments gear waite_small farm vessels chandeliers prague', ''],
  ]],
]
const MADE = {
  type: 'object',
  required: ['hand', 'generations', 'done', 'weak', 'missing', 'sheets', 'notes'],
  properties: {
    hand: { type: 'string' },
    generations: { type: 'number', description: 'how many generations you spent' },
    done: { type: 'number', description: 'how many things now stand whole' },
    weak: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    missing: { type: 'array', items: { type: 'string' }, description: 'ids not made, each with the reason' },
    creditsOut: { type: 'boolean', description: 'true if Tripo refused for want of credits' },
    sheets: { type: 'array', items: { type: 'string' }, description: 'paths of the sheets that show what was kept' },
    notes: { type: 'string' },
  },
}
const make = (phase, [hand, rows, solos]) => agent(`You make things for the dungeons and arenas of a Lovecraftian game with Tripo, several out of each generation. S=${S}. You are the hand "${hand}".

Your rows, each ONE generation: ${rows.split(' ').map((r) => 'row_' + r).join(', ')}.${solos ? ` Your solos, each a generation alone: ${solos.split(' ').join(', ')}.` : ''} Their things are listed in ${S}/assets/lists/places.md.

Read first, in one message: ${S}/notes/ASSET_GUIDE.md (how it is done; above all "Rows"), the last three sections of ${S}/notes/HANDBOOK.md (the machine's gate; saving and thrift; news from the lead, which counts as part of this task, as does ${S}/notes/NEWEST_WORD.txt, which models.py prints), ${S}/assets/lists/places.md; and look at the sheets ${S}/assets/sheets/alchemist_cellars_s1.png and _s3.png: two rows made so. Then \`${S}/venv/bin/python -I ${S}/bin/models.py words places_${hand} <the ids of three or four rows>\`: the designer's words for each, drawn from the tale; you shorten them to what can be seen, 250 to 400 letters a thing, and lose none of what the tale says of it: what the tale names is the point of the whole. Before you write for a thing whose tale you do not know well, look in the place's book what is said of it (grep its id or name in ${S}/wt/design/docs/places/<place>.md).

Make them in the order given, two rows at a time side by side (Tripo has ten slots for the whole account and others are at work: if it refuses for want of a slot, wait, do not hammer). After each pair: look at the sheets, mend size, fit, turn, notes in the records, go on.

The author's rule of retries: a thing is made again only if it is visibly crude or not true enough to the lore, and never more than three times; what failed goes into a later row, and only if most of a row failed is the row made again. The whole job has 300 generations, retries counted; for yours that means: one each, and at most three more in all.

Where a list's thing breaks or has a part that moves, the row is split into parts once (one segmentation for the whole row); a row in which nothing breaks or moves is not split.

Your family's name for models.py is **places_${hand}** (\`models.py row places_${hand} row_<name> <ids from the left>\`). When you are done, \`models.py status places_${hand}\` must say "done" for each of your ids, and ${S}/wt/assets/tools/props/sources/places_${hand}.json must be committed: after every two rows, \`git -C ${S}/wt/assets add tools/props/sources/places_${hand}.json && git -C ${S}/wt/assets commit -m "..." -- tools/props/sources/places_${hand}.json\` with the two attribution lines the handbook gives (other hands commit there too: if the index is locked, wait a little and try again). Report by the schema.`, { label: `places:${hand}`, phase, schema: MADE, effort: 'medium' })

const done = await parallel(LANES.map(([phase, hands]) => async () => {
  const out = []
  for (const h of hands) {
    const r = await make(phase, h)
    out.push(r)
    if (r?.creditsOut) { log(`${phase}: no credits left; the rest waits`); break }
  }
  return out
}))
return done.flat().filter(Boolean)
