export const meta = {
  name: 'design-the-places-b',
  description: 'The books of the 27 places still without one: city, elder, depths, dream, outside; two designers at a time, drawn in the shared plan kit',
  phases: [{ title: 'Design', detail: 'five designers in two lanes; each starts from the research already done and saves after every place' }],
}
const S = '$S'
const R = '/home/user/Seventy_Steps/docs/rebuild/research'
const GROUPS = {
  city: { places: ['library', 'munoz_rooms', 'starry_wisdom', 'red_hook_vaults', 'rue_dauseil'], hint: 'public and city buildings: a university library, a brownstone, a black church, a tilting dance-hall over a canal and its vaults, a street that is a stair', have: `${R}/city.md (all that your forerunner had read, measured and thought before being cut off: sources, sentences, plans, the shapes tried)` },
  elder: { places: ['elder_city', 'archives', 'colossus_pyramids', 'risen_rlyeh', 'cthulhu'], hint: "four vast works of builders who were not men or were kings, each with a geometry of its own: five-fold and star-shaped with ramps; round-arched, gigantic, without stairs; Egypt under Gizeh; the wrong angles of R'lyeh (twice: the dungeon with Ghatanothoa's hall, which the author likes and which stays as it is, and the arena before Cthulhu's door)", have: `${R}/elder.md; the tales as text in ${S}/tales_vast (mm At the Mountains of Madness, sot The Shadow out of Time, up Under the Pyramids, cc The Call of Cthulhu, oa Out of the Aeons, nc The Nameless City)` },
  depths: { places: ['tsath', 'yig', 'nug', 'migo_cities', 'hastur'], hint: "K'n-yan three times (blue-litten city down to black N'kai; the snake mound; the twin temples) and Yuggoth twice (the terraced cities of the Outer Ones; Carcosa on Lake Hali)", have: `${R}/depths.md; the tales as text in ${S}/tmp_tales_kn/txt (mound, yig, whisperer, museum, aeons, kiy The King in Yellow, bierce)` },
  dream: { places: ['slumber', 'ulthar_kadath', 'sculptor_studio', 'bokrug', 'other_gods', 'nyarlathotep'], hint: 'the Dreamlands and the way to them. slumber keeps its plan and its foes (better its stone, flame and things only: a short book, no plan in the kit needed); ulthar_kadath must become three great places in one (Ulthar, the windowless monastery of Leng, the onyx castle of Kadath)', have: `${R}/dream.md; the tales as text in ${S}/work/tales_dream (dq_clean The Dream-Quest, cu The Cats of Ulthar, hy Hypnos, ds The Doom That Came to Sarnath, og The Other Gods, n Nyarlathotep, hd The Haunter of the Dark, rw The Rats in the Walls, wid The Whisperer...); true buildings in ${S}/work/refs_dream` },
  outside: { places: ['ultimate_void', 'yog_sothoth', 'ancient_ones', 'zkauba', 'daemon_pipers', 'azathoth'], hint: 'the places outside: strange by geometry, scale and order, not by glow; every one incomprehensible in its own way and yet readable to one who fights there. Nothing over Azathoth\'s court', have: `nothing yet but the texts others fetched: ${S}/dl/tales_ab/dh.txt and ${S}/tales_des5/dh.txt (The Dunwich Horror), ${S}/work/tales_dream/dq_clean.txt (The Dream-Quest), ${S}/work/tales_dream/n.txt (Nyarlathotep), az.txt (Azathoth) there; Through the Gates of the Silver Key you fetch yourself (hplovecraft.com or Wikisource)` },
}
const BOOKS = {
  type: 'object', required: ['places', 'notes'],
  properties: {
    places: { type: 'array', items: { type: 'object', required: ['id', 'shape', 'chambers', 'floors', 'foes', 'needs', 'doubts'], properties: {
      id: { type: 'string' }, shape: { type: 'string', description: 'the great shape in two sentences' }, chambers: { type: 'number' }, floors: { type: 'number' }, foes: { type: 'number' },
      needs: { type: 'number', description: 'how many things of its own it asks for' }, doubts: { type: 'string', description: 'what you are unsure of, or need from the engine that CHAMBERS.md does not give' } } } },
    notes: { type: 'string' },
  },
}
const design = (key) => { const g = GROUPS[key]; return agent(`You design ${g.places.length} places of this game: ${g.places.map((p) => `\`${p}\``).join(', ')} (${g.hint}).

Read first, in ONE message with parallel calls: ${S}/notes/HANDBOOK.md, ${S}/notes/DESIGN_GUIDE.md (follow it: what to read, the numbers, the rules, the form of a book), ${S}/bin/plankit/README.md (the kit you draw every plan in), docs/PLACES_PLAN.md, docs/CHAMBERS.md sections 1 and 2, ${S}/plans/shapes.md (the great shapes others have taken), and what is there already for you: ${g.have}. That research holds the rules, numbers, pinned ids and sentences your forerunner had gathered: trust its facts about the repository, do not read those files again, but take every quotation from the tale's own text. Then read two finished books as the bar for depth and form: ${S}/wt/design/docs/places/alchemist_cellars.md and ${S}/wt/design/docs/places/colour_out_of_space.md (its plan and template: ${S}/work/five/colour_out_of_space.py and .md).

Your working copy is ${S}/wt/design (shared with other designers: write only docs/places/<id>.md for your own places) and ${S}/assets/needs/<id>.json; your own folder for plans and templates is ${S}/work/${key}/. The line for each of your places in docs/PLACES_PLAN.md is a seed, not an order: keep what is good in it, go further where the tale gives more, correct it where the tale says otherwise.

Take the places one after another, each fully: the tale's text searched and read, its words copied out, what is there today, the true buildings of its kind; then its great shape (try three quite different ones, choose the one truest to the tale and best to play, say in a line why), then its floors, chambers and ways, down to what lies on a table. Think in three dimensions: what is above what, what is seen through what, where the player looks down on where they were. Vary: chambers of 3 m and of 40, round, oval, long, broken, vaulted, low; tight then vast; dark then a far light. The author's own words for this work: "as good as possible, in terms of design, layout, macro/micro design, lore-accuracy, atmosphere, realism", "authentic castles, colossal Lovecraftian structures", "fully explorable", "irregular shapes".

**Save as you go, and be thrifty with messages**: work in few, large messages (read all you need for a place in one with parallel calls; write its plan, template and needs in one; run the kit; mend; next). After EVERY place: git add its book and commit in ${S}/wt/design (if the index is locked, wait and try again), so that nothing is lost if you are cut off.

When all are written, read them once more as the author would: is any of them merely good? Better it. Then hand over.`, { label: `design:${key}`, phase: 'Design', schema: BOOKS, effort: 'xhigh' }) }
const lane = async (keys) => { const out = []; for (const k of keys) out.push({ group: k, made: await design(k) }); return out }
const both = await parallel([() => lane(['elder', 'city', 'outside']), () => lane(['depths', 'dream'])])
return both.filter(Boolean).flat().map((b) => ({ group: b.group, places: b.made ? b.made.places : null, notes: b.made ? b.made.notes : 'lost' }))