import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { worldLayout } from '../src/world/placements';
import { dungeonParts } from '../src/world/dungeonParts';
import { solidGap } from '../src/world/candlePlan';
import { roomPoint } from '../src/world/dungeonKit';
import { roomSetProps } from '../src/world/hallSet';
it('x', () => {
  const d = worldLayout().dungeons.find((q) => q.layout.def.id === 'slumber')!.layout;
  const { parts } = dungeonParts(d);
  let out = '';
  for (const id of ['cavern', 'threshold', 'landing_1', 'deeper']) {
    const r = d.rooms.find((q) => q.def.id === id)!;
    out += `${id} half ${r.half} axis ${r.axis} entry ${r.entry}\n`;
    for (let v = -r.half + 1; v < r.half; v += 1.5) {
      let l = `${v.toFixed(1).padStart(6)} `;
      for (let u = -r.half + 1; u < r.half; u += 1.5) { const p = roomPoint(r, u, v); l += Math.min(9, Math.max(0, solidGap(parts, p.x, p.z, r.level))).toFixed(0); }
      out += l + '\n';
    }
    out += JSON.stringify(parts.filter((p) => p.room === r.index && (p as { look?: string }).look === 'pillar').map((p) => p)).slice(0, 900) + '\n';
    out += roomSetProps(`slumber/${id}`, r, parts).map((p) => `${p.set?.id} ${(p.x - r.x).toFixed(1)},${(p.z - r.z).toFixed(1)} yaw ${p.yaw.toFixed(2)} w${p.w} d${p.d} h${p.h}`).join('\n') + '\n';
  }
  out += worldLayout().tomes.filter((t) => t.region === 'slumber_stairs').map((t) => `tome ${t.name} ${t.at.x.toFixed(0)},${t.at.z.toFixed(0)}`).join('\n');
  writeFileSync(process.env.OUT!, out);
});
