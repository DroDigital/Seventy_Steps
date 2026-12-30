import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { worldLayout } from '../src/world/placements';
import { gatePlace, signPlace } from '../src/systems/checkpoints';
import { getRegion } from '../src/data/regions';
import { GATE_FRAME } from '../src/data/gateFrames';
import { GATE_OPENING } from '../src/render/gateOpenings';
it('lists', () => {
  const l = worldLayout();
  const out = l.gates.map((g: any) => { const t = gatePlace(g.to); const o = GATE_OPENING[GATE_FRAME[g.id]]; const ys = o.map((p) => p[1]); const xs = o.map((p) => p[0]); return `${g.id} [${g.region}] "${g.name}" -> ${g.to} [${t?.region}: ${getRegion(t?.region as any)?.name}] "${t?.name}" frame ${GATE_FRAME[g.id]} ${Math.min(...xs)}..${Math.max(...xs)} x ${Math.min(...ys)}..${Math.max(...ys)}`; });
  writeFileSync('/tmp/claude-0/s/063095132402/scratchpad/gates.txt', out.join('\n') + '\n\n' + l.signs.map((s: any) => `${s.id} [${s.region}] "${s.name}"`).join('\n'));
});
