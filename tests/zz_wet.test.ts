import { it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { regionRect, chunkOf } from '../src/world/worldMap';
import { waterOver } from '../src/world/herds';
import { scenesOf } from '../src/world/scenePlan';
import { chunkContent } from '../src/world/chunks';
it('wet', () => {
  const r = regionRect(REGIONS.find((q) => q.id === 'innsmouth')!);
  let rows = '';
  const n: Record<string, number> = {};
  for (let z = r.z1 - 4; z > r.z0; z -= 9) { let s = ''; for (let x = r.x0 + 2; x < r.x1; x += 5) { const d = waterOver(x, z); s += d > 1.2 ? '#' : d > 0.35 ? 'o' : d > 0.04 ? '~' : d > -0.3 ? '.' : ' '; } rows += s + '\n'; }
  console.log(r, rows);
  for (const s of scenesOf('innsmouth')) for (const l of s.living) if (l.kind === 'pool' || l.kind === 'river') console.log(l.kind, (l as any).y, (l as any).pts?.[0], (l as any).bank);
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) for (const p of chunkContent(cx, cz).props) { const k = p.set ? `${p.kind}:${p.set.id}` : p.kind; n[k] = (n[k] ?? 0) + 1; }
  console.log(JSON.stringify(n));
});
