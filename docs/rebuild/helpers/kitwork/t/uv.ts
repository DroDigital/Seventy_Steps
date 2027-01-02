import { METRES, Parts } from 'kit/mesh';
import { rail } from 'kit/rails';
import { spiral } from 'kit/stairs';
import { portcullis } from 'kit/leaves';
import { onepiece, rounded } from 'kit/strange';
const show = (n: string, p: Parts): void => { for (const [s, g] of p.geometries()) { const [P, N, U, I] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv'), g.getIndex()!]; const h: Record<string, number> = {}; let all = 0; const ex: string[] = [];
 for (let i = 0; i < I.count; i += 3) { const k = [0, 1, 2].map((q) => I.getX(i + q)); const v = k.map((q) => [P.getX(q), P.getY(q), P.getZ(q)]); const [a, b] = [1, 2].map((q) => v[q].map((x, j) => x - v[0][j])); const c = Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]); if (c < 1e-4) continue; const u = k.map((q) => [U.getX(q), U.getY(q)]); const t = Math.abs((u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1])) * METRES * METRES; const r = t / c; all += c; if (r > 0.6 && r < 1.6) continue; const key = `${r < 0.6 ? 'small' : 'big'} n=${[N.getX(k[0]), N.getY(k[0]), N.getZ(k[0])].map((x) => x.toFixed(0))}`; h[key] = (h[key] ?? 0) + c; if (ex.length < 3 && c > 0.002) ex.push(r.toFixed(2) + ' ' + v.map((q) => q.map((x) => x.toFixed(2)).join(',')).join(' | ')); }
 console.log(n, s, Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, x]) => `${k}: ${(x / all * 100).toFixed(0)}%`).join('; '), ex.join('  //  ')); } };
show('rope', rail({ kind: 'rope', line: [[-3, 0, 0], [3, 0, 0], [3, 0, 3]], seed: 2 }));
show('spiral', spiral({ kind: 'stone', r0: 0.2, r1: 1.5, rise: 4, sweep: 540 }));
show('port', portcullis({ wide: 3, high: 4, seed: 2 }));
const p = onepiece({ line: rounded([[-3, -3], [3, -3], [3, 3], [-3, 3]], 0.8), high: 4 });
for (const [s, g] of p.geometries()) { const P = g.getAttribute('position'); let y = 0; for (let i = 0; i < P.count; i++) y = Math.max(y, P.getY(i)); const ring = new Set<string>(); for (let i = 0; i < P.count; i++) if (P.getY(i) > y - 0.001) ring.add(`${P.getX(i).toFixed(3)},${P.getZ(i).toFixed(3)}`); console.log(s, y, [...ring].filter((q) => q.startsWith('2.') || q.startsWith('1.')).slice(0, 20).join(' ')); }
