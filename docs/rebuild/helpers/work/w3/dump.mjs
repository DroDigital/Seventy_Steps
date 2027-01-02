import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { createServer } = await import(pathToFileURL(process.cwd() + '/node_modules/vite/dist/node/index.js').href);
const ids = new Set(readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')[0]));
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const load = (p) => vite.ssrLoadModule(p);
  const [{ REGIONS }, { chunkContent }, { regionRect, chunkOf }, { worldLayout }] = await Promise.all(['/src/data/regions.ts', '/src/world/chunks.ts', '/src/world/worldMap.ts', '/src/world/placements.ts'].map(load));
  const { MODEL_INFO } = await load('/src/data/models/index.ts');
  const { SET_KITS } = await load('/src/data/setKits.ts');
  const out = []; const seen = new Set();
  const all = [];
  const add = (p, region, where, who) => {
    if (seen.has(p)) return; seen.add(p);
    const n = p.kind === 'set' ? `set:${p.set?.id}` : p.kind;
    all.push({ n, x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +(p.y ?? 0).toFixed(1), region, where, who });
    if (!ids.has(n)) return;
    out.push({ n, region, where, who, x: +p.x.toFixed(2), y: +(p.y ?? 0).toFixed(2), z: +p.z.toFixed(2), w: +p.w.toFixed(3), d: +p.d.toFixed(3), h: +p.h.toFixed(3), yaw: +(p.yaw ?? 0).toFixed(3), seed: p.seed, set: p.set });
  };
  for (const r of REGIONS) { const b = regionRect(r);
    for (let cx = chunkOf(b.x0) - 3; cx <= chunkOf(b.x1) + 3; cx++) for (let cz = chunkOf(b.z0) - 3; cz <= chunkOf(b.z1) + 3; cz++) { const c = chunkContent(cx, cz); for (const p of c.props) add(p, (c.region ?? c.coast)?.id ?? r.id, 'land', ''); } }
  const w = worldLayout();
  for (const d of w.dungeons) { for (const p of d.decor) add(p, d.layout.region, 'dungeon', d.layout.id ?? d.id); for (const p of d.outside ?? []) add(p, d.layout.region, 'dungeonhill', d.layout.id ?? d.id); }
  for (const a of w.arenas) for (const p of a.decor) add(p, a.region, 'arena', a.id ?? a.boss ?? '');
  writeFileSync(process.argv[3], JSON.stringify(out));
  const info = {}; for (const i of ids) { const k = i.replace('set:', ''); info[k] = { model: MODEL_INFO[k] ?? null, kit: SET_KITS[k] ?? null }; }
  writeFileSync(process.argv[3].replace('.json', '_info.json'), JSON.stringify(info, null, 1));
  writeFileSync(process.argv[3].replace('.json', '_all.json'), JSON.stringify(all));
  const pois = await load('/src/data/pois.ts');
  writeFileSync(process.argv[3].replace('.json', '_pois.json'), JSON.stringify((pois.POIS ?? pois.POI_DEFS ?? []).map((p) => p), null, 0));
  console.log(out.length, all.length, Object.keys(pois));
} finally { await vite.close(); }
