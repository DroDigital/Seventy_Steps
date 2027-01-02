export const meta = {
  name: 'plant-and-judge',
  description: 'Plant the six realms that are left and judge all twelve; judge, mend and hand over every new animal',
  phases: [
    { title: 'Animals', detail: 'fresh eyes on each lane of animals: finish, refute, mend' },
    { title: 'Plant', detail: 'two realms to a planter' },
    { title: 'Critic', detail: 'fresh eyes on all four realms of a lane: refute, then mend' },
  ],
}
const S = '/tmp/claude-0/s/642189531854/scratchpad'
const LANES = [
  { id: 'ne', port: 5191, a: ['hub', 'arkham'], b: ['dunwich', 'providence'] },
  { id: 'deep', port: 5192, a: ['vermont', 'innsmouth'], b: ['rlyeh', 'black_wood'] },
  { id: 'old', port: 5193, a: ['yuggoth', 'kn_yan'], b: ['pnakotus', 'mountains'] },
]
const KEEPERS = [
  { id: 'four', port: 5194, kinds: `1. THE RED FOX of Miskatonic (region hub, in the demo): alone, by the walks and along walls of the university town. It trots on an errand of its own (a true trot, one line of prints, the brush level behind it), stops with a fore paw lifted, looks, listens at the grass, pounces once in a while on something one does not see, scratches, sits with its brush about its feet; when somebody comes it goes at a canter round the nearest corner, looking back once. It is no company of a lawn: it goes from place to place along the town's edge (give it its own way of life).
2. WHITE-TAILED DEER of Vermont: three to six at a wood's edge, mostly does and a yearling, now and then a buck. They browse, ears turning each by itself, a tail flicks; a head comes up, then all; one stamps a fore foot; then they bound off, tails up and white. They know of the Mi-Go and of the darkness that goes over the foxfire (render/wonders, data/wonders*.ts; SKY_VISITORS of vermont) before you do: every head to one side, and away. Two or three hundred pounds of deer stand beside the investigator: this one is the realm's pride, make it beautiful.
3. KANGAROOS of Pnakotus: far off on the crests of dunes, upright, listening, propped on the tail; then away in long even bounds, tail as the counterweight, a shadow under each. They keep farther off than any other.
4. BUOPOTHS of the Dreamlands: "quaint lumbering buopoths come shyly out of that wood to drink". No picture of one is in any tale, so it is ours to draw: great (bigger than an ox), soft, slow and shy, and like no beast one could name; not a hippopotamus, not an elephant, not a cartoon. Design it on three clay studies first and choose. One, or a mother and young, comes out of a grove to the water, looks about for a long time, kneels or spreads its fore legs, drinks, and goes back in haste, all its weight rolling, when it sees that it is seen.` },
  { id: 'wing', port: 5195, kinds: `1. NIGHT-HERONS of Innsmouth's marsh: one or two standing in the shallows or on a post, on one leg, hunched, neck folded into the shoulders, the pale plume behind the head; they wade a slow step, strike (the neck is a spring: a fraction of a second), swallow, shake; they unfold and row away low on broad wings with the legs trailing. Standing, wading and flying are all seen near: two bodies (still and wing) as the gull has.
2. PIGEONS of Providence, "about every tower but one": they roost in rows on ridges, cornices and gables (habit 'perch'), heads drawn into their feathers, shuffle along, bow and turn; now and then a whole flock goes up from one tower, turns as one and comes down on another. On the black church of Federal Hill there is NONE, ever, and a flock that nears it parts round it: that is the point of them (The Haunter of the Dark). Each bird its own grey, some chequered, one in twenty pale.
3. THE MAGAH BIRDS of the Dreamlands: "all the magah birds sang blithely as they flashed their seven colours in the sun". A bird of paradise that never was: seven colours that turn into one another along a long tail as it moves (no hue of the anomalies filling the scene: see the brief), singing from the groves and the great flowers, going from one to another in a low swinging flight with the tail a second behind it. Seen from 15 m it must be the loveliest small thing in the realm.
4. BUTTERFLIES: one body, two lives. The MOURNING-CLOAKS of Arkham, "the great, overgrown mourning-cloak butterflies", a hand and a half across, dark with a pale hem and a row of dull blue, sitting on what grows round the well's blight, opening and shutting all together as if one thing breathed them; and the Dreamlands' WHITE ONES, asleep on the flowers, that go up in a cloud about whoever walks through them and come down behind them. Many at once, so cheap: a wonder with instanced wings may serve better than bones.
5. THE HIGH BIRDS of K'n-yan: "the flocks of high-soaring birds, whose nature he could not clearly make out". Very high under the blue roof they wheel without a stroke; now and then one sees that they are not birds: the wings are in the wrong place. They never come down. A wonder, seen as dark shapes of a few pixels with a slow bank and glint.
6. PENGUINS of the Mountains: "myriads of grotesque penguins squawked and flapped their fins". In files over the snow, one behind the other, each with its own waddle; they lean into the wind, slide down a slope on their bellies, stand with their backs to a squall; they are not afraid of a man and come up to look at him, heads on one side. They will not go near the mountains' doors (the dungeons' gates there). The albino penguins of the deep are foes of the game (public/creatures, albino_penguin): these must be told from them at a glance: half the height, black and white as they should be.` },
  { id: 'low', port: 5196, kinds: `1. BULL-FROGS of Dunwich: "the fireflies come out in abnormal profusion to dance to the raucous, creepily insistent rhythms of stridently piping bull-frogs". At the brooks' and pools' edge, throats filling and falling; they pipe in time with each other, and the fireflies' waves of light (src/render/wonders/swarms.ts, FIREFLIES' beat in src/data/wonders.ts) go to the same beat: throat and light are one clock. Silence spreads from whoever walks up, one plop after another with a ring on the water, and comes back behind them. ('dives' is made in herdLife.ts; the ring is not: see render/rings or wading effects that exist before you write one; all divers share it.)
2. CRABS on Innsmouth's shore and R'lyeh's slabs: sideways, in starts, claws up at whoever comes, into the weed or under a stone. R'lyeh's are paler and have too many legs, which one sees only when it is near. SEA-LICE on R'lyeh's slabs scatter from the lantern's light like spilled beads (many, cheap).
3. FISH, one body, several lives: in Innsmouth's harbour the water boils where a shoal is driven up, and some leap clear, turning over, with a splash ("the fish are always thick off Innsmouth Harbour"); in the Dreamlands' lakes PHOSPHORESCENT ones draw slow lit lines under the surface, below the medusae; in R'lyeh one gasps in a pool on a slab where the sea left it.
4. DOLPHINS of The Temple round R'lyeh's island: a ring of dark backs just under the surface, always the same way round, and one never sees one come up to breathe. A wonder.
5. SEALS of the Mountains: asleep by the water, fat, a flank rising and falling; one lifts its head, scratches itself with a flipper, yawns, looks, and lies down again; come too near and they hump over the ice and are in the water.
6. LIZARDS of Pnakotus: on the warm blocks; they do their push-ups, cock the head, and are in a crack in the blink of an eye; in rows on the sunward faces of fallen blocks.
7. THE GARDENS' GRAZERS of Yuggoth (invented; the tale gives the Outer Ones gardens of fungi and no more): low, blind, plated things the size of a cat, feeding in rows along the beds' edges like sheep nobody watches; touched by light they shut, all along the row one after another ('shuts' is made in herdLife.ts), and open again. Ours to draw: three clay studies, choose; akin to nothing of Earth, not a pill-bug enlarged. The beds are planted now by another worker (src/data/plantings/yuggoth.ts comes with a merge): they keep to the beds' edges, and the planted rows are their rows.` },
]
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

const keeper = (l) => `You make animals for Seventy Steps, a retro-3D Lovecraftian soulslike (TypeScript, Three.js, models baked by Python). Your worktree: /home/user/w_a_${l.id} (branch wip/a_${l.id}; its dev server runs at http://127.0.0.1:${l.port}). Everything you write goes there or into your scratch folder ${S}/a_${l.id}/. Use absolute paths: your shell falls back to another folder between calls. ${S}/animals.md is your brief: read it whole first, then ${S}/a_${l.id}/notes.md if it is there (you, or somebody before you, was cut off: go on from it, do not write again what is written), then docs/FAUNA_REALMS.md, docs/FAUNA_MODELS.md, tools/fauna/rabbit.py, src/render/herdLife.ts. \`git merge claude/wonderful-meitner-33uooz\` takes the newest of the engine when you need it (the coordinator mends it meanwhile); nothing else is fetched, merged or pushed. "$S" in the brief is ${S}.

BE SPARING WITH THE ALLOWANCE, never with the result: it is shared by all and ran out three times. You have about an hour and a half. read the parts of a file you need, look at pictures as sheets, run independent commands together, and wait with one command that sleeps up to 280 s, not with many short ones. Memory is short (4 GB free): one Python bake or one test run of yours at a time, and the game only through the queue.`
const PLANTED = {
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
const KEPT = {
  type: 'object',
  properties: {
    kinds: { type: 'array', items: { type: 'object', properties: {
      kind: { type: 'string' },
      realm: { type: 'string' },
      looks: { type: 'string', description: 'what one sees and how it moves, in plain words' },
      pictures: { type: 'array', items: { type: 'string' }, description: 'absolute paths: the best sheet, the best in the game' },
      where: { type: 'string', description: 'how many there are in the realm and where one is found soon (region-relative x, z)' },
      cost: { type: 'string' },
      voice: { type: 'string', description: 'what it should sound like, when, how long, how loud; or none, and why' },
      short: { type: 'string', description: 'honestly what falls short or was not checked' },
    }, required: ['kind', 'realm', 'looks', 'pictures', 'where', 'cost', 'voice', 'short'] } },
    engine: { type: 'string', description: 'what you changed or added outside the animals\' own files, and why' },
    docs: { type: 'string', description: 'lines for docs/MAP.md, docs/TOOLS.md, CHANGELOG (a player\'s words), docs/DECISIONS.md' },
    tests: { type: 'string' },
    commit: { type: 'string' },
  },
  required: ['kinds', 'engine', 'docs', 'tests', 'commit'],
}

const animals = () => parallel(KEEPERS.map((l) => () => agent(`${keeper(l)}

YOUR TASK: you finish this lane and you are its critic. Others have made these, and were cut off by the allowance at their last checks; their notes say what was still to be done:
${l.kinds}

STATE ON 2 JANUARY, 00:10: every lane is merged into claude/wonderful-meitner-33uooz and your worktree stands level with it. Every kind has its recorded voice where it has one (the penguins' too, since an hour): leave the sound alone. MARSHES.dreamlands is one rule for the buopoths' drinking places and the lit fish. The studio is the way to look at an animal: \`tools/plant_studio.mjs <out.png> --life\` and \`--wonder\` (usage at its head), \`tools/sky_studio.mjs --views w:<name>:...\` for what wheels high or goes in files; the whole game in a page is killed for memory now.

First what the notes leave open. Then, for each animal, its sheet (\`bake.py <kind> --sheet\`; where the newest sheet in the scratch folder shows what stands, look at that) and a picture in the land, and try to REFUTE that it is good. From the clay alone, would a naturalist name it? Are its proportions the beast's (measure them)? Sausage limbs, balls stuck on, plastic shine, a doll's face, a seam, a stretched texel, a hole? Does it slide, hang in the air, sink, pop, turn on the spot, move like a toy, move in step with its neighbour? Does it read at 640x360 at night in its realm, and at what distance is it lost? Could it be taken for an enemy? Is it where the tale would have it, often enough to be met and seldom enough to be a find? Is it gone before a fight? Do two animals of this lane look like one artist's, and like the cat, the crow and the rabbits beside them? Write the faults into ${S}/a_${l.id}/notes.md, worst first, and mend them all, drawing each again. Say plainly what is beyond mending. End by running the tests the brief names and correcting docs/FAUNA_REALMS.md, docs/MAP.md and docs/TOOLS.md to what stands (new files are dated 2027-01-01).`, { label: `animals:${l.id}`, phase: 'Animals', schema: KEPT })))

const plants = () => pipeline(LANES,
  (l) => agent(`${planter(l)}

YOUR REALMS: ${l.b.join(' and ')}. ${l.a.join(' and ')} were planted in this worktree before you, by another, and a critic will look at them after you: look at one picture of each (the notes name the newest), to know the hand you are to match, and no more. Plant your two, whole: the plan, the family, the places, the glades, groves, climbers, and the sculpted stands that are theirs. Three rounds of pictures at the least for each, each opened and judged, each fault listed in notes.md and mended. Finish the first before you begin the second, and commit at each step.`, { label: `plant:${l.b.join('+')}`, phase: 'Plant', schema: PLANTED }),
  (before, l) => agent(`${planter(l)}

YOUR TASK: you are the critic of this lane, and you mend what you find. ${[...l.a, ...l.b].join(', ')} have been planted by others. First \`git merge claude/wonderful-meitner-33uooz\`. Then, for each realm, photograph the land from its signs (${S}/signs.json), from a road, from a hill afar, in a grove or glade and at a camp or a foe's post, and try to REFUTE that it is good: is it dense to the edge of sight, or only near? Composed, or strewn? Could these plants stand in another realm? Does any look like clip-art, plastic, a cut-out, a comb? Do the sculpts and the coded plants look like one artist's? Are roads, signs, chests and foes seen? Does anything pop, float, sink into the ground, stand in a wall or a house, or look stiff in a row of frames in the wind? Does it hold beside the Dreamlands' pictures in ${S}/flora/? Does the tale say so? Write the faults down in notes.md, worst first, and mend them all, photographing each again; what is beyond mending say plainly. Then the cost at each realm's densest view before and after (\`--timed\`, \`--unplanted\`). End by correcting docs/FLORA.md to what stands. Your report covers all four realms.

What the last one reported (claims, not facts):
${JSON.stringify(before)}`, { label: `critic:${l.id}`, phase: 'Critic', schema: PLANTED }))

const [kept, planted] = await parallel([animals, plants])
return { kept, planted }
