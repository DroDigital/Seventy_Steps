/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): what the near field works out ahead of the picture, numbers in and
 * numbers out, no Three.js. It runs in a worker of its own (render/nearWorker.ts), or a little each frame where there is none; the scene's
 * side of it is render/displaceField.ts.
 *  - It is told of the meshes about the eye and reads each once (displaceMesh.ts), the nearest first, well before the eye is near them.
 *  - The faces of a mesh within its reach and `ahead` metres more are cut into the table (displaceTess.ts `cutFace`), and gathered again
 *    once the eye has gone `again` metres on, so that a step waits for nothing.
 *  - For every look it is told of it chooses the patches the eye can come to see and how fine each is drawn (`choose`), and hands them over
 *    with the table's rows they are read from: a picture (`NearPicture`), whole in itself. It reaches as far as every mesh in it has been
 *    cut; a mesh far behind the rest is left out of it, drawn flat, until it is ready.
 *  - A mesh's rows are written over only once the last picture handed over draws none of them.
 *  - 2026-12-22: a face is cut knowing how much room there is behind it (displaceRoom.ts), so what stands about a mesh is read before the mesh
 *    is cut; where a mesh that is read later, or that goes, changes what another's cut was made by, that one is cut anew, and what is drawn of
 *    it stands until it is.
 */
import { analyseMesh, type DisplaceAnalysis, type DisplaceSource } from './displaceMesh';
import { createRooms, type RoomTuning } from './displaceRoom';
import { SHAPES, choose, cutFace, faceDist, facesNear, mergeShapes, newCells, newList, newTable, release, shapeSides, type NearCells, type NearList, type NearTable, type NearTuning, type NearView } from './displaceTess';

export interface NearEngineTuning extends NearTuning, RoomTuning {
  ahead: number;
  again: number;
  lag: number;
  rows: number;
  merge: number;
  back: number;
}

/** A mesh as the engine is told of it: its number, the texel that says how far it is sunk, its material, the share of the reach it is displaced to (0: never, it only holds back what is before it), whether both sides of its faces are drawn, and the ball it fills. */
export interface NearMesh {
  key: number;
  slot: number;
  material: number;
  share: number;
  twoSided: boolean;
  ball: readonly [x: number, y: number, z: number, r: number];
}

/** Where the eye is, how far the field may reach, how many times as coarse as the tuning's its grids may be, and the cone it can come to see before the next look (null: all about it). */
export interface NearLook {
  n: number;
  eye: readonly [number, number, number];
  reach: number;
  coarse: number;
  cone: { apex: readonly [number, number, number]; axis: readonly [number, number, number]; half: number } | null;
}

/** The patches for one look: for each material and grid, two numbers a patch (its block, its code: displaceTess.ts). */
export interface NearPicture {
  look: NearLook;
  reach: number;
  meshes: { key: number; distance: number }[];
  draws: { material: number; shape: number; cells: Uint32Array<ArrayBuffer> }[];
  forgotten: number; // how many meshes the engine had been told to forget by then
  whole: boolean; // nothing within reach is still to be read or cut
  stats: { patches: number; triangles: number; cells: number; short: number; rows: number; read: number; chooseMs: number };
}

/** What the engine is told. */
export type NearTold = { kind: 'mesh'; mesh: NearMesh; src: DisplaceSource } | { kind: 'forget'; key: number } | { kind: 'look'; look: NearLook };

export interface NearEngine {
  readonly table: NearTable;
  told(m: NearTold): void;
  /** Works until `late` says so or nothing is left to do; a picture, as soon as one is whole. */
  step(late: () => boolean): NearPicture | null;
  /** Whether there was nothing left to do. */
  readonly resting: boolean;
}

/** A mesh's faces about a place, all cut. */
interface Gather {
  cells: NearCells;
  at: readonly [number, number, number];
  asked: number; // how far about it, and
  radius: number; // how far it came (the table full)
  faces: Uint32Array;
  count: number; // the cells they are cut into
}

interface Entry {
  mesh: NearMesh;
  src: DisplaceSource | null;
  job: Generator<void, DisplaceAnalysis> | null;
  A: DisplaceAnalysis | null;
  d: number; // from the eye
  own: Gather | null;
  next: (Gather & { i: number }) | null; // being cut
  anew: boolean; // to be cut again whole: what is about it is not as it was when it was
  shown: NearCells | null; // what the last picture draws of it
}

const dist = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

const boxDist = (b: ArrayLike<number>, p: ArrayLike<number>): number =>
  Math.sqrt(Math.max(b[0] - p[0], 0, p[0] - b[3]) ** 2 + Math.max(b[1] - p[1], 0, p[1] - b[4]) ** 2 + Math.max(b[2] - p[2], 0, p[2] - b[5]) ** 2);

const CHUNK = 2000; // cells chosen from before the clock is looked at
const CUT = 24; // and cells cut

export function createNearEngine(t: NearEngineTuning): NearEngine {
  const table = newTable(t.rows);
  const rooms = createRooms(t);
  const entries = new Map<number, Entry>();
  let order: Entry[] = []; // the nearest first
  let look: NearLook | null = null;
  let job: Generator<void, NearPicture> | null = null;
  let stale = false; // a picture is to be chosen
  let reached = 0; // how far the last one reaches
  let retired: NearCells[] = []; // cells the last picture draws, not to be drawn by the next
  let leaving: NearCells[] = []; // and those nothing draws any more
  let forgotten = 0;
  let read = 0;
  let resting = true;

  const letGo = (e: Entry, cells: NearCells): void => void (cells === e.shown ? retired.push(cells) : release(cells, table));

  function sort(): void {
    if (!look) return;
    for (const e of order) {
      const b = e.mesh.ball;
      e.d = e.A ? boxDist(e.A.box, look.eye) : Math.max(dist(b, look.eye) - b[3], 0);
    }
    order.sort((a, b) => a.d - b.d);
  }

  function told(m: NearTold): void {
    resting = false;
    if (m.kind === 'mesh') {
      const e: Entry = { mesh: m.mesh, src: m.src, job: null, A: null, d: Infinity, own: null, next: null, anew: false, shown: null };
      entries.set(m.mesh.key, e);
      order.push(e);
      sort();
    } else if (m.kind === 'forget') {
      forgotten++;
      const e = entries.get(m.key);
      if (!e) return;
      entries.delete(m.key);
      order = order.filter((x) => x !== e);
      if (e.next && e.next.cells !== e.own?.cells) letGo(e, e.next.cells);
      if (e.own) letGo(e, e.own.cells);
      if (e.shown || job) stale = true;
      job = null; // (it may have taken this one's cells already)
      if (e.A) again(rooms.remove(m.key));
    } else if (m.kind === 'look') {
      look = m.look;
      stale = true;
    }
  }

  /** The meshes whose cut is no longer right for what is about them, to be cut anew. */
  function again(keys: number[]): void {
    for (const key of keys) {
      const e = entries.get(key)!;
      if (e.next && e.next.cells !== e.own?.cells) letGo(e, e.next.cells);
      e.next = null;
      e.anew = e.own !== null;
    }
  }

  /** The faces of a mesh about the eye found, to be cut; into rows of their own again where it is cut anew, or has many more in the table than are near and the table runs short. */
  function begin(e: Entry, eye: readonly [number, number, number], radius: number): void {
    const old = e.own;
    const cells = !old || e.anew || (table.free.length < t.rows / 4 && old.cells.count > 2 * old.count) ? newCells(e.A!, e.mesh.slot) : old.cells;
    e.anew = false;
    e.next = { cells, at: eye, asked: radius, radius, faces: facesNear(e.A!, eye[0], eye[1], eye[2], radius), count: 0, i: 0 };
  }

  /** Rows found for a mesh when the table has none: those of the meshes farthest off that nothing draws. */
  function spare(but: Entry): boolean {
    for (let i = order.length - 1; i >= 0; i--) {
      const e = order[i];
      if (e === but || e.shown || (!e.own && !e.next) || e.d < but.d) continue;
      if (e.next && e.next.cells !== e.own?.cells) release(e.next.cells, table);
      if (e.own) release(e.own.cells, table);
      e.own = e.next = null;
      if (table.free.length > 0) return true;
    }
    return false;
  }

  function cutSome(e: Entry): void {
    const g = e.next!;
    for (let n = 0; n < CUT && g.i < g.faces.length; g.i++) {
      const f = g.faces[g.i];
      if (g.cells.first[f] < 0) {
        if (!cutFace(g.cells, f, table, t, rooms.of(e.mesh.key, f))) {
          if (spare(e)) return;
          g.radius = Math.min(faceDist(e.A!, f, g.at[0], g.at[1], g.at[2]), g.radius); // full: as far as it was cut
          g.faces = g.faces.subarray(0, g.i);
          break;
        }
        n += 1 + g.cells.many[f];
      }
      g.count += g.cells.many[f];
    }
    if (g.i < g.faces.length) return;
    const old = e.own;
    e.own = g;
    e.next = null;
    if (old && old.cells !== g.cells) letGo(e, old.cells);
    if (look && e.d < e.mesh.share * look.reach && (e.shown !== g.cells || reached < look.reach)) stale = true; // (gathered again as a matter of course, the last picture stands)
  }

  /** A mesh read, a piece of it. */
  function readSome(e: Entry): void {
    e.job ??= analyseMesh(e.src!);
    const r = e.job.next();
    if (!r.done) return;
    e.A = r.value;
    e.job = e.src = null;
    if (look) e.d = boxDist(e.A.box, look.eye);
    read++;
    again(rooms.add(e.mesh.key, e.A, e.mesh.twoSided));
  }

  /** One piece of what is to be made ready; false: nothing is. */
  function prepare(): boolean {
    for (const e of order) {
      if (!e.A) {
        readSome(e);
        return true;
      }
      if (!look || e.mesh.share === 0) continue;
      const radius = e.mesh.share * look.reach + t.ahead;
      if (e.d > radius) continue;
      if (!e.next) {
        if (e.own && !e.anew && e.own.asked >= radius && dist(e.own.at, look.eye) <= t.again) continue;
        for (const x of order) if (!x.A && x.d <= radius && boxDist(e.A.box, x.mesh.ball) <= x.mesh.ball[3] + t.room.over) { // (what stands about it first, so that it is cut once)
          readSome(x);
          return true;
        }
        begin(e, look.eye, radius);
      }
      cutSome(e);
      return true;
    }
    return false;
  }

  function* choosing(l: NearLook): Generator<void, NearPicture> {
    let spent = 0, t0 = performance.now();
    let reach = l.reach, whole = true;
    const inside: Entry[] = [];
    for (const e of order) {
      if (e.d >= e.mesh.share * l.reach) continue;
      const can = e.own ? (e.own.radius - dist(e.own.at, l.eye)) / e.mesh.share : 0; // how far the field may reach by this mesh
      if (can < l.reach) whole = false;
      if (can < l.reach * t.lag) continue;
      reach = Math.min(reach, can);
      inside.push(e);
    }
    const fine = { ...t, spacing: [t.spacing[0], t.spacing[1] * l.coarse, t.spacing[2]] as const, ridge: t.ridge * l.coarse };
    const lists = new Map<number, NearList>();
    for (const e of inside) {
      const { cells, faces } = e.own!;
      let list = lists.get(e.mesh.material);
      if (!list) lists.set(e.mesh.material, (list = newList()));
      const view: NearView | null = l.cone ? { ...l.cone, back: e.mesh.twoSided ? null : t.back } : null;
      for (let from = 0, to = 0; from < faces.length; from = to) {
        for (let n = 0; to < faces.length && n < CHUNK; to++) n += 1 + cells.many[faces[to]];
        choose(cells, faces, from, to, l.eye, reach * e.mesh.share, fine, view, list);
        spent += performance.now() - t0;
        yield;
        t0 = performance.now();
      }
    }
    const draws: NearPicture['draws'] = [];
    let patches = 0, triangles = 0;
    for (const [material, list] of lists) { // each material's patches parted by the grids they are drawn with
      const to = mergeShapes(list.shapes, t.merge);
      const count = new Int32Array(SHAPES);
      for (let s = 0; s < SHAPES; s++) count[to[s]] += list.shapes[s];
      const cells: Uint32Array<ArrayBuffer>[] = [];
      for (let s = 0; s < SHAPES; s++) {
        if (count[s] === 0) continue;
        const [a, b] = shapeSides(s);
        triangles += 2 * a * b * count[s];
        draws.push({ material, shape: s, cells: (cells[s] = new Uint32Array(count[s] * 2)) });
      }
      const at = new Int32Array(SHAPES);
      for (let i = 0; i < list.count; i++) {
        const s = to[list.shape[i]], o = at[s]++ * 2;
        cells[s][o] = list.block[i];
        cells[s][o + 1] = list.code[i];
      }
      patches += list.count;
    }
    let cells = 0, short = 0;
    for (const e of order) if (e.own) {
      cells += e.own.cells.count;
      short += e.own.cells.short;
    }
    spent += performance.now() - t0;
    for (const e of order) e.shown = null;
    for (const e of inside) e.shown = e.own!.cells;
    reached = reach;
    return {
      look: l, reach, meshes: inside.map((e) => ({ key: e.mesh.key, distance: e.d })), draws, forgotten, whole,
      stats: { patches, triangles, cells, short, rows: t.rows - 1 - table.free.length, read, chooseMs: spent },
    };
  }

  function step(late: () => boolean): NearPicture | null {
    for (const cells of leaving) release(cells, table); // (the picture handed over last draws none of them)
    leaving = [];
    do {
      if (!job && stale && look) {
        stale = false;
        sort();
        job = choosing(look);
      }
      if (job) {
        const r = job.next();
        if (!r.done) continue;
        job = null;
        leaving = retired;
        retired = [];
        return r.value;
      }
      if (!prepare()) {
        resting = true;
        return null;
      }
    } while (!late());
    return null;
  }

  return {
    table,
    told,
    step,
    get resting() {
      return resting;
    },
  };
}
