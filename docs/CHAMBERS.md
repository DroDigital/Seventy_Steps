# Chambers: the dungeons' second kind of room

2026-12-31. The author: "Expand dungeons as well to include additional floors (accessible via elevators or ladders) and a greater variety of
rooms and hallways, with varying dimensions. Transition from strictly rectangular or square layouts to irregular shapes to improve realism and
thematic consistency." And: "make every dungeon and boss housing as good as possible, in terms of design, layout, macro/micro design,
lore-accuracy, atmosphere, realism and more."

The first kind of room (`src/world/dungeonKit.ts`) is a square of 16 m, or of 48 m, six metres high, with a doorway in the middle of a side, on
a grid that holds one room to a cell. It cannot be a round tower, a low passage, a nave, a cave, or a floor over another. A **chamber** can.
Both kinds live side by side while the places are rebuilt one after another; a dungeon is wholly of one kind.

What each place becomes is in [PLACES_PLAN.md](PLACES_PLAN.md). How its walls and things are drawn is in [FINISH.md](FINISH.md).

## 1. The idea

- A dungeon of chambers is a **plan drawn in metres**: each chamber says where its middle is, how high its floor is, and what outline it has. Nothing
  snaps to a grid. Two chambers may lie over each other, if their heights do not meet.
- A chamber is a **volume with walkable surfaces in it**: its floor, and any number of **decks**: galleries, daises, landings, bridges, flights of
  stairs, spirals, ladders, lifts. One tall chamber with a spiral in it and doorways at four heights is a tower's stair.
- Chambers are joined by **ways**: doorways and openings at any place on a wall, at any height, of any breadth and head (flat, round, pointed,
  trapezoid...). Where two outlines do not touch, the way is a short passage through the solid between.
- The **ground is many-valued**: `ground(x, z, y)` is the highest floor at (x, z) not above `y` plus a step. The land over a buried chamber is
  simply another floor: a crypt lies under untouched grass.

## 2. What an author writes

Types in `src/data/chambers.ts`. A dungeon is a `DungeonDef` with `chambers` and `ways` in the place of `rooms` and `links`; each in a file of its
own, `src/data/plans/<id>.ts`. `src/data` never imports Three.js.

```ts
/** A place in a chamber's own frame: metres to the right of its axis (u) and along it (v), from its middle. */
export type UV = readonly [u: number, v: number];

export interface ChamberDef {
  id: string;                       // as a room's: what saves, tables and tests know it by. A rebuilt dungeon KEEPS the ids of the rooms it keeps
  kind: 'hall' | 'passage' | 'stair' | 'shaft' | 'cave' | 'court';  // what it is to the rules (crowds, sounds): not its form
  at: readonly [x: number, y: number, z: number]; // its middle in the dungeon's frame: x east, z south, y over the entrance's floor; (0, 0, 0) is the entrance's doorway
  turn?: number;                    // degrees its frame is turned clockwise seen from above; at 0 its v axis points north (-z)
  shape: Shape;
  high: number;                     // metres from its floor to where its roof springs
  roof?: Roof;                      // default { kind: 'flat' }
  skin: SkinId;                     // its stone, floor, roof, mouldings and doorways (data/skins.ts)
  walls?: WallFeature[];            // pilasters, blind arcades, niches, wainscot, buttresses... on named walls or all
  decks?: Deck[];
  pits?: Pit[];                     // holes in its floor: fatal chasms, sunk basins, pools
  columns?: ColumnRow[];            // standing pillars: a model or a form, where
  lights?: LightPut[];
  set?: Put[];                      // what stands in it: models by id, where, turned how (as data/hallSets*.ts, with row, ring, scatter, along a wall)
  own?: string;                     // a builder of its own in render/lore (keyed as ROOM_OWN), in its frame
  foes?: FoePut[];                  // { id, at: UV, y?, face?, lurk?, walk?: UV[] }: where each stands, not a list for spots to be found
  boss?: readonly string[]; bossAt?: UV; ring?: { at: UV; r: number }; variant?: 'boss';
  sign?: { id: string; name: string; at: UV; face: number; rest: UV };
  gate?: { id: string; name: string; to: string; at: UV; face: number };
  tome?: { name: string; insight: number; at: UV }; hoard?: Hoard & { at: UV }; vial?: { name: string; at: UV }; weapon?: { id: string; at: UV };
  cache?: UV; box?: UV;             // where an Echo casket or cartridges lie if the placement gives it one
  ally?: { id: string; at: UV };
  words?: string;                   // said as the investigator first comes in
  outside?: Outside;                // how its outer faces look where they stand over the land; absent: it is buried or under a shell
}

export type Shape =
  | { kind: 'rect'; wide: number; long: number; cut?: number }            // `cut`: its corners cut off by so much
  | { kind: 'round'; r: number; sides?: number }                          // sides: 24 unless said
  | { kind: 'oval'; wide: number; long: number; sides?: number }
  | { kind: 'ngon'; n: number; r: number }                                // a flat side toward v-
  | { kind: 'apse'; wide: number; long: number; at?: 'far' | 'both' }     // a half round (or a polygon) at its end
  | { kind: 'poly'; points: readonly UV[] }                               // any simple outline
  | { kind: 'cave'; points: readonly UV[]; rough?: number };              // a smooth line through its points, its walls of living rock

export interface WayDef {
  a: string; b: string | null;      // null: the open air
  at?: readonly [x: number, z: number]; // on the wall between them, in the dungeon's frame; default: the middle of the wall they share
  y?: number;                       // its sill; default: the higher of the two floors there
  wide?: number; high?: number;     // 2.4 and 3 unless said; a portal may be 9 by 14
  head?: 'flat' | 'round' | 'pointed' | 'segment' | 'trapezoid' | 'broken' | 'slab';
  kind?: 'open' | 'shortcut' | 'drop' | 'window' | 'balcony'; // as LinkKind; 'balcony': a wide opening with a parapet, seen and shot through, not walked
  leaf?: string;                    // a door standing in it: a model, or a shortcut's look
  hidden?: Veil;
}

export type Deck =
  | { kind: 'floor'; at: UV; turn?: number; shape: Shape; y: number; under?: 'solid' | 'open'; rail?: RailId | readonly (RailId | null)[]; thick?: number }
  | { kind: 'ring'; inner: number; y: number; rail?: RailId; gap?: readonly [from: number, to: number][] } // a gallery along all the walls, `inner` metres deep
  | { kind: 'flight'; from: UV; to: UV; y0: number; y1: number; wide: number; under?: 'solid' | 'open'; rail?: readonly [RailId | null, RailId | null]; steps?: number; ramp?: true }
  | { kind: 'spiral'; at: UV; r0: number; r1: number; y0: number; y1: number; from: number; sweep: number; rail?: RailId; ramp?: true } // degrees; sweep over 360 winds over itself
  | { kind: 'ladder'; at: UV; face: number; y0: number; y1: number; look?: 'iron' | 'wood' | 'rope' | 'holds' }
  | { kind: 'lift'; id: string; at: UV; shape: Shape; stops: readonly number[]; look: string; call?: true };

export type Roof =
  | { kind: 'flat' } | { kind: 'beams'; gap?: number } | { kind: 'truss'; rise: number }
  | { kind: 'barrel'; rise: number; across?: boolean; ribs?: number } | { kind: 'groin'; bays: readonly [number, number]; rise: number; pointed?: boolean; ribs?: boolean }
  | { kind: 'dome'; rise: number; eye?: number } | { kind: 'corbel'; rise: number } | { kind: 'slabs' } | { kind: 'cave'; rise: number }
  | { kind: 'slant'; low: number; toward: 'u+' | 'u-' | 'v+' | 'v-' }     // a garret's
  | { kind: 'night' }                                                    // walls that go up into the dark: no roof is seen, the lens is held under `high`
  | { kind: 'sky' };                                                     // open
```

Rules of the plan (`src/world/chambers/validate.ts` says each fault in words, `errors` of the layout, as today's does):

- Outlines are simple; two chambers' volumes (outline grown by half a metre, floor less 0.5 m to roof plus 0.5 m) never meet.
- A way joins walls that face each other; its passage crosses no third chamber; it is at least 1.1 m broad and 2.2 m high where a body walks; its
  sills meet the floors or decks on both sides within a step (0.45 m), or a flight joins them, or it is a drop.
- Everything placed stands on a floor or deck, clear of walls, pits and ways' mouths. Every deck and chamber can be reached, and left.
- A flight climbs at 38 degrees at the most, a ramp at 24. A ladder is 12 m at the most between landings. A gallery has 2.3 m clear beneath it.
- A boss's chamber keeps one way in and its fog; its ring is clear floor.
- Every id that a save, a quest, a speech, a sound or a test knows stays what it is, or is carried over in `systems/saveVersion.ts`.

## 3. What the engine makes of it

`src/world/chambers/` (pure): `outline.ts` (a shape to a polygon, wound one way), `lay.ts` (a plan to a layout: `RoomLayout`s with `chamber` set, so that
everything that asks for a room gets one), `surfaces.ts` (`floorsAt`, `floorAt(c, x, z, y)`, `ceilingAt`), `solids.ts` (walls, jambs, rails, decks and roofs as
colliders and as parts), `nav.ts` (the walkable grid), `validate.ts`.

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
- **Which chamber.** `dungeonRoomAt(x, z, y?)`: the one whose volume holds the point.
- **Foes find their way.** A grid of half metres over every floor and deck, joined by flights and spirals; a foe that has no straight line to its quarry, or to its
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

## 5. How it is checked

`tests/chambers*.test.ts`: the outlines, the floors under and over each other, the ways, each fault said; a body walked through every way of every plan and up
every flight, ladder and lift; a foe that finds its way round every corner; no hole in what is seen from inside (rays from the eye, every chamber); no two faces in one plane;
nothing afloat; nothing through a wall. `node tools/dungeon_map.mjs <id>` draws each storey; `tools/room_shots.mjs` photographs chambers as it does rooms.
