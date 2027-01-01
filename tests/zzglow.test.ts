import { test } from 'vitest';
import { appendFileSync, writeFileSync } from 'node:fs';
const F = '/tmp/claude-0/s/642189531854/scratchpad/glow/out.txt'; writeFileSync(F, ''); const say = (...a: unknown[]): void => appendFileSync(F, a.join(' ') + '\n');
import { bareEnds } from '../src/render/foliageCells';
import { chunkContent } from '../src/world/chunks';
import { chunkOf } from '../src/world/worldMap';
import { loadFlora } from '../src/render/floraData';
import { formOfTree, twigsOf } from '../src/render/wonders/twigs';
import { shiningOf } from '../src/render/wonders/woodShine';
import { WOOD_SHINE } from '../src/data/wonders';
test('scan', async () => {
  await loadFlora();
  say(bareEnds().map((e) => e.map((v) => v.toFixed(2)).join(',')).join(' '));
  for (const [x, z] of [[-310, 140], [81, 987], [-72, 3664]]) chunkContent(chunkOf(x!), chunkOf(z!));
  const t0 = performance.now();
  let n = 0;
  for (const p of chunkContent(chunkOf(-310), chunkOf(140)).props) if (p.kind === 'tree') { const t = twigsOf(p, 'arkham', 64, 0.24); n++; say(formOfTree(p, 'arkham'), p.h.toFixed(1), t.length, t.filter((q) => q.end === 1).length); }
  say(n, performance.now() - t0);
  for (const [x, z, k] of [[81, 987, 'foxfire'], [-72, 3664, 'oaks']] as const) { const t1 = performance.now(); const all = chunkContent(chunkOf(x), chunkOf(z)).props.map((p) => [p, shiningOf(p, WOOD_SHINE[k])] as const).filter((q) => q[1]); say(k, all.length, all.reduce((s, q) => s + q[1]!.stretches.length, 0), performance.now() - t1, all.slice(0, 14).map(([p, s]) => `${p.kind} ${p.kind === 'tree' ? formOfTree(p, WOOD_SHINE[k].region) : ''} ${s!.stretches.length}`).join('; ')); }
}, 600000);
