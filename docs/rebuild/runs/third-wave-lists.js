export const meta = {
  name: 'third-wave-lists',
  description: 'For every prop and set piece no plan names yet: what it is, whether a model or a true surface replaces it, and the words to make it',
  phases: [
    { title: 'List', detail: 'four hands: scenes of the tales, monuments and works, the arenas of the earth, the arenas beyond it' },
  ],
}
const S = '$S'
const GROUPS = [
  { key: 'scenes', n: 63, what: 'the bespoke scene pieces (`sc_*`) of the points of interest: docs/POI_SCENES.md, src/render/scenes/*.ts, src/data/sceneKits.ts' },
  { key: 'works', n: 95, what: 'the monuments\' masonry and figures (`work_*`, `house_*`: docs/MONUMENTS.md, src/render/workShapes*.ts, pierShapes.ts), the great landmarks of the alien realms (spire, tower, cone, pyramid, block, globe: src/render/landmarkShapes.ts), obelisks, crosses, altars, and older pieces of the land' },
  { key: 'earth', n: 147, what: 'pieces of the arenas and lore kits of New England, the castles, the hills and the shore (docs/BOSS_PLACES.md, src/data/arenaSets*.ts, src/data/arenaHouses*.ts, src/render/setShapes*.ts, src/render/lore/shapes*.ts, src/data/models)' },
  { key: 'beyond', n: 144, what: 'pieces of the arenas and lore kits of Egypt, K\'n-yan, R\'lyeh, Pnakotus, the Dreamlands, Yuggoth and the places outside (docs/BOSS_PLACES.md, src/data/arenaSets*.ts, src/data/arenaHouses*.ts, src/render/setShapes*.ts, src/render/lore/shapes*.ts, src/data/models)' },
]
const LIST = {
  type: 'object', required: ['group', 'models', 'byModel', 'bySurface', 'kept', 'notes'],
  properties: {
    group: { type: 'string' },
    models: { type: 'number', description: 'how many models are asked for' },
    byModel: { type: 'number', description: 'how many ids a model replaces' },
    bySurface: { type: 'array', items: { type: 'object', required: ['id', 'surface'], properties: { id: { type: 'string' }, surface: { type: 'string', description: 'which true material, in plain words' } } } },
    kept: { type: 'array', items: { type: 'object', required: ['id', 'why'], properties: { id: { type: 'string' }, why: { type: 'string' } } } },
    notes: { type: 'string', description: 'what the makers and the hand who swaps them in must know' },
  },
}
const out = await parallel(GROUPS.map((g) => () => agent(`The author of this game asked that all generic props of the open world (trees and houses left out), the assets of its dungeons and boss rooms, and the props of its arenas be replaced by models made with Tripo. A first library of 234 common things is being made right now. Your task: the **third wave's list** for ${g.n} kinds of things that no plan names yet: ${g.what}. You decide for each what is to become of it and write the words by which others will make it. You make nothing with Tripo yourself and spend no credits.

Read first: ${S}/notes/HANDBOOK.md, ${S}/notes/ASSET_GUIDE.md (how a model is worded and recorded; the words are the work here), ${S}/assets/lists/README.md and the eight lists beside it (what is being made already), ${S}/reports/open-world-props.md, ${S}/reports/author-taste.md, and docs/PLACES_PLAN.md (some arenas and dungeons will be rebuilt: designers are writing their books into ${S}/wt/design/docs/places/ now).

Your ids with how often each stands where: ${S}/work/left_${g.key}.txt (tab-separated: name, land, arena, dungeon, realms). For every one of them:
1. **See it**: photograph it as it is today, many at once: \`export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs; cd ${S}/before && ${S}/bin/slot.sh browser node tools/poi_studio.mjs ${S}/shots/pieces_${g.key} --pieces <id> <id> ... --url http://localhost:5174 --bright 0.35 --scale 0.5\` (its usage is at the head of the file; read the sheets it writes). Kinds that are not sets (spire, tower, cone, obelisk, cross...) you find drawn in docs or in ${S}/before's code.
2. **Know it**: its builder, its size (\`MODEL_INFO\` or \`SET_KITS\`: w, d, h; what is hung, walked over, lit, boxed), who places it and beside what (grep the id), and the tale it comes from: its words at the source where it is a tale's own thing (fetch the text, do not trust memory).
3. **Decide**: 
   - \`model\`: a Tripo model takes its place. It must fill the same box and have the same front, the same openings one walks or looks through, its light at the same wick; pieces that are set in a row or upon one another must join again (say how: flat ends, level tops, the same breadth). Several ids may share one model; a thing seen forty times or more may want two or three; a thing the first library already has takes that one (name it).
   - \`surface\`: the shape stays in code, because the planner stretches it to any length, or it is a floor, a kerb, a plain wall, a deck: say which true stone, board or metal it is to wear.
   - \`keep\`: it is right as it is (a light, water, a mark on the ground, something that moves by code), and why.
   The aim is the better game: a bespoke thing that is well made in code today and would lose its meaning in a generator stays or gets a surface; a generic, low-faced or toy-like thing goes.
4. **Write the words** for each model: a full prompt by the guide's rules, from the tale's own words and the real thing of its time and country; what it must not have; true size in metres; how it is to be fitted; the page size; the realms it belongs to; whether it breaks or moves (then parts); how dark.

**Deliver** in ${S}/wt/assets (branch wip/assets, shared: write only your own file): \`tools/props/sources/w3_${g.key}.json\`, in the form of the guide's record with \`"model": null, "takes": 0\`, ordered so that what is seen most and looks poorest today comes first, with a \`"weight"\` 3 (must), 2 (should), 1 (nice); and ${S}/assets/lists/w3_${g.key}.md: one line for every one of your ${g.n} ids: id, what it is, its decision, the model or surface that takes its place. Check with \`node tools/props/coverage.mjs --sources ${S}/wt/assets/tools/props/sources --lists ${S}/assets/lists\` run in /home/user/Seventy_Steps (read only there) that none of yours is left without a word. Commit your file. Hand over.`, { label: `list:${g.key}`, phase: 'List', schema: LIST, effort: 'xhigh' })))
return out
