/**
 * The structure of a built thing (2026-12-12, the audit of everything made in code): what no ray from the eye tells. A geometry's
 * numbers (every point, normal, colour and UV there and finite), its faces (none of no area, none lit from its back: a vertex normal
 * turned against the face it shades), its texture (no face smeared: a stretch of wall with all its UVs at one spot, or the pattern
 * drawn many times coarser on one face of a thing than on the rest), and how it stands: no part of it hanging in the air apart from
 * all the rest, none wholly under the ground. Pure reading; `tests/assetAudit.test.ts` runs it over every prop, house and set piece.
 */
import * as THREE from 'three';

export interface StructPart {
  tag: string;
  mat: string;
  geo: THREE.BufferGeometry;
}

export interface StructFinding {
  kind: 'attr' | 'nan' | 'flat' | 'back' | 'smear' | 'stretch' | 'air' | 'buried';
  what: string;
}

export interface StructOptions {
  /** Materials whose parts may hang or cross as they will: leaf cards, glows, cloth. */
  loose?: ReadonlySet<string>;
  /** Metres a part may stand clear of the ground and of everything else before it is in the air. */
  gap?: number;
  /** Where the ground is: y = 0 in its own frame, or `own`: its own lowest point (a piece stood aloft by what places it). */
  floor?: number | 'own';
  /** A thing hung on a wall along x whose face is z = 0: what touches the wall stands. */
  wall?: boolean;
  /** Materials drawn with no texture worth reading (a glow, a flame's light): their UVs are not judged. */
  plain?: ReadonlySet<string>;
}

const LOOSE: ReadonlySet<string> = new Set(['foliage', 'leaf', 'glow', 'cloth']);
const PLAIN: ReadonlySet<string> = new Set(['glow', 'pane', 'glass', 'glassware', 'liquid', 'mirror', 'wax', 'foliage', 'leaf']);

interface Island {
  part: number;
  box: THREE.Box3;
  points: THREE.Vector3[];
  area: number;
}

/** The islands of a geometry: its faces grouped by the corners they share (welded to a millimetre). */
function islands(g: THREE.BufferGeometry, part: number): Island[] {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const index = g.getIndex();
  const count = index ? index.count : pos.count;
  const ids = new Map<string, number>();
  const where: THREE.Vector3[] = [];
  const idOf = (i: number): number => {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    const k = `${Math.round(v.x * 1000)},${Math.round(v.y * 1000)},${Math.round(v.z * 1000)}`;
    let id = ids.get(k);
    if (id === undefined) {
      id = where.length;
      ids.set(k, id);
      where.push(v);
    }
    return id;
  };
  const parent: number[] = [];
  const find = (a: number): number => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  const tri: [number, number, number][] = [];
  for (let i = 0; i + 2 < count; i += 3) {
    const t = [0, 1, 2].map((k) => idOf(index ? index.getX(i + k) : i + k)) as [number, number, number];
    for (const id of t) if (parent[id] === undefined) parent[id] = id;
    parent[find(t[0])] = find(t[1]);
    parent[find(t[1])] = find(t[2]);
    tri.push(t);
  }
  const out = new Map<number, Island>();
  for (const t of tri) {
    const root = find(t[0]);
    let isl = out.get(root);
    if (!isl) out.set(root, (isl = { part, box: new THREE.Box3(), points: [], area: 0 }));
    const [a, b, c] = t.map((id) => where[id]);
    isl.area += new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).length() / 2;
    for (const p of [a, b, c]) isl.box.expandByPoint(p);
    // its corners are gathered below; a face's middle and the points along its edges besides, so a bar through a post is found touching it
    isl.points.push(new THREE.Vector3().add(a).add(b).add(c).divideScalar(3));
    for (const [p, q] of [[a, b], [b, c], [c, a]]) for (const k of [0.25, 0.5, 0.75]) isl.points.push(new THREE.Vector3().lerpVectors(p, q, k));
  }
  for (const [id, v] of where.entries()) out.get(find(id))?.points.push(v);
  return [...out.values()];
}

/** Whether two islands touch: a corner of one within `gap` of the other's box, either way. */
function touch(a: Island, b: Island, gap: number): boolean {
  const [wa, wb] = [a.box.clone().expandByScalar(gap), b.box.clone().expandByScalar(gap)];
  if (!wa.intersectsBox(b.box)) return false;
  return a.points.some((p) => wb.containsPoint(p)) || b.points.some((p) => wa.containsPoint(p));
}

/** Whether any of these colours is less than none (2026-12-23): the picture is kept in floats, so such a one takes away the light of what glows before it. */
export function lessThanNone(color: { readonly array: ArrayLike<number> }): boolean {
  for (let i = 0; i < color.array.length; i++) if (color.array[i]! < 0) return true;
  return false;
}

/** What is structurally wrong with a thing built of `parts`, standing on y = 0 in its own frame. */
export function auditStructure(parts: readonly StructPart[], { loose = LOOSE, gap = 0.06, plain = PLAIN, floor = 0, wall = false }: StructOptions = {}): StructFinding[] {
  const found: StructFinding[] = [];
  const say = (kind: StructFinding['kind'], what: string): void => void found.push({ kind, what });
  const all: Island[] = [];
  for (const [n, part] of parts.entries()) {
    const g = part.geo;
    const pos = g.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!pos || pos.count === 0) {
      say('attr', `${part.tag}: no points`);
      continue;
    }
    for (const name of ['normal', 'uv', 'color']) if (!g.getAttribute(name)) say('attr', `${part.tag}: no ${name}`);
    for (const name of ['position', 'normal', 'uv', 'color']) {
      const a = g.getAttribute(name);
      if (a && !Array.prototype.every.call(a.array, Number.isFinite)) say('nan', `${part.tag}: ${name} not a number`);
      if (a && name === 'color' && lessThanNone(a)) say('nan', `${part.tag}: a colour less than none`);
    }
    const [normal, uv] = [g.getAttribute('normal') as THREE.BufferAttribute | undefined, g.getAttribute('uv') as THREE.BufferAttribute | undefined];
    const index = g.getIndex();
    const count = index ? index.count : pos.count;
    const at = (i: number): number => (index ? index.getX(i) : i);
    let [flat, back, faces, smear] = [0, 0, 0, 0];
    const dens: number[] = [];
    for (let i = 0; i + 2 < count; i += 3) {
      const [ia, ib, ic] = [at(i), at(i + 1), at(i + 2)];
      const [a, b, c] = [ia, ib, ic].map((k) => new THREE.Vector3().fromBufferAttribute(pos, k));
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const area = n.length() / 2;
      faces++;
      if (area < 1e-8) {
        flat++;
        continue;
      }
      if (normal) {
        const m = new THREE.Vector3();
        for (const k of [ia, ib, ic]) m.add(new THREE.Vector3().fromBufferAttribute(normal, k));
        if (!loose.has(part.mat) && (floor === 'own' || Math.max(a.y, b.y, c.y) > floor + 0.02) && m.lengthSq() > 1e-6 && m.normalize().dot(n.normalize()) < -0.3) back++; // (a leaf card is lit from both sides by normals of its own)
      }
      if (uv && !plain.has(part.mat) && area > 0.04) {
        const [ua, ub, uc] = [ia, ib, ic].map((k) => new THREE.Vector2().fromBufferAttribute(uv, k));
        const uvArea = Math.abs((ub.x - ua.x) * (uc.y - ua.y) - (uc.x - ua.x) * (ub.y - ua.y)) / 2;
        if (uvArea < 1e-9) smear += area;
        else dens.push(Math.sqrt(uvArea / area)); // tiles a metre
      }
    }
    if (flat > Math.max(8, faces * 0.2)) say('flat', `${part.tag}: ${flat} of ${faces} faces have no area`);
    if (back > Math.max(2, faces * 0.02)) say('back', `${part.tag}: ${back} of ${faces} faces are shaded from behind`);
    if (smear > 0.5) say('smear', `${part.tag}: ${smear.toFixed(1)} m2 drawn from one spot of its texture`);
    if (dens.length > 8) {
      dens.sort((x, y) => x - y);
      const mid = dens[dens.length >> 1];
      const coarse = dens.filter((d) => d < mid / 6).length;
      if (coarse > Math.max(3, dens.length * 0.04)) say('stretch', `${part.tag}: ${coarse} of ${dens.length} faces draw the texture six times coarser than the rest (${dens[0].toFixed(3)} against ${mid.toFixed(3)} tiles a metre)`);
    }
    if (!loose.has(part.mat)) all.push(...islands(g, n));
  }
  // What stands: an island on the ground, or touching one that stands.
  const ground = floor === 'own' ? Math.min(...all.map((i) => i.box.min.y), Infinity) : floor;
  const stands = all.map((i) => i.box.min.y <= ground + gap || (wall && i.box.min.z <= gap));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [i, a] of all.entries()) {
      if (stands[i]) continue;
      if (all.some((b, j) => stands[j] && touch(a, b, gap))) stands[i] = grew = true;
    }
  }
  const air = new Map<string, { n: number; area: number; low: number }>();
  for (const [i, isl] of all.entries()) {
    const tag = parts[isl.part].tag;
    if (floor !== 'own' && isl.box.max.y < floor - 0.05 && isl.area > 0.02) say('buried', `${tag}: a part of ${isl.area.toFixed(2)} m2 lies wholly under the ground (top at ${isl.box.max.y.toFixed(2)})`);
    if (stands[i] || isl.area < 0.004) continue;
    const e = air.get(tag) ?? { n: 0, area: 0, low: Infinity };
    air.set(tag, { n: e.n + 1, area: e.area + isl.area, low: Math.min(e.low, isl.box.min.y) });
  }
  for (const [tag, e] of air) say('air', `${tag}: ${e.n} part(s), ${e.area.toFixed(2)} m2, hang in the air (lowest at ${e.low.toFixed(2)} m)`);
  return found;
}
