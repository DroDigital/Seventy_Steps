/**
 * What hangs in the air (2026-12-22; reported: stones over the doorways, and a ring of black cones in the library). Everything a dungeon is
 * drawn as (planeAudit.ts) is taken apart into the bits that hold together, and each bit is followed from the dungeon's own walls, floors
 * and pillars, and the land outside, outward: a bit is held if it comes within `TOUCH` of one of them, or of a bit that is. What is left hangs on nothing.
 */
import { ruinsOf } from '../src/render/ruinTops';
import type { Dungeon } from '../src/world/placements';
import { surface as land } from '../src/world/terrain';
import { dungeonSoup, landSoup, type Soup } from './planeAudit';

/** How near two things are that touch, metres: a hook and its ring, a stone sunk in its mortar, a sheet pinned to its line. */
const TOUCH = 0.045;

export type Box6 = [number, number, number, number, number, number]; // its least corner, its greatest
interface Bit { of: Soup; tris: number[]; box: Box6; held: boolean }
export interface Afloat { room: string; what: string; box: Box6; at: string; by: number[]; gap?: number } // (`gap`: how far it hangs from what is held, where it was measured; `by`: who made its bits, where a probe has marked every geometry, planeAudit.ts)

export const boxOf = (p: Float64Array, tris: readonly number[]): Box6 => {
  const b: Box6 = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const t of tris) for (let i = 0; i < 9; i++) {
    const v = p[t * 9 + i]!;
    if (v < b[i % 3]!) b[i % 3] = v;
    if (v > b[(i % 3) + 3]!) b[(i % 3) + 3] = v;
  }
  return b;
};

class Sets {
  private readonly up: Int32Array;
  constructor(n: number) { this.up = new Int32Array(n).map((_, i) => i); }
  of(a: number): number {
    while (this.up[a] !== a) a = this.up[a] = this.up[this.up[a]!]!;
    return a;
  }
  join(a: number, b: number): void { this.up[this.of(a)] = this.of(b); }
}

/** A run of triangles as the bits whose corners meet. */
export function bitsOf(s: Soup): number[][] {
  const n = s.p.length / 9;
  const sets = new Sets(n);
  const at = new Map<string, number>();
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const key = [0, 1, 2].map((a) => Math.round(s.p[t * 9 + k * 3 + a]! * 1000)).join();
    const was = at.get(key);
    if (was === undefined) at.set(key, t);
    else sets.join(was, t);
  }
  const by = new Map<number, number[]>();
  for (let t = 0; t < n; t++) (by.get(sets.of(t)) ?? by.set(sets.of(t), []).get(sets.of(t))!).push(t);
  return [...by.values()];
}

/** The square of how far (x, y, z) is from the triangle at `o` of `p`. */
function apart2(x: number, y: number, z: number, p: Float64Array, o: number): number {
  const [ax, ay, az] = [p[o]!, p[o + 1]!, p[o + 2]!];
  const [ux, uy, uz, vx, vy, vz] = [p[o + 3]! - ax, p[o + 4]! - ay, p[o + 5]! - az, p[o + 6]! - ax, p[o + 7]! - ay, p[o + 8]! - az];
  const to = (s: number, t: number): number => (x - ax - ux * s - vx * t) ** 2 + (y - ay - uy * s - vy * t) ** 2 + (z - az - uz * s - vz * t) ** 2;
  const [wx, wy, wz] = [x - ax, y - ay, z - az];
  const [uu, uv, vv, wu, wv] = [ux * ux + uy * uy + uz * uz, ux * vx + uy * vy + uz * vz, vx * vx + vy * vy + vz * vz, wx * ux + wy * uy + wz * uz, wx * vx + wy * vy + wz * vz];
  const den = uu * vv - uv * uv;
  if (den > 1e-12) {
    const [s, t] = [(vv * wu - uv * wv) / den, (uu * wv - uv * wu) / den];
    if (s >= 0 && t >= 0 && s + t <= 1) return to(s, t);
  }
  const clamp = (v: number): number => Math.min(1, Math.max(0, v));
  const e = clamp((wv - wu + uu - uv) / Math.max(uu - 2 * uv + vv, 1e-12)); // along the side from its second corner to its third
  return Math.min(to(clamp(wu / Math.max(uu, 1e-12)), 0), to(0, clamp(wv / Math.max(vv, 1e-12))), to(1 - e, e));
}

/**
 * Whether a triangle comes within TOUCH of one of `others`, faces of `q`: tried every few centimetres of what of it lies near them, halved
 * across its longest side until it is small (a mast eight metres tall is looked at closely where its foot is), those left behind it dropped.
 */
function nears(t: readonly number[], q: Float64Array, others: readonly number[]): boolean {
  const [lo, hi] = [[0, 1, 2].map((k) => Math.min(t[k]!, t[3 + k]!, t[6 + k]!) - TOUCH), [0, 1, 2].map((k) => Math.max(t[k]!, t[3 + k]!, t[6 + k]!) + TOUCH)];
  const [mx, my, mz] = [(t[0]! + t[3]! + t[6]!) / 3, (t[1]! + t[4]! + t[7]!) / 3, (t[2]! + t[5]! + t[8]!) / 3];
  const reach = (TOUCH + Math.sqrt(Math.max(...[0, 3, 6].map((i) => (t[i]! - mx) ** 2 + (t[i + 1]! - my) ** 2 + (t[i + 2]! - mz) ** 2)))) ** 2;
  const by = others.filter((f) => {
    const o = f * 9;
    for (let k = 0; k < 3; k++) if (Math.min(q[o + k]!, q[o + 3 + k]!, q[o + 6 + k]!) > hi[k]! || Math.max(q[o + k]!, q[o + 3 + k]!, q[o + 6 + k]!) < lo[k]!) return false;
    return apart2(mx, my, mz, q, o) <= reach; // (farther from its middle than its corners are and TOUCH more: no point of it is near. A roof's long slopes and the rafters a hand under them were halved to the last centimetre: 2026-12-25)
  });
  if (!by.length) return false;
  const long = [0, 3, 6].map((i) => (t[(i + 3) % 9]! - t[i]!) ** 2 + (t[(i + 4) % 9]! - t[i + 1]!) ** 2 + (t[(i + 5) % 9]! - t[i + 2]!) ** 2);
  const most = Math.max(...long);
  if (most < 0.005) return [0, 3, 6].some((i) => by.some((f) => apart2(t[i]!, t[i + 1]!, t[i + 2]!, q, f * 9) < TOUCH * TOUCH));
  const i = long.indexOf(most) * 3;
  const [a, b, c] = [i, (i + 3) % 9, (i + 6) % 9].map((o) => [t[o]!, t[o + 1]!, t[o + 2]!]) as [number[], number[], number[]];
  const m = a.map((v, k) => (v + b[k]!) / 2);
  return nears([...a, ...m, ...c], q, by) || nears([...m, ...b, ...c], q, by);
}

/** Whether two bits come within TOUCH of one another. */
function touch(a: Bit, b: Bit): boolean {
  const lo = [0, 1, 2].map((k) => Math.max(a.box[k]!, b.box[k]!) - TOUCH);
  const hi = [3, 4, 5].map((k) => Math.min(a.box[k]!, b.box[k]!) + TOUCH);
  const near = (c: Bit): number[] => c.tris.filter((t) => [0, 1, 2].every((k) => {
    const [p, q, r] = [c.of.p[t * 9 + k]!, c.of.p[t * 9 + 3 + k]!, c.of.p[t * 9 + 6 + k]!];
    return Math.min(p, q, r) <= hi[k]! && Math.max(p, q, r) >= lo[k]!;
  }));
  const [ta, tb] = [near(a), near(b)];
  if (!ta.length || !tb.length) return false;
  for (const [p, tris, q, others] of [[a.of.p, ta, b.of.p, tb], [b.of.p, tb, a.of.p, ta]] as const) for (const t of tris) if (nears(Array.from(p.subarray(t * 9, t * 9 + 9)), q, others)) return true;
  return false;
}

/** A dungeon's parts as they are drawn: a ruined wall as the sections of it that still stand (2026-12-22: read at its whole height, a city's carved bands hung over its broken tops and were not found). */
const partsAsDrawn = (d: Dungeon): Dungeon['parts'][number][] => [
  ...d.parts.filter((p) => p.shape !== 'box' || p.finish !== 'ruin'),
  ...ruinsOf(d.layout, d.parts).flatMap(({ part: p, alongX, sections }) => sections.map(({ s0, s1, top }) => ({
    ...p, min: { ...p.min, ...(alongX ? { x: s0 } : { z: s0 }) }, max: { ...p.max, y: top, ...(alongX ? { x: s1 } : { z: s1 }) },
  }))),
];

/** What lies along a ruined wall's face and runs on over where the wall has fallen: `over`, metres of it with no wall behind. */
export function overRuins(d: Dungeon): { room: string; what: string; at: string; over: number; mark: number }[] {
  const out: ReturnType<typeof overRuins> = [];
  const walls = ruinsOf(d.layout, d.parts);
  if (!walls.length) return out;
  for (const of of dungeonSoup(d)) {
    if (of.onTop || !(/^(dress|decor)/.test(of.tag) || (of.tag === 'wall' && of.tex.includes('+')))) continue;
    for (const tris of bitsOf(of)) {
      const b = boxOf(of.p, tris);
      let least: { over: number; room: number } | null = null; // (by the wall that backs it best: two meet at a corner)
      for (const { part: p, alongX, sections } of walls) {
        const [thin, long] = alongX ? [2, 0] : [0, 2];
        const [lo, hi] = alongX ? [p.min.z, p.max.z] : [p.min.x, p.max.x];
        const [front, back] = (b[thin]! + b[thin + 3]!) / 2 > (lo + hi) / 2 ? [b[thin + 3]! - hi, b[thin]! - hi] : [lo - b[thin]!, lo - b[thin + 3]!];
        if (back > 0.06 || back < -0.3 || front > 0.45 || front < 0 || b[long + 3]! < sections[0]!.s0 || b[long]! > sections[sections.length - 1]!.s1 || b[1] < p.min.y + 1 || b[4] > p.max.y + 0.3) continue;
        const need = b[1] + 0.35 * (b[4] - b[1]); // (what rises a little out of a wall's broken top stands on it)
        const over = sections.reduce((s, q) => s + (q.top < need ? Math.max(0, Math.min(b[long + 3]!, q.s1) - Math.max(b[long]!, q.s0)) : 0), 0);
        if (!least || over < least.over) least = { over, room: p.room };
      }
      if (!least || least.over < 0.12) continue;
      const [x, y, z] = [0, 1, 2].map((k) => (b[k]! + b[k + 3]!) / 2) as [number, number, number];
      const r = d.layout.rooms[least.room]!;
      out.push({ room: r.def.id, what: `${of.tag}/${of.tex}`, over: least.over, at: `${(x - r.x).toFixed(1)},${(y - r.level).toFixed(2)},${(z - r.z).toFixed(1)}`, mark: of.o ? of.o[tris[0]!]! : 0 });
    }
  }
  return out;
}

/** Of bits that are held or not, the things (the bits that hold to one another) that hold to nothing held. */
function hanging(all: readonly Bit[]): Bit[][] {
  const E = TOUCH;
  const loose = all.flatMap((b, i) => (b.held ? [] : [i]));
  const sets = new Sets(all.length + 1);
  const HELD = all.length;
  all.forEach((b, i) => { if (b.held) sets.join(i, HELD); });
  const cellsOf = (b: Box6, f: (k: string) => void): void => { for (let i = Math.floor(b[0] - E); i <= Math.floor(b[3] + E); i++) for (let j = Math.floor(b[1] - E); j <= Math.floor(b[4] + E); j++) for (let k = Math.floor(b[2] - E); k <= Math.floor(b[5] + E); k++) f(`${i},${j},${k}`); };
  const wanted = new Set<string>();
  for (const i of loose) cellsOf(all[i]!.box, (k) => wanted.add(k));
  const near = new Map<string, number[]>();
  all.forEach((b, i) => cellsOf(b.box, (k) => { if (wanted.has(k)) (near.get(k) ?? near.set(k, []).get(k)!).push(i); }));
  const tried = new Set<number>();
  for (const i of loose) {
    const about = new Set<number>();
    cellsOf(all[i]!.box, (k) => { for (const j of near.get(k) ?? []) if (j !== i) about.add(j); });
    for (const j of about) {
      const pair = Math.min(i, j) * all.length + Math.max(i, j);
      if (sets.of(i) === sets.of(j) || tried.has(pair)) continue;
      tried.add(pair);
      const [a, b] = [all[i]!, all[j]!];
      if ([0, 1, 2].every((k) => a.box[k]! - E <= b.box[k + 3]! && b.box[k]! - E <= a.box[k + 3]!) && touch(a, b)) sets.join(i, j);
    }
  }
  const things = new Map<number, Bit[]>();
  for (const i of loose) if (sets.of(i) !== sets.of(HELD)) (things.get(sets.of(i)) ?? things.set(sets.of(i), []).get(sets.of(i))!).push(all[i]!);
  return [...things.values()];
}

/** What of a dungeon hangs on nothing, each thing (the bits that hold to one another) once. */
export function afloat(d: Dungeon): Afloat[] {
  const all: Bit[] = dungeonSoup(d).flatMap((of) => bitsOf(of).map((tris) => ({ of, tris, box: boxOf(of.p, tris), held: false })));
  const CELL = 2;
  const parts = new Map<string, typeof d.parts[number][]>();
  for (const q of partsAsDrawn(d)) {
    if ((q.look as string) === 'none') continue;
    const [x0, z0, x1, z1] = q.shape === 'box' ? [q.min.x, q.min.z, q.max.x, q.max.z] : [q.x - q.radius, q.z - q.radius, q.x + q.radius, q.z + q.radius];
    for (let i = Math.floor((x0 - 0.1) / CELL); i <= Math.floor((x1 + 0.1) / CELL); i++) for (let j = Math.floor((z0 - 0.1) / CELL); j <= Math.floor((z1 + 0.1) / CELL); j++) (parts.get(`${i},${j}`) ?? parts.set(`${i},${j}`, []).get(`${i},${j}`)!).push(q);
  }
  const E = TOUCH;
  const onPart = (x: number, y: number, z: number): boolean => (parts.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some((q) => (q.shape === 'box'
    ? x > q.min.x - E && x < q.max.x + E && y > q.min.y - E && y < q.max.y + E && z > q.min.z - E && z < q.max.z + E
    : Math.hypot(x - q.x, z - q.z) < q.radius + E && y > q.y0 - E && y < q.y1 + E));
  for (const b of all) b.held = b.tris.some((t) => {
    const p = b.of.p.subarray(t * 9, t * 9 + 9);
    return [0, 3, 6].some((k) => onPart(p[k]!, p[k + 1]!, p[k + 2]!)) || onPart((p[0]! + p[3]! + p[6]!) / 3, (p[1]! + p[4]! + p[7]!) / 3, (p[2]! + p[5]! + p[8]!) / 3);
  });
  // and what stands on the land beyond the rooms (a far tower's foot goes down into it)
  for (const b of all) {
    const [x, z] = [(b.box[0] + b.box[3]) / 2, (b.box[2] + b.box[5]) / 2];
    if (!b.held && !d.layout.rooms.some((r) => Math.abs(x - r.x) < r.half + 0.5 && Math.abs(z - r.z) < r.half + 0.5)) b.held = b.box[1] < land(x, z) + E;
  }
  return hanging(all).map((group) => {
    const box = [0, 1, 2, 3, 4, 5].map((k) => (k < 3 ? Math.min : Math.max)(...group.map((b) => b.box[k]!))) as Box6;
    const [x, y, z] = [0, 1, 2].map((k) => (box[k]! + box[k + 3]!) / 2) as [number, number, number];
    const r = d.layout.rooms.find((R) => Math.abs(x - R.x) <= R.half && Math.abs(z - R.z) <= R.half);
    return {
      room: r?.def.id ?? '-', box, by: [...new Set(group.flatMap((b) => (b.of.o ? [b.of.o[b.tris[0]!]!] : [])))], what: [...new Set(group.map((b) => `${b.of.tag}/${b.of.tex}`))].sort().join(' '),
      at: `${[0, 1, 2].map((k) => (box[k + 3]! - box[k]!).toFixed(2)).join('x')} at ${(x - (r?.x ?? 0)).toFixed(1)},${(y - (r?.level ?? 0)).toFixed(2)},${(z - (r?.z ?? 0)).toFixed(1)}`,
    };
  });
}

/** How far a thing hangs from the nearest that is held, metres (at most 3): its corners from their faces, and theirs from its. */
function gapOf(group: readonly Bit[], held: readonly Bit[]): number {
  let best = 3;
  const within = (a: Box6, b: Box6): boolean => [0, 1, 2].every((k) => a[k]! - best <= b[k + 3]! && b[k]! - best <= a[k + 3]!);
  const from = (a: Bit, b: Bit): void => {
    for (const t of a.tris) for (let i = 0; i < 9; i += 3) {
      const [x, y, z] = [a.of.p[t * 9 + i]!, a.of.p[t * 9 + i + 1]!, a.of.p[t * 9 + i + 2]!];
      if (x < b.box[0] - best || x > b.box[3] + best || y < b.box[1] - best || y > b.box[4] + best || z < b.box[2] - best || z > b.box[5] + best) continue;
      for (const f of b.tris) best = Math.min(best, Math.sqrt(apart2(x, y, z, b.of.p, f * 9)));
    }
  };
  for (const a of group) for (const b of held) if (within(a.box, b.box)) { from(a, b); from(b, a); }
  return best;
}

/** The same for what stands on the open land within `r` of (x, z) (planeAudit.ts, `landSoup`): held by the ground, or by what is. */
export function landAfloat(x: number, z: number, r: number, soup = landSoup(x, z, r), surface: (x: number, z: number) => number = land): Afloat[] {
  const all: Bit[] = soup.flatMap((of) => bitsOf(of).map((tris) => ({ of, tris, box: boxOf(of.p, tris), held: false })));
  for (const b of all) b.held = b.tris.some((t) => [0, 3, 6].some((k) => b.of.p[t * 9 + k + 1]! < surface(b.of.p[t * 9 + k]!, b.of.p[t * 9 + k + 2]!) + TOUCH));
  const things = hanging(all);
  const loose = new Set(things.flat());
  const held = all.filter((b) => !loose.has(b));
  return things.flatMap((group) => {
    const box = [0, 1, 2, 3, 4, 5].map((k) => (k < 3 ? Math.min : Math.max)(...group.map((b) => b.box[k]!))) as Box6;
    const [cx, cy, cz] = [0, 1, 2].map((k) => (box[k]! + box[k + 3]!) / 2) as [number, number, number];
    if (Math.hypot(cx - x, cz - z) > r - 6) return []; // (what it hangs on may be beyond what was gathered)
    return [{
      room: '', box, gap: Math.min(gapOf(group, held), ...group.flatMap((b) => b.tris.flatMap((t) => [0, 3, 6].map((k) => Math.max(0, b.of.p[t * 9 + k + 1]! - surface(b.of.p[t * 9 + k]!, b.of.p[t * 9 + k + 2]!)))))), by: [...new Set(group.flatMap((b) => (b.of.o ? [b.of.o[b.tris[0]!]!] : [])))], what: [...new Set(group.map((b) => `${b.of.tag}/${b.of.tex}`))].sort().join(' + '),
      at: `${[0, 1, 2].map((k) => (box[k + 3]! - box[k]!).toFixed(2)).join('x')} at ${(cx - x).toFixed(1)},${(cy - surface(cx, cz)).toFixed(2)},${(cz - z).toFixed(1)}`,
    }];
  });
}

/** What of a baked model hangs loose from the rest of it, in the model's own metres (what stands on its foot's plane is held): the gap, how large, where its middle is, how many faces. */
export function looseIn(points: Float32Array, faces: Uint16Array): { gap: number; size: number[]; at: number[]; tris: number; faces: number[] }[] {
  const p = new Float64Array(faces.length * 3);
  for (let i = 0; i < faces.length; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = points[faces[i]! * 3 + k]!;
  const of = { tag: 'model', tex: '', p, c: new Float32Array(faces.length) } as Soup;
  const all: Bit[] = bitsOf(of).map((tris) => ({ of, tris, box: boxOf(p, tris), held: false }));
  const foot = Math.min(...all.map((b) => b.box[1]));
  const large = all.reduce((a, b) => (b.tris.length > a.tris.length ? b : a));
  for (const b of all) b.held = b === large || b.box[1] < foot + TOUCH;
  const things = hanging(all);
  const loose = new Set(things.flat());
  const held = all.filter((b) => !loose.has(b));
  return things.map((group) => {
    const box = [0, 1, 2, 3, 4, 5].map((k) => (k < 3 ? Math.min : Math.max)(...group.map((b) => b.box[k]!)));
    const tris = group.flatMap((b) => b.tris);
    return { gap: gapOf(group, held), size: [0, 1, 2].map((k) => box[k + 3]! - box[k]!), at: [0, 1, 2].map((k) => (box[k]! + box[k + 3]!) / 2), tris: tris.length, faces: tris };
  });
}
