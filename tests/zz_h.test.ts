import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { herdsIn, waterOver } from '../src/world/herds';
it('x', () => {
  const out: any[] = [];
  for (let cx = -60; cx < 60; cx++) for (let cz = -60; cz < 60; cz++) for (const h of herdsIn(cx, cz)) if (h.rule.critter === 'heron') out.push([Math.round(h.x), Math.round(h.z), ...h.nests.map((n) => +waterOver(n.x, n.z).toFixed(2))]);
  writeFileSync('/tmp/claude-0/s/642189531854/scratchpad/a_wing/herons.json', JSON.stringify(out));
});
