/**
 * What a laid dungeon of chambers is made of (2026-12-31, docs/CHAMBERS.md §3): the answers of lay.ts, which surfaces.ts, solids.ts, nav.ts, the drawing and the map
 * read. Everything here is in the world: x and z as the world has them, every y the world's. Types only.
 */

import type { XZ } from '../../core/geom';
import type { ChamberDef, ColumnRow, Deck, Edge, HeadForm, LadderLook, Mass, Pit, RailId, WallFeature, WayDef, WayKind } from '../../data/chambers';
import type { Skin } from '../../data/skins';
import type { RoomLayout } from '../dungeonKit';
import type { Rect } from '../worldMap';
import type { Frame, Poly, Region } from './outline';
import type { RoofFn } from './roofs';

/** Whatever feet can stand on, whichever way it came to be there. */
export interface Surface {
  kind: 'floor' | 'deck' | 'ring' | 'flight' | 'spiral' | 'basin' | 'pool' | 'chasm' | 'way';
  room: number; // the chamber it is in (a way's: the one it opens from)
  of: number; // which of the chamber's decks or pits, or of the plan's ways, it is; -1 its own floor
  region: Region[]; // its plan (a spiral's: one turn of it at the most, see `spiral`)
  box: Rect;
  y0: number; // the heights it lies between
  y1: number;
  climb?: { x: number; z: number; dx: number; dz: number; long: number }; // a flight's: where its foot's middle is, the way it climbs, how far
  spiral?: { x: number; z: number; r0: number; r1: number; from: number; sweep: number }; // radians: the world's angle of its foot (0 looks to -z, clockwise) and how far round it goes, signed
  solid?: number; // it is solid beneath, down to this height
  thick: number; // of what is under one's feet, where it is not solid
  closed?: number; // a flight's or a spiral's: metres (radians) from its foot in which there is no room under it for a body, and it is closed beneath; under 0, nowhere
}

/** One stretch of a deck's, a flight's or a spiral's edge, or of a pit's rim. `a` → `b` goes with the surface on the right hand, seen from above. */
export interface DeckEdge {
  a: XZ;
  b: XZ;
  ya: number;
  yb: number;
  is: 'wall' | 'join' | 'rail' | 'open' | 'gate'; // it meets a wall (`drop` over nothing: with a crack before it, in which its side is seen); another floor within a step; it has a rail; it falls away; it is a lift's well, shut but where the car stands
  rail?: RailId;
  drop: number; // metres down to what lies beyond it (0 at a wall or a join)
}

export interface DeckLayout {
  def: Deck;
  index: number;
  laid?: true; // not drawn: a landing laid where a stair's end and a doorstep left a gap (mason.ts)
  surface: Surface | null; // (a ladder and a lift have none that is always there)
  edges: DeckEdge[];
}

export interface PitLayout {
  def: Pit;
  index: number;
  region: Region[];
  floor: number; // its bottom
  water: number | null; // the height of its water's face
  edges: DeckEdge[];
}

/** A doorway's head carried on into a chamber whose roof is lower than it at the wall (a dormer in a garret, a lunette in a vault): the roof over `plan` is cut up to the way's own head. */
export interface Lunette {
  way: number;
  plan: Poly; // from the wall's line in to where the roof has come over the head
  deep: number;
}

export interface LadderLayout {
  deck: number;
  x: number; // the middle of its foot
  z: number;
  yaw: number; // the way one looks who climbs it
  y0: number;
  y1: number;
  look: LadderLook;
  foot: XZ; // where one stands before getting on, below: behind it, or to a side of it...
  head: XZ; // ...and above: beyond it, or to a side, or behind, wherever there is a floor to step off on to
}

export interface LiftLayout {
  deck: number;
  id: string;
  floor: Poly; // its car's, as drawn
  reach: Region[]; // the same and a hand's breadth about it, where feet are on it: no foot is lost between a car and a sill
  box: Rect; // of `reach`
  x: number;
  z: number;
  yaw: number;
  stops: number[]; // the first where it rests
  look: string;
  call: boolean;
}

/** One end of a way: the piece of a chamber's wall it is cut out of. The wall runs clockwise from `left` to `right`, as seen by one who goes out by it. */
export interface Mouth {
  way: number;
  room: number;
  left: { edge: number; s: number; x: number; z: number };
  right: { edge: number; s: number; x: number; z: number };
  line: XZ[]; // the wall's line across the opening, `left` and `right` included
  out: XZ; // the way out by it, one long
  x: number; // its middle
  z: number;
}

export interface WayLayout {
  def: WayDef;
  index: number;
  id: string; // what a save knows it by
  kind: WayKind;
  head: HeadForm;
  a: RoomLayout;
  b: RoomLayout | null;
  x: number; // the middle of its passage
  z: number;
  out: XZ; // the way through it from a to b, one long
  yaw: number; // the same, as the game turns
  sill: number;
  wide: number;
  high: number;
  long: number; // metres through the solid, on its middle line
  throat: Poly; // the plan of the passage: a's wall's line, the two jambs, b's wall's line (a hatch's: its hole)
  reach: Poly; // the same and a centimetre about it, for finding what stands in it
  box: Rect; // of `reach`
  jambs: readonly [left: readonly [a: XZ, b: XZ], right: readonly [a: XZ, b: XZ]];
  mouths: readonly [Mouth, Mouth | null];
  walked: boolean; // feet can go through it (whatever door stands in it)
  drop: number; // metres from its sill down to b's floor under it, where that is more than a step
}

/** A pillar that stands. */
export interface ColumnLayout {
  def: ColumnRow;
  x: number;
  z: number;
  yaw: number;
  r: number;
  y0: number;
  y1: number;
}

/** A solid that stands in the chamber, as an outline between two heights; a partition is cut at its doors into several. */
export interface MassLayout {
  def: Mass;
  outline: Poly;
  y0: number;
  y1: number;
}

/** Where one pilaster, niche or bay of a wall's relief stands: `yaw` looks out of the wall into the chamber. */
export interface FeatureLayout {
  def: WallFeature;
  x: number;
  z: number;
  yaw: number;
  wide: number;
  deep: number; // out of the wall; under 0, into it
  y0: number;
  y1: number;
}

export interface ChamberLayout {
  def: ChamberDef;
  skin: Skin;
  index: number;
  frame: Frame;
  base: number; // the world's height of the plan's 0
  floor: number;
  outline: Poly; // the faces of its walls
  box: Rect;
  ground: Region[]; // its own floor, less its pits, its hatches and what stands on it solid
  surfaces: Surface[]; // all that feet can stand on in it, its own floor first
  decks: DeckLayout[];
  pits: PitLayout[];
  ladders: LadderLayout[];
  lifts: LiftLayout[];
  mouths: Mouth[];
  lunettes: Lunette[]; // where its roof is cut up about a doorway's head
  hatches: { way: number; up: boolean; hole: Poly }[]; // the holes in its floor (`up` false) and in its roof (true)
  columns: ColumnLayout[];
  masses: MassLayout[];
  features: FeatureLayout[];
  low: number; // the lowest thing in it
  spring: number; // where its roof springs
  top: number; // the crown of its roof; of an open one, the top of its walls
  open: boolean; // the sky is over it
  roof: RoofFn; // its roof's underside over (u, v), in metres over its floor
  cars: ReadonlyMap<string, number>; // the plan's lifts, where they stand (Chambers.cars)
}

/** A dungeon's chambers, joined. */
export interface Chambers {
  list: ChamberLayout[]; // in the order of the layout's rooms
  ways: WayLayout[];
  cars: Map<string, number>; // each lift's floor, where it is now: the one thing here that changes in play (by lift id; at rest, its first stop)
  cells: ChamberCells;
}

/** Which chambers and ways lie about a place: squares of the plan, each with the few that touch it. */
export interface ChamberCells {
  size: number;
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  rooms: readonly (readonly number[])[];
  ways: readonly (readonly number[])[];
}

/** An edge's rail as the author wrote it, for one side of an outline. */
export type EdgeOf = (side: number) => Edge;
