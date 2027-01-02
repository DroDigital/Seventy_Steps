export const meta = {
  name: 'props-land',
  description: 'Every open-world prop that has a Tripo model wears it, seen in the running game, judged hard and mended',
  phases: [
    { title: 'Land', detail: 'the rest of the bake, every model on its real places, the share of the land that wears one' },
    { title: 'Judge', detail: 'old beside new, by somebody who did not make it' },
    { title: 'Mend' },
  ],
}
const S = '/tmp/claude-0/s/191717298338/scratchpad'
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
const common = `S=${S}. The author's words: "Replace all generic open-world props (excluding trees and houses), dungeon and boss room assets, arena props, quest items, keepsakes, relics, and purchasable or lootable items with Tripo-generated assets. Ensure that destructible objects retain their functionality, utilizing Tripo's "split into parts" feature where necessary"; "preserving the high-quality textures of Tripo assets without degrading them to a retro aesthetic"; replace the old assets, do not add beside them; where the new is not better than the old side by side, the old one stays and it is said.
Read ${S}/notes/HANDBOOK.md first and whole: its sections on saving, thrift and "News from the lead" are orders. Then docs/rebuild/progress/finish.md (where the work stands, how every tool is called, what is decided) and ${S}/reports/pause-props.md; docs/FINISH.md; ${S}/reports/author-taste.md by grep. Do not start agents of your own.`

phase('Land')
const land = await agent(`You are the hand of the **props in the land**: every thing that stands about in the open world wears its Tripo model, for true, in the running game. ${common}

Your copy: ${S}/wt/finish (branch wip/finish; its server on port 5183, \`${S}/finish/up.sh\`). Merge wip/joined into it first, and \`npm ci\`.

**Deliver, in this order**
1. What the hand before you wrote last and never saw: pillars, monoliths, altars, crosses, obelisks, ruins and clusters that wear models (\`src/render/finish/setting.ts\`, \`src/data/finishFit.ts\`). Photograph them, mend them. \`tests/finish.test.ts\`.
2. The rest of the bake in the background through \`slot.sh heavy\` (the command is in the note; about 150 models), while you look.
3. **Every model on its real places**, by lantern and at the lightest hour: does it stand on the ground, at its true size beside the investigator (1.8 m) and a door, its front where the old one's was, in the right realm, its colours at home among what stands about it, its highlights its own? What is too pale, too dark, too large, out of its tale's age or place is mended by its record (size, uses, realms, turn) or its light (\`FINISH.tone\`), never by painting Tripo's picture. Variety: no two alike side by side, turned and chosen by their place.
4. **The share of the land that wears a model**, asked of the game's own swap (\`wornBy\`) and not by names: by kind and by realm, in numbers, before (none) and after; the list of what still wears the code's piece, with how many of each stand in the land, most first, and for each whether a model we have would serve it, or the bench (one model made into another in Blender), or a new one is needed: ${S}/work/land_left.md. Where one we have serves, do it.
5. **Breaking**: every kind that broke still breaks, at the same blows, with the same finds (a breakable is known by its place: no id, no place may change), into Tripo's own parts or true pieces that fall and lie; crates, barrels, chests, fences, gravestones, urns, bones photographed in a row of frames.
6. What the note lists as known and not mended: the arch of a ruin that cannot be walked through, a model that comes too late, a lost graphics context, birds and cats that sit at the old heights, the old sets that may take a model we have.
7. **The cost** in the worst place of each realm: draws, triangles, milliseconds as \`?perf\` tells them, before (http://localhost:5174) and after. A wood full of stones must not cost more than the code's stones did by more than a little; levels of detail do their work.
8. The demo carries only what it shows (tools/demo); licences and credits (docs/ASSETS.md); docs/FINISH.md, ${S}/notes/ASSET_GUIDE.md (the rule of the page), TOOLS, MAP; an entry in docs/DECISIONS.md and lines in CHANGELOG.md in a player's words.
Ten pairs of pictures, the old and the new from the very same place, named, into ${S}/shots/land/: a yard, a graveyard, a street, a hillside of stones, a ruin, a wharf, a wood, a dungeon's old room, one of the Dreamlands, one of the dead cities. Commit in steps (the baked files too). Before handing over: \`npx tsc --noEmit\`, \`npm run check:shell\`, and the tests that touch props, sets, breaking, colliders, the demo, licences, public files, streaming, in parts side by side through \`slot.sh heavy\`.`, { label: 'props:land', phase: 'Land', schema: DONE, effort: 'xhigh' })

phase('Judge')
const judged = await agent(`You are a hard judge of the game's **new props in the open world**. You did not make them and owe nobody kindness. ${common}

They stand in ${S}/wt/finish (branch wip/finish); their hand says: ${JSON.stringify(land || null).slice(0, 8000)}
Start a dev server there on port 5192; the game as it was is at http://localhost:5174. Change no file. From the very same places, old and new: at least twenty-four pairs over all realms, chosen by you and not by the hand that made them, half of them as the game shows itself by default (640 by 360), by lantern, by the moon, in the street's lamps, in rain; some close, some from thirty metres, for an outline that nobody can read at thirty metres has failed. Then walk a minute through three realms by script and look at the frames: does anything pop, float, sink, shimmer, flash, cast no shadow, stand twice in one place, block the way where nothing did, or let one through where something stands? Break ten things.
For each pair say plainly which is better and why. Is a thing out of its tale's age or place? Too clean, too pale, too shiny, a toy? Does one see the same stone again and again? Is anything still the code's old shape beside a Tripo thing?
The faults in the order of how much they take from the game, each with its picture and, if you can find it, its cause.`, { label: 'judge:props', phase: 'Judge', schema: FAULTS, effort: 'xhigh' })

phase('Mend')
const mended = await agent(`You **mend** what a judge found in the game's new props in the open world. ${common}

Your copy: ${S}/wt/finish (branch wip/finish, port 5183). Their hand said: ${JSON.stringify(land || null).slice(0, 5000)}
The judge: ${JSON.stringify(judged || 'was cut off: be your own judge, old beside new, twenty places').slice(0, 16000)}
Check each fault before you mend it; take those that stand everywhere before those of one place. Where a model stays poorer than what it replaces after an honest try, take it out of that use and say so. The same pictures again, before and after. Then merge wip/joined, both typechecks, and the tests of what you touched. Commit in steps.`, { label: 'props:mending', phase: 'Mend', schema: DONE, effort: 'xhigh' })
return { land, judged, mended }
