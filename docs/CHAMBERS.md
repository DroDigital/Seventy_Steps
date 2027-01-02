# Chambers: the dungeons' second kind of room

2026-12-31; told again on 2027-01-02, when its engine stood. The author: "Expand dungeons as well to include additional floors (accessible via elevators or ladders) and a greater variety of
rooms and hallways, with varying dimensions. Transition from strictly rectangular or square layouts to irregular shapes to improve realism and
thematic consistency." And: "make every dungeon and boss housing as good as possible, in terms of design, layout, macro/micro design,
lore-accuracy, atmosphere, realism and more."

The first kind of room (`src/world/dungeonKit.ts`) is a square of 16 m, or of 48 m, six metres high, with a doorway in the middle of a side, on
a grid that holds one room to a cell. It cannot be a round tower, a low passage, a nave, a cave, or a floor over another. A **chamber** can.
Both kinds live side by side while the places are rebuilt one after another; a dungeon is wholly of one kind.

What each place becomes is in [PLACES_PLAN.md](PLACES_PLAN.md). How its walls and things are drawn is in [FINISH.md](FINISH.md).

**What stands on 2027-01-02:** everything that is pure: what an author writes (section 2), the laying, floors, solids, paths and faults (section 3), the map on the sheet, a proving ground and the tests (section 5).
**Not yet:** the running world that asks it (section 3, "In the running world") and the drawing (section 4). No dungeon of the world is of chambers yet: `data/plans/index.ts` lists none.

## 1. The idea

- A dungeon of chambers is a **plan drawn in metres**: each chamber says where its middle is, how high its floor is, and what outline it has. Nothing
  snaps to a grid. Two chambers may lie over each other, if their heights do not meet. Nothing depends on the order they are written in, but that the first is the entrance.
- A chamber is a **volume with walkable surfaces in it**: its floor, and any number of **decks**: galleries, daises, landings, bridges, flights of
  stairs, spirals, ladders, lifts. One tall chamber with a spiral in it and doorways at four heights is a tower's stair. A deck may have **holes**, and the floor **pits**: a chasm that kills, a basin that is walked,
  a pool that is waded or kept out of. What is solid inside a chamber and is not its wall is a **mass**: a chimney, a pier, a stair's cage, a plank partition with doors in it.
- Chambers are joined by **ways**: doorways and openings at any place on a wall, at any height, of any breadth and head (flat, round, pointed,
  trapezoid...). Two outlines never touch: each wall keeps its own half metre of solid, so every way is a short straight **passage** through the solid between, whose ends are cut by the two walls however these
  stand or bend. A **hatch** goes down through a floor instead.
- **Every height is said over the entrance's floor**, on the sheet and in a chamber alike: whatever is called `y` (`y0`, `y1`, `stops`, `water` too). So a deck and the sill of the way that opens on it are the same
  number. What is called `high`, `low`, `rise`, `deep` or `up` is a measure: from the chamber's own floor, or of the thing itself.
- The **ground is many-valued**: `ground(x, z, y)` is the highest floor at (x, z) not above `y` plus a step. The land over a buried chamber is
  simply another floor: a crypt lies under untouched grass.
- **Whoever draws a plan draws the place, not the joinery.** That a floor needs a well where a stair comes up through it, that there must be something to stand on between the last step and the door, that a door's
  head has to go under the vault: the first twenty-five plans all left that out, each in the same few ways. So a *mason* does it for every plan before anything asks whether it is sound (section 2, "What is mended
  without being asked"). He moves nothing that was drawn. What he cannot mend, the validator says, in metres of the sheet.

## 2. What an author writes

The types, with a word on every field, are `src/data/chambers.ts`; where this page and that file part, the file is right. A dungeon is a `DungeonPlan` with `chambers` and `ways` in the place of `rooms` and `links`, in a
file of its own, `src/data/plans/<id>.ts`. `src/data` never imports Three.js. `gathered(plan)` (`data/chamberRooms.ts`) makes the `DungeonDef` of it that everything else knows: its rooms, their heights, which
opens from which, its bosses, signs, tomes and hoards are **derived once from the chambers**, never written twice. The best example of everything is the proving ground, `src/data/plans/proving.ts`.

**Two frames.** *The sheet's* (`at` of a chamber, `at` of a way): metres from the entrance's doorway, x to the right and z down the page. *A chamber's own* (`UV`, all that stands in it): u to the right of its axis, v along
it, from its middle. At `turn` 0 the axis points up the page, so u is +x and v is −z; `turn` goes clockwise. Angles about a point (`face`, `from`, a gallery's `gap`) are degrees clockwise from the chamber's axis: 0 looks
along v+, 90 along u+. Small builders turn one into the other: `area` and `corners` (a chamber from what was measured on the sheet), `onSheet` (a place of the sheet in a chamber's frame), `band` (a passage about a
bent line), `slab`, `flight`, `landing`, `way`.

```ts
export interface ChamberDef {
  id: string;                       // as a room's: what saves, tables and tests know it by. A rebuilt dungeon KEEPS the ids of the rooms it keeps
  kind: 'hall' | 'passage' | 'stair' | 'shaft' | 'cave' | 'court';  // what it is to the rules (crowds, sounds): not its form
  at: readonly [x: number, y: number, z: number]; turn?: number;    // its middle, its floor's height; degrees clockwise
  shape: Shape;
  high: number;                     // metres from its floor to where its roof springs (with a roof that follows a stair: over the stair)
  roof?: Roof;                      // default { kind: 'flat' }
  skin: SkinId;                     // its stone, floor, roof, mouldings and doorways (data/skins.ts)
  walls?: WallFeature[];            // pilasters, buttresses, arcade, niches, wainscot, band, bench: on 'all', on a side ('u+'...), or from one place of the wall clockwise to another
  decks?: Deck[]; pits?: Pit[]; masses?: Mass[]; columns?: ColumnRow[];
  lights?: LightPut[];
  set?: Put[];                      // what stands in it: a model by its id, at a place, in a row, in a ring, scattered, or along a wall
  own?: string;                     // a builder of its own in render/lore (keyed as ROOM_OWN), in its frame
  foes?: FoePut[];                  // { id, at, y?, face?, lurk?, walk? }: where each stands, not a list for spots to be found
  boss?: readonly string[]; bossAt?: UV; ring?: { at: UV; r: number }; variant?: 'boss';
  sign?; gate?; tome?; hoard?; vial?; weapon?; ally?;   // each with its `at: UV`, and `y` where it stands on a deck
  cache?: UV; box?: UV;             // where an Echo casket or cartridges lie if the placement gives it one
  words?: string;                   // said as the investigator first comes in
  outside?: Outside;                // how its outer faces look where they stand over the land; absent: it is buried or under a shell
}

export type Shape =
  | { kind: 'rect'; wide: number; long: number; cut?: number }            // `wide` along u, `long` along v; `cut`: its corners cut off by so much
  | { kind: 'round'; r: number; sides?: number }                          // 24 sides, or as many as keep each under 2.6 m; `r` to the middle of a side
  | { kind: 'oval'; wide: number; long: number; sides?: number }
  | { kind: 'ngon'; n: number; r: number }                                // a flat side toward v-; `r` to the middle of a side
  | { kind: 'apse'; wide: number; long: number; at?: 'far' | 'both'; sides?: number } // `long` is the whole length; its end (v+) a half round of `sides` (11): 3 or 5 make a choir's polygon
  | { kind: 'poly'; points: readonly UV[] }                               // any simple outline, wound either way
  | { kind: 'cave'; points: readonly UV[]; rough?: number };              // corners rounded, walls of living rock that come IN from the line by up to twice `rough` (0.35), never out of it

export type Deck =
  | { kind: 'floor'; at: UV; turn?; shape: Shape; y: number; under?: 'solid' | 'open'; rail?: Edge | readonly Edge[]; thick?; holes?: readonly Hole[]; seen?: true } // a rail for all its sides, or one for each
  | { kind: 'ring'; inner: number; y: number; rail?: Edge; gap?: readonly (readonly [from: number | UV, to: number | UV])[] }  // a gallery along all the walls, `inner` metres deep, but for its gaps
  | { kind: 'flight'; from: UV; to: UV; y0: number; y1: number; wide: number; under?; rail?: readonly [left: Edge, right: Edge]; steps?: number; ramp?: true } // from the middle of its foot to the middle of its head
  | { kind: 'spiral'; at: UV; r0: number; r1: number; y0: number; y1: number; from: number; sweep: number; rail?: Edge | readonly [inner: Edge, outer: Edge]; under?; core?: 'newel' | 'open'; ramp?: true }
  | { kind: 'ladder'; at: UV; face: number; y0: number; y1: number; look?: 'iron' | 'wood' | 'rope' | 'holds' }      // `at`: the middle of its foot; `face`: the way one looks who climbs it
  | { kind: 'lift'; id: string; at: UV; turn?; shape: Shape; stops: readonly number[]; look: string; call?: true };  // the first stop is where it rests

export type Pit = { at: UV; turn?; shape: Shape; rail?: Edge } &
  ({ kind: 'chasm'; deep?: number } | { kind: 'basin'; y: number } | { kind: 'pool'; y: number; water: number });

export type Mass =
  | { kind: 'block'; at: UV; turn?; shape: Shape; y0?; y1?; look?: 'wall' | 'timber' | 'brick' | 'rock' }            // from the floor to the roof unless said
  | { kind: 'partition'; from: UV; to: UV; thick?; y0?; y1?; look?; doors?: readonly { s: number; wide?; high?; y?; head? }[] };

export type Roof = flat | beams{gap} | truss{rise} | barrel{rise, across, ribs} | groin{bays, rise, pointed, ribs} | dome{rise, eye} | corbel{rise} | slabs | cave{rise}
  | slant{low, toward}              // `high` at one side, falling to `low` at the other: a garret's
  | follow{rise}                    // it goes up and down with the stairs and ramps beneath it, `high` metres over their treads and landings: the vault over a stair in a passage
  | night                           // walls that go up into the dark: no roof is seen, the lens is held under `high`
  | sky;                            // open

export interface WayDef {
  a: string; b: string | null;      // null: the open air
  at?: readonly [x: number, z: number]; // on the wall between them, on the sheet; default: the middle of the wall they share
  y?: number;                       // its sill; default: the higher of the two floors there (a window's and a balcony's: that and 1 m)
  wide?: number; high?: number;     // 2.4 and 3 unless said; a portal may be 9 by 14
  long?: number; shape?: Shape;     // a hatch's other measure, or its whole outline
  head?: 'flat' | 'round' | 'pointed' | 'segment' | 'trapezoid' | 'broken' | 'slab';
  kind?: 'open' | 'shortcut' | 'drop' | 'window' | 'balcony' | 'hatch';
  leaf?: string;                    // a door standing in it: a model, or a shortcut's look
  hidden?: Veil;
  id?: string;                      // what a save knows it by; needed only where two chambers are joined by two shortcuts
}
```

An `Edge` is a rail's id (`parapet`, `balustrade`, `iron`, `timber`, `plank`, `rope`, `battlement`, `kerb`) or `null`: an open edge, which holds every foe and lets the investigator step off, to fall to what is beneath.

**What is taken as read**, unless the plan says otherwise:

- A deck is solid down to what it stands on up to 1.2 m of height, and an open slab 0.35 m thick above that. A stair is solid up to 2.6 m of rise and open above that, but closed beneath wherever there is less than 1.2 m
  of air under it. A deck drawn past the walls is cut to them. Two decks a hand (0.35 m) apart are joined, and so are a deck and a wall.
- A rail is left out by itself before a ladder's head, at a lift's stops and wherever another floor meets the edge. A lift cuts its own well through every deck it passes, with a gate at each stop.
- A pool's brink is a kerb. It is waded where it holds less than 1.2 m of water, and otherwise nobody is let into it. A chasm is 12 m deep, and its bottom kills.
- A way that is written without a place, a sill, a breadth or a height finds them. One `at` a **true corner** opens along the corner's bisector. The wall's line may stand up to 5 m forward or back within an opening
  (a star's point, a cave's bay): the passage is cut by it as it is.
- What is set against a cave's drawn line is moved in to where the rock truly is, and a little clear of it.
- A `hatch` is a hole in the **floor** of `a` through the roof of `b` beneath it, drawn in `a`'s frame; written the other way about it is turned. With a ladder (or a stair) of `b`'s coming up in it, it is a way both up and
  down; without, one drops through it; and **deeper than 7 m it is no way at all**, but a hole into the dark with a room at its bottom: everything in that room needs another way.
- A floor that is only to be looked at, the stump of a broken storey, says `seen: true`, and nobody need be able to come to it. A chamber that no way but windows, balconies and deep hatches opens on is taken to be one too.

**What is mended without being asked** (`world/chambers/mason.ts`, `ways.ts`; laid landings are decks like any other, with `laid: true`):

- **Stairwells**: a flat deck is cut wherever a stair of its chamber passes through it, or so near under it that a climber's head would meet it; its rail goes round the well. A basin's floor is cut by the ramp that leads into it.
- **Landings and doorsteps**: where a stair or a ladder ends at no floor and a deck lies level with its end within 1.8 m, or a doorway's sill within 3.2 m, the gap is floored; likewise before a doorway that a stair passes by.
- **Ways** slide up to 1.5 m along their walls, or grow narrower (to three fifths of what was drawn, and never under 1.1 m), until both walls take them.
- **Heads**: a doorway's head is lowered by as much as 0.4 m to go under both roofs; if that is not enough, the roof is cut up about it as about a dormer, up to 4 m into the chamber (a *lunette*); failing that, it is lowered
  further, but never under 2 m.
- **Ladders**: one gets off beyond the head, to either side, or behind one's back, wherever there is a floor. One drawn up to 0.6 m outside its wall is moved in to it; one that ends up to 3 m under a hatch goes on up through it.

**What is a fault** (`world/chambers/validate.ts`; `errors` of the layout, as today's does; each says where and by how much, in the sheet's own metres):

- An outline that crosses itself; two chambers nearer than 0.9 m in plan whose volumes (floor less half a metre to roof plus half a metre) meet; a stair, a deck or a hatch's well that comes through another chamber.
- A way between walls that do not face each other (within 50 degrees), or longer than 9 m, or through a third chamber, or whose opening meets a corner, another opening or the roof; where a body walks, less than 1.1 m broad or 2 m high; a
  sill more than a step (0.45 m) from every floor on either side, unless it is a drop (1.2 to 7 m).
- A stair steeper than 38 degrees, a ramp than 24, on the middle line of its tread; a flight less than 0.9 m broad, a spiral's tread than 0.8; less than a body's height over a tread; a ladder of more than 12 m, or with nothing to stand on at its foot or its head; a lift's stop at no floor.
- Less than 2.3 m clear under a gallery that is walked beneath. Anything placed that stands on no floor, in a wall, in a pit, or in a way's mouth. In a boss's chamber: more than one way in, or a ring that is not clear floor.
- **A chamber or a deck that cannot be come to, or not left again.** The whole plan is walked on the true net, by every means the investigator has. What is too small or too low to be meant for feet is no fault: a plinth, a beam's top,
  a landing that was laid, what a stair has eaten of a deck.
- Every id that a save, a quest, a speech, a sound or a test knows stays what it is, or is carried over in `systems/saveVersion.ts`. (This one the validator cannot know.)

**To draw a plan:** write the file, then `node tools/dungeon_map.mjs <id> --out <dir>` again and again: it prints the faults and draws every storey to scale, with its ways, heights, stairs, things and foes.

## 3. What the engine makes of it

All of it is pure (`src/world/chambers/`), and each file's head says how its hard part is done.

| File | What it answers |
|---|---|
| `outline.ts` | a shape to a polygon, wound one way; frames; insets and cuts (by `clipper2-ts`) |
| `ways.ts` | a way through the solid between two walls that need be neither straight nor parallel; the forms of heads |
| `roofs.ts` | how high the roof is over each place |
| `mason.ts` | wells, landings, doorsteps, lowered heads, lunettes, a ladder's ends |
| `decks.ts` | each deck's surface, and what each stretch of its edges is: `wall`, `join`, `rail`, `open`, `gate` |
| `features.ts`, `puts.ts` | where each pilaster, niche, pillar, mass and thing stands |
| `lay.ts` | the whole layout (`types.ts` says what it is made of); reached by `layoutDungeon` of `world/dungeonKit.ts`, as a dungeon of square rooms is |
| `surfaces.ts` | `floorsAt`, `floorAt`, `ceilingAt`, `roomAt`; `storeysFrom`, the same in the shape that the running world asks in |
| `solids.ts` | walls, passages, decks, stairs, rails, pillars, roofs as colliders, each with a word for what it is; and the *shutters*, which come and go |
| `nav.ts` | the net of places half a metre apart on every floor, and the shortest ways on it |
| `validate.ts` | the faults |

- **Colliders.** One `obox` a stretch of wall, half a metre thick where there is so much solid behind it, left, right, over and under every opening. New words on a collider (`world/colliders.ts`): `edge`, the unseen stop of an open
  edge, which holds a foe and lets through whoever is moved with `openEdge` (the investigator, a friend); `side`, which stops only who comes at its front, so that a stair's flank never holds who stands on the stair; `under`,
  a deck's or a tread's own thickness, which feet on their way up pass; `sheer`, a rail or a window's bars: bodies are stopped, not shots or the lens. A chasm is filled with a `fall`.
- **Which chamber.** `roomAt(d, x, z, y)`: the one whose volume holds the point; in a passage, the nearer of the two. Without `y`, the first that holds the place.
- **Paths.** Links of four kinds: a walk, a ladder, a lift, a drop. `BY.walk` is a foe's net, `BY.all` the investigator's and a friend's. A place in a way's passage knows the way, so that whoever asks can say which doors are shut.
- **Only one thing in a layout changes in play**: `chambers.cars`, each lift's height now. The floors follow it.

**In the running world** (to be built):

- **Colliders.** One `obox` a stretch of wall, half a metre thick or more, behind its face, left, right, over and under every opening; a deck is a slab;
  a rail is thin and waist high; an open edge stops a foe and lets the investigator fall (`fall`-like, but to the floor below, not to death).
  In `colliders.ts` these are flags of any solid: `deck` (its top is a floor, stepped onto), `under` (a deck's thickness: it holds a head, not feet that climb), `sheer` (a rail: bodies, not
  looks or shots), `edge` (an open edge: the feet of a foe alone, and only of one on that floor), `side` (an `obox` that stops only what comes at its front).
- **Ground.** `HeightFn = (x, z, y?)`. Every call in `src/systems` and `src/render` passes the height it asks from; without one, the answer is the land's
  where the land is whole, else the floor nearest the land's height. A lift's car is a floor that moves, and carries who stands on it.
  **The seam** is `src/world/storeys.ts`: a layout with floors over floors hands in its answers (`Storeys`: `floorsAt`, `roomAt`, `cut`, `ceilingAt`, `roofed`) with `setStoreys(layout, storeys)`, and
  `terrain.ts` (`ground`, `dungeonRoomAt`, `roofedAt`, `hallAt`, `inDungeon`, `landCut`) and `CollisionWorld.tiers` (`world/tiers.ts`) tell everybody else. A layout that hands in none is asked as the square rooms
  always were, and the height changes nothing there. Feet ask with `ground(x, z, y)`, which goes up a step; a lens, a ray and a thing in the air with `floorUnder`, which does not.
  `tests/groundCalls.test.ts` holds the files that may ask without a height, each with its reason.
- **Near.** Two things whose feet are more than 2.2 m apart in height (`STOREY.apart`), and more than the height of the lower where that is given, are not near each other, in the plan of a place with storeys and
  nowhere else: `planGap` for what is near or not (hands, prompts, pushes), `wayGap` for how far apart two are (a leash, the nearest foe), `soundGap` for what is heard, `onLevel` for a fight's ring, `floorBetween` for
  whether a blow, a wave, a pool or a burst would have to pass a floor (`strike` asks it of every blow that is not a shot; a shot meets the floor on its way). A colossus in a tall chamber still reaches its gallery.
- **The land.** It is cut only where a chamber stands through it. The hole's edge is closed by an apron of the land's own ground to the chamber's outer
  wall. The site's `rect` stays what it was wherever it can: the roads, props and places about it are laid from it.
- **Foes find their way** by the net: a foe that has no straight line to its quarry, or to its
  post, follows it. Ladders and lifts are the investigator's alone (and a friend's). A foe senses along ways, not through floors: a call, a step or a shot is
  heard through one storey's floor at a third of its reach, and through two not at all. (That it finds its way is the grid's work: until it has one, a foe that is told of somebody on another floor goes as straight as it can.)
- **The lens** stays under `ceilingAt` and out of the walls and decks.
- **A ladder** (E): the investigator turns to it, climbs at 2.2 m/s with their hands and feet on its rungs, up or down by the stick, off at either end; struck on it, they
  drop. **A lift** (E at its lever, or at a call lever on a landing): its gate closes, it runs at 3 m/s with a start and a stop, and is heard through the shaft. Foes may stand
  waiting where it stops. It stays where it was left, and a rest sends it home.
- **What is seen.** Each chamber's meshes are its own. What the lens sees is found through the ways, from its own chamber outward, each way cutting the view to its
  own opening; the rest is not drawn. Lamps cast from what stands in their own chamber and the next.
- **The map** draws the storey one stands on, with the ones over and under it faint, and a key to turn through them.
- **Saves** keep `y` beside `x` and `z`; a save without one is set down on the floor nearest the land. What a place puts into the world (a sign's rest, a gate's arrival, a foe's post, a thing to take up, a fight's ring) says its `y` too.

## 4. How it is drawn

`src/render/chambers/`: `walls.ts`, `openings.ts`, `floors.ts`, `roofs.ts`, `flights.ts`, `rails.ts`, `columns.ts`, `cave.ts`, `outside.ts`, `apron.ts`, `seen.ts`. Everything
is real geometry with the finishes of [FINISH.md](FINISH.md), at true size:

- walls have a foot, courses or panels, a cornice, and depth: pilasters, buttresses, blind arcades, niches, recesses, all standing out of the wall and casting;
- an opening has its jambs, its arch cut in voussoirs, its threshold worn in the middle;
- a vault has ribs, bosses and webs; a corbelled roof its courses; a cave no straight line and no seam between wall and roof;
- a stair has treads with a nosing, worn; a spiral its newel; a gallery its brackets and its rail with posts;
- the outside of what stands over the land is as whole as the inside: courses, string bands, battlements, roofs, windows whose light is the room's within.

What is drawn is what was laid, so that what is seen is what is met. The floor to draw is a chamber's `ground` (its pits, hatches and whatever stands on it solid are cut out already); the roof is `roof(u, v)`, with every `lunette`
and every hatch of its `hatches` cut out of it; each deck's sides are its `edges`, a `wall` with a `drop` among them (a crack is there, and the side is seen in it); landings with `laid: true` are the mason's and belong to the
stair they end; a way's reveals are its `jambs`, and its two mouths are cut out of the walls along `line`.

## 5. How it is checked

- `tests/chambersOutline.test.ts`: every shape a clean polygon, measured where it says it is; insets, cuts and holes.
- `tests/chambersWalls.test.ts`: on the proving ground, a body pressed by the game's own `resolveCapsule` against every wall of every chamber at every storey, straight on and aslant, and along the edge of every deck, stair and pit.
- `tests/chambersWalk.test.ts`: the proving ground walked from the entrance to every floor of every chamber and back, up every flight, ladder and lift, along what the net says; a foe's ways between any two places.
- `tests/chambersFuzz.test.ts`: random plans (`chambersRandom.ts`), 160 every day and as many more as one likes by hand (`CHAMBERS_FUZZ=2000`). Each is refused with its fault said, or pressed against and walked as the proving ground is.
- `node tools/dungeon_map.mjs <id>` prints a plan, its faults and its measures; `--out <dir>` draws each storey (`tools/chambers/draw.mjs`).

Still to come with the drawing: no hole in what is seen from inside (rays from the eye, every chamber); no two faces in one plane; nothing afloat; nothing through a wall. `tools/room_shots.mjs` photographs chambers as it does rooms.
