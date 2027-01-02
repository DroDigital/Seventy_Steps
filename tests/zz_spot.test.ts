import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { regionPlan } from '../src/world/regionPlan';
import { getRegion } from '../src/data/regions';
it('spot', () => {
  const plan = regionPlan(getRegion('mountains')!) as unknown as Record<string, unknown>;
  const out: string[] = [Object.keys(plan).join(' ')];
  const seen = new Set<unknown>();
  const walk = (o: unknown, d: number): void => {
    if (!o || typeof o !== 'object' || seen.has(o) || d > 6) return;
    seen.add(o);
    const p = o as { x?: number; z?: number; kind?: string };
    if (typeof p.x === 'number' && typeof p.z === 'number' && p.kind && Math.hypot(p.x + 1838.2, p.z - 2123.4) < 9) out.push(JSON.stringify(o).slice(0, 300));
    for (const v of o instanceof Map ? o.values() : Object.values(o)) walk(v, d + 1);
  };
  walk(plan, 0);
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/st/spot.txt', out.join('\n'));
}, 60000);
