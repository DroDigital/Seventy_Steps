import { createServer } from '$S/wt/finish/node_modules/vite/dist/node/index.js';
process.chdir('$S/wt/finish');
const vite = await createServer({ root: process.cwd(), server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (p) => vite.ssrLoadModule(p);
const [{ REGIONS }, { chunkContent }, { regionRect, chunkOf }, { worldLayout }, { lookOf, formOf }, { createRng }, { propPieces }, {PROP_MODELS}] = await Promise.all(['/src/data/regions.ts', '/src/world/chunks.ts', '/src/world/worldMap.ts', '/src/world/placements.ts', '/src/data/propLooks.ts', '/src/core/rng.ts', '/src/render/propShapes.ts','/src/data/propModels.ts'].map(load));
import fs from 'node:fs';
const uses = new Set(); for (const f of fs.readdirSync('tools/props/sources')) if (f.endsWith('.json')) for (const m of JSON.parse(fs.readFileSync('tools/props/sources/'+f)).models) for (const u of m.uses) uses.add(u);
const FORMS = { rock: ['rocks', 'boulder'], pillar: ['pillars', 'round'], monolith: ['monoliths', 'slab'], grave: ['graves', 'round'], ruin: ['ruins', 'wall'], wall: ['walls', 'drystone'], fence: ['fences', 'rail'], log: ['logs', 'plain'], stump: ['stumps', 'cut'] };
const nameOf = (p, region) => { if (p.kind === 'set') return `set:${p.set?.id}`; const f = FORMS[p.kind]; return f ? `${p.kind}:${formOf(lookOf(region)[f[0]], createRng(p.seed * 31 + 7)(), f[1])}` : p.kind; };
const got = new Map();
const add = (p, region) => { const n = nameOf(p, region); if (!uses.has(n) && !/^(monolith|cross|altar|obelisk|pillar)/.test(n)) return; const l = got.get(n) ?? { n: 0, s: [] }; got.set(n, l); l.n++; if (l.s.length > 25) return;
  let lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9], lights=0; for (const q of propPieces(p,[.6,.6,.6],region)) { if (q.light) lights++; if (!q.geo) continue; const a=q.geo.getAttribute('position'); for (let i=0;i<a.count;i++) for (let k=0;k<3;k++){ const v=a.getComponent(i,k); lo[k]=Math.min(lo[k],v); hi[k]=Math.max(hi[k],v);} }
  l.s.push({p:[p.w,p.h,p.d], lo, hi, lights, lit:p.set?.lit, scale:p.set?.scale, built:p.built, round: p.set?.round}); };
for (const r of REGIONS) { const b = regionRect(r); for (let cx = chunkOf(b.x0); cx <= chunkOf(b.x1); cx++) for (let cz = chunkOf(b.z0); cz <= chunkOf(b.z1); cz++) { const c = chunkContent(cx, cz); if (c.region) for (const p of c.props) add(p, c.region.id); } }
const w = worldLayout(); for (const d of w.dungeons) for (const p of [...d.decor, ...(d.outside ?? [])]) add(p, d.layout.region); for (const a of w.arenas) for (const p of a.decor) add(p, a.region);
const f=(x)=>x.toFixed(2); const med=(a)=>a.sort((x,y)=>x-y)[a.length>>1];
for (const [n,l] of [...got].sort()) { const s=l.s; const col=(g)=>{const a=s.map(g); return `${f(Math.min(...a))}/${f(med(a))}/${f(Math.max(...a))}`;};
 console.log(n.padEnd(22), String(l.n).padStart(5), 'x/2w', col(q=>(q.hi[0]-q.lo[0])/(2*q.p[0])), 'y/h', col(q=>q.hi[1]/q.p[1]), 'z/2(d|w)', col(q=>(q.hi[2]-q.lo[2])/(2*(q.p[2]||q.p[0]))), 'ylo', f(med(s.map(q=>q.lo[1]))), 'whd', s[0].p.map(f).join(' '), 'box',[0,1,2].map(k=>f(s[0].hi[k]-s[0].lo[k])).join(' '), s.some(q=>q.lights)?'LIGHT':'', s[0].round?'round':'', s.some(q=>q.built)?'built':'');
}
await vite.close();
