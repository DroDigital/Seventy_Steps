# Designing a place (for the hands that write docs/places/<id>.md)

You design; another hand builds from your book, and a third makes the models you ask for. The author's bar is section 1 of `docs/PLACES_PLAN.md`: read it twice. What makes the difference between an ordinary dungeon and one that is remembered is decided here, on
paper: the one great shape, the order in which it is seen, the reason for each room, the truth of its details. Work like a level designer who is also an architect and has the tale by heart.

## Read, in this order
1. `$S/notes/HANDBOOK.md`, `docs/PLACES_PLAN.md`, `docs/CHAMBERS.md` (sections 1 and 2: what can be built), `docs/LEVEL_DESIGN.md`.
2. `$S/reports/dungeon-layout.md` (sections 5 and 6: the 28 dungeons' numbers, and which ids and which geography are pinned), `$S/reports/arenas.md`, `$S/reports/arena-courts.md` (each arena's court, its measures and what lies about it), `$S/reports/author-taste.md` (what the author loved and rejected: binding).
3. **The tale itself, whole, in its own words**, from a true text on the web (Wikisource, hplovecraft.com, Project Gutenberg), and any other tale your place leans on. Copy out every sentence that says what the place is, looks like, sounds like, smells like, holds, and in what order
   it is come through. This is the ground the design stands on; what the repository's old comments quote may be wrong or cut short.
4. **What is there today**: the plan in `$S/maps_before.txt`; the rooms, foes, finds, signs, gates, words in `src/data/dungeons*.ts` and `src/data/lairs.ts`; how it was dressed (`src/render/lore/index.ts` ROOM_OWN names each room's own builder, `src/data/hallSets*.ts`, `src/data/roomSets.ts`, `src/data/lore/*`), its sounds
   (`src/data/places/*.ts`), its traps (`src/data/dungeonTraps.ts`), who speaks of it (`grep -rn` in `src/data/speech*.ts`, `src/data/quests.ts`, `src/data/documents*.ts`, `src/data/lang/`); for an arena `docs/BOSS_PLACES.md`, its planner `src/world/places/<name>.ts` and its entry in `src/data/arenaHouses*.ts`. `$S/shots/before_boss/` holds photographs of the halls today.
5. **How such places truly were**: plans, sections, photographs, dimensions of the real thing (Wikipedia, HABS surveys, castle and abbey plans, period house plans, mines, catacombs, temples). A castle, a brownstone, a church, a mine shaft has a logic of its own; use the real one.

## The plan as data: use the kit
Draw every plan with `$S/bin/plankit/` (read its `README.md` first; two examples: `$S/work/five/black_man.py` with its template `black_man.md`, and `colour_out_of_space`). It checks the volumes, slopes, sills and ways, walks the plan on a half-metre grid, says what cannot be reached and how far each chamber is on foot, holds your quotations against the tale's text and your
things against the library, fills the numbers into your book, and leaves the plan as data for the builder. Give the place of **every** foe, find and thing in it: what is not placed there is not built. Foes stand at least 0.9 m from a wall.

## The body and the eye (numbers of the game)
- The investigator is 1.8 m tall and .8 broad, walks at about 3 m/s and runs at 6.4. A step of .45 m is climbed by walking; stairs up to 38 degrees, ramps to 24; a fall of more than about 4 m hurts, a chasm kills. A ladder is climbed at 2.2 m/s, a lift runs at 3 m/s.
- The lens hangs 5 to 6 m behind and 2.6 up when there is room, and is drawn in by walls. A passage 2.4 m broad and 2.8 high can be walked and fought in, but is felt as narrow: use it on purpose. For ordinary fights give a chamber 8 m or more in its lesser breadth and 4 m or more of height; galleries 2 m deep at the least, with a rail or a parapet.
- The lantern lights about 8.5 m. What is farther is seen only by its own light, or as black against something lit: a thing meant to be seen from afar needs a light behind or under it.
- The picture is 640 by 360. A form reads by its outline and its big shadows.
- Foes are 1.5 to 6 m tall; horrors to 40 m. Foes walk floors, flights, ramps and spirals; they do not climb ladders or ride lifts.

## The rules of the plan
- A dungeon is drawn in metres in its own frame (`docs/CHAMBERS.md`): the entrance's doorway is (0, 0, 0), x east, z south, y up. The entrance keeps its place on the land and the side it faces (table in `dungeon-layout.md`), and the whole should stay within its present footprint on the surface, plus what may run under untouched land: below ground a plan may spread as far as the realm's
  border less 10 m, and as deep as you like. What stands above ground must stay in the footprint, or say why more land is needed (roads and neighbours are laid from it).
- 10 to 24 chambers for a dungeon (the smallest tales 9), 6 to 16 for an arena's precinct. Two to five floors, more where the tale climbs. At least one lift or ladder where such a thing belongs. Six to fifteen minutes from door to boss for a first visitor, one to two by the shortcut.
- A main way, two or more side ways, two or more ways back (shortcut doors opened from the far side, ladders let down, drops, a lift). A rest (its Elder Sign) where it is today or better placed. The last stretch to the boss is free of traps, and quiet.
- Foes: about one for each chamber over the whole, at most two in a passage, stair or shaft, three in a hall; a quiet chamber after two held ones; only creatures the game has (`src/data/roster.ts`), those of its tale and realm first, each with what it is doing there. No fight on a ledge under 3 m broad.
- Kept without change: ids of dungeon, bosses, signs (and what `rest` means), gates, tomes, vials, weapons, reliquaries (their names), allies; the ids of rooms that saves, tests, demo and speech know (keep the old id wherever the old room has an heir); what people say of the place.
- A boss's chamber keeps exactly one way in, with its mist. Its floor is clear within the ring; its ring may be smaller than today's 23 m where the tale's room is a room, never under what the horror's blows need (`docs/BALANCE.md`, `src/data/bossMoves*.ts`, `tests/bossStand.test.ts` say what each uses): say the radius you want and why.
- **An arena's precinct** is a dungeon of its own that stands before and about the court: its last way opens on the arena's present gate from outside; the court inside, its wall, its gate and its ring are the fight's and stay as large as they are, but you say what should be reworked in them (the author found some empty). The way from the road (150 m, straight, from the gate outward) is where the
  precinct may stand: its entrance is on that line. Galleries, towers and wards may run round the court outside its wall. Where the tale gives no building, give the land itself form (ravines, ledges, thickets, terraces, caves), or, if you are sure that a walk under the open sky serves the tale best, say so, and design what must surround the court instead.
- Never: neon, glowing sigils, glowing floors, self-lit goods, rim light, rings of mist, invisible walls, puzzles and locked gates in arenas, traps on the last way, anything over Azathoth's court, tentacle ornament, an invented thing where the tale says otherwise, one plan used twice.

## The book: `docs/places/<id>.md` (one for each place; 150 to 400 lines)
1. **The tale's words**: the sentences that fix the place, quoted exactly, each with its tale. A list, in the order of the place.
2. **The great shape**: what it is in four lines; a section through all its floors and a plan of each floor in characters (a scale beside them); what is seen from where; where it is vast and where it is close.
3. **The chambers**: for each: id (say if it is an old room's), kind, outline and measures in metres (breadth, length or radius, height, roof), the height of its floor and decks over the entrance, about where its middle lies (x, z), its walls, floor, roof and mouldings in words of real materials; what happened here (one thing, told by things); what stands in it and where; its light and why it is there;
   its foes, what they are doing, from where they come; its finds; its sound; its look from the door.
4. **The ways**: from, to, form (breadth, height, head), its leaf, whether open, barred from which side, ladder, lift, drop, window or balcony.
5. **The walk**: the first visitor's way told step by step with the moments it is built for; the side ways; the ways back; where one rests.
6. **The fight**: floor, ring, what stands round it, its one beam and its fires, what is behind and above it, what its height is for.
7. **The outside**: what stands on the land and is seen from a hundred metres, from its door, and from its windows.
8. **Kept**: the pinned ids and words, and how each is honoured.
9. **Invented, fitting**: everything no tale says, and what true place or custom it was taken from.
10. **Surfaces**: the materials of walls, floors, roofs, in plain words, with which real stone, brick or board they are.
11. **Sounds** of its own (a few), and words said on entering (only if they are the tale's or already in the game; new words on screen need four languages: keep them rare).

## The things: `$S/assets/needs/<id>.json`
Every object your place needs that is not wall, floor, roof, stair or rail: a JSON list. First look at the common library being made now (`$S/assets/lists/*.md`): use its ids where they serve, and give only `{ "id": "...", "count": n, "where": "chamber: use" }` for those. For what is this place's alone:
`{ "id": "<short_name>", "what": "...", "words": "a full prompt as $S/notes/ASSET_GUIDE.md asks for, from the tale's words", "not": "...", "size": [broad, high, deep] in metres, "count": n, "where": "...", "breaks": bool, "moves": null or what moves, "weight": 1 to 3 }` (3: the place is not itself without it; 1: good to have). Ask for what the tale names first, then what makes a room true, then the monumental pieces (a throne, an altar, an organ,
a colossal statue, a gatehouse front, a hammerbeam, a great clock, an engine): these win the place its scale. One well-made thing in the right place is worth ten that fill.
**The whole job has 300 generations of Tripo's, and 48 places share what is left of them (the author, 2027-01-01).** So every thing of a place's own says how it is made, in a field `"by"`:
- `"solo"`: a generation for itself. At most ONE for a place, and only if the place is known by it (the colossus, the pulpit-organ, the great press): most places have none.
- `"row"`: one of four or five things made together in one generation, of like size and age (section "Rows" of `$S/notes/ASSET_GUIDE.md`). At most EIGHT for a place: what the tale names and nothing else can stand for.
- `"bench"`: made in Blender from models there are (`docs/BENCH.md`): broken, cut down, heaped, draped, joined, bent, half sunk, turned over. The author asks for this: "edit some in blender to reuse them somewhere else and make them unique". As many as the place needs; then, in place of `words`, `"from": [ids of the library or of other places]`
  and `"deed"`: what is done to them, in one or two sentences.
- `"kit"`: masonry, carpentry, iron and rope built in code with photographed surfaces: whatever is straight, repeated or as large as a room.
Straight repeated architecture (walls, vaults, arches, stairs, rails, plain columns) is built in code with photographed surfaces: ask for a model only of its carved or sculptural pieces (a capital, a rib boss, a bas-relief panel, a tracery window, a door leaf, a chimneypiece).
