/**
 * The traps that are stepped on, as the floor has them (2026-12-31, asked: the plates "nearly invisible"; world/plateBeds.ts says what each lies in). None is a
 * thing laid on the floor: each is taken out of the floor as it was built, with whatever lies on it there, so it has the floor's own stone, grain, joints, rug and
 * light to the last vertex, and is stood again as a mesh of its own that can go down under a foot:
 *  - `cut`: one of the floor's own flags, or a square of its parquet, sawn round a finger's breadth of open joint: it has a hairline of dark about it, sits a
 *    few millimetres low and is a shade off its neighbours. That is all there is to see;
 *  - `soft`: a patch of earth, setts, boards or rug over something beneath, unbroken, its middle a little hollow.
 * Pressed, it sinks (`pressPlate`), and springs back a little lower than it lay. Render only.
 */

import * as THREE from 'three';
import type { XZ } from '../../core/geom';
import { PLATE_LOOK } from '../../data/trapLooks';
import type { PlateBed } from '../../world/plateBeds';
import type { TrapPiece } from '../../world/trapPlan';
import { LANTERN_CASTER } from '../casterScene';

/** A point of a face with everything it carries, its numbers one after another (`Layout`). */
type Vertex = number[];
interface Layout { names: string[]; sizes: number[]; offsets: number[]; stride: number; pos: number; nor: number; col: number }

/** What a plate's geometry carries of itself (`geo.userData.plate`). */
export interface PlateGeo { piece: number; bed: PlateBed; at: { x: number; y: number; z: number }; rest: Float32Array }

function layoutOf(geo: THREE.BufferGeometry): Layout {
  const names = Object.keys(geo.attributes);
  const sizes = names.map((n) => geo.getAttribute(n).itemSize);
  const offsets = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0));
  const of = (n: string): number => offsets[names.indexOf(n)] ?? -1;
  return { names, sizes, offsets, stride: sizes.reduce((a, b) => a + b, 0), pos: of('position'), nor: of('normal'), col: of('color') };
}

const readVertex = (geo: THREE.BufferGeometry, l: Layout, i: number): Vertex => l.names.flatMap((n, k) => Array.from((geo.getAttribute(n) as THREE.BufferAttribute).array.slice(i * l.sizes[k]!, (i + 1) * l.sizes[k]!)));
const between = (a: Vertex, b: Vertex, t: number): Vertex => a.map((v, i) => v + (b[i]! - v) * t);

/** A half plane: what lies in it has `x * nx + z * nz <= d`. */
interface Side { nx: number; nz: number; d: number }

/** The four sides of a square about `c`, `half` across, turned by `turn`. */
function squareOf(c: XZ, half: number, turn: number): Side[] {
  return [0, 1, 2, 3].map((k) => {
    const a = turn + (k * Math.PI) / 2;
    const [nx, nz] = [Math.cos(a), -Math.sin(a)];
    return { nx, nz, d: c.x * nx + c.z * nz + half };
  });
}

const past = (v: Vertex, l: Layout, s: Side): number => v[l.pos]! * s.nx + v[l.pos + 2]! * s.nz - s.d;

/** A face parted by a side: what lies in it, and what lies past it. */
function part(face: Vertex[], l: Layout, s: Side): [within: Vertex[], beyond: Vertex[]] {
  const [within, beyond]: [Vertex[], Vertex[]] = [[], []];
  face.forEach((a, i) => {
    const b = face[(i + 1) % face.length]!;
    const [da, db] = [past(a, l, s), past(b, l, s)];
    if (da <= 1e-6) within.push(a);
    if (da >= -1e-6) beyond.push(a);
    if ((da < -1e-6 && db > 1e-6) || (da > 1e-6 && db < -1e-6)) {
      const m = between(a, b, da / (da - db));
      within.push(m);
      beyond.push(m);
    }
  });
  return [within.length > 2 ? within : [], beyond.length > 2 ? beyond : []];
}

/** What of a face lies within all of `sides`, and the pieces of it that do not. */
function parted(face: Vertex[], l: Layout, sides: readonly Side[]): { within: Vertex[]; beyond: Vertex[][] } {
  const beyond: Vertex[][] = [];
  let within = face;
  for (const s of sides) {
    if (!within.length) break;
    const [a, b] = part(within, l, s);
    if (b.length && a.length) beyond.push(b);
    else if (!a.length) return { within: [], beyond: [face] }; // (none of it: the face as it was, whole)
    within = a;
  }
  return { within, beyond };
}

/** Faces gathered into a geometry of the same kind as one there was. */
class Sheet {
  readonly data: number[] = [];
  readonly index: number[] = [];
  constructor(readonly l: Layout, private readonly like: THREE.BufferGeometry) {}
  get count(): number { return this.data.length / this.l.stride; }
  face(f: readonly Vertex[], turn?: (v: Vertex) => Vertex): void {
    const from = this.count;
    for (const v of f) this.data.push(...(turn ? turn(v) : v));
    for (let i = 1; i + 1 < f.length; i++) this.index.push(from, from + i, from + i + 1);
  }
  /** Its points after those of `geo`, if one is given; the attributes of what comes of it. */
  attributes(geo?: THREE.BufferGeometry): [name: string, attribute: THREE.BufferAttribute][] {
    return this.l.names.map((name, k) => {
      const [like, size] = [this.like.getAttribute(name) as THREE.BufferAttribute, this.l.sizes[k]!];
      const had = geo ? (geo.getAttribute(name) as THREE.BufferAttribute).array : null;
      const array = new (like.array.constructor as Float32ArrayConstructor)((had?.length ?? 0) + this.count * size);
      if (had) array.set(had);
      for (let i = 0, w = had?.length ?? 0; i < this.count; i++) for (let j = 0; j < size; j++) array[w++] = this.data[i * this.l.stride + this.l.offsets[k]! + j]!;
      return [name, new THREE.BufferAttribute(array, size, like.normalized)];
    });
  }
}

/** A vertex like `v` at another place, facing another way, its colour so much of its own. */
function moved(v: Vertex, l: Layout, y: number, nx: number, ny: number, nz: number, tone: number): Vertex {
  const q = [...v];
  q[l.pos + 1] = y;
  [q[l.nor], q[l.nor + 1], q[l.nor + 2]] = [nx, ny, nz];
  if (l.col >= 0) for (let k = 0; k < 3; k++) q[l.col + k]! *= tone;
  return q;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far a point of a soft bed goes down with it, 0..1. */
export function giveOf(bed: PlateBed, dx: number, dz: number): number {
  const r = (Math.abs(dx) ** 4 + Math.abs(dz) ** 4) ** 0.25; // (a square with its corners rounded)
  return 1 - smooth(bed.half * PLATE_LOOK.soft.flat, bed.half + PLATE_LOOK.soft.rim * 0.8, r);
}

/** Where the floor about a soft bed has worked loose, 0..1: a broken ring at its edge, that has lost its mortar or cracked. */
function ringOf(bed: PlateBed, dx: number, dz: number): number {
  const r = (Math.abs(dx) ** 4 + Math.abs(dz) ** 4) ** 0.25;
  const broken = 0.55 + 0.45 * Math.sin(Math.atan2(dx, dz) * 5 + bed.half * 40);
  return Math.exp(-(((r - bed.half) / 0.1) ** 2)) * broken;
}

/**
 * Takes each trodden trap's bed out of a dungeon's floors: `groups` as render/siteMeshes.ts gathers them. What is left of a floor is the same geometry with a hole in it;
 * what was taken goes into the same group, marked (`userData.plate`), and is stood by `standPlates`.
 */
export function cutPlates(groups: Map<string, THREE.BufferGeometry[]>, pieces: readonly TrapPiece[]): void {
  const box = new THREE.Box3();
  pieces.forEach((p, piece) => {
    const { bed, at } = p;
    if (!bed || bed.how === 'still') return;
    const cut = bed.how === 'cut';
    const reach = cut ? bed.half : bed.half + PLATE_LOOK.soft.rim;
    const sides = squareOf(at, reach, bed.turn);
    const inner = cut ? squareOf(at, reach - PLATE_LOOK.cut.joint, bed.turn) : sides;
    const far = reach * Math.SQRT2 + 0.01;
    for (const [group, list] of groups) {
      if (/[~^]$/.test(group) || group === 'hill') continue;
      for (const geo of [...list]) {
        if (geo.userData.plate) continue;
        if (!geo.boundingBox) geo.computeBoundingBox();
        box.copy(geo.boundingBox!);
        if (box.min.x > at.x + far || box.max.x < at.x - far || box.min.z > at.z + far || box.max.z < at.z - far || box.max.y < at.y - 0.02 || box.max.y > at.y + 0.08) continue; // (a floor, or a sheet laid on one)
        const taken = takeBed(geo, p, piece, sides, inner, !group.endsWith('+'));
        if (taken) list.push(taken);
      }
    }
  });
}

function takeBed(geo: THREE.BufferGeometry, p: TrapPiece, piece: number, sides: readonly Side[], inner: readonly Side[], ground: boolean): THREE.BufferGeometry | null {
  const { at } = p;
  const bed = p.bed!;
  const l = layoutOf(geo);
  const index = geo.index ? Array.from(geo.index.array) : Array.from({ length: geo.getAttribute('position').count }, (_, i) => i);
  const [pos, nor] = [geo.getAttribute('position'), geo.getAttribute('normal')];
  const [kept, rest, bedding] = [[] as number[], new Sheet(l, geo), new Sheet(l, geo)];
  const own: Vertex[][] = [];
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const s of [0, 1, 2, 3]) { // the corners of the bed
    const [a, b] = [sides[s]!, sides[(s + 1) % 4]!];
    const k = a.nx * b.nz - a.nz * b.nx;
    const [x, z] = [(a.d * b.nz - b.d * a.nz) / k, (a.nx * b.d - b.nx * a.d) / k];
    [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
  }
  for (let t = 0; t + 2 < index.length; t += 3) {
    const tri = [index[t]!, index[t + 1]!, index[t + 2]!];
    const lies = tri.every((i) => nor.getY(i) > 0.9 && Math.abs(pos.getY(i) - at.y) < 0.08);
    const [xs, zs] = [tri.map((i) => pos.getX(i)), tri.map((i) => pos.getZ(i))];
    if (!lies || Math.min(...xs) >= x1 || Math.max(...xs) <= x0 || Math.min(...zs) >= z1 || Math.max(...zs) <= z0) {
      kept.push(...tri);
      continue;
    }
    const whole = tri.map((i) => readVertex(geo, l, i));
    const { within, beyond } = parted(whole, l, sides);
    if (!within.length) {
      kept.push(...tri);
      continue;
    }
    for (const f of beyond) rest.face(f);
    const face = inner === sides ? within : parted(within, l, inner).within;
    if (face.length) own.push(face);
  }
  if (!own.length) return null;
  const top = own[0]![0]!;
  const tone = PLATE_LOOK.tone[bed.floor] ?? PLATE_LOOK.tone.other!;
  if (bed.how === 'cut') {
    const { deep, lip } = PLATE_LOOK.cut;
    for (const f of own) {
      bedding.face(f, (v) => moved(v, l, v[l.pos + 1]!, 0, 1, 0, tone));
      f.forEach((a, i) => { // its sides, where it was sawn
        const b = f[(i + 1) % f.length]!;
        const s = inner.find((q) => Math.abs(past(a, l, q)) < 1e-4 && Math.abs(past(b, l, q)) < 1e-4);
        if (s) bedding.face([a, b, b, a].map((v, k) => moved(v, l, v[l.pos + 1]! - (k > 1 ? lip : 0), s.nx, 0, s.nz, k > 1 ? 0.1 : 0.4)).reverse());
      });
    }
    if (ground) { // what it goes down into: the sides of the hole, and the dark at its foot
      const corners = sides.map((a, k) => {
        const b = sides[(k + 1) % 4]!;
        const q = a.nx * b.nz - a.nz * b.nx;
        const v = [...top];
        [v[l.pos], v[l.pos + 1], v[l.pos + 2]] = [(a.d * b.nz - b.d * a.nz) / q, at.y, (a.nx * b.d - b.nx * a.d) / q];
        return v;
      });
      corners.forEach((a, k) => {
        const [b, s] = [corners[(k + 1) % 4]!, sides[(k + 1) % 4]!];
        const wall = [a, b, b, a].map((v, j) => moved(v, l, at.y - (j > 1 ? deep : 0), -s.nx, 0, -s.nz, j > 1 ? 0.03 : 0.22));
        rest.face(faces(wall, l, -s.nx, 0, -s.nz));
      });
      rest.face(faces(corners.map((v) => moved(v, l, at.y - deep, 0, 1, 0, 0.03)), l, 0, 1, 0));
    }
  } else {
    const cell = PLATE_LOOK.soft.cell;
    const worn = PLATE_LOOK.soft.worn[bed.floor] ?? PLATE_LOOK.soft.worn.other!;
    const n = Math.ceil((x1 - x0) / cell);
    for (const f of own) for (let i = 0; i < n; i++) { // cut small, to bend
      const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
      const strip = parted(f, l, [{ nx: 1, nz: 0, d: b }, { nx: -1, nz: 0, d: -a }]).within;
      if (strip.length) for (let j = 0; j < n; j++) {
        const [c, d] = [z0 + ((z1 - z0) * j) / n, z0 + ((z1 - z0) * (j + 1)) / n];
        const square = parted(strip, l, [{ nx: 0, nz: 1, d }, { nx: 0, nz: -1, d: -c }]).within;
        if (square.length) bedding.face(square, (v) => moved(v, l, v[l.pos + 1]!, 0, 1, 0, 1 - (1 - tone) * giveOf(bed, v[l.pos]! - at.x, v[l.pos + 2]! - at.z) - worn * ringOf(bed, v[l.pos]! - at.x, v[l.pos + 2]! - at.z)));
      }
    }
    for (const f of own) { // and a hand's breadth of the floor runs on under its rim, so that no seam opens there
      const { beyond } = parted(f, l, sides.map((s) => ({ ...s, d: s.d - 0.04 })));
      for (const strip of beyond) if (strip !== f) rest.face(strip, (v) => moved(v, l, v[l.pos + 1]! - 0.004, 0, 1, 0, 1));
    }
  }
  const had = pos.count;
  for (const [name, a] of rest.attributes(geo)) geo.setAttribute(name, a);
  const all = [...kept, ...rest.index.map((i) => i + had)];
  geo.setIndex(all);
  geo.userData.cut = true;
  geo.boundingBox = geo.boundingSphere = null;
  const out = new THREE.BufferGeometry();
  for (const [name, a] of bedding.attributes()) out.setAttribute(name, a);
  out.setIndex(bedding.index);
  const plate: PlateGeo = { piece, bed, at, rest: Float32Array.from(out.getAttribute('position').array) };
  Object.assign(out.userData, { plate, part: geo.userData.part, by: 'plate' });
  return out;
}

/** A face wound to look along (nx, ny, nz). */
function faces(f: Vertex[], l: Layout, nx: number, ny: number, nz: number): Vertex[] {
  const [a, b, c] = f.map((v) => [v[l.pos]!, v[l.pos + 1]!, v[l.pos + 2]!] as const) as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
  const [u, w] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as [number[], number[]];
  const along = (u[1]! * w[2]! - u[2]! * w[1]!) * nx + (u[2]! * w[0]! - u[0]! * w[2]!) * ny + (u[0]! * w[1]! - u[1]! * w[0]!) * nz;
  return along < 0 ? [...f].reverse() : f;
}

const stands = new Map<string, THREE.Mesh[]>();
const keyOf = (dungeon: string, piece: number): string => `${dungeon}:${piece}`;

/** The beds of a dungeon stood as meshes of their own: `taken` as `cutPlates` marked them, each in its group's material. */
export function standPlates(dungeon: string, taken: ReadonlyMap<string, readonly THREE.BufferGeometry[]>, material: (group: string) => THREE.Material): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const own = new Map<string, THREE.Mesh[]>();
  for (const [group, list] of taken) for (const geo of list) {
    const mesh = new THREE.Mesh(geo, material(group));
    mesh.layers.enable(LANTERN_CASTER);
    const key = keyOf(dungeon, (geo.userData.plate as PlateGeo).piece);
    own.set(key, [...(own.get(key) ?? []), mesh]);
    lower(mesh, 0, 0, 0);
    out.push(mesh);
  }
  for (const [key, meshes] of own) stands.set(key, meshes);
  return out;
}

/** The meshes of a trap's bed, if its dungeon stands. */
export const plateMeshes = (dungeon: string, piece: number): readonly THREE.Mesh[] => stands.get(keyOf(dungeon, piece)) ?? [];

/** Sets a trap's bed `down` metres lower than it lies, leaning (`lx`, `lz`: how much lower a metre along x and z). */
export function pressPlate(dungeon: string, piece: number, down: number, lx = 0, lz = 0): void {
  for (const mesh of plateMeshes(dungeon, piece)) lower(mesh, down, lx, lz);
}

function lower(mesh: THREE.Mesh, down: number, lx: number, lz: number): void {
  const { bed, at, rest } = mesh.geometry.userData.plate as PlateGeo;
  const [pos, nor] = [mesh.geometry.getAttribute('position') as THREE.BufferAttribute, mesh.geometry.getAttribute('normal') as THREE.BufferAttribute];
  const soft = bed.how === 'soft';
  const low = down + (soft ? PLATE_LOOK.soft.low[bed.floor] ?? PLATE_LOOK.soft.low.other! : PLATE_LOOK.cut.low);
  const e = 0.03;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [rest[i * 3]! - at.x, rest[i * 3 + 1]!, rest[i * 3 + 2]! - at.z];
    const k = soft ? giveOf(bed, x, z) : 1;
    pos.setY(i, y - k * (low + lx * x + lz * z));
    if (soft) {
      const [sx, sz] = [((giveOf(bed, x + e, z) - giveOf(bed, x - e, z)) / (2 * e)) * low, ((giveOf(bed, x, z + e) - giveOf(bed, x, z - e)) / (2 * e)) * low];
      const n = Math.hypot(sx, 1, sz);
      nor.setXYZ(i, sx / n, 1 / n, sz / n);
    }
  }
  pos.needsUpdate = nor.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

/** How high the floor's face is over (x, z) of a bed as it lies: on its rug, where one is. */
export function topOf(dungeon: string, piece: number, x: number, z: number): number | null {
  let top: number | null = null;
  for (const mesh of plateMeshes(dungeon, piece)) {
    const [{ rest }, index] = [mesh.geometry.userData.plate as PlateGeo, mesh.geometry.index!.array];
    for (let t = 0; t + 2 < index.length; t += 3) {
      const [a, b, c] = [index[t]! * 3, index[t + 1]! * 3, index[t + 2]! * 3];
      const s = (p: number, q: number): number => (rest[q]! - rest[p]!) * (z - rest[p + 2]!) - (rest[q + 2]! - rest[p + 2]!) * (x - rest[p]!);
      const [i, j, k] = [s(a, b), s(b, c), s(c, a)];
      if ((i < -1e-7 || j < -1e-7 || k < -1e-7) && (i > 1e-7 || j > 1e-7 || k > 1e-7)) continue;
      top = Math.max(top ?? -Infinity, rest[a + 1]!);
    }
  }
  return top;
}
