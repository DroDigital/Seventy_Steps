import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { createRng } from '../src/core/rng';
import { PENGUINS as P } from '../src/data/wondersFaunaWing';
import { REGIONS } from '../src/data/regions';
import { regionRect } from '../src/world/worldMap';
import { surface } from '../src/world/terrain';
import { wayClear } from '../src/world/wayClear';
import { goes, newFile, type About } from '../src/render/wonders/penguinLife';
import { worldLayout } from '../src/world/placements';
import { offDoors, mayGo, seekRound, shunnedDoors, type Round } from '../src/render/wonders/penguinWays';
it('rounds', () => {
  let said = '';
  const r = regionRect(REGIONS.find((q) => q.id === P.region)!);
  const all = shunnedDoors();
  const found: Round[] = [];
  let [n, worst] = [0, 0]; const slow: number[] = [];
  for (let i = Math.floor(r.x0 / P.every); i <= Math.floor(r.x1 / P.every); i++) for (let j = Math.floor(r.z0 / P.every); j <= Math.floor(r.z1 / P.every); j++) {
    n++;
    const seek = seekRound(all, i, j);
    for (;;) { const t0 = performance.now(); const q = seek.next(); worst = Math.max(worst, performance.now() - t0); slow.push(performance.now() - t0); if (q.done) { if (q.value) found.push(q.value); break; } }
  }
  slow.sort((a, b) => b - a); said += `steps ${slow.length}: ${[0, 5, 20, 50, 100, 300].map((k) => slow[k]?.toFixed(1)).join(' ')}\n`;
  said += `${found.length} of ${n} squares, longest step ${worst.toFixed(1)} ms; region ${JSON.stringify(r)}\n`;
  said += 'doors ' + all.doors.map((d) => `${(d.x - r.x0).toFixed(0)}, ${(d.z - r.z0).toFixed(0)}`).join(' | ') + '; signs ' + worldLayout().signs.filter((g: any) => g.x > r.x0 && g.x < r.x1 && g.z > r.z0 && g.z < r.z1).map((g: any) => `${g.id} ${(g.x - r.x0).toFixed(0)}, ${(g.z - r.z0).toFixed(0)}`).join(' | ') + '\n';
  for (const q of found) said += `${(q.at.x - r.x0).toFixed(0)}, ${(q.at.z - r.z0).toFixed(0)} (world ${q.at.x.toFixed(0)}, ${q.at.z.toFixed(0)}): ${q.long.toFixed(0)} m, ${q.lies.map((l) => `${l.down ? 'down' : 'flat'} ${(l.to - l.from).toFixed(0)}`).join(' ')}, door ${offDoors(all, q.at.x, q.at.z).toFixed(0)}\n`;
  const about: About = { me: { x: 1e5, y: 0, z: 0 }, peace: 1, gale: 0, wind: { x: 0, z: 1 }, blows: 1, may: (x, z) => mayGo(all, x, z), room: () => ({ room: 9, x: 0, z: 0 }), clear: (a, b) => wayClear(a.x, a.z, b.x, b.z, 0.22), height: surface, doors: (x, z) => offDoors(all, x, z) };
  for (const q of found.slice(0, 6)) {
    const rng = createRng(3);
    const f = newFile(q, rng);
    const acts: Record<string, number> = {};
    const modes: Record<string, number> = {};
    const from = f.lead;
    let ms = 0, close = 9, lag = 0;
    for (let t = 0; t < 400; t += 1 / 30) {
      const t0 = performance.now(); goes(f, 1 / 30, about, rng); ms += performance.now() - t0;
      for (const b of f.birds) { acts[b.act] = (acts[b.act] ?? 0) + 1; modes[b.mode] = (modes[b.mode] ?? 0) + 1; if (b.mode === 'file') lag = Math.max(lag, f.lead - b.gap - b.s); for (const o of f.birds) if (o !== b) close = Math.min(close, Math.hypot(o.x - b.x, o.z - b.z)); }
    }
    const sum = Object.values(acts).reduce((a, b) => a + b, 0);
    said += `${f.birds.length} birds, gone ${(f.lead - from).toFixed(0)} m; ${Object.entries(acts).map(([k, v]) => `${k} ${(100 * v / sum).toFixed(1)}`).join(', ')}; ${Object.entries(modes).map(([k, v]) => `${k} ${(100 * v / sum).toFixed(0)}`).join(', ')}; closest ${close.toFixed(2)}, most behind ${lag.toFixed(1)}, ${(ms / 12000).toFixed(3)} ms a step\n`;
  }
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/a_wing/rounds.txt', said);
});
