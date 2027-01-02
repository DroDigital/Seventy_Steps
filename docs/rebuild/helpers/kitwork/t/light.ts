import { Parts, type V2, type V3 } from 'kit/mesh';
import { opening } from 'kit/openings';
import { headLine } from 'kit/curve';
import { wall } from 'kit/wall';
import { cyclopean, wrongPortal } from 'kit/strange';
const tris = (p: Parts): V3[][] => { const out: V3[][] = []; for (const [, g] of p.geometries()) { const P = g.getAttribute('position'); const I = g.getIndex()!; for (let i = 0; i < I.count; i += 3) out.push([0, 1, 2].map((q): V3 => [P.getX(I.getX(i + q)), P.getY(I.getX(i + q)), P.getZ(I.getX(i + q))])); } return out; };
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hits = (ts: V3[][], a: V3, b: V3): number => { const d = minus(b, a); let n = 0; for (const [p, q, r] of ts) { const [e, f] = [minus(q, p), minus(r, p)]; const h = cross(d, f); const k = dot(e, h); if (Math.abs(k) < 1e-12) continue; const s = minus(a, p); const u = dot(s, h) / k; if (u < 0 || u > 1) continue; const g = cross(s, e); const w = dot(d, g) / k; if (w < 0 || u + w > 1) continue; const t = dot(f, g) / k; if (t > 0 && t < 1) n++; } return n; };
// from many eyes, through a fine net: light outside the clear opening
const look = (name: string, ts: V3[][], clear: (x: number, y: number, z: number) => boolean, x1: number, y1: number, z: number, eyes: V3[]): void => { const bad: string[] = []; let n = 0; for (const e of eyes) for (let x = -x1; x < x1; x += 0.0413) for (let y = 0.2; y < y1; y += 0.0397) { const to: V3 = [e[0] + (x - e[0]) * 3, e[1] + (y - e[1]) * 3, e[2] + (z - e[2]) * 3]; if (hits(ts, e, to)) continue; let open = false; for (let s = 0; s <= 1; s += 0.05) { const zz = s * z; const k = (zz - e[2]) / (to[2] - e[2]); if (!clear(e[0] + (to[0] - e[0]) * k, e[1] + (to[1] - e[1]) * k, zz)) { open = false; break; } open = true; } if (open) continue; n++; if (bad.length < 6) bad.push(`eye ${e.map((q) => q.toFixed(1))} at ${x.toFixed(2)},${y.toFixed(2)}`); } console.log(name, n, bad.join(' | ')); };
const eyes: V3[] = [[0, 1.6, 4], [2.6, 1.6, 2.4], [-2.6, 1.6, 2.4], [1, 0.4, 2], [0, 5, 2.5]];
const inside = (l: readonly V2[], x: number, y: number): boolean => { let w = false; l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if (a[1] > y !== b[1] > y && x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])) w = !w; }); return w; };
const list = process.argv[2] === 'x' ? [] : ([
  ['flat', { orders: 1, relieving: true }], ['trapezoid', { orders: 1, step: 0.45, arris: 'square' }], ['corbelled', { orders: 1, step: 0.3, arris: 'square' }], ['slab', {}], ['broken', {}], ['segment', { orders: 2, arris: 'chamfer' }],
  ['lancet', { orders: 3 }], ['fourcentred', { orders: 2 }], ['ogee', { orders: 2 }], ['horseshoe', { orders: 2 }], ['equilateral', { orders: 2, splay: 0.3 }],
] as const);
for (const [kind, o] of list) { const w = opening({ head: { kind, wide: 1.7, high: 3 }, thick: 1, seed: 4, ...o } as Parameters<typeof opening>[0]); const p = new Parts().add(w.parts); wall(p, { x0: -4, x1: 4, y1: 6, holes: [w.front] }); const b = new Parts(); wall(b, { x0: -4, x1: 4, y1: 6, holes: [w.back.map(([x, y]): V2 => [-x, y])] }); p.add(b, { at: [0, 0, -1], yaw: Math.PI });
  // the clear way: taken as what is open straight on, grown by 6 cm, at both faces
  const line = headLine({ kind, wide: 1.7, high: 3, seed: 4 } as Parameters<typeof headLine>[0], 0.05); look(kind, tris(p), (x, y, z) => Math.abs(z - w.door) > 0.06 || inside(line, x, y), 2, 4.6, -1, eyes); void hits; }
const p = wrongPortal({ wide: 5, high: 8.4, frames: 4, seed: 3, leaf: true, wrong: 1.2, band: 'curves' }); const q = new Parts().add(p.parts); q.add(cyclopean({ x0: -13, x1: 13, y0: -1, y1: 17, size: 3.6, gates: [{ line: p.front }], thick: 1.8, seed: 4, proud: 0.16 }));
look('portal', tris(q), () => false, 4.6, 11, -1, [[3.6, 1.7, 5.4], [-3.6, 1.7, 5.4], [0, 1.6, 8]]);
