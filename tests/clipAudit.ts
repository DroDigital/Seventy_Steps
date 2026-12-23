/**
 * What stands in what (2026-12-22; reported: "windows are clipping into furniture and doorway"). Everything a dungeon is drawn as is taken
 * apart into the bits that hold together, each with what laid it (a piece of the room's set, the kit's own furniture, the room's builder,
 * a torch, the roof's dressing, the walls), and every two bits of different layers that pass through one another are found: where the
 * faces of one cross the faces of the other over more than a finger's breadth each way; and what stands before a window or a picture, which
 * hang to be seen. A jar sunk a little in its shelf, a case with its foot on the floor or its back in the wall's panelling and a beam let into
 * a wall are as they should be, and are not told of.
 */
import * as THREE from 'three';
import { getRegion } from '../src/data/regions';
import { regionStone } from '../src/render/propMeshes';
import { propPieces } from '../src/render/propShapes';
import { dungeonPieces } from '../src/render/siteMeshes';
import type { Dungeon } from '../src/world/placements';
import { propDrop } from '../src/world/propDrop';
import { bitsOf, boxOf, type Box6 } from './airAudit';
import { soup, type Soup } from './planeAudit';

/** A bit of what is drawn: who laid it, and (where a probe has marked every geometry as it is made) the mark of who made it. */
export interface Laid { by: string; thing: string; tex: string; of: Soup; tris: number[]; box: Box6; mark: number }

/** A dungeon as its bits, each with what laid it. */
export function laidBits(d: Dungeon): Laid[] {
  const out: Laid[] = [];
  const add = (by: string, thing: string, s: Soup): void => { for (const tris of bitsOf(s)) out.push({ by, thing, tex: s.tex, of: s, tris, box: boxOf(s.p, tris), mark: s.o ? s.o[tris[0]!]! : 0 }); };
  const gen = dungeonPieces(d, []);
  let r = gen.next();
  while (!r.done) r = gen.next();
  for (const [tex, geos] of r.value) for (const g of geos) {
    const k = g.userData.part as number | undefined;
    const by = (g.userData.by as string | undefined) ?? (k === undefined ? 'shell' : d.parts[k]!.look);
    add(by, by, soup(by, tex, g));
  }
  const region = getRegion(d.layout.region)!;
  const stone = regionStone(region);
  d.decor.forEach((p, i) => { for (const piece of propPieces(p, stone, region.id)) if (piece.geo) add('set', `${p.set?.id ?? p.kind}#${i}`, soup('set', piece.mat, piece.geo.clone().rotateY(p.yaw).translate(p.x, p.y - propDrop(p), p.z))); });
  return out;
}

const [A, B, C, D, E, O, AB, AC, AO, DIR, N] = Array.from({ length: 11 }, () => new THREE.Vector3());

/** Where the edge from D to E crosses the triangle A, B, C, or null. */
function crossing(): THREE.Vector3 | null {
  AB.subVectors(B, A); AC.subVectors(C, A); DIR.subVectors(E, D);
  N.crossVectors(DIR, AC);
  const det = AB.dot(N);
  if (Math.abs(det) < 1e-12) return null;
  AO.subVectors(D, A);
  const u = AO.dot(N) / det;
  if (u < 0 || u > 1) return null;
  O.crossVectors(AO, AB);
  const v = DIR.dot(O) / det;
  if (v < 0 || u + v > 1) return null;
  const t = AC.dot(O) / det;
  return t < 0 || t > 1 ? null : new THREE.Vector3().copy(D).addScaledVector(DIR, t);
}

/** Where the faces of two bits cross: the box about every place an edge of one passes through a face of the other, or null. */
export function crossed(a: Laid, b: Laid, least: number): Box6 | null {
  const lo = [0, 1, 2].map((k) => Math.max(a.box[k]!, b.box[k]!));
  const hi = [3, 4, 5].map((k) => Math.min(a.box[k]!, b.box[k]!));
  if (lo.some((v, k) => hi[k]! - v < least)) return null;
  const near = (c: Laid): number[] => c.tris.filter((t) => [0, 1, 2].every((k) => {
    const [p, q, r] = [c.of.p[t * 9 + k]!, c.of.p[t * 9 + 3 + k]!, c.of.p[t * 9 + 6 + k]!];
    return Math.min(p, q, r) <= hi[k]! && Math.max(p, q, r) >= lo[k]!;
  }));
  const [ta, tb] = [near(a), near(b)];
  if (!ta.length || !tb.length) return null;
  const box: Box6 = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  let any = false;
  const p = (c: Laid, t: number, k: number, v: THREE.Vector3): THREE.Vector3 => v.set(c.of.p[t * 9 + k * 3]!, c.of.p[t * 9 + k * 3 + 1]!, c.of.p[t * 9 + k * 3 + 2]!);
  for (const [f, fs, g, gs] of [[a, ta, b, tb], [b, tb, a, ta]] as const) for (const t of fs) {
    p(f, t, 0, A); p(f, t, 1, B); p(f, t, 2, C);
    const span = [0, 1, 2].map((k) => [Math.min(A.getComponent(k), B.getComponent(k), C.getComponent(k)), Math.max(A.getComponent(k), B.getComponent(k), C.getComponent(k))]);
    for (const s of gs) for (let e = 0; e < 3; e++) {
      p(g, s, e, D); p(g, s, (e + 1) % 3, E);
      if (span.some(([l, h], k) => Math.max(D.getComponent(k), E.getComponent(k)) < l! || Math.min(D.getComponent(k), E.getComponent(k)) > h!)) continue;
      const at = crossing();
      if (!at) continue;
      any = true;
      for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k]!, at.getComponent(k)); box[k + 3] = Math.max(box[k + 3]!, at.getComponent(k)); }
    }
  }
  return any ? box : null;
}

/** What dresses a wall lies within this of its face (its own relief stands 18 cm out at most; a case's back 19.5). */
const DRESS = 0.2;
/** What hangs on a wall to be seen, a window or a picture: its foot over a man's waist and under the roof's timbers, this much of it each way at least, and no wider than a run of panelling. */
const HUNG = { foot: 0.95, head: 4.6, least: 0.16, most: 4.2 } as const;
/** Who hangs such things: the room's own builder and a boss hall's lore. The walls' relief and the roof's dressing are what they hang on and under: in the way only where they stand through one. */
const HANGS = new Set(['own', 'lore']); // ('soft' is what the wall is seen behind and before: roomLedger.ts)
const IN_WAY = new Set(['wall', 'roof']);

/** A wall's face as a bit is seen on it: which wall, how far out it reaches and begins, and its extent along it and up. */
interface Seen { wall: number; out: number; back: number; s0: number; s1: number; y0: number; y1: number }

/** The bits as they lie on the dungeon's walls: a bit all within `deep` metres of a wall's face (`corners`: or of two walls', where it turns a corner), by its index. */
function onWalls(d: Dungeon, all: readonly Laid[], deep: number, corners = false): (Seen | null)[] {
  const walls = d.parts.flatMap((p, i) => (p.shape === 'box' && p.look === 'wall' ? [{ p, i }] : []));
  const seen = (box: Box6): Seen | null => {
    let best: Seen | null = null;
    for (const { p, i } of walls) {
      const alongX = p.max.x - p.min.x >= p.max.z - p.min.z;
      const [s0, s1, c0, c1] = alongX ? [box[0], box[3], box[2], box[5]] : [box[2], box[5], box[0], box[3]];
      const [ws0, ws1, wc0, wc1] = alongX ? [p.min.x, p.max.x, p.min.z, p.max.z] : [p.min.z, p.max.z, p.min.x, p.max.x];
      if (s1 < ws0 || s0 > ws1 || box[4] < p.min.y || box[1] > p.max.y) continue;
      const mid = (c0 + c1) / 2;
      const out = mid > (wc0 + wc1) / 2 ? c1 - wc1 : wc0 - c0;
      const near = mid > (wc0 + wc1) / 2 ? c0 - wc1 : wc0 - c1;
      if (out < -0.05 || out > deep || near > deep) continue;
      if (!best || out < best.out) best = { wall: i * 2 + (mid > (wc0 + wc1) / 2 ? 1 : 0), out, back: near, s0, s1, y0: box[1], y1: box[4] };
    }
    return best;
  };
  return all.map((c) => {
    const whole = seen(c.box);
    if (whole || !corners) return whole;
    // (panelling that turns a corner holds together as one bit: it dresses the walls if every face of it does)
    let last: Seen | null = null;
    for (const t of c.tris) if (!(last = seen(boxOf(c.of.p, [t])))) return null;
    return last && { ...last, s0: Math.min(c.box[0], c.box[2]), s1: Math.min(c.box[0], c.box[2]) + c.box[3] - c.box[0] + c.box[5] - c.box[2], y0: c.box[1], y1: c.box[4] };
  });
}

export interface Clip { room: string; a: Laid; b: Laid; box: Box6; at: string; how: 'through' | 'before' }

/**
 * Every two bits of a dungeon that pass through one another and that `asks` cares for, over `least` metres each way they share and `wide` in
 * one of them; and every bit that stands before what hangs on the wall behind it to be seen. A thing set against a wall's dressing (panelling,
 * a dado, a string course) has its back in it, which is how it stands there: not told of.
 */
export function clips(d: Dungeon, asks: (a: Laid, b: Laid) => boolean, { least = 0.015, wide = 0.06 } = {}): Clip[] {
  const all = laidBits(d);
  const [dress, near] = [onWalls(d, all, DRESS, true), onWalls(d, all, 0.6)];
  const level = (c: Laid): number => d.layout.rooms.find((r) => Math.abs((c.box[0] + c.box[3]) / 2 - r.x) <= r.half && Math.abs((c.box[2] + c.box[5]) / 2 - r.z) <= r.half)?.level ?? 0;
  const hung = all.map((c, i) => {
    const f = dress[i];
    if (!f || !HANGS.has(c.by) || f.y0 < level(c) + HUNG.foot || f.y0 > level(c) + HUNG.head) return false;
    const [w, h] = [f.s1 - f.s0, f.y1 - f.y0];
    return Math.min(w, h) >= HUNG.least && w <= HUNG.most;
  });
  const cells = new Map<string, number[]>();
  all.forEach((b, i) => { for (let x = Math.floor(b.box[0]); x <= Math.floor(b.box[3]); x++) for (let y = Math.floor(b.box[1]); y <= Math.floor(b.box[4]); y++) for (let z = Math.floor(b.box[2]); z <= Math.floor(b.box[5]); z++) { const key = `${x},${y},${z}`; (cells.get(key) ?? cells.set(key, []).get(key)!).push(i); } });
  const tried = new Set<number>();
  const out: Clip[] = [];
  const tell = (a: Laid, b: Laid, box: Box6, how: Clip['how']): void => {
    const [x, y, z] = [0, 1, 2].map((k) => (box[k]! + box[k + 3]!) / 2) as [number, number, number];
    const r = d.layout.rooms.find((R) => Math.abs(x - R.x) <= R.half && Math.abs(z - R.z) <= R.half);
    out.push({ room: r?.def.id ?? '-', a, b, box, how, at: `${(x - (r?.x ?? 0)).toFixed(2)},${(y - (r?.level ?? 0)).toFixed(2)},${(z - (r?.z ?? 0)).toFixed(2)}` });
  };
  for (const list of cells.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const [ia, ib] = [list[i]!, list[j]!];
    const [a, b] = [all[ia]!, all[ib]!];
    if (!asks(a, b)) continue;
    const pair = ia * all.length + ib;
    if (tried.has(pair)) continue;
    const met = [0, 1, 2].every((k) => Math.min(a.box[k + 3]!, b.box[k + 3]!) - Math.max(a.box[k]!, b.box[k]!) >= least);
    const [fa, fb] = [near[ia], near[ib]];
    const [h, o, fo] = hung[ia] ? [ia, ib, fb] : [ib, ia, fa]; // (the hung one, and the one before it)
    if (hung[h] && fo && dress[h]!.wall === fo.wall && fo.out > dress[h]!.out && !(IN_WAY.has(all[o]!.by) && fo.back > dress[h]!.out)) {
      const f = dress[h]!;
      const [w, t] = [Math.min(f.s1, fo.s1) - Math.max(f.s0, fo.s0), Math.min(f.y1, fo.y1) - Math.max(f.y0, fo.y0)];
      if (w > 0.05 && t > 0.05 && (all[o]!.by === 'torch' || w * t > 0.05 * (f.s1 - f.s0) * (f.y1 - f.y0))) { // (a torch is small, and always seen)
        tried.add(pair);
        const [p, q] = [all[h]!.box, all[o]!.box];
        tell(a, b, [0, 1, 2, 3, 4, 5].map((k) => (k < 3 ? Math.max(p[k]!, q[k]!) : Math.min(p[k]!, q[k]!))) as Box6, 'before');
        continue;
      }
    }
    if (!met) continue;
    tried.add(pair);
    if ((dress[ia] && !dress[ib] && !hung[ia]) || (dress[ib] && !dress[ia] && !hung[ib])) continue; // set against the wall's dressing
    const box = crossed(a, b, least);
    if (box && Math.max(box[3] - box[0], box[4] - box[1], box[5] - box[2]) >= wide) tell(a, b, box, 'through');
  }
  return out;
}
