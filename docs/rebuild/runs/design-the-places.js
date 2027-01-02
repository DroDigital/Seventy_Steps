export const meta = {
  name: 'design-the-places',
  description: 'A design book for each of the 28 dungeons and 20 arenas, from its tale; reviewed by a second designer; then compared with one another',
  phases: [
    { title: 'Design', detail: 'nine designers, each with places that must differ from one another' },
    { title: 'Review', detail: 'a second designer checks lore, play and buildability, and betters the books' },
    { title: 'Compare', detail: 'one reads all: no two places alike; one list of things to be made' },
  ],
}
const S = '$S'
const GROUPS = [
  { key: 'houses', places: ['witch_house', 'deserted_house', 'shunned_cellar', 'waite_house', 'old_man_house'], hint: 'five old New England houses: each a different century, plan, height, state and secret; one who has been in one must never feel they are in it again' },
  { key: 'city', places: ['library', 'munoz_rooms', 'starry_wisdom', 'red_hook_vaults', 'rue_dauseil'], hint: 'public and city buildings: a university library, a brownstone, a black church, a tilting dance-hall over a canal and its vaults, a street that is a stair' },
  { key: 'castles', places: ['alchemist_cellars', 'outsider_crypt', 'edward_hutchinson', 'curwen_catacombs', 'simon_orne'], hint: 'three castles that must not be one castle (a French château in ruin, a castle at the bottom of the world climbed from beneath, a Transylvanian fortress on its crag), Curwen\'s undercroft, and Prague\'s robbed graves. edward_hutchinson and simon_orne are arenas: design their precincts' },
  { key: 'earth', places: ['hound_churchyard', 'swamp_tomb', 'sentinel_hill', 'whateley_farm', 'akeley'], hint: 'under the ground and on the hills: a churchyard with a museum beneath, a tomb without a bottom, a hill to climb, a gutted farmhouse, a besieged farmhouse with a mine in the hill' },
  { key: 'wild', places: ['colour_out_of_space', 'black_man', 'shub_niggurath', 'martins_beach_horror', 'medusa_gorgon', 'yhanthlei'], hint: 'five open arenas whose tales give a farm, a valley, a wood, a beach with an inn, a burnt plantation house; and the drowned city under Devil Reef (a dungeon)' },
  { key: 'elder', places: ['elder_city', 'archives', 'colossus_pyramids', 'risen_rlyeh', 'cthulhu'], hint: 'four vast works of builders who were not men or were kings, each with a geometry of its own: five-fold and star-shaped with ramps; round-arched, gigantic, without stairs; Egypt under Gizeh; the wrong angles of R\'lyeh (twice: the dungeon with Ghatanothoa\'s hall, which the author likes and which stays as it is, and the arena before Cthulhu\'s door)' },
  { key: 'depths', places: ['tsath', 'yig', 'nug', 'migo_cities', 'hastur'], hint: 'K\'n-yan three times (blue-litten city down to black N\'kai; the snake mound; the twin temples) and Yuggoth twice (the terraced cities of the Outer Ones; Carcosa on Lake Hali)' },
  { key: 'dream', places: ['slumber', 'ulthar_kadath', 'sculptor_studio', 'bokrug', 'other_gods', 'nyarlathotep'], hint: 'the Dreamlands and the way to them. slumber keeps its plan and its foes (better its stone, flame and things only: a short book); ulthar_kadath must become three great places in one (Ulthar, the windowless monastery of Leng, the onyx castle of Kadath)' },
  { key: 'outside', places: ['ultimate_void', 'yog_sothoth', 'ancient_ones', 'zkauba', 'daemon_pipers', 'azathoth'], hint: 'the places outside: strange by geometry, scale and order, not by glow; every one incomprehensible in its own way and yet readable to one who fights there. Nothing over Azathoth\'s court' },
]
const BOOKS = {
  type: 'object', required: ['places', 'notes'],
  properties: {
    places: { type: 'array', items: { type: 'object', required: ['id', 'shape', 'chambers', 'floors', 'foes', 'needs', 'doubts'], properties: {
      id: { type: 'string' }, shape: { type: 'string', description: 'the great shape in two sentences' }, chambers: { type: 'number' }, floors: { type: 'number' }, foes: { type: 'number' },
      needs: { type: 'number', description: 'how many things of its own it asks for' }, doubts: { type: 'string', description: 'what you are unsure of, or needs from the engine what CHAMBERS.md does not give' } } } },
    notes: { type: 'string' },
  },
}
const design = (g) => agent(`You design ${g.places.length} places of this game: ${g.places.map((p) => `\`${p}\``).join(', ')} (${g.hint}).

Read ${S}/notes/DESIGN_GUIDE.md first and follow it: it says what to read, the numbers, the rules and the form of a book. Your working copy is ${S}/wt/design (shared with the other designers: write only docs/places/<id>.md for your own places, and ${S}/assets/needs/<id>.json). The line for each of your places in docs/PLACES_PLAN.md is a seed, not an order: keep what is good in it, go further where the tale gives more, correct it where the tale says otherwise.

Take the places one after another, each fully: its tale read whole at the source (fetch the text; do not trust your memory of it, nor quotes in the repository), its words copied out, what is there today, the true buildings of its kind; then its great shape (try three quite different ones on paper, choose the one that is truest to the tale and best to play, and say in a line why), then its floors, chambers and ways, down to what lies on a table. Think in three dimensions: what is above what, what is seen through what, where the player looks down on where they were. Vary: chambers of 3 m and of 40, round, oval, long, broken, vaulted, low; tight then vast; dark then a far light. Make the plan's numbers agree with one another (floors, heights, stairs long enough to climb what they climb at 38 degrees at the most, chambers over one another with half a metre of solid between), for a builder will set them down in metres.

When all are written, read them once more as the author would: is any of them merely good? Better it. Then commit your books (git add only yours; if the index is locked, wait and try again) and hand over.`, { label: `design:${g.key}`, phase: 'Design', schema: BOOKS, effort: 'xhigh' })
const review = (made, g) => made && agent(`You are the second designer over ${g.places.map((p) => `\`${p}\``).join(', ')}. The first has written docs/places/<id>.md in ${S}/wt/design and ${S}/assets/needs/<id>.json. Read ${S}/notes/DESIGN_GUIDE.md and docs/PLACES_PLAN.md section 1, then the tales at their source yourself, then the books. The first designer reports: ${JSON.stringify(made).slice(0, 7000)}

Judge each book by four questions, and mend what fails in the book itself (you are its co-author now, not a commentator):
1. **The tale**: is every quotation exact and really from that tale (check each against the text)? Does anything in the design contradict the tale, or leave out something the tale makes unforgettable? Is every invention listed as one, and fitting?
2. **The play**: walk it in your mind as a first visitor with a lantern that reaches 8.5 m, a lens 5 m behind and a sword. Where are you lost without a hint, bored, crowded, in an unfair fight, on a ledge too narrow? Does it fold back on itself? Is there a moment of wonder in every third chamber? Is the last stretch right?
3. **The building**: do the numbers agree (stair lengths against heights, chambers that would cut into one another, ways that meet a floor on both sides, decks with head room, footprint within the bounds the guide gives, arena precinct on the line before the gate and clear of its neighbours in ${S}/reports/arena-courts.md)? Draw each floor to a rough scale to check. Can docs/CHAMBERS.md build it? If something wonderful needs more than the engine gives, say exactly what.
4. **The things**: are the prompts in needs/<id>.json made of the tale's words, sober, one thing each, as ${S}/notes/ASSET_GUIDE.md asks? Is anything asked for that the common lists (${S}/assets/lists/*.md) already have? Anything missing without which a room is a box?
Be bold where a place is only correct: the author asked for monumental, imposing, dramatic, and true to the lore. Commit what you change. Hand over the same summary, as the books now stand.`, { label: `review:${g.key}`, phase: 'Review', schema: BOOKS, effort: 'xhigh' })
const books = await pipeline(GROUPS, design, review)
phase('Compare')
const whole = await agent(`Nine designers and nine reviewers have written a book for each of 48 places of this game: docs/places/*.md in ${S}/wt/design, with the things each needs in ${S}/assets/needs/<id>.json. You read all of them together, as nobody has yet. Read ${S}/notes/DESIGN_GUIDE.md and docs/PLACES_PLAN.md first. Their summaries: ${JSON.stringify(books.map((b, i) => ({ group: GROUPS[i].key, ...(b || { lost: true }) }))).slice(0, 24000)}

1. **No two alike.** Lay the great shapes, the first rooms, the climaxes, the fights and the ways back side by side. Where two places share a shape, a trick, a kind of room or a mood that a player would feel as the same, change the one whose tale needs it less, in its book. Check that the game as a whole has its rhythm: small places and huge ones, dry and wet, up and down.
2. **One list of things.** Merge all needs/*.json into ${S}/assets/wave2.json: { "models": [ { id, what, words, not, size, fit, page, uses: ["place:<id>/<chamber>", ...], count, breaks, moves, weight } ] }: things that are the same thing become one entry used in several places (a different century, land or owner is a different thing); ids short and clear, in the style of the common lists (${S}/assets/lists/*.md), whose own things are not repeated; the words those of a good prompt (${S}/notes/ASSET_GUIDE.md): repair weak ones. Sort by weight, then by how many places use it. Say how many there are of each weight. Then split the list into families of about 25 that belong together in matter and maker, as ${S}/assets/lists/w2_<name>.md in the same form as the lists there (with the full words in wave2.json).
3. **One list of surfaces**: ${S}/assets/surfaces_needed.md: every material of wall, floor, roof, stair the books name, merged, with the places that use it and what real stone, brick, board, plaster, metal or earth it is.
4. **What the engine must still be able to do**: every doubt and wish of the books that docs/CHAMBERS.md does not cover, merged, each with the places that need it and how much they would lose without it: ${S}/assets/engine_wishes.md.
5. docs/PLACES_PLAN.md: where a book's great shape has moved on from the table's line, bring the line up to date (short).
Commit in ${S}/wt/design. Hand over: the ten strongest places and the five weakest with what would lift them, the counts, and what you changed.`, { label: 'compare', phase: 'Compare', effort: 'xhigh' })
return { books: books.map((b, i) => ({ group: GROUPS[i].key, places: b ? b.places : null, notes: b ? b.notes : 'lost' })), whole }
