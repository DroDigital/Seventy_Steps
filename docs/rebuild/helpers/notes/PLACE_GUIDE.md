# Building a place (for the hands that turn docs/places/<id>.md into the game)

A designer wrote the book of your place, the engine's hands made what it is built with, the makers bring its things. You make the place itself: what the player walks into. The author's bar is section 1 of `docs/PLACES_PLAN.md`; their words: "as good as possible, in terms of design, layout, macro/micro design, lore-accuracy, atmosphere, realism and more".
The book is the design, not a cage: where the built thing shows that a measure, a view or a room is wrong, mend it in the plan AND in the book, and say so. What the book got from the tale stays.

`S=/tmp/claude-0/s/191717298338/scratchpad`. Your copy is `$S/wt/place-<id>` (branch `wip/place-<id>`, begun from `wip/joined`); nobody else works in it unless your task says so.

## 1. Read, in few large messages
`$S/notes/HANDBOOK.md` (whole; "News from the lead" are orders) · the book (whole) · `docs/CHAMBERS.md` and `docs/CHAMBERS_KIT.md` (whole) · `docs/FINISH.md` · `$S/plans/FAULTS.md` (your place's lines) · `$S/assets/needs/<id>.json` · by section: `$S/reports/author-taste.md`, `$S/reports/dungeon-layout.md` (4, 6, 8), `docs/BOSS_PLACES.md`, for an arena `$S/reports/arena-courts.md` · section 9 of this file (what the hands before you learned).

## 2. The order of the work (each step ends in a commit, and in something seen)
1. **The plan stands.** `src/data/plans/<id>.ts` from the draft; `node tools/dungeon_map.mjs <id> --out <dir>` until it says no fault and the sheets are the book's. Then walk it in the bare page (`tools/chamber_play.mjs --bare`, `look:<chamber>`), every chamber from its door, before anything is put in it: are the vast places vast, the close ones close, does one see from one part into the next as the book says? Now is the time to move a wall.
   The great shape is judged here: one picture from outside at a hundred metres, one from each of the book's "seen from where".
2. **Its stone.** Its skins in `src/data/skins.ts`, from the book's "Surfaces": real courses at their true size, the foot of a wall darker and wetter than its top, one thing that is this place's own in its mouldings. Not two places alike. `tools/kit_studio.mjs --plans` shows a chamber in a skin in seconds.
3. **The land and the outside.** What the book says stands over the ground, whole from every side and from a hundred metres; the land cut and heaped as it asks; roads, props and neighbours not run into it. In the open land photograph it in the joined copy too (`$S/bin/fuse.sh`, HANDBOOK).
4. **Its light.** Each light has its thing and its reason. Measure: a hall .07 to .15 of mean brightness, one beam on the fight, the way read by light at its end, real dark between. The lantern stays the strongest thing near. Nothing glows that does not burn.
5. **Its things.** First the few that carry the place (the book names them), set where the eye goes from each door; then what makes a room true; then the small: what was dropped, spilt, worn, leaned. Place by hand (`at`, `turn`, a few degrees off the wall's line, one thing touching another); a row by rule only where men set a row. Things have a reason and a past: say in a comment what happened here, and show it.
   The player never has to fight furniture: 2.4 m of free floor on the way, the ring of a fight clear, nothing in a doorway's mouth.
6. **Its people.** Foes where the book puts them, doing what it says (`lurk`, `walk`, `face`); the boss, his ring, his mist, his one way in; at most two in a passage, stair or shaft, three in a hall; a quiet chamber after two held ones. Then fight them, by script, as the three kinds of player do (`tools/bands.mjs` if a ring has changed its size).
7. **Traps, afflictions, finds, rest, ways back.** As the book says and no others; each way back tried from both sides.
8. **Sound and words.** The chambers' own sounds (`src/data/places/*.ts`, `src/data/lore/air*.ts`, `src/data/dungeonAmbience.ts`; docs/SOUND.md by grep); the words that were there and still fit; new words on screen only where the book has them, in all four languages.
9. **What knew the old place.** `grep -rn "<id>" src tests tools` and the old rooms' ids: looks, sets, greebles, shells, vaults, ambience, traps, hall voices, maps, leads, speech, quests, demo, tests. The heir of an old room keeps its id. What is dead now is taken out (the old room builders of `render/lore` with it), what a save, a quest or a person says stays true, and an old save standing in a room that is gone wakes at the entrance.

## 3. What makes the difference (what a player will see, and the judges will look for)
- **The first look from every door is composed.** Something near, something in the middle, something far and lit; a diagonal; a height. Go through your chambers door by door and say in a word what one sees first. If the word is "a room", it is not done.
- **Size is told by small things**: a stair's tread, a door, a chair beside the pillar. A monumental hall with nothing of a man's size in it looks like a small one.
- **No two bays alike, no row that gives itself away**: the third pilaster is broken, the fourth hidden by what fell.
- **Walls are never bare planes for more than five metres** unless the tale wants them bare; ceilings and floors are as made as walls.
- **Age has a direction**: water runs down from somewhere, smoke rises from something, feet wore the middle, hands the edge. Damp, soot, dust, roots, salt.
- **Nothing floats, sinks, clips, shimmers or stands in a wall.** Look at every foot and every back.
- **The way is never in doubt for long**, and never told by a sign: light, a sound, a draught, the run of a cornice.
- **The height is used**: one looks down on where one was, up at where one will be.
- **It is this tale's and nobody else's.** Ask of each room: could it stand in another game? Then it lacks its one thing.

## 4. Things: where they come from
`node tools/dungeon_map.mjs <id> --things` names what has no model yet. The library (`public/props`, `src/data/propModels.ts`; sheets in `$S/assets/sheets`) first; the place's own things come from the makers of the models (`$S/assets/needs/<id>.json`, field `by`; what is ordered and home: `$S/venv/bin/python -I $S/bin/models.py status all`); what is to come from the bench is made in Blender out of models there are (docs/BENCH.md, `"from"` and
`"deed"`). Nobody but the hands of the models orders a generation. What moves (a pendulum, a windlass, a bridge, a bell) moves. What breaks, breaks in Tripo's own parts. Tripo's textures are never painted over, evened out or darkened by hand: if a thing stands out of its room, the light or its place is wrong.

## 5. See it, and be hard
Bare page first (seconds), the kit's studio for one chamber in its stone, the whole game at the end (`tools/room_shots.mjs`, `--quick`). For each chamber: from its door, from its middle, from above or from a gallery, by the lantern and by its own lamps. For the place: the outside at 100 m, at 30 m and at its door, by night and in its realm's weather; the great sights of the book; the whole first walk as a row of frames; the boss's room from his door, from his ring's edge, from where he stands.
Lay the best beside the "before" (http://localhost:5174, the game as it was: `tools/room_shots.mjs --url`) and beside a real photograph or engraving of its kind. At least four rounds; after each write down what is wrong, worst first, and mend that. Read a picture as the player's 640 by 360 first, then close.

## 6. Proof
`npx tsc --noEmit`, `npm run check:shell`; the tests of chambers, dungeons, traps, lamps, looks, saves, demo and levels, and those that name the place, in parts side by side through `slot.sh heavy`; the plan's own walk (door to boss to way out, by input alone) as a test. A test that pinned the old square rooms is changed only where the place truly changed, and says so; none is skipped.
Cost: draws, triangles and frame time of the worst view, before and after (`?perf`), written down.

## 7. Done means
All of section 1 of PLACES_PLAN is true of it, seen; better than what it replaces, side by side; the book true again; the papers (`docs/PLACES_PLAN.md` a line, `docs/MAP.md`, a draft for DECISIONS and CHANGELOG in `docs/rebuild/progress/place-<id>.md`).

## 8. Hand over
What is done; what is not, plainly; the best pictures (before and after of the same spot); what the next place's hand must know: add it to section 9 yourself, short, with the file and the command.

## 9. What the hands before you learned
(nothing yet: the first place is alchemist_cellars)
