/**
 * Two surfaces in one plane (2026-12-22; a recording showed a secret doorway's frame and the feet of the library's bookcases flickering).
 * Where two faces lie in the same plane, face the same way and overlap, the depth buffer cannot say which is nearer: which one is drawn
 * changes with every step of the view, in streaks. The ray audits (rayAudit.ts) look from a few places and know nothing of the furniture or
 * the hidden passages; this one takes every face of a dungeon as it is drawn, those included, and compares all that share a plane. Of the
 * pairs it finds only those are kept that an eye standing in the dungeon can see (`eyes`), by a ray from the place to the eye.
 */
import * as THREE from 'three';
import { getRegion, type RegionDef } from '../src/data/regions';
import { doorKit } from '../src/render/passageShapes';
import { housePieces } from '../src/render/houseMesh';
import { regionStone } from '../src/render/propMeshes';
import { settleOnLand } from '../src/render/propSettle';
import { propPieces } from '../src/render/propShapes';
import { dungeonPieces } from '../src/render/siteMeshes';
import { cryptOf, isCrypts } from '../src/render/yaddithGho/crypt';
import { WORLD } from '../src/data/tuning';
import { chunkContent } from '../src/world/chunks';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { propDrop } from '../src/world/propDrop';
import type { Prop } from '../src/world/props';
import { surface } from '../src/world/terrain';

/** A run of triangles of one thing: nine numbers a triangle for its corners, three for its colour (and, where a probe has marked every geometry as it is made with an `aOrigin`, that). */
export interface Soup { tag: string; tex: string; p: Float64Array; c: Float32Array; o?: Float32Array; onTop?: boolean } // (`onTop`: it stands on a wall's top, render/ruinWay.ts)

/** A geometry's triangles, moved by `m`. */
export function soup(tag: string, tex: string, geo: THREE.BufferGeometry, m?: THREE.Matrix4): Soup {
  const [pos, idx, col] = [geo.getAttribute('position'), geo.getIndex(), geo.getAttribute('color')];
  const n = Math.floor((idx ? idx.count : pos.count) / 3);
  const [p, c] = [new Float64Array(n * 9), new Float32Array(n * 3)];
  const mark = geo.getAttribute('aOrigin');
  const o = mark && new Float32Array(n);
  const v = new THREE.Vector3();
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const i = idx ? idx.getX(t * 3 + k) : t * 3 + k;
    if (o) o[t] = mark.getX(i);
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    if (m) v.applyMatrix4(m);
    p.set([v.x, v.y, v.z], t * 9 + k * 3);
    for (let a = 0; a < 3; a++) c[t * 3 + a] += (col ? col.getComponent(i, a) : 1) / 3;
  }
  return { tag, tex, p, c, ...(o && { o }) };
}

/** Everything a dungeon is drawn as: its shell and dressing, its furniture where it is drawn, and its hidden doorways' frames. */
export function dungeonSoup(d: Dungeon): Soup[] {
  const out: Soup[] = [];
  const gen = dungeonPieces(d, []);
  let r = gen.next();
  while (!r.done) r = gen.next();
  for (const [tex, geos] of r.value) for (const g of geos) {
    const k = g.userData.part as number | undefined;
    out.push({ ...soup(k === undefined ? 'dress' : d.parts[k]!.look, tex, g), ...(g.userData.onTop && { onTop: true }) });
  }
  const region = getRegion(d.layout.region)!;
  const stone = regionStone(region);
  const crypt = cryptOf(d.layout);
  for (const p of d.decor) {
    if (crypt && isCrypts(crypt, p)) continue; // (as siteMeshes.ts: Ghatanothoa's crypt draws its people of stone and its trap-door itself, render/yaddithGho/hall.ts)
    for (const piece of propPieces(p, stone, region.id)) {
      if (piece.geo) out.push(soup(`decor:${p.set?.id ?? p.kind}`, piece.mat, piece.geo.clone().rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z)));
    }
  }
  for (const q of worldLayout().pieces) {
    if (!q.door || q.door.style || !d.layout.rooms.some((R) => Math.abs(q.x - R.x) <= R.half + 1 && Math.abs(q.z - R.z) <= R.half + 1)) continue;
    const m = new THREE.Matrix4().makeRotationY(q.door.alongX ? 0 : Math.PI / 2).setPosition(q.x, q.door.y, q.z);
    out.push(soup('passage:frame', 'stone(passage)', doorKit(q).stone, m));
  }
  return out;
}

/** Everything that stands on the land within `r` of (x, z), as it is drawn (render/propMeshes.ts): houses, trees' wood, walls, a court's pieces. What is a card with a leaf cut out of it is left out: they cross each other by design. */
export function landSoup(x: number, z: number, r: number): Soup[] {
  const out: Soup[] = [];
  const span = (v: number): number[] => { const [a, b] = [Math.floor((v - r) / WORLD.chunk), Math.floor((v + r) / WORLD.chunk)]; return Array.from({ length: b - a + 1 }, (_, i) => a + i); };
  const about: { props: readonly Prop[]; region: RegionDef | null | undefined }[] = span(x).flatMap((cx) => span(z).map((cz) => chunkContent(cx, cz)));
  for (const c of worldLayout().arenas) if (Math.hypot(c.x - x, c.z - z) < r + 90) about.push({ props: c.decor, region: getRegion(c.region) }); // (a horror's court is drawn with its arena, not with the chunk)
  for (const { props, region } of about) {
    if (!region) continue;
    const stone = regionStone(region);
    for (const p of props) {
      if (Math.hypot(p.x - x, p.z - z) > r + Math.max(p.w, p.d)) continue;
      const pieces = p.kind === 'house' ? housePieces(p, stone, region.id) : propPieces(p, stone, region.id);
      const put = pieces.map((q) => q.geo?.clone().rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z));
      settleOnLand(put, p, surface);
      put.forEach((geo, i) => { if (geo && !/foliage|leaf/.test(pieces[i]!.mat)) out.push(soup(`${p.kind}:${p.set?.id ?? p.form ?? p.style ?? ''}`, pieces[i]!.mat + (p.laid ? '+' : ''), geo)); });
    }
  }
  return out;
}

/** Where an eye may be on the land within `r` of (x, z): every four metres, out of what stands there. */
export function landEyes(x: number, z: number, r: number, heights = [1.5, 3]): Eye[] {
  const out: Eye[] = [];
  const [cx, cz] = [Math.floor(x / WORLD.chunk), Math.floor(z / WORLD.chunk)];
  const solid: Prop[] = [];
  const stands = (p: Prop): boolean => /^(house|wall|ruin|tower|cone|cube|spire|steeple|monolith|pillar)$/.test(p.kind) || (p.kind === 'set' && !p.set?.walk);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) solid.push(...chunkContent(cx + i, cz + j).props.filter(stands));
  for (const q of worldLayout().arenas) if (Math.hypot(q.x - x, q.z - z) < r + 90) solid.push(...q.decor.filter(stands));
  for (let a = -r; a <= r; a += 4) for (let b = -r; b <= r; b += 4) {
    if (Math.hypot(a, b) > r) continue;
    const [ex, ez] = [x + a, z + b];
    const g = surface(ex, ez);
    const inside = (h: number): boolean => solid.some((p) => {
      const [dx, dz, s, c] = [ex - p.x, ez - p.z, Math.sin(p.yaw), Math.cos(p.yaw)];
      const [lx, lz] = [dx * c - dz * s, dx * s + dz * c];
      return Math.abs(lx) < p.w + 0.2 && Math.abs(lz) < (p.d || p.w) + 0.2 && g + h > p.y - 0.2 && g + h < p.y + p.h + 0.2;
    });
    for (const h of heights) if (!inside(h)) out.push([ex, g + h, ez]);
  }
  return out;
}

/** Whether a group's depth is brought forward (render/siteMaterials.ts, propMeshes.ts): it wins a tie with what is not. */
const laid = (tex: string): boolean => tex.includes('+') || tex === 'trim' || tex === 'dressing' || tex === 'pane' || tex === 'door';

/** Whether a material is blended over what stands behind it and leaves no depth (propMeshes.ts: `opacity`): two such never fight, the later drawn lies over the earlier. */
const clear = (tex: string): boolean => tex === 'glass' || tex === 'glassware' || tex === 'liquid';

export type Eye = readonly [number, number, number];

/** Where a player's eye and camera may be in a dungeon: a grid of standing places in each room, at two heights. */
export function eyes(d: Dungeon, heights = [1.5, 3]): Eye[] {
  const out: Eye[] = [];
  const solid = (x: number, y: number, z: number): boolean => d.parts.some((q) => q.solid && (q.shape === 'box' ? x > q.min.x - 0.3 && x < q.max.x + 0.3 && y > q.min.y - 0.2 && y < q.max.y + 0.2 && z > q.min.z - 0.3 && z < q.max.z + 0.3 : Math.hypot(x - q.x, z - q.z) < q.radius + 0.3 && y > q.y0 && y < q.y1));
  for (const r of d.layout.rooms) {
    const n = Math.max(3, Math.round(r.half / 3));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const [x, z] = [r.x + ((i + 0.5) / n - 0.5) * 2 * (r.half - 1), r.z + ((j + 0.5) / n - 0.5) * 2 * (r.half - 1)];
      let top = -Infinity;
      for (const q of d.parts) if (q.shape === 'box' && (q.look === 'floor' || q.look === 'step' || q.look === 'deck') && x >= q.min.x && x <= q.max.x && z >= q.min.z && z <= q.max.z) top = Math.max(top, q.max.y);
      if (top === -Infinity) continue;
      for (const h of heights) if (!solid(x, top + h, z)) out.push([x, top + h, z]);
    }
  }
  return out;
}

export interface Fight { key: string; area: number; seen: number; at: string; by: Map<string, { area: number; at: string }> }

const CELL = 1;

/** The triangles in a grid, asked whether a segment meets any of them. */
class Blocks {
  private readonly cells = new Map<number, number[]>();
  constructor(private readonly p: Float64Array) {
    for (let t = 0; t < p.length / 9; t++) {
      const o = t * 9;
      const lo = [0, 1, 2].map((a) => Math.floor(Math.min(p[o + a]!, p[o + 3 + a]!, p[o + 6 + a]!) / CELL));
      const hi = [0, 1, 2].map((a) => Math.floor(Math.max(p[o + a]!, p[o + 3 + a]!, p[o + 6 + a]!) / CELL));
      for (let i = lo[0]!; i <= hi[0]!; i++) for (let j = lo[1]!; j <= hi[1]!; j++) for (let k = lo[2]!; k <= hi[2]!; k++) {
        const key = Blocks.key(i, j, k);
        const l = this.cells.get(key);
        if (l) l.push(t);
        else this.cells.set(key, [t]);
      }
    }
  }
  private static key(i: number, j: number, k: number): number { return (i + 4000) * 67108864 + (j + 500) * 8192 + (k + 1000); }

  /** Whether anything stands between `a` and `b`. */
  between(a: Eye, b: Eye): boolean {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const len = Math.hypot(...d);
    const v = [d[0] / len, d[1] / len, d[2] / len] as const;
    const c = [Math.floor(a[0] / CELL), Math.floor(a[1] / CELL), Math.floor(a[2] / CELL)];
    const step = v.map((x) => Math.sign(x));
    const next = [0, 1, 2].map((k) => (step[k] === 0 ? Infinity : (((step[k]! > 0 ? c[k]! + 1 : c[k]!) * CELL - a[k]!) / v[k]!)));
    const delta = [0, 1, 2].map((k) => (step[k] === 0 ? Infinity : Math.abs(CELL / v[k]!)));
    for (let t = 0; t < len;) {
      for (const f of this.cells.get(Blocks.key(c[0]!, c[1]!, c[2]!)) ?? []) {
        const h = this.hit(f, a, v);
        if (h > 1e-3 && h < len - 1e-3) return true;
      }
      const k = next[0]! < next[1]! ? (next[0]! < next[2]! ? 0 : 2) : next[1]! < next[2]! ? 1 : 2;
      t = next[k]!;
      next[k]! += delta[k]!;
      c[k]! += step[k]!;
    }
    return false;
  }

  private hit(t: number, o: Eye, v: readonly [number, number, number]): number {
    const [p, i] = [this.p, t * 9];
    const [ax, ay, az] = [p[i]!, p[i + 1]!, p[i + 2]!];
    const [e1x, e1y, e1z] = [p[i + 3]! - ax, p[i + 4]! - ay, p[i + 5]! - az];
    const [e2x, e2y, e2z] = [p[i + 6]! - ax, p[i + 7]! - ay, p[i + 8]! - az];
    const [px, py, pz] = [v[1] * e2z - v[2] * e2y, v[2] * e2x - v[0] * e2z, v[0] * e2y - v[1] * e2x];
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) return -1;
    const [sx, sy, sz] = [o[0] - ax, o[1] - ay, o[2] - az];
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) return -1;
    const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x];
    const w = (v[0] * qx + v[1] * qy + v[2] * qz) / det;
    if (w < 0 || u + w > 1) return -1;
    return (e2x * qx + e2y * qy + e2z * qz) / det;
  }
}

type P2 = [number, number];
const area2 = (p: readonly P2[]): number => p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0) / 2;

/** What two triangles of one plane share: its area and its middle. */
function shared(a: P2[], b: P2[]): { area: number; c: P2 } | null {
  let poly = a;
  const q = area2(b) < 0 ? [...b].reverse() : b;
  for (let i = 0; i < 3 && poly.length; i++) {
    const [[ax, ay], [bx, by]] = [q[i]!, q[(i + 1) % 3]!];
    const side = (p: P2): number => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
    const out: P2[] = [];
    poly.forEach((s, k) => {
      const e = poly[(k + 1) % poly.length]!;
      const [x, y] = [side(s), side(e)];
      if (x >= 0) out.push(s);
      if (x >= 0 !== y >= 0) out.push([s[0] + ((e[0] - s[0]) * x) / (x - y), s[1] + ((e[1] - s[1]) * x) / (x - y)]);
    });
    poly = out;
  }
  if (poly.length < 3) return null;
  return { area: Math.abs(area2(poly)), c: [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length] };
}

/** Which of the six ways a face mostly looks. */
const facingOf = (x: number, y: number, z: number): number => {
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  return ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
};

/**
 * The faces of `all` that share a plane with another of another look and are seen from one of `from`. `apart`: how near (in metres) two
 * planes are the same to the depth buffer. `name`: where a place is, for the finding. Two are compared where they stand, the lesser's
 * points against the greater's plane: a distance from the world's origin, two kilometres off, says nothing of a face four centimetres wide.
 */
export function planeFights(all: readonly Soup[], from: readonly Eye[], { apart = 0.004, least = 0.004, reach = 24, under = (_x: number, _y: number, _z: number): boolean => false, name = (x: number, y: number, z: number): string => `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}` } = {}): Fight[] {
  const total = all.reduce((n, s) => n + s.p.length / 9, 0);
  const [P, C, of, O] = [new Float64Array(total * 9), new Float32Array(total * 3), new Int32Array(total), new Float32Array(total)];
  let w = 0;
  all.forEach((s, i) => { P.set(s.p, w * 9); C.set(s.c, w * 3); if (s.o) O.set(s.o, w); of.fill(i, w, (w += s.p.length / 9)); });
  const [N, A] = [new Float64Array(total * 3), new Float64Array(total)];
  const cells = new Map<string, number[]>();
  const lo = (t: number, k: number): number => Math.min(P[t * 9 + k]!, P[t * 9 + 3 + k]!, P[t * 9 + 6 + k]!);
  const hi = (t: number, k: number): number => Math.max(P[t * 9 + k]!, P[t * 9 + 3 + k]!, P[t * 9 + 6 + k]!);
  for (let t = 0; t < total; t++) {
    const o = t * 9;
    const [ax, ay, az] = [P[o]!, P[o + 1]!, P[o + 2]!];
    const [e1x, e1y, e1z, e2x, e2y, e2z] = [P[o + 3]! - ax, P[o + 4]! - ay, P[o + 5]! - az, P[o + 6]! - ax, P[o + 7]! - ay, P[o + 8]! - az];
    const n = [e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x];
    const l = Math.hypot(...n);
    if (l / 2 < least / 10) continue;
    A[t] = l / 2;
    N.set(n.map((v) => v / l), t * 3);
    const f = facingOf(N[t * 3]!, N[t * 3 + 1]!, N[t * 3 + 2]!);
    const [c0, c1] = [[0, 1, 2].map((k) => Math.floor(lo(t, k) - apart)), [0, 1, 2].map((k) => Math.floor(hi(t, k) + apart))];
    for (let x = c0[0]!; x <= c1[0]!; x++) for (let y = c0[1]!; y <= c1[1]!; y++) for (let z = c0[2]!; z <= c1[2]!; z++) {
      const key = `${f},${x},${y},${z}`;
      const list = cells.get(key);
      if (list) list.push(t);
      else cells.set(key, [t]);
    }
  }
  const blocks = new Blocks(P);
  const eyeCells = new Map<string, Eye[]>();
  for (const e of from) { const k = `${Math.floor(e[0] / reach)},${Math.floor(e[2] / reach)}`; (eyeCells.get(k) ?? eyeCells.set(k, []).get(k)!).push(e); }
  const found = new Map<string, Fight & { tried: number }>();
  const alike = (a: number, b: number): boolean => {
    if (all[of[a]!]!.tex !== all[of[b]!]!.tex) return false;
    for (let k = 0; k < 3; k++) if (Math.abs(C[a * 3 + k]! - C[b * 3 + k]!) / Math.max(C[a * 3 + k]!, C[b * 3 + k]!, 0.02) >= 0.06) return false;
    return true;
  };
  for (const [key, list] of cells) {
    const cell = key.split(',').slice(1).map(Number);
    const box = list.map((t) => [lo(t, 0), lo(t, 1), lo(t, 2), hi(t, 0), hi(t, 1), hi(t, 2)] as const);
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
      const [p, q] = [box[x]!, box[y]!];
      if (p[0] > q[3] + apart || q[0] > p[3] + apart || p[1] > q[4] + apart || q[1] > p[4] + apart || p[2] > q[5] + apart || q[2] > p[5] + apart) continue;
      if ([0, 1, 2].some((k) => Math.floor(Math.max(p[k]!, q[k]!) - apart) !== cell[k])) continue; // (a pair is met in every cell both lie in: taken in the first)
      const [a, b] = A[list[x]!]! >= A[list[y]!]! ? [list[x]!, list[y]!] : [list[y]!, list[x]!]; // the greater, the lesser
      const n = [N[a * 3]!, N[a * 3 + 1]!, N[a * 3 + 2]!];
      if (n[0]! * N[b * 3]! + n[1]! * N[b * 3 + 1]! + n[2]! * N[b * 3 + 2]! < 0.999) continue;
      const o = [P[a * 9]!, P[a * 9 + 1]!, P[a * 9 + 2]!];
      let off = 0;
      for (const k of [0, 3, 6]) off = Math.max(off, Math.abs((P[b * 9 + k]! - o[0]!) * n[0]! + (P[b * 9 + k + 1]! - o[1]!) * n[1]! + (P[b * 9 + k + 2]! - o[2]!) * n[2]!));
      if (off > apart || laid(all[of[a]!]!.tex) !== laid(all[of[b]!]!.tex) || (clear(all[of[a]!]!.tex) && clear(all[of[b]!]!.tex)) || alike(a, b)) continue;
      const u0 = Math.abs(n[1]!) < 0.9 ? [n[2]!, 0, -n[0]!] : [1, 0, 0];
      const along = u0[0]! * n[0]! + u0[1]! * n[1]! + u0[2]! * n[2]!;
      const u1 = u0.map((v, k) => v - along * n[k]!);
      const ul = Math.hypot(...u1);
      const u = u1.map((v) => v / ul);
      const v = [n[1]! * u[2]! - n[2]! * u[1]!, n[2]! * u[0]! - n[0]! * u[2]!, n[0]! * u[1]! - n[1]! * u[0]!];
      const flat = (t: number): P2[] => [0, 3, 6].map((k) => {
        const d = [P[t * 9 + k]! - o[0]!, P[t * 9 + k + 1]! - o[1]!, P[t * 9 + k + 2]! - o[2]!];
        return [d[0]! * u[0]! + d[1]! * u[1]! + d[2]! * u[2]!, d[0]! * v[0]! + d[1]! * v[1]! + d[2]! * v[2]!];
      });
      const both = shared(flat(a), flat(b));
      if (!both || both.area < least) continue;
      const at = [0, 1, 2].map((k) => o[k]! + u[k]! * both.c[0] + v[k]! * both.c[1] + n[k]! * (apart + 0.003)) as unknown as Eye;
      if (under(...at)) continue; // (in the ground)
      const kind = `${name(...at).split(' ')[0]}: ${[a, b].map((t) => `${all[of[t]!]!.tag}/${all[of[t]!]!.tex}`).sort().join(' ~ ')}`;
      const rec = found.get(kind) ?? found.set(kind, { key: kind, area: 0, seen: 0, at: '', tried: 0, by: new Map() }).get(kind)!;
      if (rec.tried > 300 && !rec.seen) continue; // (a kind never seen in three hundred tries is behind something)
      rec.tried++;
      const watched = (): boolean => {
        for (let ex = -1; ex <= 1; ex++) for (let ez = -1; ez <= 1; ez++) for (const eye of eyeCells.get(`${Math.floor(at[0] / reach) + ex},${Math.floor(at[2] / reach) + ez}`) ?? []) {
          const [rx, ry, rz] = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]];
          const far = Math.hypot(rx, ry, rz);
          if (far > reach || (rx * n[0]! + ry * n[1]! + rz * n[2]!) / far < 0.03) continue;
          if (!blocks.between(at, eye)) return true;
        }
        return false;
      };
      if (!watched()) continue;
      rec.area += both.area;
      rec.seen++;
      const where = `${name(...at)} facing ${n.map((k) => k.toFixed(1)).join('/')}`;
      if (!rec.at) rec.at = where;
      const pair = [O[a]!, O[b]!].sort((i, j) => i - j).join('~');
      const by = rec.by.get(pair) ?? rec.by.set(pair, { area: 0, at: where }).get(pair)!;
      by.area += both.area;
    }
  }
  return [...found.values()].filter((f) => f.seen).sort((a, b) => b.area - a.area);
}

/** The same for a dungeon, each finding named by its room. */
export function dungeonFights(d: Dungeon, opts: { apart?: number; least?: number } = {}): Fight[] {
  const name = (x: number, y: number, z: number): string => {
    const r = d.layout.rooms.find((R) => Math.abs(x - R.x) <= R.half && Math.abs(z - R.z) <= R.half);
    return `${d.layout.def.id}/${r?.def.id ?? '-'} ${(x - (r?.x ?? 0)).toFixed(2)},${(y - (r?.level ?? 0)).toFixed(2)},${(z - (r?.z ?? 0)).toFixed(2)}`;
  };
  return planeFights(dungeonSoup(d), eyes(d), { ...opts, name });
}

