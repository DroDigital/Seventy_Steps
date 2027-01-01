import { it } from 'vitest';
const BEFORE = '/tmp/claude-0/s/191717298338/scratchpad/before';
it('errands', async () => {
  for (const order of ['plain', 'reverse', 'game']) {
    const out: any[] = [];
    for (const root of [BEFORE, process.cwd()]) {
      const q = `?${order}`;
      void q;
      const at = (p: string) => import(/* @vite-ignore */ `${root}/src/${p}`);
      const { vi } = await import('vitest');
      vi.resetModules();
      const s = await at('world/poiSites.ts');
      const r = await at('data/regions.ts');
      const p = await at('world/regionPlan.ts');
      if (order === 'reverse') for (const x of [...r.REGIONS].reverse()) p.regionPlan(x);
      if (order === 'game') { const g = await at('systems/game.ts'); g.createWorldGame({ seed: 7 }); }
      out.push(Object.fromEntries(s.allPoiSites().map((x: any) => [x.def.id, x.errand ? `${x.errand.x.toFixed(2)},${x.errand.z.toFixed(2)}` : ''])));
    }
    console.log(order, Object.keys(out[0]).filter((k) => out[0][k] !== out[1][k]).map((k) => `${k} ${out[0][k]} ${out[1][k]}`).join('\n'), 'hash', out.map((o) => Object.values(o).join('').length + ':' + Object.values(o).filter(Boolean).slice(0, 6).join(' ')).join(' || '));
  }
}, 3000000);
