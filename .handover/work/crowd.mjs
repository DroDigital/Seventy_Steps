// node crowd.mjs (from the repository): how many different creatures can be alive at once at each chunk of the world, and what their sheets take on the graphics card
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { createServer } = await import(createRequire('/home/user/Seventy_Steps/package.json').resolve('vite').replace('index.cjs', 'dist/node/index.js'));
const vite = await createServer({ root: '/home/user/Seventy_Steps', cacheDir: '/tmp/claude-0/s/094454384426/scratchpad/work/.vite_crowd', server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', define: { __DEMO__: 'false' } });
const [{ getEntity }, { REGIONS }, { regionPlan }, { worldLayout }, { assetAt, assetsOf }] = await Promise.all(['/src/data/registry.ts', '/src/data/regions.ts', '/src/world/regionPlan.ts', '/src/world/placements.ts', '/src/data/modelAssets.ts'].map((f) => vite.ssrLoadModule(f)));
const sheets = JSON.parse(readFileSync('/tmp/claude-0/s/094454384426/scratchpad/work/sheets.json', 'utf8'));
const all = [];
const add = (s) => { const d = getEntity(s.entity); if (d?.model) all.push({ x: s.at.x, z: s.at.z, boss: s.id.startsWith('boss:'), assets: s.id.startsWith('boss:') ? assetsOf(d) : [assetAt(d, s.variant ?? 'base')] , id: d.id }); };
worldLayout().spawns.forEach(add);
for (const r of REGIONS) for (const list of regionPlan(r).spawns.values()) list.forEach(add);
console.log('creatures with a model placed:', all.length, all.slice(0, 2));
const C = 64, mb = (set) => [...set].reduce((n, a) => n + (sheets[a] ? (sheets[a][0] * sheets[a][1] * 16) / 3e6 : 0), 0);
const rows = [];
const seen = new Set(all.map((s) => `${Math.floor(s.x / C)},${Math.floor(s.z / C)}`));
for (const k of seen) {
  const [cx, cz] = k.split(',').map(Number);
  const near = all.filter((s) => Math.max(Math.abs(Math.floor(s.x / C) - cx), Math.abs(Math.floor(s.z / C) - cz)) <= 2);
  const set = new Set(near.flatMap((s) => s.assets));
  rows.push({ k, kinds: set.size, mb: mb(set), n: near.length, set: [...set] });
}
rows.sort((a, b) => a.mb - b.mb);
const at = (q) => rows[Math.min(rows.length - 1, Math.floor(q * rows.length))];
for (const q of [0.5, 0.75, 0.9, 0.95, 0.99, 1]) { const r = at(q); console.log(`${q}: ${r.mb.toFixed(0)} MB, ${r.kinds} kinds (${r.n} creatures) ${r.set.slice(0, 12).join(' ')}`); }
await vite.close(); process.exit(0);
