export const meta = {
  name: 'plant-the-realms',
  description: 'Plant twelve realms, each as one composed garden of its own: two planters and a critic who mends, in each of three worktrees',
  phases: [
    { title: 'Plant', detail: 'two realms to a planter, three rounds of pictures at the least' },
    { title: 'Critic', detail: 'fresh eyes on all four realms of the lane: refute, then mend' },
  ],
}
const S = '/tmp/claude-0/s/642189531854/scratchpad'
const LANES = [
  { id: 'ne', port: 5191, a: ['hub', 'arkham'], b: ['dunwich', 'providence'] },
  { id: 'deep', port: 5192, a: ['vermont', 'innsmouth'], b: ['rlyeh', 'black_wood'] },
  { id: 'old', port: 5193, a: ['yuggoth', 'kn_yan'], b: ['pnakotus', 'mountains'] },
]
const common = (l) => `You are one of those who plant the realms of Seventy Steps, a retro-3D soulslike (TypeScript, Three.js). The author's words: "Increase the density of flora in the dreamlands by an extremely huge amount, but make everything consistently designed/compositioned", then "also do the same for every other region where it could need way more density".

Your worktree: /home/user/w_p_${l.id} (branch wip/p_${l.id}; its dev server runs at http://127.0.0.1:${l.port}). Everything you write goes there or into your scratch folder ${S}/p_${l.id}/ (make it; keep notes.md in it up to date after every step: what is done, what you decided, what is next). IF notes.md IS THERE ALREADY, READ IT FIRST AND GO ON FROM IT: somebody before you, or you yourself, was cut off or has handed over to you. Use absolute paths.

Read, in this order, before you write a line: ${S}/brief.md (the rules of the place; "never merge" has one exception: you may run \`git merge claude/wonderful-meitner-33uooz\` in your own worktree to take the engine's newest), ${S}/flora_brief.md, ${S}/families.md (the direction for your realms), ${S}/planters.md, docs/FLORA.md "Planting a realm" and the Dreamlands' plan under it, then src/data/plantings.ts, src/data/plantings/dreamlands.ts, src/render/planting/forms/dreamlands.ts, src/render/planting/{family,brush,sprout,drape}.ts. Then \`grep -n "<realm>" docs/DECISIONS.md\` (2 MB: never read it whole) for what the author said of your realms, the realm's look in src/data/looks.ts, and its "before" pictures in ${S}/land_before/ (signs to a realm: ${S}/signs.json).

How you look at it: \`export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs; ${S}/slot.sh node tools/plant_studio.mjs <out.png> --url http://127.0.0.1:${l.port} ...\` (usage at the top of the file; \`--alone\` for the plants by themselves, places for the land, \`--frames\` for the wind, \`--fight\`). The machine has four cores and 16 GB for eleven workers: the studio for every round, the running game (tools/plant_shots.mjs) only once a realm at the very end, never two pictures of yours at once, and nothing of yours left running. Sculpts on your land: \`node tools/ground_studio.mjs <out> --views s:<id> <realm>\`.

STATE ON 1 JANUARY, 14:00: the first planters were cut off by a usage limit after forty minutes. All they had is committed in your worktree and merged with the other lanes' and the Dreamlands' newest: one engine for all (measures hollow, creek, off; Planting.heart, Place.toward, groves as a list, bands.one, Glades.rings and ways, runs). Go on from there; do not write again what is written. ${S}/p_old/t/view.mjs with ${S}/p_old/t/run.mjs is a viewer without a browser or a queue (see ${S}/p_old/notes.md, "MY OWN QUICK VIEWER"): copy the two into your own folder and use it for your first rounds; the studio is for judging the look. The studio draws the real trees (the old low-poly ones were a fault of the studio, mended).
BE SPARING WITH THE ALLOWANCE, never with the result: it is shared by all and ran out once. Read the parts of a file you need, not whole files again; look at pictures as contact sheets; wait with one command that sleeps up to 280 s, not with many short ones; run independent commands together in one call; write notes.md as you go, so that a cut costs nothing. Commit every quarter of an hour.

What good is, and what has been sent back before:
- DENSE: the ground closed or its bareness meant, growth to the edge of sight, several times what was there, in masses with a shape. COMPOSED: judge the picture at the size of a thumbnail. Drifts, lines, a glade, a framed road, something dark against something pale. If it is noise there, it is noise.
- A HAND, NOT A VECTOR: bitten, folded, browned leaves, uneven spacing and size, mottling in the leaf's own hue. No clip-art, no confetti, no even comb, no row of lollipops, no flat cut-out seen edge on.
- OF THIS TALE ALONE: if the plants could be swapped with a neighbour's, it has failed.
- Seen at night through the realm's grade: a plant with no pale part is a hole past ten metres; a plant too bright or too saturated in the lantern looks like plastic (leaves turning bright green or coral at night is a known fault). No hue of the anomalies.
- Fair: roads, doors, signs, camps, foes' posts, chests and telegraphs stay seen. Nothing waist-high across the only way.
- The photographed ground (1024 texels) under it is new and good: let it be seen where the tale wants bare ground, and match the floor plants to it in colour.

Your files: src/data/plantings/<realm>.ts and src/render/planting/forms/<realm>.ts for each of your realms, their one line in PLANTINGS (src/data/plantings.ts) and FAMILIES (src/render/planting/family.ts) (hub and arkham are in the demo, no other realm is: keep to the __DEMO__ pattern), and each realm's section in docs/FLORA.md after the Dreamlands', written first as the plan and corrected last to what stands. The engine belongs to another worker: a small mend you cannot do without goes into a commit of its own with "engine:" at the head of its message, and into your report.

Commit early and often (messages in plain words, ending with the text of ${S}/trailer.txt). Before you hand over: \`npx tsc --noEmit\` clean, and through the queue \`${S}/slot.sh npx vitest run --hookTimeout 400000 --testTimeout 300000 tests/plantings.test.ts tests/plantForms.test.ts\` and, for hub or arkham, tests/demoLeak.test.ts. Never skip, loosen or delete a test.`

const REPORT = {
  type: 'object',
  properties: {
    realms: { type: 'array', items: { type: 'object', properties: {
      realm: { type: 'string' },
      looks: { type: 'string', description: 'what one sees there now, in plain words, and how it moves' },
      before: { type: 'string', description: 'absolute path' },
      after: { type: 'array', items: { type: 'string' }, description: 'absolute paths of the best pictures, the widest view first' },
      cost: { type: 'string', description: 'triangles, draws, milliseconds before and after at the densest view' },
      short: { type: 'string', description: 'honestly what falls short or was not checked' },
    }, required: ['realm', 'looks', 'before', 'after', 'cost', 'short'] } },
    engine: { type: 'string', description: 'changes outside the realms\' own files, by commit' },
    tests: { type: 'string', description: 'what was run and what came of it' },
    commit: { type: 'string' },
  },
  required: ['realms', 'engine', 'tests', 'commit'],
}

return pipeline(LANES,
  (l) => agent(`${common(l)}

YOUR REALMS: ${l.a.join(' and ')}. Plant both, whole: the plan, the family, the places, the glades, groves, climbers, and the sculpted stands that are theirs. Three rounds of pictures at the least for each, each opened and judged, each fault listed in notes.md and mended.`, { label: `plant:${l.a.join('+')}`, phase: 'Plant', schema: REPORT }),
  (before, l) => agent(`${common(l)}

YOUR REALMS: ${l.b.join(' and ')}. ${l.a.join(' and ')} were planted in this worktree before you, by another. Begin there: photograph them from three places each, look at them as somebody who did not make them, and mend what is weak in them (an hour's work at the most, each mend shown by a picture). What you learn there serves your own. Then plant your two, whole: the plan, the family, the places, the glades, groves, climbers, and the sculpted stands that are theirs. Three rounds of pictures at the least for each, each opened and judged, each fault listed in notes.md and mended. Your report covers all four realms.

What the one before you reported (their claims, not facts):
${JSON.stringify(before)}`, { label: `plant:${l.b.join('+')}`, phase: 'Plant', schema: REPORT }),
  (before, l) => agent(`${common(l)}

YOUR TASK: you are the critic of this lane, and you mend what you find. ${[...l.a, ...l.b].join(', ')} have been planted by others. First \`git merge claude/wonderful-meitner-33uooz\`. Then, for each realm, photograph the land from its signs (${S}/signs.json), from a road, from a hill afar, in a grove or glade and at a camp or a foe's post, and try to REFUTE that it is good: is it dense to the edge of sight, or only near? Composed, or strewn? Could these plants stand in another realm? Does any look like clip-art, plastic, a cut-out, a comb? Do the sculpts and the coded plants look like one artist's? Are roads, signs, chests and foes seen? Does anything pop, float, sink into the ground, stand in a wall or a house, or look stiff in a row of frames in the wind? Does it hold beside the Dreamlands' pictures in ${S}/flora/? Does the tale say so? Write the faults down in notes.md, worst first, and mend them all, photographing each again; what is beyond mending say plainly. Then one look at each realm in the running game (tools/plant_shots.mjs), and the cost at its densest view before and after. End by correcting docs/FLORA.md to what stands. Your report covers all four realms.

What they reported (claims, not facts):
${JSON.stringify(before)}`, { label: `critic:${l.id}`, phase: 'Critic', schema: REPORT }))