import { both, cave, chamber, less, passage, stump } from 'kit/cave';
import { Parts, type V2, type V3 } from 'kit/mesh';
const line: V2[] = [[-7, -6], [-2, -8], [5, -7], [8, -2], [6, 5], [0, 7], [-6, 5], [-8.5, 0]];
const hollow = less(both(chamber({ line, high: 6.5 }), passage({ a: [5, 0, 4], b: [12.4, 0.6, 8], wide: 2.6, high: 2.8 }), passage({ a: [-7, 0, -3], b: [-11, 1.2, -5], wide: 3, high: 3.4, to: { wide: 4, high: 3 } })), stump(-2.6, -1.6, 0.9, 6));
const p: Parts = cave({ hollow, min: [-14, -1.2, -10], max: [15, 8.6, 11], seed: 4, cell: 0.45, floor: -0.3 });
const tri: number[][] = [];
for (const g of p.geometries().values()) { const a = g.getAttribute('position').array; const ix = g.getIndex()!.array; for (let i = 0; i < ix.length; i += 3) tri.push([0, 1, 2].flatMap((k) => [a[ix[i + k] * 3], a[ix[i + k] * 3 + 1], a[ix[i + k] * 3 + 2]])); }
const cast = (e: V3, d: V3): { t: number; front: boolean } | null => {
  let best: { t: number; front: boolean } | null = null;
  for (const q of tri) {
    const a = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], b = [q[6] - q[0], q[7] - q[1], q[8] - q[2]];
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const det = -(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]);
    if (Math.abs(det) < 1e-12) continue;
    const s = [e[0] - q[0], e[1] - q[1], e[2] - q[2]];
    const t = (s[0] * n[0] + s[1] * n[1] + s[2] * n[2]) / det;
    if (t < 1e-4 || (best && t > best.t)) continue;
    const m = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const u = (b[0] * m[0] + b[1] * m[1] + b[2] * m[2]) / det, v = -(a[0] * m[0] + a[1] * m[1] + a[2] * m[2]) / det;
    if (u < 0 || v < 0 || u + v > 1) continue;
    best = { t, front: det > 0 };
  }
  return best;
};
for (const e of [[-4.6, 1.7, -4], [0, 1.6, 0], [7, 1.6, 5]] as V3[]) {
  let [out, behind, all] = [0, 0, 0];
  const where: string[] = [];
  for (let i = 0; i < 40; i++) for (let j = 0; j < 90; j++) {
    const [pt, y] = [(j / 90) * Math.PI * 2, (i / 40) * 1.5 - 0.1];
    const d: V3 = [Math.cos(pt) * Math.cos(y), Math.sin(y), Math.sin(pt) * Math.cos(y)];
    const h = cast(e, d);
    all++;
    if (!h) { if (d[1] >= -0.02 || true) { const tf = d[1] < 0 ? -(e[1]) / d[1] : 99; if (tf > 30) { out++; where.push(`${(pt * 57.3).toFixed(0)}/${(y * 57.3).toFixed(0)}`); } } }
    else if (!h.front) behind++;
  }
  console.log(e.join(','), 'rays', all, 'out', out, 'seen from behind', behind, where.slice(0, 12).join(' '));
}
