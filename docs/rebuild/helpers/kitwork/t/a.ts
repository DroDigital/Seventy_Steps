import { shaft } from 'kit/openings';
const p = shaft({ r: 0.1, high: 2, square: 0.5 });
const s = p.sheets.get('trim')!;
const by: Record<string, number> = {};
for (let i = 0; i < s.pos.length; i += 3) { const k = (Math.round(s.pos[i+1]*20)/20).toFixed(2); by[k] = Math.max(by[k] ?? 0, Math.hypot(s.pos[i], s.pos[i+2])); }
console.log(Object.entries(by).sort((a,b)=>+a[0]-+b[0]).map(([k,v])=>k+':'+v.toFixed(3)).join(' '));
