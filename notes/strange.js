export const meta = {
  name: 'strange-flora',
  description: 'Plant the Beyond and the five places of the Outer Dark that had nothing growing, then let fresh eyes refute and mend each',
  phases: [
    { title: 'Plant', detail: 'two places to a planter' },
    { title: 'Critic', detail: 'fresh eyes: refute, then mend' },
  ],
}
const S = '/tmp/claude-0/s/642189531854/scratchpad'
const LANES = args.lanes // [{ id, tree, branch, port, realms }]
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
const common = (l) => `Your worktree: ${l.tree} (branch ${l.branch}; its dev server runs at http://127.0.0.1:${l.port}). Everything you write goes there or into your scratch folder ${S}/s_${l.id}/ (make it; keep notes.md in it up to date after every step). IF notes.md IS THERE ALREADY, READ IT FIRST AND GO ON FROM IT: somebody was cut off. Use absolute paths: your shell falls back to another folder between calls.

The author's words: "yes, add strange flora to the Beyond and Outer Dark too", "you can use tripo for them"; before that "Increase the density of flora in the dreamlands by an extremely huge amount, but make everything consistently designed/compositioned", "also do the same for every other region where it could need way more density". For the Outer Dark they once asked for "visually striking and meticulously polished".

Then, shown one sculpt in each of the six places: "why do all the regions look so empty ?" They are right, and plants alone will not mend it: these lands hold half the stones and ruins of any other realm, strewn evenly over flat ground. So you FILL the land in every category, its masses and its ground's shape first and the growth with them, as the last section of docs/FLORA_OUTER.md says. If a picture from the road could still be called empty by somebody who sees it for the first time, you are not done.

Read in this order: ${S}/brief.md, ${S}/flora_brief.md, ${S}/planters.md (the rules of the work), docs/FLORA_OUTER.md whole (the direction for your places: your law), docs/FLORA.md "Planting a realm", src/data/plantings.ts, one planted realm as the worked example (src/data/plantings/kn_yan.ts and src/render/planting/forms/kn_yan.ts), src/render/planting/{family,brush,sprout,drape}.ts, src/data/plantWays.ts and the head of src/render/shaders/ways.ts (what the wind channels mean there). Then \`grep -n "<realm>" docs/DECISIONS.md\` (2 MB: never whole), the place in src/data/looks.ts, poisOuter.ts / poisBeyond.ts, docs/BOSS_PLACES.md; its tales as text in ${S}/outer/tales/; where its signs, gates and arenas stand in ${S}/outer/places.json; its pictures before in ${S}/outer/before/.

How you look at it: first rounds with the viewer without a browser (${S}/p_old/t/view.mjs with run.mjs, see "MY OWN QUICK VIEWER" in ${S}/p_old/notes.md: copy both). For look and motion the studio, through the queue: \`export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs; ${S}/slot.sh node tools/plant_studio.mjs <out.png> --url http://127.0.0.1:${l.port} --near 1 ...\` (usage at its top; \`--alone <region> <form>\`; a place ending in \`/stands=<id>\` sets a sculpt there; \`--frames 6 --gap 500\` for the way). At most three views a run. The running game (tools/plant_shots.mjs, through the queue) once a place at the end, at the play camera. Four cores and 16 GB are shared: one picture or test of yours at a time, nothing left running; look at contact sheets. Wait with one command of up to 280 s, not many short ones.

What good is: one idea and one motion to a place, seen at the size of a thumbnail; DENSE where there is growth, and the bareness between meant; a hand, not a vector (no clip-art, no even comb, no row of lollipops, no flat cut-out); of this tale alone; dark enough that the investigator, a foe and a telegraph stand out, and never a hole; no anomaly's hue; roads, gates, signs, chests, camps and arenas clear; Azathoth's hole never hidden; the photographed ground seen where the tale wants it bare. The ways are new and have been seen by nobody in motion: judge them hard, as motion (is it stiff, is it too much, does a hood swing its whole body when it should turn?), and better the numbers in src/data/plantWays.ts or the code for YOUR way where pictures say so, in a commit of its own headed "engine:". New Tripo sculpts: only if one truly looks better than code, and say so in your report instead of ordering it.

Your files: src/data/plantings/<realm>.ts, src/render/planting/forms/<realm>.ts, your places' own lines in src/data/regions.ts, regionFeatures.ts and relief.ts (a land's shape moves what stands on it: run tests/worldgen*.test.ts and the arenas', roads' and gates' tests that cover your places afterwards), new props where the place needs its own, one line each in PLANTINGS and FAMILIES (none of these places is in the demo: the __DEMO__ pattern), the old strewn cover of the place turned off, its section in docs/FLORA_OUTER.md corrected to what stands. Commit every quarter of an hour, messages in plain words ending with the text of ${S}/trailer.txt. Never push, never fetch; \`git merge claude/wonderful-meitner-33uooz\` takes the engine's newest. Before you hand over: \`npx tsc --noEmit\` clean and \`${S}/slot.sh npx vitest run --hookTimeout 400000 --testTimeout 300000 tests/plantings.test.ts tests/plantForms.test.ts tests/plantWays.test.ts\`. Never skip, loosen or delete a test.

Be sparing with the allowance (it is shared and runs out), never with the result: parts of files, not whole ones twice; independent commands in one call.`
const planter = (l) => `You plant two places of Seventy Steps, a retro-3D Lovecraftian soulslike (TypeScript, Three.js): ${l.realms.join(' and ')}. ${common(l)}

Three rounds of pictures at the least for each place: the whole planted roughly at once, then look, list what is wrong, mend.`
const critic = (l, r) => `Somebody else has planted ${l.realms.join(' and ')} in Seventy Steps, a retro-3D Lovecraftian soulslike (TypeScript, Three.js), and says: ${JSON.stringify(r)}

You did not make it and owe it nothing. Photograph both places yourself (the wide view one has on coming in, the play camera, near, six frames of the motion), put them beside the pictures before and beside two other realms of the game, and try to REFUTE: that it is dense and composed and no longer empty (stones, ruins, the ground's own shape, growth), that it is this tale's alone, that its motion is not stiff and not silly, that nothing hides the great thing of the place, a foe, a road, a chest; that the sculpts and the coded growth look like one artist's work. Check the claims in the report that can be checked. Write the list of what is wrong, the worst first, into your notes; then MEND it all, photograph again, and go round until nothing on the list is left that can be mended. ${common(l)}`

const results = await pipeline(
  LANES,
  (l) => agent(planter(l), { label: `plant:${l.id}`, phase: 'Plant', schema: REPORT }),
  (r, l) => agent(critic(l, r), { label: `critic:${l.id}`, phase: 'Critic', schema: REPORT }).then((c) => ({ lane: l.id, planted: r, judged: c })),
)
return results
