import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const root = '$S/before';
const { createServer } = await import(`${root}/node_modules/vite/dist/node/index.js`);
const ids = readFileSync('$S/work/beyond_ids.txt','utf8').trim().split('\n');
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', cacheDir: '$S/work/beyond/vite', optimizeDeps: { noDiscovery: true } });
const load = (p) => vite.ssrLoadModule(p);
const [{ REGIONS }, { chunkContent }, { regionRect, chunkOf }, { worldLayout }, {SET_KITS}, {MODEL_INFO}] = await Promise.all(
 ['/src/data/regions.ts','/src/world/chunks.ts','/src/world/worldMap.ts','/src/world/placements.ts','/src/data/setKits.ts','/src/data/models/index.ts'].map(load));
const want = new Set(ids);
const out = Object.fromEntries(ids.map(i=>[i,{model:MODEL_INFO[i]??null,kit:SET_KITS[i]??null,at:[]}]));
const seen=new Set();
const add=(p,where)=>{ if(p.kind!=='set'||!want.has(p.set?.id)||seen.has(p))return; seen.add(p); const {id,...s}=p.set; out[id].at.push({where,w:p.w,d:p.d,h:p.h,y:p.y,yaw:p.yaw,low:p.low,set:s}); };
for(const r of REGIONS){const b=regionRect(r);for(let cx=chunkOf(b.x0)-3;cx<=chunkOf(b.x1)+3;cx++)for(let cz=chunkOf(b.z0)-3;cz<=chunkOf(b.z1)+3;cz++){const c=chunkContent(cx,cz);for(const p of c.props)add(p,'land:'+((c.region??c.coast)?.id??r.id));}}
const w=worldLayout();
for(const d of w.dungeons)for(const p of [...d.decor,...(d.outside??[])])add(p,'dungeon:'+(d.id??d.layout.id??d.layout.dungeon));
for(const a of w.arenas)for(const p of a.decor)add(p,'arena:'+(a.boss??a.id));
writeFileSync('$S/work/beyond/dump.json',JSON.stringify(out));
await vite.close();
