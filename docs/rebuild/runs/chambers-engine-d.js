export const meta = {
  name: 'chambers-engine-d',
  description: 'The new dungeon rooms in the running world (feet, lens, foes, lifts, traps, saves), and their drawing out of the masonry kit',
  phases: [
    { title: 'World', detail: 'movement, lens, foes, finds, traps, saves in rooms over rooms' },
    { title: 'Drawing', detail: 'the renderer in a studio page, photographed and criticised' },
  ],
}
const S = '$S'
const DONE = {
  type: 'object', required: ['done', 'notDone', 'tests', 'forNext', 'files'],
  properties: {
    done: { type: 'string' }, notDone: { type: 'string' }, tests: { type: 'string', description: 'which were run and what they said' },
    forNext: { type: 'string', description: 'what the next hands must know: names, signatures, traps' }, files: { type: 'array', items: { type: 'string' } },
    pictures: { type: 'array', items: { type: 'string' }, description: 'absolute paths, best first, each with what it shows' },
  },
}
const common = `S=${S}. Read ${S}/notes/HANDBOOK.md first and whole (its last sections, on saving and thrift and "News from the lead", are orders; look at the news again after each commit), then docs/CHAMBERS.md whole: it is the contract. Where building it shows the contract to be wrong or poor, do the better thing, change the document to say so, and tell it in your hand-over. A report to use by grep and by section, not whole: ${S}/reports/dungeon-layout.md (how the old rooms work; its section 4 lists every place that takes a room for a square). Twenty-five places are designed against sections 1 and 2 of docs/CHAMBERS.md (${S}/wt/design/docs/places/, as data ${S}/plans/*.json): what those sections promise must be built whole.`
const layout = args && args.layout
const kit = args && args.kit
const world = () => agent(`You build the engine of the game's new dungeon rooms, "chambers", part two: their place in the world. ${common}

Part one (the pure layout) is done in ${S}/wt/engine; its maker says: ${JSON.stringify(layout || null).slice(0, 14000)}

Every question for the ground asks from its own height now, in ${S}/wt/heights (branch wip/heights; its note: docs/rebuild/progress/heights.md; the seam: src/world/storeys.ts, \`setStoreys(layout, Storeys)\`, \`CollisionWorld.tiers\`, \`apartInHeight\`, \`heardShare\`, \`floorUnder\`, colliders' \`deck\` and \`edge\`). All of it is done but the last run of the old tests: three scratch tests, tests/zz*.test.ts, are to be thrown away, after you have seen what they ask.

Your working copy: ${S}/wt/engine (branch wip/engine): merge wip/heights into it first, then \`claude/busy-ritchie-urt4uf\` (today's main and the traps of #566; the heights clash with it in docs/DECISIONS.md, docs/MAP.md, src/render/atm/mist.ts and src/render/shadows.ts; main's new things ask for the ground too: tests/groundCalls.test.ts names every call that does not say from what height). Then the old tests that touch movement, camera, colliders, drops, falls, spawns, saves, dungeons, terrain, perception, projectiles, loot and sound, in parts side by side: green before you build on it. Your dev server's port: 5181. Another hand is making the renderer at the same time in another copy: until its work is joined, draw the chambers crudely for your own eyes (their parts as plain boxes and prisms; one small file, to be thrown away).

**What to deliver**
1. **The proving ground in the world**: with \`?proving\` in a development build the proving ground stands on free land of the hub and the investigator starts at its door (\`?proving=<chamber>\`: in that chamber). It never exists otherwise.
2. **Ground of many floors**: the seam answers for chambers. The land over a buried chamber stays walkable and whole; it is cut only where a chamber stands up through it (say which triangles in a pure function the terrain's mesh will use, with the outline of the hole for its apron: the renderer's next stage draws it).
3. **Rays and bodies** under an upper storey: sight, shots, thrown things, lights' sight lines, blows that must not reach through a floor, lock-on, pushes, drops from an open edge to the floor below (a fall that hurts by its height, not a death; a pit's is a death as today), foes that do not walk off an edge, corpses and loot that lie on the floor they fell on.
4. **The lens** under \`ceilingAt\`, out of walls, decks and rails, up a spiral, in a 2.4 m passage, through a doorway; it must never look through a floor or a roof.
5. **What a plan places**: foes at their posts (with \`y\`, their look and their walk), lurkers, bosses with \`bossAt\` and ring and the fight's \`gap\` from the outline, one way in with its mist (fogGates), signs and where one rests, gates, tomes, reliquaries, vials, weapons, caches, cartridge boxes, allies, candles, breakable things, words on entering: each on its own floor.
   **Traps**, as the plan's \`traps\` name them: the very mechanisms of #566 (\`data/dungeonTraps.ts\`, \`world/plateBeds.ts\`, \`render/traps/\`, \`render/trapViews.ts\`), laid by a planner of their own for any outline, height and floor beside \`world/trapPlan.ts\` (which knows the square rooms only): a plate is one of the chamber's own flags, boards or patches; the mechanism in its wall, roof or floor where that truly is; never in a way, on a stair, at a sign, at the foot of a chest, on the last way to a boss or in an arena (the author's word).
6. **Foes find their way**: a foe that has no straight line to its quarry, or to its post, follows \`nav\` round corners, through doorways, up flights and spirals, at its own gait, without shoving in a doorway; it senses along ways, not through floors: a call, a step or a shot is heard through one storey's floor at a third of its reach.
7. **Ladders and lifts** (E, as the contract says): climbing, off at either end, struck off; the lift's car as a floor that moves and carries who stands on it, its levers and call levers, foes that may stand waiting where it stops; a second player; saved and sent home by a rest. The figure's pose on a ladder: hands and feet on its rungs, alive, never stiff (docs/PLAYER.md, by grep).
8. **Everything in section 4 of the report** that would treat a chamber as a square: make it right for a chamber (preferred), or give it a clear path for chambers that does the right thing. E-interactions must check height.
9. **The map** draws the storey one stands on, with those over and under it faint, and a key to turn through them.
10. The dungeon's outside for the planners of the land: the site's rect, pads, hills over buried parts, roads: as docs/CHAMBERS.md says.
11. **Proof**: tests with the real systems (\`stepGame\` where that is the honest way): the investigator walks from the door through every chamber of the proving ground by input alone, up the spiral, over and under the nave, off a ledge, round the gallery, up a ladder, by the lift; saves and loads on every storey; fights a foe on the gallery while another stands below and neither touches the other through the floor; a foe follows from the crypt to the gallery; the boss's mist closes and opens. Old dungeons and the open world behave exactly as before.
Then see it with your own eyes in the running game (your crude drawing is enough) from ten places, and mend what looks or behaves wrong. Commit in steps. Before handing over: both typechecks, your tests, and every test that touches what you touched (run them in parts side by side).`, { label: 'world', phase: 'World', schema: DONE, effort: 'xhigh' })

const drawing = () => agent(`You make the renderer of the game's new dungeon rooms, "chambers": what the author asked for when they wrote "monumental and lore-accurate", "imposing and dramatic designs (authentic castles, colossal Lovecraftian structures)", "irregular shapes", "realistic finishes", "macro/micro design". ${common} Read docs/FINISH.md too, and ${S}/reports/dungeon-look.md, ${S}/reports/author-taste.md, docs/BOSS_PLACES.md ("How a place is lit").

Part one (the pure layout) is done in ${S}/wt/engine; its maker says: ${JSON.stringify(layout || null).slice(0, 14000)}
The kit of architectural parts is done in ${S}/wt/kit (branch wip/kit): its catalogue is docs/CHAMBERS_KIT.md there (read it whole; the sources only where it leaves a question); its maker says: ${JSON.stringify(kit || null).slice(0, 9000)}

Your working copy: make it yourself with \`${S}/bin/wt.sh render wip/kit\` (${S}/wt/render, branch wip/render) and merge wip/engine into it; your dev server's port: 5185. Another hand is at the same time putting chambers into the running world in ${S}/wt/engine; you work in the kit's studio page, with the world's own materials, lamps, the investigator's lantern and the last pass; the joining is the next stage's.

**What to deliver**, in \`src/render/chambers/\`: \`walls.ts\`, \`openings.ts\`, \`floors.ts\`, \`roofs.ts\`, \`flights.ts\`, \`rails.ts\`, \`columns.ts\`, \`cave.ts\`, \`outside.ts\`, \`apron.ts\`, and one entry that turns a \`ChamberLayout\` into its geometry by material, each chamber its own meshes, in slices a frame can bear (as \`siteMeshes.ts\` does): the kit's parts composed as a builder would for every shape, roof, deck and way of the contract, following the skin and the chamber's \`walls\`: walls with their foot, courses, bands, cornice, pilasters, arcades, niches, wainscot; openings with the passage beyond; floors laid as a mason or a carpenter would lay them in that outline (a round room's ring courses, a nave's bays), with kerbs, drains, worn ways, pits, pools; vaults that spring from what carries them; stairs, spirals, ladders, a lift's car with its guides, gate and winch; caves without a straight line or a seam; the outside of what stands over the land as whole as the inside. Round walls smooth, every joint and corner closed. Texture coordinates at true scale, because photographed surfaces will be laid on them soon.
\`seen.ts\`: which chambers can be seen from a point, through the ways, each way cutting the view to its opening; tested against rays.

**See it**: photograph the proving ground (\`src/data/plans/proving.ts\`) chamber by chamber, by lantern and with its own lamps, from the door, the middle, a gallery and above; then at least four rounds of your own hard criticism: is it a castle one believes, or boxes with a pattern? Hold it against photographs of the real thing. Then try three quite different skins on the same plan (a black-timbered house, green cyclopean stone, a brick cellar) to see that the parts serve more than castles. Put the best pictures, named, in ${S}/shots/render/ and say which to look at.
**Audits**, \`tests/chambersDraw*.test.ts\`: no hole seen from inside (rays from many eyes in every chamber meet something before the outside), no two faces in one plane (as tests/planeAudit.ts does), what is drawn agrees with what is solid within a few centimetres, every geometry with position, normal, uv, colour, no NaN, time to build each chamber. Say what a frame of each costs in draws and triangles. Commit in steps; before handing over: both typechecks, your tests.`, { label: 'drawing', phase: 'Drawing', schema: DONE, effort: 'xhigh' })


const [w, d] = await parallel([world, drawing])
return { world: w, drawing: d }
