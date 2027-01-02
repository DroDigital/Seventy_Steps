export const meta = {
  name: 'place',
  description: 'A place rebuilt whole out of its book: stone and land, things, life; then judged by play and by eye, mended, and looked at again until it is right',
  phases: [
    { title: 'Stone', detail: 'the plan walked, its masonry, the land about it, its light' },
    { title: 'Things', detail: 'what is this place alone: models home and cut, bench pieces, what moves' },
    { title: 'Life', detail: 'dressing, foes, traps, finds, sounds, what knew the old place' },
    { title: 'Judge', detail: 'one plays it, one looks at it beside the tale and the old' },
    { title: 'Mend' },
    { title: 'Last look' },
  ],
}
// args: { places: [{ id, port, tale, arena?: true, note?: string }], rounds?: 2 }
const S = '/tmp/claude-0/s/191717298338/scratchpad'
const DONE = {
  type: 'object', required: ['done', 'notDone', 'tests', 'forNext', 'pictures'],
  properties: {
    done: { type: 'string' }, notDone: { type: 'string', description: 'plainly, also what was tried and failed, and what stands otherwise than the book says' }, tests: { type: 'string', description: 'which were run and what they said' },
    forNext: { type: 'string', description: 'what the next hand must know: files, commands, traps; 700 words at most' },
    pictures: { type: 'array', items: { type: 'string' }, description: 'absolute paths, best first, each with what it shows; pairs of before and after where there is a before' },
  },
}
const FAULTS = {
  type: 'object', required: ['verdict', 'good', 'faults', 'pictures'],
  properties: {
    verdict: { type: 'string', description: 'four sentences: is it there by PLACES_PLAN section 1, point by point where it is not; is it better than what it replaces' },
    good: { type: 'string', description: 'what is right and must not be lost in the mending' },
    faults: { type: 'array', items: { type: 'object', required: ['what', 'where', 'worth', 'how'], properties: { what: { type: 'string' }, where: { type: 'string', description: 'chamber, place, picture, or the steps that bring it about' }, worth: { type: 'integer', minimum: 1, maximum: 5, description: '5: the place fails its tale or its player; 4: every player will see it; 3: a careful one will' }, how: { type: 'string', description: 'its cause if you found it, and how you would mend it' } } } },
    pictures: { type: 'array', items: { type: 'string' } },
  },
}
const say = (x, n) => JSON.stringify(x ?? null).slice(0, n)
const common = (p) => `S=${S}. You work on one place of this game: **\`${p.id}\`** (${p.tale}). The author's words, which the whole job serves: "Enhance dungeons and boss arenas to be more monumental and lore-accurate, incorporating imposing and dramatic designs (e.g., authentic castles, colossal Lovecraftian structures, or other architecture, etc.) while maintaining strict adherence to the lore ... fully explorable with sometimes even multiple floors, and populated with lore-appropriate enemies, requiring players to navigate the complex before reaching the boss"; "The goal is to make every dungeon and boss housing as good as possible, in terms of design, layout, macro/micro design, lore-accuracy, atmosphere, realism and more."
Read ${S}/notes/PLACE_GUIDE.md first and whole, then what it tells you to read, in few large messages. The book is ${S}/wt/design/docs/places/${p.id}.md. The draft of its plan: ${S}/plans/ts/${p.id}.ts, or already \`src/data/plans/${p.id}.ts\`. Notes of those who made the engine: docs/rebuild/progress/{joining,bodies,places,shell,parts,surfaces}.md where they exist.
The place's copy: ${S}/wt/place-${p.id} (branch wip/place-${p.id}; if it does not stand yet: \`${S}/bin/wt.sh place-${p.id} wip/joined\`, then \`npm ci\` in it). Its port: ${p.port}; a judge's: ${p.port + 1}.${p.arena ? ' It is an **arena**: the open court of the fight is kept (its floor, wall, gate and ring as large as they are, its props made new), and the place is what stands before and about it: a precinct of chambers whose last way opens on the present gate.' : ''}${p.note ? ` ${p.note}` : ''}
If your branch already holds commits and a note of your task (docs/rebuild/progress/place-${p.id}.md), one before you was cut off: go on from there. Commit at least every quarter of an hour. Do not start agents of your own.`

const stone = (p) => agent(`You are the hand of the **stone**: steps 1 to 4 of the guide (the plan walked, its masonry, the land and the outside, its light). Another hand makes this place's own things at the same time (branch wip/things-${p.id}); a third brings the life after you.
${common(p)}
Spend yourself first on the great shape and the first look from every door, before any detail: this is what no later hand can mend. Leave every chamber lit, sound underfoot, seen from its door, its skin finished to the mouldings. Where the kit cannot build what the book asks (a fallen tower in slices, a wall torn open on a ravine, a floor hanging by a third), build it: a part for the kit if other places will want it, else an \`own\` builder of this place.
Commit in steps; the note true; hand over.`, { label: `stone:${p.id}`, phase: 'Stone', schema: DONE, effort: 'xhigh' })

const things = (p) => agent(`You are the hand of this place's **own things**: what stands in it and nowhere else.
${common(p)}
Your own copy is ${S}/wt/things-${p.id} (branch wip/things-${p.id}, from wip/joined), not the place's: the stone is being built there. Read besides: ${S}/notes/ASSET_GUIDE.md, docs/FINISH.md, docs/BENCH.md (if it stands), ${S}/assets/needs/${p.id}.json, and the record of what was ordered (\`${S}/venv/bin/python -I ${S}/bin/models.py status all\`; docs/rebuild/progress/assets.md on wip/assets).
1. What came from Tripo for this place: each thing looked at from all sides beside its words, its true size and its foot right, what moves cut free (Tripo's parts), what breaks in its parts, baked by \`tools/props/bake.py\` at its full quality. No new generation without the lead's word: a thing that failed, or was not ordered, is made on the bench out of models there are, or from the kit, or the nearest true thing of the library stands for it, and you say which.
2. The bench pieces of the list (\`from\`, \`deed\`): made in Blender out of the library's models, so that nobody would know the twin (broken, cut down, heaped, draped, sunk, turned, joined), wearing Tripo's own textures untouched.
3. What lives: a pendulum that swings, a windlass that turns, a fire that breathes in its mouths, water, cloth, chains. By the game's own ways (src/render/lore, src/render/traps, docs/FX_FIDELITY.md by grep), never stiff.
4. Each seen in \`tools/prop_studio.mjs\` by lantern and by moon at the size of the game, beside the investigator for its size. Three rounds.
Hand over a list: id, size, where the book wants it, which side is its front, what moves, what breaks.`, { label: `things:${p.id}`, phase: 'Things', schema: DONE, effort: 'xhigh' })

const life = (p, made) => agent(`You bring the **life** into a place whose stone stands: steps 5 to 9 of the guide (things, people, traps and finds and ways back, sound and words, what knew the old place), its proof and its papers.
${common(p)}
The hand of the stone says: ${say(made?.[0], 9000)}
The hand of its things says: ${say(made?.[1], 7000)} (merge wip/things-${p.id} into the place's branch)
Chamber by chamber in the order of the walk: read its lines in the book, look at it from its door, set what carries it, then what makes it true, then the small; light it again if a thing asks for it; look again. Then its people, and fight them. Then the whole walk, from the land to the boss, to his death and out by the way back, by input alone, and as a row of frames. At least four rounds of your own hard criticism over the whole place.
At the end the old place is gone from the code, the saves and the tests agree, both typechecks are clean, and twelve pairs or single pictures lie named in ${S}/shots/places/${p.id}/.`, { label: `life:${p.id}`, phase: 'Life', schema: DONE, effort: 'xhigh' })

const judges = (p, built, round) => parallel([
  () => agent(`You **play** a rebuilt place of this game as three players would: one who comes for the first time and knows nothing, one who explores every corner, one who has died to the boss ten times and runs. You did not build it and owe nobody kindness. Change no file.
${common(p)}
${round ? `It has been judged and mended before; the mender says: ${say(built, 7000)}` : `Its builder says: ${say(built, 7000)}`}
Serve the place's copy on port ${p.port + 1}. By script and input alone (tools/chamber_play.mjs, the trial's \`?plan=${p.id}\`, the game itself at its door): the whole first walk to the boss; every side way, way back, ladder, lift, drop, ledge; every foe fought where it stands and led through three chambers; every trap met seeing and not seeing; the boss fought to both ends; death and return; a save and a load in five places; the map on every floor; a second investigator; twenty tries to leave the world or to be stuck.
Is the way found without a sign? Is it ever dull, unfair, cramped for the lens, or a run through emptiness? Does the lens ever look through a wall? Does a foe stand on a stair, in a doorway, in the air? How long does it take, in and back? What does the worst view cost (\`?perf\`), against the old place?
Every fault with the steps that bring it about, checked twice, worst first.`, { label: `judge:play:${p.id}${round ? `:${round + 1}` : ''}`, phase: round ? 'Last look' : 'Judge', schema: FAULTS, effort: 'xhigh' }),
  () => agent(`You are the hardest eye this game has: an architect who has measured such buildings, a production designer, and one who has the tale by heart. You did not build this place and owe nobody kindness. Change no file.
${common(p)}
${round ? `It has been judged and mended before; the mender says: ${say(built, 7000)}` : `Its builder says: ${say(built, 7000)}`}
Read the tale's words in the book's first section, then look with the book shut, and only then hold the two beside each other. Serve the place's copy on port ${p.port + 1}; the game as it was: http://localhost:5174. Your own pictures, not the builder's: from a hundred metres, thirty, the door; every chamber from its door, its middle, its height; the great sights; the boss's room from his door, from the ring's edge, from behind him; half of them as the game shows itself by default (640 by 360), by lantern and by the place's own lights. For the old place the same where there is a same.
By PLACES_PLAN section 1, point by point. Then: what does one remember an hour later? Where is it only a room? What is a plane of texture where there should be a made wall? What is too clean, too even, too empty, too full, out of scale, in a row, afloat, sunk, cut through? Which thing could not stand in that year or that country? What does the tale name that is not there? Does a model look like another artist's work than the wall behind it, and is it the light, the place or the thing? Is the light a reason or a wash? Is the boss's room worthy of its boss, and is its floor readable in the fight?
Is it better than what it replaces? If in any part it is not, say where. Faults worst first, those that come from a shared builder marked as such, each with its picture and how you would mend it.`, { label: `judge:eye:${p.id}${round ? `:${round + 1}` : ''}`, phase: round ? 'Last look' : 'Judge', schema: FAULTS, effort: 'xhigh' }),
])

const mend = (p, built, found, round) => agent(`You **mend** a rebuilt place of this game after two judges.
${common(p)}
Its builder said: ${say(built, 5000)}
Who played it: ${say(found?.[0] ?? 'was cut off: play it yourself, from the land to the boss and back', 9000)}
Who looked at it: ${say(found?.[1] ?? 'was cut off: be your own judge, every chamber from its door', 11000)}
Look at each fault with your own eyes before you mend it; one that is none, say why. First what comes from a shared builder (it stands in every place to come), then the worst of this place. What the judges called good stays. Where a room is only a room, do not add things: find its one thing in the tale, and change its form, its light or what one sees first. Look at the same views again after each mending, and at the end walk the whole place once more.
Then merge wip/joined, both typechecks, the place's tests and those of what you touched. Best pictures, before and after, into ${S}/shots/places/${p.id}/. What you learned that the next place's hands must know: into section 9 of ${S}/notes/PLACE_GUIDE.md, short.`, { label: `mend:${p.id}${round ? `:${round + 1}` : ''}`, phase: round ? 'Last look' : 'Mend', schema: DONE, effort: 'xhigh' })

const rounds = (args && args.rounds) || 2
const result = await pipeline(args.places,
  (p) => parallel([() => stone(p), () => things(p)]),
  (made, p) => life(p, made).then((l) => l || { done: 'the hand was cut off: see the note and the commits', forNext: say(made, 4000) }),
  async (built, p) => {
    let last = built
    const seen = []
    for (let round = 0; round < rounds; round++) {
      const found = await judges(p, last, round)
      seen.push(found)
      const worst = found.filter(Boolean).flatMap((f) => f.faults).filter((f) => f.worth >= 3)
      log(`${p.id}, look ${round + 1}: ${worst.length} faults of weight`)
      if (!worst.length && found.every(Boolean)) break
      last = (await mend(p, last, found, round)) || last
    }
    return { id: p.id, built, seen, last }
  },
)
return result
