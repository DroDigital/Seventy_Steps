export const meta = {
  name: 'chambers-two',
  description: 'The new dungeon rooms come alive: bodies, foes, lifts, finds and traps in them, and their drawing out of the masonry kit; joined, judged and mended in the running game',
  phases: [
    { title: 'Build', detail: 'four hands side by side: bodies, places, shell, parts' },
    { title: 'Join', detail: 'all in one copy, tested, seen in the running game' },
    { title: 'Judge', detail: 'does it play; is it a castle one believes' },
    { title: 'Mend', detail: 'what the two judges found' },
  ],
}
const S = '/tmp/claude-0/s/191717298338/scratchpad'
const DONE = {
  type: 'object', required: ['done', 'notDone', 'tests', 'forNext', 'files'],
  properties: {
    done: { type: 'string' }, notDone: { type: 'string', description: 'plainly, also what was tried and failed' }, tests: { type: 'string', description: 'which were run and what they said' },
    forNext: { type: 'string', description: 'what the next hand must know: names, signatures, traps; 900 words at most' }, files: { type: 'array', items: { type: 'string' } },
    pictures: { type: 'array', items: { type: 'string' }, description: 'absolute paths, best first, each with what it shows' },
  },
}
const FAULTS = {
  type: 'object', required: ['verdict', 'faults'],
  properties: {
    verdict: { type: 'string', description: 'three sentences: is it there, and what keeps it from being there' },
    faults: {
      type: 'array', items: {
        type: 'object', required: ['what', 'where', 'worth', 'how'],
        properties: { what: { type: 'string' }, where: { type: 'string', description: 'chamber, place, picture or the steps that bring it about' }, worth: { type: 'integer', minimum: 1, maximum: 5, description: '5: it breaks the fight or the place' }, how: { type: 'string', description: 'the cause in the code if you found it, and how you would mend it' } },
      },
    },
  },
}
const words = `The author's words, which this stage serves: "Enhance dungeons and boss arenas to be more monumental and lore-accurate, incorporating imposing and dramatic designs (e.g., authentic castles, colossal Lovecraftian structures, or other architecture, etc.) while maintaining strict adherence to the lore ... fully explorable with sometimes even multiple floors, and populated with lore-appropriate enemies"; "additional floors (accessible via elevators or ladders) and a greater variety of rooms and hallways, with varying dimensions. Transition from strictly rectangular or square layouts to irregular shapes"; "make every dungeon and boss housing as good as possible, in terms of design, layout, macro/micro design, lore-accuracy, atmosphere, realism and more".`
const common = `S=${S}. ${words}

Read ${S}/notes/HANDBOOK.md first and whole: its sections on saving, thrift and "News from the lead" are orders (look at the news again after each commit). Then docs/CHAMBERS.md whole: it is the contract of the game's new dungeon rooms, "chambers"; where building shows it to be wrong or poor, do the better thing, change the document to say so, and tell it in your hand-over. Then ${S}/reports/pause-layout.md: the hand-over of the hand that made the layout (names, signatures, what it costs, traps). By grep and by section only: ${S}/reports/dungeon-layout.md (how the old square rooms work; its section 4 lists every place in the code that takes a room for a square), ${S}/reports/author-taste.md (what the author asked for, liked, had put back). Twenty-five places are designed against the contract (${S}/wt/design/docs/places/*.md, as data ${S}/plans/*.json): what it promises must be built whole, for they will all lean on it.

Four hands work side by side now, each in its own copy, all begun from wip/joined: **bodies** (${S}/wt/world, wip/world), **places** (${S}/wt/places, wip/places), **shell** (${S}/wt/shell, wip/shell), **parts** (${S}/wt/parts, wip/parts). Keep to your own files where you can, so that the four join without a fight; what you need of another's, merge from their branch once it is committed (\`git log --oneline wip/<name>\`), and say in your note what you wait for. After you one hand joins all four and two judge what stands. Do not start agents of your own.`

const bodies = () => agent(`You are the hand of the **bodies**: whoever walks, looks, fights, climbs, rides and falls in the new dungeon rooms. ${common}

Your copy: ${S}/wt/world; your dev server's port: 5181. Yours are: src/systems for movement, the lens, falls, drops, perception, shots, steering; src/world/storeys.ts, the terrain's seam, src/world/chambers/{nav,solids,surfaces}.ts; the figure's climbing. The hand of the places has what a plan places, its traps, the map, the site on the land.

Before you build: the heights' hand never had the old tests run on its work. Run those that touch movement, camera, colliders, drops, falls, spawns, saves, dungeons, terrain, perception, projectiles, loot and sound, in parts side by side through \`slot.sh heavy\`; GitHub is running the whole suite on the same code at this moment (\`gh api repos/DroDigital/Seventy_Steps/commits/86a72dfe5/check-runs --jq '.check_runs[] | "\\(.name) \\(.conclusion)"'\`, after half an hour), so what is red there is yours to mend first.

**First of all, within your first hour, and committed by itself** (the places' hand waits for it): the proving ground in the world. With \`?proving\` in a development build it stands on free land of the hub and the investigator starts at its door (\`?proving=<chamber>\`: in that chamber); any plan by its id the same way (\`?plan=<id>\`, from src/data/plans, laid on the same free land), for that is how every place will be looked at while it is built. It never exists otherwise. Draw it crudely for your own eyes until the true drawing is joined (boxes and prisms from the layout's own surfaces, one small file, to be thrown away).

**Deliver**
1. **Ground of many floors**: the seam answers for chambers (\`storeysFrom\`). The land over a buried chamber stays walkable and whole; it is cut only where a chamber stands up through it: a pure function says which triangles of the terrain's mesh go and gives the hole's outline for its apron.
2. **Rays and bodies** under an upper storey: sight, shots, thrown things, lights' sight lines, blows that must not reach through a floor, lock-on, pushes; drops from an open edge to the floor below (a fall that hurts by its height, not a death; a chasm's is a death as today); foes that do not walk off an edge; corpses and loot that lie on the floor they fell on.
3. **The lens** under \`ceilingAt\`, out of walls, decks, masses and rails; up a spiral, in a 2.4 m passage, through a doorway, on a ladder, on a lift, with a colossus before it. It never looks through a floor, a wall or a roof, and it does not jump. In a narrow way it comes closer, smoothly, as the best games of the kind do.
4. **Foes find their way**: a foe that has no straight line to its quarry, or to its post, follows \`nav\` round corners, through doorways, up flights and spirals, at its own gait, without shoving in a doorway or standing in a row on a stair; it senses along ways, not through floors: a call, a step or a shot is heard through one storey's floor at a third of its reach, through two not at all. Ways asked for are shared out over the ticks, and what a crowd of eight costs is measured and said.
5. **Ladders** (E, as the contract says): climbing by the stick, off at either end, struck off; the figure's pose on it alive and never stiff, hands on the rungs they reach for, feet on theirs, the weight shifting from side to side, the coat and lantern hanging true (docs/PLAYER.md, by grep). **Lifts**: the car a floor that moves and carries who stands on it, its gate, its lever and the call levers on the landings, a start and a stop one feels, what may stand waiting where it stops; a second player (docs/COOP.md, by grep); saved, and sent home by a rest.
6. **Saves** on every storey, and a save made in the open world before all this, still load.
7. **Proof**, in tests with the real systems (\`stepGame\`): the investigator walks from the door through every chamber of the proving ground by input alone, up the spiral, over and under the nave, off a ledge, round the gallery, up a ladder, by the lift; fights a foe on the gallery while another stands below and neither touches the other through the floor; a foe follows from the crypt to the gallery; a save and a load on every storey. Old dungeons and the open world behave exactly as before.
Then play it in the running game yourself (drive it by script, take rows of frames and a few clips): ten places, among them the spiral, a 2.4 m passage with a foe in it, the gallery's edge, the ladder, the lift. List what looks or behaves wrong, mend it, look again: three rounds at least. Commit in steps. Before handing over: \`npx tsc --noEmit\`, \`npm run check:shell\`, your tests, and those that touch what you touched, in parts side by side.`, { label: 'bodies', phase: 'Build', schema: DONE, effort: 'xhigh' })

const places = () => agent(`You are the hand of the **places**: everything a plan puts into the new dungeon rooms, and how the rest of the game knows them. ${common}

Your copy: ${S}/wt/places; your dev server's port: 5186. The hand of the bodies makes, as its first thing, \`?proving\` and \`?plan=<id>\` (the proving ground, or any plan, standing on free land of the hub); merge it as soon as it is committed. Until then work on what is pure. To see things by themselves: tools/prop_studio.mjs (docs/rebuild/progress/finish.md says how it is used).

**Deliver**
1. **What a plan places, each on its own floor** (its \`y\`): foes at their posts, with their look and their walk, and those that lurk; bosses with \`bossAt\`, ring and the fight's \`gap\` from the outline, one way in with its mist (fogGates), that closes and opens as today; signs and where one rests; gates, tomes, hoards, reliquaries, vials, weapons, allies; where caches and cartridge boxes may lie; breakable things; words on entering. src/world/planSpawns.ts:199 leaves out the guards of the open arenas: see why, and mend it if they are meant to stand there.
2. **What stands in it** (\`set\`, \`placesOf\`): models by their ids (\`public/props\`, docs/FINISH.md: a \`set\` whose id is a model's id wears it), at a place, in a row, in a ring, scattered, along a wall; each with a collider from its true shape (a table one can stand behind, a bench one steps over, an arch one walks through), broken where it breaks, and never in a way's mouth or under a stair's foot. A thing whose model is not made yet is drawn by the code's piece that is nearest to it, and is named in a list (\`node tools/dungeon_map.mjs <id> --things\`): the makers work from that.
3. **Light** (\`lights\`): candles, lamps, braziers, torches, hearths, a hole in the roof, windows by which the sky comes in, as the plan names them, by the game's own lamps and shadows (docs/ATMOSPHERE.md and docs/LANTERN.md by grep; ${S}/reports/dungeon-look.md on how the halls are lit: a mean of .07 to .15, the lantern still the strongest thing near). Every light comes from a thing one sees. No rim light, no neon, no glowing signs.
4. **Traps**, as the plan's \`traps\` name them: the very mechanisms of #566 (HANDBOOK, News), laid by a planner of their own for any outline, height and floor beside \`world/trapPlan.ts\`: a plate is one of the chamber's own flags, boards or patches; the mechanism sits in its wall, roof or floor, where that truly is; never in a way, on a stair, at a sign, at the way in, at the foot of a chest, on the last way to a boss or in an arena.
5. **Everything in section 4 of ${S}/reports/dungeon-layout.md** that would treat a chamber as a square: make it right for a chamber. Among it: what the sounds make of a room's size and stone, gloom, mist, gates, quests, the Codex and journal, allies, the second player, tests' helpers. E asks for the height too.
6. **The map** draws the storey one stands on, with those over and under it faint, and a key to turn through them; stairs, ladders, lifts, hidden ways (only once found) and signs on it; on the HUD's small map as well. Words in all four languages.
7. **The dungeon's outside for the planners of the land**: the site's rect, pads, hills over buried parts, roads to its door, as docs/CHAMBERS.md says; no prop, tree or foe of the open land inside it.
8. \`node tools/dungeon_map.mjs <id>\` says of a plan what it places: foes by chamber (at most two in a passage, a stair, a well, on a bridge; three in a hall; a quiet room after two peopled ones), finds, things without a model, lights, traps.
9. ${S}/bin/plankit/to_engine.py turns the designs' JSON into plans: bring it to the contract as it stands now and put the twenty-five into src/data/plans as files that are not yet named in \`PLANS\` (so that \`?plan=<id>\` shows each of them, and the game does not change); ${S}/plans/FAULTS.md lists what was wrong in each. Mend what is the converter's; leave what is the design's to those who build the places, in a list.
**Proof**: tests that hold each of these on the proving ground and on three of the real plans (alchemist_cellars, witch_house, curwen_catacombs). Then look at it in the running game from ten places; three rounds at least of listing what is wrong and mending it. Commit in steps. Before handing over: \`npx tsc --noEmit\`, \`npm run check:shell\`, your tests, and those that touch what you touched, in parts side by side.`, { label: 'places', phase: 'Build', schema: DONE, effort: 'xhigh' })

const drawn = `The masonry kit is in src/render/chambers/kit (its maker's note: docs/rebuild/progress/kit.md, what each part costs: docs/rebuild/progress/kit-costs.txt, its hand-over: ${S}/reports/pause-kit.md); docs/FINISH.md says how surfaces and things are lit; ${S}/reports/dungeon-look.md how the halls are lit today and what was found wanting; docs/BOSS_PLACES.md has "How a place is lit".

Two hands draw the chambers, **shell** and **parts**. What they share is \`src/render/chambers/pieces.ts\`, which the shell's hand writes FIRST and commits within its first half hour: \`Room { d: DungeonLayout; c: ChamberLayout; skin: Skin; o: {x, y, z}; seed }\` (everything is drawn in the world's axes about the chamber's own origin \`o\`, so that the numbers stay small) and \`type Builder = (r: Room) => Parts\` (the kit's \`Parts\`: a mesh to a slot). The shell has \`walls.ts\`, \`openings.ts\`, \`floors.ts\`, \`roofs.ts\`, \`outside.ts\`, \`apron.ts\`, \`matter.ts\` (slot and skin to a material: the photographed page through \`finishedSurface\` when \`photo\` names one that is there, else today's texture), \`seen.ts\`, \`index.ts\` (calls every builder, a slice at a time as core/slicer.ts does, and joins by slot). The parts have \`flights.ts\`, \`rails.ts\`, \`columns.ts\`, \`masses.ts\`, \`pits.ts\`, \`cars.ts\`, \`cave.ts\`, docs/CHAMBERS_KIT.md and the kit itself.

What both are held to: real geometry at true size, composed as a builder of that age and place would, no box with a pattern on it. What is drawn is what was laid, within a few centimetres. Texture coordinates at true scale (512 pixels to the metre will lie on them), grain along the wood, courses level, arches cut in voussoirs, no stretched or swimming picture. No tentacle ornament, no glowing signs, nothing the tale does not say. Variety from the seed, never the same bay twice in a row, and never random where a mason would be regular. Hold every picture against photographs of the real thing.`

const shell = () => agent(`You are the hand of the **shell**: walls, openings, floors, roofs and outsides of the new dungeon rooms: what the author asked for when they wrote "monumental", "authentic castles, colossal Lovecraftian structures", "irregular shapes", "realistic finishes". ${common} ${drawn}

Your copy: ${S}/wt/shell; your dev server's port: 5185. You work in the kit's studio page (tools/kit_studio.mjs), which you teach to draw a chamber, or a whole plan, by its id, from a named place, with the world's own materials, lamps, the investigator's lantern and the last pass; the running game is the joining's.

**Deliver**
1. \`pieces.ts\` first. Then \`index.ts\` so early that everything can be seen as it grows.
2. **Walls** for every outline of the contract, following the skin and the chamber's \`walls\`: a foot, courses or panels, string bands, a cornice, pilasters, buttresses, blind arcades, niches, wainscot, benches, all standing out of the wall and casting; round walls smooth; every joint and corner closed, true corners quoined; walls of 30 m that read as 30 m, by their courses, bands, putlog holes, set-backs, water stains from where water comes.
3. **Openings**, each with its reveals, its head cut in voussoirs, its threshold worn in the middle, the passage through the solid beyond; windows with their splay, bars, leads, light; shortcuts, hidden ways, leaves; lunettes.
4. **Floors** laid as a mason or a carpenter would lay them in that outline (a round room's ring courses, a nave's bays, a drain down a cellar's middle), worn where one walks, with their kerbs at pits and hatches.
5. **Roofs**: every kind of the contract, springing from what carries it: ribs, bosses, webs, corbel courses, beams on their corbels, trusses, a garret's rafters, the vault that follows a stair, \`night\`; every lunette and hatch cut out of it.
6. **Outsides** of what stands over the land, whole from every side (courses, batter, buttresses, string bands, battlements, roofs, chimneys, windows lit by what is within), the apron where it comes out of the ground.
7. \`seen.ts\`: which chambers can be seen from a point, through the ways, each way cutting the view to its opening; tested against rays.
8. **Audits**, \`tests/chambersDraw*.test.ts\`: no hole seen from inside (rays from many eyes in every chamber of the proving ground and of three real plans meet something before the outside), no two faces in one plane (as tests/planeAudit.ts does), what is drawn agrees with what is solid, every geometry with position, normal, uv, colour and no NaN; the time to build each chamber, its draws and triangles, said.
**See it**: the proving ground chamber by chamber, by lantern and by its own lamps, from the door, the middle, a gallery and above; then at least four rounds of your own hard criticism: is it a castle one believes, or boxes with a pattern? Then three quite different skins on the same plan (a black-timbered house, green cyclopean stone, a brick cellar), and the nave of alchemist_cellars (${S}/plans, its book in ${S}/wt/design/docs/places/). The best pictures, named, into ${S}/shots/shell/. Commit in steps. Before handing over: merge wip/parts, \`npx tsc --noEmit\`, \`npm run check:shell\`, your tests.`, { label: 'shell', phase: 'Build', schema: DONE, effort: 'xhigh' })

const parts = () => agent(`You are the hand of the **parts**: stairs, rails, columns, masses, pits, lifts, ladders and caves of the new dungeon rooms, and the keeper of the masonry kit they are made with. ${common} ${drawn}

Your copy: ${S}/wt/parts; your dev server's port: 5182. You work in the kit's studio page (tools/kit_studio.mjs); the running game is the joining's.

**Deliver**
1. **The kit's leavings first** (docs/rebuild/progress/kit.md, "Half done" and "Next"): the last round of its pictures (fivehall, racehall, fitted, oldhouse, nave, squinches), the two places where light comes through, and \`docs/CHAMBERS_KIT.md\`, the catalogue: by group each function, its signature, frame, slots, choices, triangles, with six worked examples and the traps. Write it as you learn the kit: the shell's hand needs it within your first hour or so, so commit it in pieces, the openings, walls, vaults and roofs first.
2. **Flights and spirals** about the slope that feet walk (the net walks a slope, the treads are drawn about it): treads with a nosing, hollowed by feet, risers, strings or solid cheeks, the mason's landings (\`laid\`), newels, vaults and centring beneath what is open below, ramps with their kerb and carved beam, rope or iron handrails on a spiral's wall.
3. **Decks**: galleries on brackets, corbels, jetties or arcades according to the skin, their boards or slabs, their broken ends; bridges that hold themselves up in a way one believes; daises and steps; \`seen\` stumps of fallen storeys.
4. **Rails** of every id of the contract along any edge, round corners, up stairs, with posts where they turn and end; a parapet with its coping, a battlement, a rope that sags, a balustrade with balusters missing.
5. **Columns, masses, partitions**: rows of pillars with base, shaft, capital and the arches or beams they carry; piers, chimneys, a stair's cage, plank walls with their doors.
6. **Pits**: chasms whose sides go down into the dark, basins with their steps, pools with brink, water (the game's own: docs/WATER.md by grep) and what one sees in it.
7. **Lifts**: for every look the plans name (\`grep -o '"look": *"[a-z_-]*"' ${S}/plans/*.json | sort | uniq -c\`), the car, its guides or ropes, gates, lever and call levers, the winch, wheel, tread-wheel or counterweight above or below that one sees move; the shaft's own walls. \`render(height)\` moves all of it. **Ladders**: iron rungs in stone, wood, rope, holds cut in rock.
8. **Caves** without a straight line or a seam between wall, floor and roof, that differ by their rock (limestone with its drip and curtain, a mine hewn with picks, sea-worn granite, lava), flowing into built walls where a cave is broken into a cellar.
9. Tests for all of it: closed, outward, no NaN, no two faces in a plane, agreeing with the solids within a few centimetres; what each costs.
**See it**: every part on the proving ground and on the real plans that use it hardest (the towers of alchemist_cellars and edward_hutchinson, the pit of curwen_catacombs, the ramps of elder_city, the lift of martins_beach_horror, the mine of akeley), by lantern and by lamps; at least four rounds of your own hard criticism against photographs of the real thing. The best pictures, named, into ${S}/shots/parts/. Commit in steps. Before handing over: merge wip/shell, \`npx tsc --noEmit\`, \`npm run check:shell\`, your tests.`, { label: 'parts', phase: 'Build', schema: DONE, effort: 'xhigh' })

phase('Build')
const built = await parallel([bodies, places, shell, parts])
const names = ['bodies', 'places', 'shell', 'parts']
const said = built.map((r, i) => `### ${names[i]}\n${r ? JSON.stringify(r).slice(0, 9000) : 'This hand was cut off: read its progress note and its last commits, and finish what is missing for the whole to stand.'}`).join('\n\n')

phase('Join')
const joined = await agent(`You **join** the new dungeon rooms into one running game. ${common}

The four have ended. What they say:
${said}

Your copy: ${S}/wt/joined (branch wip/joined, port 5189: nobody else works in it). Merge wip/world, wip/places, wip/parts, wip/shell into it, then wip/finish and wip/surfaces as far as they have come (\`git log --oneline\`), then \`claude/busy-ritchie-urt4uf\`.

**Deliver**
1. The chambers drawn for true in the running world in place of the crude drawing: built a slice at a time as a site comes near, without a hitch (docs say how siteMeshes.ts does it), forgotten as it goes; only what \`seen.ts\` says is drawn; lamps that cast from what stands in their own chamber and the next; the lantern; the land cut and its apron where a chamber stands up through it; water, lifts and doors that move; the things of \`set\` with their models; the traps; the last pass.
2. \`node tools/room_shots.mjs <out> --plan <id>\` (or as it fits that tool) photographs the chambers of any plan from named views in the running game, and \`?look\` works there.
3. Everything both typechecks, the tests of all four hands and the old ones they touch say, mended. Run them in parts side by side, not the whole check.
4. What it costs: a frame in the nave, on the gallery and outside before the gate: draws, triangles, milliseconds as \`?perf\` tells them, beside the same of an old dungeon; the memory of a whole site; the time to build it. What is out of proportion is mended.
5. Then walk the whole proving ground and the whole of alchemist_cellars (\`?plan=alchemist_cellars\`) with your own eyes, chamber by chamber, by lantern and lamps, from where a player stands: list everything that is wrong (a hole, a seam, a floating thing, a black wall, a wrong scale, a lens in a wall, a foe in a table), mend it, look again; three rounds at least. Twelve pictures at 1280 by 720 and the game's own 640 by 360 look, named, into ${S}/shots/joined/, with a row of frames of a lift, a ladder and a fight on a gallery.
Commit in steps.`, { label: 'joining', phase: 'Join', schema: DONE, effort: 'xhigh' })

phase('Judge')
const judges = await parallel([
  () => agent(`You are a hard judge of how the game's new dungeon rooms **play**. You did not make them and owe nobody kindness. ${common}

They stand, joined, in ${S}/wt/joined (branch wip/joined; its own hand says: ${JSON.stringify(joined || null).slice(0, 6000)}). Start a dev server there on port 5190. Change no file of it.
Try to break it: the proving ground (\`?proving\`) and alchemist_cellars (\`?plan=alchemist_cellars\`), by scripts that press the game's own keys and by tests with \`stepGame\`. Every doorway both ways, every stair up and down, running, rolling, backwards, with a foe in the way; off every edge; under every gallery; into every corner with the lens turned; a ladder let go half way, struck off it; the lift called from every floor, ridden with a foe, left and come back to, saved on it; foes led from one end of the plan to the other; a fight in a 2.4 m passage and on a spiral; the boss's mist; a death and the way back; a save on every storey; the map; two players. What does a player feel who does not know the plan: lost in a good way or a bad one, is every height readable, is there somewhere to rest, is the way back short?
Every fault with the steps that bring it about, checked twice. Nothing you did not see yourself.`, { label: 'judge:play', phase: 'Judge', schema: FAULTS, effort: 'xhigh' }),
  () => agent(`You are a hard judge of how the game's new dungeon rooms **look**: an architect who has measured castles, and who has the tales by heart. You did not make them and owe nobody kindness. ${common}

They stand, joined, in ${S}/wt/joined (branch wip/joined; its own hand says: ${JSON.stringify(joined || null).slice(0, 6000)}). Start a dev server there on port 5191. Change no file of it. Read docs/PLACES_PLAN.md (the bar for every place) and the book of alchemist_cellars (${S}/wt/design/docs/places/alchemist_cellars.md).
Photograph the proving ground and alchemist_cellars in the running game from where a player stands: each chamber from its door, its middle and its most telling corner, by lantern and lamps, at 1280 by 720 and as the game shows it (640 by 360); the outside from the road, near and from behind; a stair from below and from above. At the same places the old dungeon of that name as it is on \`main\` (http://localhost:5174) for the side by side. Look at every picture yourself.
Is it a castle one believes, or boxes with a pattern? What carries what? What is the scale read from? Where does the eye go? What repeats? Where does a texture stretch, swim, tile or glare? What is black, flat, empty or cluttered? What is missing that such a room always had? What is there that the tale does not say? Is it better than the old one, room by room, and where not?
Give the faults in the order of how much they take from the place, each with its picture (absolute path) and how you would mend it: first those that stand in every chamber because a builder in src/render/chambers makes them so.`, { label: 'judge:look', phase: 'Judge', schema: FAULTS, effort: 'xhigh' }),
])

phase('Mend')
const mended = await agent(`You **mend** what two judges found in the game's new dungeon rooms. ${common}

Your copy: ${S}/wt/joined (branch wip/joined, port 5189). The joining hand said: ${JSON.stringify(joined || null).slice(0, 5000)}
How it plays: ${JSON.stringify(judges[0] || 'this judge was cut off').slice(0, 14000)}
How it looks: ${JSON.stringify(judges[1] || 'this judge was cut off').slice(0, 14000)}
Take the worst first, and those that come from a builder before those of one room, for twenty-five places and more will be built of this. Check each fault before you mend it; one that is none, say so. After each group the same pictures again, before and after side by side. Then both typechecks, the tests of what you touched, and every \`tests/chambers*.test.ts\`. Six pairs of pictures, named, into ${S}/shots/mended/. Commit in steps.`, { label: 'mending', phase: 'Mend', schema: DONE, effort: 'xhigh' })

return { built: built.map((r, i) => ({ hand: names[i], ...(r || { cut: true }) })), joined, judges, mended }
