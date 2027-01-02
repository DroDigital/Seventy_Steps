export const meta = {
  name: 'finish-and-strange',
  description: 'Finish and judge the twelve planted realms; plant and fill the Beyond and the five places of the Outer Dark, then judge them',
  phases: [
    { title: 'Finish', detail: 'fresh hands on each lane: last rounds of the second pair, then critic of all four realms' },
    { title: 'Strange', detail: 'two strange places to a planter: masses, ground, growth, motion' },
    { title: 'Critic', detail: 'fresh eyes on the strange places: refute, then mend' },
  ],
}
const S = '/tmp/claude-0/s/642189531854/scratchpad'
const LANES = [
  { id: 'ne', port: 5191, a: ['hub', 'arkham'], b: ['dunwich', 'providence'] },
  { id: 'deep', port: 5192, a: ['vermont', 'innsmouth'], b: ['rlyeh', 'black_wood'] },
  { id: 'old', port: 5193, a: ['yuggoth', 'kn_yan'], b: ['pnakotus', 'mountains'] },
]
const STRANGE = [
  { id: 'gates', tree: '/home/user/w_a_four', branch: 'wip/a_four', port: 5194, realms: ['beyond', 'spheres'] },
  { id: 'peak', tree: '/home/user/w_a_wing', branch: 'wip/a_wing', port: 5195, realms: ['cloud_summit', 'pale_lattice'] },
  { id: 'court', tree: '/home/user/w_a_low', branch: 'wip/a_low', port: 5196, realms: ['piping_dark', 'court_centre'] },
]
const REPORT = {
  type: 'object',
  properties: {
    realms: { type: 'array', items: { type: 'object', properties: {
      realm: { type: 'string' },
      looks: { type: 'string', description: 'what one sees there now and how it moves, in plain words' },
      before: { type: 'string', description: 'absolute path' },
      after: { type: 'array', items: { type: 'string' }, description: 'absolute paths of the best pictures, the widest view first, a row of frames of its way last' },
      cost: { type: 'string', description: 'triangles, draws, milliseconds before and after at the densest view' },
      short: { type: 'string', description: 'honestly what falls short or was not checked' },
    }, required: ['realm', 'looks', 'before', 'after', 'cost', 'short'] } },
    engine: { type: 'string', description: 'changes outside the realms\' own files, by commit' },
    tests: { type: 'string', description: 'what was run and what came of it' },
    commit: { type: 'string' },
  },
  required: ['realms', 'engine', 'tests', 'commit'],
}
const planter = (l) => `You are one of those who plant the realms of Seventy Steps, a retro-3D soulslike (TypeScript, Three.js). The author's words: "Increase the density of flora in the dreamlands by an extremely huge amount, but make everything consistently designed/compositioned", then "also do the same for every other region where it could need way more density".

Your worktree: /home/user/w_p_${l.id} (branch wip/p_${l.id}; its dev server runs at http://127.0.0.1:${l.port}). Everything you write goes there or into your scratch folder ${S}/p_${l.id}/ (make it; keep notes.md in it up to date after every step: what is done, what you decided, what is next). IF notes.md IS THERE ALREADY, READ IT FIRST AND GO ON FROM IT: somebody before you, or you yourself, was cut off or has handed over to you. Use absolute paths.

Read, in this order, before you write a line: ${S}/brief.md (the rules of the place; "never merge" has one exception: you may run \`git merge claude/wonderful-meitner-33uooz\` in your own worktree to take the engine's newest), ${S}/flora_brief.md, ${S}/families.md (the direction for your realms), ${S}/planters.md, docs/FLORA.md "Planting a realm" and the Dreamlands' plan under it, then src/data/plantings.ts, src/data/plantings/dreamlands.ts, src/render/planting/forms/dreamlands.ts, src/render/planting/{family,brush,sprout,drape}.ts. Then \`grep -n "<realm>" docs/DECISIONS.md\` (2 MB: never read it whole) for what the author said of your realms, the realm's look in src/data/looks.ts, and its "before" pictures in ${S}/land_before/ (signs to a realm: ${S}/signs.json).

How you look at it: \`export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs; ${S}/slot.sh node tools/plant_studio.mjs <out.png> --url http://127.0.0.1:${l.port} ...\` (usage at the top of the file; \`--alone\` for the plants by themselves, places for the land, \`--frames\` for the wind, \`--fight\`). The machine has four cores and 16 GB for eight workers: the studio for every round, the running game (tools/plant_shots.mjs) only once a realm at the very end, never two pictures of yours at once, and nothing of yours left running. Sculpts on your land: \`node tools/ground_studio.mjs <out> --views s:<id> <realm>\`.

STATE ON 2 JANUARY, 00:10: hub, arkham, vermont, innsmouth, yuggoth, kn_yan and the Dreamlands are planted, and all of it, with every lane's animals and waters, is one tree: your worktree stands level with it. The engine is done (docs/FLORA.md "Planting a realm" tells of every measure: bands, beds, heart, toward, groves, avenue, glades with rings and ways, runs, climbers, marsh, hills). ${S}/p_old/t/view.mjs with ${S}/p_old/t/run.mjs is a viewer without a browser and without a queue (see ${S}/p_old/notes.md, "MY OWN QUICK VIEWER"): copy the two into your own folder and do your first rounds with it; the studio is for judging the look. In the studio use \`--near 1\` and at most three views a run: with 25 chunks the page dies of memory. \`--unplanted\` shows the land as it was. The lead mends these in the engine now, so leave them: climbers pushed by whoever walks by, a glade's trees, the climbers' and the sheet's long steps, the shadows of the hills' growth.
BE SPARING WITH THE ALLOWANCE, never with the result: it is shared by all and ran out three times, each time before the last realm was done. You have about two hours. Read the parts of a file you need, not whole files again; look at pictures as contact sheets; wait with one command that sleeps up to 280 s, not with many short ones; run independent commands together in one call; write notes.md as you go, so that a cut costs nothing. Commit every quarter of an hour.

What good is, and what has been sent back before:
- DENSE: the ground closed or its bareness meant, growth to the edge of sight, several times what was there, in masses with a shape. COMPOSED: judge the picture at the size of a thumbnail. Drifts, lines, a glade, a framed road, something dark against something pale. If it is noise there, it is noise.
- A HAND, NOT A VECTOR: bitten, folded, browned leaves, uneven spacing and size, mottling in the leaf's own hue. No clip-art, no confetti, no even comb, no row of lollipops, no flat cut-out seen edge on.
- OF THIS TALE ALONE: if the plants could be swapped with a neighbour's, it has failed.
- Seen at night through the realm's grade: a plant with no pale part is a hole past ten metres; a plant too bright or too saturated in the lantern looks like plastic (leaves turning bright green or coral at night is a known fault). No hue of the anomalies.
- Fair: roads, doors, signs, camps, foes' posts, chests and telegraphs stay seen. Nothing waist-high across the only way.
- The photographed ground (1024 texels) under it is new and good: let it be seen where the tale wants bare ground, and match the floor plants to it in colour.

Your files: src/data/plantings/<realm>.ts and src/render/planting/forms/<realm>.ts for each of your realms, their one line in PLANTINGS (src/data/plantings.ts) and FAMILIES (src/render/planting/family.ts) (hub and arkham are in the demo, no other realm is: keep to the __DEMO__ pattern), and each realm's section in docs/FLORA.md after the Dreamlands', written first as the plan and corrected last to what stands. The engine belongs to another worker: a small mend you cannot do without goes into a commit of its own with "engine:" at the head of its message, and into your report.

Commit early and often (messages in plain words, ending with the text of ${S}/trailer.txt). Before you hand over: \`npx tsc --noEmit\` clean, and through the queue \`${S}/slot.sh npx vitest run --hookTimeout 400000 --testTimeout 300000 tests/plantings.test.ts tests/plantForms.test.ts\` and, for hub or arkham, tests/demoLeak.test.ts. Never skip, loosen or delete a test.`

const common = (l) => `Your worktree: ${l.tree} (branch ${l.branch}; its dev server runs at http://127.0.0.1:${l.port}). Everything you write goes there or into your scratch folder ${S}/s_${l.id}/ (make it; keep notes.md in it up to date after every step). IF notes.md IS THERE ALREADY, READ IT FIRST AND GO ON FROM IT: somebody was cut off. Use absolute paths: your shell falls back to another folder between calls.

The author's words: "yes, add strange flora to the Beyond and Outer Dark too", "you can use tripo for them"; before that "Increase the density of flora in the dreamlands by an extremely huge amount, but make everything consistently designed/compositioned", "also do the same for every other region where it could need way more density". For the Outer Dark they once asked for "visually striking and meticulously polished".

Then, shown one sculpt in each of the six places: "why do all the regions look so empty ?" They are right, and plants alone will not mend it: these lands hold half the stones and ruins of any other realm, strewn evenly over flat ground. So you FILL the land in every category, its masses and its ground's shape first and the growth with them, as the last section of docs/FLORA_OUTER.md says. If a picture from the road could still be called empty by somebody who sees it for the first time, you are not done.

Read in this order: ${S}/brief.md, ${S}/flora_brief.md, ${S}/planters.md (the rules of the work), docs/FLORA_OUTER.md whole (the direction for your places: your law), docs/FLORA.md "Planting a realm", src/data/plantings.ts, one planted realm as the worked example (src/data/plantings/kn_yan.ts and src/render/planting/forms/kn_yan.ts), src/render/planting/{family,brush,sprout,drape}.ts, src/data/plantWays.ts and the head of src/render/shaders/ways.ts (what the wind channels mean there). Then \`grep -n "<realm>" docs/DECISIONS.md\` (2 MB: never whole), the place in src/data/looks.ts, poisOuter.ts / poisBeyond.ts, docs/BOSS_PLACES.md; its tales as text in ${S}/outer/tales/; where its signs, gates and arenas stand in ${S}/outer/places.json; its pictures before in ${S}/outer/before/.

How you look at it: first rounds with the viewer without a browser (${S}/p_old/t/view.mjs with run.mjs, see "MY OWN QUICK VIEWER" in ${S}/p_old/notes.md: copy both). For look and motion the studio, through the queue: \`export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs; ${S}/slot.sh node tools/plant_studio.mjs <out.png> --url http://127.0.0.1:${l.port} --near 1 ...\` (usage at its top; \`--alone <region> <form>\`; a place ending in \`/stands=<id>\` sets a sculpt there; \`--frames 6 --gap 500\` for the way). At most three views a run. The running game (tools/plant_shots.mjs, through the queue) once a place at the end, at the play camera. Four cores and 16 GB are shared: one picture or test of yours at a time, nothing left running; look at contact sheets. Wait with one command of up to 280 s, not many short ones.

What good is: one idea and one motion to a place, seen at the size of a thumbnail; DENSE where there is growth, and the bareness between meant; a hand, not a vector (no clip-art, no even comb, no row of lollipops, no flat cut-out); of this tale alone; dark enough that the investigator, a foe and a telegraph stand out, and never a hole; no anomaly's hue; roads, gates, signs, chests, camps and arenas clear; Azathoth's hole never hidden; the photographed ground seen where the tale wants it bare. The ways are new and have been seen by nobody in motion: judge them hard, as motion (is it stiff, is it too much, does a hood swing its whole body when it should turn?), and better the numbers in src/data/plantWays.ts or the code for YOUR way where pictures say so, in a commit of its own headed "engine:". New Tripo sculpts: only if one truly looks better than code, and say so in your report instead of ordering it.

Your files: src/data/plantings/<realm>.ts, src/render/planting/forms/<realm>.ts, your places' own lines in src/data/regions.ts, regionFeatures.ts and relief.ts (a land's shape moves what stands on it: run tests/worldgen*.test.ts and the arenas', roads' and gates' tests that cover your places afterwards), new props where the place needs its own, one line each in PLANTINGS and FAMILIES (none of these places is in the demo: the __DEMO__ pattern), the old strewn cover of the place turned off, its section in docs/FLORA_OUTER.md corrected to what stands. Commit every quarter of an hour, messages in plain words ending with the text of ${S}/trailer.txt. Never push, never fetch; \`git merge claude/wonderful-meitner-33uooz\` takes the engine's newest. Before you hand over: \`npx tsc --noEmit\` clean and \`${S}/slot.sh npx vitest run --hookTimeout 400000 --testTimeout 300000 tests/plantings.test.ts tests/plantForms.test.ts tests/plantWays.test.ts\`. Never skip, loosen or delete a test.

Be sparing with the allowance (it is shared and runs out), never with the result: parts of files, not whole ones twice; independent commands in one call.`
const strangePlanter = (l) => `You plant two places of Seventy Steps, a retro-3D Lovecraftian soulslike (TypeScript, Three.js): ${l.realms.join(' and ')}. ${common(l)}

Three rounds of pictures at the least for each place: the whole planted roughly at once, then look, list what is wrong, mend.`
const strangeCritic = (l, r) => `Somebody else has planted ${l.realms.join(' and ')} in Seventy Steps, a retro-3D Lovecraftian soulslike (TypeScript, Three.js), and says: ${JSON.stringify(r)}

You did not make it and owe it nothing. Photograph both places yourself (the wide view one has on coming in, the play camera, near, six frames of the motion), put them beside the pictures before and beside two other realms of the game, and try to REFUTE: that it is dense and composed and no longer empty (stones, ruins, the ground's own shape, growth), that it is this tale's alone, that its motion is not stiff and not silly, that nothing hides the great thing of the place, a foe, a road, a chest; that the sculpts and the coded growth look like one artist's work. Check the claims in the report that can be checked. Write the list of what is wrong, the worst first, into your notes; then MEND it all, photograph again, and go round until nothing on the list is left that can be mended. ${common(l)}`


const NOW = `STATE ON 2 JANUARY, 09:57 UTC: everything of every lane is merged into claude/wonderful-meitner-33uooz and your worktree stands level with it (393 tests of the plantings pass). The machine was restarted: nothing of what older notes call "running" or "queued" runs any more. Another worker shares the machine for the Stairs of Slumber. The author's allowance is one for all, and ran out four times: work to a clear end, in about an hour and a half.`
const finisher = (l) => `${planter(l)}

${NOW}

YOUR TASK: ${l.b.join(' and ')} were planted in this worktree by somebody who was cut off at the last rounds, ${l.a.join(' and ')} by others before; you finish and you are the critic of all four, with fresh eyes. First do what ${S}/p_${l.id}/notes.md leaves open for ${l.b.join(' and ')} (its last entries). Then, for each of ${[...l.a, ...l.b].join(', ')}: photograph the land from its sign (${S}/signs.json), from a road, from a hill afar, and in a grove or glade or at a camp, and try to REFUTE that it is good. Is it dense to the edge of sight, or only near? Are there three depths in the picture (the note of 01:20 at the end of ${S}/planters.md: the author asked twice why the regions look so empty)? Composed, or strewn? Could these plants stand in another realm? Does any look like clip-art, plastic, a cut-out, a comb? Do the sculpts and the coded plants look like one artist's? Are roads, signs, chests and foes seen? Does anything pop, float, sink, stand in a wall, or look stiff in a row of frames in the wind? Does the tale say so? Write the faults into notes.md, worst first, and mend them all, photographing each again; what is beyond mending say plainly. Then the cost at each realm's densest view before and after (\`--timed\`, \`--unplanted\`), the tests, docs/FLORA.md corrected to what stands, a last commit, your report.`

const results = await parallel([
  ...LANES.map((l) => () => agent(finisher(l), { label: `finish:${[...l.a, ...l.b].join('+')}`, phase: 'Finish', schema: REPORT }).then((r) => ({ lane: l.id, judged: r }))),
  ...STRANGE.map((l) => async () => {
    const planted = await agent(`${strangePlanter(l)}

${NOW} The sculpts' pictures: ${S}/outer/tripo/sheet.png and ${S}/outer/p/close.png.`, { label: `plant:${l.realms.join('+')}`, phase: 'Strange', schema: REPORT })
    const judged = await agent(`${strangeCritic(l, planted)}

${NOW}`, { label: `critic:${l.realms.join('+')}`, phase: 'Critic', schema: REPORT })
    return { lane: l.id, planted, judged }
  }),
])
return results
