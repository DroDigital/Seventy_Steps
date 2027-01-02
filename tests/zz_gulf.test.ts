import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { worldLayout } from '../src/world/placements';
it('tells', () => {
  const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'slumber')!;
  const at = d.layout; const out: string[] = [];
  for (const r of at.rooms) out.push([r.def.id, r.x, r.z, 'half', r.half, 'lvl', r.level.toFixed(1), 'rise', r.rise.toFixed(1), r.axis, r.entry, 'parts', d.parts.filter((p) => p.room === r.index).map((p) => p.look).reduce((m: Record<string, number>, k) => ((m[k] = (m[k] ?? 0) + 1), m), {})].map((v) => (typeof v === 'object' ? JSON.stringify(v) : v)).join(' '));
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/stairs/rooms.txt', out.join('\n'));
});
