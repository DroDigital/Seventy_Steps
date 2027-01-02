export const meta = {
  name: 'fusion',
  description: 'Our things in the lands another session has remade: both works in one game, looked at realm by realm, fused the way that looks best',
  phases: [
    { title: 'Look', detail: 'two judges, half the realms each, three pictures of every place: ours alone, theirs alone, both' },
    { title: 'Fuse', detail: 'one hand mends on our side' },
    { title: 'Look again' },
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
  type: 'object', required: ['verdict', 'faults', 'threes'],
  properties: {
    verdict: { type: 'string', description: 'four sentences: do the two read as one artist\'s work' },
    faults: { type: 'array', items: { type: 'object', required: ['what', 'where', 'worth', 'side', 'how'], properties: { what: { type: 'string' }, where: { type: 'string', description: 'realm and place' }, worth: { type: 'integer', minimum: 1, maximum: 5 }, side: { type: 'string', enum: ['ours', 'theirs', 'both'], description: 'whose file the cause lies in' }, how: { type: 'string' } } } },
    threes: { type: 'array', items: { type: 'string' }, description: 'absolute paths of the sheets (ours alone, theirs alone, both), each with what it shows and which of the three is best' },
  },
}
const common = `S=${S}. The author's words: "session_01U2DbPjgYCf5itkAQNMzEUK is currently working on improving the design of every region, so please make sure your work doesn't clash with it if it does then fuse it in the visually best way. also #527 worked on new non hostile critters, same caution applies here too." And to that session: "make sure all new generated assets integrate very well and never look out of place because of different lighting".
Ours: what stands about as a thing in the open world wears a model made with Tripo (docs/FINISH.md, \`src/render/finish/\`, \`src/data/{propModels,finishFit,propLooks}.ts\`; branch wip/finish). Theirs: every land's ground, cliffs, cart roads, plants, planted sculptures, composed stones, skies, beasts (branch origin/claude/wonderful-meitner-33uooz; their docs GROUNDS, FLORA, FLORA_OUTER, SKIES, FAUNA_REALMS, read there with \`git show\`). The small lives: pull request 572, docs/FAUNA_MODELS.md.
Read ${S}/notes/HANDBOOK.md first and whole: saving, thrift, the gate for browsers and "News from the lead" are orders (the first news is about exactly this task). Then docs/rebuild/progress/finish.md. Do not start agents of your own. What the props' hand and its judge handed over: ${JSON.stringify(args || null).slice(0, 7000)}`
const look = (half, port, label, more = '') => `You are a **hard judge of two works that must become one picture**. You made neither and owe nobody kindness. ${common}

Your half: ${half}. Make the fused copy: \`${S}/bin/fuse.sh ${label} wip/finish\` (it prints its folder; what it names as unsolved you solve there, both sides kept), serve it on port ${port}. For "ours alone" serve ${S}/wt/finish on port ${port + 2} (if somebody serves it already, use theirs). For "theirs alone": \`git worktree add --detach ${S}/theirs origin/claude/wonderful-meitner-33uooz\` with node_modules as \`$S/bin/wt.sh\` lays them, on port 5194 (make it once, both judges use it). Change no file of the game.${more}
At least three places in every realm of your half, where things of ours stand among what is theirs (a yard with its weeds, a field wall in a meadow, a graveyard under their trees, boulders on a slope of their stone, a ruin in a grove, a cart on a cart road, crates on a quay, a dungeon's way in): the same camera for all three, by the lantern at night and at the realm's lightest hour, a few in rain and snow, at 640 by 360 and a few at twice that. Sheets of three, named, in ${S}/shots/fusion/.
Ask of each: **Light:** is any of the two brighter, flatter, shinier, warmer than what stands beside it, in the lantern and out of it (measure: the mean and the spread of brightness of the thing and of the stone or ground beside it)? **The ground:** does the thing stand IN their ground, or on it like a toy on a cloth; does their grass grow through its boards and out of its top; does their damp, moss, frost, salt or snow lie on it as on the stone next to it? **The matter:** our boulder beside their boulder, our pillar beside theirs: are they of one land, or of two games? Which of the two is better where both stand? **Twice:** does anything now stand there in two makes, or one inside the other? **Lives:** do birds and cats sit on the true top of our things, and do their beasts walk through them? **Is the fused picture better than each alone?** If not, what of it is worse, and why?
Then the cost in the worst place of three realms: draws, triangles and milliseconds (\`?perf\`), the three side by side. Faults in the order of how much they take from the game, each with its picture, its cause where you can find it, and on whose side the cause lies.`

phase('Look')
const looks = await parallel([
  () => agent(look('the lands that are of the earth: every realm from Arkham and its university to Innsmouth, Dunwich, the hills of Vermont, Providence, the blasted heath, the desert and the Mountains of Madness', 5195, 'earth'), { label: 'look:earth', phase: 'Look', schema: FAULTS, effort: 'xhigh' }),
  () => agent(look('the lands that are not: the Dreamlands and their sea, K\'n-yan, Yuggoth, Pnakotus, R\'lyeh, and every part of the Outer Dark (beyond, the Pale Lattice, the Cloud Summit, the piping dark, the spheres, the court)', 5196, 'strange'), { label: 'look:strange', phase: 'Look', schema: FAULTS, effort: 'xhigh' }),
])

phase('Fuse')
const fused = await agent(`You **fuse** our things into the lands another session has remade, the way that looks best. ${common}

Your copy for the game's files: ${S}/wt/finish (branch wip/finish, port 5183). See every change in the fused copy (\`${S}/bin/fuse.sh fuse wip/finish\`, port 5197).
What two judges found: ${JSON.stringify(looks.filter(Boolean)).slice(0, 30000)}
Check each fault before you mend it. The order: what stands everywhere before what stands in one place. The ways, in this order of liking: a thing of ours takes the land's own damp, moss, frost, salt, snow and dust from the same data as the stone beside it (so that it holds with the lands as they are on main and as they will be); its tone for that realm (\`FINISH.tone\`, the record), never a hand on Tripo's picture; how deep it sits, and its foot; its realms and uses, where their stone is the better one (then ours leaves that land, and the record says why); their plants kept off our things' footprints (their rule in \`world/plantSheet.ts\` and ours in the colliders: a mend that only holds once both are one is a patch in ${S}/fused/, as the tool's head says). Nothing of theirs is made worse, and no file of theirs is rewritten: if a cause lies on their side, write what and where, with the picture, into ${S}/reports/for-the-land-session.md.
The judges' places again, before and after, sheets in ${S}/shots/fusion/after/. Then both typechecks and the tests of what you touched, in ${S}/wt/finish and in the fused copy (there also \`oneLight\`, \`groundCalls\`, \`perches\`, \`plantSheet\`, \`finish\`). Commit in steps, and keep docs/rebuild/progress/finish.md true. docs/FINISH.md gets a section on how a thing of ours takes its land's matter.`, { label: 'fuse', phase: 'Fuse', schema: DONE, effort: 'xhigh' })

phase('Look again')
const again = await agent(`${look('all realms, eight to twelve places in all: the ones where the judges before you found the most, and four of your own', 5198, 'again', ` The judges before you found: ${JSON.stringify(looks.filter(Boolean).map((l) => l.faults)).slice(0, 9000)}. The hand says it mended: ${JSON.stringify(fused || null).slice(0, 5000)}. Believe none of it: look.`)}`, { label: 'look:again', phase: 'Look again', schema: FAULTS, effort: 'xhigh' })
return { looks, fused, again }
