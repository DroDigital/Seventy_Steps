import { it } from 'vitest';
const BEFORE = '/tmp/claude-0/s/191717298338/scratchpad/before';
const strip = (o: any): any => JSON.parse(JSON.stringify(o, (k, v) => (k === 'y' || k === 'tall' ? undefined : v)) ?? 'null');
it('is laid alike', async () => {
  const load = async (root: string) => {
    const at = (p: string) => import(/* @vite-ignore */ `${root}/src/${p}`);
    return { p: await at('world/regionPlan.ts'), r: await at('data/regions.ts'), w: await at('world/placements.ts') };
  };
  const [a, b] = [await load(BEFORE), await load(process.cwd())];
  for (const k of Object.keys(a.w.worldLayout())) {
    const [x, y] = [a, b].map((q) => JSON.stringify(strip((q.w.worldLayout() as any)[k])));
    if (x !== y) console.log('LAYOUT', k);
  }
  for (const r of a.r.REGIONS) {
    const [x, y] = [a.p.regionPlan(r), b.p.regionPlan(r)] as any[];
    for (const k of Object.keys(x)) {
      const [p, q] = [x[k], y[k]].map((v) => (v instanceof Map ? [...v] : v)).map(strip);
      if (JSON.stringify(p) !== JSON.stringify(q)) {
        const i = Array.isArray(p) ? p.findIndex((e: any, n: number) => JSON.stringify(e) !== JSON.stringify(q[n])) : -1;
        console.log('PLAN', r.id, k, i, JSON.stringify(i >= 0 ? p[i] : p)?.slice(0, 300), '\n   ', JSON.stringify(i >= 0 ? q[i] : q)?.slice(0, 300));
      }
    }
  }
}, 3000000);
