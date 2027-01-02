/**
 * What an author writes of a dungeon of **chambers** (2026-12-31, docs/CHAMBERS.md §2; the author asked for "a greater variety of rooms and hallways,
 * with varying dimensions", for "irregular shapes" and for "additional floors (accessible via elevators or ladders)"): a plan drawn in metres. Every
 * chamber says where its middle is, how high its floor is and what outline it has; ways join them at any place and height of their walls. A dungeon is
 * wholly of chambers or wholly of the older square rooms (data/dungeons.ts). The plans are data/plans/<id>.ts; world/chambers/lay.ts builds them.
 *
 * Two frames. **The dungeon's**: metres from the entrance's doorway, x and z as the world has them, y over the entrance's floor; seen from above with
 * +x to the right, -z is up the page. (The map a player reads is turned half round: +z is its north.) **A chamber's own**, for all that stands in it: u to
 * the right of its axis, v along it, from its middle. At `turn` 0 the axis points to -z, so u is +x and v is -z; `turn` goes clockwise seen from above.
 * **Heights.** Whatever is called `y` (`y0`, `y1`, `stops`, `water` too) is over the entrance's floor, in a chamber as on the sheet, so that a deck and the sill
 * of the way that opens on it are the same number. What is called `high`, `low`, `rise`, `deep` or `up` is a measure: from the chamber's own floor, or of the thing.
 * Angles about a point (a spiral's `from`, a gallery's gap, a `face`) are degrees clockwise seen from above from the chamber's axis: 0 looks along v+, 90 along u+.
 *
 * Data only: no Three.js.
 */

import type { Hoard, Veil } from './dungeons';
import type { PillarForm } from './dungeonLooks';
import type { SkinId } from './skins';

/** A place in a chamber's own frame: metres to the right of its axis (u) and along it (v), from its middle. */
export type UV = readonly [u: number, v: number];

/** A place in the dungeon's frame. */
export type PlanXZ = readonly [x: number, z: number];

export type Shape =
  | { kind: 'rect'; wide: number; long: number; cut?: number } // `wide` along u, `long` along v; `cut`: its corners cut off by so much
  | { kind: 'round'; r: number; sides?: number } // (24 sides unless said, or as many as keep each under 2.6 m; `r` is to the middle of a side, so that a doorway in it lies where one measures it)
  | { kind: 'oval'; wide: number; long: number; sides?: number }
  | { kind: 'ngon'; n: number; r: number } // a flat side toward v-; `r` to the middle of a side
  | { kind: 'apse'; wide: number; long: number; at?: 'far' | 'both'; sides?: number } // `long` is the whole length, its end (v+) a half round of `sides` (11); 3 or 5 make a choir's polygon
  | { kind: 'poly'; points: readonly UV[] } // any simple outline, wound either way
  | { kind: 'cave'; points: readonly UV[]; rough?: number }; // its corners rounded and its walls of living rock, which come in from the line drawn by up to twice `rough` (0.35) and never go out of it

/** What a chamber is to the rules (how many may be met in it, how it sounds): not its form. */
export const CHAMBER_KINDS = ['hall', 'passage', 'stair', 'shaft', 'cave', 'court'] as const;
export type ChamberKind = (typeof CHAMBER_KINDS)[number];

/** Rails and parapets. What each is made of is its skin's (data/skins.ts `rail`), unless it says so itself. */
export type RailId = keyof typeof RAILS;
export const RAILS = {
  parapet: { high: 1.05, thick: 0.28, solid: true }, // a low wall: nothing is seen or shot through it
  balustrade: { high: 1.05, thick: 0.24, solid: false }, // stone balusters under a coping
  iron: { high: 1.05, thick: 0.08, solid: false },
  timber: { high: 1.02, thick: 0.12, solid: false }, // posts, a hand rail, turned or flat balusters
  plank: { high: 0.95, thick: 0.1, solid: false }, // one board nailed to posts
  rope: { high: 0.95, thick: 0.08, solid: false },
  battlement: { high: 1.05, thick: 0.5, solid: true }, // a breast wall with merlons standing 0.9 over it
  kerb: { high: 0.4, thick: 0.3, solid: true }, // a pool's or a well's brink, over which nobody walks
} as const satisfies Record<string, { high: number; thick: number; solid: boolean }>;

/** What a spiral, a flight or a floor deck may have on each of its edges: a rail's id, or null, an open edge: a foe is held by it, the investigator can step off it and falls to what is beneath. */
export type Edge = RailId | null;

/** A hole through a deck: a hatch, a stair's well, an open eye. In the deck's own frame (its middle, its turn). */
export interface Hole {
  at?: UV;
  turn?: number;
  shape: Shape;
  rail?: Edge; // about its rim; open unless said
}

export type Deck =
  /** A flat floor of any outline, cut to the chamber's walls where it is drawn past them. `seen`: what is left of a broken one, only to be looked at. `under`: solid down to what it stands on, or open beneath; unless said, solid under 1.2 m of height and open above it. */
  | { kind: 'floor'; at: UV; turn?: number; shape: Shape; y: number; under?: 'solid' | 'open'; rail?: Edge | readonly Edge[]; thick?: number; holes?: readonly Hole[]; seen?: true }
  /** A gallery along all the walls, `inner` metres deep, but for the `gap`s: from one place of the wall clockwise to another, each said as an angle about the middle or as the place itself. */
  | { kind: 'ring'; inner: number; y: number; rail?: Edge; gap?: readonly (readonly [from: number | UV, to: number | UV])[]; thick?: number }
  /** A straight stair or ramp from the middle of its foot to the middle of its head. `rail`: left and right of one who climbs it. */
  | { kind: 'flight'; from: UV; to: UV; y0: number; y1: number; wide: number; under?: 'solid' | 'open'; rail?: readonly [Edge, Edge]; steps?: number; ramp?: true; thick?: number }
  /** A winding stair: `from` where its foot is, `sweep` how far it goes round as it climbs from y0 to y1, clockwise if positive; over 360 it winds over itself. */
  | { kind: 'spiral'; at: UV; r0: number; r1: number; y0: number; y1: number; from: number; sweep: number; rail?: Edge | readonly [inner: Edge, outer: Edge]; under?: 'solid' | 'open'; core?: 'newel' | 'open'; ramp?: true; thick?: number }
  /** A ladder: `at` is the middle of its rungs' foot, `face` the way one looks who climbs it (what it leans on is before them). */
  | { kind: 'ladder'; at: UV; face: number; y0: number; y1: number; look?: LadderLook }
  /** A lift: its car's floor is `shape`; it cuts its own hole through every deck it passes. `stops` are heights of its floor, the first where it stands at rest. */
  | { kind: 'lift'; id: string; at: UV; turn?: number; shape: Shape; stops: readonly number[]; look: string; call?: true };

export type LadderLook = 'iron' | 'wood' | 'rope' | 'holds';

/** A hole in a chamber's own floor. `at` and `turn` place its outline in the chamber's frame. */
export type Pit = { at: UV; turn?: number; shape: Shape; rail?: Edge } & (
  | { kind: 'chasm'; deep?: number } // fatal; 12 m deep unless said
  | { kind: 'basin'; y: number } // a sunk floor at `y`, that is walked: a stair or a ramp must lead down into it, if it lies more than a step below
  | { kind: 'pool'; y: number; water: number } // its bed at `y`, its water's face at `water`: waded where that is less than 1.2 m of water, else kept out of by its brink (a kerb unless `rail` says)
);

export type Roof =
  | { kind: 'flat' }
  | { kind: 'beams'; gap?: number } // flat, on beams that cross it every `gap` metres (2.4)
  | { kind: 'truss'; rise: number } // a pitched roof seen from within, its ridge along v
  | { kind: 'barrel'; rise: number; across?: boolean; ribs?: number } // its axis along v, or `across` it
  | { kind: 'groin'; bays: readonly [across: number, along: number]; rise: number; pointed?: boolean; ribs?: boolean }
  | { kind: 'dome'; rise: number; eye?: number } // `eye`: the radius of an opening to the sky in its crown
  | { kind: 'corbel'; rise: number }
  | { kind: 'slabs' }
  | { kind: 'cave'; rise: number }
  | { kind: 'slant'; low: number; toward: Side } // `high` at one side, falling to `low` at the side it goes toward: a garret's, or the vault over a long straight stair
  | { kind: 'follow'; rise?: number } // it goes up and down with the stairs and ramps beneath it, `high` metres over their treads and landings: the vault over a stair in a passage
  | { kind: 'night' } // walls that go up into the dark: no roof is seen, the lens is held under `high`
  | { kind: 'sky' }; // open

export type Side = 'u+' | 'u-' | 'v+' | 'v-';

export type HeadForm = 'flat' | 'round' | 'pointed' | 'segment' | 'trapezoid' | 'broken' | 'slab';

/**
 * How two chambers are joined. 'open': a doorway. 'shortcut': shut by a door that opens only from `a`, the far side, and stays open once opened. 'drop': from `a` one steps
 * down out of the wall into `b`, and cannot climb back. 'window': looked and shot through, not passed. 'balcony': the same, a wide opening over a parapet. 'hatch': a hole in the
 * **floor** of `a` through the roof of `b`, which lies under it (written the other way about, it is turned): one drops through it, or a ladder of `b`'s comes up in it, and then it is a way both up and down. One that is
 * deeper than a body falls and lives through is no way at all, but a hole into the dark with a room at its bottom.
 */
export type WayKind = 'open' | 'shortcut' | 'drop' | 'window' | 'balcony' | 'hatch';

export interface WayDef {
  a: string;
  b: string | null; // null: the open air
  at?: PlanXZ; // on the wall between them, in the dungeon's frame; default: the middle of the wall they share
  y?: number; // its sill, over the entrance's floor; default: the higher of the two floors there (a window's and a balcony's: that and 1 m)
  wide?: number; // 2.4 unless said...
  high?: number; // ...and 3; a portal may be 9 by 14. Lowered by itself to go under the roofs on both sides
  long?: number; // a hatch only: its other measure (`wide` unless said)...
  shape?: Shape; // ...or its outline, in the frame of the chamber it is the floor of: a fallen grave, a well's mouth
  head?: HeadForm;
  kind?: WayKind;
  leaf?: string; // a door standing in it: a model, or a shortcut's look
  hidden?: Veil;
  id?: string; // what a save knows it by (an opened shortcut); else `<dungeon>:<a>><b>`, as the square rooms' links are: needed where two chambers are joined by two shortcuts
}

/** Where on the walls a feature goes: all of them, a side (every stretch of wall that looks that way within 50 degrees), or from one place of the wall clockwise to another. */
export type OnWall = 'all' | Side | readonly [UV, UV];

/** Relief of the walls. It is kept clear of the ways by itself; what stands out 0.12 m or more is solid. */
export type WallFeature =
  | { kind: 'pilasters'; on?: OnWall; gap: number; wide?: number; deep?: number }
  | { kind: 'buttresses'; on?: OnWall; gap: number; wide?: number; deep?: number }
  | { kind: 'arcade'; on?: OnWall; gap: number; high: number; deep?: number; up?: number; head?: HeadForm } // blind arches sunk in the wall
  | { kind: 'niches'; on?: OnWall; gap: number; wide: number; high: number; up?: number; deep?: number; head?: HeadForm }
  | { kind: 'wainscot'; on?: OnWall; high: number }
  | { kind: 'band'; on?: OnWall; up: number; high?: number; look?: string } // a string course, a frieze
  | { kind: 'bench'; on?: OnWall; high?: number; deep?: number }; // a stone seat along the wall's foot

/** A row of standing pillars, from one place to another, both included. */
export interface ColumnRow {
  from: UV;
  to: UV;
  n: number;
  r: number; // half its breadth
  form?: PillarForm; // its shape; or...
  model?: string; // ...a model that stands as one
  both?: true; // and the same row mirrored on the axis's other side
  y0?: number; // its foot (the chamber's floor) and its head (the roof, or the deck over it)
  y1?: number;
}

/** A solid that stands in a chamber: a chimney's mass, a pier, a plank partition with a door in it, a stair's cage. */
export type Mass =
  | { kind: 'block'; at: UV; turn?: number; shape: Shape; y0?: number; y1?: number; look?: 'wall' | 'timber' | 'brick' | 'rock' } // from the floor to the roof unless said
  | { kind: 'partition'; from: UV; to: UV; thick?: number; y0?: number; y1?: number; look?: 'wall' | 'timber' | 'brick' | 'iron'; doors?: readonly PartitionDoor[] };

/** An opening in a partition: its middle so many metres along it. */
export interface PartitionDoor {
  s: number;
  wide?: number; // 1.4
  high?: number; // 2.3
  y?: number; // its sill (the partition's foot)
  head?: HeadForm;
}

/** A lamp, a fire, a shaft of the sky's light. What a `look` is, and what it throws, is render/chambers' to say. */
export interface LightPut {
  look: string;
  at: UV;
  y?: number; // the chamber's floor unless said
  face?: number;
  reach?: number;
  power?: number;
  out?: true; // it stands there unlit
}

/** What stands in a chamber: one model by its id, or many by a rule. `y`: the height of the floor or deck it stands on, or of what it lies on or hangs from. */
export type Put = { id: string; y?: number; face?: number; size?: number; walk?: true } & (
  | { at: UV }
  | { row: readonly [from: UV, to: UV]; n: number }
  | { ring: UV; r: number; n: number; from?: number; sweep?: number } // each turned to the middle unless `face` is said
  | { scatter: readonly UV[]; n: number; seed?: number } // within an outline, clear of one another
  | { wall: OnWall; gap?: number; n?: number; off?: number } // along a wall, its back to it
);

export interface FoePut {
  id: string;
  at: UV;
  y?: number; // the floor or deck it stands on; default: the highest there
  face?: number;
  lurk?: true;
  walk?: readonly UV[]; // its round
}

/** How a chamber's outer faces look where they stand over the land. */
export interface Outside {
  look?: SkinId; // its outer stone, if not its own
  thick?: number; // metres of its wall (0.8)
  top?: 'flat' | 'gable' | 'hip' | 'cone' | 'dome' | 'battlements' | 'broken' | 'none'; // what is over it; none: another chamber
  rise?: number; // of that roof
  own?: string; // a builder of its own
}

export interface ChamberDef {
  id: string; // as a room's: what saves, tables and tests know it by. A rebuilt dungeon KEEPS the ids of the rooms it keeps
  kind: ChamberKind;
  at: readonly [x: number, y: number, z: number]; // its middle in the dungeon's frame
  turn?: number;
  shape: Shape;
  high: number; // metres from its floor to where its roof springs (with a roof that follows a stair: from the stair)
  roof?: Roof; // default { kind: 'flat' }
  skin: SkinId;
  walls?: readonly WallFeature[];
  decks?: readonly Deck[];
  pits?: readonly Pit[];
  columns?: readonly ColumnRow[];
  masses?: readonly Mass[];
  lights?: readonly LightPut[];
  set?: readonly Put[];
  own?: string; // a builder of its own in render/lore, in its frame
  foes?: readonly FoePut[];
  boss?: readonly string[];
  bossAt?: UV;
  ring?: { at: UV; r: number };
  variant?: 'boss';
  sign?: { id: string; name: string; at: UV; face: number; rest: UV; y?: number };
  gate?: { id: string; name: string; to: string; at: UV; face: number; y?: number };
  tome?: { name: string; insight: number; at: UV; y?: number };
  hoard?: Hoard & { at: UV; y?: number };
  vial?: { name: string; at: UV; y?: number };
  weapon?: { id: string; at: UV; y?: number };
  cache?: UV; // where an Echo casket...
  box?: UV; // ...or cartridges lie, if the placement gives it one
  ally?: { id: string; at: UV; y?: number };
  words?: string; // said as the investigator first comes in
  outside?: Outside; // absent: it is buried, or under a shell
}

/** The numbers of the chambers. Tunables, not ceilings. */
export const CHAMBER = {
  step: 0.45, // metres a foot goes up by itself (STOREY.step, which the ground is asked with)
  wall: 0.5, // thickness of the solid behind a wall's face
  apart: 0.9, // metres of solid between two chambers' walls at the least: each keeps its half (that and a hand's breadth of slack for walls drawn to 0.05)
  over: 0.5, // metres of solid kept over a roof and under a floor, so that two chambers over one another have a metre between them
  outer: 0.8, // a wall that stands over the land, unless `outside` says
  sides: 24, // of a round chamber at the least...
  side: 2.6, // ...and the longest that one of them is, metres: a great rotunda has more
  rough: 0.35, // a cave wall's: metres it stands in from its line, give or take as much
  cavePiece: 1.1, // metres between the points a cave's line is cut into
  way: { wide: 2.4, high: 3, leastWide: 1.1, leastHigh: 2, sill: 1, longest: 9, skew: 50 }, // (a window's sill over the floor; the longest passage through the solid; degrees a wall may lie askew to its way)
  deck: { thick: 0.35, clear: 2.3, solidUnder: 1.2 }, // a deck's thickness, the air under it, the height up to which it is solid unless it says
  climb: { flight: 38, ramp: 24, tread: 0.18, rise: 0.17 }, // the steepest stair and ramp in degrees; a step's height when a flight does not count them
  ladder: { most: 12, speed: 2.2, off: 0.7, wide: 0.6 }, // metres between two landings at the most; m/s climbed; how far one stands from it at foot and head
  lift: { speed: 3, start: 1.2 }, // m/s, and the seconds it takes to come to it
  drop: { least: 1.2, most: 7 }, // a drop falls more than a body climbs, and no more than it lives through
  chasm: 12, // metres deep unless said
  wade: 1.2, // metres of water one can still walk in
  body: { r: 0.4, h: 1.8 }, // the investigator's, that every way and stair must let through
  edge: { thick: 0.3, high: 1.1 }, // the unseen stop of an open edge, which holds a foe
  nav: 0.5, // metres of the walking grid
} as const;

// Small builders, so that a plan reads as a plan. Those that take x and z are for what was drawn on the dungeon's own sheet.

/** A chamber's middle and outline from the two corners of a rectangle on the sheet: `...area(-12, -1.6, 0, 1.6, 0)`. */
export function area(x0: number, z0: number, x1: number, z1: number, y: number): Pick<ChamberDef, 'at' | 'shape'> {
  return { at: [(x0 + x1) / 2, y, (z0 + z1) / 2], shape: { kind: 'rect', wide: Math.abs(x1 - x0), long: Math.abs(z1 - z0) } };
}

/** A chamber's middle and outline from its corners on the sheet, in order; its frame's axis points to -z. */
export function corners(y: number, points: readonly PlanXZ[], cave = false): Pick<ChamberDef, 'at' | 'shape'> {
  const [xs, zs] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const [x, z] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  const own = points.map((p): UV => [p[0] - x, z - p[1]]);
  return { at: [x, y, z], shape: { kind: cave ? 'cave' : 'poly', points: own } };
}

/** A place of the sheet in the frame of a chamber (its middle and its turn), for writing down what was measured on the sheet. */
export function onSheet(c: Pick<ChamberDef, 'at' | 'turn'>, x: number, z: number): UV {
  const t = ((c.turn ?? 0) * Math.PI) / 180;
  const [dx, dz] = [x - c.at[0], z - c.at[2]];
  return [dx * Math.cos(t) + dz * Math.sin(t), dx * Math.sin(t) - dz * Math.cos(t)];
}

/** A long outline of one breadth about a line through some places: a passage that winds. Its two ends are square to it. */
export function band(line: readonly UV[], wide: number): Shape {
  const h = wide / 2;
  const side = (i: number, by: number): UV => {
    const p = line[i]!;
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const unit = (q: UV, r: UV): UV => {
      const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      return [(r[0] - q[0]) / l, (r[1] - q[1]) / l];
    };
    const [d0, d1] = [i > 0 ? unit(a, p) : unit(p, b), i < line.length - 1 ? unit(p, b) : unit(a, p)];
    const [mu, mv] = [d0[0] + d1[0], d0[1] + d1[1]];
    const l = Math.hypot(mu, mv) || 1;
    const out = h / Math.max(0.35, (mu * d0[0] + mv * d0[1]) / l); // (a bend's corner: mitred, but not drawn out to a spike)
    return [p[0] + ((mv / l) * out * by), p[1] - ((mu / l) * out * by)];
  };
  return { kind: 'poly', points: [...line.map((_, i) => side(i, 1)), ...line.map((_, i) => side(i, -1)).reverse()] };
}

/** A curved landing of a winding stair: a flat piece of its ring. */
export const landing = (at: UV, r0: number, r1: number, y: number, from: number, sweep: number, more: Partial<Omit<Extract<Deck, { kind: 'spiral' }>, 'kind' | 'at' | 'r0' | 'r1' | 'y0' | 'y1' | 'from' | 'sweep'>> = {}): Deck => ({ kind: 'spiral', at, r0, r1, y0: y, y1: y, from, sweep, core: 'open', ...more });

/** A floor deck between two corners of the chamber's own frame. */
export const slab = (u0: number, v0: number, u1: number, v1: number, y: number, more: Partial<Omit<Extract<Deck, { kind: 'floor' }>, 'kind' | 'at' | 'shape' | 'y'>> = {}): Deck => ({
  kind: 'floor',
  at: [(u0 + u1) / 2, (v0 + v1) / 2],
  shape: { kind: 'rect', wide: Math.abs(u1 - u0), long: Math.abs(v1 - v0) },
  y,
  ...more,
});

/** A stair from one place to another. */
export const flight = (from: UV, to: UV, y0: number, y1: number, wide: number, more: Partial<Omit<Extract<Deck, { kind: 'flight' }>, 'kind' | 'from' | 'to' | 'y0' | 'y1' | 'wide'>> = {}): Deck => ({ kind: 'flight', from, to, y0, y1, wide, ...more });

/** A way between two chambers. */
export const way = (a: string, b: string | null, more: Omit<WayDef, 'a' | 'b'> = {}): WayDef => ({ a, b, ...more });
