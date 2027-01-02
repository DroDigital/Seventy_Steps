import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { worldLayout } from '../src/world/placements.ts';
import { regionPlan } from '../src/world/regionPlan.ts';
import { getRegion } from '../src/data/regions.ts';
test('near', () => {
  worldLayout();
  const out: string[] = [];
  for (const [r, x, z] of [['mountains', -1837, 2122.5], ['mountains', -1803, 2136], ['pale_lattice', 4946.3, 3814]] as const) {
    const props = [...regionPlan(getRegion(r)! as never).props.values()].flat();
    out.push(r, ...props.map((p) => ({ p, d: Math.hypot(p.x - x, p.z - z) })).filter((q) => q.d < 6).sort((a, b) => a.d - b.d).map(({ p, d }) => `  ${d.toFixed(1)} ${p.kind} ${p.form ?? ''} ${p.set?.id ?? ''} w${p.w.toFixed(1)} d${p.d.toFixed(1)} h${p.h.toFixed(1)} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`));
  }
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/near.txt', out.join('\n'));
}, 60000);
