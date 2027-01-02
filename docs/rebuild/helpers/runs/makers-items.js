export const meta = {
  name: 'makers-items',
  description: 'The Tripo models already paid for brought home, the rest of furniture, finds and the places made in rows; then everything one finds, buys and carries wears its model in the game',
  phases: [
    { title: 'Make', detail: 'three makers: what is paid for, furniture and loot, the sixteen rows of the places' },
    { title: 'Items', detail: 'quest items, keepsakes, relics, shop and loot items in the world, the hand and the menus' },
    { title: 'Judge' },
    { title: 'Mend' },
  ],
}
const S = '/tmp/claude-0/s/191717298338/scratchpad'
const MADE = {
  type: 'object',
  required: ['hand', 'generations', 'done', 'weak', 'missing', 'sheets', 'notes'],
  properties: {
    hand: { type: 'string' },
    generations: { type: 'number', description: 'how many NEW generations you ordered; what was found already made is not counted' },
    done: { type: 'number', description: 'how many things now stand whole' },
    weak: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    missing: { type: 'array', items: { type: 'string' }, description: 'ids not made, each with the reason' },
    creditsOut: { type: 'boolean', description: 'true if Tripo refused for want of credits' },
    sheets: { type: 'array', items: { type: 'string' }, description: 'absolute paths of the sheets that show what was kept' },
    notes: { type: 'string' },
  },
}
const DONE = {
  type: 'object', required: ['done', 'notDone', 'tests', 'forNext', 'files'],
  properties: {
    done: { type: 'string' }, notDone: { type: 'string', description: 'plainly, also what was tried and failed' }, tests: { type: 'string', description: 'which were run and what they said' },
    forNext: { type: 'string', description: 'what the next hand must know; 700 words at most' }, files: { type: 'array', items: { type: 'string' } },
    pictures: { type: 'array', items: { type: 'string' }, description: 'absolute paths, best first, each with what it shows' },
  },
}
const FAULTS = {
  type: 'object', required: ['verdict', 'faults', 'pairs'],
  properties: {
    verdict: { type: 'string', description: 'three sentences' },
    faults: { type: 'array', items: { type: 'object', required: ['what', 'where', 'worth', 'how'], properties: { what: { type: 'string' }, where: { type: 'string' }, worth: { type: 'integer', minimum: 1, maximum: 5 }, how: { type: 'string' } } } },
    pairs: { type: 'array', items: { type: 'string' }, description: 'absolute paths of the pictures with old and new side by side, each with what it shows and which is better' },
  },
}

const makers = `S=${S}. You make things for a Lovecraftian game with Tripo, several out of each generation, and judge them with your own eyes.

Read first, in one message: ${S}/notes/ASSET_GUIDE.md whole (how it is done; above all "Rows"); of ${S}/notes/HANDBOOK.md the sections on the machine's gate, on saving, on thrift and "News from the lead" (they count as part of this task, as does ${S}/notes/NEWEST_WORD.txt, which models.py prints); ${S}/wt/assets/docs/rebuild/progress/assets.md (where the makers before you stopped, with the task ids of what is **paid for and never fetched**). Look at ${S}/assets/sheets/alchemist_cellars_s1.png and _s3.png: two rows made so.

The author's rules, which no list overrides: a thing is made again ONLY if it is visibly crude or not true enough to the lore, and never more than three times; what failed goes into a later row, and only if most of a row failed is the row made again; what is only a bit plain or pale stays. The whole job has 300 generations, retries counted; 223 are ordered by now.
**Never pay twice:** before you order any row, ask \`tripo_get_model_task_by_idempotency_key\` (creation_tool "tripo_text_to_model", key \`s7-row_<name>-t1\`; a solo's key \`s7-<id>-t1\`): what is there is taken. Fetch and record a row as soon as it is done, before you begin the next. Three makers and other sessions of the account share ten slots: at most three of yours run at once; if Tripo refuses for want of a slot, wait a minute, do not hammer.
In a prompt there is never a word about the author, the game's name or the project.
Where a list's thing breaks (B) or has a part that moves (M), its row is split into parts once (one segmentation for the whole row); a row in which nothing breaks or moves is not split.
The records are files of ${S}/wt/assets/tools/props/sources/: after every two rows \`git -C ${S}/wt/assets add <the file> && git -C ${S}/wt/assets commit -m "..." -- <the file>\` with the two attribution lines the handbook gives (the other makers commit there too: if the index is locked, wait a little and try again). Cross off what you fetched in docs/rebuild/progress/assets.md there. Do not start agents of your own. At the end \`models.py status <family>\` must say "done" for each of your ids, and size, fit, turn, uses, realms must be looked over by your own eye.`

const place = `Before you write the words for a thing whose tale you do not know well, look in the place's book what is said of it (grep its id or name in ${S}/wt/design/docs/places/<place>.md); \`${S}/venv/bin/python -I ${S}/bin/models.py words <family> <the ids of three or four rows>\` prints the designer's words. You shorten them to what can be seen, 250 to 400 letters a thing, and lose none of what the tale says of it: what the tale names is the point of the whole.`

const paid = () => agent(`${makers}

You are the hand **"paid"**: you order nothing new, but for a retry the rule allows (at most three in all). Everything that assets.md lists as ordered and paid for, 18 tasks in the families built, places_castles, places_deep and places_tales, you fetch by its key or task id, export, cut into its things (\`models.py row\`), look at, judge, give its true size, front, uses and realms, split where the lists say B or M, and record. ${place}
Then look over what those three places' families already hold as "split its row into parts" or "RUNNING" in \`models.py status\`, and finish it. Last: the check that assets.md asks for, whether rapier_a/sawhorse_a and cane/lectern are swapped in ${S}/assets/sheets/loot_s3.png; mend the records if they are.`, { label: 'make:paid', phase: 'Make', schema: MADE, effort: 'xhigh' })

const loot = () => agent(`${makers}

You are the hand **"loot"**. Two families, the finer one first.
1. **loot** (what is found, bought and carried; list ${S}/assets/lists/loot.md, where its last rows stand written): three generations, row_loot_treasure, row_loot_cases, row_loot_small; and the parts of revolver_a, cartridge_box_a, laudanum_a, oil_bottle_a. These are seen in the hand, in the shop and turning in the menus: the finest work, rows of three or four. A relic, a keepsake, an errand, a vial is what its words in the game say (your list names the file): read them, for the lore is the author's and nothing is added to it. Glass is dark and nearly opaque. ${S}/reports/items.md by grep. Commit this family as soon as it is whole: another hand waits for it.
2. **furniture** (what people live, sit, read, sleep and pray on; ${S}/assets/lists/furniture.md): nineteen things not yet made, in **five** generations: four or five to a row by size, age and matter; write your rows into the list under "## The rows" first. What breaks is most of it: one segmentation a row. What stands against a wall has a flat plain back.
One retry in all is allowed you beyond these eight.`, { label: 'make:loot', phase: 'Make', schema: MADE, effort: 'xhigh' })

const land = () => agent(`${makers}

You are the hand **"places_land"** (that is also your family's name for models.py): sixteen rows, each ONE generation, in this order: row_empire, row_stone_guests, row_swamp_tombs, row_swamp_dead, row_goat_wood, row_trunks, row_martins_beach, row_prague, row_cars, row_vessels, row_chandeliers, row_instruments, row_gear, row_waite_small, row_farm, row_fungi. Their things, with their places, are listed in ${S}/assets/lists/places.md; two in the same rows that would spoil one another may change places (say so). ${place}
At most two retries in all beyond the sixteen. Things that grow (row_trunks, row_goat_wood, row_fungi) are shapes of the tale, not decoration: what the book says of them, and no tentacles.`, { label: 'make:places', phase: 'Make', schema: MADE, effort: 'xhigh' })

const common = `S=${S}. The author's words behind this work: "Replace all generic open-world props (excluding trees and houses), dungeon and boss room assets, arena props, quest items, keepsakes, relics, and purchasable or lootable items with Tripo-generated assets. Ensure that destructible objects retain their functionality"; "preserving the high-quality textures of Tripo assets without degrading them to a retro aesthetic". Where the new is not better than the old side by side, the old stays and it is said.
Read ${S}/notes/HANDBOOK.md first and whole: its sections on saving, thrift and "News from the lead" are orders (look at the news again after each commit). Then docs/FINISH.md whole (the contract of how Tripo's models are drawn), ${S}/reports/items.md (every thing one finds, buys or carries: where it is built, its size, its tale, its trap; read its sections 9 to 12 whole, the rest by grep), docs/rebuild/progress/finish.md (how the tools are called), ${S}/reports/author-taste.md by grep. Do not start agents of your own.`

const items = (made) => agent(`You are the hand of the **items**: everything one finds, buys, is given and carries wears its Tripo model, in the world, in the hand, in the shop and in the menus. ${common}

Your copy: ${S}/wt/items (branch wip/items, begun from wip/joined); your dev server's port: 5187. The makers have just ended; of the finds they say: ${JSON.stringify(made || null).slice(0, 5000)}. Merge wip/assets (the records), and bake what you need of loot and curios with tools/props/bake.py (through \`slot.sh heavy\`); the hand of the land (wip/finish, port 5183) bakes the rest and owns \`src/render/finish/\`: what you need changed there, change in small commits of their own and say so.

**Deliver**
1. **Everything on the author's list**: quest items and errands, keepsakes, relics, star stones, shards, tomes and their stands, vials, laudanum, reagent, salts, cartridges, the lantern's oils, gold, caches and caskets, the keepsake box, foes' loot, chests; the weapons in the hand, on the rack, on the ground and in the menus; the lamp's vessels in the shop. The swap points are \`showpieces.build\`, \`curios.ts\`, \`errandForm\`, \`oilVessel\`, \`foeLootFigure\`, \`keepsakeFigure\`, \`lootCasket\`, \`armsMeshes.ARMS\`, and the menus' own small renderer. Make one table of them all first (each thing the game can show, where, which model, which state), put it into your progress note, and end with none unaccounted for: what has no model, say why, and whether one we have, or the bench, could serve.
2. **Their manners stay**: lids, stoppers, blades, cylinders move as they do today, out of Tripo's own parts; caskets stay green, shard caches magenta, the vial keeps its rise and float, flames and floats stay; the take-up (\`lootTake.ts\` needs uGhost, uEmissive, userData.emissive); a weapon's grip lies on (0, y, .02), its end toward -y, its edge toward +z, and every blow, trail, oil's sheen and blood on it sits where it sat; what is lit from within is lit only if its words say so: no neon, no rim light, no glow that the tale does not give.
3. **Seen**: each thing beside the old one from the same eye, in the world by lantern, in the hand (a row of frames of a blow for each weapon, from the third person and close), in the shop and turning in its menu, at 640 by 360 and at full size: does one know at a glance what it is? At least four rounds of hard criticism. What lies on the ground must be found as easily as before.
4. Another session (branch claude/inspiring-meitner-zyese7, pull request 575) makes afflictions and oils for the weapons: read what vessels it adds (\`git fetch origin claude/inspiring-meitner-zyese7\` and its diff of src/render and src/data, as information only), and make your swap so that its things can take a model in one line.
5. Tests: every kind's id resolves to a model or a named exception; its parts are there; the demo build carries what it shows and no more; the old tests kept true. Licences and credits; docs/FINISH.md, MAP, TOOLS; an entry for docs/DECISIONS.md and lines for CHANGELOG.md in a player's words.
Twelve named pairs of pictures, old beside new, in ${S}/shots/items/. Commit in steps. Before handing over: \`npx tsc --noEmit\`, \`npm run check:shell\`, and the tests that touch items, loot, curios, arms, showpieces, menus, the demo, licences, in parts side by side through \`slot.sh heavy\`.`, { label: 'items', phase: 'Items', schema: DONE, effort: 'xhigh' })

phase('Make')
const [paidFor, lootLane, landRows] = await parallel([
  paid,
  async () => {
    const made = await loot()
    const inGame = await items(made)
    const judged = await agent(`You are a hard judge of the game's **new finds, wares and weapons**. You did not make them and owe nobody kindness. ${common}

They stand in ${S}/wt/items (branch wip/items); their hand says: ${JSON.stringify(inGame || null).slice(0, 7000)}
Start a dev server there on port 5193; the game as it was is at http://localhost:5174. Change no file. Look at every kind of thing one finds, buys, is given and carries, old and new from the same eye, by lantern on the ground, in the hand in the middle of a blow, in the shop, in the menus: at least thirty pairs, chosen by you, most of them as the game shows itself by default (640 by 360). Take up ten things; open five caskets and boxes; strike, load and oil with every weapon. Read for each relic, keepsake, errand and tome what the game's own words say of it: is it that, and nothing added?
For each pair say plainly which is better and why: is it known at a glance, is it in its time, is it a toy, is it too clean, too pale, too shiny, does it float, sink, clip into the hand, lose its motion? The faults in the order of how much they take from the game, each with its picture and, if you can find it, its cause.`, { label: 'judge:items', phase: 'Judge', schema: FAULTS, effort: 'xhigh' })
    const mended = await agent(`You **mend** what a judge found in the game's new finds, wares and weapons. ${common}

Your copy: ${S}/wt/items (branch wip/items, port 5187). Their hand said: ${JSON.stringify(inGame || null).slice(0, 5000)}
The judge: ${JSON.stringify(judged || 'was cut off: be your own judge, old beside new, thirty things').slice(0, 15000)}
Check each fault before you mend it; take those that stand everywhere before those of one thing. Where a model stays poorer than what it replaces after an honest try, the old one stays, and you say so. The same pictures again, before and after. Then merge wip/joined, both typechecks, and the tests of what you touched. Commit in steps.`, { label: 'items:mending', phase: 'Mend', schema: DONE, effort: 'xhigh' })
    return { made, inGame, judged, mended }
  },
  land,
])
return { paidFor, lootLane, landRows }
