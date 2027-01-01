import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { chunkContent } from '../src/world/chunks';
import { chunkOf } from '../src/world/worldMap';
import { loadFlora } from '../src/render/floraData';
import { twigsOf } from '../src/render/wonders/twigs';
import { worldLayout } from '../src/world/placements';
test('scan', async () => {
  await loadFlora();
  const out: string[] = [];
  const well = worldLayout().arenas.find((a) => a.bosses.includes('colour_out_of_space'))!; const R = 220;
  let all = 0;
  const row = (p: any, tag: string) => { all++; const t = twigsOf(p, 'arkham', 200, 0.24); if (t.length) out.push([Math.hypot(p.x - well.x, p.z - well.z).toFixed(0), tag, p.x.toFixed(0), p.z.toFixed(0), p.h.toFixed(1), t.length, t.filter((q) => q.end === 1).length].join(' ')); };
  for (const p of well.decor) if (p.kind === 'tree') row(p, `yard ${p.form}`);
  for (let cx = chunkOf(well.x - R); cx <= chunkOf(well.x + R); cx++) for (let cz = chunkOf(well.z - R); cz <= chunkOf(well.z + R); cz++) for (const p of chunkContent(cx, cz).props) {
    if ((p.kind !== 'tree' && p.kind !== 'pine') || Math.hypot(p.x - well.x, p.z - well.z) > R) continue;
    row(p, `${p.kind} ${p.form ?? ''}`);
  }
  out.sort((a, b) => parseInt(a) - parseInt(b));
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/glow/scan3.txt', `${all}\n` + out.join('\n'));
}, 600000);
