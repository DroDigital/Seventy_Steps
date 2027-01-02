export const meta = {
  name: 'surfaces-two',
  description: 'The photographed surfaces at full sharpness, then laid on everything that stays built in code, judged beside the old and mended',
  phases: [
    { title: 'Pages', detail: 'every kind made from its photograph, held beside it, mended' },
    { title: 'Lay', detail: 'on dungeons, halls, arenas, towns, monuments, roofs, roads of stone' },
    { title: 'Judge' },
    { title: 'Mend' },
  ],
}
const S = '/tmp/claude-0/s/191717298338/scratchpad'
const DONE = {
  type: 'object', required: ['done', 'notDone', 'tests', 'forNext', 'files'],
  properties: {
    done: { type: 'string' }, notDone: { type: 'string', description: 'plainly, also what was tried and failed' }, tests: { type: 'string', description: 'which were run and what they said' },
    forNext: { type: 'string', description: 'what the next hand must know: names, signatures, traps; 800 words at most' }, files: { type: 'array', items: { type: 'string' } },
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
const common = `S=${S}. The author's words behind this work: "you can significantly enhance all textures when keeping current code-generated assets and applying realistic finishes"; and newer, standing over any older line: "also for the new textures you will implement don't decimate them into that retro style, just at most fix tiling or adjust them a bit in blender or by code to make everything fit visually".
Read ${S}/notes/HANDBOOK.md first and whole: its sections on saving, thrift and "News from the lead" are orders (look at the news again after each commit). Then ${S}/notes/WORD_surfaces.txt (the author's word in full, with what follows from it), docs/FINISH.md (the contract of how surfaces and things are drawn), docs/SURFACES.md (what each kind is and how it is coded), docs/rebuild/progress/surfaces.md (where the work stands) and ${S}/reports/pause-surfaces.md. Do not start agents of your own.
Your copy: ${S}/wt/surfaces (branch wip/surfaces); port 5184. Other sessions make the land's own grounds, cliffs and cart roads from photographs (claude/wonderful-meitner-33uooz): none of ours goes there.`

phase('Pages')
const pages = await agent(`You are the hand of the **pages**: a hundred and three kinds of masonry, wood, plaster, metal, cloth, rock and stranger matter, each made from photographs, at their full sharpness. ${common}

Merge wip/joined into your copy first, and \`npm ci\`.
1. **The trial**: brick, castle, stone, ashlar, plaster, boards, by the tools as they now stand (\`make.py\`, \`lib/quilt.py\` and \`lib/marks.py\` are new and nobody has looked at their pages). Hold each beside its photograph at the same scale (\`pairs.py\`, never run yet), and its repetition over a wall of sixteen metres (\`again.py\`). Is the photograph still the photograph: its grain, its small colours, its depth? Does a seam, a ghost, a smear, a repeated stain show? Mend the tools until the six are as good as their photographs; then the rest will be.
2. **The order of the form page**: the lean in A and G, openness in R, gloss in B. Make \`render/finish/material.ts\` (\`finishedSurface\`) and its shader read that, with a test that holds page and shader to one another; docs/FINISH.md says so. Weigh once, side by side on a wall lit from the side and one metre from the eye, whether a form page at half the side loses anything that can be seen: if not, take it (it saves a third of the weight); if so, keep the full side.
3. **All kinds**, in this order. **First of all those the first rebuilt place wears** (${S}/wt/design/docs/places/alchemist_cellars.md section 10: its builder waits for them): Lutetian limestone in coursed rubble with dressed quoins, the same white with saltpetre to a man's height, limestone flags wet and nearly black, old lime plaster stained over stone, thin old red brick, cobble, worn and gapped oak plank, pegged elm plank, black oak, weathered lead, brown-rusted iron, rammed silt, living limestone in beds. Commit them as their own group and say so in your note. **Then** the twenty most used: what walls, floors, roofs, trims and timbers of dungeons, halls and towns wear (\`src/data/skins.ts\`, \`src/data/kits.ts\`, ${S}/reports/dungeon-look.md, ${S}/reports/textured-path.md say which); then those that are two metres broad; then the rest. In the background through \`slot.sh pages nice -n 10 ...\` (a place of its own, so that you do not wait for the bakes), ONE worker as long as \`free -g\` shows less than 6 GB available (the machine has 15, and the browsers and bakes of others fill it), in groups; every page looked at twice by your own eye, beside its photograph and laid out over a wall; the kinds the note names as likeliest to look drawn come first on the sheets, and get a better photograph (CC0 only, by \`fetch.py\`, credited) where the one they have cannot carry them. The tones that were judged right stay.
4. Into the repository in groups (\`public/surfaces\`), with their measures in \`src/data/surfaces.ts\`; the whole weight said; licences and credits in docs/ASSETS.md; docs/SURFACES.md, FINISH.md, MAP, TOOLS true again; both typechecks and the tests of data, licences and public files.
The best sheets, named, into ${S}/shots/surfaces/. Commit in steps: a group of pages a commit.`, { label: 'surfaces:pages', phase: 'Pages', schema: DONE, effort: 'xhigh' })

phase('Lay')
const laid = await agent(`You **lay** the photographed surfaces on everything in this game that stays built in code. ${common}

Their maker says: ${JSON.stringify(pages || 'was cut off: see its note and its last commits, and finish what is missing of the twenty most used kinds first').slice(0, 9000)}
First merge wip/joined (the new dungeon rooms and their drawing stand or grow there: \`git log --oneline wip/joined\`; the shell's \`src/render/chambers/matter.ts\` takes a surface by the name that \`src/data/skins.ts\` gives in \`photo\`). Read docs/SURFACE_MAPS.md, docs/SURFACE_DETAIL.md, docs/TOWNS.md, and by grep docs/PERFORMANCE.md, ${S}/reports/textured-path.md, ${S}/reports/author-taste.md, docs/DECISIONS.md (what the author said of walls, floors, bricks, creases, displacement, houses; and why a pass of triplanar maps was taken back on 2026-12-16: it was laid on everything at once, without looking).

1. **The world's materials take a photographed page** for a kind in the place of the generated one: filtered smoothly with its smaller copies, anisotropic on floors, at true size, its lean in every light, its hollows, its gloss; the relief that stands out of the wall near the lens (\`shaders/displace.ts\`, \`reliefMaps.ts\`, \`reliefAtlas.ts\`) fed from the photograph's own height, so that brick and stone truly stand out; the near and the far picture agreeing; what varies by place (grime, moss, damp, snow, sand, the tone of a realm or a dungeon) still acting; loaded by realm and dungeon ahead of need, the generated texture standing in until it is there; the limits of vectors and samplers kept (the shaders' tests). Never a texel grid, a dither or a colour step over a photographed page.
2. **Laid on**, one kind of place after another and looked at each time, not all at once: dungeons inside and out, boss halls, arenas; then towns' houses, churches, paved streets, piers; then monuments and scenes built in code, field walls, roofs, joinery, the traps' plates (cut out of the floor, they wear its texture); and the names in \`src/data/skins.ts\` for the new rooms.
3. **Seen, side by side** with the game as it was (http://localhost:5174), same eye, same light: six dungeons of different matter, four boss halls, four arenas, three towns by night and in rain, two monuments, a shop's inside. At least four rounds. A surface that is not better than what it replaces is reworked, or stays as it was, and you say so. Watch for: repetition across a large wall, bricks of the wrong size, stretched ends and tops, seams at corners, brightness (measure the mean of each picture before and after: it must not rise), shimmer in the distance, a plastic gloss, floors that swallow the inlays, walls that no longer belong to their realm.
4. The cost, measured before and after in the worst places (\`?perf\`), and the memory. Tests for the new; the old kept true (tests/textureParity.test.ts holds the generated ones, which stay as the stand-in; tests/trapPlates.test.ts holds the plates to the floor). The demo carries only what it shows.
Twelve named pairs in ${S}/shots/surfaces/. docs/FINISH.md, SURFACES.md, SURFACE_MAPS.md, TOOLS, MAP, ASSETS (credits); an entry for docs/DECISIONS.md and lines for CHANGELOG.md in a player's words. Commit in steps. Before handing over: both typechecks and the tests of everything touched, in parts side by side through \`slot.sh heavy\`.`, { label: 'surfaces:laying', phase: 'Lay', schema: DONE, effort: 'xhigh' })

phase('Judge')
const judged = await agent(`You are a hard judge of the game's **new surfaces** (walls, floors, roofs, streets, timbers). You did not make them and owe nobody kindness. ${common}

Their hand says: ${JSON.stringify(laid || null).slice(0, 8000)}
Start a dev server in ${S}/wt/surfaces on port 5194; the game as it was is at http://localhost:5174. Change no file. At least twenty-four pairs, old and new from the very same eye and light, chosen by you and not by the hand that laid them: dungeons, boss halls, arenas, streets, houses, churches, roofs, monuments, a shop; close, across a room, across a square; half of them as the game shows itself by default (640 by 360); by lantern, by lamps, by the moon, in rain; and walking, as a row of frames, for what shimmers, swims or jumps.
For each pair say plainly which is better and why. Is it the matter that the tale and the place call for, in its age? Is the scale true beside the investigator (1.8 m)? Does it repeat, stretch, glare, look like plastic or like a photograph glued on a box? Has the place grown lighter, flatter, or lost its realm's colour? Where a hero's outline no longer stands out before it, a fight is less fair: say where.
The faults in the order of how much they take from the game, each with its picture and, if you can find it, its cause.`, { label: 'judge:surfaces', phase: 'Judge', schema: FAULTS, effort: 'xhigh' })

phase('Mend')
const mended = await agent(`You **mend** what a judge found in the game's new surfaces. ${common}

Their hand said: ${JSON.stringify(laid || null).slice(0, 5000)}
The judge: ${JSON.stringify(judged || 'was cut off: be your own judge, old beside new, twenty places').slice(0, 15000)}
Check each fault before you mend it; take those that stand everywhere before those of one place. What stays poorer than the old after an honest try goes back to the old, and you say so. The same pictures again, before and after. Then merge wip/joined, both typechecks, and the tests of what you touched. Commit in steps.`, { label: 'surfaces:mending', phase: 'Mend', schema: DONE, effort: 'xhigh' })
return { pages, laid, judged, mended }
